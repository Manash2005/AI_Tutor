// Multi-provider LLM chain with API-key rotation and cooldowns.
// Every provider is reached through its OpenAI-compatible chat-completions endpoint.

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type Provider = { name: string; url: string; model: string; keys: string[] };

const ENDPOINTS: Record<string, { url: string; defaultModel: string }> = {
  groq: { url: "https://api.groq.com/openai/v1/chat/completions", defaultModel: "openai/gpt-oss-120b" },
  gemini: {
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    defaultModel: "gemini-3.5-flash",
  },
  openrouter: { url: "https://openrouter.ai/api/v1/chat/completions", defaultModel: "" },
  cerebras: { url: "https://api.cerebras.ai/v1/chat/completions", defaultModel: "" },
};

const list = (v?: string) => (v ?? "").split(",").map((s) => s.trim()).filter(Boolean);

export function loadProviders(env: Record<string, string | undefined> = process.env): Provider[] {
  const order = list(env.PROVIDER_ORDER).length ? list(env.PROVIDER_ORDER) : Object.keys(ENDPOINTS);
  return order.flatMap((name) => {
    const ep = ENDPOINTS[name];
    if (!ep) return [];
    const keys = list(env[`${name.toUpperCase()}_API_KEYS`]);
    const model = env[`${name.toUpperCase()}_MODEL`] || ep.defaultModel;
    return keys.length && model ? [{ name, url: ep.url, model, keys }] : [];
  });
}

/** Provider-specific request fields. Comma-separated OpenRouter models use its native fallback routing. */
export function modelFields(p: Provider): Record<string, unknown> {
  const models = list(p.model);
  const fields: Record<string, unknown> =
    p.name === "openrouter" && models.length > 1 ? { model: models[0], models } : { model: models[0] };
  // Reasoning tokens count against free-tier TPM; keep them small.
  if (p.model.includes("gpt-oss")) fields.reasoning_effort = "low";
  // Gemini flash models think by default; thinking on the full tutor prompt is too slow for a tutoring turn.
  if (p.name === "gemini") fields.reasoning_effort = "none";
  return fields;
}

export class AllProvidersFailedError extends Error {
  constructor(public attempts: string[]) {
    super("All LLM providers failed");
  }
}

// Module-level, so it survives across requests on a warm serverless instance.
const cooldownUntil = new Map<string, number>();
const roundRobin = new Map<string, number>();

export function resetChainState() {
  cooldownUntil.clear();
  roundRobin.clear();
}

/** Pulls the first JSON object out of a model reply (tolerates ``` fences / chatter). */
export function extractJson(content: string): unknown {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no JSON object");
  return JSON.parse(content.slice(start, end + 1));
}

type Options<T> = {
  providers?: Provider[];
  validate: (json: unknown) => T; // throws on bad shape
  fetchImpl?: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
  maxTokens?: number;
  budgetMs?: number; // total time across all attempts
  retried?: boolean;
};

export async function callLLM<T>(messages: ChatMessage[], opts: Options<T>): Promise<{ data: T; provider: string }> {
  const providers = opts.providers ?? loadProviders();
  const doFetch = opts.fetchImpl ?? fetch;
  const now = opts.now ?? Date.now;
  const attempts: string[] = [];
  const deadline = now() + (opts.budgetMs ?? 30_000);

  for (const p of providers) {
    const start = roundRobin.get(p.name) ?? 0;
    roundRobin.set(p.name, start + 1);

    for (let i = 0; i < p.keys.length; i++) {
      const keyIdx = (start + i) % p.keys.length;
      const id = `${p.name}#${keyIdx}`;
      if (now() > deadline) throw new AllProvidersFailedError([...attempts, "time budget exhausted"]);
      if ((cooldownUntil.get(id) ?? 0) > now()) {
        attempts.push(`${id}: cooling down`);
        continue;
      }
      try {
        const res = await doFetch(p.url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${p.keys[keyIdx]}` },
          body: JSON.stringify({
            ...modelFields(p),
            messages,
            temperature: 0.3,
            max_tokens: opts.maxTokens ?? 700,
            response_format: { type: "json_object" },
          }),
          signal: AbortSignal.timeout(opts.timeoutMs ?? 15_000),
        });

        if (!res.ok) {
          const retryAfter = Number(res.headers.get("retry-after"));
          const ms =
            res.status === 429 ? (retryAfter > 0 ? retryAfter * 1000 : 60_000)
            : res.status === 401 || res.status === 403 ? 3_600_000
            : 15_000;
          cooldownUntil.set(id, now() + ms);
          attempts.push(`${id}: HTTP ${res.status}`);
          continue;
        }

        const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const content = body.choices?.[0]?.message?.content ?? "";
        const data = opts.validate(extractJson(content));
        return { data, provider: p.name };
      } catch (err) {
        // Timeout / network / malformed JSON: brief cooldown, move on.
        cooldownUntil.set(id, now() + 10_000);
        attempts.push(`${id}: ${err instanceof Error ? err.name : "error"}`);
      }
    }
  }
  // Every key was rate-limited or cooling down: wait once for the soonest key (if it is close) and retry.
  const soonest = Math.min(...[...cooldownUntil.values()].filter((t) => t > now()));
  const waitMs = soonest - now();
  if (!opts.retried && Number.isFinite(waitMs) && waitMs <= 5_000 && now() + waitMs < deadline) {
    await new Promise((r) => setTimeout(r, waitMs + 100));
    return callLLM(messages, { ...opts, providers, retried: true, budgetMs: deadline - now() });
  }
  throw new AllProvidersFailedError(attempts);
}

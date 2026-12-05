import { beforeEach, describe, expect, it } from "vitest";
import { AllProvidersFailedError, callLLM, extractJson, loadProviders, resetChainState, type Provider } from "@/lib/llm/chain";

const ok = (content: string) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
const status = (code: number) => new Response("{}", { status: code });

function fakeFetch(responses: (() => Response)[]) {
  const seen: string[] = [];
  const fn = (async (url: string, init: RequestInit) => {
    seen.push(`${new URL(url).host} ${(init.headers as Record<string, string>).Authorization}`);
    const next = responses.shift();
    if (!next) throw new Error("no more responses");
    return next();
  }) as unknown as typeof fetch;
  return { fn, seen };
}

const providers: Provider[] = [
  { name: "groq", url: "https://groq.test/v1", model: "m", keys: ["g1", "g2"] },
  { name: "gemini", url: "https://gemini.test/v1", model: "m", keys: ["k1"] },
];
const validate = (j: unknown) => j as { ok: boolean };

beforeEach(() => resetChainState());

describe("callLLM", () => {
  it("rotates to the next key on 429", async () => {
    const f = fakeFetch([() => status(429), () => ok('{"ok":true}')]);
    const r = await callLLM([], { providers, validate, fetchImpl: f.fn });
    expect(r.provider).toBe("groq");
    expect(f.seen).toEqual(["groq.test Bearer g1", "groq.test Bearer g2"]);
  });

  it("fails over to the next provider when all keys fail", async () => {
    const f = fakeFetch([() => status(429), () => status(500), () => ok('```json\n{"ok":true}\n```')]);
    const r = await callLLM([], { providers, validate, fetchImpl: f.fn });
    expect(r.provider).toBe("gemini");
  });

  it("skips keys still cooling down", async () => {
    const f = fakeFetch([() => status(429), () => status(429), () => status(429)]);
    await expect(callLLM([], { providers, validate, fetchImpl: f.fn })).rejects.toBeInstanceOf(AllProvidersFailedError);
    const f2 = fakeFetch([]);
    await expect(callLLM([], { providers, validate, fetchImpl: f2.fn })).rejects.toBeInstanceOf(AllProvidersFailedError);
    expect(f2.seen).toEqual([]);
  });

  it("treats malformed JSON as a failure and moves on", async () => {
    const f = fakeFetch([() => ok("not json"), () => ok('{"ok":true}')]);
    expect((await callLLM([], { providers, validate, fetchImpl: f.fn })).data).toEqual({ ok: true });
  });

  it("network errors / timeouts fall through", async () => {
    const f = fakeFetch([
      () => { throw new DOMException("timeout", "TimeoutError"); },
      () => ok('{"ok":true}'),
    ]);
    expect((await callLLM([], { providers, validate, fetchImpl: f.fn })).provider).toBe("groq");
  });

  it("no providers configured → AllProvidersFailedError", async () => {
    await expect(callLLM([], { providers: [], validate })).rejects.toBeInstanceOf(AllProvidersFailedError);
  });
});

describe("loadProviders", () => {
  it("reads comma-separated keys in PROVIDER_ORDER and skips providers without keys", () => {
    const p = loadProviders({ PROVIDER_ORDER: "gemini,groq,openrouter", GROQ_API_KEYS: "a, b", GEMINI_API_KEYS: "c", OPENROUTER_API_KEYS: "" });
    expect(p.map((x) => [x.name, x.keys])).toEqual([["gemini", ["c"]], ["groq", ["a", "b"]]]);
  });
});

it("extractJson tolerates fences", () => expect(extractJson('Sure:\n```json\n{"a":1}\n```')).toEqual({ a: 1 }));

import { modelFields } from "@/lib/llm/chain";

it("modelFields: OpenRouter model list → native fallback; gpt-oss → low reasoning", () => {
  expect(modelFields({ name: "openrouter", url: "", model: "a:free, b:free", keys: [] })).toEqual({ model: "a:free", models: ["a:free", "b:free"] });
  expect(modelFields({ name: "groq", url: "", model: "openai/gpt-oss-120b", keys: [] })).toEqual({ model: "openai/gpt-oss-120b", reasoning_effort: "low" });
  expect(modelFields({ name: "gemini", url: "", model: "gemini-flash-latest", keys: [] })).toEqual({ model: "gemini-flash-latest", reasoning_effort: "none" });
  expect(modelFields({ name: "openrouter", url: "", model: "x:free", keys: [] })).toEqual({ model: "x:free" });
});

it("waits once for a short retry-after when every key is rate-limited, then succeeds", async () => {
  let t = 0;
  const now = () => t;
  const calls: number[] = [];
  const fn = (async () => {
    calls.push(t);
    if (calls.length <= 3) return new Response("{}", { status: 429, headers: { "retry-after": "1" } });
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }), { status: 200 });
  }) as unknown as typeof fetch;
  const realSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = ((cb: () => void, ms: number) => { t += ms; cb(); return 0; }) as unknown as typeof setTimeout;
  try {
    const r = await callLLM([], { providers, validate, fetchImpl: fn, now });
    expect(r.data).toEqual({ ok: true });
    expect(calls.length).toBe(4);
  } finally {
    globalThis.setTimeout = realSetTimeout;
  }
});

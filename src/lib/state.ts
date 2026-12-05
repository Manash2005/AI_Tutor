import { detectStyle, type Style } from "./language";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

export type Action = "redirect" | "clarify" | "hint" | "summary" | "reveal";

export type Message = {
  role: "learner" | "tutor";
  text: string;
  action?: Action;
  hintLevel?: 1 | 2;
};

export const LANGUAGES = { auto: "Auto", en: "English", hi: "Hindi", es: "Spanish" } as const;
export type Lang = keyof typeof LANGUAGES;
export const isLang = (v: unknown): v is Lang => typeof v === "string" && Object.hasOwn(LANGUAGES, v);

export type RunState = {
  v: 1;
  lang?: Lang; // reply language for the run ("auto" mirrors the learner), signed so it can't change mid-run
  runId: string;
  turn: number; // learner turns consumed (0–3)
  hintsGiven: number; // 0–2
  clarificationUsed: boolean;
  ended: boolean;
  outcome: "correct" | "revealed" | null;
  revealReason: "requested" | "final_incorrect" | "final_off_topic" | null;
  history: Message[];
  misconceptions: string[];
};

export const MAX_TURNS = 3;
export const MAX_HINTS = 2;

export function newRunState(lang: Lang = "auto"): RunState {
  return {
    v: 1,
    lang,
    runId: randomUUID(),
    turn: 0,
    hintsGiven: 0,
    clarificationUsed: false,
    ended: false,
    outcome: null,
    revealReason: null,
    history: [],
    misconceptions: [],
  };
}

function secret(): string {
  const s = process.env.STATE_SECRET;
  if (!s || s.length < 16) throw new Error("STATE_SECRET is missing or shorter than 16 chars");
  return s;
}

const mac = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

// State travels with the client (serverless has no memory); the HMAC stops counter tampering.
export function signState(state: RunState): string {
  const payload = Buffer.from(JSON.stringify(state)).toString("base64url");
  return `${payload}.${mac(payload)}`;
}

export function verifyState(token: unknown): RunState | null {
  if (typeof token !== "string" || token.length > 64_000) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(mac(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const state = JSON.parse(Buffer.from(payload, "base64url").toString()) as RunState;
    return state.v === 1 ? state : null;
  } catch {
    return null;
  }
}

/** Display-friendly view for the browser (the token itself is opaque to the UI). */
export function publicView(state: RunState) {
  return {
    runId: state.runId,
    lang: state.lang ?? "auto",
    turn: state.turn,
    maxTurns: MAX_TURNS,
    hintsGiven: state.hintsGiven,
    maxHints: state.clarificationUsed ? 1 : MAX_HINTS,
    clarificationUsed: state.clarificationUsed,
    ended: state.ended,
    history: state.history,
  };
}

/** Language for this turn: the run's fixed language, or the learner's own style in Auto mode. */
export function replyStyle(lang: Lang | undefined, learnerText: string): Style {
  return !lang || lang === "auto" ? detectStyle(learnerText) : lang;
}

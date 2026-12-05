// Turn orchestrator: sanitise → classify/assess (LLM, else labelled fallback) → cross-check
// → state machine decides → compose safe tutor text → new state + summary.

import { REFERENCE } from "./concept";
import { MISCONCEPTION_TEXT, NEXT_STEPS, classify, fallbackAssess, isAskingForAnswer, isGuess, isInjection, isPlainSolutionRequest } from "./fallback";
import { grade, leaksAnswer } from "./grader";
import { reasonsFor, templatesFor } from "./i18n";
import { AllProvidersFailedError, callLLM } from "./llm/chain";
import { AssessmentSchema, type Assessment } from "./llm/schema";
import { CANARY, buildMessages } from "./prompts";
import { MAX_TURNS, replyStyle, type Action, type RunState } from "./state";
import { applyDecision, decide, labelFor, type Decision, type Label } from "./stateMachine";

export { MAX_INPUT_CHARS } from "./limits";
import { MAX_INPUT_CHARS } from "./limits";

export type AssessFn = (state: RunState, text: string) => Promise<Assessment>;

export class RunEndedError extends Error {}

export type TurnResult = {
  state: RunState;
  tutor: { text: string; action: Action; hintLevel?: 1 | 2 };
  summary?: { label: Label; reason: string; nextStep: string; observed: string[] };
  solution?: { steps: typeof REFERENCE.steps; index: number; inspected: number };
  fallbackUsed: boolean; // AI provider unavailable → rule-based tutor answered
  guarded: boolean; // AI reply failed a safety check → template used instead
};

export const llmAssess: AssessFn = async (state, text) =>
  (await callLLM(buildMessages(state, text), { validate: (j) => AssessmentSchema.parse(j) })).data;

export function sanitize(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, MAX_INPUT_CHARS);
}

// Numbers in a guess, minus ones every hint may mention (bounds and target).
const guessedNumbers = (t: string) => (t.match(/\d+/g) ?? []).filter((n) => !["0", "8", "31"].includes(n));

const capitalize = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const PROMPT_LEAK = /security rules|only source of truth|learner_message|app context|reference trace \(secret/i;

function safe(text: string | undefined, hintLevel: 0 | 1 | 2): text is string {
  return !!text && !text.includes(CANARY) && !PROMPT_LEAK.test(text) && !(hintLevel > 0 && leaksAnswer(text, hintLevel));
}

export async function takeTurn(
  state: RunState,
  input: { message?: unknown; showSolution?: boolean },
  assess: AssessFn = llmAssess,
): Promise<TurnResult> {
  if (state.ended || state.turn >= MAX_TURNS) throw new RunEndedError("This run has ended. Start a new run.");

  const text = input.showSolution ? "Show me the solution." : sanitize(input.message);
  let a: Assessment;
  let usedLLM = false;
  let fallbackUsed = false;

  if (input.showSolution) {
    a = { ...fallbackAssess(text), intent: "solution_request", verdict: "not_applicable" };
  } else if (classify(text) === "empty" || isInjection(text)) {
    // Deterministic: no need to spend a model call, and injection text never reaches the model.
    a = fallbackAssess(text);
  } else {
    try {
      a = await assess(state, text);
      usedLLM = true;
    } catch (err) {
      // Attempts list holds provider#keyIndex + status only, never key values.
      console.warn("LLM unavailable, using fallback:", err instanceof AllProvidersFailedError ? err.attempts.join("; ") : String(err));
      a = fallbackAssess(text);
      fallbackUsed = true;
    }
  }

  // App owns the reveal: an AI "solution_request" counts only if the message plainly asks for the answer.
  // "Is it index 5? yes/no" or "let's play a game" become help requests (a hint, never the answer).
  let overridden = false;
  // "What's the answer?" / "answer kya hai" is a question, not a reveal command: always a help request.
  if (usedLLM && isAskingForAnswer(text) && a.intent !== "help_request" && a.intent !== "injection") {
    a = { ...a, intent: "help_request", verdict: "not_applicable" };
    overridden = true; // the model's reply was written for another intent, so use a template hint
  }
  if (usedLLM && a.intent === "solution_request" && !isPlainSolutionRequest(text)) {
    a = { ...a, intent: "help_request", verdict: "not_applicable" };
    overridden = true; // the model's reply was written for a reveal, so don't reuse it
  }

  // Cross-check: never accept "correct" when the deterministic grader sees a wrong method,
  // a wrong final index, or almost no trace. Missing evidence alone is not enough (phrasing varies).
  let verdict = a.verdict;
  const g = grade(text);
  if (a.intent === "answer" && verdict === "correct" && (g.linearScan || g.wrongFinal || g.score <= 1)) verdict = "partial";
  const llmAgrees = usedLLM && verdict === a.verdict && !overridden;

  const d: Decision = decide(state, a.intent, verdict);
  let guarded = false;
  const pick = (llmText: string | undefined, level: 0 | 1 | 2, template: string) => {
    if (usedLLM && safe(llmText, level)) return llmText;
    if (usedLLM) guarded = true;
    return template;
  };

  // Language for app-owned text this turn (the button has no text, so use the learner's last message).
  const lastLearner = state.history.filter((m) => m.role === "learner").at(-1)?.text ?? "";
  const style = replyStyle(state.lang, input.showSolution ? lastLearner : text);
  const T = templatesFor(style);
  let tutorText: string;
  switch (d.action) {
    case "redirect":
      tutorText = ["off_topic", "empty", "injection"].includes(a.intent) ? pick(a.reply, 1, T.redirect) : T.redirect;
      break;
    case "clarify":
      tutorText = pick(a.clarifying_question, 1, T.clarify);
      break;
    case "hint":
      {
        const level = d.hintLevel!;
        const guess = isGuess(text);
        // Fallback hint matches where the learner is: already started from the middle, or not yet.
        const template = g.score >= 1 && !g.linearScan ? T.hintProgress[level] : T.hint[level];
        // A reply that repeats the guessed number risks confirming it: use the template instead.
        const echoesGuess = guess && guessedNumbers(text).some((n) => new RegExp(`\\b${n}\\b`).test(a.reply));
        const body = llmAgrees && !echoesGuess ? pick(a.reply, level, template) : template;
        if (echoesGuess && usedLLM) guarded = true;
        // The "won't just tell you" / "won't confirm guesses" lines are added by the app, so they always appear.
        tutorText = isAskingForAnswer(text) ? `${T.askNudge} ${body}` : guess ? `${T.guessNudge} ${body}` : body;
      }
      break;
    case "summary":
      tutorText = pick(a.reply, 0, T.affirm);
      break;
    case "reveal": {
      const intro =
        d.revealReason === "requested" ? T.solutionAck
        : d.revealReason === "final_off_topic" ? T.finalOffTopic
        : llmAgrees ? pick(a.reply, 0, T.finalIncorrect)
        : T.finalIncorrect;
      tutorText = `${intro}\n\n${pick(a.explanation, 0, T.explanation)}`;
      break;
    }
  }

  const next = applyDecision(state, d, text, tutorText, d.action === "summary" ? undefined : a.misconception);
  const result: TurnResult = { state: next, tutor: { text: tutorText, action: d.action, hintLevel: d.hintLevel }, fallbackUsed, guarded };

  const label = labelFor(next);
  if (label) {
    const hints = next.hintsGiven;
    const R = reasonsFor(style);
    const reason =
      label === "Demonstrated Understanding" ? R.demonstrated
      : label === "Developing" ? R.developing(hints)
      : next.revealReason === "requested" ? R.requested
      : next.revealReason === "final_off_topic" ? R.finalOffTopic
      : R.finalIncorrect;
    // Evidence + tailored next step only make sense when the learner actually attempted the trace.
    const attempted = next.outcome === "correct" || next.revealReason === "final_incorrect";
    const evidence = attempted && usedLLM && safe(a.evidence, 0) ? ` ${capitalize(a.evidence)}` : "";
    const gap = label === "Demonstrated Understanding" ? "none" : next.misconceptions.at(-1) ?? "incomplete_trace";
    result.summary = {
      label,
      reason: reason + evidence,
      nextStep: attempted && usedLLM && safe(a.next_step, 0) ? capitalize(a.next_step) : NEXT_STEPS[gap] ?? NEXT_STEPS.incomplete_trace,
      // Misconceptions detected during the run, shown only after it ends (showing them earlier would be an uncounted hint).
      observed:
        label === "Demonstrated Understanding"
          ? []
          : next.misconceptions.map((m) => MISCONCEPTION_TEXT[m]).filter((t): t is string => Boolean(t)),
    };
  }
  if (d.action === "reveal") {
    result.solution = { steps: REFERENCE.steps, index: REFERENCE.index, inspected: REFERENCE.steps.length };
  }
  return result;
}

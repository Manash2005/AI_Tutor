// Turn orchestrator: sanitise → classify/assess (LLM, else labelled fallback) → cross-check
// → state machine decides → compose safe tutor text → new state + summary.

import { REFERENCE } from "./concept";
import { NEXT_STEPS, TEMPLATES, classify, fallbackAssess, isInjection, isPlainSolutionRequest } from "./fallback";
import { grade, leaksAnswer } from "./grader";
import { AllProvidersFailedError, callLLM } from "./llm/chain";
import { AssessmentSchema, type Assessment } from "./llm/schema";
import { CANARY, buildMessages } from "./prompts";
import { MAX_TURNS, type Action, type RunState } from "./state";
import { applyDecision, decide, labelFor, type Decision, type Label } from "./stateMachine";

export const MAX_INPUT_CHARS = 2000;

export type AssessFn = (state: RunState, text: string) => Promise<Assessment>;

export class RunEndedError extends Error {}

export type TurnResult = {
  state: RunState;
  tutor: { text: string; action: Action; hintLevel?: 1 | 2 };
  summary?: { label: Label; reason: string; nextStep: string };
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

  let tutorText: string;
  switch (d.action) {
    case "redirect":
      tutorText = ["off_topic", "empty", "injection"].includes(a.intent) ? pick(a.reply, 1, TEMPLATES.redirect) : TEMPLATES.redirect;
      break;
    case "clarify":
      tutorText = pick(a.clarifying_question, 1, TEMPLATES.clarify);
      break;
    case "hint":
      tutorText = llmAgrees ? pick(a.reply, d.hintLevel!, TEMPLATES.hint[d.hintLevel!]) : TEMPLATES.hint[d.hintLevel!];
      break;
    case "summary":
      tutorText = pick(a.reply, 0, TEMPLATES.affirm);
      break;
    case "reveal": {
      const intro =
        d.revealReason === "requested" ? TEMPLATES.solutionAck
        : d.revealReason === "final_off_topic" ? TEMPLATES.finalOffTopic
        : llmAgrees ? pick(a.reply, 0, TEMPLATES.finalIncorrect)
        : TEMPLATES.finalIncorrect;
      tutorText = `${intro}\n\n${pick(a.explanation, 0, TEMPLATES.explanation)}`;
      break;
    }
  }

  const next = applyDecision(state, d, text, tutorText, a.misconception);
  const result: TurnResult = { state: next, tutor: { text: tutorText, action: d.action, hintLevel: d.hintLevel }, fallbackUsed, guarded };

  const label = labelFor(next);
  if (label) {
    const hints = next.hintsGiven;
    const reason =
      label === "Demonstrated Understanding" ? "You gave a complete, correct trace before receiving any hint."
      : label === "Developing" ? `You reached the correct trace after ${hints} hint${hints === 1 ? "" : "s"}.`
      : next.revealReason === "requested" ? "You asked for the worked solution before completing the trace."
      : next.revealReason === "final_off_topic" ? "The final turn did not include an attempt at the trace, so the worked solution was needed."
      : "The trace was still incomplete or incorrect on the final turn, so the worked solution was needed.";
    // Evidence + tailored next step only make sense when the learner actually attempted the trace.
    const attempted = next.outcome === "correct" || next.revealReason === "final_incorrect";
    const evidence = attempted && usedLLM && safe(a.evidence, 0) ? ` ${capitalize(a.evidence)}` : "";
    const gap = label === "Demonstrated Understanding" ? "none" : next.misconceptions.at(-1) ?? "incomplete_trace";
    result.summary = {
      label,
      reason: reason + evidence,
      nextStep: attempted && usedLLM && safe(a.next_step, 0) ? capitalize(a.next_step) : NEXT_STEPS[gap] ?? NEXT_STEPS.incomplete_trace,
    };
  }
  if (d.action === "reveal") {
    result.solution = { steps: REFERENCE.steps, index: REFERENCE.index, inspected: REFERENCE.steps.length };
  }
  return result;
}

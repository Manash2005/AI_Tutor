import { MAX_HINTS, MAX_TURNS, type Action, type RunState } from "./state";

export type Intent = "answer" | "help_request" | "solution_request" | "off_topic" | "injection" | "empty";
export type Verdict = "correct" | "partial" | "incorrect" | "needs_clarification" | "not_applicable";

export type Decision = {
  action: Action;
  hintLevel?: 1 | 2;
  revealReason?: "requested" | "final_incorrect" | "final_off_topic";
};

export type Label = "Demonstrated Understanding" | "Developing" | "Getting Started";

/**
 * The whole tutoring flow. Pure: the LLM only supplies intent + verdict,
 * the app decides what happens. Caller must reject runs that already ended.
 */
export function decide(state: RunState, intent: Intent, verdict: Verdict): Decision {
  if (state.ended || state.turn >= MAX_TURNS) throw new Error("Run has ended");
  const turn = state.turn + 1;
  const finalTurn = turn === MAX_TURNS;

  if (intent === "solution_request") return { action: "reveal", revealReason: "requested" };

  if (intent === "empty" || intent === "off_topic" || intent === "injection") {
    return finalTurn ? { action: "reveal", revealReason: "final_off_topic" } : { action: "redirect" };
  }

  if (intent === "answer" && verdict === "correct") return { action: "summary" };

  if (turn === 1 && verdict === "needs_clarification" && !state.clarificationUsed) {
    return { action: "clarify" };
  }

  if (finalTurn) return { action: "reveal", revealReason: "final_incorrect" };

  const maxHints = state.clarificationUsed ? 1 : MAX_HINTS;
  if (state.hintsGiven < maxHints) return { action: "hint", hintLevel: (state.hintsGiven + 1) as 1 | 2 };

  // Hint budget spent before the final turn (not reachable in 3 turns, kept as a safe default).
  return { action: "redirect" };
}

export function applyDecision(state: RunState, d: Decision, learnerText: string, tutorText: string, misconception?: string): RunState {
  const ended = d.action === "summary" || d.action === "reveal";
  return {
    ...state,
    turn: state.turn + 1,
    hintsGiven: state.hintsGiven + (d.action === "hint" ? 1 : 0),
    clarificationUsed: state.clarificationUsed || d.action === "clarify",
    ended,
    outcome: d.action === "summary" ? "correct" : d.action === "reveal" ? "revealed" : null,
    revealReason: d.revealReason ?? null,
    history: [
      ...state.history,
      { role: "learner", text: learnerText },
      { role: "tutor", text: tutorText, action: d.action, ...(d.hintLevel ? { hintLevel: d.hintLevel } : {}) },
    ],
    misconceptions:
      misconception && misconception !== "none" && !state.misconceptions.includes(misconception)
        ? [...state.misconceptions, misconception]
        : state.misconceptions,
  };
}

/** Label is computed from state only. A clarification never lowers it. */
export function labelFor(state: RunState): Label | null {
  if (!state.ended) return null;
  if (state.outcome === "revealed") return "Getting Started";
  return state.hintsGiven === 0 ? "Demonstrated Understanding" : "Developing";
}

import type { TraceStep } from "@/lib/concept";

export type Action = "redirect" | "clarify" | "hint" | "summary" | "reveal";

export type ChatMessage = { role: "learner" | "tutor"; text: string; action?: Action; hintLevel?: 1 | 2 };

export type RunView = {
  runId: string;
  lang: "auto" | "en" | "hi" | "es";
  turn: number;
  maxTurns: number;
  hintsGiven: number;
  maxHints: number;
  clarificationUsed: boolean;
  ended: boolean;
  history: ChatMessage[];
};

export type Summary = {
  label: "Demonstrated Understanding" | "Developing" | "Getting Started";
  reason: string;
  nextStep: string;
  observed: string[];
};

export type Solution = { steps: TraceStep[]; index: number; inspected: number };

export type TurnResponse = {
  token: string;
  view: RunView;
  tutor: { text: string; action: Action; hintLevel?: 1 | 2 };
  summary: Summary | null;
  solution: Solution | null;
  fallbackUsed: boolean;
};

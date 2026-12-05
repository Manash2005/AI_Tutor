import type { Assessment } from "@/lib/llm/schema";
import type { AssessFn } from "@/lib/tutor";

export const SAMPLE_CORRECT =
  "low = 0, high = 8. Iteration 1: mid = 4, array[4] = 23, 31 is greater, so low = 5. Iteration 2: mid = 6, array[6] = 38, 31 is smaller, so high = 5. Iteration 3: mid = 5, array[5] = 31, found at index 5. Three middle elements inspected.";
export const SAMPLE_PARTIAL = "The first mid is 4 and the value is 23. Since 31 is bigger I go right. It ends at index 5.";
export const SAMPLE_INCORRECT = "Binary Search checks 3, 8, 12, 17, 23 and 31 one by one, so 6 elements are inspected.";

export function assessment(over: Partial<Assessment> = {}): Assessment {
  return {
    intent: "answer",
    verdict: "incorrect",
    checkpoints: {},
    misconception: "incomplete_trace",
    missing: [],
    reply: "What middle index does floor((0 + 8) / 2) give you, and how does that element compare with 31?",
    clarifying_question: undefined,
    explanation: "Worked explanation from the model.",
    evidence: "You identified the first comparison.",
    next_step: "Write the full trace as a table.",
    ...over,
  };
}

/** Fake LLM that returns queued assessments in order and records calls. */
export function fakeLLM(...queue: Partial<Assessment>[]): AssessFn & { calls: number } {
  const fn = Object.assign(
    async () => {
      fn.calls++;
      const next = queue.shift();
      if (!next) throw new Error("unexpected LLM call");
      return assessment(next);
    },
    { calls: 0 },
  );
  return fn;
}

export const failingLLM: AssessFn = async () => {
  throw new Error("provider down");
};

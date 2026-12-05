// Concept Card (Binary Search) — single source of truth for prompts, grader, UI and reveal.

export const ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56] as const;
export const TARGET = 31;

export const LEARNING_OBJECTIVE =
  "Explain how Binary Search works on a sorted array, trace the changes to its search boundaries, and identify the position of a target element.";

export type TraceStep = {
  iteration: number;
  low: number;
  high: number;
  mid: number;
  value: number;
  decision: string;
};

export function binarySearchTrace(arr: readonly number[], target: number) {
  const steps: TraceStep[] = [];
  let low = 0;
  let high = arr.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const value = arr[mid];
    const step = { iteration: steps.length + 1, low, high, mid, value };
    if (value === target) {
      steps.push({ ...step, decision: "Target found" });
      return { steps, index: mid };
    }
    if (value < target) {
      low = mid + 1;
      steps.push({ ...step, decision: `${target} is greater. Set low = ${low}` });
    } else {
      high = mid - 1;
      steps.push({ ...step, decision: `${target} is smaller. Set high = ${high}` });
    }
  }
  return { steps, index: -1 };
}

export const REFERENCE = binarySearchTrace(ARRAY, TARGET);

export const LEARNING_NOTES = `Binary Search finds an element in a collection sorted in ascending order by repeatedly halving the search range.
1. Initialise low to the first index and high to the last index.
2. mid = floor((low + high) / 2).
3. If array[mid] equals the target, it is found. If array[mid] < target, search the right half: low = mid + 1. If array[mid] > target, search the left half: high = mid - 1.
4. Repeat while low <= high.
5. If low > high, the target is not present.
Input must be sorted ascending. Indexing starts at zero. Each iteration eliminates about half of the remaining range. Time O(log n). Auxiliary space (iterative) O(1). All elements are distinct.`;

export const CHECKPOINTS = [
  "Why Binary Search requires sorted input",
  "How the middle index is calculated",
  "Why one half of the search range can be discarded",
  "How low and high are updated",
  "Why the algorithm terminates when the target is found or the search range becomes invalid",
] as const;

export const HINT_INTENTS = {
  1: "Guide the learner to calculate the first middle index and compare its value with the target.",
  2: "Help the learner narrow the remaining search range based on the first comparison, without directly revealing the final answer.",
} as const;

// Optional stretch: code-evaluation test cases from the card.
export const CODE_TEST_CASES = [
  { arr: [3, 8, 12, 17, 23, 31, 38, 42, 56], target: 31, expected: 5 },
  { arr: [2, 5, 9, 14, 18, 21, 27], target: 2, expected: 0 },
  { arr: [2, 5, 9, 14, 18, 21, 27], target: 27, expected: 6 },
  { arr: [1, 4, 7, 10, 13], target: 6, expected: -1 },
  { arr: [], target: 9, expected: -1 },
  { arr: [8], target: 8, expected: 0 },
] as const;

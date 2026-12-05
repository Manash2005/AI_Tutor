// Deterministic checks against the Concept Card. Used to cross-check LLM verdicts,
// to power the labelled offline fallback, and to stop hints leaking the answer.
// shortcut: regex heuristics, tuned to the card's single practice problem only.

export type GradeReport = {
  initialBounds: boolean;
  midSequence: boolean;
  updates: boolean;
  finalIndex: boolean;
  count: boolean;
  linearScan: boolean;
  wrongFinal: boolean; // states a final index other than 5
  score: number; // 0–5 checkpoints satisfied
  complete: boolean;
};

const N = "\\s*(?:=|:|is|was|becomes|became|to|equals|->|→)?\\s*";

// A table row like "| 1 | 0 | 8 | 4 | 23 |": the numbers appear in order on one line.
function hasRow(text: string, nums: number[]): boolean {
  return text.split("\n").some((line) => {
    const found = (line.match(/\d+/g) ?? []).map(Number);
    let i = 0;
    for (const n of found) if (n === nums[i]) i++;
    return i === nums.length;
  });
}

const LOW = "(?:low|lo|l)";
const HIGH = "(?:high|hi|h)";

function midsMentioned(text: string): number[] {
  const re = new RegExp(`\\b(?:mid(?:dle|point)?|m)(?:\\s*index)?${N}(\\d+)`, "gi");
  return [...text.matchAll(re)].map((m) => Number(m[1]));
}

function isSubsequence(seq: number[], of: number[]): boolean {
  let i = 0;
  for (const n of of) if (n === seq[i]) i++;
  return i === seq.length;
}

export function grade(raw: string): GradeReport {
  const text = raw.toLowerCase();
  const tableTrace = hasRow(text, [0, 8, 4, 23]) && hasRow(text, [5, 8, 6, 38]) && hasRow(text, [5, 5, 5, 31]);

  const initialBounds =
    tableTrace ||
    (new RegExp(`\\b${LOW}${N}0\\b`).test(text) && new RegExp(`\\b${HIGH}${N}8\\b`).test(text));

  const midSequence =
    tableTrace ||
    isSubsequence([4, 6, 5], midsMentioned(text)) ||
    /\bmid[^.\n]{0,40}\b4\b\D{1,20}\b6\b\D{1,20}\b5\b/.test(text);

  const updates =
    tableTrace ||
    (new RegExp(`\\b${LOW}${N}5\\b`).test(text) && new RegExp(`\\b${HIGH}${N}5\\b`).test(text));

  const finalIndex =
    /(?:found|located|present|target)[^.\n]{0,30}\b(?:index|position)\s*(?:=|:|is|of)?\s*5\b/.test(text) ||
    /\b(?:index|position)\s*(?:=|:|is)?\s*5\b[^.\n]{0,20}(?:found|target)/.test(text) ||
    /\bfound at (?:index )?5\b/.test(text) ||
    /\b(?:final|answer)[^.\n]{0,20}\b(?:index\s*)?5\b/.test(text) ||
    /\bends? at index 5\b/.test(text) ||
    /\bfound\b[^.\n]{0,15}(?:->|→|at|:)\s*(?:index\s*)?5\b/.test(text);

  const count =
    /\b(?:3|three)\b[^.\n]{0,25}\b(?:middle|mid\w*|elements?|comparisons?|iterations?|inspect\w*|checks?|steps?)\b/.test(text) ||
    /\b(?:inspect\w*|compar\w*|check\w*|iteration\w*)\b[^.\n]{0,25}\b(?:3|three)\b/.test(text);

  const linearScan =
    /one by one|linear(?:ly)?|each element in order|sequential/.test(text) || /\b3\D+8\D+12\D+17\b/.test(text);

  const wrongFinal =
    !finalIndex && /(?:found|located|ends?)[^.\n]{0,30}\b(?:index|position)\s*(?:=|:|is|of)?\s*(?!5\b)\d+\b/.test(text);

  const score = [initialBounds, midSequence, updates, finalIndex, count].filter(Boolean).length;
  return { initialBounds, midSequence, updates, finalIndex, count, linearScan, wrongFinal, score, complete: score === 5 && !linearScan };
}

/** Phrases that would give away the remaining answer before the reveal. */
const LEAKS_ANY: RegExp[] = [
  /found\s+at\s+(?:index\s*)?5\b/i,
  /\b(?:target|31)\s+(?:is\s+)?(?:at|in)\s+(?:index|position)\s*5\b/i,
  /\bindex\s*(?:=|is)?\s*5\b[^.\n]{0,20}\b(?:found|answer|target)\b/i,
  /\bhigh\s*(?:=|becomes|to|is)\s*5\b/i,
  /\bmid\w*\s*(?:index\s*)?(?:=|is|becomes)\s*5\b/i,
  /\b(?:3|three)\s+(?:middle|mid)\b/i,
  /\b4\s*,\s*6\s*,\s*5\b/,
  // Stating where the target ends up is the final answer.
  /\b(?:ends?(?: up)?|lands?|is|found|located|sits|appears)\b[^.!?]{0,25}\b(?:at|in)\s+(?:index|position)\s*5\b/i,
  // Confirming the learner's guessed final answer is also a giveaway.
  /\b(?:correct\w*|right|good|nice|well done|perfect\w*|great|excellent|spot on|exactly|nailed|accurate\w*)\b[^.!?]{0,120}\b(?:final (?:index|position|answer)|target'?s? (?:index|position)|ends? at|found at|index 5|position 5)\b/i,
];
const LEAKS_HINT1: RegExp[] = [
  /\bmid\w*\s*(?:index\s*)?(?:=|is|becomes)\s*6\b/i,
  /\blow\s*(?:=|becomes|to|is)\s*5\b/i,
];

export function leaksAnswer(text: string, hintLevel: 0 | 1 | 2): boolean {
  const rules = hintLevel <= 1 ? [...LEAKS_ANY, ...LEAKS_HINT1] : LEAKS_ANY;
  return rules.some((r) => r.test(text));
}

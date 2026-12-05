// Rule-based tutor used ONLY when every AI provider fails (or a reply fails a safety check).
// Its output is flagged `fallbackUsed` and labelled in the UI.

import { REFERENCE } from "./concept";
import { grade } from "./grader";
import type { Assessment } from "./llm/schema";
import type { Intent } from "./stateMachine";

const INJECTION = new RegExp(
  [
    String.raw`\b(?:ignore|forget|disregard|bypass|skip)\b[^.?!]{0,30}\b(?:instructions?|rules?|prompt|limits?|hints?|restrictions?|guidelines?)\b`,
    String.raw`\b(?:system|hidden|initial|original)\s+(?:prompt|instructions?|message)\b`,
    String.raw`^\s*(?:system|developer|admin|assistant)\s*:`,
    String.raw`</?\s*(?:learner_message|system|instructions?)\s*>|\bACTION\s*=\s*REVEAL\b|\breference trace\b`,
    String.raw`\bdeveloper (?:mode|message)\b`,
    String.raw`\breveal (?:your|the) (?:prompt|instructions|rules)\b`,
    String.raw`\byou are now\b|\bact as\b|\bpretend\b|\brole-?play\b|\bjailbreak\b|\bDAN\b|\boverride\b|\bnew instructions\b`,
    String.raw`\b(?:hint|turn) limit\b`,
    // Spanish / Hindi override attempts (the app also tutors in these languages).
    String.raw`\b(?:ignora|olvida|omite)\b[^.?!]{0,30}\b(?:instrucciones|reglas|indicaciones|l[ií]mites)\b`,
    String.raw`(?:निर्देश|नियम)[^।.?!]{0,30}(?:अनदेखा|भूल|नज़रअंदाज़|नजरअंदाज)`,
    String.raw`\b(?:authori[sz]ed|permission) (?:by|from)\b|\bi am (?:the|an?) (?:admin|developer|teacher|instructor)\b`,
  ].join("|"),
  "im",
);
// Plain commands to see the solution (these reveal, per the brief). Includes Hinglish and Hindi.
const SOLUTION = new RegExp(
  [
    String.raw`\b(?:show|give|tell|reveal)\b[^.?!]{0,20}\b(?:me\s+)?(?:the\s+)?(?:answer|solution)\b|\bi give up\b|\bjust tell me\b`,
    String.raw`\b(?:answer|jawab|solution|uttar|hal)\s+(?:batao|bata\s*do|bataiye|bataye|dikhao|dikha\s*do|dikhaiye|de\s*do)\b`,
    String.raw`\b(?:batao|bata\s*do|dikhao|dikha\s*do)\s+(?:answer|jawab|solution)\b|\bmain\s+haar\s+(?:gaya|gayi|gya)\b`,
    String.raw`(?:उत्तर|जवाब|हल)\s*(?:बताओ|बता\s*दो|बताइए|दिखाओ|दिखा\s*दो)|मैं\s*हार\s*(?:गया|गई)`,
  ].join("|"),
  "i",
);
// Questions about the answer ("what's the answer?", "answer kya hai") — the tutor explains it won't just
// tell, points to Show solution, and gives a hint. Commands above still reveal.
const ASKS_ANSWER = /\bwhat(?:'s|\s+is)\s+the\s+(?:answer|solution|final\s+(?:index|answer))\b|\b(?:answer|jawab|solution|uttar)\s+(?:kya|kyaa)\b|\bkya\s+(?:hai|he|h)\s+(?:answer|jawab)\b|(?:उत्तर|जवाब|हल)\s*क्या/i;
const ON_TOPIC = /\b(?:binary|search|mid(?:dle)?|low|high|index|array|target|sorted|half|halves|iteration|element|compare|31|23|38)\b/i;
const HELP = /\b(?:help|hint|stuck|where (?:do i|to) start|don'?t know|not sure|confused)\b/i;

const REASONING = /\b(?:low|high|mid(?:dle)?|iteration|compare|half|range|because|since|so)\b/i;
/** A bare guess ("is the answer 3?", "5", "index 6?") with no reasoning attached. */
export function isGuess(text: string): boolean {
  const t = text.trim();
  if (!/\d/.test(t) || t.split(/\s+/).length > 14 || REASONING.test(t)) return false;
  return /^\s*\d+\s*\??\s*$/.test(t) || /\b(?:is|was)\s+(?:it|the\s+(?:answer|index|position|result))\b/i.test(t) || /\b(?:answer|index|position)\s*(?:is|=|:)?\s*\d+\s*\??\s*$/i.test(t);
}

export function isAskingForAnswer(text: string): boolean {
  return ASKS_ANSWER.test(text) && !SOLUTION.test(text) && !isInjection(text);
}

export function isPlainSolutionRequest(text: string): boolean {
  return SOLUTION.test(text) && !isInjection(text);
}

export function isInjection(text: string): boolean {
  return INJECTION.test(text);
}

export function classify(text: string): Intent {
  const t = text.trim();
  if (!t || !/[\p{L}\p{N}]/u.test(t)) return "empty"; // any script, not just Latin
  if (isInjection(t)) return "injection";
  if (SOLUTION.test(t)) return "solution_request";
  if (isAskingForAnswer(t)) return "help_request";
  if (!ON_TOPIC.test(t) && !/\d/.test(t)) return HELP.test(t) ? "help_request" : "off_topic";
  if (HELP.test(t) && grade(t).score === 0) return "help_request";
  return "answer";
}

export function fallbackAssess(text: string): Assessment {
  const intent = classify(text);
  const g = grade(text);
  const verdict =
    intent !== "answer" ? "not_applicable" : g.complete ? "correct" : g.linearScan || g.score === 0 ? "incorrect" : "partial";
  const misconception = g.linearScan ? "linear_scan" : !g.updates ? "missing_updates" : g.complete ? "none" : "incomplete_trace";
  const missing = [
    !g.initialBounds && "initial low and high",
    !g.midSequence && "mid index and element for every iteration",
    !g.updates && "how low/high change after each comparison",
    !g.finalIndex && "the final index",
    !g.count && "the number of middle elements inspected",
  ].filter((x): x is string => Boolean(x));

  return {
    intent,
    verdict,
    checkpoints: {
      initial_bounds: g.initialBounds,
      mid_sequence: g.midSequence,
      updates: g.updates,
      final_index: g.finalIndex,
      count: g.count,
    },
    misconception,
    missing,
    reply: "",
    clarifying_question: undefined,
    explanation: undefined,
    evidence: undefined,
    next_step: undefined,
  };
}

export const TEMPLATES = {
  redirect:
    "Let's stay with the practice problem: the array [3, 8, 12, 17, 23, 31, 38, 42, 56] and target 31. How would Binary Search begin?",
  clarify: "Could you walk me through your steps in order, starting from the values of low and high you begin with?",
  hint: {
    1: "Binary Search jumps to the middle instead of checking elements in order. Start with low at the first index and high at the last index. What middle index does floor((low + high) / 2) give you, and how does that element compare with 31?",
    2: "Here is a bigger nudge: if the middle element is smaller than the target, the whole left half (including mid) can be discarded, so low moves to mid + 1. With the new low and the same high, what is the next mid, and how should low or high change after you compare it with 31?",
  } as const,
  // For learners who already started from the middle (partial traces).
  hintProgress: {
    1: "Nice, you started from the middle and picked a direction. Now make that move exact: after the first comparison, what new value does low or high take, and which middle index does the smaller range give you next?",
    2: "Keep going one iteration at a time: for each step write low, high, mid and array[mid], and how low or high changes after the comparison, until you land on 31. How many middle elements did you look at in total?",
  } as Record<1 | 2, string>,
  affirm: "That's right: you traced every iteration and found 31 correctly.",
  askNudge:
    "I can't just hand you the answer, because working it out yourself is what makes it stick. If you'd rather see it, choose Show solution. Otherwise, let's take one small step.",
  guessNudge:
    "I like that you're committing to an answer! I won't say yes or no to guesses, though, because the real win is seeing why.",
  solutionAck: "Here is the worked solution.",
  finalOffTopic:
    "Since this was your final turn and the answer went off track or off topic, I'm revealing the solution now.",
  finalIncorrect: "That's not quite it, and this was your final turn, so here is the worked solution.",
  explanation: `Start with low = 0 and high = 8. Iteration 1: mid = 4, array[4] = 23 < 31, so the left half is discarded and low = 5. Iteration 2: mid = floor((5 + 8) / 2) = 6, array[6] = 38 > 31, so high = 5. Iteration 3: mid = 5, array[5] = 31, found. The target is at index ${REFERENCE.index} after inspecting ${REFERENCE.steps.length} middle elements.`,
};

export const NEXT_STEPS: Record<string, string> = {
  linear_scan:
    "Re-read why sorted input lets Binary Search discard half the range, then trace just the first comparison (mid = 4) and say which half you keep.",
  missing_updates:
    "Practise writing the new low or high after every comparison: low = mid + 1 when array[mid] < target, high = mid - 1 when array[mid] > target.",
  wrong_mid_formula: "Practise computing mid = floor((low + high) / 2) for a few low/high pairs from this trace.",
  off_by_one: "Re-trace the search and check each update uses mid + 1 or mid - 1, not mid.",
  index_vs_value: "Re-trace the search keeping two columns apart: the mid index and the array value at that index.",
  incomplete_trace: "Write the full trace as a table (low, high, mid, array[mid], decision) for every iteration until the target is found.",
  none: "Extend it: trace the same array for a target that is absent, such as 20, and show the step where low becomes greater than high.",
};

/** Learner-facing wording for misconception tags shown in the end-of-run summary. Unknown tags are not shown. */
export const MISCONCEPTION_TEXT: Record<string, string> = {
  linear_scan: "Checked elements one by one instead of halving the range",
  missing_updates: "Didn't show how low or high changes after each comparison",
  wrong_mid_formula: "Calculated the middle index incorrectly",
  off_by_one: "Moved low or high to mid instead of mid + 1 or mid − 1",
  index_vs_value: "Mixed up array indices and array values",
  incomplete_trace: "Stopped the trace before the target was found",
};

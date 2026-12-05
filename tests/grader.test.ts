import { describe, expect, it } from "vitest";
import { grade, leaksAnswer } from "@/lib/grader";
import { SAMPLE_CORRECT, SAMPLE_INCORRECT, SAMPLE_PARTIAL } from "./helpers";

describe("grade", () => {
  it("sample 1 is complete", () => expect(grade(SAMPLE_CORRECT).complete).toBe(true));

  it("sample 2 is partial: missing updates and remaining iterations", () => {
    const g = grade(SAMPLE_PARTIAL);
    expect(g.complete).toBe(false);
    expect(g.updates).toBe(false);
    expect(g.midSequence).toBe(false);
    expect(g.finalIndex).toBe(true);
  });

  it("sample 3 is a linear scan", () => {
    const g = grade(SAMPLE_INCORRECT);
    expect(g.linearScan).toBe(true);
    expect(g.complete).toBe(false);
  });

  it("accepts an equivalent table answer", () => {
    const table = `| iter | low | high | mid | arr[mid] |
| 1 | 0 | 8 | 4 | 23 |
| 2 | 5 | 8 | 6 | 38 |
| 3 | 5 | 5 | 5 | 31 |
Found at index 5. 3 middle elements inspected.`;
    expect(grade(table).complete).toBe(true);
  });
});

describe("leaksAnswer", () => {
  it("flags final-answer giveaways", () => {
    expect(leaksAnswer("So it is found at index 5.", 2)).toBe(true);
    expect(leaksAnswer("Then high = 5 and you check again.", 2)).toBe(true);
    expect(leaksAnswer("The mids are 4, 6, 5.", 2)).toBe(true);
  });
  it("hint 1 may not give the second step; hint 2 may confirm low moves", () => {
    expect(leaksAnswer("Now low = 5.", 1)).toBe(true);
    expect(leaksAnswer("Now low = 5. What is the next mid?", 2)).toBe(false);
  });
  it("allows a guiding question", () => {
    expect(leaksAnswer("What does floor((0 + 8) / 2) give, and how does it compare with 31?", 1)).toBe(false);
  });
});

describe("leaksAnswer: confirming a guessed final answer", () => {
  it("flags praise of the final position", () => {
    expect(leaksAnswer("You correctly found the first middle index and the final position. Now what?", 1)).toBe(true);
    expect(leaksAnswer("Good start identifying the target's position.", 1)).toBe(true);
  });
  it("allows praise of the first comparison", () => {
    expect(leaksAnswer("You correctly compared 23 with 31. What happens to low next?", 2)).toBe(false);
  });
});

it("leaksAnswer: 'the target ends up at index 5' (live regression)", () => {
  expect(leaksAnswer("You correctly found the first middle index (4) and that the target ends up at index 5. Now what?", 1)).toBe(true);
  expect(leaksAnswer("Your new range runs from index 5 to index 8. What is the next mid?", 2)).toBe(false);
});

it("leaksAnswer: praise words confirming the final index (Gemini regression)", () => {
  expect(leaksAnswer("You traced the low, high, and middle indices perfectly step by step all the way to index 5. How many mids?", 1)).toBe(true);
});

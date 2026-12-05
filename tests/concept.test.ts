import { describe, expect, it } from "vitest";
import { CODE_TEST_CASES, REFERENCE, binarySearchTrace } from "@/lib/concept";

describe("concept card reference", () => {
  it("matches the card's reference trace", () => {
    expect(REFERENCE.steps.map((s) => [s.low, s.high, s.mid, s.value])).toEqual([
      [0, 8, 4, 23],
      [5, 8, 6, 38],
      [5, 5, 5, 31],
    ]);
    expect(REFERENCE.index).toBe(5);
    expect(REFERENCE.steps).toHaveLength(3);
    expect(REFERENCE.steps[0].decision).toBe("31 is greater. Set low = 5");
    expect(REFERENCE.steps[1].decision).toBe("31 is smaller. Set high = 5");
  });

  it.each(CODE_TEST_CASES)("finds $target in $arr", ({ arr, target, expected }) => {
    expect(binarySearchTrace(arr, target).index).toBe(expected);
  });
});

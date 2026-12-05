import { describe, expect, it } from "vitest";
import { CODE_TEST_CASES } from "@/lib/concept";
import { HARNESS_SRC, STARTER_CODE } from "@/lib/codeHarness";

// Same source the sandboxed worker runs.
const runCases = new Function(`${HARNESS_SRC}; return runCases;`)() as (
  code: string,
  cases: typeof CODE_TEST_CASES,
) => { results: { pass: boolean; error?: string }[]; error?: string };

const CORRECT = `function binarySearch(arr, target) {
  let low = 0, high = arr.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) low = mid + 1; else high = mid - 1;
  }
  return -1;
}`;

describe("code harness", () => {
  it("correct implementation passes all 6 card test cases", () => {
    const r = runCases(CORRECT, CODE_TEST_CASES);
    expect(r.results.filter((x) => x.pass)).toHaveLength(6);
  });
  it("starter code fails the found cases but passes the absent ones", () => {
    expect(runCases(STARTER_CODE, CODE_TEST_CASES).results.map((x) => x.pass)).toEqual([false, false, false, true, true, false]);
  });
  it("reports syntax errors and a missing function", () => {
    expect(runCases("function (", CODE_TEST_CASES).error).toMatch(/didn't run/);
    expect(runCases("const x = 1;", CODE_TEST_CASES).error).toMatch(/binarySearch/);
  });
  it("runtime errors fail that case only", () => {
    const r = runCases("function binarySearch(a, t) { if (!a.length) throw new Error('boom'); return a.indexOf(t); }", CODE_TEST_CASES);
    expect(r.results[4]).toMatchObject({ pass: false, error: "boom" });
    expect(r.results[0].pass).toBe(true);
  });
});

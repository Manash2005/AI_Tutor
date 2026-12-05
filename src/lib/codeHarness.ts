// Plain-JS source (not compiled TS) so it can be shipped verbatim into a sandboxed Web Worker.
// Defines runCases(code, cases) → { results, error? }.
export const HARNESS_SRC = String.raw`
function runCases(code, cases) {
  var fn;
  try {
    fn = new Function('"use strict";\n' + code + '\n;return typeof binarySearch === "function" ? binarySearch : null;')();
  } catch (e) {
    return { results: [], error: "Your code didn't run: " + (e && e.message ? e.message : String(e)) };
  }
  if (!fn) return { results: [], error: "Define a function named binarySearch(arr, target)." };
  var results = [];
  for (var i = 0; i < cases.length; i++) {
    var c = cases[i];
    try {
      var got = fn(c.arr.slice(), c.target);
      results.push({ arr: c.arr, target: c.target, expected: c.expected, got: got, pass: got === c.expected });
    } catch (e) {
      results.push({ arr: c.arr, target: c.target, expected: c.expected, got: null, pass: false, error: e && e.message ? e.message : String(e) });
    }
  }
  return { results: results };
}
`;

export const STARTER_CODE = `function binarySearch(arr, target) {
  let low = 0;
  let high = arr.length - 1;
  // Your loop here: return the index of target, or -1 if it isn't present.
  return -1;
}`;

export const MAX_CODE_CHARS = 5000;

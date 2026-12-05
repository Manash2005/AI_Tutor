"use client";

import { HARNESS_SRC, MAX_CODE_CHARS } from "./codeHarness";

export type CaseResult = { arr: number[]; target: number; expected: number; got: unknown; pass: boolean; error?: string };
export type SandboxResult = { results: CaseResult[]; error?: string; timeout?: boolean };

// Learner code NEVER runs on the server. It runs in the learner's browser inside:
//  1. an <iframe sandbox="allow-scripts"> — opaque origin: no access to this page's DOM, cookies or storage;
//  2. a CSP of default-src 'none' — no network (fetch/XHR/WebSocket/img) from the iframe or its workers;
//  3. a Web Worker started by the iframe — terminated after a time limit, so infinite loops can't hang anything.
const WORKER_SRC = `${HARNESS_SRC}
self.fetch = undefined; self.XMLHttpRequest = undefined; self.WebSocket = undefined;
self.importScripts = function () { throw new Error("importScripts is blocked"); };
self.onmessage = function (e) { self.postMessage(runCases(e.data.code, e.data.cases)); };`;

const SRCDOC = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; worker-src blob:">
<script>
var SRC = ${JSON.stringify(WORKER_SRC).replace(/</g, "\\u003c")};
window.addEventListener("message", function (e) {
  if (e.source !== window.parent) return;
  var d = e.data, done = false;
  var w = new Worker(URL.createObjectURL(new Blob([SRC], { type: "text/javascript" })));
  function finish(payload) { if (done) return; done = true; clearTimeout(t); w.terminate(); parent.postMessage(payload, "*"); }
  var t = setTimeout(function () { finish({ results: [], timeout: true }); }, d.timeoutMs);
  w.onmessage = function (m) { finish(m.data); };
  w.onerror = function (err) { if (err.preventDefault) err.preventDefault(); finish({ results: [], error: "Runtime error: " + (err.message || "unknown") }); };
  w.postMessage({ code: d.code, cases: d.cases });
});
parent.postMessage({ ready: true }, "*");
</script>`;

export function runInSandbox(
  code: string,
  cases: readonly { arr: readonly number[]; target: number; expected: number }[],
  timeoutMs = 2000,
): Promise<SandboxResult> {
  if (code.length > MAX_CODE_CHARS) return Promise.resolve({ results: [], error: `Keep your code under ${MAX_CODE_CHARS} characters.` });

  return new Promise((resolve) => {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.display = "none";
    iframe.srcdoc = SRCDOC;

    const cleanup = (r: SandboxResult) => {
      window.removeEventListener("message", onMessage);
      clearTimeout(guard);
      iframe.remove();
      resolve(r);
    };
    // Backstop in case the iframe itself never answers.
    const guard = setTimeout(() => cleanup({ results: [], timeout: true }), timeoutMs + 3000);

    function onMessage(e: MessageEvent) {
      if (e.source !== iframe.contentWindow) return; // only our sandbox
      if (e.data?.ready) {
        iframe.contentWindow?.postMessage({ code, cases: cases.map((c) => ({ ...c, arr: [...c.arr] })), timeoutMs }, "*");
        return;
      }
      const d = e.data as SandboxResult;
      cleanup({ results: Array.isArray(d?.results) ? d.results : [], error: typeof d?.error === "string" ? d.error : undefined, timeout: d?.timeout === true });
    }
    window.addEventListener("message", onMessage);
    document.body.appendChild(iframe);
  });
}

"use client";

import { Check, Clock, Play, RotateCcw, ShieldCheck, X } from "lucide-react";
import { motion } from "motion/react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MAX_CODE_CHARS, STARTER_CODE } from "@/lib/codeHarness";
import { CODE_TEST_CASES } from "@/lib/concept";
import { runInSandbox, type SandboxResult } from "@/lib/sandbox";
import { cn } from "@/lib/utils";

// Editor is browser-only (CodeMirror touches the DOM), so skip it during server rendering.
const CodeEditor = dynamic(() => import("./CodeEditor").then((m) => m.CodeEditor), {
  ssr: false,
  loading: () => <div className="h-[240px] rounded-xl bg-charcoal" aria-hidden="true" />,
});

const show = (v: unknown) => (v === undefined ? "undefined" : JSON.stringify(v));

/**
 * Bonus round (stretch goal): write Binary Search in JavaScript and run the card's test cases.
 * Unlocks only after a run ends, so it can never leak the answer or affect the tutoring flow.
 */
export function CodeLab({ onAllPassed }: { onAllPassed: () => void }) {
  const [code, setCode] = useState(STARTER_CODE);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SandboxResult | null>(null);

  async function run() {
    setRunning(true);
    const r = await runInSandbox(code, CODE_TEST_CASES);
    setResult(r);
    setRunning(false);
    if (r.results.length === CODE_TEST_CASES.length && r.results.every((x) => x.pass)) onAllPassed();
  }

  const total = CODE_TEST_CASES.length;
  const passed = result?.results.filter((r) => r.pass).length ?? 0;
  const allPassed = passed === total;

  return (
    <section aria-labelledby="codelab-title" className="glass min-w-0 rounded-2xl p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="codelab-title" className="text-xl font-semibold text-charcoal">
            Bonus round: write it in code
          </h2>
          <p className="mt-1 max-w-[60ch] text-sm text-sage">
            Implement <code className="rounded bg-forest/10 px-1 font-mono text-charcoal">binarySearch(arr, target)</code>{" "}
            in JavaScript. Return the index of the target, or -1 if it isn&apos;t there. This doesn&apos;t change your
            result for this run.
          </p>
        </div>
        <p className="flex items-center gap-1.5 rounded-full bg-forest/10 px-3 py-1 text-xs font-medium text-forest">
          <ShieldCheck className="size-3.5" />
          Runs only in your browser, sandboxed
        </p>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl ring-1 ring-forest/20">
        <div className="flex items-center justify-between bg-[#0c1919] px-3 py-2">
          <div className="flex gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-tangerine/80" />
            <span className="size-2.5 rounded-full bg-green/80" />
            <span className="size-2.5 rounded-full bg-mint/40" />
          </div>
          <span className="font-mono text-xs text-[#8aa39e]">binarySearch.js</span>
          <span className="font-mono text-xs text-[#8aa39e] tabular-nums">
            {code.length}/{MAX_CODE_CHARS}
          </span>
        </div>
        <CodeEditor value={code} onChange={setCode} maxLength={MAX_CODE_CHARS} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button size="lg" onClick={run} disabled={running} className="gap-2 px-4 font-semibold">
          <Play className="size-4" />
          {running ? "Running tests…" : "Run tests"}
        </Button>
        <Button
          size="lg"
          variant="ghost"
          className="gap-2"
          onClick={() => {
            setCode(STARTER_CODE);
            setResult(null);
          }}
          disabled={running}
        >
          <RotateCcw className="size-4" />
          Reset code
        </Button>
      </div>

      {result && !result.error && !result.timeout && (
        <div className="mt-5" aria-live="polite">
          <div className="flex items-center justify-between text-sm font-semibold text-charcoal">
            <span>{allPassed ? "All tests passed" : `${passed} of ${total} tests passed`}</span>
            <span className="tabular-nums text-sage">
              {passed}/{total}
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-forest/10" aria-hidden="true">
            <motion.div
              className={cn("h-full rounded-full", allPassed ? "bg-green" : "bg-tangerine")}
              initial={{ width: 0 }}
              animate={{ width: `${(passed / total) * 100}%` }}
              transition={{ duration: 0.6, ease: [0.22, 0.61, 0.36, 1] }}
            />
          </div>
        </div>
      )}

      {result?.timeout && (
        <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl bg-tangerine/15 p-3 text-sm text-charcoal">
          <Clock className="mt-0.5 size-4 shrink-0" />
          Your code ran longer than 2 seconds and was stopped. Check that every loop step moves low or high.
        </p>
      )}
      {result?.error && (
        <p role="alert" className="mt-4 rounded-xl bg-tangerine/15 p-3 text-sm text-charcoal">
          {result.error}
        </p>
      )}

      {result && result.results.length > 0 && (
        <ol className="mt-4 grid gap-2 sm:grid-cols-2">
          {result.results.map((r, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className={cn(
                "flex min-w-0 items-start gap-3 rounded-xl p-3 ring-1 ring-inset",
                r.pass ? "bg-green/12 ring-green/40" : "bg-tangerine/12 ring-tangerine/50",
              )}
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full",
                  r.pass ? "bg-green text-charcoal" : "bg-tangerine text-charcoal",
                )}
              >
                {r.pass ? <Check className="size-4" /> : <X className="size-4" />}
                <span className="sr-only">{r.pass ? "Passed" : "Failed"}</span>
              </span>
              <div className="min-w-0 text-xs leading-relaxed text-charcoal">
                <p className="truncate font-mono">
                  [{r.arr.join(", ")}], target {r.target}
                </p>
                <p className="text-sage">
                  Expected <span className="font-semibold text-charcoal tabular-nums">{r.expected}</span>, got{" "}
                  <span className="font-semibold text-charcoal">{r.error ? `error: ${r.error}` : show(r.got)}</span>
                </p>
              </div>
            </motion.li>
          ))}
        </ol>
      )}
    </section>
  );
}

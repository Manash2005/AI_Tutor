"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MAX_CODE_CHARS, STARTER_CODE } from "@/lib/codeHarness";
import { CODE_TEST_CASES } from "@/lib/concept";
import { runInSandbox, type SandboxResult } from "@/lib/sandbox";
import { cn } from "@/lib/utils";

const show = (v: unknown) => (v === undefined ? "undefined" : JSON.stringify(v));

/** Optional stretch: write Binary Search in JavaScript and run the card's test cases in an isolated browser sandbox. */
export function CodeLab() {
  const [code, setCode] = useState(STARTER_CODE);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SandboxResult | null>(null);

  async function run() {
    setRunning(true);
    setResult(await runInSandbox(code, CODE_TEST_CASES));
    setRunning(false);
  }

  const passed = result?.results.filter((r) => r.pass).length ?? 0;

  return (
    <section aria-labelledby="codelab-title" className="glass min-w-0 rounded-2xl p-4 sm:p-6">
      <h2 id="codelab-title" className="text-xl font-semibold text-charcoal">
        Optional: write it in code
      </h2>
      <p className="mt-1 max-w-[60ch] text-sm text-sage">
        Implement <code className="font-mono text-charcoal">binarySearch(arr, target)</code> in JavaScript. It should return
        the index of the target, or -1 if it isn&apos;t there. Your code runs only in your browser, in an isolated sandbox
        with no network access, and it doesn&apos;t change your result for this run.
      </p>

      <label htmlFor="code" className="sr-only">
        Your binarySearch code
      </label>
      <textarea
        id="code"
        value={code}
        maxLength={MAX_CODE_CHARS}
        onChange={(e) => setCode(e.target.value)}
        spellCheck={false}
        rows={11}
        className="mt-4 w-full resize-y rounded-xl bg-charcoal p-4 font-mono text-[13px] leading-relaxed text-mint caret-green outline-none focus-visible:ring-2 focus-visible:ring-green"
      />

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button size="lg" onClick={run} disabled={running} className="px-4 font-semibold">
          {running ? "Running tests…" : "Run tests"}
        </Button>
        <Button size="lg" variant="ghost" onClick={() => { setCode(STARTER_CODE); setResult(null); }} disabled={running}>
          Reset code
        </Button>
        {result && !result.error && !result.timeout && (
          <p className="text-sm font-semibold text-charcoal" aria-live="polite">
            {passed} of {result.results.length} tests passed
          </p>
        )}
      </div>

      {result?.timeout && (
        <p role="alert" className="mt-3 text-sm text-charcoal">
          Your code took longer than 2 seconds and was stopped. Check that your loop changes low or high every time.
        </p>
      )}
      {result?.error && (
        <p role="alert" className="mt-3 text-sm text-charcoal">
          {result.error}
        </p>
      )}

      {result && result.results.length > 0 && (
        <Table className="mt-4">
          <TableHeader>
            <TableRow>
              <TableHead>Array</TableHead>
              <TableHead>Target</TableHead>
              <TableHead>Expected</TableHead>
              <TableHead>Your result</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.results.map((r, i) => (
              <TableRow key={i} className="tabular-nums">
                <TableCell className="font-mono text-xs">[{r.arr.join(", ")}]</TableCell>
                <TableCell>{r.target}</TableCell>
                <TableCell>{r.expected}</TableCell>
                <TableCell>{r.error ? `Error: ${r.error}` : show(r.got)}</TableCell>
                <TableCell>
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", r.pass ? "bg-green text-charcoal" : "bg-tangerine text-charcoal")}>
                    {r.pass ? "Pass" : "Fail"}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}

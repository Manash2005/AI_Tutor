"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ARRAY } from "@/lib/concept";
import { cn } from "@/lib/utils";
import { ArrayStrip } from "./ArrayStrip";
import type { Solution } from "./types";

/** Worked solution: step through the trace, the array shows the live range and mid for the selected step. */
export function SolutionPlayback({ solution }: { solution: Solution }) {
  const [step, setStep] = useState(0);
  const s = solution.steps[step];
  const last = step === solution.steps.length - 1;

  return (
    <section aria-labelledby="solution-title" className="glass min-w-0 rounded-2xl p-4 sm:p-6">
      <h2 id="solution-title" className="text-xl font-semibold text-charcoal">
        Worked solution
      </h2>
      <p className="mt-1 text-sm text-sage">Step through each iteration to see how the search range shrinks.</p>

      <div className="mt-6 mb-6">
        <ArrayStrip values={ARRAY} window={{ low: s.low, high: s.high, mid: s.mid }} found={last} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-charcoal" aria-live="polite">
          <span className="font-semibold">Iteration {s.iteration}.</span> low = {s.low}, high = {s.high}, mid ={" "}
          {s.mid}, array[{s.mid}] = {s.value}. {s.decision}.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={step === 0} onClick={() => setStep(step - 1)}>
            Previous step
          </Button>
          <Button size="sm" disabled={last} onClick={() => setStep(step + 1)}>
            Next step
          </Button>
        </div>
      </div>

      <Table className="mt-5">
        <TableHeader>
          <TableRow>
            <TableHead>Iteration</TableHead>
            <TableHead>low</TableHead>
            <TableHead>high</TableHead>
            <TableHead>mid</TableHead>
            <TableHead>array[mid]</TableHead>
            <TableHead>Decision</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {solution.steps.map((r, i) => (
            <TableRow
              key={r.iteration}
              onClick={() => setStep(i)}
              className={cn("cursor-pointer tabular-nums", i === step && "bg-accent")}
              aria-selected={i === step}
            >
              <TableCell>{r.iteration}</TableCell>
              <TableCell>{r.low}</TableCell>
              <TableCell>{r.high}</TableCell>
              <TableCell>{r.mid}</TableCell>
              <TableCell>{r.value}</TableCell>
              <TableCell className="min-w-44 whitespace-normal">{r.decision}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className="mt-4 text-sm text-charcoal">
        31 is found at <strong>index {solution.index}</strong> after inspecting{" "}
        <strong>{solution.inspected} middle elements</strong>.
      </p>
    </section>
  );
}

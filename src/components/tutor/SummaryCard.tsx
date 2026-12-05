"use client";

import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Summary } from "./types";

const TONE: Record<Summary["label"], { chip: string; bar: string }> = {
  "Demonstrated Understanding": { chip: "bg-green text-charcoal", bar: "bg-green" },
  Developing: { chip: "bg-tangerine text-charcoal", bar: "bg-tangerine" },
  "Getting Started": { chip: "bg-forest text-white", bar: "bg-forest" },
};

export function SummaryCard({ summary, onNewRun }: { summary: Summary; onNewRun: () => void }) {
  const tone = TONE[summary.label];
  return (
    <motion.section
      aria-labelledby="summary-title"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 0.61, 0.36, 1] }}
      className="glass overflow-hidden rounded-2xl"
    >
      <div className={cn("h-1.5", tone.bar)} aria-hidden="true" />
      <div className="p-5 sm:p-6">
        <p className="text-sm font-medium text-sage">Your understanding</p>
        <h2 id="summary-title" className="mt-2">
          <span className={cn("inline-block rounded-full px-3 py-1 font-sans text-sm font-semibold", tone.chip)}>
            {summary.label}
          </span>
        </h2>
        <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-charcoal">{summary.reason}</p>

        {summary.observed.length > 0 && (
          <div className="mt-4">
            <h3 className="text-base font-semibold text-charcoal">What the tutor noticed</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-charcoal marker:text-sage">
              {summary.observed.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 rounded-xl bg-white/70 p-4 ring-1 ring-inset ring-[var(--border)]">
          <h3 className="text-base font-semibold text-charcoal">Your next step</h3>
          <p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-charcoal">{summary.nextStep}</p>
        </div>

        <Button size="lg" className="mt-6 px-4" onClick={onNewRun} autoFocus>
          Start new run
        </Button>
      </div>
    </motion.section>
  );
}

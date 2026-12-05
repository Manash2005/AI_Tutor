"use client";

import { Star } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { BADGES, type BadgeId } from "@/lib/progress";
import { cn } from "@/lib/utils";
import { Celebrate } from "./Celebrate";
import { BadgeIcon } from "./TrophyShelf";
import type { Summary } from "./types";

// Stars are a direct picture of the label (not a score): 3 = no hints, 2 = after hints, 1 = needed the solution.
const STARS: Record<Summary["label"], number> = { "Demonstrated Understanding": 3, Developing: 2, "Getting Started": 1 };

const TONE: Record<Summary["label"], { chip: string; bar: string }> = {
  "Demonstrated Understanding": { chip: "bg-green text-charcoal", bar: "bg-green" },
  Developing: { chip: "bg-tangerine text-charcoal", bar: "bg-tangerine" },
  "Getting Started": { chip: "bg-forest text-white", bar: "bg-forest" },
};

export function SummaryCard({ summary, onNewRun, unlocked }: { summary: Summary; onNewRun: () => void; unlocked: BadgeId[] }) {
  const tone = TONE[summary.label];
  const stars = STARS[summary.label];
  return (
    <motion.section
      aria-labelledby="summary-title"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 0.61, 0.36, 1] }}
      className="glass relative overflow-hidden rounded-2xl"
    >
      {stars >= 2 && <Celebrate />}
      <div className={cn("h-1.5", tone.bar)} aria-hidden="true" />
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-medium text-sage">Your understanding</p>
          <div className="flex gap-1" role="img" aria-label={`${stars} of 3 stars`}>
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 380, damping: 14, delay: 0.25 + i * 0.15 }}
              >
                <Star className={cn("size-7", i < stars ? "fill-tangerine text-tangerine" : "fill-transparent text-forest/20")} />
              </motion.span>
            ))}
          </div>
        </div>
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

        {unlocked.length > 0 && (
          <div className="mt-5" aria-live="polite">
            <h3 className="text-base font-semibold text-charcoal">
              {unlocked.length === 1 ? "Trophy unlocked" : "Trophies unlocked"}
            </h3>
            <ul className="mt-2 flex flex-wrap gap-3">
              {unlocked.map((id, i) => (
                <motion.li
                  key={id}
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 0.6 + i * 0.12, type: "spring", stiffness: 300, damping: 20 }}
                  className="flex items-center gap-2 rounded-xl bg-white/70 py-1.5 pr-3 pl-1.5 ring-1 ring-inset ring-[var(--border)]"
                >
                  <BadgeIcon id={id} earned size="sm" />
                  <span className="text-sm font-semibold text-charcoal">{BADGES[id].name}</span>
                </motion.li>
              ))}
            </ul>
          </div>
        )}

        <Button size="lg" className="mt-6 px-4 font-semibold" onClick={onNewRun} autoFocus>
          Start new run
        </Button>
      </div>
    </motion.section>
  );
}

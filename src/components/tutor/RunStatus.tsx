"use client";

import { Heart, Lightbulb, Lock } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";

/** Game HUD: hearts = turns left, bulbs = hints left. Purely a view of the server's counters. */
export function RunStatus({ turn, maxTurns, hintsGiven, maxHints, ended }: {
  turn: number; maxTurns: number; hintsGiven: number; maxHints: number; ended: boolean;
}) {
  const turnsLeft = ended ? 0 : maxTurns - turn;
  const hintsLeft = Math.max(0, maxHints - hintsGiven);
  return (
    <div className="flex items-center gap-4 sm:gap-5">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium whitespace-nowrap text-sage" aria-live="polite">
          {ended ? "Run complete" : `Turns left ${turnsLeft} of ${maxTurns}`}
        </span>
        <div className="flex gap-1" aria-hidden="true">
          {Array.from({ length: maxTurns }, (_, i) => {
            const alive = i < turnsLeft;
            return (
              <motion.span key={i} animate={{ scale: alive ? 1 : 0.85 }} transition={{ type: "spring", stiffness: 400, damping: 18 }}>
                <Heart
                  className={cn("size-4 transition-colors duration-300", alive ? "fill-green text-forest" : "fill-transparent text-forest/25")}
                  strokeWidth={2}
                />
              </motion.span>
            );
          })}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium whitespace-nowrap text-sage" aria-live="polite">
          Hints left {hintsLeft} of {maxHints}
        </span>
        <div className="flex gap-1" aria-hidden="true">
          {Array.from({ length: 2 }, (_, i) => {
            const locked = i >= maxHints; // a clarifying question leaves only one hint
            const available = i < hintsLeft;
            return (
              <AnimatePresence key={i} mode="wait" initial={false}>
                <motion.span key={`${locked}-${available}`} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                  {locked ? (
                    <Lock className="size-4 text-forest/30" />
                  ) : (
                    <Lightbulb className={cn("size-4", available ? "fill-tangerine text-forest" : "fill-transparent text-forest/25")} />
                  )}
                </motion.span>
              </AnimatePresence>
            );
          })}
        </div>
      </div>
    </div>
  );
}

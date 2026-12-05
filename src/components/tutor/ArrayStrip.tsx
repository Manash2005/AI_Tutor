"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

type Window = { low: number; high: number; mid: number } | null;

/**
 * The practice array as indexed cells. With a `window`, cells outside low..high dim,
 * a bracket spans the live range and the mid cell is marked; the bracket animates between steps.
 */
export function ArrayStrip({
  values,
  window = null,
  found = false,
  size = "md",
  entrance = false,
}: {
  values: readonly number[];
  window?: Window;
  found?: boolean;
  size?: "sm" | "md";
  entrance?: boolean;
}) {
  const n = values.length;
  const cellPct = 100 / n;

  return (
    <div className="relative" role="img" aria-label={describe(values, window, found)}>
      <div className={cn("grid gap-1", size === "sm" ? "gap-0.5" : "gap-1")} style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {values.map((v, i) => {
          const inRange = !window || (i >= window.low && i <= window.high);
          const isMid = window?.mid === i;
          return (
            <motion.div
              key={i}
              initial={entrance ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: inRange ? 1 : 0.32, y: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 0.61, 0.36, 1], delay: entrance ? i * 0.04 : 0 }}
              className="flex flex-col items-center"
            >
              <span className={cn("tabular-nums text-sage", size === "sm" ? "text-[10px]" : "text-xs mb-1")}>{i}</span>
              <span
                className={cn(
                  "flex w-full items-center justify-center rounded-md font-semibold tabular-nums transition-colors duration-300",
                  size === "sm" ? "h-7 text-xs" : "h-11 text-sm sm:text-base",
                  isMid && found
                    ? "bg-forest text-white"
                    : isMid
                      ? "bg-green text-charcoal"
                      : "bg-white text-charcoal ring-1 ring-inset ring-[var(--border)]",
                )}
              >
                {v}
              </span>
            </motion.div>
          );
        })}
      </div>

      {window && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-3 h-2 rounded-b-md border-x-2 border-b-2 border-forest"
          initial={false}
          animate={{ left: `${window.low * cellPct}%`, width: `${(window.high - window.low + 1) * cellPct}%` }}
          transition={{ duration: 0.5, ease: [0.22, 0.61, 0.36, 1] }}
        />
      )}
    </div>
  );
}

function describe(values: readonly number[], w: Window, found: boolean) {
  const base = `Array of ${values.length} sorted numbers: ${values.join(", ")}.`;
  if (!w) return base;
  return `${base} Search range index ${w.low} to ${w.high}, middle index ${w.mid} (value ${values[w.mid]})${found ? ", target found" : ""}.`;
}

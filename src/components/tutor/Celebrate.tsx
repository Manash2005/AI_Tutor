"use client";

import { motion, useReducedMotion } from "motion/react";

const COLORS = ["#6ed190", "#f6af65", "#aff2c6", "#11403b", "#fac995"];

/** One-shot confetti burst from the top of the summary card. Skipped for reduced motion. */
export function Celebrate() {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0 overflow-visible">
      {Array.from({ length: 28 }, (_, i) => {
        const x = (i / 27 - 0.5) * 520 + (i % 3) * 12;
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-0 block size-2 rounded-[2px]"
            style={{ backgroundColor: COLORS[i % COLORS.length] }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{ x, y: [0, -90 - (i % 5) * 18, 240], opacity: [1, 1, 0], rotate: (i % 2 ? 1 : -1) * 260 }}
            transition={{ duration: 1.6, ease: "easeOut", delay: (i % 6) * 0.02 }}
          />
        );
      })}
    </div>
  );
}

"use client";

import { cn } from "@/lib/utils";

export function RunStatus({ turn, maxTurns, hintsGiven, maxHints, ended }: {
  turn: number; maxTurns: number; hintsGiven: number; maxHints: number; ended: boolean;
}) {
  const current = ended ? turn : Math.min(turn + 1, maxTurns);
  return (
    <div className="flex items-center gap-5" aria-live="polite">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium text-slate">
          {ended ? "Run complete" : `Turn ${current} of ${maxTurns}`}
        </span>
        <div className="flex gap-1" aria-hidden="true">
          {Array.from({ length: maxTurns }, (_, i) => (
            <span
              key={i}
              className={cn(
                "h-1.5 w-7 rounded-full transition-colors duration-300",
                i < turn ? "bg-ink" : !ended && i === turn ? "bg-indigo" : "bg-ink/15",
              )}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-xs font-medium text-slate">
          Hints {hintsGiven} of {maxHints}
        </span>
        <div className="flex gap-1" aria-hidden="true">
          {Array.from({ length: 2 }, (_, i) => (
            <span
              key={i}
              className={cn(
                "size-1.5 rounded-full transition-colors duration-300",
                i < hintsGiven ? "bg-amber" : i < maxHints ? "bg-ink/15" : "bg-ink/5 ring-1 ring-ink/15",
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

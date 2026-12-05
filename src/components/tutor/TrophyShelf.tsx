"use client";

import { Award, Code2, Compass, Languages, RotateCcw, Sparkles } from "lucide-react";
import { BADGES, type BadgeId } from "@/lib/progress";
import { cn } from "@/lib/utils";

const ICON: Record<BadgeId, typeof Award> = {
  first_quest: Compass,
  solo_solve: Sparkles,
  comeback: RotateCcw,
  map_reader: Award,
  code_runner: Code2,
  polyglot: Languages,
};

export function BadgeIcon({ id, earned, size = "md" }: { id: BadgeId; earned: boolean; size?: "sm" | "md" }) {
  const Icon = ICON[id];
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl transition-colors",
        size === "sm" ? "size-8" : "size-10",
        earned ? "bg-forest text-green shadow-[var(--shadow-sm)]" : "bg-forest/8 text-forest/30",
      )}
    >
      <Icon className={size === "sm" ? "size-4" : "size-5"} />
    </span>
  );
}

export function TrophyShelf({ earned, runs }: { earned: BadgeId[]; runs: number }) {
  const ids = Object.keys(BADGES) as BadgeId[];
  return (
    <section aria-labelledby="trophies-title" className="glass rounded-2xl p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="trophies-title" className="text-base font-semibold text-charcoal">
          Trophies
        </h2>
        <p className="text-xs text-sage tabular-nums">
          {earned.length} of {ids.length} earned · {runs} {runs === 1 ? "run" : "runs"} played
        </p>
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6 lg:grid-cols-3">
        {ids.map((id) => {
          const has = earned.includes(id);
          return (
            <li key={id} className="flex flex-col items-center gap-1 text-center" title={BADGES[id].how}>
              <BadgeIcon id={id} earned={has} />
              <span className={cn("text-[11px] leading-tight font-medium", has ? "text-charcoal" : "text-sage/70")}>{BADGES[id].name}</span>
              <span className="sr-only">{has ? "Earned" : `Locked: ${BADGES[id].how}`}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[11px] text-sage">Saved only in this browser.</p>
    </section>
  );
}

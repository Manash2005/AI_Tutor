"use client";

// Local-only game progress: counts and badge flags in localStorage. No personal data, never sent to the server.
export type BadgeId = "first_quest" | "solo_solve" | "comeback" | "map_reader" | "code_runner" | "polyglot";

export const BADGES: Record<BadgeId, { name: string; how: string }> = {
  first_quest: { name: "First quest", how: "Finish any run" },
  solo_solve: { name: "Solo solve", how: "Correct before any hint" },
  comeback: { name: "Comeback", how: "Correct after a hint" },
  map_reader: { name: "Map reader", how: "Study the worked solution" },
  code_runner: { name: "Code runner", how: "Pass all 6 code tests" },
  polyglot: { name: "Polyglot", how: "Finish a run in Hindi or Spanish" },
};

export type Progress = { runs: number; badges: BadgeId[] };
const KEY = "midpoint-progress-v1";
const EMPTY: Progress = { runs: 0, badges: [] };

export function loadProgress(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!p || typeof p.runs !== "number" || !Array.isArray(p.badges)) return EMPTY;
    return { runs: p.runs, badges: p.badges.filter((b: string): b is BadgeId => b in BADGES) };
  } catch {
    return EMPTY;
  }
}

/** Records badges; returns the progress and which badges are new. */
export function award(ids: BadgeId[], countRun: boolean): { progress: Progress; unlocked: BadgeId[] } {
  const p = loadProgress();
  const unlocked = ids.filter((b) => !p.badges.includes(b));
  const next = { runs: p.runs + (countRun ? 1 : 0), badges: [...p.badges, ...unlocked] };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage blocked (private mode): badges just won't persist
  }
  return { progress: next, unlocked };
}

export function badgesForRun(label: string, lang: string): BadgeId[] {
  const ids: BadgeId[] = ["first_quest"];
  if (label === "Demonstrated Understanding") ids.push("solo_solve");
  if (label === "Developing") ids.push("comeback");
  if (label === "Getting Started") ids.push("map_reader");
  if (lang === "hi" || lang === "es") ids.push("polyglot");
  return ids;
}

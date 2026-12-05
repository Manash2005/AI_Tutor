"use client";

import { MotionConfig } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ARRAY, TARGET } from "@/lib/concept";
import { ArrayStrip } from "./ArrayStrip";
import { award, badgesForRun, loadProgress, type BadgeId, type Progress } from "@/lib/progress";
import { CodeLab } from "./CodeLab";
import { TeacherDock } from "./TeacherDock";
import type { Mood } from "./TeacherScene";
import { TrophyShelf } from "./TrophyShelf";
import { Composer } from "./Composer";
import { Conversation } from "./Conversation";
import { Mark } from "./Mark";
import { ProblemPanel } from "./ProblemPanel";
import { RunStatus } from "./RunStatus";
import { SolutionPlayback } from "./SolutionPlayback";
import { SummaryCard } from "./SummaryCard";
import type { RunView, Solution, Summary, TurnResponse } from "./types";

type RunData = { token: string; view: RunView };

type Lang = RunView["lang"];

// Read localStorage after mount (not during render) to avoid hydration mismatches.
function loadProgressInto(set: (p: Progress) => void) {
  queueMicrotask(() => set(loadProgress()));
}
const LANG_OPTIONS: { value: Lang; label: string }[] = [
  { value: "auto", label: "Auto (match me)" },
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी" },
  { value: "es", label: "Español" },
];

async function fetchRun(lang: Lang): Promise<RunData> {
  const res = await fetch("/api/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lang }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = (await res.json()) as RunData;
  return { token: data.token, view: data.view };
}

export function TutorApp() {
  const [run, setRun] = useState<RunData | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [solution, setSolution] = useState<Solution | null>(null);
  const [offline, setOffline] = useState(false);
  const [progress, setProgress] = useState<Progress>({ runs: 0, badges: [] });
  const [unlocked, setUnlocked] = useState<BadgeId[]>([]);
  const [typing, setTyping] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [lang, setLang] = useState<Lang>("auto");

  const startRun = useCallback((l: Lang) => {
    fetchRun(l).then(
      (data) => setRun(data),
      () => setError("Couldn't start a run. Check your connection, then choose Start new run."),
    );
  }, []);

  function newRun(l: Lang = lang) {
    const midRun = run && run.view.turn > 0 && !run.view.ended;
    if (midRun && !window.confirm("Start a new run? Your current conversation and progress will be cleared.")) return false;
    setLang(l);
    setError(null);
    setSummary(null);
    setUnlocked([]);
    setTyping(false);
    setSolution(null);
    setOffline(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
    startRun(l);
    return true;
  }

  useEffect(() => startRun("auto"), [startRun]);
  useEffect(() => {
    loadProgressInto(setProgress);
  }, []);

  useEffect(() => {
    // Scroll to the page end so the newest message sits above the sticky composer, not behind it.
    if (!run?.view.history.length && !pending) return;
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" });
  }, [run?.view.history.length, pending, summary]);

  async function turn(body: { message?: string; action?: "show_solution" }): Promise<boolean> {
    if (!run || pending) return false;
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: run.token, ...body }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          res.status === 409 || res.status === 400
            ? `${data.error ?? "This run has ended."}`
            : `${data.error ?? "The tutor didn't respond."} Your message wasn't counted.`,
        );
        return false;
      }
      const r = data as TurnResponse;
      setRun({ token: r.token, view: r.view });
      if (r.summary) {
        setSummary(r.summary);
        // Game layer: local-only badges derived from the server's label. Never sent anywhere.
        const res = award(badgesForRun(r.summary.label, r.view.lang), true);
        setProgress(res.progress);
        setUnlocked(res.unlocked);
      }
      if (r.solution) setSolution(r.solution);
      if (r.fallbackUsed) setOffline(true);
      return true;
    } catch {
      setError("Couldn't reach the tutor. Your message wasn't counted, so try sending it again.");
      return false;
    } finally {
      setPending(false);
    }
  }

  const view = run?.view;

  // Mira's mood is a pure function of app state.
  const lastTutor = view?.history.filter((m) => m.role === "tutor").at(-1);
  const mood: Mood = pending
    ? "thinking"
    : summary
      ? summary.label === "Getting Started"
        ? lastTutor?.action === "reveal" && !typing ? "explain" : "encourage"
        : "celebrate"
      : typing
        ? "listening"
        : lastTutor?.action === "hint"
          ? "hint"
          : lastTutor?.action === "clarify"
            ? "curious"
            : lastTutor?.action === "redirect"
              ? "redirect"
              : view && view.turn === 0
                ? "wave"
                : "idle";

  return (
    <MotionConfig reducedMotion="user">
      <header className="z-20 border-b border-border bg-mint/85 backdrop-blur-md lg:sticky lg:top-0">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Mark className="size-9" />
            <div>
              <p className="font-heading text-xl leading-none font-semibold text-charcoal">Midpoint</p>
              <p className="mt-1 hidden text-xs text-sage sm:block">A Binary Search tutor that asks before it tells</p>
            </div>
          </div>
          <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:w-auto sm:justify-end sm:gap-5">
            {view && (
              <RunStatus
                turn={view.turn}
                maxTurns={view.maxTurns}
                hintsGiven={view.hintsGiven}
                maxHints={view.maxHints}
                ended={view.ended}
              />
            )}
            <label className="flex items-center gap-2 text-xs font-medium text-sage">
              <span className="hidden sm:inline">Tutor language</span>
              <span className="sr-only sm:hidden">Tutor language</span>
              <select
                value={lang}
                disabled={pending}
                onChange={(e) => newRun(e.target.value as Lang)}
                className="h-9 rounded-lg border border-input bg-mint-elevated px-2 text-sm text-charcoal"
              >
                {LANG_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <Button variant="ghost" size="lg" onClick={() => newRun()} disabled={pending} className="px-2 sm:px-2.5">
              New run
            </Button>
          </div>
        </div>
      </header>

      {/* Keeps the practice problem visible on small screens while the conversation scrolls. */}
      <div className="sticky top-0 z-20 border-b border-border bg-mint/90 px-4 py-2 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="flex-1">
            <ArrayStrip values={ARRAY} size="sm" />
          </div>
          <span className="rounded-full bg-charcoal px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
            Target {TARGET}
          </span>
        </div>
      </div>

      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-[minmax(0,1fr)] content-start gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-8 lg:py-10">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <ProblemPanel />
        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:min-h-[70vh]">
          <h1 className="sr-only">Binary Search tutoring session</h1>

          {offline && (
            <Alert className="border-tangerine/60 bg-tangerine/10">
              <AlertTitle>Offline tutor mode</AlertTitle>
              <AlertDescription>
                The AI tutor is unavailable right now, so simpler rule-based guidance is answering. Your turns and hints
                still count the same way.
              </AlertDescription>
            </Alert>
          )}

          <div className="z-10 lg:sticky lg:top-20">
            <TeacherDock mood={mood} />
          </div>

          <Conversation messages={view?.history ?? []} pending={pending} />

          {solution && <SolutionPlayback solution={solution} />}
          {summary && <SummaryCard summary={summary} unlocked={unlocked} onNewRun={() => newRun()} />}
          {view?.ended && (
            <CodeLab
              onAllPassed={() => {
                const res = award(["code_runner"], false);
                setProgress(res.progress);
                if (res.unlocked.length) setUnlocked((u) => [...u, ...res.unlocked]);
              }}
            />
          )}
          {view?.ended && <TrophyShelf earned={progress.badges} runs={progress.runs} />}

          {error && (
            <Alert variant="destructive" role="alert">
              <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                <span>{error}</span>
                {(!run || view?.ended || error.includes("run")) && (
                  <Button size="sm" variant="outline" onClick={() => newRun()}>
                    Start new run
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          )}


          {view && !view.ended && (
            <div className="sticky bottom-2 mt-auto sm:bottom-4">
              <Composer
                disabled={pending}
                isFirstTurn={view.turn === 0}
                turnsLeft={view.maxTurns - view.turn}
                onSend={(message) => turn({ message })}
                onShowSolution={() => void turn({ action: "show_solution" })}
                onTypingChange={setTyping}
              />
            </div>
          )}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-8 text-xs text-sage sm:px-6">
        Nothing you type is stored. Answers are checked against the Binary Search concept card only.
      </footer>
    </MotionConfig>
  );
}

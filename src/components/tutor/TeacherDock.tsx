"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import type { Mood } from "./TeacherScene";

// three.js is browser-only and heavy: load it after the page is interactive.
const TeacherScene = dynamic(() => import("./TeacherScene"), { ssr: false, loading: () => null });

const CAPTION: Record<Mood, string> = {
  wave: "Hi, I'm Mira. Show me how you'd find 31.",
  idle: "Take your time. I'm here when you're ready.",
  listening: "I'm listening…",
  thinking: "Hmm, let me look at your reasoning…",
  hint: "Here's a nudge to keep you moving.",
  curious: "Quick question before we go on.",
  redirect: "Let's bring it back to the array.",
  celebrate: "Brilliant! You worked it out.",
  explain: "Let's walk through it together.",
  encourage: "Every expert started right here. Try again?",
};

const subscribe = () => () => {};
function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Mira the 3D teacher plus a speech line. Decorative: the conversation itself carries all content. */
export function TeacherDock({ mood }: { mood: Mood }) {
  const reduce = useReducedMotion() ?? false;
  const hasGL = useSyncExternalStore(subscribe, webglAvailable, () => false);

  return (
    <div className="glass flex items-center gap-3 rounded-2xl p-2 pr-4 sm:gap-4" aria-hidden="true">
      <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-gradient-to-b from-mint-elevated to-mint sm:size-32">
        {hasGL ? (
          <TeacherScene mood={mood} still={reduce} />
        ) : (
          <div className="flex size-full items-center justify-center font-heading text-3xl font-semibold text-forest">M</div>
        )}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-sage">Mira, your tutor</p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={mood}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2 }}
            className="mt-0.5 font-heading text-base leading-snug font-semibold text-charcoal sm:text-lg"
          >
            {CAPTION[mood]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}

"use client";

import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "./types";

const KIND: Record<string, { label: string; tone: string }> = {
  hint: { label: "Hint", tone: "bg-tangerine" },
  clarify: { label: "Quick question", tone: "bg-forest" },
  redirect: { label: "Back to the problem", tone: "bg-sage" },
  summary: { label: "Correct", tone: "bg-green" },
  reveal: { label: "Worked solution", tone: "bg-forest" },
};

export const INTRO =
  "Explain how Binary Search finds 31 in the array, step by step. You have three turns. If something is missing, I'll ask a question or give a hint instead of the answer, with at most two hints. When you're done, you'll see how you did and what to practise next."

export function Conversation({ messages, pending }: { messages: ChatMessage[]; pending: boolean }) {
  return (
    <ol className="flex flex-col gap-4" aria-live="polite" aria-relevant="additions" aria-label="Conversation">
      <TutorBubble text={INTRO} label="Tutor" tone="bg-charcoal" />
      <AnimatePresence initial={false}>
        {messages.map((m, i) => (
          <motion.li
            key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 0.61, 0.36, 1] }}
            className={cn("flex", m.role === "learner" ? "justify-end" : "justify-start")}
          >
            {m.role === "learner" ? (
              <div className="max-w-[85%] rounded-2xl rounded-br-md bg-forest px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap text-white shadow-[var(--shadow-sm)]">
                <span className="sr-only">You said: </span>
                {m.text}
              </div>
            ) : (
              <TutorBubble
                text={m.text}
                label={m.action === "hint" ? `Hint ${m.hintLevel} of 2` : (KIND[m.action ?? ""]?.label ?? "Tutor")}
                tone={KIND[m.action ?? ""]?.tone ?? "bg-charcoal"}
                asItem={false}
              />
            )}
          </motion.li>
        ))}
        {pending && (
          <motion.li key="pending" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex">
            <div className="glass flex items-center gap-1.5 rounded-2xl rounded-bl-md px-4 py-3.5" role="status">
              <span className="sr-only">Tutor is thinking</span>
              {[0, 1, 2].map((d) => (
                <motion.span
                  key={d}
                  className="size-1.5 rounded-full bg-sage"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: d * 0.2 }}
                />
              ))}
            </div>
          </motion.li>
        )}
      </AnimatePresence>
    </ol>
  );
}

function TutorBubble({ text, label, tone, asItem = true }: { text: string; label: string; tone: string; asItem?: boolean }) {
  const body = (
    <div className="glass relative max-w-[92%] overflow-hidden rounded-2xl rounded-bl-md py-3 pr-4 pl-5">
      <span aria-hidden="true" className={cn("absolute inset-y-0 left-0 w-1", tone)} />
      <p className="text-xs font-semibold text-sage">{label}</p>
      <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-charcoal">{text}</p>
    </div>
  );
  return asItem ? <li className="flex">{body}</li> : body;
}

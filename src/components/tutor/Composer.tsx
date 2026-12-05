"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { MAX_INPUT_CHARS } from "@/lib/limits";

const MAX = MAX_INPUT_CHARS;
// Starters must not contain any part of the answer (that would be an uncounted hint).
const STARTERS = ["I'm not sure where to start.", "Here's my trace: "];

export function Composer({
  disabled,
  isFirstTurn,
  turnsLeft,
  onSend,
  onShowSolution,
  onTypingChange,
}: {
  disabled: boolean;
  isFirstTurn: boolean;
  turnsLeft: number;
  onSend: (text: string) => Promise<boolean>;
  onShowSolution: () => void;
  onTypingChange?: (typing: boolean) => void;
}) {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (disabled) return;
    if (await onSend(text)) {
      setText("");
      onTypingChange?.(false);
    }
    ref.current?.focus();
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submit();
    }
  }

  return (
    <form onSubmit={submit} className="glass rounded-2xl p-2.5 sm:p-3">
      {isFirstTurn && !text && (
        <div className="-mx-1 mb-2 flex gap-2 overflow-x-auto px-1 pb-1">
          {STARTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setText(s);
                ref.current?.focus();
              }}
              className="shrink-0 rounded-full border border-border bg-white/70 px-3 py-1 text-xs text-charcoal transition-colors hover:bg-white"
            >
              {s.trim()}
            </button>
          ))}
        </div>
      )}
      <label htmlFor="answer" className="sr-only">
        Your answer or question
      </label>
      <Textarea
        id="answer"
        ref={ref}
        value={text}
        maxLength={MAX}
        onChange={(e) => {
          setText(e.target.value);
          onTypingChange?.(e.target.value.trim().length > 0);
        }}
        onKeyDown={onKey}
        disabled={disabled}
        rows={2}
        placeholder="Explain your steps: low, high, each mid, how the range changes, where 31 is found…"
        className="min-h-14 resize-none sm:min-h-20 border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-0"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-sage">
          <span className={turnsLeft === 1 ? "font-semibold text-charcoal" : undefined}>
            {turnsLeft === 1 ? "Last turn. " : `${turnsLeft} turns left. `}
          </span>
          <span className="hidden sm:inline">Enter to send, Shift + Enter for a new line.</span>
          {text.length > MAX - 200 && <span className="ml-1 tabular-nums">{MAX - text.length} characters left</span>}
        </p>
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button type="button" variant="ghost" size="lg" disabled={disabled} onClick={onShowSolution} className="text-sage" />
              }
            >
              Show solution
            </TooltipTrigger>
            <TooltipContent>Reveals the worked solution and ends this run. It uses up this turn.</TooltipContent>
          </Tooltip>
          <Button type="submit" size="lg" disabled={disabled} className="px-5 font-semibold">
            Send
          </Button>
        </div>
      </div>
    </form>
  );
}

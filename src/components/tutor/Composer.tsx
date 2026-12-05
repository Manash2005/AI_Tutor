"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const MAX = 2000;
const STARTERS = ["I'm not sure where to start.", "low = 0, high = 8. The first mid is "];

export function Composer({
  disabled,
  isFirstTurn,
  turnsLeft,
  onSend,
  onShowSolution,
}: {
  disabled: boolean;
  isFirstTurn: boolean;
  turnsLeft: number;
  onSend: (text: string) => Promise<boolean>;
  onShowSolution: () => void;
}) {
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (disabled) return;
    if (await onSend(text)) setText("");
    ref.current?.focus();
  }

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submit();
    }
  }

  return (
    <form onSubmit={submit} className="glass rounded-2xl p-3">
      {isFirstTurn && !text && (
        <div className="mb-2 flex flex-wrap gap-2">
          {STARTERS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setText(s);
                ref.current?.focus();
              }}
              className="rounded-full border border-border bg-white/70 px-3 py-1 text-xs text-ink transition-colors hover:bg-white"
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
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKey}
        disabled={disabled}
        rows={3}
        placeholder="Explain your steps: low, high, each mid, how the range changes, where 31 is found…"
        className="min-h-20 resize-none border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-0"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate">
          {turnsLeft === 1 ? "Last turn. " : `${turnsLeft} turns left. `}
          <span className="hidden sm:inline">Enter to send, Shift + Enter for a new line.</span>
          {text.length > MAX - 200 && <span className="ml-1 tabular-nums">{MAX - text.length} characters left</span>}
        </p>
        <div className="flex gap-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button type="button" variant="outline" size="lg" disabled={disabled} onClick={onShowSolution} />
              }
            >
              Show solution
            </TooltipTrigger>
            <TooltipContent>Reveals the worked solution and ends this run. It uses up this turn.</TooltipContent>
          </Tooltip>
          <Button type="submit" size="lg" disabled={disabled} className="px-4">
            Send
          </Button>
        </div>
      </div>
    </form>
  );
}

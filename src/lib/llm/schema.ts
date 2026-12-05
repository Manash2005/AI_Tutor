import { z } from "zod";

const text = (max: number) =>
  z.string().max(max * 2).transform((s) => s.trim().slice(0, max));
const optionalText = (max: number) => text(max).nullish().transform((s) => s || undefined);

/** Strict JSON contract the LLM must return every turn. */
export const AssessmentSchema = z.object({
  intent: z.enum(["answer", "help_request", "solution_request", "off_topic", "injection", "empty"]),
  verdict: z.enum(["correct", "partial", "incorrect", "needs_clarification", "not_applicable"]),
  checkpoints: z
    .object({
      initial_bounds: z.boolean(),
      mid_sequence: z.boolean(),
      updates: z.boolean(),
      final_index: z.boolean(),
      count: z.boolean(),
    })
    .partial()
    .default({}),
  misconception: text(60).default("none"),
  missing: z.array(text(120)).max(6).default([]),
  reply: text(1200).pipe(z.string().min(1)),
  clarifying_question: optionalText(300),
  explanation: optionalText(1200),
  evidence: optionalText(300),
  next_step: optionalText(300),
});

export type Assessment = z.infer<typeof AssessmentSchema>;

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ARRAY, LEARNING_OBJECTIVE, TARGET } from "@/lib/concept";
import { ArrayStrip } from "./ArrayStrip";

const MUST_INCLUDE = [
  "The starting values of low and high",
  "The mid index and its array element in every iteration",
  "How low or high changes after each comparison",
  "The final index where the target is found",
  "How many middle elements you inspected",
];

const STEPS = [
  "Set low to the first index and high to the last index.",
  "Find the middle: mid = floor((low + high) / 2).",
  "If array[mid] equals the target, you're done. If it's smaller, search the right half: low = mid + 1. If it's larger, search the left half: high = mid − 1.",
  "Repeat while low ≤ high.",
  "If low passes high, the target isn't in the array.",
];

export function ProblemPanel() {
  return (
    <section aria-labelledby="problem-title" className="glass rounded-2xl p-4 sm:p-6">
      <h2 id="problem-title" className="text-xl font-semibold sm:text-2xl text-charcoal">
        Find {TARGET} in this sorted array
      </h2>
      <p className="mt-2 hidden max-w-[60ch] text-sm leading-relaxed text-sage lg:block">{LEARNING_OBJECTIVE}</p>

      {/* On small screens the sticky bar above shows the array instead. */}
      <div className="mt-6 hidden items-center justify-between gap-3 lg:flex">
        <p className="text-sm font-medium text-charcoal">Array (indices above, values below)</p>
        <p className="rounded-full bg-charcoal px-3 py-1 text-sm font-semibold text-white tabular-nums">Target {TARGET}</p>
      </div>
      <div className="mt-3 hidden lg:block">
        <ArrayStrip values={ARRAY} entrance />
      </div>

      {/* Desktop: always visible. Mobile: folded into the accordion below to keep the chat close. */}
      <div className="hidden lg:block">
        <h3 className="mt-8 text-base font-semibold text-charcoal">Your explanation should cover</h3>
        <Checklist />
      </div>

      <Accordion className="mt-3 border-t border-border pt-2 lg:mt-6">
        <AccordionItem value="checklist" className="lg:hidden">
          <AccordionTrigger className="text-sm font-semibold text-charcoal">What your explanation should cover</AccordionTrigger>
          <AccordionContent>
            <Checklist />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="notes">
          <AccordionTrigger className="text-sm font-semibold text-charcoal">How Binary Search works</AccordionTrigger>
          <AccordionContent>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-sage marker:text-sage">
              {STEPS.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <p className="mt-3 text-sm leading-relaxed text-sage">
              The array must be sorted in ascending order, indices start at 0, and every element is distinct. Each step
              throws away about half of what&apos;s left, so the search takes O(log n) time and O(1) extra space.
            </p>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="rules">
          <AccordionTrigger className="text-sm font-semibold text-charcoal">How this session works</AccordionTrigger>
          <AccordionContent>
            <p className="text-sm leading-relaxed text-sage">
              You get three turns. If your answer isn&apos;t complete yet, the tutor replies with a question or a hint,
              never the answer, and gives at most two hints. After your third turn, or whenever you choose Show
              solution, you&apos;ll see the worked solution and a short summary of how you did.
            </p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </section>
  );
}

function Checklist() {
  return (
    <ol className="mt-3 space-y-2 text-sm text-charcoal">
      {MUST_INCLUDE.map((item, i) => (
        <li key={item} className="flex gap-3">
          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-forest tabular-nums">
            {i + 1}
          </span>
          <span className="leading-5">{item}</span>
        </li>
      ))}
    </ol>
  );
}

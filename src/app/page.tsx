import { ARRAY, LEARNING_OBJECTIVE, TARGET } from "@/lib/concept";

// Placeholder until the tutor UI is confirmed.
export default function Home() {
  return (
    <main className="mx-auto max-w-3xl p-8 font-sans">
      <h1 className="text-2xl font-semibold">AI Learning Companion — Binary Search</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">{LEARNING_OBJECTIVE}</p>
      <section className="mt-6 rounded-lg border p-4" aria-label="Practice problem">
        <p>
          Array: <code>[{ARRAY.join(", ")}]</code>
        </p>
        <p>
          Target: <code>{TARGET}</code>
        </p>
      </section>
    </main>
  );
}

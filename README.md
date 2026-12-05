# AI Learning Companion — Teach, Don't Tell

Socratic AI tutor for the Binary Search Concept Card. Guides learners with progressive hints instead of giving answers.

> Work in progress. Full README (architecture, prompt design, flow, limitations) lands with the feature build. See `CLAUDE.md` for the spec.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in at least one provider key + STATE_SECRET
npm run dev
```

## Scripts

- `npm run dev` — local dev server
- `npm test` — Vitest suite
- `npm run lint` / `npm run typecheck`
- `npm run build`

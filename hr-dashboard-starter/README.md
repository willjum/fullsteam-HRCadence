# HR Dashboard — Starter Kit

A reusable starter package for building Full Steam's **HR submissions dashboard**,
carrying over the stack, design system, and conventions proven on the Purchasing
Dashboard. Hand this whole folder to your coding agent at the start of the project.

## What's inside
- **`KICKOFF.md`** — read first. What we're building, for whom, and why (the product brief).
- **`CLAUDE.md`** — the project instructions: stack, roles/visibility, data model,
  the Verification Protocol, and the gotchas that carry over. Put this at the repo
  root of the new project so the agent loads it automatically.
- **`architecture.md`** — how to reuse the patterns; how the type/form-config engine
  works (the scalability mechanism); the territory-scoped visibility helper; build order.
- **`MONTHLY_UPDATE_FORM.md`** — the exact first form (from the current Google Form) as
  a ready form config: territory list, the six HR-topic questions, and the answer→flag
  mapping. This is the "+ New Update" form.
- **`design/`** — the actual design foundation, copied from Purchasing (drop-in):
  - `themes.ts` — the full theme token system (4 themes).
  - `ThemeContext.tsx` — the provider + `useTheme()` hook.
  - `index.css` — global styles incl. the `color-scheme` fix and keyframes.

## How to use it
1. Start a new project/session. Point the agent at this folder (attach it, or drop it
   into the new repo).
2. Tell the agent: "Read KICKOFF.md then CLAUDE.md, then scaffold per architecture.md."
3. Copy `design/` into the new app's `src/` (e.g. `src/app/theme/` + `src/styles/`),
   wrap the app in `<ThemeProvider>`, import `index.css`.
4. Build the users model + territory-scoped visibility first, then the Monthly
   Territory Update type, then the feed/analytics.

**Note:** this is a rebuild of an existing Apps Script app — keep its *functionality*,
but do NOT carry over its layout/design. Use `design/` (the Purchasing look).

## What this kit deliberately does NOT include
- The Purchasing Dashboard's business logic or the request portal (excluded on purpose).
- FedEx/shipping, purchasing forms — none of that carries over.
- The actual HR form fields — confirm those with the HR stakeholder (KICKOFF has a
  suggested starting set).

## Keep the discipline
The Purchasing Dashboard got fast and stable because of two habits — keep them:
- **Type-check gate**: `tsc --noEmit` wired into `build` so type errors block deploys.
- **Reviewer subagent** on anything touching Cloud Functions / `firestore.rules` /
  auth before deploying.
Both are described in `CLAUDE.md` → Verification Protocol.

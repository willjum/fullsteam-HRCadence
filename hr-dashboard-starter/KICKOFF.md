# Kickoff Brief — Full Steam HR Territory Updates Dashboard (rebuild)

**One-liner:** rebuild the existing "HR Territory Updates Dashboard" (currently a
Google Apps Script app) on the Purchasing Dashboard's React/Vite/Firebase stack and
design — same functionality, new look, built to scale to more submission types.

## Important: new look, not the old one
There is an existing, working version of this app (navy header, white cards, plain
tables). **Do NOT copy its layout or design.** Use the design system in `design/` (the
Purchasing Dashboard look — dark/light themes, sidebar shell, drawer + timeline,
stat cards). Match the *features* below, restyled in the new design language.

## The problem
Full Steam managers submit a **Monthly Territory Update** — how their territory is
doing that month (wins, issues, staffing, employee-relations items). HR reviews these,
flags issues (exit interviews, protected leave, SOP gaps, etc.), and tracks follow-ups.
Today it's an Apps Script app; we're moving it onto the modern stack so it's faster,
better-looking, and easier to extend.

## Who uses it
- **Admins** — full access; see all territories; manage users/roles/territory assignments.
- **HR reviewers** — see only the territories assigned to them; review, flag, follow up.
- **Submitters (branch/territory managers)** — **log into the dashboard** and submit
  their monthly update via the in-app **"+ New Update"** button (this replaces today's
  Google Form); they see/track only their own submissions.

Visibility is scoped by **assigned territories** (each reviewer has a list; admins see
all) — see `CLAUDE.md`.

## Feature set to rebuild (from the current app)
- **Submissions feed** — a card per submission: submitter, type (Full Monthly Update /
  Mid-month), reporting month, status (Pending → … → Resolved), an **AI summary**, and
  expand-to-view-full. Filters (month / territory / status / type) and top counters
  (Total / Urgent / Open follow-ups / Resolved).
- **AI summary** — each submission gets an LLM-generated summary (Cloud Function).
- **Issue flags** — HR Response Delays, SOP Updates Needed, Protected Leave, Exit
  Interview Flags, Support Needed, Recurring Questions (+ total). These drive analytics.
- **Analytics** — submission trends by month, Territories Active (X/Y), Urgent Flags,
  Mid-Month Updates, **Not-Yet-Submitted** (with names), and a **Territory Issue
  Heatmap** (territory × flags).
- **Users** — role (click to change) + assigned territories, add/remove.
- **Monthly reminders** — nudge whoever hasn't submitted for the current period.
- (**Overhead tab** exists today but is OUT of scope for now — disregard.)

## The non-negotiable: scalability
Model each kind of submission as a **type + form-config** (see `architecture.md`) so
adding **Time-Off** or **Onboarding** later is: add a type, write its form config,
done — no re-architecture. The current app already has two types (Full Monthly /
Mid-month); keep that generality.

## The form (exact fields — no more guessing)
The current Google Form's fields are captured verbatim in `MONTHLY_UPDATE_FORM.md`,
ready as a form config: Basics (territory / submission type / reporting month) + six
free-text HR-topic questions + optional additional context. Build it as the in-app
"+ New Update" multi-step modal (like Purchasing's New Request).

**Flags are AI-derived (resolved):** the six HR-topic answers map 1:1 to the six
heatmap flags; the AI-summary function raises a flag when an answer describes a real
issue (not "N/A"). So there are no flag checkboxes — the textareas are the inputs.

## Success criteria for v1
- Feature parity with the current app (feed, AI summary, flags, analytics/heatmap,
  users, reminders), restyled in the new design.
- Admins see all; HR reviewers see exactly their assigned territories — no more, no less.
- Adding a second/third submission type is a config change (spike it to prove).

## Reuse
Read `CLAUDE.md` first, then `architecture.md`. Copy `design/` into `src/`. Keep the
Verification Protocol (type-check gate + reviewer subagent for functions/rules).
Build order: users + territory scoping → shell → feed + drawer → type/form engine +
Monthly Update form → AI summary → analytics/heatmap → reminders.

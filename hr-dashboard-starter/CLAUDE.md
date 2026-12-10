# Full Steam Staffing — HR Dashboard (starter CLAUDE.md)

> This file is the project brief for a NEW app. It reuses the proven stack, design
> system, and workflow from the Full Steam **Purchasing Dashboard**. Adapt the
> specifics as you build; keep the conventions and the Verification Protocol.

## Project Overview
This is a **rebuild of the existing "HR Territory Updates Dashboard"** (currently a
Google Apps Script web app) onto the Purchasing Dashboard's stack + design. Managers
submit recurring territory updates; HR reviews, flags issues, and tracks follow-ups.

**IMPORTANT — do NOT carry over the current app's layout or design.** The existing
navy-header/white-card look is being replaced. Use the design system in `design/`
(the Purchasing Dashboard look) for ALL layout and styling. Match the *functionality*
below, not the current appearance.

The **first (and current) submission type is the Monthly Territory Update** — a
manager's monthly report on how their territory is doing. There is also a lighter
**Mid-month update** type. Build so adding more types later (Time-Off, Onboarding) is
a config + form change, NOT a re-architecture — model every "kind of submission" as a
*type* like Purchasing models travel/purchase/equipment/shipping. See `architecture.md`
→ "Adding a new submission type."

Non-technical end users. Prioritize speed, clarity, and easy handoff over cleverness.

### Feature parity checklist (from the existing app — rebuild these)
- **Submissions feed** — cards per submission: submitter, type badge (Full Monthly
  Update / Mid-month), reporting month, timestamp, status (Pending / … / Resolved),
  an **AI summary** of the submission, and "view full submission." Filters: month,
  territory, status, type. Counters: Total / Urgent / Open follow-ups / Resolved.
- **AI summary** — each submission gets an LLM-generated summary (a Cloud Function
  calls an LLM on the submission content; store the summary on the doc). Shown on the card.
- **Issue flags** — **HR Response Delays, SOP Updates Needed, Protected Leave, Exit
  Interview, Support Needed, Recurring Questions** (+ total). RESOLVED: these are
  **AI-derived**. The form's six HR-topic questions map 1:1 to these flags (all free
  text); the AI-summary function raises a flag when the answer describes a real issue
  (not "N/A"). See `MONTHLY_UPDATE_FORM.md` for the exact field→flag mapping.
- **Analytics tab** — Submission Trends by month (submissions, "territories active X/Y",
  urgent flags, most-active territory); KPI cards (Total Submissions, Territories Active,
  Urgent Flags, Mid-Month Updates, **Not Yet Submitted** with the list of names); and a
  **Territory Issue Heatmap** (territories × the flag columns above, colored by count).
- **Not-yet-submitted tracking + reminders** — per reporting month, show who hasn't
  submitted; drive a monthly reminder (Cloud Function) off it.
- **Users tab** — manage people: role (click to change) + assigned territories; Remove.
- **Overhead tab** — EXISTS in the current app but **out of scope for now** (disregard).

---

## Roles & Visibility (scoped by ASSIGNED TERRITORIES)

This is how the existing app works — visibility is by **assigned territories**, not a
strict manager tree. Two reviewer roles + the submitters:

| Role | Sees | Can do |
|------|------|--------|
| `admin` | **All** territories, org-wide | Full review/action + manage users, roles, and territory assignments |
| `hr` (reviewer) | **Only** the territories assigned to them | Review submissions, add notes, set status / follow-ups |
| `submitter` (branch/territory manager) | Their **own** submissions | **Logs into the dashboard** and submits via the in-app **"+ New Update"** form (this REPLACES the Google Form); tracks their own submissions |

**"+ New Update" button:** the sidebar/header primary CTA (Purchasing's "+ New
Request") is relabeled **"+ New Update"** in this app. It's role-aware — submitters get
it too (like Purchasing lets `member` submit), opening the multi-step Monthly Territory
Update form. See `MONTHLY_UPDATE_FORM.md` for the exact fields.

Notes:
- Each `users` doc has `role: "admin" | "hr"` and `territories: string[]` (the
  territories that reviewer is responsible for). `admin` → all; `hr` → the listed
  territories. In the current Users tab, admins show "All territories" and HR users
  list their assigned ones (e.g. Miguel = Amanda Calvert, Areli Guerrero, …).
- **Scope the submissions query**: `admin` → all; `hr` → `submission.territory ∈ user.territories`; `submitter` → `submittedBy == me` (their own only).
- Managers who submit are identified by their territory/name on the submission
  (`submittedBy` + `territory`); they don't need a dashboard login unless you add a
  submit-only view. (Today submissions come in via a form.)
- Role + territory assignment is editable in the **Users tab** (click role to change,
  assign territories, remove) — mirror Purchasing's Teams/roles admin screen.
- **HR data is sensitive.** The coarse boundary (authenticated Full Steam user) goes in
  `firestore.rules`; territory scoping is applied in the query layer. If submissions
  contain sensitive employee-relations content (they do — see the exit-interview /
  protected-leave examples), consider enforcing territory scope server-side (a Cloud
  Function read API or rules that check the caller's assigned territories) rather than
  relying on client-side filtering alone.

---

## Tech Stack (same as Purchasing Dashboard)

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript, Vite 6 |
| Styling | Tailwind + inline CSS-in-JS theme tokens (`useTheme()`) |
| Components | shadcn/ui (Radix) + lucide-react icons + motion/react |
| Backend | Firebase Cloud Functions v2 (Node 20, TypeScript) |
| Database | Firestore (Native mode) |
| Auth | Firebase Auth (Google SSO, "Internal" OAuth consent) |
| Email | Nodemailer (SMTP) + optional Gmail OAuth |
| Hosting | Firebase Hosting (SPA rewrite to index.html) |
| Secrets | Google Secret Manager |

Design foundation is included in `design/` — see `architecture.md` to wire it in.

---

## Suggested Firestore Data Model

```
users/{email}                # doc id = email (matches Purchasing convention)
  email, displayName, role: "admin"|"hr"|"submitter", territories: string[], active
  # admin → all territories; hr → the listed territories; submitter → own submissions only

submissions/{autoId}
  type: "monthly_update" | "mid_month"   # the pluggable type key — more later
  territory: "Amanda Calvert"            # the territory this update is about (scoping key)
  submittedBy (email/name)
  reportingMonth: "2026-06"              # period — drives dedupe, not-yet-submitted, reminders
  status: "pending" | "in_review" | "follow_up" | "resolved"
  urgent: boolean                        # rolls into the "Urgent" counter
  flags: {                               # structured issue flags → analytics heatmap
    hrResponseDelays, sopUpdatesNeeded, protectedLeave,
    exitInterview, supportNeeded, recurringQuestions   # count or boolean each
  }
  aiSummary: string                      # LLM-generated summary of the submission
  formData: { ... }                      # type-specific fields (mirror Purchasing's formData)
  notes: [ { author, avatar, content, eventType, createdAt } ]  # attributed timeline
  createdAt, updatedAt
```

- Keep `formData` a free map keyed by field id (like Purchasing) so a new type just
  ships a new form config — no schema migration.
- `territory` is the **scoping key** (HR reviewers see only their assigned territories)
  AND the analytics dimension (the heatmap is territory × flags).
- `reportingMonth` powers "one update per territory per month", the Not-Yet-Submitted
  list, and the monthly reminder.
- `flags` roll up into the Territory Issue Heatmap + Urgent counter. They are
  **AI-derived** from the six free-text HR-topic answers (field→flag mapping in
  `MONTHLY_UPDATE_FORM.md`) — the AI-summary function raises a flag only when an answer
  describes a real issue (not "N/A").
- `aiSummary` (and `flags`) are written by a Cloud Function that calls an LLM on the
  submission content, ideally in one structured-output pass.
- Reuse Purchasing's **attributed timeline**: every status change / note is a `Note`
  object appended to `notes`, written with the actor's name/avatar.

Status vocabulary is a suggestion — pick what fits HR review (e.g. submitted →
reviewed / needs-changes → acknowledged). Whatever you choose, enumerate it in ONE
`Status` union and thread it through exhaustively (see the Purchasing "cancelled"
change for the full list of places a status touches: color maps, filters, analytics,
timeline event config).

---

## Verification Protocol (Definition of Done) — carry this over

A change is NOT done at "the edit succeeded." Before declaring complete:

1. **Transpile-check** edited files: `npx --yes esbuild@0.21.5 <file> --jsx=automatic --outfile=/dev/null` (frontend) or `--platform=node` (functions). Syntax only — esbuild does NOT type-check.
2. **Type-check** the frontend: `npm run typecheck` (`tsc --noEmit`). This is the real gate for wrong-argument/wrong-shape bugs. Wire it into `build` so the hosting predeploy blocks a type error: `"build": "tsc --noEmit && vite build"`.
3. **Confirm the deploy target:** UI → `--only hosting`; `functions/src/index.ts` → `--only functions`; `firestore.rules` → `--only firestore:rules`.
4. **UI changes get a browser smoke-test** — open the page, click the changed control, confirm no new console errors.
5. **Reviewer subagent for high-stakes changes** (functions, `firestore.rules`, `auth.ts`): run a fresh-context review of the diff before deploying.
6. **Log it** in a "Recently Completed" section here, and add a gotcha when a new sharp edge is found — encode the fix, not just the instance.

Install the **`verify-dashboard-change`** skill (or an HR-renamed copy) so this runs consistently.

---

## Gotchas that carry over from Purchasing (avoid re-learning these)

1. **Type-check gate is essential.** A Figma-Make export ships with no TS tooling; esbuild strips types. Add `typescript` + `@types/*` + a lenient `tsconfig.json` (`strict:false`, `skipLibCheck:true`, `noEmit:true`) and the `tsc --noEmit` build gate on day one. This class of bug (wrong args to a function, wrong prop shape) is invisible to esbuild.
2. **Native `<select>` options render invisible on Windows/Chrome** unless you set `color-scheme` on `:root[data-theme=…]` AND an explicit `color` on each `<option>`. macOS masks the bug — a Mac dev won't reproduce it. (The fix is already in `design/index.css`.)
3. **Reused drawer/panel state leaks across rows.** If a detail drawer is reused across list rows (only the `request`/`submission` prop changes, no remount), any state seeded with `useState(prop.*)` keeps the previous row's value. Reset all per-item state in a `useEffect(..., [item.id])`.
4. **Notes save as an OBJECT, not loose args.** A timeline note is `addNote(id, { author, avatar, content, eventType, createdAt })` — passing loose strings spreads into a garbage char-indexed object that vanishes on reload.
5. **Multi-domain Google sign-in.** Full Steam's entity domains (atrainstaffing, fssstaffing, fsstaffing, jolietstaffing, laceytrainstaffing, lonestarstaffing) are secondary domains under the ONE `fullsteamstaffing.com` Workspace. Use `hd: "*"` on the auth provider and list all domains in the `firestore.rules` domain regex. A new custom domain also needs BOTH Firebase Auth → Authorized domains AND the browser API key's HTTP-referrer allow-list updated.
6. **Storage uploads go through a Cloud Function** (Admin SDK, `makePublic()`), not direct browser→Storage, so no `storage.rules` needed — but that makes files public-by-URL. For **HR data this matters more than it did for purchasing** — consider signed URLs or App Check if submissions contain anything sensitive.
7. **Attributed status logging.** Route every status change through one `updateStatus(id, status, actorName, actorAvatar, reason?)` that appends a timeline note, so the history is real and attributed (not synthesized from `updatedAt`).

---

## Recently Completed
(start logging here as you build)

## In Progress / Next Step
- Scaffold the app from the design foundation in `design/` (see `architecture.md`).
- Build the `users` model + manager-tree helper first — visibility is the backbone.
- Ship the Monthly Territory Recap as the first submission type.

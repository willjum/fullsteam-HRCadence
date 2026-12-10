# HrCadence — Full Steam HR Territory Updates Dashboard

Rebuild of the Apps Script "HR Territory Updates Dashboard" on the Purchasing
Dashboard stack + design. Full brief in `hr-dashboard-starter/` (KICKOFF.md,
architecture.md, MONTHLY_UPDATE_FORM.md) — that kit is the source of truth for
features; THIS file tracks project-specific facts and the build log.

## Project facts
- Firebase project: **hrcadence** (number 394122846372), org fullsteamstaffing.com.
- Hosting public dir `dist` (SPA rewrite). Functions: TypeScript, **Node 24**, no ESLint.
- Stack: React 18 + TS + Vite 6, **Tailwind v4 via `@tailwindcss/vite`** (no PostCSS
  config), theme tokens from `src/theme/themes.ts` via `useTheme()`.
- Styling convention: Tailwind for layout, theme tokens (inline style) for color.
  No hardcoded hex in components.
- Build gate: `"build": "tsc --noEmit && vite build"` — type errors block deploys.
- Env: `.env.local` → `VITE_FB_API_KEY`, `VITE_FB_AUTH_DOMAIN`, `VITE_FB_PROJECT_ID`,
  `VITE_FB_APP_ID`.

## Roles (4 — one more than the kit)
| Role | Sees | Can do |
|------|------|--------|
| `admin` | all | everything incl. Users tab |
| `executive` | all | notes + status changes; **no** user management |
| `hr` | assigned `territories[]` + own submissions | notes + status changes |
| `submitter` | own submissions | submit "+ New Update" |
Anyone can submit (covers Maria Zarco: `hr` with territories=[Mayra Aguilar] AND
submits for her own "Maria Zarco" territory).

- Admins: cmartinez, wramirez, jvaldez, brenda.pelayo, lrodriguez @fullsteamstaffing.com
- Executives: khealey, mramirez
- HR: mrodriguez (Amanda Calvert, Areli Guerrero, Juan Brand, Nicole Olmos);
  iflores (Adrianna Zepeda, Daisy Pena, Gloria Arce, Maria Apolonio, Maria Zarco,
  Gloristela Morales-Juarez, Sasha Daing); murive (same as Ida minus Sasha Daing);
  mzarco (Mayra Aguilar)
- Submitters: the 12 territory managers — see `src/lib/constants.ts` TERRITORIES.
  NOTE: acalvert@**jolietstaffing.biz**, jbrand@**lonestarstaffing.biz**,
  aguerrero@atrainstaffing.com — the rest @fullsteamstaffing.com.
- Venetzy Martinez resigned — NOT a territory.

## Key decisions
- Territory scoping enforced in **firestore.rules** (HR data is sensitive), not
  client-side only. Current rules are the firebase-init 30-day open default —
  replace in M2, review with fresh-context subagent before deploy.
- AI summaries + flags: **Claude API**, one structured-output call per submission
  (Cloud Function on create). Key in Secret Manager. Flags are AI-derived from the
  six answers; "N/A"/none ⇒ no flag.
- Statuses: `pending | in_review | follow_up | resolved` (one union in constants.ts).
- Mid-month type = same 6 questions, all optional, no one-per-month dedupe.

## Verification Protocol (Definition of Done)
1. `npx --yes esbuild@0.21.5 <file> --jsx=automatic --outfile=/dev/null` (syntax).
2. `npm run typecheck` — the real gate.
3. Confirm deploy target: `--only hosting` / `--only functions` / `--only firestore:rules`.
4. UI changes → browser smoke-test, no new console errors.
5. Functions / rules / auth changes → fresh-context reviewer subagent on the diff first.
6. Log below; add a gotcha when a sharp edge is found.

## Gotchas
1. (from Purchasing) `tsc` gate, invisible `<select>` on Windows (fix in
   `src/styles/index.css`), drawer state reset on `[item.id]`, notes are OBJECTS,
   multi-domain sign-in (`hd:"*"` + domain regex incl. **.biz** TLDs), attributed
   status changes through one `updateStatus()`. Details: `hr-dashboard-starter/CLAUDE.md`.
2. themes.ts uses `String.replaceAll` — tsconfig `target`/`lib` must be ≥ ES2021.
3. Firebase-init's placeholder `dist/index.html` wasn't deletable by the sandboxed
   build until file-delete permission was granted for the folder.
4. **Don't `npm install` from the Linux sandbox** — it writes linux-x64 native
   binaries (rollup/esbuild/tailwind-oxide) into the shared `node_modules`, breaking
   `vite` on Will's arm64 Mac (npm optional-deps bug #4828). Installs and
   `dev`/`build` runs happen on Will's machine; sandbox verification = `npm run
   typecheck` + esbuild syntax checks only.

## Recently Completed
- **M1 (2026-07-08):** Vite/React/TS scaffold at repo root; design/ copied to
  `src/theme` + `src/styles`; Tailwind v4 vite plugin; tsc gate in `build`;
  Firebase SDK + Google SSO login gate (domain allowlist, `hd:"*"`); placeholder
  signed-in screen with theme toggle. Smoke-tested ✓.
- **M2 (2026-07-08):** users model (`AppUser` + `ownTerritory`), auth context
  loads users/{email} live; NotProvisioned screen; `visibleSubmissions`/`canAct`
  helpers; Users tab (add/remove, role select, territory chips, self-lockout
  guards); seed script `scripts/seed-users.mjs` (client SDK — run BEFORE rules
  deploy); real firestore.rules. Rules passed fresh-context security review;
  fixes applied: AI fields blocked on create, `active` enforced server-side,
  role/status validated, notes append-only, ownTerritory binding on create.

- **M3 (2026-07-08):** app shell — sidebar (brand, "+ New Update" CTA, role-aware
  nav w/ admin-only Users, user widget + sign out), header (per-page title, theme
  toggle), hash-based navigation (`src/lib/navigation.tsx`, no router dep).
  Placeholder pages for Dashboard/Submissions/Analytics. Seed done in prod mode
  via temporary users-only seed-window rules (files deleted after).

- **M4 (2026-07-08):** submissions data layer (`src/lib/submissions.ts` —
  role-SCOPED live queries per the rules: admin/exec fetch-all, hr territory-in
  UNION own, submitter own; client-side sort avoids composite indexes; all
  status changes through one attributed `updateStatus()`); StatusBadge (one
  Status→color map); feed page w/ clickable stat counters + filter pills +
  month/territory/type selects; SubmissionCard (type badge, urgent chip, AI
  summary line, flag chips); SubmissionDrawer (status actions gated by
  `canAct`, AI summary section, full Q&A, attributed timeline, note composer;
  per-item state reset on `[s.id]`). Admin-only dev "sample submission" button
  in the empty state (remove in M5).

- **M5 (2026-07-08):** type/form-config engine (`src/types/formConfig.ts` —
  FormField/FormStep/SubmissionTypeConfig + `showIf` visibility; one
  `FieldInput` renderer switching on field.type); `src/forms/registry.ts`
  (Monthly = 6 required questions + optional context; Mid-Month = same all
  optional, no dedupe; reporting-month options); `FormModal` multi-step modal
  off the "+ New Update" CTA — type picker, territory locked to `ownTerritory`
  when present, one-per-(territory,month) dedupe check on Monthly, per-step
  validation ("N/A" hint), success screen. Dev sample button removed.

- **M6 (2026-07-08):** `aiSummary` Cloud Function (functions/src/index.ts) —
  onDocumentCreated(submissions/{id}) → Claude API (claude-sonnet-5, forced
  tool_choice structured output) → writes aiSummary + 6 flags + urgent.
  Sanitized flag keys, 60s fetch timeout, no-retry semantics documented,
  failure leaves doc pending (no client-visible error). Passed fresh-context
  review. Future (logged, not built): backfill/retry path for failed
  summaries; formData length caps in rules.

- **M7 (2026-07-09):** Analytics page — month picker; KPI cards (Submissions,
  Territories Active X/Y, Urgent Flags, Mid-Month, Not-Yet-Submitted); CSS
  trends bars (last 6 months, urgent counts); Not-Yet-Submitted chips;
  Territory Issue Heatmap (scope territories × 6 flags + total, intensity via
  `color-mix` over theme token — no chart lib, no new deps). Dashboard page —
  greeting, current-month stat cards, "Needs attention" queue (pending /
  follow-up / urgent) linking to the feed. All off the same scoped live
  `useSubmissions` data. M6 live-verified: N/A ⇒ no flags; real issues ⇒
  correct flags + urgent.

- **M8 (2026-07-09):** `monthlyReminder` scheduled function
  (functions/src/reminders.ts) — 25th 9am PT; outstanding = active users w/
  `ownTerritory` minus territories with a monthly_update this month (self-
  maintaining, covers Maria Zarco dual-role); per-manager reminder + always-on
  admin roll-up (heartbeat). SMTP via defineString params + SMTP_USER/PASS
  secrets; nodemailer w/ requireTLS off-465, fail-fast timeouts, retryCount 2.
  Passed fresh-context review.

- **M8 deployed + tested (2026-07-09):** SMTP secrets set, force-run verified
  via Cloud Scheduler. `MAIL_OVERRIDE_TO` test-mode param added (redirects all
  mail, [TEST] subjects) — currently ACTIVE (= wramirez) in
  `functions/.env.hrcadence`. MAIL_FROM = "Full Steam HR <notifications@...>".

- **Shell polish (2026-07-09):** Purchasing-parity chrome — collapsible sidebar
  (72px icon rail, state in localStorage `fss-sidebar-collapsed`), user-widget
  gear menu (Appearance… + Sign out), AppearanceModal (dark/light preference
  cards w/ mini previews, drives darkPref/lightPref via setTheme), header
  segmented Dark|Light toggle (setFamily). Density pass: root `--font-size`
  16→14px (everything is rem-based, so this densifies the whole UI); drawer
  restyled as floating inset card (rounded-2xl, 12px margins, slide-in
  keyframe); `UiProvider` (src/lib/ui.tsx) coordinates sidebar collapse —
  auto-collapses while a drawer is open, restores after. Color-pop pass: added
  8 `badge*Text` tokens to themes.ts (hue-matched to the glass `badge*Bg`
  tokens; dark-hc/warm-light inherit automatically) — status/type/role badges
  and flag chips now use colored text + status dot + `color-mix` border
  instead of flat gray `drawerPillColor`. Flag chips use the amber "pending"
  pair (warning semantics).

- **Design-parity pass (2026-07-09):** shared `StatCard` (icon tile +
  navBadge context pill + 28px tight value; hover/active statCardHover
  tokens) used on Dashboard/Submissions/Analytics — clickable cards deep-link
  via new hash-query nav params (`setPage("submissions", {status})`;
  SubmissionsPage syncs filters from params, incl. new urgent-only filter).
  ONE status system: `src/lib/status.ts` `statusMeta()` feeds StatusBadge,
  drawer status buttons (now color-paired), everywhere. Drawer restructured:
  header = reference pill (month · territory, drawerId tokens) + type badge +
  urgent chip + title + StatusBadge + meta, then status actions, then
  Details|Timeline tab bar (drawerTab tokens); composer pinned to Timeline
  tab; relative timestamps (`relTime`). Sidebar brand tile (ctaIconBg +
  ClipboardList); header titles text-2xl tracking-tight. Gotcha: lucide's
  `Map` icon shadows global `Map` — import as `MapIcon`. Gotcha: the sidebar
  is `position: sticky` → it's a stacking context, so overlays rendered
  inside it paint UNDER the main content — portal modals to document.body
  (AppearanceModal does this via createPortal).

- **Rosé themes (2026-07-09):** `dark-rose` + `light-rose` — derived via
  `rosify()` string transform (indigo accent scale → rose scale; semantic
  status hues untouched), same pattern as `warmify`. ThemeId union,
  DARK/LIGHT_VARIANTS, color-scheme CSS rules, and AppearanceModal
  (3-col grids) all extended.

- **Monthly Pulse sign-in (2026-12-10):** replaced LoginScreen with the Figma
  Make "Monthly Pulse" page (src/components/auth/PulseSignIn.tsx + scoped
  src/styles/pulse-signin.css). Export's global `body`/`html` base styles were
  scoped under `.cadence-root` so they can't bleed into the themed app
  post-sign-in; its `color-scheme`/Tailwind/Inter imports dropped (app already
  provides them; Space Grotesk added). Auth error surfaces in the card
  (--cadence-ember). Favicon + hrcadence.svg pulled into public/, favicon
  linked in index.html. LoginScreen.tsx deleted.

## In Progress / Next
- Visual QA of the parity pass (screen-by-screen vs Purchasing).
- v1 ship: `npm run build` + `firebase deploy --only hosting`; verify
  hrcadence.web.app sign-in incl. one .biz account (Amanda/Juan).
- **BEFORE the 25th: remove MAIL_OVERRIDE_TO from functions/.env.hrcadence and
  redeploy functions** — otherwise real reminders go only to Will.
- Delete test submissions via Firestore console before go-live.

## Backlog (post-v1)
- Backfill/retry path for submissions whose AI summary failed (currently stuck
  "pending" forever).
- formData length caps in firestore.rules (+ form UI) — bounds token cost.
- Admin delete-submission button in the UI (today: Firestore console only).
- HTML email template matching Purchasing's branded card style.

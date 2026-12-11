# HrCadence Dashboard Rework — Design Spec

For the HrCadence agent. Goal: rebuild the dashboard in the design language of the Full Steam Purchasing Dashboard — the flagship internal tool — with content remapped to HrCadence's domain. This rework is the centerpiece of the migration off the legacy Apps Script tool: the first screen HR compares against the old spreadsheet must end the argument. Everything below was extracted from the purchasing repo's live code, so values are real, not vibes.

Read PRACTICES.md first; its verification protocol and working agreements apply to all of this.

## 1. What we're building (one paragraph)

The HR/admin dashboard becomes: a 4-card stat row → a row of submission-type quick-nav tiles → a two-column main area with a tabbed **Review Queue** (left, dominant) and a **Territory Board** side panel (right) that swaps to a detail drawer when a submission is selected. Territory managers (submitters) get their own, simpler home — see §6. All of it ships behind a feature flag with an admin preview, themed through HrCadence's existing token system.

## 2. Design language (extracted from purchasing)

**Shell.** Deep app background (`#07070f` in dark), content on translucent cards. Cards: `rounded-2xl`, background `rgba(255,255,255,0.025)`, border `1px solid rgba(255,255,255,0.07)`, hover lifts background/border one step. Light theme equivalents: bg `#ffffff`, border `rgba(15,23,42,0.09)`, shadow `0 1px 2px rgba(15,23,42,0.04), 0 1px 3px rgba(15,23,42,0.02)`, app bg `#f3f5f9`.

**Stat card anatomy** (top to bottom): header row with a 38×38 `rounded-xl` icon tile (icon 18px, tinted color on a `rgba(color,0.12)` bg) and, right-aligned, a small status pill (`rounded-full px-2 py-0.5`, 10.5px text) — green `#4ade80` on `rgba(74,222,128,0.1)` for live/positive states, amber `#fbbf24` on `rgba(251,191,36,0.1)` with a clock icon for waiting states; then the value at 28px, `letter-spacing -0.03em`, and the label at 13px in the muted label color. Whole card clickable, navigating to the filtered list it summarizes.

**Quick-nav tile anatomy:** horizontal `rounded-2xl px-4 py-3.5` button — 34×34 icon tile (`${color}18` bg), label 13.5px + count sub-line 12px, trailing arrow in `${color}60` that nudges right on hover (`translate-x-0.5`, 150ms). Tile bg `rgba(color,0.08)`, border `rgba(color,0.18)`, hover deepens both.

**Status pills:** label + leading dot, tinted bg at ~0.1 alpha, text at the 400-series tint. Pending `#fbbf24`/dot `#f59e0b` **with pulse animation**; approved/positive `#4ade80`/`#22c55e`; completed/indigo `#a5b4fc`/`#6366f1`; rejected/red `#f87171`/`#ef4444`; neutral `#94a3b8`/`#64748b`.

**Urgency flags** are computed live, never stored, each with label + color (red `#f87171` for overdue/urgent, orange `#fb923c` for escalated, amber `#fbbf24` for waiting-on-someone), and items in the action tab sort by a score (flag weight + priority + capped age) so the worst thing is always first.

**Motion:** 200ms transitions on hover states, 300ms layout shifts (panel swap), one `AnimatePresence` swap between side panel and drawer. Nothing bouncy.

## 3. Content mapping (purchasing → cadence)

| Purchasing element | HrCadence equivalent |
|---|---|
| Total Requests (indigo, Activity icon, "live" pill) | **Submissions this month** — "December 2026" pill |
| Pending Review (amber, Clock, "awaiting action") | **Awaiting review** — submissions not yet reviewed |
| Completed (green, CheckCircle, "all time") | **Territories reported** — `N/12`, pill flips green at 12/12, amber otherwise |
| Requests This Month (trend vs last month) | **Open items** — urgent flags + follow-ups, trend vs last cycle |
| Type nav tiles (Travel/Equipment/Shipping/Purchase) | **Submission-type tiles** — Full Monthly, Mid-Month, each with this-month counts; the row is driven by the form-type config, so a future type (or a "Requests" type if HR asks) is one config entry and appears automatically |
| Work Queue tabs: Action required / New submissions / Updates | **Review Queue tabs: Needs attention / New submissions / Updates** — identical bucketing rules: *Needs attention* = any live urgency flag (unresolved urgent flag from AI, follow-up open past N business days, overdue review), sorted by score; *New submissions* = pending with no activity yet; *Updates* = activity in the last 7 days, ages out |
| Workload Mix side panel | **Territory Board** — see §4 |
| Ticket drawer in right column | **Submission drawer** — existing detail drawer restyled to match (Details / Timeline tabs, status actions row, AI summary block keeps its treatment) |
| Sidebar "New Request" CTA | **New Update** CTA, same prominence |

Queue row anatomy follows purchasing: avatar/initials, title ("December 2026 — Maria Apolonio"), sub-line (submitter · type · territory), type pill, status pill, age, chevron. Left rail accent derived from the type's config color so rail and pill can never drift.

## 4. The Territory Board (side panel — our upgrade over purchasing)

A 272px-wide card listing all 12 territories for the selected month: territory name, submitter, and a state dot — green (reported, reviewed), indigo (reported, awaiting review), amber pulse (not yet submitted, before deadline), red (missing, past deadline). Header shows `N/12 reported` and a month switcher. Clicking a territory filters the queue to it (same interaction as purchasing's WorkloadMix type filter). Bottom line: "Not yet submitted" names, which doubles as the reminder-email audience preview. This board is the heatmap promoted to the front page and the single thing the old Apps Script tool could never show.

## 5. Theming — tokens, not a skin

Implement every color above as **tokens in HrCadence's existing theme system** (the ~340-token record), not hardcoded. Dark becomes the default theme and matches the purchasing values in §2; Light maps to purchasing's light values; the other themes (both Rosé included) derive exactly as they do today — token fixes flow through. The Rosé themes ship day one of the rework. Removing or degrading the theme picker is out of scope and would hurt adoption.

## 6. The submitter's home (parallel world — wire it deliberately)

Territory managers never see the review queue. Their dashboard, same design language, answers one question in one screen: **"Where does my month stand?"**

- Hero card: their territory, the current month, and a state — Submitted ✓ (green, with date) or a deadline countdown (amber) — plus one primary **New Update** button.
- A compact history list of their own past submissions with status pills (so imported legacy history shows here — continuity is the migration's first impression).
- Any open follow-up question directed at them, surfaced as a Needs-attention card they can answer in one click.

Checklist for every rework change: admin view, HR reviewer view (territory-scoped), submitter view, and the nav/redirect wiring for each. Smoke-test all three with real test accounts before calling anything done.

## 7. Identity layer — what makes it HrCadence's own (do not skip)

Lesson from the payroll rework, learned the hard way: a structural 1:1 of purchasing reads as a reskin and lands flat. Payroll only felt right once it got its own identity on the shared bones (its Midnight theme, its own monogram, its own display type). HrCadence gets the same treatment from day one, built around the identity its new sign-in page establishes — **the monthly pulse, in ember-rose**:

- **Signature accent:** muted ember-rose (~`#E8707B`) is HrCadence's color the way indigo is purchasing's — it owns the primary CTA, the active nav state, the "this month" stat pill, and the Territory Board's reported-state moments. Purchasing's status colors (pending amber, approved green, etc.) stay universal; the rose is the brand on top.
- **Signature motif:** the pulse. One restrained use on the dashboard — the Territory Board's header dot emits a slow pulse ring when a new submission lands, and the awaiting-submission state breathes gently (same CSS-only, reduced-motion-safe treatment as the sign-in constellation). Nowhere else; one motif used once reads as identity, used everywhere it reads as noise.
- **Display type:** pick one display face for stat values and page headings (distinct from purchasing's), applied via the theme system the way payroll keys Midnight's typefaces off `data-theme`.
- **One front door, one look:** the sign-in page, dashboard, favicon and notification emails share the same identity — don't ship a rose sign-in opening onto an indigo dashboard.
- The Rosé themes are first-class citizens of this identity, not variants — in HrCadence the warm palette is on-brand in a way it's not anywhere else.

The test before flipping the flag: put a screenshot of this dashboard next to purchasing's. If someone who uses both can't instantly say which is which, the identity layer isn't done.

## 8. Build order

1. Tokens: extend the theme record with the shell/stat-card/pill/tile tokens for all six themes.
2. Stat row + type tiles (admin), driven by live scoped queries.
3. Review Queue with the three-tab bucketing + urgency scoring.
4. Territory Board + queue filtering.
5. Submission drawer restyle in the right column (panel ↔ drawer swap).
6. Submitter home.
7. Identity layer (§7) across all of the above.
8. Flag on for admin preview → HR pilot feedback → default on.

Everything behind one feature flag with admin-only preview until HR has seen it. Per PRACTICES.md: tsc gate, fresh-context review for anything touching rules or functions (this rework should be almost entirely frontend — if it isn't, stop and reconsider), Will deploys manually. Time the default-on flip between reporting cycles.

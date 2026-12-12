# Tab 1 — Submissions: Workflow, Notifications, Rules, Redesign

Agreed 2026-12-10 (brainstorm session, informed by the legacy Apps Script tool —
insight only, no logic ported). This is the source of truth for the Submissions
tab rework. PRACTICES.md applies throughout.

## Decisions (locked)

1. **"Urgent Flag" becomes a third submission type** — manager-declared, any
   time, no monthly dedupe (legacy parity; managers already use this).
2. **Follow-up replies happen in-app only.** Submitters get note-append rights
   on their own submissions; follow-up emails deep-link to the reply box. No
   Gmail reply-capture pipeline (revisit only if pilot demands).
3. **Notifications go to territory reviewers, from
   "Full Steam HR <notifications@fullsteamstaffing.com>"** — same sender
   identity as Purchasing / Payroll / Go-Live.

## Workflow

- Types: `monthly_update` (full cadence, dedupe), `mid_month` (optional, no
  dedupe), **`urgent_flag` (NEW)** — short form: territory (locked to
  ownTerritory as usual) + "What's urgent?" (required textarea) + "Who's
  involved?" (optional). Reporting month auto-stamped (Pacific). AI summary
  still runs; the Review Queue treats `type === "urgent_flag"` as
  needs-attention by type, independent of the AI verdict.
- Conversation state: when the newest timeline entry on a non-resolved
  submission is the SUBMITTER's, the queue shows a "Manager replied" attention
  flag (legacy's "Manager Responded" step, derived instead of tracked).
- Amendments stay out of scope: corrections go through Mid-Month (keeps
  history clean); submissions remain immutable after create.

## Notification matrix (Cloud Function, diff-driven, one-write-one-email)

On each submission write, compare the before and after states. Derive
recipients server-side from the submission and active users. Send from
notifications@ with the Kalends HTML card and honor `MAIL_OVERRIDE_TO`.

Use the shared Functions parameter `APP_URL` for notification links,
email images and monthly reminders. The public submission link is
`https://hrcadence.fullsteamstaffing.ai/#/submissions?submission=<id>`.
Keep the base URL free of trailing slashes. When the public host changes,
update the project setting and its fallback in `functions/src/mail.ts`
and redeploy both mail functions.

| Event (diff) | Recipients | Notes |
|---|---|---|
| Created | hr users with `territory ∈ territories[]`; **+ admins if `type == urgent_flag`** | Replaces legacy new-submission email. Subject `[Urgent Flag]` prefix when applicable. |
| `urgent` false→true (AI) | same as created | Skip if `type == urgent_flag` (already notified loudly at create). |
| status → `follow_up` | submitter | Include the status-change note text ("HR has a question"); deep link to their submission. |
| notes grew & newest note author == submitter | hr reviewers of that territory | "Manager replied" — closes the legacy reply-capture gap in-app. |
| status → `resolved` | submitter | One-line confirmation, quiet tone. |

Every email the function sends is also appended to the submission's timeline
(`eventType: "email_sent"`, author "HrCadence", content = who was notified) so
history lives in ONE place, like the legacy Notes Log did.

De-dupe guard: one email per write (derive from a single before/after diff);
no re-send on function retry without a fresh qualifying diff.

## Rules changes (ONE deploy, fresh-context review mandatory)

1. Create whitelist: `type in ['monthly_update','mid_month','urgent_flag']`.
2. **Submitter reply permission**: submitters may update their OWN submission
   iff `diff().affectedKeys().hasOnly(['notes','updatedAt'])` AND
   `notes.size() > resource.data.notes.size()` (append-only, strictly
   growing, status untouchable).
3. Form UI gets `maxLength` (5000) per textarea; rules-level length caps
   remain impractical (no map iteration in rules) — documented limitation.

## Redesign brief (run through Figma Make — §identity from DASHBOARD-REWORK §7)

**What it is:** the Submissions tab of HrCadence, an internal HR review tool.
A dense, confident review queue — NOT a generic card feed, NOT a navy
spreadsheet. Dark theme first (app bg `#07070f` family), ember-rose
`#E8707B` as the brand accent (selected states, active filter, focus moments),
Space Grotesk for headings/values, Inter for body, 14px-root density.
Status hues stay universal: pending amber `#fbbf24`, in-review blue `#60a5fa`,
follow-up teal `#2dd4bf`, resolved green `#4ade80`, urgent red `#f87171`.

**Layout:** full-width queue. Top: saved-filter pills ("All · This month ·
My territories · Urgent · Awaiting reply") + month/territory/type selects +
result count. The list: one row per submission — avatar/initials, title
("December 2026 — Maria Apolonio"), sub-line (submitter · type), type pill
(Full Monthly orange / Mid-Month purple / **Urgent Flag red, filled, loud**),
attention chips ("Manager replied", "Open 4d"), status pill with dot,
relative age, chevron. Left rail accent in the type color. Selected row:
ember-rose border + lifted bg, feeding the detail drawer (existing floating
drawer — show it open in one frame, Details/Timeline tabs, timeline now
including small "email sent" system entries).

**States to design:** default list (12+ rows, realistic HR content — FMLA
delays, SOP questions, exit interviews, N/A months), an urgent_flag row,
empty-state ("No submissions match"), and the deep-linked state (one row
highlighted as if arrived from an email link).

**Do NOT:** navy headers, table gridlines, generic shadcn cards, indigo as
the brand color, emoji iconography.

## Build order (after design lands)

1. Rules change (type whitelist + submitter append) → review → Will deploys.
2. `urgent_flag` type config + form tweak (maxLength) — frontend.
3. Notification function (+ HTML email template, timeline echo) → review →
   Will deploys functions.
4. `?submission=<id>` deep-link param → opens drawer (feed + rework queue).
5. Figma Make export lands → integrate as the new SubmissionsPage behind the
   existing `dashboardRework` flag; smoke-test all four roles.

# K3 — Legacy history import (data contract)

Status: **DRAFT for Will's approval — nothing imported yet.** Dry-run tooling:
`scripts/import-legacy.mjs` (+ synthetic fixture
`scripts/sample-legacy-export.csv`). No live imports until every decision
below is signed off and the rollout gate is satisfied.

## Source

One CSV export of the legacy "Monthly HR Territory Update" responses Sheet
(File → Download → CSV). The importer maps columns by HEADER TEXT, configured
in `COLUMNS` at the top of the script — when the real export's headers differ
from the fixture's, edit that map only.

| Sheet column (header text) | → Kalends field |
| --- | --- |
| `Timestamp` | `createdAt` + `updatedAt` (ISO; PRESERVED — fresh timestamps would flood the Updates queue for 7 days) |
| `Email Address` | `submittedBy` (lowercased) · `submitterName` via roster lookup, else Title-Cased local part |
| `Territory` | `territory` (via the territory map below) |
| `Submission Type` | `type` (map: "Full Monthly Update" → `monthly_update`; any other value **blocks** the run until mapped) |
| `Reporting Month` | `reportingMonth` "YYYY-MM" (accepts "December 2025", "2025-12", "12/2025"; anything else blocks) |
| six question columns + additional context | `formData.{hrResponseDelays, sopUpdates, protectedLeave, exitInterview, supportNeeded, recurringQuestions, additionalContext}` (1:1 with the live form — the Kalends form was built verbatim from this legacy form, so **question parity is exact**; the importer still verifies all six headers are present) |

## Record shape (fixed by the shipped import guards)

Every record: ONE Admin-SDK `create` (never set-then-update — a second write
would diff-fire notification mails mid-ingestion), with
`imported: true` (boolean — the guards use `=== true`), `urgent: false`,
`notes: []`, no `aiSummary`/`flags`. The shipped guards then make ingestion
silent: no create email, no AI run, excluded from fresh/overdue queue
placement; genuine later activity behaves normally.

## Monthly receipts (claims)

The importer does **NOT** write `monthlyClaims`. After `--apply`, run
`scripts/reconcile-monthly-claims.mjs` (dry-run → `--apply`) — it backfills
one receipt per imported monthly and **blocks on duplicates**, which is the
desired behavior: a legacy month filed twice is a human decision, not an
auto-pick. The importer's dry run pre-reports every duplicate
(territory, month) so Will resolves them BEFORE apply (options per duplicate:
keep earliest as the monthly and re-type the extra as `mid_month`, or skip
the extra; the script supports per-row `skip`/`retype` directives in a
sidecar decisions file).

## Missing AI summaries

Imported records intentionally have none. `aiUnavailable()` excludes
imported docs, so nothing nags; the drawer shows the full answers. Historical
heatmap/flag analytics will show no flags for imported months — accepted for
v1. OPTIONAL later (Will's call, has API cost): a one-off Admin-SDK backfill
that runs the same structured-output call over imported docs; it must write
summary+flags in ONE update and must NOT set `urgent` true (an urgent email
about a months-old record would be noise) — if wanted, that variant needs its
own review.

## Status of imported records (DECISION NEEDED — Will)

Proposal: `resolved` for every reporting month BEFORE the cutover month;
`pending` only for records in the current (cutover) cycle, which then appear
in the Legacy-pending triage surface (D2) rather than the live queue. The
legacy Sheet has no review-state column, so anything finer needs a manual
marker list from Will.

## Territory map (DECISION NEEDED — Will approves the mapping doc)

Legacy territory names have drifted from `TERRITORIES`. The importer blocks
on any name not in its `TERRITORY_MAP`. Known cases to rule on:
- Exact matches → import as-is.
- Renamed/re-spelled → map old → current name.
- **Retired territories (e.g. Venetzy Martinez)** → records import under the
  historical name but are invisible to HR scoping (no reviewer lists them)
  — only admin/exec see them. Alternative: map to a successor territory.
  Will decides per name.

## Rollout gate (BLOCKER — sequencing)

The legacy `DashboardPage` has **no imported exemptions**: users still on the
old dashboard would see the entire historical pending backlog. Import may run
only AFTER `dashboardRework` is default-on (R8, between cycles) — or the
exemptions get ported to DashboardPage first.

## Blockers summary (what Will must provide/decide)

1. The real responses-Sheet CSV export (headers verified against `COLUMNS`).
2. Approved territory map incl. retired-territory policy.
3. Status policy sign-off (resolved-before-cutover / pending-current).
4. Duplicate-month decisions (from the dry-run report).
5. Rollout gate: rework default-on first, or DashboardPage exemptions.
6. A quiet window: import `--apply` → reconcile dry-run → reconcile
   `--apply` → reconcile dry-run (clean) — then the question-by-question
   parity spot-check on a handful of imported records vs the Sheet.

## Repeatability

The importer is idempotent via deterministic doc IDs:
`legacy_<sha1(email|territory|reportingMonth|timestamp)>` — re-running
`--apply` skips rows whose doc already exists (`create()` failure on an
existing ID is reported as `already imported`, never overwritten). A partial
run can therefore be resumed safely.

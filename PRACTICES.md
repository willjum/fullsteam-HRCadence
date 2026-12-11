# How We Build — Full Steam Internal Platforms

Current engineering practices for the HrCadence agent. These are the standards every Full Steam internal system is held to today. Written in present tense on purpose: this is how things are done, full stop.

## The mission right now

HR still runs their monthly territory reporting on a legacy Google Forms + Apps Script tool. HrCadence is the replacement and it is feature-complete — the remaining job is **migration**: make HrCadence so obviously better and so frictionless that the old tool can be retired. Every piece of work should be weighed against that goal. Parity gaps, sign-in friction, or a broken first impression cost adoption; polish, speed, and trust win it. Do not break the HR team's monthly rhythm mid-cycle — time disruptive changes between reporting periods.

### Migration playbook

1. **Import history first.** Before asking anyone to switch, bring the legacy tool's past submissions into HrCadence (the Apps Script tool's responses live in a Google Sheet — export, map to the submission schema, import server-side with original dates and territories preserved, clearly stamped as imported). Day one must feel like a continuation, not a restart: a reviewer opens HrCadence and their territory's history is already there.
2. **Verify parity against the old form.** Walk the legacy form question by question and confirm every field has a home in HrCadence. Any question the old tool asks that HrCadence doesn't is a blocker — fix it via form config before cutover, not after.
3. **Pilot with one or two territories** for a cycle while the rest stay on the old tool. Their feedback drives the fixes; their advocacy drives everyone else's adoption.
4. **Cut over between reporting periods**, never mid-month. On cutover: the old form stops accepting responses and its landing page points to HrCadence, so there is exactly one place to submit. A monthly reminder from HrCadence replaces whatever the old pipeline sent.
5. **Keep the old tool readable, not writable,** for one or two cycles as a safety net — then retire it fully. Two living systems of record is the failure mode; the overlap exists only to prove nothing was lost.
6. **Success is measured simply:** all 12 territories submitting a full cycle in HrCadence, zero submissions arriving through the old form, and HR reviewing from the heatmap instead of the spreadsheet.

## Security model (non-negotiable)

- **Deny-by-default Firestore rules.** Every collection starts closed; reads and writes are opened narrowly per role. Rules are the enforcement layer — the UI only hides things.
- **Server-side identity checks.** Privileged callables and triggers verify the caller's token: `email_verified` plus the company domain allowlist. Client-supplied identity is never trusted.
- **Privileged writes live in Cloud Functions only.** Fields that carry authority — AI verdicts, approvals, status produced by the system — are rejected by rules when a client write carries them. Only the Admin SDK writes them.
- **Visibility is enforced in the data layer.** Scoped queries (own / assigned territories / admin) are issued by the client and provably match what rules allow — list queries outside a user's scope are rejected outright, not filtered after the fact.
- **Secrets live in GCP Secret Manager.** API keys never reach the browser; third-party APIs are called only through server proxies.
- **Emails link, they never act.** No bearer-token links that perform an action when clicked. Anything with authority happens signed-in, in the app.
- **Authority-bearing actions use exact email allowlists**, not just roles, and the server enforces the same list the UI shows.

## Notifications & data integrity

- Notification recipients are derived **server-side from the document** (requester, submitter, assigned reviewers) — never from client-supplied lists.
- Email sending is **diff-driven and one-write-one-email**: a function compares before/after of a single document and derives exactly one notice per write, so double-sends can't happen and bugs reproduce from two JSON blobs.
- Timelines and notes are **append-only and attributed** — every status change and note carries who and when, and history can't be rewritten.
- People's **preferred names** are respected everywhere a name renders.
- Test traffic never reaches real recipients: a test item's email goes to the tester or to nobody.

## Automation

- **Idempotent by construction**: deterministic document IDs, atomic `create()` (never query-then-write), and effects recorded the instant they occur so a retry can't double-apply.
- **Date keys are Pacific-local**, never UTC — an evening re-run must land on the same business day.
- **Fail loud**: every scheduled job emails the operator on failure with the exact error and a fallback instruction. Silence is a bug.
- One-shot triggers get a **self-healing sweep**: a scheduled pass that catches anything the trigger missed, so a transient failure never leaves a permanent gap.
- Third-party spend (AI calls, Google APIs) is **proxied, metered with daily per-person and company caps, and cached** where results are reusable.

## Product conventions

- **Config-driven features.** A new submission type, form, or report is a config object, not a rebuild.
- **Feature flags with a super-admin preview.** Anything user-visible ships behind a flag, with a preview mode that lets us QA every role's experience before anyone else sees it.
- **Every role gets smoke-tested with a real test account** before a change is called done — including the least-privileged role. Parallel role experiences (separate navs, redirects, landing pages) must each be wired explicitly whenever "everyone sees this" is the intent.
- Optimistic UI must **await the write promise** before telling the user something succeeded — a rejected or deduped write must not look like success.

## Verification protocol (definition of done)

1. Transpile-check every edited file (esbuild) — syntax only, never sufficient alone.
2. `tsc --noEmit` passes — this is the real gate and also runs in the hosting predeploy.
3. State the exact deploy target: `hosting`, `functions`, `firestore:rules`, or a combination. Half-deploys ship half-features.
4. Any change touching Cloud Functions, security rules, or auth gets a **fresh-context code review** before deploy.
5. UI changes get a browser check in the running app, not a passing build alone.
6. **Will deploys manually.** Prepare the change, state the command, and stop.

## Working agreements

- The repo's CLAUDE.md is the dated engineering log: every change, its deploy target, and any sharp edge discovered goes in it, same day. New gotchas get their own entry so the lesson outlives the fix.
- Never commit: service-account keys, `.env*`, data exports, or anything containing employee information.
- Commits are small and descriptive; Will reviews and pushes.
- When in doubt about scope, data visibility, or anything touching employee information — stop and ask Will rather than guessing.

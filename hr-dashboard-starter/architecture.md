# Architecture & Reuse Guide — HR Dashboard

This describes the patterns to carry over from the Purchasing Dashboard and how to
extend them. The goal: the agent building this should recognize it as "the same shape
as Purchasing, with a manager-tree instead of teams, and submissions instead of
purchase requests."

## Design foundation (in `design/`)

- **`themes.ts`** — the entire theme token system, copied verbatim. Four themes
  (`dark`, `light`, `dark-hc`, `light-warm`) as one big `ThemeTokens` record. ~340
  tokens covering every surface (sidebar, header, stat cards, tables, drawer,
  timeline, etc.). Reuse as-is; rename brand tokens if desired. This IS the look.
- **`ThemeContext.tsx`** — the provider + `useTheme()` hook + `data-theme` attribute
  on `<html>` + per-mode preference (`darkPref`/`lightPref`) + `setFamily()`. Drop in
  unchanged. Wrap the app in `<ThemeProvider>`; read `const { theme } = useTheme()`
  and style with inline `style={{ color: theme.headerTitle }}` etc.
- **`index.css`** — global styles that MUST come along: the `color-scheme` rules
  keyed to `data-theme` (fixes the invisible-`<select>` Windows bug), keyframes, and
  the mention-token styles. Import it once at app entry.

Styling convention: **Tailwind for layout** (`flex`, `gap`, `rounded-xl`, `px-4`),
**inline theme tokens for color** (`style={{ background: theme.panelBg }}`). Don't
hardcode hex in components — always go through a token so all 4 themes work.

## Component patterns to replicate (build fresh, same shape)

The Purchasing components are purchasing-flavored, so rebuild rather than copy — but
keep these shapes, they're proven:

- **Layout shell**: sidebar (role-aware nav) + header (search, notifications, user
  menu) + routed outlet. Sidebar hides admin-only nav for lower roles.
- **List + drawer**: a sortable/filterable table of submissions with status filter
  pills, and a right-side **detail drawer** that opens on row click showing details +
  a **timeline** (attributed notes/events) + a note composer. Reuse the "reset all
  per-item state on `[item.id]`" rule (gotcha #3).
- **Submission form**: a multi-step modal driven by a **form config** (see below).
- **Dashboard**: stat cards (clickable → filtered list) + a work queue (what needs HR
  attention) + a simple analytics panel. Cards navigate via `?status=` URL params.
- **Status badge**: one component mapping a `Status` union → color/label. Enumerate
  every status in ONE union and thread it everywhere (badge, filter pills + counts,
  timeline event config, analytics buckets). Missing one renders blank.

## Adding a new submission type (the scalability mechanism)

Model each kind of submission as a **type** with its own **form config**. This is the
single most important pattern to preserve — it's what makes "add time-off later" a
config change, not a rebuild.

1. **Type registry**: a `TYPES` list (`territory_recap`, later `time_off`,
   `onboarding`), each with an id, label, icon, and a **form config**.
2. **Form config** = an array of steps, each with fields:
   ```ts
   type FormField = {
     id: string; label: string;
     type: "text"|"textarea"|"number"|"date"|"select"|"radio"|"file"|"links"|"itemrows";
     required?: boolean; options?: string[]; min?: number; hint?: string;
     showIf?: { field: string; value?: string|string[]; notValue?: string|string[] };
   };
   ```
   Conditional fields via `showIf` (only rendered AND only validated when visible).
   Field values land in `submission.formData[fieldId]`. The renderer switches on
   `field.type`; adding a field type = one case in the renderer.
3. **Render**: one `<FieldInput field value onChange>` that switches on `field.type`.
   The detail drawer renders `formData` generically (label/value), with type-specific
   grouping where helpful (Purchasing groups travel details into sections).
4. **Title/summary**: a `deriveTitle(submission)` per type (e.g. Monthly Update →
   `"June 2026 — {territory}"`).

The **Monthly Territory Update** first type is fully specified (exact fields, territory
list, and the answer→flag mapping) in **`MONTHLY_UPDATE_FORM.md`** — it's a ready form
config taken verbatim from the current Google Form, restyled as the in-app "+ New
Update" modal. Build from that, not from a guess.

## Territory-scoped visibility (the backbone — build first)

Visibility is by **assigned territories**, not a manager tree (that's how the existing
app works). Each reviewer's `users` doc has `territories: string[]`; `admin` sees all.

```ts
// users have { email, role: "admin"|"hr"|"submitter", territories: string[] }
function visibleSubmissions(all: Submission[], me: User): Submission[] {
  if (me.role === "admin") return all;                       // admin → everything
  if (me.role === "submitter") return all.filter(s => s.submittedBy === me.email); // own only
  const scope = new Set(me.territories);
  return all.filter(s => scope.has(s.territory));             // hr → assigned territories only
}
```

- `submission.territory` is the scoping key — denormalize it on every submission.
- Small org: load all + filter client-side (Purchasing does this). For sensitive HR
  data, prefer enforcing territory scope server-side (rules that read the caller's
  assigned territories, or a Cloud Function read API).
- The **Users tab** manages `role` + `territories` per user (click role to change,
  assign/remove territories) — same shape as Purchasing's Teams/roles admin.

## AI summary (per submission)

Each submission shows an LLM-generated summary. Implement as a Cloud Function that, on
Firestore `onCreate` (or on demand), sends the submission content to an LLM and writes
`aiSummary` back onto the doc. Keep the prompt factual ("summarize this HR territory
update; surface flagged concerns, staffing requests, and required follow-ups"). Store
the result — don't regenerate on every load. If flags are AI-derived rather than
manager-entered, extract them in the same call (structured output) and write `flags`.

## Issue flags → Territory Issue Heatmap

Flags per submission (`hrResponseDelays`, `sopUpdatesNeeded`, `protectedLeave`,
`exitInterview`, `supportNeeded`, `recurringQuestions`) roll up in Analytics into a
territory × flag matrix colored by count, with a total column highlighting the worst
territories; `urgent` submissions feed the Urgent counter. Build it off the same live
`submissions` data the feed uses (Purchasing's Analytics reads live requests — do the
same, no separate aggregation store at this scale).

## Not-yet-submitted + monthly reminders (recurring submissions)

For a given `reportingMonth`, "not yet submitted" = territories/managers with no
submission that month. Show the list in Analytics (the existing app names them inline)
and drive a scheduled Cloud Function that emails a reminder to whoever hasn't submitted
for the current period. Reuse Purchasing's Nodemailer setup. Core value-add, not optional.

## What to build first (dependency order)
1. Scaffold Vite + React + Firebase; drop in `design/` theme foundation; TS gate.
2. `users` model + `role` + `territories[]`; the `visibleSubmissions` territory scoping + Users tab.
3. Layout shell (sidebar/header) role-aware.
4. Submissions feed + detail drawer + attributed timeline + status/follow-up actions.
5. The type/form-config engine + the Monthly Territory Update form (+ Mid-month type).
6. AI-summary Cloud Function on submission create.
7. Analytics: submission trends, KPI cards, Not-Yet-Submitted list, Territory Issue Heatmap.
8. Monthly reminder function (off Not-Yet-Submitted).

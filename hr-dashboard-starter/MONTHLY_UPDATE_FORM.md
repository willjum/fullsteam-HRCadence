# Monthly Territory Update — exact form (replaces the Google Form)

Source of truth: the current "Monthly HR Territory Update" Google Form. In the new app
this becomes the **in-app "+ New Update"** flow (a multi-step modal like Purchasing's
New Request). Submitters open it from the dashboard — no more Google Form.

The manager answers six HR-topic questions (all free text). Each maps 1:1 to a **flag**
in the Territory Issue Heatmap. Flags are **AI-derived**: the AI-summary function reads
each answer and raises the flag only when the answer describes a real issue (not
"N/A"/"none"/blank). So the six textareas ARE the flag inputs — no checkboxes.

## Territory list (the dropdown AND the scoping dimension — keep in one constant)
```ts
export const TERRITORIES = [
  "Amanda Calvert", "Areli Guerrero", "Adrianna Zepeda", "Daisy Pena",
  "Gloria Arce", "Juan Brand", "Maria Apolonio", "Maria Zarco",
  "Mayra Aguilar", "Nicole Olmos", "Gloristela Morales-Juarez", "Sasha Daing",
];
```
(Same names appear as reviewers' assigned territories in the Users tab — this list is
the source of truth for both the form dropdown and territory scoping.)

## Form config (drop into the type/form-config engine)
```ts
const MONTHLY_UPDATE = {
  id: "monthly_update",
  label: "Full Monthly Update",           // "Submission Type" — more types later (e.g. Mid-month)
  cta: "New Update",                       // the sidebar/header button label for this app
  steps: [
    {
      title: "Basics",
      fields: [
        // Email is taken from the signed-in user — no field needed (was Q1 on the form).
        { id: "territory",      label: "Territory",        type: "select", required: true, options: TERRITORIES },
        { id: "submissionType", label: "Submission Type",  type: "select", required: true, options: ["Full Monthly Update"] },
        { id: "reportingMonth", label: "Reporting Month",  type: "select", required: true, options: /* Jan..Dec 2026, default current */ [] },
      ],
    },
    {
      title: "Operations & Communication",
      fields: [
        { id: "hrResponseDelays", label: "Did you or your team experience delayed HR response times this month? If yes, note the item(s) — incident reports, reasonable accommodations, FMLA, consolidated spreadsheets — and explain.", type: "textarea", required: true },
        { id: "sopUpdates",       label: "Are there any SOPs that require clarification, updates, or additional training?", type: "textarea", required: true },
      ],
    },
    {
      title: "Employee Events & HR Topics",
      fields: [
        { id: "protectedLeave", label: "List the name(s) of internal staff on protected leave for whom you're requesting an HR update.", type: "textarea", required: true },
        { id: "exitInterview",  label: "Summarize any exit interview feedback relevant to HR.", type: "textarea", required: true },
      ],
    },
    {
      title: "HR Support & Feedback",
      fields: [
        { id: "supportNeeded",      label: "What support, guidance, or follow-up is needed from HR?", type: "textarea", required: true },
        { id: "recurringQuestions", label: "Are there questions that keep coming up from Operations, or processes that seem unclear?", type: "textarea", required: true },
      ],
    },
    {
      title: "Anything else",
      fields: [
        { id: "additionalContext", label: "Any additional context or information HR should be aware of related to this month's update.", type: "textarea", required: false },
      ],
    },
  ],
};
```

## Flag mapping (answer → heatmap flag)
The AI-summary function sets each flag from the matching answer:
| formData field       | Heatmap flag        |
|----------------------|---------------------|
| `hrResponseDelays`   | HR Response Delays  |
| `sopUpdates`         | SOP Updates Needed  |
| `protectedLeave`     | Protected Leave     |
| `exitInterview`      | Exit Interview      |
| `supportNeeded`      | Support Needed      |
| `recurringQuestions` | Recurring Questions |

Rule: raise a flag when the answer indicates a genuine issue/request; treat
"N/A"/"none"/"no"/blank as no flag. `urgent` = any flag the AI judges time-sensitive
(the current app shows an Urgent counter). The AI call should return both `aiSummary`
and the structured `flags` in one pass (structured output).

## Notes for the build
- Since all six topics are required, managers will type "N/A" when nothing to report —
  so the flag logic MUST be content-aware (that's why it's AI-derived, not "field
  filled?"). Don't flag on presence; flag on meaning.
- `reportingMonth` should default to the current month and enforce one update per
  (territory, month) — this powers the Not-Yet-Submitted list and reminders.
- Keep answers in `submission.formData` keyed by the ids above (mirrors Purchasing).

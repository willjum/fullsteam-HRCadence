import type { SubmissionTypeConfig, FormStep } from "../types/formConfig";
import { QUESTIONS } from "../lib/constants";

// The six HR-topic questions + additional context, as form steps.
// `required` differs between the two types — Monthly requires all six
// (managers type "N/A" when nothing to report; flags are AI-derived by
// MEANING, not presence), Mid-month makes everything optional.
function questionSteps(required: boolean): FormStep[] {
  const q = Object.fromEntries(QUESTIONS.map((x) => [x.id, x.full]));
  return [
    {
      title: "Operations & Communication",
      fields: [
        { id: "hrResponseDelays", label: q.hrResponseDelays, type: "textarea", required },
        { id: "sopUpdates", label: q.sopUpdates, type: "textarea", required },
      ],
    },
    {
      title: "Employee Events & HR Topics",
      fields: [
        { id: "protectedLeave", label: q.protectedLeave, type: "textarea", required },
        { id: "exitInterview", label: q.exitInterview, type: "textarea", required },
      ],
    },
    {
      title: "HR Support & Feedback",
      fields: [
        { id: "supportNeeded", label: q.supportNeeded, type: "textarea", required },
        { id: "recurringQuestions", label: q.recurringQuestions, type: "textarea", required },
      ],
    },
    {
      title: "Anything else",
      fields: [
        { id: "additionalContext", label: q.additionalContext, type: "textarea", required: false },
      ],
    },
  ];
}

export const TYPES: SubmissionTypeConfig[] = [
  {
    id: "monthly_update",
    label: "Full Monthly Update",
    description:
      "The full monthly report on your territory — all six topics (enter “N/A” where there's nothing to report).",
    onePerMonth: true,
    steps: questionSteps(true),
  },
  {
    id: "mid_month",
    label: "Mid-Month Update",
    description:
      "A lighter check-in between monthly updates — answer only what's relevant.",
    onePerMonth: false,
    steps: questionSteps(false),
  },
  {
    id: "urgent_flag",
    label: "Urgent Flag",
    description:
      "Something HR needs to know right now — don't wait for the monthly cycle.",
    onePerMonth: false,
    steps: [
      {
        title: "What's urgent?",
        fields: [
          {
            id: "urgentIssue",
            label: "What's urgent? Describe the situation and what you need from HR.",
            type: "textarea",
            required: true,
          },
          {
            id: "urgentWho",
            label: "Who's involved? (names/roles — optional)",
            type: "textarea",
            required: false,
          },
        ],
      },
    ],
  },
];

export function getType(id: string): SubmissionTypeConfig {
  return TYPES.find((t) => t.id === id) ?? TYPES[0];
}

/** Reporting-month options: every month of the current PACIFIC year, value
 *  "YYYY-MM". Machine-local year made the select look blank for non-Pacific
 *  users for a few hours around New Year (P1 audit item #12). */
export function reportingMonthOptions(): { value: string; label: string }[] {
  const year = Number(currentReportingMonth().slice(0, 4));
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(year, i, 1);
    return {
      value: `${year}-${String(i + 1).padStart(2, "0")}`,
      label: d.toLocaleString("en-US", { month: "long", year: "numeric" }),
    };
  });
}

/** Pacific-local "YYYY-MM" — per PRACTICES: date keys are never UTC (a
 *  month-boundary evening in CA must not land on the next month). */
export function currentReportingMonth(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
  }).format(new Date()); // en-CA formats as "2026-12"
}

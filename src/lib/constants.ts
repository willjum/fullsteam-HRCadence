// ─── Single source of truth for territories, roles, statuses, domains ────────

/** The territory list — form dropdown AND the scoping dimension. */
export const TERRITORIES = [
  "Amanda Calvert",
  "Areli Guerrero",
  "Adrianna Zepeda",
  "Daisy Pena",
  "Gloria Arce",
  "Juan Brand",
  "Maria Apolonio",
  "Maria Zarco",
  "Mayra Aguilar",
  "Nicole Olmos",
  "Gloristela Morales-Juarez",
  "Sasha Daing",
] as const;

export type Territory = (typeof TERRITORIES)[number];

/**
 * Roles:
 *  admin      — everything, incl. Users tab
 *  executive  — sees all territories, can note + change status; NO user management
 *  hr         — assigned territories (+ own submissions); note + status
 *  submitter  — submits and sees own submissions only
 */
export type Role = "admin" | "executive" | "hr" | "submitter";

/** One Status union — thread it through badge, filters, analytics, timeline. */
export type Status = "pending" | "in_review" | "follow_up" | "resolved";

export const STATUSES: Status[] = ["pending", "in_review", "follow_up", "resolved"];

export const STATUS_LABELS: Record<Status, string> = {
  pending: "Pending",
  in_review: "In Review",
  follow_up: "Follow-Up",
  resolved: "Resolved",
};

/** The six HR-topic questions — formData key → short label + full question.
 *  Keys map 1:1 to the heatmap flags (see MONTHLY_UPDATE_FORM.md). */
export const QUESTIONS: { id: string; short: string; full: string }[] = [
  {
    id: "hrResponseDelays",
    short: "HR Response Delays",
    full: "Did you or your team experience delayed HR response times this month? If yes, note the item(s) — incident reports, reasonable accommodations, FMLA, consolidated spreadsheets — and explain.",
  },
  {
    id: "sopUpdates",
    short: "SOP Updates",
    full: "Are there any SOPs that require clarification, updates, or additional training?",
  },
  {
    id: "protectedLeave",
    short: "Protected Leave",
    full: "List the name(s) of internal staff on protected leave for whom you're requesting an HR update.",
  },
  {
    id: "exitInterview",
    short: "Exit Interviews",
    full: "Summarize any exit interview feedback relevant to HR.",
  },
  {
    id: "supportNeeded",
    short: "Support Needed",
    full: "What support, guidance, or follow-up is needed from HR?",
  },
  {
    id: "recurringQuestions",
    short: "Recurring Questions",
    full: "Are there questions that keep coming up from Operations, or processes that seem unclear?",
  },
  {
    id: "additionalContext",
    short: "Additional Context",
    full: "Any additional context or information HR should be aware of related to this month's update.",
  },
  // urgent_flag type (TAB1) — manager-declared, any time
  {
    id: "urgentIssue",
    short: "What's Urgent",
    full: "What's urgent? Describe the situation and what you need from HR.",
  },
  {
    id: "urgentWho",
    short: "Who's Involved",
    full: "Who's involved? (names/roles — optional)",
  },
];

/** Flag keys (on submission.flags) → heatmap/chip labels. */
export const FLAG_LABELS: Record<string, string> = {
  hrResponseDelays: "HR Response Delays",
  sopUpdatesNeeded: "SOP Updates Needed",
  protectedLeave: "Protected Leave",
  exitInterview: "Exit Interview",
  supportNeeded: "Support Needed",
  recurringQuestions: "Recurring Questions",
};

/**
 * Full Steam's entity domains — all secondary domains under the one
 * fullsteamstaffing.com Workspace. NOTE the .biz TLDs (Amanda, Juan).
 * Keep in sync with the domain regex in firestore.rules.
 */
export const ALLOWED_DOMAINS = [
  "fullsteamstaffing.com",
  "atrainstaffing.com",
  "fssstaffing.com",
  "fsstaffing.com",
  "jolietstaffing.biz",
  "laceytrainstaffing.com",
  "lonestarstaffing.biz",
];

export function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const domain = email.split("@")[1]?.toLowerCase();
  return ALLOWED_DOMAINS.includes(domain);
}

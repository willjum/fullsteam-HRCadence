import type { SubmissionFlags } from "../types/models";

// Shared by Overview and Submissions. Keep free text, per-person event types
// and unknown keys out of list previews and filter choices.
const topics: Record<keyof SubmissionFlags, string> = {
  hrResponseDelays: "HR response", sopUpdatesNeeded: "SOP updates",
  supportNeeded: "HR support", recurringQuestions: "Recurring questions",
  protectedLeave: "Employee events", exitInterview: "Employee events",
};
const keys = Object.keys(topics) as (keyof SubmissionFlags)[];
export const TOPICS = [...new Set(Object.values(topics))];

export function reviewTopics(flags?: SubmissionFlags) {
  return [...new Set(keys.filter(key => flags?.[key] === true).map(key => topics[key]))];
}

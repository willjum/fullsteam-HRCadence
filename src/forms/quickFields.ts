import type { Submission } from "../types/models";
import { getType } from "./registry";
import type { TopicId } from "./monthly";

export type QuickType = "mid_month" | "urgent_flag";
export const isQuickType = (type?: Submission["type"]): type is QuickType =>
  type === "mid_month" || type === "urgent_flag";

type FieldId = TopicId | "additionalContext" | "urgentIssue" | "urgentWho";
type Prompt = { title: string; question: string };

// Presentation stays separate from the registry's stored keys. Optional
// Mid-Month topics can describe a new issue, a change, or a resolution.
const prompts: Record<FieldId, Prompt> = {
  hrResponseDelays: { title: "HR response", question: "Which request was delayed, and are you still waiting?" },
  sopUpdates: { title: "SOPs & training", question: "Which procedure needs clarification, an update or training?" },
  protectedLeave: { title: "Protected leave", question: "Who needs a leave update, and what do you need to know? Leave out medical details." },
  exitInterview: { title: "Exit interviews", question: "What feedback should HR know about?" },
  supportNeeded: { title: "HR support", question: "What help do you need from HR, and by when?" },
  recurringQuestions: { title: "Recurring questions", question: "What keeps coming up in Operations, or which step is unclear?" },
  additionalContext: { title: "Something else", question: "What else should HR know?" },
  urgentIssue: { title: "What’s urgent, and how can HR help?", question: "Describe what happened and what you need." },
  urgentWho: { title: "Who’s involved?", question: "Names or roles" },
};

export const quickLimit = 5000;
export function quickFields(type: QuickType) {
  return getType(type).steps.flatMap(step => step.fields).map(field => ({
    id: field.id, required: !!field.required, ...prompts[field.id as FieldId],
  }));
}

export function quickPayload(type: QuickType, values: Record<string, string>) {
  const formData: Record<string, string> = {};
  for (const field of quickFields(type)) {
    const raw = values[field.id] ?? "";
    const text = raw.trim();
    if (raw.length > quickLimit || (field.required && !text)) return null;
    if (text) formData[field.id] = text;
  }
  return Object.keys(formData).length ? formData : null;
}

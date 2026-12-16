/** Full monthly update, version 1. The same definitions drive questions,
 * progress, draft recovery and the final answers HR reads. */
export type MonthlySlot = { territory: string; reportingMonth: string };
export type Answers = Record<string, string>;
export type TopicId = "hrResponseDelays" | "sopUpdates" | "protectedLeave" |
  "exitInterview" | "supportNeeded" | "recurringQuestions";

export const sopOptions = [
  ["clarification", "Clarification"], ["update", "Update"], ["training", "Training"],
] as const;
export type FollowUp = {
  id: string;
  label: string;
  kind: "text" | "note" | "binary" | "date" | "multi";
  hint?: string;
};
export interface Topic {
  id: TopicId;
  short: string;
  ask: string;
  fields: FollowUp[];
}

export const sections: { title: string; topics: Topic[] }[] = [
  { title: "HR response & procedures", topics: [
    { id: "hrResponseDelays", short: "Delayed HR reply", ask: "Did you or your team wait longer than expected for an HR reply this month?",
      fields: [
        { id: "delayedRequest", label: "What was delayed?", kind: "note", hint: "For example, an incident report, accommodation request, FMLA question or spreadsheet." },
        { id: "waiting", label: "Are you still waiting for a reply?", kind: "binary" },
      ] },
    { id: "sopUpdates", short: "Help with an SOP", ask: "Is there an SOP to clarify, update or cover in training?",
      fields: [
        { id: "sopName", label: "Which SOP?", kind: "note", hint: "Name the procedure and describe what would help." },
        { id: "sopNeeds", label: "What does your team need?", kind: "multi", hint: "Choose all that apply." },
      ] },
  ] },
  { title: "Leave & exit interviews", topics: [
    { id: "protectedLeave", short: "Protected leave update", ask: "Do you need an update on an internal employee’s protected leave?",
      fields: [
        { id: "leaveNames", label: "Employee name(s)", kind: "text" },
        { id: "leaveUpdate", label: "What update do you need?", kind: "note", hint: "Leave out medical details." },
      ] },
    { id: "exitInterview", short: "Exit interview feedback", ask: "Is there exit interview feedback HR should hear?",
      fields: [
        { id: "exitSummary", label: "Summarize the feedback.", kind: "note" },
        { id: "exitFollowUp", label: "Would you like HR to follow up?", kind: "binary" },
      ] },
  ] },
  { title: "Support & questions", topics: [
    { id: "supportNeeded", short: "Other HR support", ask: "Do you need other HR support?",
      fields: [
        { id: "supportRequest", label: "What would help?", kind: "note" },
        { id: "supportBy", label: "Deadline", kind: "date" },
      ] },
    { id: "recurringQuestions", short: "Recurring questions or unclear steps", ask: "Does a question keep coming up in Operations, or is a step unclear?",
      fields: [{ id: "recurringDetail", label: "What’s the question or step?", kind: "note" }] },
  ] },
];

export const topics = sections.flatMap(section => section.topics);
export const steps = [...sections.map(s => s.title), "Review your update"];
export const other: FollowUp = { id: "additionalContext", kind: "note", label: "Anything else HR should know?" };
export const isChoice = (value: string) => value === "Yes" || value === "No";
export const selectedNeeds = (a: Answers) => sopOptions.filter(([key]) => a[key] === "Yes");
const dateValid = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date)
  && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;

export function fieldError(field: FollowUp, a: Answers) {
  const value = a[field.id] ?? "";
  if (field.kind === "binary") return isChoice(value) ? "" : "Choose Yes or No.";
  if (field.kind === "multi") return selectedNeeds(a).length ? "" : "Choose at least one option.";
  if (field.kind === "date") return !value || dateValid(value) ? "" : "Enter a valid date.";
  if (value.length > 5000) return "Use 5,000 characters or fewer.";
  if (field.id === other.id) return "";
  return value.trim() ? "" : "Add a response to continue.";
}
export function complete(topic: Topic, a: Answers) {
  return a[topic.id] === "No" || (a[topic.id] === "Yes" && topic.fields.every(f => !fieldError(f, a)));
}
export function progress(a: Answers) {
  return topics.filter(t => complete(t, a)).length;
}

// A changed No must never carry abandoned follow-up text into a save or a submission.
export function visibleAnswers(raw: Answers): Answers {
  const a: Answers = {};
  function take(id: string) {
    if (typeof raw[id] === "string" && raw[id]) a[id] = raw[id];
  }
  for (const topic of topics) {
    take(topic.id);
    if (raw[topic.id] !== "Yes") continue;
    for (const field of topic.fields) {
      if (field.kind === "multi") selectedNeeds(raw).forEach(([key]) => take(key));
      else take(field.id);
    }
  }
  take(other.id);
  return a;
}

export function answerDetails(topic: Topic, a: Answers) {
  if (a[topic.id] !== "Yes") return "";
  const lines = topic.fields.map(field => {
    if (field.kind === "multi") {
      const needs = selectedNeeds(a).map(([, label]) => label);
      return needs.length ? "Help requested: " + needs.join(", ") : "";
    }
    const value = a[field.id]?.trim();
    if (!value) return "";
    switch (field.id) {
      case "waiting": return "Still waiting for HR: " + value;
      case "leaveNames": return "Employee(s): " + value;
      case "exitFollowUp": return "Follow-up requested: " + value;
      case "supportBy": return "Deadline: " + value;
      default: return value;
    }
  });
  return lines.filter(Boolean).join("\n");
}

export interface MonthlyResponses {
  version: 1;
  choices: Record<TopicId, "Yes" | "No"> & Partial<Record<"waiting" | "exitFollowUp" | "clarification" | "update" | "training" | "supportBy", string>>;
}

// Keep the original text keys for older readers and the summary function.
// Analytics gets the manager's selections separately from AI-generated flags.
export function monthlyPayload(raw: Answers): { formData: Answers; monthlyResponses: MonthlyResponses } {
  const a = visibleAnswers(raw);
  if (progress(a) !== topics.length || fieldError(other, a)) throw new Error("Incomplete monthly update");
  const formData: Answers = {};
  const choices: Answers = {};
  for (const topic of topics) {
    formData[topic.id] = [a[topic.id], answerDetails(topic, a)].filter(Boolean).join("\n");
    choices[topic.id] = a[topic.id];
  }
  for (const key of ["waiting", "exitFollowUp", "supportBy", ...sopOptions.map(([id]) => id)]) {
    if (a[key]) choices[key] = a[key];
  }
  if (a.additionalContext?.trim()) formData.additionalContext = a.additionalContext.trim();
  return { formData, monthlyResponses: { version: 1, choices: choices as MonthlyResponses["choices"] } };
}

import { answerDetails, fieldError, selectedNeeds, topics, type Answers, type TopicId } from "../forms/monthly";
import type { AppUser, Submission } from "../types/models";
import { available, monthlyFilings, monthsEnding, type TrendFilters } from "./analytics";
import { reviewable } from "./queue";
import { entriesFor, type ListEntry } from "./submissionList";

export type AnalyticsView = "trends" | "answers" | "follow" | "history";
export type Filing = { territory: string; month: string; reports: Submission[] };
export type Inspect = (filing: Filing) => void;

// Call with reviewScope().reports, never the personal + assigned query union.
export function filingGrid(reports: Submission[], territories: string[], end: string, span: number, territory: string) {
  const months = monthsEnding(end,span);
  const slots = monthlyFilings(reports, months, territory);
  const rows = territories.filter(t => !territory || territory === t).map(name => ({
    territory: name,
    cells: months.map(month => ({ territory:name, month, reports:slots.get(month)!.get(name) ?? [] })),
  }));
  return { rows, months };
}

export function comparison(reports: Submission[], territories: string[], filters: TrendFilters) {
  const {territory, end, span} = filters;
  const grid = filingGrid(reports, territories, end, territory ? span : 1, territory);
  // Keep the same territory order as History. A single territory reads newest first.
  return territory ? grid.rows.flatMap(row => row.cells).reverse() : grid.rows.map(row => row.cells[0]);
}

export const restrictedAnswer = (key: TopicId) => key === "protectedLeave" || key === "exitInterview";

export type Answer = {
  label: "Yes" | "No" | "Text only" | "Unavailable" | "Multiple reports" | "No report" | "Private";
  context?: string;
  text?: string;
};

// No AI inference or parsing a Yes/No out of prose. Only expose the chosen
// answer in the explicit reader. Employee details stay inside the report.
export function managerAnswer(filing: Filing, key: TopicId, reading: boolean): Answer {
  if (!filing.reports.length) return {label:"No report"};
  if (filing.reports.length !== 1) return {label:"Multiple reports"};
  const item = filing.reports[0];
  const sensitive = restrictedAnswer(key);
  if (sensitive && !reading) return {label:"Private"};
  const raw = item.formData?.[key];
  const prose = typeof raw === "string" ? raw.trim() : "";
  if (!available(item,"answers")) {
    return prose ? {label:"Text only", text: reading && !sensitive ? prose : undefined} : {label:"Unavailable"};
  }
  const choices = item.monthlyResponses!.choices;
  if (choices[key] === "No") return {label:"No"};
  let context = "";
  const selected: Answers = {[key]:"Yes"};
  if (key === "sopUpdates") {
    for (const [id] of selectedNeeds(choices)) selected[id] = "Yes";
    context = selectedNeeds(choices).map(([,label]) => label).join(" · ");
  }
  if (key === "hrResponseDelays") {
    if (choices.waiting === "Yes" || choices.waiting === "No") {
      selected.waiting = choices.waiting;
      context = choices.waiting === "Yes" ? "Still waiting when filed" : "Reply received";
    }
  }
  if (key === "supportNeeded" && choices.supportBy && typeof choices.supportBy === "string" &&
      !fieldError({id:"supportBy",kind:"date",label:"Deadline"}, choices)) {
    selected.supportBy = choices.supportBy;
    context = "Requested by " + choices.supportBy;
  }
  if (key === "exitInterview" && choices.exitFollowUp === "Yes") context = "Follow-up requested";
  // v1 adds a heading and a structured follow-up line to the stored text.
  // Remove only the exact generated footer already shown beside the answer.
  let text = reading && !sensitive ? prose : "";
  if (/^Yes(?:\r?\n|$)/.test(text)) {
    text = text.replace(/^Yes(?:\r?\n|$)/,"").trim();
    const footer = answerDetails(topics.find(t=>t.id===key)!,selected);
    if (footer && text.endsWith("\n"+footer)) text = text.slice(0,-footer.length).trimEnd();
  }
  return {label:"Yes", context, text:text || undefined};
}

export const followFilters = {
  all: "Open", hr: "With HR", manager: "With manager", previous: "Carryover", urgent: "Urgent",
} as const;
export type FollowFilter = keyof typeof followFilters;
export type FollowRow = ListEntry & { previous: boolean };

export function openWork(submissions: Submission[], user: AppUser, current: string, now: number, territory: string) {
  // Follow-through is the open work in Overview, across all months and
  // update types. Do not treat a form's "still waiting" as a ticket status.
  const scoped = submissions.filter(s => reviewable(user,s) && s.status !== "resolved" &&
    (!territory || s.territory === territory));
  const rows = entriesFor(scoped,user,now).filter(row => !row.historical).map(row => ({
    ...row, previous: /^(19|20)\d{2}-(0[1-9]|1[0-2])$/.test(row.item.reportingMonth) && row.item.reportingMonth < current,
  }));
  rows.sort((a,b) => (Number.isFinite(a.activityTime) ? a.activityTime : Infinity) -
    (Number.isFinite(b.activityTime) ? b.activityTime : Infinity) || a.item.id.localeCompare(b.item.id));
  return {
    all: rows,
    hr: rows.filter(r => r.state !== "waiting"),
    manager: rows.filter(r => r.state === "waiting"),
    previous: rows.filter(r => r.previous),
    urgent: rows.filter(r => r.urgent),
  };
}

export function activityAge(time: number, now: number) {
  if (!Number.isFinite(time) || time > now) return "Time unavailable";
  const minutes = Math.floor((now - time)/60000);
  if (!minutes) return "Just now";
  if (minutes < 60) return minutes + "m ago";
  if (minutes < 1440) return Math.floor(minutes/60) + "h ago";
  const days = Math.floor(minutes/1440);
  return days + (days === 1 ? " day ago" : " days ago");
}

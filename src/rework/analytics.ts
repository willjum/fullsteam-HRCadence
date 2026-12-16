import { topics, type TopicId } from "../forms/monthly";
import { TERRITORIES } from "../lib/constants";
import { canAct } from "../lib/visibility";
import type { AppUser, Submission, SubmissionFlags } from "../types/models";

export type TrendSource = "answers" | "flags";
export type TrendFilters = {
  end: string;
  span: 3 | 6 | 12;
  territory: string;
  source: TrendSource;
};

// Keep the two employee-event questions together on shared screens, as
// in Submissions. The original answers stay inside the authorized drawer.
export const trendTopics = [
  { key: "delays", label: "HR response delays", fields: ["hrResponseDelays"] },
  { key: "sop", label: "SOPs & training", fields: ["sopUpdates"] },
  { key: "support", label: "HR support", fields: ["supportNeeded"] },
  { key: "questions", label: "Recurring questions", fields: ["recurringQuestions"] },
  { key: "events", label: "Employee events", fields: ["protectedLeave", "exitInterview"] },
] as const satisfies readonly { key: string; label: string; fields: readonly TopicId[] }[];
export type TrendKey = typeof trendTopics[number]["key"];
const flagFor: Record<TopicId, keyof SubmissionFlags> = {
  hrResponseDelays: "hrResponseDelays", sopUpdates: "sopUpdatesNeeded", protectedLeave: "protectedLeave",
  exitInterview: "exitInterview", supportNeeded: "supportNeeded", recurringQuestions: "recurringQuestions",
};

// Work in reporting-month keys, anchored to the app's Pacific calendar.
// Missing months remain in the series, including over a year boundary.
export function shiftMonth(key: string, delta: number) {
  const [year, month] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + delta, 1)).toISOString().slice(0, 7);
}
export function monthsEnding(end: string, length: number) {
  return Array.from({length}, (_, i) => shiftMonth(end, i - length + 1));
}

export function reviewScope(user: AppUser, submissions: Submission[], current: string) {
  // HR's query includes personal records outside their assigned review area.
  // They stay in My updates. Count all reporters within an assigned territory.
  const roster = user.role === "hr" ? user.territories : user.role === "submitter" ? [] : TERRITORIES;
  const names = new Set<string>(roster);
  let first = shiftMonth(current, -12);
  const reports = submissions.filter(s => {
    if (!s.territory || !canAct(user, s) ||
      !/^(19|20)\d\d-(0[1-9]|1[0-2])$/.test(s.reportingMonth) || s.reportingMonth > current) return false;
    // A former territory may only have a flag or a mid-month update.
    // Keep it filterable in Follow-through without counting it as a filing.
    names.add(s.territory);
    if (s.type !== "monthly_update") return false;
    if (s.reportingMonth < first) first = s.reportingMonth;
    return true;
  });
  const ends = [current];
  while (ends[ends.length - 1] > first) ends.push(shiftMonth(ends[ends.length - 1], -1));
  return { reports, ends, territories: [...names].sort((a, b) => a.localeCompare(b)) };
}

// Validate one complete set of six answers for a common denominator.
// Never infer an answer from prose, AI, an import marker or a missing field.
export function available(report: Submission, source: TrendSource) {
  if (source === "flags") return topics.every(t => typeof report.flags?.[flagFor[t.id]] === "boolean");
  const response = report.monthlyResponses;
  return response?.version === 1 && topics.every(({ id }) => {
    const choice = response.choices?.[id];
    return choice === "Yes" || choice === "No";
  });
}

type TrendTopic = typeof trendTopics[number];
function raised(report: Submission, topic: TrendTopic, source: TrendSource) {
  return topic.fields.some(id => source === "answers"
    ? report.monthlyResponses!.choices[id] === "Yes" : report.flags![flagFor[id]]);
}

export type TopicDifference = { topic: TrendTopic; report: Submission; aiOnly: boolean };

// Only call for a unique filing in the reviewer's scope. A null result means
// we cannot compare this report. An empty array means both sources agreed.
export function reportDifferences(report: Submission): TopicDifference[] | null {
  if (report.type !== "monthly_update" || !available(report,"answers") || !available(report,"flags")) return null;
  return trendTopics.flatMap(topic => {
    const flagged = raised(report,topic,"flags");
    return flagged === raised(report,topic,"answers") ? [] : [{topic,report,aiOnly:flagged}];
  });
}

export const comparisonLabel = (aiOnly: boolean) =>
  aiOnly ? "Manager answered No · AI flagged" : "Manager answered Yes · No AI flag";

// The chart, comparison and calendar must agree on duplicate filings.
// Keep every distinct original for inspection. Repeated query results for
// the same document do not constitute multiple filings.
export function monthlyFilings(reports: Submission[], months: string[], territory = "") {
  const slots = new Map(months.map(m => [m, new Map<string, Submission[]>()]));
  for (const s of reports) {
    const month = slots.get(s.reportingMonth);
    if (!month || s.type !== "monthly_update" || (territory && territory !== s.territory)) continue;
    const filed = month.get(s.territory);
    if (!filed) month.set(s.territory,[s]);
    else if (!filed.some(previous => previous.id === s.id)) filed.push(s);
  }
  return slots;
}

export function summarizeTrends(reports: Submission[], filters: TrendFilters) {
  const { end, span, territory, source } = filters;
  const months = monthsEnding(end, span);
  const slots = monthlyFilings(reports, months, territory);
  const observed = new Map<string, number>();
  const coverage = months.map(month => {
    const received = slots.get(month)!;
    const used: Submission[] = [], unavailable: Submission[] = [], conflicts: string[] = [];
    for (const [name, filings] of received) {
      const report = filings[0];
      if (filings.length > 1) conflicts.push(name);
      else if (!available(report, source)) unavailable.push(report);
      else {
        used.push(report);
        observed.set(name, (observed.get(name) ?? 0) + 1);
      }
    }
    // Opposite differences in two territories can cancel out in the totals.
    // Pair the two readings on each filing before counting territories.
    const paired = used.map(reportDifferences).filter(d => d !== null);
    return { month, received: received.size, used, unavailable, conflicts,
      compared: paired.length, differences: paired.flat() };
  });
  const comparable = [...observed.values()].filter(n => n >= 2).length;
  const rows = trendTopics.map(topic => {
    const matches = new Map<string, Submission[]>();
    const cells = coverage.map(({month, used, differences}) => {
      const items = used.filter(report => raised(report,topic,source));
      for (const report of items) {
        const name = report.territory;
        if (!matches.has(name)) matches.set(name, []);
        matches.get(name)!.push(report);
      }
      const differenceCount = differences.filter(d => d.topic.key === topic.key).length;
      return { month, items, count: used.length ? items.length : null, differenceCount };
    });
    const recurring = [...matches.values()].filter(items => items.length > 1);
    return { topic, cells, recurring, repeatCount: comparable ? recurring.length : null };
  });
  const compared = coverage.reduce((n,c) => n+c.compared,0);
  const differences = coverage.flatMap(c => c.differences).sort((a,b) =>
    Number(b.aiOnly)-Number(a.aiOnly) ||
    b.report.reportingMonth.localeCompare(a.report.reportingMonth) ||
    a.report.territory.localeCompare(b.report.territory));
  return { coverage, rows, comparable, compared, differences };
}

export type Trends = ReturnType<typeof summarizeTrends>;
export type TrendSelection = { key: TrendKey; month: string | null } | { key: "coverage"; month: string };

// Start with a real repeat, then the latest month with a positive result.
// When every topic is zero or unknown, explain the available coverage.
export function selectionFor({ rows, coverage, comparable }: Trends, selected?: TrendSelection | null): TrendSelection {
  // Keep the same point selected when comparing sources. A month with no
  // data opens coverage instead of displaying an invented zero.
  if (selected) {
    if (!selected.month && comparable) return selected;
    const match = coverage.find(c => c.month === selected.month);
    if (match) return match.used.length ? selected : { key: "coverage", month: match.month };
  }
  const first = rows.reduce((a, b) => (b.repeatCount ?? 0) > (a.repeatCount ?? 0) ? b : a);
  if (first.repeatCount) return { key: first.topic.key, month: null };
  for (let i = coverage.length - 1; i >= 0; i--) {
    const best = rows.reduce((a, b) => b.cells[i].items.length > a.cells[i].items.length ? b : a);
    if (best.cells[i].items.length) return { key: best.topic.key, month: coverage[i].month };
  }
  const month = [...coverage].reverse().find(c => c.received)?.month ?? coverage[coverage.length - 1].month;
  return { key: "coverage", month };
}

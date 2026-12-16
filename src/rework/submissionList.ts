import { feedMatches, tokens } from "../components/shell/search";
import type { Status } from "../lib/constants";
import { followUpBall, humanNotes } from "../lib/status";
import type { AppUser, Submission } from "../types/models";
import { historicalOnly, reviewable, reviewTicket, type ReviewTicket } from "./queue";
import { reviewTopics } from "./topics";

export const SORT_LABELS = {
  activity: "Last activity", newest: "Newest submitted", oldest: "Oldest submitted", quiet: "Oldest activity",
};
export const PAGE_SIZE = 30;

export type FeedFilters = {
  statusFilter: Status | "all" | "open" | "new" | "replied" | "waiting" | "overdue" | "legacy";
  urgentOnly: boolean;
  replyOnly: boolean;
  monthFilter: string;
  territoryFilter: string;
  typeFilter: string;
  scope: "review" | "own" | null;
  lookup: string;
  topic: string;
  origin: "all" | "imported" | "kalends";
  from: string;
  to: string;
  sort: keyof typeof SORT_LABELS;
  grouped: boolean;
  limit: number;
};

export const defaults: FeedFilters = {
  statusFilter: "all", urgentOnly: false, replyOnly: false, monthFilter: "all",
  territoryFilter: "all", typeFilter: "all", scope: null, lookup: "", topic: "",
  origin: "all", from: "", to: "", sort: "activity", grouped: false, limit: PAGE_SIZE,
};

export type ListEntry = ReviewTicket & {
  own: boolean;
  historical: boolean;
  topics: string[];
  activity: string;
  activityTime: number;
  filedTime: number;
  filed: string;
  names: string;
};

const pacific = new Intl.DateTimeFormat("en-CA", {
  year: "numeric", month: "2-digit", day: "2-digit", timeZone: "America/Los_Angeles",
});

// Date inputs compare YYYY-MM-DD strings. Locale-specific separators and
// ordering can vary between ICU versions even with a fixed time zone.
function filingDate(time: number) {
  if (!Number.isFinite(time)) return "";
  const parts = pacific.formatToParts(time);
  return ["year", "month", "day"].map(key => parts.find(p => p.type === key)?.value).join("-");
}

const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function entriesFor(records: Submission[], me: AppUser, now: number): ListEntry[] {
  return records.map(item => {
    const ticket = reviewTicket(item, now);
    // updatedAt can also be an email delivery or an automated summary.
    const filedTime = Date.parse(item.createdAt);
    let activityTime = filedTime;
    let activity = item.createdAt;
    for (const note of humanNotes(item.notes)) {
      if (note.eventType !== "note" && note.eventType !== "status_change") continue;
      const time = Date.parse(note.createdAt);
      if (Number.isFinite(time) && (!Number.isFinite(activityTime) || time > activityTime)) {
        activityTime = time;
        activity = note.createdAt;
      }
    }
    return {
      ...ticket, activity, activityTime, filedTime, own: item.submittedBy === me.email,
      historical: historicalOnly(item, ticket), topics: reviewTopics(item.flags),
      filed: filingDate(filedTime),
      names: normalize(item.territory + " " + item.submitterName),
    };
  });
}

export function inScope(row: ListEntry, me: AppUser, scope: FeedFilters["scope"]) {
  return scope === "review" ? reviewable(me, row.item) : scope === "own" ? row.own : true;
}

export function listTab(f: FeedFilters) {
  if (f.statusFilter === "resolved") return "resolved";
  if (f.statusFilter === "legacy") return "all";
  return f.statusFilter !== "all" || f.urgentOnly || f.replyOnly ? "open" : "all";
}

function matchesStatus(row: ListEntry, f: FeedFilters) {
  const { item, own, state, urgent, historical } = row;
  if (f.replyOnly && !(own && followUpBall(item) === "needs_reply")) return false;
  if (f.urgentOnly && !urgent) return false;
  switch (f.statusFilter) {
    case "all": return true;
    case "legacy": return historical;
    case "open": return item.status !== "resolved" && !historical;
    // Match the live pending shortcut exactly. Imported open urgent records
    // are still accessible through Urgent, regardless of reporting month.
    case "pending": return item.status === "pending" && (!item.imported || f.urgentOnly);
    case "new": case "overdue": case "replied": case "waiting": return state === f.statusFilter;
    default: return item.status === f.statusFilter;
  }
}

export function matchesFor(scoped: ListEntry[], f: FeedFilters, q = "") {
  const query = tokens(q);
  const terms = normalize(f.lookup).split(/\s+/).filter(Boolean);
  return scoped.filter(row => {
    const { item } = row;
    if ((f.territoryFilter !== "all" && item.territory !== f.territoryFilter) ||
        (f.monthFilter !== "all" && item.reportingMonth !== f.monthFilter) ||
        (f.typeFilter !== "all" && item.type !== f.typeFilter) ||
        (f.topic && !row.topics.includes(f.topic)) ||
        (f.origin !== "all" && !!item.imported !== (f.origin === "imported")) ||
        ((f.from || f.to) && !row.filed) || (f.from && row.filed < f.from) || (f.to && row.filed > f.to) ||
        !terms.every(word => row.names.includes(word)) ||
        !feedMatches(item,q,query,row.own)) return false;
    return matchesStatus(row, f);
  });
}

export function listResults(scoped: ListEntry[], f: FeedFilters, q = "") {
  const rows = matchesFor(scoped, f, q);
  const byFiling = f.sort === "newest" || f.sort === "oldest";
  const direction = f.sort === "oldest" || f.sort === "quiet" ? 1 : -1;
  const time = (row: ListEntry) => {
    const value = byFiling ? row.filedTime : row.activityTime;
    return Number.isFinite(value) ? value : direction * Infinity;
  };
  rows.sort((a, b) =>
    (f.grouped ? a.item.territory.localeCompare(b.item.territory) : 0) ||
    direction * (time(a) - time(b)) || a.item.id.localeCompare(b.item.id));
  return rows;
}

// Keep the order the reviewer opened, even if a note just moved a report
// to the top. Only IDs are captured. Resolve neighbors from the *current*
// filtered rows, so a closed or no-longer-visible neighbor is skipped.
export function ticketPosition(order: readonly string[], rows: ListEntry[], current: string) {
  const matches = new Map(rows.map(row => [row.item.id, row]));
  const ids = order.filter(id => id === current || matches.has(id));
  const index = ids.indexOf(current);
  if (index < 0) return null;
  const previous = matches.get(ids[index - 1]);
  const next = matches.get(ids[index + 1]);
  // The current report stays open for confirmation even when the last
  // action moved it out of the list. Close returns to its nearest neighbor.
  const target = matches.get(current) ?? next ?? previous ?? rows[0];
  return { previous, next, position: index + 1, total: ids.length,
    matches: matches.has(current), returnIndex: rows.indexOf(target) };
}

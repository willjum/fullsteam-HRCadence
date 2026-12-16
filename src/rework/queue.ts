import type { AppUser, Submission } from "../types/models";
import { followUpBall, humanNotes, isLiveUrgent } from "../lib/status";
import { canAct } from "../lib/visibility";
import { currentReportingMonth } from "../forms/registry";

// All routing is derived locally. Queue labels never write a new status.
// A notification echo is audit history, not a message from HR or a manager.

export type AttentionKey = "urgent" | "follow_up" | "overdue" | "replied";

export interface AttentionFlag {
  key: AttentionKey;
  label: string;
}

const DAY_MS = 86_400_000;
const pacificDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit",
});

function pacificDayNumber(ms: number) {
  const parts = pacificDate.formatToParts(ms);
  const read = (key: string) => Number(parts.find(part => part.type === key)?.value);
  return Date.UTC(read("year"), read("month") - 1, read("day")) / DAY_MS;
}

// Count weekdays after the filing date, including today. Convert Pacific
// dates to calendar-day numbers so daylight saving never changes the count.
export function businessDaysSince(iso: string, now = Date.now()): number {
  const start = Date.parse(iso);
  if (!Number.isFinite(start) || start >= now) return 0;
  const from = pacificDayNumber(start);
  const to = pacificDayNumber(now);
  const elapsed = to - from;
  let days = Math.floor(elapsed / 7) * 5;
  for (let i = 0; i < elapsed % 7; i++) {
    const weekday = new Date((to - i) * DAY_MS).getUTCDay();
    if (weekday !== 0 && weekday !== 6) days++;
  }
  return days;
}

export function attentionFlags(s: Submission, now = Date.now()): AttentionFlag[] {
  const flags: AttentionFlag[] = [];
  // ONE urgent flag via the shared predicate (manager-declared urgent_flag
  // counts by TYPE, independent of the AI verdict). Previously two blocks
  // could both fire, producing duplicate "urgent" keys (React key collision).
  if (isLiveUrgent(s)) {
    flags.push({
      key: "urgent",
      label: s.type === "urgent_flag" ? "Urgent Flag" : "Urgent",
    });
  }
  if (s.status === "follow_up") {
    flags.push({ key: "follow_up", label: "Follow-up open" });
  }
  if (s.status === "pending" && !s.imported && businessDaysSince(s.createdAt, now) >= 2) {
    flags.push({ key: "overdue", label: "Overdue review" });
  }
  // Conversation state (TAB1 spec): the newest HUMAN entry is the
  // submitter's — HR owes them a look.
  const hn = humanNotes(s.notes);
  const tail = hn[hn.length - 1];
  if (
    s.status !== "resolved" &&
    tail !== undefined &&
    tail.eventType === "note" && // a status_change by a self-submitting admin is NOT a reply
    (tail.bySubmitter ?? tail.author === s.submitterName)
  ) {
    flags.push({ key: "replied", label: "Manager replied" });
  }
  return flags;
}

const RESOLVED_WINDOW_MS = 7 * DAY_MS;

export const REVIEW_LABEL = {
  new: "New", replied: "Manager replied", pending: "Pending", overdue: "Overdue review",
  in_review: "In review", waiting: "Waiting for manager", resolved: "Resolved",
} as const;
export type ReviewState = keyof typeof REVIEW_LABEL;

export interface ReviewTicket {
  item: Submission;
  state: ReviewState;
  urgent: boolean;
  at: string;
}

export interface QueueBuckets {
  review: ReviewTicket[];
  waiting: ReviewTicket[];
  resolved: ReviewTicket[];
}

/** Review-surface predicate (Council acceptance test): the queue holds only
 *  records the viewer can ACT on, and never their own submissions — a
 *  reviewer cannot neutrally review their own work (canAct can be true for
 *  it when their own territory is in their assignments). Own items surface
 *  in My updates instead; other reviewers/admins cover their urgency. */
export function reviewable(me: AppUser | null, s: Submission): boolean {
  return me !== null && canAct(me, s) && s.submittedBy !== me.email;
}

/** Personal surface (K1): the viewer's OWN submissions, newest first — the
 *  complement of `reviewable`. Dual-role users (hr/admin who also submit)
 *  see these in "My updates", never in the review queue. */
export function ownSubmissions(me: AppUser | null, submissions: Submission[]): Submission[] {
  if (me === null) return [];
  return submissions
    .filter((s) => s.submittedBy === me.email)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// D2: leave untouched historical pending records in a separate disclosure.
// Imported urgent reports and new manager replies are still live work.
export function historicalOnly(item: Submission, ticket: ReviewTicket) {
  return item.imported && item.status === "pending" && !ticket.urgent && ticket.state !== "replied";
}

export function legacyPending(me: AppUser | null, submissions: Submission[]): Submission[] {
  return submissions
    .filter(s => s.imported && s.status === "pending" && reviewable(me, s) && historicalOnly(s, reviewTicket(s)))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// Sort by urgency first. Age may break ties but cannot outrank an urgent
// report. A reply stays with HR until the next actual status transition.
const priority: Record<ReviewState, number> = {
  overdue: 0, replied: 1, new: 2, pending: 3, in_review: 4, waiting: 5, resolved: 6,
};

function byPriority(a: ReviewTicket, b: ReviewTicket) {
  if (a.urgent !== b.urgent) return a.urgent ? -1 : 1;
  if (!a.urgent && a.state !== b.state) return priority[a.state] - priority[b.state];
  const oldestFirst = a.urgent || a.state === "overdue" || a.state === "waiting" || a.state === "in_review";
  const age = Date.parse(a.at) - Date.parse(b.at);
  return (oldestFirst ? age : -age) || a.item.id.localeCompare(b.item.id);
}

// One ticket label across the queue and the monthly report for this record.
export function reviewTicket(item: Submission, now = Date.now()): ReviewTicket {
  const urgent = isLiveUrgent(item);
  const notes = humanNotes(item.notes);
  const lastChange = () => notes.slice().reverse().find(n => n.eventType === "status_change")?.createdAt;
  if (item.status === "resolved") {
    return { item, urgent, state: "resolved", at: lastChange() ?? item.updatedAt };
  }

  const ball = followUpBall(item);
  if (ball === "needs_reply") {
    return { item, urgent, state: "waiting", at: lastChange() ?? item.updatedAt };
  }
  const flags = attentionFlags(item, now);
  if (ball === "waiting_on_hr" || flags.some(f => f.key === "replied")) {
    const reply = notes.slice().reverse().find(n =>
      n.eventType === "note" && (n.bySubmitter ?? n.author === item.submitterName));
    return { item, urgent, state: "replied", at: reply?.createdAt ?? item.updatedAt };
  }
  if (item.status === "in_review") {
    return { item, urgent, state: "in_review", at: lastChange() ?? item.updatedAt };
  }
  const state = flags.some(f => f.key === "overdue") ? "overdue"
    : item.imported || notes.length ? "pending" : "new";
  return { item, urgent, state, at: item.createdAt };
}

export function bucketize(submissions: Submission[], me: AppUser, now = Date.now()): QueueBuckets {
  const lists: QueueBuckets = { review: [], waiting: [], resolved: [] };
  for (const item of submissions) {
    if (!reviewable(me, item)) continue;
    // Imported resolutions have no transition. A later resolution in Kalends
    // is live activity, while a new note alone never restarts the window.
    if (item.status === "resolved" && item.imported && !item.notes?.some(n => n.eventType === "status_change")) continue;
    const ticket = reviewTicket(item, now);
    if (ticket.state === "resolved") {
      if (Date.parse(ticket.at) > now - RESOLVED_WINDOW_MS) lists.resolved.push(ticket);
    } else if (ticket.state === "waiting") {
      lists.waiting.push(ticket);
    } else if (!historicalOnly(item, ticket)) {
      lists.review.push(ticket);
    }
  }
  lists.review.sort(byPriority);
  lists.waiting.sort(byPriority);
  lists.resolved.sort(byPriority);
  return lists;
}

export type TerritoryState = "reviewed" | "in_review" | "awaiting" | "missing";

/** Territory Board state for one territory in one reporting month. */
export function territoryState(
  monthly: Submission | undefined,
  reportingMonth: string
): TerritoryState {
  if (monthly) return monthly.status === "resolved" ? "reviewed" : "in_review";
  // Reminder day is the 25th — after it, an absent monthly reads as missing.
  // Pacific-local date keys per PRACTICES (was machine-local — P1 fix).
  const ym = currentReportingMonth();
  if (reportingMonth < ym) return "missing";
  const pacificDay = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Los_Angeles",
      day: "numeric",
    }).format(new Date())
  );
  return pacificDay > 25 ? "missing" : "awaiting";
}

import type { Submission } from "../types/models";
import { humanNotes, isLiveUrgent } from "../lib/status";
import { currentReportingMonth } from "../forms/registry";

/**
 * Review Queue bucketing (DASHBOARD-REWORK.md §3) — purchasing's rules mapped
 * to cadence. Flags are computed LIVE from current state, never stored, so an
 * item can't get pinned in "Needs attention" after it's dealt with.
 * P1 (2026-12-12): urgency goes through isLiveUrgent (covers manager-declared
 * urgent_flag), and ONLY human notes count as activity — the notification
 * function's email_sent echo is audit trail, not a touch.
 */

export type AttentionKey = "urgent" | "follow_up" | "overdue" | "replied";

export interface AttentionFlag {
  key: AttentionKey;
  label: string;
  score: number;
}

/** Weekday count between an ISO timestamp and now (rough, local-time). */
export function businessDaysSince(iso: string): number {
  const start = new Date(iso);
  const now = new Date();
  let days = 0;
  const cursor = new Date(start);
  cursor.setHours(0, 0, 0, 0);
  while (cursor < now) {
    const dow = cursor.getDay();
    if (dow !== 0 && dow !== 6) days += 1;
    cursor.setDate(cursor.getDate() + 1);
  }
  return Math.max(0, days - 1);
}

export function attentionFlags(s: Submission): AttentionFlag[] {
  const flags: AttentionFlag[] = [];
  // ONE urgent flag via the shared predicate (manager-declared urgent_flag
  // counts by TYPE, independent of the AI verdict). Previously two blocks
  // could both fire, producing duplicate "urgent" keys (React key collision).
  if (isLiveUrgent(s)) {
    flags.push({
      key: "urgent",
      label: s.type === "urgent_flag" ? "Urgent Flag" : "Urgent",
      score: 600,
    });
  }
  if (s.status === "follow_up") {
    flags.push({ key: "follow_up", label: "Follow-up open", score: 400 });
  }
  if (s.status === "pending" && businessDaysSince(s.createdAt) >= 2) {
    flags.push({ key: "overdue", label: "Overdue review", score: 500 });
  }
  // Conversation state (TAB1 spec): the newest HUMAN entry is the
  // submitter's — HR owes them a look.
  const hn = humanNotes(s.notes);
  const tail = hn[hn.length - 1];
  if (
    s.status !== "resolved" &&
    tail !== undefined &&
    tail.eventType === "note" && // a status_change by a self-submitting admin is NOT a reply
    tail.author === s.submitterName
  ) {
    flags.push({ key: "replied", label: "Manager replied", score: 450 });
  }
  return flags;
}

export function attentionScore(s: Submission): number {
  const flagScore = Math.max(0, ...attentionFlags(s).map((f) => f.score));
  const ageHours = (Date.now() - new Date(s.createdAt).getTime()) / 3_600_000;
  return flagScore + Math.min(ageHours, 200);
}

const UPDATES_WINDOW_MS = 7 * 24 * 3_600_000;

export interface QueueBuckets {
  attention: Submission[];
  fresh: Submission[];
  updates: Submission[];
}

export function bucketize(submissions: Submission[]): QueueBuckets {
  const attention = submissions
    .filter((s) => attentionFlags(s).length > 0)
    .sort((a, b) => attentionScore(b) - attentionScore(a));

  // Fresh = still needs a FIRST look: pending, untouched by a HUMAN, not
  // already urgent. The email_sent echo lands seconds after create and must
  // not count as a touch, or this bucket empties itself.
  const fresh = submissions
    .filter(
      (s) =>
        s.status === "pending" &&
        humanNotes(s.notes).length === 0 &&
        attentionFlags(s).length === 0
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Updates = a HUMAN did something after filing, recently; ages out past 7d.
  const now = Date.now();
  const updates = submissions
    .filter((s) => {
      if (attentionFlags(s).length > 0) return false;
      const touched = humanNotes(s.notes).length > 0 || s.status !== "pending";
      return touched && now - new Date(s.updatedAt).getTime() < UPDATES_WINDOW_MS;
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return { attention, fresh, updates };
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

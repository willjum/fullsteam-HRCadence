import type { Submission } from "../types/models";

/**
 * Review Queue bucketing (DASHBOARD-REWORK.md §3) — purchasing's rules mapped
 * to cadence. Flags are computed LIVE from current state, never stored, so an
 * item can't get pinned in "Needs attention" after it's dealt with.
 */

export type AttentionKey = "urgent" | "follow_up" | "overdue";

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
  // Manager-declared Urgent Flags need attention by TYPE, independent of the
  // AI verdict (TAB1 spec) — covers AI failure or a soft AI judgment.
  if (s.type === "urgent_flag" && s.status !== "resolved" && !s.urgent) {
    flags.push({ key: "urgent", label: "Urgent Flag", score: 600 });
  }
  if (s.urgent && s.status !== "resolved") {
    flags.push({ key: "urgent", label: "Urgent", score: 600 });
  }
  if (s.status === "follow_up") {
    flags.push({ key: "follow_up", label: "Follow-up open", score: 400 });
  }
  if (s.status === "pending" && businessDaysSince(s.createdAt) >= 2) {
    flags.push({ key: "overdue", label: "Overdue review", score: 500 });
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

  // Fresh = still needs a FIRST look: pending, untouched, not already urgent.
  const fresh = submissions
    .filter(
      (s) =>
        s.status === "pending" &&
        s.notes.length === 0 &&
        attentionFlags(s).length === 0
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Updates = something happened after filing, recently; ages out past 7 days.
  const now = Date.now();
  const updates = submissions
    .filter((s) => {
      if (attentionFlags(s).length > 0) return false;
      const touched = s.notes.length > 0 || s.status !== "pending";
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
  const today = new Date();
  const ym = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  if (reportingMonth < ym) return "missing";
  return today.getDate() > 25 ? "missing" : "awaiting";
}

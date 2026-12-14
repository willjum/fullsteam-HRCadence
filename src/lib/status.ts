import type { ThemeTokens } from "../theme/themes";
import { Status, STATUS_LABELS } from "./constants";

/** THE one status → color system. Every screen (feed pills, drawer badge,
 *  drawer action buttons, analytics) reads from here so colors are identical
 *  everywhere. Glass bg + hue-matched text from the badge token pairs. */
export function statusMeta(
  theme: ThemeTokens,
  status: Status
): { label: string; bg: string; text: string } {
  const map: Record<Status, { bg: string; text: string }> = {
    pending: { bg: theme.badgePendingBg, text: theme.badgePendingText },
    in_review: { bg: theme.badgeTravelBg, text: theme.badgeTravelText },
    follow_up: { bg: theme.badgeShippingBg, text: theme.badgeShippingText },
    resolved: { bg: theme.badgeApprovedBg, text: theme.badgeApprovedText },
  };
  return { label: STATUS_LABELS[status], ...map[status] };
}

/**
 * THE one live-urgency predicate (P1 fix #1). A submission demands urgent
 * attention when the AI flagged it OR the manager declared it (urgent_flag
 * type — true even before/without an AI verdict), and it isn't resolved.
 * Every counter, filter, ribbon and queue must use THIS, never `s.urgent`
 * directly, or counts drift apart across surfaces.
 */
export function isLiveUrgent(s: {
  urgent: boolean;
  type: string;
  status: string;
}): boolean {
  return (s.urgent || s.type === "urgent_flag") && s.status !== "resolved";
}

/** Human timeline entries only — system echoes (eventType "email_sent",
 *  author Kalends) are audit trail, NOT activity (P1 fix #2). */
export function humanNotes<T extends { eventType: string }>(notes: T[] | undefined): T[] {
  return (notes ?? []).filter((n) => n.eventType !== "email_sent");
}

/** AI summary is overdue (Council P1: visible AI-unavailable state). True
 *  for a live, non-imported submission with no aiSummary after a
 *  short grace window — the function normally writes within a minute, so
 *  past the window it has failed and HR should read the answers directly
 *  rather than wait. Recovery/backfill is P2; this is only honesty. */
export const AI_GRACE_MS = 30 * 60_000;
export function aiUnavailable(s: {
  type: string;
  status: string;
  createdAt: string;
  aiSummary?: string;
  imported?: boolean;
}): boolean {
  const created = Date.parse(s.createdAt);
  return (
    !s.aiSummary?.trim() &&
    !s.imported &&
    s.status !== "resolved" &&
    (!Number.isFinite(created) || Date.now() - created >= AI_GRACE_MS)
  );
}

/** Follow-up conversation state for the SUBMITTER's view (waiting-on-whom):
 *  "needs_reply" = HR asked, the ball is with the manager; "waiting_on_hr" =
 *  the manager already replied (newest human entry is their note) and should
 *  NOT be prompted again. */
export function followUpBall(s: {
  status: string;
  submitterName: string;
  notes?: { eventType: string; author?: string; bySubmitter?: boolean }[];
}): "needs_reply" | "waiting_on_hr" | null {
  if (s.status !== "follow_up") return null;
  // A general HR note does not ask a new question. Only a new status
  // transition starts a new request. Older records lack bySubmitter.
  const notes = s.notes ?? [];
  for (let i = notes.length - 1; i >= 0; i--) {
    const note = notes[i];
    if (note.eventType === "status_change") break;
    if (note.eventType === "note" && (note.bySubmitter ?? note.author === s.submitterName))
      return "waiting_on_hr";
  }
  return "needs_reply";
}

/** ONE type → color system (feed badges, drawer, rework queue rails). */
export function typeMeta(
  theme: ThemeTokens,
  type: "monthly_update" | "mid_month" | "urgent_flag"
): { bg: string; text: string } {
  const map = {
    monthly_update: { bg: theme.badgePurchaseBg, text: theme.badgePurchaseText },
    mid_month: { bg: theme.badgeEquipmentBg, text: theme.badgeEquipmentText },
    urgent_flag: { bg: theme.badgeRejectedBg, text: theme.badgeRejectedText },
  } as const;
  return map[type];
}

/** Relative time for timeline entries — "7m ago", "3h ago", "2d ago". */
export function relTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const min = Math.floor(ms / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

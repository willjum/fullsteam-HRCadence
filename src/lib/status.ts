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

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowDown } from "lucide-react";
import { useAuth } from "../lib/auth";
import { useTheme } from "../theme/ThemeContext";
import { useUi } from "../lib/ui";
import { deriveTitle, TYPE_LABELS, useSubmissions } from "../lib/submissions";
import { currentReportingMonth } from "../forms/registry";
import { relTime } from "../lib/status";
import { replyLabel, useSummary } from "../lib/ticket";
import type { Submission } from "../types/models";
import type { ThemeTokens } from "../theme/themes";
import StatusBadge from "../components/feed/StatusBadge";
import SubmissionDrawer from "../components/drawer/SubmissionDrawer";
import { attentionFlags, ownSubmissions } from "./queue";
import ReviewQueue from "./ReviewQueue";
import MyUpdates from "./MyUpdates";
import { useMonthlyDrafts, type MonthlyDraft } from "../lib/monthlyDrafts";
import "./rework.css";
import "./overview.css";

export type NewUpdateHandler = (type?: Submission["type"], draft?: MonthlyDraft) => void;
export type OpenSubmission = (item: Submission, tab?: "details" | "timeline") => void;

export default function ReworkDashboard({ onNewUpdate }: { onNewUpdate: NewUpdateHandler }) {
  const { appUser } = useAuth();
  const { theme } = useTheme();
  const { setDrawerOpen } = useUi();
  const { submissions, loading, error } = useSubmissions(appUser);
  const drafts = useMonthlyDrafts(appUser);
  const queue = useRef<HTMLElement>(null);
  const [drawer, setDrawer] = useState<{ id: string; tab: "details" | "timeline" } | null>(null);
  const selected = !loading && !error && submissions.find(s => s.id === drawer?.id);
  const isOpen = !!selected;
  useEffect(() => {
    if (!isOpen) return;
    setDrawerOpen(true);
    return () => setDrawerOpen(false);
  }, [isOpen, setDrawerOpen]);

  if (!appUser) return null;
  if (error) return <p role="alert" style={{ color: theme.urgentAlertText }}>We couldn’t load updates. Refresh the page to try again.</p>;
  if (loading) return <p role="status" style={{ color: theme.emptySub }}>Loading updates…</p>;

  const month = currentReportingMonth();
  const reviewer = appUser.role !== "submitter";
  const own = ownSubmissions(appUser, submissions);
  const personal = !reviewer || !!appUser.ownTerritory || own.length > 0 || drafts.items.length > 0;
  const open: OpenSubmission = (s, tab = "details") => setDrawer({ id: s.id, tab });
  function focusQueue() {
    queue.current?.focus({ preventScroll: true });
    queue.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div className={"ov" + (reviewer ? "" : " k-manager")} style={{
      "--ov-surface": theme.panelBg, "--ov-shadow": theme.panelShadow,
      "--ov-inset": theme.rowAvatarBg, "--ov-line": theme.filterBtnBorder,
      "--ov-accent": theme.brandAccentText, "--ov-wash": theme.brandAccentBg,
      "--ov-good": theme.badgeApprovedText, "--ov-alert": theme.badgeRejectedText,
      "--ov-warning": theme.badgePendingText, "--ov-ink": theme.headerTitle,
      "--ov-action": theme.ctaBg, "--ov-action-text": theme.ctaText,
    } as CSSProperties}>
      {personal && reviewer && <button className="ov-link k-jump" onClick={focusQueue}>
        Jump to review queue <ArrowDown size={15} aria-hidden />
      </button>}
      {personal && <MyUpdates me={appUser} records={own} month={month} drafts={drafts} onNewUpdate={onNewUpdate} open={open} />}
      {reviewer && <ReviewQueue me={appUser} records={submissions} month={month} open={open}
        queueRef={queue} focusQueue={focusQueue} />}
      {selected && <SubmissionDrawer submission={selected} initialTab={drawer?.tab} onClose={() => setDrawer(null)} />}
    </div>
  );
}

// Territory profiles retain their full history row, independent of Overview.
function initialsOf(name: string): string {
  return name
    .split(" ")
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function flagColors(theme: ThemeTokens, key: string): { bg: string; text: string } {
  if (key === "urgent" || key === "overdue")
    return { bg: theme.badgeRejectedBg, text: theme.badgeRejectedText };
  return { bg: theme.badgePendingBg, text: theme.badgePendingText };
}

export function QueueRow({
  s,
  selected,
  showFlags,
  onClick,
}: {
  s: Submission;
  selected: boolean;
  showFlags: boolean;
  onClick: () => void;
}) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const label = replyLabel(s, appUser?.email === s.submittedBy);
  const summary = useSummary(s);
  const flags = showFlags ? attentionFlags(s).filter(f =>
    !label || (f.key !== "follow_up" && f.key !== "replied")) : [];
  return (
    <button
      onClick={onClick}
      className="k-profile-row w-full flex items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors duration-150 cursor-pointer"
      style={{
        background: selected ? theme.statCardHoverBg : "transparent",
        border: `1px solid ${selected ? theme.statCardHoverBorder : "transparent"}`,
      }}
      onMouseEnter={(e) => {
        if (!selected) e.currentTarget.style.background = theme.statCardBg;
      }}
      onMouseLeave={(e) => {
        if (!selected) e.currentTarget.style.background = "transparent";
      }}
    >
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0"
        style={{ background: theme.navBadgeBg, border: `1px solid ${theme.navBadgeBorder}`, color: theme.navBadgeText }}
      >
        {initialsOf(s.submitterName)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate" style={{ color: theme.panelTitle }}>
          {deriveTitle(s)}
        </p>
        <p className="text-xs truncate" style={{ color: theme.emptySub }}>
          {s.submitterName} · {TYPE_LABELS[s.type]}
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Wrap flags on narrow screens and keep the status visible. */}
        <span className="flex flex-wrap items-center gap-1.5">
          {flags.map((f) => {
            const c = flagColors(theme, f.key);
            return (
              <span
                key={f.key}
                className="rounded-full px-2 py-0.5 text-[10px] whitespace-nowrap"
                style={{ background: c.bg, color: c.text }}
              >
                {f.label}
              </span>
            );
          })}
          {/* Honest AI state (Council P1): summary overdue → say so, don't
              let HR wait on a line that will never appear. Not an attention
              flag — it doesn't score or bucket. */}
          {showFlags && summary.unavailable && (
            <span
              className="rounded-full px-2 py-0.5 text-[10px] whitespace-nowrap"
              style={{ background: theme.navBadgeBg, color: theme.navBadgeText }}
              title="The AI summary didn't arrive — read the answers directly."
            >
              AI summary unavailable
            </span>
          )}
        </span>
        <StatusBadge status={s.status} label={label} />
        <span className="hidden sm:inline text-[11px] w-14 text-right shrink-0" style={{ color: theme.emptySub }}>
          {relTime(s.updatedAt)}
        </span>
      </div>
    </button>
  );
}

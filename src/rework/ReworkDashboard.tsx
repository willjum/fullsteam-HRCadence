import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../lib/auth";
import { useTheme } from "../theme/ThemeContext";
import { useNav } from "../lib/navigation";
import { useUi } from "../lib/ui";
import {
  deriveTitle,
  monthLabel,
  TYPE_LABELS,
  useMonthlyClaim,
  useSubmissions,
} from "../lib/submissions";
import { currentReportingMonth } from "../forms/registry";
import { TERRITORIES } from "../lib/constants";
import { statusMeta, relTime, isLiveUrgent } from "../lib/status";
import { needsReply, replyLabel, useSummary } from "../lib/ticket";
import type { Submission } from "../types/models";
import type { ThemeTokens } from "../theme/themes";
import StatusBadge from "../components/feed/StatusBadge";
import StatCard from "../components/ui/StatCard";
import SubmissionDrawer from "../components/drawer/SubmissionDrawer";
import {
  attentionFlags,
  bucketize,
  ownSubmissions,
  reviewable,
  territoryState,
  type TerritoryState,
} from "./queue";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Inbox,
  Map as MapIcon,
  Plus,
  RefreshCw,
  Send,
  Zap,
} from "lucide-react";
import "./rework.css";

/** K1 contract (Council): personal sections pass the submission type for the
 *  three direct actions; App.tsx preselects it in FormModal. */
export type NewUpdateHandler = (type?: Submission["type"]) => void;

/** DASHBOARD-REWORK.md R2–R6: stat row, type tiles, tabbed Review Queue,
 *  Territory Board, submitter home. Behind the per-user dashboardRework flag. */
export default function ReworkDashboard({ onNewUpdate }: { onNewUpdate?: NewUpdateHandler }) {
  const { appUser } = useAuth();
  if (!appUser) return null;
  return appUser.role === "submitter" ? (
    <SubmitterHome onNewUpdate={onNewUpdate} />
  ) : (
    <ReviewDashboard onNewUpdate={onNewUpdate} />
  );
}

// ─── Shared bits ──────────────────────────────────────────────────────────────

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
      className="k-queue-row w-full flex items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors duration-150 cursor-pointer"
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

// ─── Review dashboard (admin / executive / hr) ───────────────────────────────

type QueueTab = "attention" | "fresh" | "updates";

function ReviewDashboard({ onNewUpdate }: { onNewUpdate?: NewUpdateHandler }) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { setPage } = useNav();
  const { setDrawerOpen } = useUi();
  const { submissions, loading, error } = useSubmissions(appUser);

  const [tab, setTab] = useState<QueueTab>("attention");
  const queue = useRef<HTMLElement>(null);
  function focusQueue() {
    queue.current?.focus({ preventScroll: true });
    queue.current?.scrollIntoView({ block: "start" });
  }
  const [territoryFilter, setTerritoryFilter] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // K1 contract: a personal follow-up opens the drawer on the Timeline tab
  // (where the composer lives); queue rows keep the Details default.
  const [drawerTab, setDrawerTab] = useState<"details" | "timeline" | undefined>(undefined);

  const month = currentReportingMonth();

  const scopeTerritories = useMemo<string[]>(() => {
    if (!appUser) return [];
    if (appUser.role === "hr") {
      // The board filters the review queue. A manager's personal territory
      // belongs in My updates unless also explicitly assigned for review.
      return TERRITORIES.filter(t => appUser.territories.includes(t));
    }
    return [...TERRITORIES];
  }, [appUser]);

  const inMonth = useMemo(
    () => submissions.filter((s) => s.reportingMonth === month),
    [submissions, month]
  );

  const buckets = useMemo(() => bucketize(submissions, appUser), [submissions, appUser]);

  const visible = (list: Submission[]) =>
    territoryFilter ? list.filter((s) => s.territory === territoryFilter) : list;

  const selected = submissions.find((s) => s.id === selectedId) ?? null;
  useEffect(() => {
    setDrawerOpen(selected !== null);
    return () => setDrawerOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected !== null]);

  const monthlyByTerritory = useMemo(() => {
    const m = new Map<string, Submission>();
    inMonth
      .filter((s) => s.type === "monthly_update")
      .forEach((s) => {
        if (!m.has(s.territory)) m.set(s.territory, s);
      });
    return m;
  }, [inMonth]);

  const reportedCount = scopeTerritories.filter((t) => monthlyByTerritory.has(t)).length;
  const awaitingReview = inMonth.filter((s) => s.status === "pending" && !s.imported && reviewable(appUser, s)).length;
  // Context pill derived from the SAME bucket the card counts (review scope) —
  // a visibility-scoped count here would disagree with the value for
  // dual-role users (their own urgent is not reviewable).
  const urgentCount = buckets.attention.filter(isLiveUrgent).length;
  const followUpCount = buckets.attention.filter((s) => s.status === "follow_up").length;
  // Personal surface (dual-role: hr/admin who also submit, e.g. Maria Zarco).
  const myOwn = useMemo(() => ownSubmissions(appUser, submissions), [appUser, submissions]);
  const myFollowUps = myOwn.filter(needsReply);
  const myMonthly = myOwn.find(s => s.type === "monthly_update" && s.reportingMonth === month
    && s.territory === appUser?.ownTerritory);
  // Claim = authoritative "report on file" for the territory, even when
  // someone ELSE filed it (invisible to this viewer's scoped submissions).
  const myClaim = useMonthlyClaim(appUser?.ownTerritory, month);

  if (error)
    return <p role="alert" style={{ color: theme.urgentAlertText }}>We couldn’t load updates. Refresh the page to try again.</p>;
  if (loading)
    return <p className="text-sm" style={{ color: theme.emptySub }}>Loading…</p>;

  const tabs: { id: QueueTab; label: string; icon: React.ReactNode; count: number }[] = [
    { id: "attention", label: "Needs attention", icon: <Zap size={12} />, count: visible(buckets.attention).length },
    { id: "fresh", label: "New submissions", icon: <Inbox size={12} />, count: visible(buckets.fresh).length },
    { id: "updates", label: "Updates", icon: <RefreshCw size={12} />, count: visible(buckets.updates).length },
  ];
  const activeList = visible(buckets[tab]);
  const emptyCopy: Record<QueueTab, string> = {
    attention: "Nothing needs attention. The month is under control.",
    fresh: "No submissions waiting on a first look.",
    updates: "Nothing has moved in the last 7 days.",
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Greeting */}
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h2
            className="text-xl font-semibold tracking-tight"
            style={{ color: theme.headerTitle, fontFamily: theme.displayFont }}
          >
            Welcome back, {appUser?.displayName.split(" ")[0]}
          </h2>
          <p className="text-sm" style={{ color: theme.headerSubtitle }}>
            Here's where {monthLabel(month)} stands.
          </p>
        </div>
        {appUser?.ownTerritory && (
          <OwnTerritoryChip
            territory={appUser.ownTerritory}
            monthly={myMonthly}
            receipt={myClaim}
            onNewUpdate={onNewUpdate}
          />
        )}
      </div>

      <button className="k-jump" onClick={focusQueue} style={{ color: theme.brandAccentText }}>
        Jump to review queue <ArrowRight size={15} aria-hidden />
      </button>

      {/* My updates — dual-role personal surface (Council K1). Own submissions
          never appear in the review queue (reviewable excludes them), so a
          dual-role user handles their own work HERE: direct actions + open
          follow-ups aimed at them. */}
      {(appUser?.ownTerritory || myOwn.length > 0) && (
        <section
          className="k-personal rounded-2xl"
          style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
        >
          <div
            className="flex items-center justify-between gap-3 px-5 py-3.5 flex-wrap"
            style={{ borderBottom: `1px solid ${theme.panelHeaderBorder}` }}
          >
            <h3 className="font-semibold text-sm" style={{ color: theme.panelTitle }}>
              My updates
              {appUser?.ownTerritory && (
                <span className="ml-2 text-xs font-normal" style={{ color: theme.emptySub }}>
                  {appUser.ownTerritory}
                </span>
              )}
            </h3>
            <div className="flex items-center gap-1.5 flex-wrap">
              {myMonthly ? (
                <DirectAction label="View monthly update" icon={<CheckCircle2 size={12} />} onClick={() => {
                  setDrawerTab("details");
                  setSelectedId(myMonthly.id);
                }} />
              ) : myClaim === "checking" || myClaim === "unknown" ? (
                <span className="text-xs" role="status" style={{ color: theme.headerSubtitle }}>
                  {myClaim === "checking" ? "Checking monthly status…" : "Monthly status unavailable"}
                </span>
              ) : myClaim === "filed" ? (
                // Someone else filed for this territory — the month is
                // covered; a create would be rejected by the claim anyway.
                <span
                  className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs"
                  style={{ background: theme.badgeApprovedBg, color: theme.badgeApprovedText }}
                >
                  <CheckCircle2 size={12} /> Territory report on file
                </span>
              ) : (
                <DirectAction label="Monthly update" icon={<Plus size={12} />} onClick={() => onNewUpdate?.("monthly_update")} />
              )}
              <DirectAction label="Mid-Month Update" icon={<Send size={12} />} onClick={() => onNewUpdate?.("mid_month")} />
              <DirectAction label="Urgent Flag" icon={<Zap size={12} />} urgent onClick={() => onNewUpdate?.("urgent_flag")} />
              <button
                onClick={() => setPage("submissions", { scope: "own" })}
                className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer"
                style={{ color: theme.emptySub }}
              >
                View all <ArrowRight size={12} />
              </button>
            </div>
          </div>
          {myFollowUps.length > 0 && (
            <div className="p-2.5 flex flex-col gap-0.5">
              <p className="px-2.5 pt-1 pb-1.5 text-[10px] uppercase tracking-wide" style={{ color: theme.emptySub }}>
                HR follow-ups — reply on the timeline
              </p>
              {myFollowUps.map((s) => (
                <QueueRow
                  key={s.id}
                  s={s}
                  selected={s.id === selectedId}
                  showFlags={false}
                  onClick={() => {
                    setDrawerTab("timeline");
                    setSelectedId(s.id === selectedId ? null : s.id);
                  }}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Stat row */}
      <div className="flex gap-3 flex-wrap">
        <StatCard
          icon={Inbox}
          iconBg={theme.brandAccentBg}
          iconColor={theme.brandAccent}
          value={inMonth.length}
          label="Submissions this month"
          context={monthLabel(month)}
          onClick={() => setPage("submissions", { month })}
        />
        <StatCard
          icon={CalendarClock}
          iconBg={theme.badgePendingBg}
          iconColor={theme.badgePendingText}
          value={awaitingReview}
          label="Awaiting review"
          context="needs a first look"
          // K1: destination carries the SAME scope the number was computed
          // with (review = actionable-only, imported excluded on pending)
          // plus the month — count equals what opens.
          onClick={() => setPage("submissions", { scope: "review", status: "pending", month })}
        />
        <StatCard
          icon={MapIcon}
          iconBg={reportedCount === scopeTerritories.length ? theme.badgeApprovedBg : theme.badgeTravelBg}
          iconColor={reportedCount === scopeTerritories.length ? theme.badgeApprovedText : theme.badgeTravelText}
          value={`${reportedCount}/${scopeTerritories.length}`}
          label="Territories reported"
          context={reportedCount === scopeTerritories.length ? "full cycle in" : "full monthly"}
          onClick={() => setPage("analytics")}
        />
        <StatCard
          icon={AlertTriangle}
          iconBg={theme.badgeRejectedBg}
          iconColor={theme.badgeRejectedText}
          value={buckets.attention.length}
          label="Needs attention"
          context={`${urgentCount} urgent · ${followUpCount} follow-up`}
          onClick={() => {
            // Card counts the UNFILTERED bucket — clear the Territory Board
            // filter so the tab shows exactly what the number promised
            // (Codex repro: "says five, opens zero" with a filter active).
            setTerritoryFilter(null);
            setTab("attention");
            focusQueue();
          }}
        />
      </div>

      {/* Type tiles — driven by the form registry's types */}
      <div className="flex gap-3 flex-wrap">
        {(Object.keys(TYPE_LABELS) as Submission["type"][]).map((t) => {
          const count = inMonth.filter((s) => s.type === t).length;
          return (
            <button
              key={t}
              onClick={() => setPage("submissions", { type: t, month })}
              className="flex-1 min-w-44 flex items-center gap-3 rounded-2xl px-4 py-3.5 text-left transition-all duration-200 group cursor-pointer"
              style={{ background: theme.statCardBg, border: `1px solid ${theme.statCardBorder}` }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = theme.brandAccentBorder;
                e.currentTarget.style.background = theme.statCardHoverBg;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = theme.statCardBorder;
                e.currentTarget.style.background = theme.statCardBg;
              }}
            >
              <div
                className="flex items-center justify-center rounded-xl shrink-0"
                style={{ width: 34, height: 34, background: theme.brandAccentBg }}
              >
                <Send size={15} style={{ color: theme.brandAccent }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm" style={{ color: theme.panelTitle }}>{TYPE_LABELS[t]}</p>
                <p className="text-xs" style={{ color: theme.emptySub }}>
                  {count} this month
                </p>
              </div>
              <ArrowRight
                size={14}
                className="shrink-0 group-hover:translate-x-0.5 transition-transform duration-150"
                style={{ color: theme.brandAccent, opacity: 0.6 }}
              />
            </button>
          );
        })}
      </div>

      {/* Review Queue + Territory Board */}
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        <section
          ref={queue} tabIndex={-1} aria-label="Review queue"
          className="k-review-queue flex-1 min-w-0 w-full rounded-2xl"
          style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
        >
          <div
            className="flex items-center justify-between gap-3 px-5 py-4 flex-wrap"
            style={{ borderBottom: `1px solid ${theme.panelHeaderBorder}` }}
          >
            <h3 className="font-semibold text-sm" style={{ color: theme.panelTitle }}>
              Review Queue
              {territoryFilter && (
                <button
                  onClick={() => setTerritoryFilter(null)}
                  className="ml-2 rounded-full px-2 py-0.5 text-[10px] cursor-pointer"
                  style={{ background: theme.brandAccentBg, color: theme.brandAccentText, border: `1px solid ${theme.brandAccentBorder}` }}
                  title="Clear territory filter"
                >
                  {territoryFilter} ×
                </button>
              )}
            </h3>
            <div className="k-queue-tabs flex gap-1.5 flex-wrap">
              {tabs.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    aria-pressed={active}
                    onClick={() => setTab(t.id)}
                    className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs cursor-pointer transition-colors duration-150"
                    style={{
                      background: active ? theme.brandAccentBg : "transparent",
                      border: `1px solid ${active ? theme.brandAccentBorder : theme.statCardBorder}`,
                      color: active ? theme.brandAccentText : theme.emptySub,
                    }}
                  >
                    {t.icon}
                    {t.label}
                    <span
                      className="rounded-full px-1.5 text-[10px]"
                      style={{ background: theme.navBadgeBg, color: theme.navBadgeText }}
                    >
                      {t.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="p-2.5 flex flex-col gap-0.5">
            {activeList.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle2 size={20} className="mx-auto mb-2" style={{ color: theme.badgeApprovedText }} />
                <p className="text-sm" style={{ color: theme.emptySub }}>{emptyCopy[tab]}</p>
              </div>
            ) : (
              activeList.map((s) => (
                <QueueRow
                  key={s.id}
                  s={s}
                  selected={s.id === selectedId}
                  showFlags={tab === "attention"}
                  onClick={() => {
                    setDrawerTab(undefined);
                    setSelectedId(s.id === selectedId ? null : s.id);
                  }}
                />
              ))
            )}
          </div>
        </section>

        <TerritoryBoard
          scope={scopeTerritories}
          monthlyByTerritory={monthlyByTerritory}
          month={month}
          activeFilter={territoryFilter}
          onFilter={(t) => {
            setTerritoryFilter(cur => cur === t ? null : t);
            focusQueue();
          }}
          onProfile={(t) => setPage("territory", { t })}
        />
      </div>

      {selected && (
        <SubmissionDrawer submission={selected} initialTab={drawerTab} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}

/** Compact pill button for the three direct personal actions (K1 contract:
 *  passes the type through onNewUpdate so App.tsx preselects it). */
function DirectAction({
  label,
  icon,
  urgent,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  urgent?: boolean;
  onClick: () => void;
}) {
  const { theme } = useTheme();
  return (
    <button
      onClick={onClick}
      className="k-direct flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer transition-colors duration-150"
      style={{
        background: urgent ? theme.badgeRejectedBg : theme.brandAccentBg,
        border: `1px solid ${urgent ? theme.badgeRejectedBg : theme.brandAccentBorder}`,
        color: urgent ? theme.badgeRejectedText : theme.brandAccentText,
      }}
    >
      {icon}
      {label}
    </button>
  );
}

// ─── Territory Board ─────────────────────────────────────────────────────────

const STATE_META: Record<TerritoryState, { label: string }> = {
  reviewed: { label: "Reviewed" },
  in_review: { label: "In review" },
  awaiting: { label: "Awaiting" },
  missing: { label: "Missing" },
};

function stateColors(theme: ThemeTokens, st: TerritoryState): { dot: string; text: string } {
  switch (st) {
    case "reviewed": return { dot: theme.badgeApprovedText, text: theme.badgeApprovedText };
    case "in_review": return { dot: theme.badgeCompletedText, text: theme.badgeCompletedText };
    case "awaiting": return { dot: theme.badgePendingText, text: theme.badgePendingText };
    case "missing": return { dot: theme.badgeRejectedText, text: theme.badgeRejectedText };
  }
}

function TerritoryBoard({
  scope,
  monthlyByTerritory,
  month,
  activeFilter,
  onFilter,
  onProfile,
}: {
  scope: string[];
  monthlyByTerritory: Map<string, Submission>;
  month: string;
  activeFilter: string | null;
  onFilter: (t: string) => void;
  onProfile: (t: string) => void;
}) {
  const { theme } = useTheme();
  const reported = scope.filter((t) => monthlyByTerritory.has(t));
  const notYet = scope.filter((t) => !monthlyByTerritory.has(t));

  return (
    <aside
      className="k-territories w-full lg:w-[272px] shrink-0 rounded-2xl"
      style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
    >
      <div
        className="flex items-center justify-between px-4 py-4"
        style={{ borderBottom: `1px solid ${theme.panelHeaderBorder}` }}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="cadence-pulse-dot w-2 h-2 rounded-full shrink-0"
            style={{ background: theme.brandAccent, color: theme.brandAccent }}
          />
          <h3 className="font-semibold text-sm" style={{ color: theme.panelTitle }}>
            Territory Board
          </h3>
        </div>
        <span className="text-[11px]" style={{ color: theme.emptySub }}>
          {reported.length}/{scope.length} in
        </span>
      </div>

      <div className="p-2 flex flex-col">
        {scope.map((t) => {
          const monthly = monthlyByTerritory.get(t);
          const st = territoryState(monthly, month);
          const c = stateColors(theme, st);
          const active = activeFilter === t;
          return (
            // Two SIBLING buttons (filter + profile) — a nested interactive
            // element inside a <button> is invalid HTML and breaks AT focus.
            <div
              key={t}
              className="flex items-center rounded-lg transition-colors duration-150"
              style={{
                background: active ? theme.brandAccentBg : "transparent",
                border: `1px solid ${active ? theme.brandAccentBorder : "transparent"}`,
              }}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = theme.statCardBg; }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "transparent"; }}
            >
              <button
                aria-pressed={active}
                onClick={() => onFilter(t)}
                className="flex-1 min-w-0 flex items-center gap-2.5 px-2.5 py-2 text-left cursor-pointer"
                title={st === "reviewed" || st === "in_review" ? `Reported ${relTime(monthly!.createdAt)}` : STATE_META[st].label}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${st === "awaiting" ? "cadence-breathe" : ""}`}
                  style={{ background: c.dot }}
                />
                <span className="flex-1 min-w-0 text-xs" style={{ color: theme.panelTitle }}>
                  {t}
                </span>
                <span className="text-[10px] shrink-0" style={{ color: c.text }}>
                  {STATE_META[st].label}
                </span>
              </button>
              <button
                aria-label={`${t} profile`}
                title={`${t} profile`}
                onClick={() => onProfile(t)}
                className="shrink-0 px-2 py-2 opacity-50 hover:opacity-100 transition-opacity cursor-pointer"
                style={{ color: theme.brandAccent }}
              >
                <ArrowUpRight size={12} />
              </button>
            </div>
          );
        })}
      </div>

      {notYet.length > 0 && (
        <div className="px-4 pb-4 pt-1" style={{ borderTop: `1px solid ${theme.panelHeaderBorder}` }}>
          <p className="text-[10px] uppercase tracking-wide mt-2.5 mb-1.5" style={{ color: theme.emptySub }}>
            Not yet submitted · reminder audience
          </p>
          <p className="text-xs leading-relaxed" style={{ color: theme.headerSubtitle }}>
            {notYet.join(" · ")}
          </p>
        </div>
      )}
    </aside>
  );
}

// ─── Own-territory chip (hr who also submit, e.g. Maria Zarco) ───────────────

function OwnTerritoryChip({
  territory,
  monthly,
  receipt,
  onNewUpdate,
}: {
  territory: string;
  monthly: Submission | undefined;
  receipt: ReturnType<typeof useMonthlyClaim>;
  onNewUpdate?: NewUpdateHandler;
}) {
  const { theme } = useTheme();
  if (!monthly && (receipt === "checking" || receipt === "unknown")) return null;
  if (monthly || receipt === "filed") {
    return (
      <div
        className="flex items-center gap-2 rounded-xl px-3 py-2"
        style={{ background: theme.badgeApprovedBg, border: `1px solid ${theme.statCardBorder}` }}
      >
        <CheckCircle2 size={14} style={{ color: theme.badgeApprovedText }} />
        <span className="text-xs" style={{ color: theme.badgeApprovedText }}>
          {monthly ? `${territory} — submitted` : `${territory} — report on file`}
        </span>
      </div>
    );
  }
  return (
    <button
      onClick={() => onNewUpdate?.("monthly_update")}
      className="flex items-center gap-2 rounded-xl px-3 py-2 cursor-pointer"
      style={{ background: theme.brandAccentBg, border: `1px solid ${theme.brandAccentBorder}` }}
    >
      <Plus size={14} style={{ color: theme.brandAccent }} />
      <span className="text-xs" style={{ color: theme.brandAccentText }}>
        {territory} — monthly update due
      </span>
    </button>
  );
}

// ─── Submitter home ──────────────────────────────────────────────────────────

function SubmitterHome({ onNewUpdate }: { onNewUpdate?: NewUpdateHandler }) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { setDrawerOpen } = useUi();
  const { submissions, loading, error } = useSubmissions(appUser);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<"details" | "timeline" | undefined>(undefined);

  const month = currentReportingMonth();
  const territory = appUser?.ownTerritory;

  const monthly = submissions.find(
    (s) => s.type === "monthly_update" && s.reportingMonth === month && (!territory || s.territory === territory)
  );
  // Claim: HR may have filed this territory's monthly on the manager's
  // behalf — invisible in their own-scoped submissions, but the month is
  // covered and the hero must not nag (Council P1 receipt correctness).
  const claim = useMonthlyClaim(territory, month);
  const filedByOther = !monthly && claim === "filed";
  const followUps = submissions.filter(needsReply);
  const history = [...submissions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const selected = submissions.find((s) => s.id === selectedId) ?? null;
  useEffect(() => {
    setDrawerOpen(selected !== null);
    return () => setDrawerOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected !== null]);

  const [year, monthNumber] = month.split("-").map(Number);
  const today = Number(new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone: "America/Los_Angeles" }).format(new Date()));
  const daysLeft = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate() - today;

  if (error)
    return <p role="alert" style={{ color: theme.urgentAlertText }}>We couldn’t load updates. Refresh the page to try again.</p>;
  if (loading)
    return <p className="text-sm" style={{ color: theme.emptySub }}>Loading…</p>;

  return (
    <div className="k-manager flex flex-col gap-5 max-w-3xl">
      {/* Hero: your month */}
      <section
        className="k-month rounded-2xl p-6"
        style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
      >
        <p className="text-[11px] uppercase tracking-widest mb-1.5" style={{ color: theme.brandAccentText }}>
          {territory ?? appUser?.displayName} · {monthLabel(month)}
        </p>
        {monthly ? (
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2
                className="text-xl font-semibold tracking-tight flex items-center gap-2"
                style={{ color: theme.headerTitle, fontFamily: theme.displayFont }}
              >
                <CheckCircle2 size={20} style={{ color: theme.badgeApprovedText }} />
                Monthly update submitted
              </h2>
              <p className="text-sm mt-1.5" style={{ color: theme.headerSubtitle }}>
                Sent {relTime(monthly.createdAt)}. You can check its status or reply to HR below.
              </p>
            </div>
            <StatusBadge status={monthly.status} label={replyLabel(monthly, true)} />
          </div>
        ) : filedByOther ? (
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2
                className="text-xl font-semibold tracking-tight flex items-center gap-2"
                style={{ color: theme.headerTitle, fontFamily: theme.displayFont }}
              >
                <CheckCircle2 size={20} style={{ color: theme.badgeApprovedText }} />
                {monthLabel(month)} report on file
              </h2>
              <p className="text-sm mt-1.5" style={{ color: theme.headerSubtitle }}>
                This month’s report for {territory} has already been filed.
                You can still send a Mid-Month Update or an Urgent Flag.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <h2
                className="text-xl font-semibold tracking-tight"
                style={{ color: theme.headerTitle, fontFamily: theme.displayFont }}
              >
                {claim === "checking" ? "Checking monthly status…"
                  : claim === "unknown" ? "Monthly status unavailable"
                  : `Your ${monthLabel(month)} update is due`}
              </h2>
              <p className="text-sm mt-1.5" style={{ color: theme.headerSubtitle }}>
                {claim === "unknown" ? "We couldn’t verify this month’s report. "
                  : daysLeft === 0 ? "Last day of the cycle." : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left in the cycle.`}{" "}
                Answer six questions. Enter “N/A” where there’s nothing to report.
              </p>
            </div>
            <button
              onClick={() => onNewUpdate?.("monthly_update")}
              className="k-month-action flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium cursor-pointer transition-all duration-150"
              style={{ background: theme.ctaBg, border: `1px solid ${theme.ctaBorder}`, color: theme.ctaText }}
            >
              <Plus size={15} />
              Monthly update
            </button>
          </div>
        )}
        {/* The other two direct actions (K1 contract) — always available */}
        <div className="flex items-center gap-1.5 mt-4 flex-wrap">
          <DirectAction label="Mid-Month Update" icon={<Send size={12} />} onClick={() => onNewUpdate?.("mid_month")} />
          <DirectAction label="Urgent Flag" icon={<Zap size={12} />} urgent onClick={() => onNewUpdate?.("urgent_flag")} />
        </div>
      </section>

      {/* Open follow-ups aimed at them */}
      {followUps.length > 0 && (
        <section
          className="rounded-2xl"
          style={{ background: theme.panelBg, border: `1px solid ${theme.brandAccentBorder}`, boxShadow: theme.panelShadow }}
        >
          <div className="px-5 py-3.5" style={{ borderBottom: `1px solid ${theme.panelHeaderBorder}` }}>
            <h3 className="font-semibold text-sm flex items-center gap-2" style={{ color: theme.panelTitle }}>
              <RefreshCw size={13} style={{ color: theme.brandAccent }} />
              HR asked a follow-up
            </h3>
          </div>
          <div className="p-2.5 flex flex-col gap-0.5">
            {followUps.map((s) => (
              <QueueRow
                key={s.id}
                s={s}
                selected={s.id === selectedId}
                showFlags={false}
                onClick={() => {
                  // Follow-ups land on the Timeline tab, where the reply composer is.
                  setDrawerTab("timeline");
                  setSelectedId(s.id === selectedId ? null : s.id);
                }}
              />
            ))}
          </div>
        </section>
      )}

      {/* History */}
      <section
        className="rounded-2xl"
        style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
      >
        <div className="px-5 py-3.5" style={{ borderBottom: `1px solid ${theme.panelHeaderBorder}` }}>
          <h3 className="font-semibold text-sm" style={{ color: theme.panelTitle }}>
            Your submissions
          </h3>
        </div>
        <div className="p-2.5 flex flex-col gap-0.5">
          {history.length === 0 ? (
            <p className="py-8 text-center text-sm" style={{ color: theme.emptySub }}>
              Nothing yet — your first update will show up here.
            </p>
          ) : (
            history.map((s) => (
              <QueueRow
                key={s.id}
                s={s}
                selected={s.id === selectedId}
                showFlags={false}
                onClick={() => {
                  setDrawerTab(undefined);
                  setSelectedId(s.id === selectedId ? null : s.id);
                }}
              />
            ))
          )}
        </div>
      </section>

      {selected && (
        <SubmissionDrawer submission={selected} initialTab={drawerTab} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}

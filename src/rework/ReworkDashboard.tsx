import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../lib/auth";
import { useTheme } from "../theme/ThemeContext";
import { useNav } from "../lib/navigation";
import { useUi } from "../lib/ui";
import {
  deriveTitle,
  monthLabel,
  TYPE_LABELS,
  useSubmissions,
} from "../lib/submissions";
import { currentReportingMonth } from "../forms/registry";
import { TERRITORIES } from "../lib/constants";
import { statusMeta, relTime, isLiveUrgent } from "../lib/status";
import type { Submission } from "../types/models";
import type { ThemeTokens } from "../theme/themes";
import StatusBadge from "../components/feed/StatusBadge";
import StatCard from "../components/ui/StatCard";
import SubmissionDrawer from "../components/drawer/SubmissionDrawer";
import {
  attentionFlags,
  bucketize,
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

/** DASHBOARD-REWORK.md R2–R6: stat row, type tiles, tabbed Review Queue,
 *  Territory Board, submitter home. Behind the per-user dashboardRework flag. */
export default function ReworkDashboard({ onNewUpdate }: { onNewUpdate?: () => void }) {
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
  const flags = showFlags ? attentionFlags(s) : [];
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors duration-150 cursor-pointer"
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
        <StatusBadge status={s.status} />
        <span className="text-[11px] w-14 text-right shrink-0" style={{ color: theme.emptySub }}>
          {relTime(s.updatedAt)}
        </span>
      </div>
    </button>
  );
}

// ─── Review dashboard (admin / executive / hr) ───────────────────────────────

type QueueTab = "attention" | "fresh" | "updates";

function ReviewDashboard({ onNewUpdate }: { onNewUpdate?: () => void }) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { setPage } = useNav();
  const { setDrawerOpen } = useUi();
  const { submissions, loading } = useSubmissions(appUser);

  const [tab, setTab] = useState<QueueTab>("attention");
  const [territoryFilter, setTerritoryFilter] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const month = currentReportingMonth();

  const scopeTerritories = useMemo<string[]>(() => {
    if (!appUser) return [];
    if (appUser.role === "hr") {
      const set = new Set(appUser.territories);
      if (appUser.ownTerritory) set.add(appUser.ownTerritory);
      return TERRITORIES.filter((t) => set.has(t));
    }
    return [...TERRITORIES];
  }, [appUser]);

  const inMonth = useMemo(
    () => submissions.filter((s) => s.reportingMonth === month),
    [submissions, month]
  );

  const buckets = useMemo(() => bucketize(submissions), [submissions]);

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
  const awaitingReview = inMonth.filter((s) => s.status === "pending").length;
  const urgentCount = submissions.filter(isLiveUrgent).length;
  const followUpCount = submissions.filter((s) => s.status === "follow_up").length;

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
            monthly={monthlyByTerritory.get(appUser.ownTerritory)}
            onNewUpdate={onNewUpdate}
          />
        )}
      </div>

      {/* Stat row */}
      <div className="flex gap-3 flex-wrap">
        <StatCard
          icon={Inbox}
          iconBg={theme.brandAccentBg}
          iconColor={theme.brandAccent}
          value={inMonth.length}
          label="Submissions this month"
          context={monthLabel(month)}
          onClick={() => setPage("submissions")}
        />
        <StatCard
          icon={CalendarClock}
          iconBg={theme.badgePendingBg}
          iconColor={theme.badgePendingText}
          value={awaitingReview}
          label="Awaiting review"
          context="needs a first look"
          onClick={() => setPage("submissions", { status: "pending" })}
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
              onClick={() => setPage("submissions", { type: t })}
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
          className="flex-1 min-w-0 w-full rounded-2xl"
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
            <div className="flex gap-1.5">
              {tabs.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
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
                  onClick={() => setSelectedId(s.id === selectedId ? null : s.id)}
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
          onFilter={(t) => setTerritoryFilter((cur) => (cur === t ? null : t))}
          onProfile={(t) => setPage("territory", { t })}
        />
      </div>

      {selected && (
        <SubmissionDrawer submission={selected} onClose={() => setSelectedId(null)} />
      )}
    </div>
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
      className="w-full lg:w-[272px] shrink-0 rounded-2xl"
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
            <button
              key={t}
              onClick={() => onFilter(t)}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left cursor-pointer transition-colors duration-150"
              style={{
                background: active ? theme.brandAccentBg : "transparent",
                border: `1px solid ${active ? theme.brandAccentBorder : "transparent"}`,
              }}
              onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = theme.statCardBg; }}
              onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "transparent"; }}
              title={st === "reviewed" || st === "in_review" ? `Reported ${relTime(monthly!.createdAt)}` : STATE_META[st].label}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${st === "awaiting" ? "cadence-breathe" : ""}`}
                style={{ background: c.dot }}
              />
              <span className="flex-1 min-w-0 text-xs truncate" style={{ color: theme.panelTitle }}>
                {t}
              </span>
              <span className="text-[10px] shrink-0" style={{ color: c.text }}>
                {STATE_META[st].label}
              </span>
              <span
                role="button"
                title={`${t} profile`}
                onClick={(e) => { e.stopPropagation(); onProfile(t); }}
                className="shrink-0 opacity-50 hover:opacity-100 transition-opacity"
                style={{ color: theme.brandAccent }}
              >
                <ArrowUpRight size={12} />
              </span>
            </button>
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
  onNewUpdate,
}: {
  territory: string;
  monthly: Submission | undefined;
  onNewUpdate?: () => void;
}) {
  const { theme } = useTheme();
  if (monthly) {
    return (
      <div
        className="flex items-center gap-2 rounded-xl px-3 py-2"
        style={{ background: theme.badgeApprovedBg, border: `1px solid ${theme.statCardBorder}` }}
      >
        <CheckCircle2 size={14} style={{ color: theme.badgeApprovedText }} />
        <span className="text-xs" style={{ color: theme.badgeApprovedText }}>
          {territory} — submitted
        </span>
      </div>
    );
  }
  return (
    <button
      onClick={onNewUpdate}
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

function SubmitterHome({ onNewUpdate }: { onNewUpdate?: () => void }) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { setDrawerOpen } = useUi();
  const { submissions, loading } = useSubmissions(appUser);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const month = currentReportingMonth();
  const territory = appUser?.ownTerritory;

  const monthly = submissions.find(
    (s) => s.type === "monthly_update" && s.reportingMonth === month
  );
  const followUps = submissions.filter((s) => s.status === "follow_up");
  const history = [...submissions].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const selected = submissions.find((s) => s.id === selectedId) ?? null;
  useEffect(() => {
    setDrawerOpen(selected !== null);
    return () => setDrawerOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected !== null]);

  const endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);
  const daysLeft = Math.max(0, Math.ceil((endOfMonth.getTime() - Date.now()) / 86_400_000));

  if (loading)
    return <p className="text-sm" style={{ color: theme.emptySub }}>Loading…</p>;

  return (
    <div className="flex flex-col gap-5 max-w-3xl">
      {/* Hero: your month */}
      <section
        className="rounded-2xl p-6"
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
                Sent {relTime(monthly.createdAt)} — HR has it. You'll get an email if
                anything needs a follow-up.
              </p>
            </div>
            <StatusBadge status={monthly.status} />
          </div>
        ) : (
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <h2
                className="text-xl font-semibold tracking-tight"
                style={{ color: theme.headerTitle, fontFamily: theme.displayFont }}
              >
                Your {monthLabel(month)} update is due
              </h2>
              <p className="text-sm mt-1.5" style={{ color: theme.headerSubtitle }}>
                {daysLeft === 0 ? "Last day of the cycle." : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left in the cycle.`}{" "}
                Six questions — "N/A" is a fine answer when there's nothing to report.
              </p>
            </div>
            <button
              onClick={onNewUpdate}
              className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium cursor-pointer transition-all duration-150"
              style={{ background: theme.ctaBg, border: `1px solid ${theme.ctaBorder}`, color: theme.ctaText }}
            >
              <Plus size={15} />
              New Update
            </button>
          </div>
        )}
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
                onClick={() => setSelectedId(s.id === selectedId ? null : s.id)}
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
                onClick={() => setSelectedId(s.id === selectedId ? null : s.id)}
              />
            ))
          )}
        </div>
      </section>

      {selected && (
        <SubmissionDrawer submission={selected} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}

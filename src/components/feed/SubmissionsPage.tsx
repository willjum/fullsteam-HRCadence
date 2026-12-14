import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../lib/auth";
import { useTheme } from "../../theme/ThemeContext";
import { useNav } from "../../lib/navigation";
import { useUi } from "../../lib/ui";
import { Status, STATUSES, STATUS_LABELS } from "../../lib/constants";
import { monthLabel, TYPE_LABELS, useSubmissions } from "../../lib/submissions";
import { isLiveUrgent } from "../../lib/status";
import { reviewable } from "../../rework/queue";
import { needsReply } from "../../lib/ticket";
import type { Submission } from "../../types/models";
import SubmissionCard from "./SubmissionCard";
import SubmissionDrawer from "../drawer/SubmissionDrawer";
import StatCard from "../ui/StatCard";
import { AlertTriangle, CheckCircle2, Inbox, RefreshCw } from "lucide-react";

type StatusFilter = Status | "all";

function isStatus(v: string | undefined): v is Status {
  return STATUSES.includes(v as Status);
}

export default function SubmissionsPage({ deferTicket }: { deferTicket: boolean }) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { params, setPage } = useNav();
  const { setDrawerOpen } = useUi();
  const { submissions, loading, error } = useSubmissions(appUser);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    isStatus(params.status) ? params.status : "all"
  );
  const [urgentOnly, setUrgentOnly] = useState(params.urgent === "1");
  const [replyOnly, setReplyOnly] = useState(params.reply === "needed");
  const [monthFilter, setMonthFilter] = useState(params.month ?? "all");
  const [territoryFilter, setTerritoryFilter] = useState("all");
  const isType = (v: string | undefined): v is "monthly_update" | "mid_month" | "urgent_flag" =>
    v === "monthly_update" || v === "mid_month" || v === "urgent_flag";
  const [typeFilter, setTypeFilter] = useState<string>(isType(params.type) ? params.type : "all");
  const q = params.q?.trim().toLowerCase() ?? "";
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<"details" | "timeline" | undefined>(undefined);

  // K1 scope param (Council contract): "review" = only records the viewer can
  // act on and didn't submit (dashboard review cards land here, so the count
  // the card promised is exactly what opens); "own" = the viewer's personal
  // submissions. No scope = the classic visibility-scoped browse feed.
  const isScope = (v: string | undefined): v is "review" | "own" => v === "review" || v === "own";
  const [scope, setScope] = useState<"review" | "own" | null>(isScope(params.scope) ? params.scope : null);

  // Stat cards / dashboard deep-links can re-target the filters while mounted.
  useEffect(() => {
    setStatusFilter(isStatus(params.status) ? params.status : "all");
    setUrgentOnly(params.urgent === "1");
    setReplyOnly(params.reply === "needed");
    setTypeFilter(isType(params.type) ? params.type : "all");
    setScope(isScope(params.scope) ? params.scope : null);
    // Deep-links fully re-target the view: a link WITHOUT month/territory
    // must clear a stale local pick, same as status/urgent/type/q above.
    setMonthFilter(params.month ?? "all");
    setTerritoryFilter("all");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const months = useMemo(
    () => [...new Set(submissions.map(s => s.reportingMonth).concat(monthFilter === "all" ? [] : [monthFilter]))].sort().reverse(),
    [submissions, monthFilter]
  );
  const territories = useMemo(
    () => [...new Set(submissions.map((s) => s.territory))].sort(),
    [submissions]
  );

  // Scope narrows the pool BEFORE the filters, and the stat counters read the
  // same pool — every number on the page agrees with the list below it.
  // scope=review + pending excludes imported (legacy history is triaged on
  // the dashboard, not counted as live review work); imported URGENT stays —
  // open urgency is actionable whatever its origin (D2).
  const pool = submissions.filter((s) => {
    if (scope === "review") return reviewable(appUser, s);
    if (scope === "own") return appUser !== null && s.submittedBy === appUser.email;
    return true;
  });

  // Counts and rows share every non-status filter. Switching cards replaces
  // the previous status/urgency choice, so "Resolved" cannot retain "Urgent".
  const matching = pool.filter(s =>
    (monthFilter === "all" || s.reportingMonth === monthFilter) &&
    (territoryFilter === "all" || s.territory === territoryFilter) &&
    (typeFilter === "all" || s.type === typeFilter) &&
    (!q || [s.territory, s.submitterName, s.reportingMonth, s.aiSummary ?? ""]
      .join(" ").toLowerCase().includes(q))
  );
  const filtered = matching.filter(s =>
    (!replyOnly || (s.submittedBy === appUser?.email && needsReply(s))) &&
    !(scope === "review" && statusFilter === "pending" && s.imported && !urgentOnly) &&
    (statusFilter === "all" || s.status === statusFilter) &&
    (!urgentOnly || isLiveUrgent(s))
  );

  function chooseStatus(next: StatusFilter, urgent = false) {
    setReplyOnly(false);
    setStatusFilter(next);
    setUrgentOnly(urgent);
  }

  const selected = submissions.find((s) => s.id === selectedId) ?? null;

  // ?submission=<id> deep link (notification emails) → open the drawer
  // directly. Consume the param once so closing the drawer sticks even while
  // live snapshots keep arriving.
  const consumedDeepLink = useRef<string | null>(null);
  useEffect(() => {
    // A native dialog can take focus even above an inert background. Load
    // the feed during the intro, then consume the link on the first clear frame.
    if (deferTicket) return;
    if (!params.submission) {
      consumedDeepLink.current = null;
      return;
    }
    if (
      consumedDeepLink.current !== params.submission &&
      submissions.some((s) => s.id === params.submission)
    ) {
      consumedDeepLink.current = params.submission;
      // ?tab=timeline (notification "Reply in Kalends" links) lands the
      // deep-linked drawer on the Timeline tab, where the composer is.
      setDrawerTab(params.tab === "timeline" ? "timeline" : undefined);
      setSelectedId(params.submission);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deferTicket, params.submission, params.tab, submissions]);

  // Sidebar auto-collapses while the drawer is open (Purchasing behavior)
  useEffect(() => {
    setDrawerOpen(selected !== null);
    return () => setDrawerOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected !== null]);

  const personal = scope === "own" || appUser?.role === "submitter";
  const caughtUp = replyOnly && !submissions.some(s => s.submittedBy === appUser?.email && needsReply(s));
  const counters = {
    total: matching.length,
    urgent: matching.filter(isLiveUrgent).length,
    followUps: matching.filter((s) => s.status === "follow_up").length,
    resolved: matching.filter((s) => s.status === "resolved").length,
  };

  const selectStyle = {
    background: theme.selectBg,
    border: `1px solid ${theme.selectBorder}`,
    color: theme.selectColor,
  };

  if (loading)
    return <p className="text-sm" style={{ color: theme.emptySub }}>Loading submissions…</p>;
  if (error)
    return <p role="alert" style={{ color: theme.urgentAlertText }}>We couldn’t load submissions. Refresh the page to try again.</p>;

  return (
    <div className="k-feed flex flex-col gap-5" data-personal={personal || undefined}>
      {q && (
        <button className="self-start flex gap-2 text-sm rounded-lg px-3 py-2"
          style={{ background: theme.brandAccentBg, color: theme.brandAccentText }}
          aria-label="Clear search" onClick={() => setPage("submissions")}>
          Search results for “{params.q}” ×
        </button>
      )}
      {params.submission && !submissions.some(s => s.id === params.submission) && (
        <p role="status" style={{ color: theme.headerSubtitle }}>This update is unavailable for this account.</p>
      )}
      {/* Stat cards (clickable → filtered views) */}
      <div className="flex gap-3 flex-wrap">
        <StatCard
          icon={Inbox}
          iconBg={theme.badgeCompletedBg}
          iconColor={theme.badgeCompletedText}
          value={counters.total}
          label="Total Submissions"
          context={monthFilter === "all" ? "all months" : monthLabel(monthFilter)}
          active={statusFilter === "all" && !urgentOnly}
          onClick={() => chooseStatus("all")}
        />
        <StatCard
          icon={AlertTriangle}
          iconBg={theme.badgeRejectedBg}
          iconColor={theme.badgeRejectedText}
          value={counters.urgent}
          label="Urgent"
          context="unresolved"
          active={urgentOnly && statusFilter === "all"}
          onClick={() => chooseStatus("all", true)}
        />
        <StatCard
          icon={RefreshCw}
          iconBg={theme.badgeShippingBg}
          iconColor={theme.badgeShippingText}
          value={counters.followUps}
          label="Open Follow-Ups"
          context="open conversations"
          active={statusFilter === "follow_up" && !urgentOnly && !replyOnly}
          onClick={() => chooseStatus("follow_up")}
        />
        <StatCard
          icon={CheckCircle2}
          iconBg={theme.badgeApprovedBg}
          iconColor={theme.badgeApprovedText}
          value={counters.resolved}
          label="Resolved"
          context="closed out"
          active={statusFilter === "resolved"}
          onClick={() => chooseStatus("resolved")}
        />
      </div>

      {/* Filters */}
      <div className="k-filters flex items-center gap-2 flex-wrap">
        {replyOnly && (
          <button className="rounded-full px-3 py-1.5 text-sm"
            style={{ background: theme.brandAccentBg, color: theme.brandAccentText }}
            onClick={() => setReplyOnly(false)} aria-label="Show all open follow-ups">Needs my reply ×</button>
        )}
        {scope && appUser?.role !== "submitter" && (
          <button
            onClick={() => { setScope(null); setReplyOnly(false); }}
            className="flex items-center gap-1.5 text-sm rounded-full px-3 py-1.5 cursor-pointer"
            style={{ background: theme.brandAccentBg, border: `1px solid ${theme.brandAccentBorder}`, color: theme.brandAccentText }}
            title="Clear scope — show the full feed"
          >
            {scope === "review" ? "Review scope" : "My submissions"} ×
          </button>
        )}
        {(["all", ...STATUSES] as StatusFilter[]).map((st) => (
          <button
            key={st}
            aria-pressed={statusFilter === st && !(urgentOnly && st === "all")}
            onClick={() => chooseStatus(st, urgentOnly && st !== "all" && st !== "resolved")}
            className="text-sm rounded-full px-3 py-1.5 cursor-pointer"
            style={
              statusFilter === st && !(urgentOnly && st === "all")
                ? { background: theme.filterBtnActiveBg, border: `1px solid ${theme.filterBtnActiveBorder}`, color: theme.filterBtnActiveText }
                : { background: theme.filterBtnBg, border: `1px solid ${theme.filterBtnBorder}`, color: theme.filterBtnText }
            }
          >
            {st === "all" ? "All" : STATUS_LABELS[st]}
          </button>
        ))}
        <button
          aria-pressed={urgentOnly}
          onClick={() => chooseStatus(statusFilter === "resolved" ? "all" : statusFilter, !urgentOnly)}
          className="flex items-center gap-1.5 text-sm rounded-full px-3 py-1.5 cursor-pointer"
          style={
            urgentOnly
              ? { background: theme.urgentAlertBg, border: `1px solid ${theme.urgentAlertBorder}`, color: theme.urgentAlertText }
              : { background: theme.filterBtnBg, border: `1px solid ${theme.filterBtnBorder}`, color: theme.filterBtnText }
          }
        >
          <AlertTriangle size={12} /> Urgent only
        </button>
        <div className="k-filter-divider w-px h-6 mx-1" style={{ background: theme.filterDivider }} />
        <select aria-label="Filter by month" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className="text-sm rounded-lg px-2 py-1.5 cursor-pointer" style={selectStyle}>
          <option value="all">All months</option>
          {months.map((m) => (
            <option key={m} value={m}>{monthLabel(m)}</option>
          ))}
        </select>
        <select hidden={personal && territories.length < 2} aria-label="Filter by territory" value={territoryFilter} onChange={(e) => setTerritoryFilter(e.target.value)} className="text-sm rounded-lg px-2 py-1.5 cursor-pointer" style={selectStyle}>
          <option value="all">All territories</option>
          {territories.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select aria-label="Filter by update type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="text-sm rounded-lg px-2 py-1.5 cursor-pointer" style={selectStyle}>
          <option value="all">All types</option>
          {Object.entries(TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {/* Feed */}
      {filtered.length === 0 ? (
        <div
          className="rounded-2xl p-10 flex flex-col items-center text-center gap-3"
          style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
        >
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ background: theme.emptyIconBg, border: `1px solid ${theme.emptyIconBorder}` }}
          >
            <Inbox size={20} style={{ color: theme.emptySub }} />
          </div>
          <h2 className="font-semibold" style={{ color: theme.emptyTitle }}>
            {caughtUp
              ? "You’re caught up" : submissions.length === 0 ? "No submissions yet" : "Nothing matches these filters"}
          </h2>
          <p className="text-sm max-w-sm" style={{ color: theme.emptySub }}>
            {caughtUp
              ? "No updates need your reply. Choose All to see your history."
              : submissions.length === 0
              ? personal ? "Use New Update to submit your first report." : "Updates will appear here as territory managers submit them."
              : "Try clearing a filter."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3" aria-label="Matching updates">
          {filtered.map((s: Submission) => (
            <SubmissionCard
              key={s.id}
              submission={s}
              selected={s.id === selectedId}
              onClick={() => {
                // ?tab=timeline (shell "personal follow-ups" link) means the
                // user came here to reply — open every card on the composer.
                setDrawerTab(replyOnly && params.tab === "timeline" ? "timeline" : undefined);
                setSelectedId(s.id);
              }}
            />
          ))}
        </div>
      )}

      {selected && (
        <SubmissionDrawer submission={selected} initialTab={drawerTab} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}

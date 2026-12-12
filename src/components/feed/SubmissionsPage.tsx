import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../lib/auth";
import { useTheme } from "../../theme/ThemeContext";
import { useNav } from "../../lib/navigation";
import { useUi } from "../../lib/ui";
import { Status, STATUSES, STATUS_LABELS } from "../../lib/constants";
import { monthLabel, TYPE_LABELS, useSubmissions } from "../../lib/submissions";
import { isLiveUrgent } from "../../lib/status";
import type { Submission } from "../../types/models";
import SubmissionCard from "./SubmissionCard";
import SubmissionDrawer from "../drawer/SubmissionDrawer";
import StatCard from "../ui/StatCard";
import { AlertTriangle, CheckCircle2, Inbox, RefreshCw } from "lucide-react";

type StatusFilter = Status | "all";

function isStatus(v: string | undefined): v is Status {
  return STATUSES.includes(v as Status);
}

export default function SubmissionsPage() {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { params } = useNav();
  const { setDrawerOpen } = useUi();
  const { submissions, loading, error } = useSubmissions(appUser);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    isStatus(params.status) ? params.status : "all"
  );
  const [urgentOnly, setUrgentOnly] = useState(params.urgent === "1");
  const [monthFilter, setMonthFilter] = useState("all");
  const [territoryFilter, setTerritoryFilter] = useState("all");
  const isType = (v: string | undefined): v is "monthly_update" | "mid_month" | "urgent_flag" =>
    v === "monthly_update" || v === "mid_month" || v === "urgent_flag";
  const [typeFilter, setTypeFilter] = useState<string>(isType(params.type) ? params.type : "all");
  const [q, setQ] = useState<string>(params.q ?? "");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Stat cards / dashboard deep-links can re-target the filters while mounted.
  useEffect(() => {
    setStatusFilter(isStatus(params.status) ? params.status : "all");
    setUrgentOnly(params.urgent === "1");
    setTypeFilter(isType(params.type) ? params.type : "all");
    setQ(params.q ?? "");
  }, [params]);

  const months = useMemo(
    () => [...new Set(submissions.map((s) => s.reportingMonth))].sort().reverse(),
    [submissions]
  );
  const territories = useMemo(
    () => [...new Set(submissions.map((s) => s.territory))].sort(),
    [submissions]
  );

  const filtered = submissions.filter(
    (s) =>
      (statusFilter === "all" || s.status === statusFilter) &&
      (!urgentOnly || isLiveUrgent(s)) &&
      (monthFilter === "all" || s.reportingMonth === monthFilter) &&
      (territoryFilter === "all" || s.territory === territoryFilter) &&
      (typeFilter === "all" || s.type === typeFilter) &&
      (q.trim() === "" ||
        [s.territory, s.submitterName, s.reportingMonth, s.aiSummary ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()))
  );

  const selected = submissions.find((s) => s.id === selectedId) ?? null;

  // ?submission=<id> deep link (notification emails) → open the drawer
  // directly. Consume the param once so closing the drawer sticks even while
  // live snapshots keep arriving.
  const consumedDeepLink = useRef<string | null>(null);
  useEffect(() => {
    if (
      params.submission &&
      consumedDeepLink.current !== params.submission &&
      submissions.some((s) => s.id === params.submission)
    ) {
      consumedDeepLink.current = params.submission;
      setSelectedId(params.submission);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.submission, submissions.length]);

  // Sidebar auto-collapses while the drawer is open (Purchasing behavior)
  useEffect(() => {
    setDrawerOpen(selected !== null);
    return () => setDrawerOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected !== null]);

  const counters = {
    total: submissions.length,
    urgent: submissions.filter(isLiveUrgent).length,
    followUps: submissions.filter((s) => s.status === "follow_up").length,
    resolved: submissions.filter((s) => s.status === "resolved").length,
  };

  const selectStyle = {
    background: theme.selectBg,
    border: `1px solid ${theme.selectBorder}`,
    color: theme.selectColor,
  };

  if (loading)
    return <p className="text-sm" style={{ color: theme.emptySub }}>Loading submissions…</p>;
  if (error)
    return <p className="text-sm" style={{ color: theme.urgentAlertText }}>Couldn't load submissions: {error}</p>;

  return (
    <div className="flex flex-col gap-5">
      {/* Stat cards (clickable → filtered views) */}
      <div className="flex gap-3 flex-wrap">
        <StatCard
          icon={Inbox}
          iconBg={theme.badgeCompletedBg}
          iconColor={theme.badgeCompletedText}
          value={counters.total}
          label="Total Submissions"
          context="all months"
          active={statusFilter === "all" && !urgentOnly}
          onClick={() => {
            setStatusFilter("all");
            setUrgentOnly(false);
          }}
        />
        <StatCard
          icon={AlertTriangle}
          iconBg={theme.badgeRejectedBg}
          iconColor={theme.badgeRejectedText}
          value={counters.urgent}
          label="Urgent"
          context="needs review"
          active={urgentOnly}
          onClick={() => setUrgentOnly((v) => !v)}
        />
        <StatCard
          icon={RefreshCw}
          iconBg={theme.badgeShippingBg}
          iconColor={theme.badgeShippingText}
          value={counters.followUps}
          label="Open Follow-Ups"
          context="awaiting HR"
          active={statusFilter === "follow_up"}
          onClick={() => setStatusFilter("follow_up")}
        />
        <StatCard
          icon={CheckCircle2}
          iconBg={theme.badgeApprovedBg}
          iconColor={theme.badgeApprovedText}
          value={counters.resolved}
          label="Resolved"
          context="closed out"
          active={statusFilter === "resolved"}
          onClick={() => setStatusFilter("resolved")}
        />
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        {(["all", ...STATUSES] as StatusFilter[]).map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className="text-sm rounded-full px-3 py-1.5 cursor-pointer"
            style={
              statusFilter === st
                ? { background: theme.filterBtnActiveBg, border: `1px solid ${theme.filterBtnActiveBorder}`, color: theme.filterBtnActiveText }
                : { background: theme.filterBtnBg, border: `1px solid ${theme.filterBtnBorder}`, color: theme.filterBtnText }
            }
          >
            {st === "all" ? "All" : STATUS_LABELS[st]}
          </button>
        ))}
        <button
          onClick={() => setUrgentOnly((v) => !v)}
          className="flex items-center gap-1.5 text-sm rounded-full px-3 py-1.5 cursor-pointer"
          style={
            urgentOnly
              ? { background: theme.urgentAlertBg, border: `1px solid ${theme.urgentAlertBorder}`, color: theme.urgentAlertText }
              : { background: theme.filterBtnBg, border: `1px solid ${theme.filterBtnBorder}`, color: theme.filterBtnText }
          }
        >
          <AlertTriangle size={12} /> Urgent First
        </button>
        <div className="w-px h-6 mx-1" style={{ background: theme.filterDivider }} />
        <select value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)} className="text-sm rounded-lg px-2 py-1.5 cursor-pointer" style={selectStyle}>
          <option value="all">All months</option>
          {months.map((m) => (
            <option key={m} value={m}>{monthLabel(m)}</option>
          ))}
        </select>
        <select value={territoryFilter} onChange={(e) => setTerritoryFilter(e.target.value)} className="text-sm rounded-lg px-2 py-1.5 cursor-pointer" style={selectStyle}>
          <option value="all">All territories</option>
          {territories.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="text-sm rounded-lg px-2 py-1.5 cursor-pointer" style={selectStyle}>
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
            {submissions.length === 0 ? "No submissions yet" : "Nothing matches these filters"}
          </h2>
          <p className="text-sm max-w-sm" style={{ color: theme.emptySub }}>
            {submissions.length === 0
              ? "Updates will appear here as territory managers submit them."
              : "Try clearing a filter."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((s: Submission) => (
            <SubmissionCard
              key={s.id}
              submission={s}
              selected={s.id === selectedId}
              onClick={() => setSelectedId(s.id)}
            />
          ))}
        </div>
      )}

      {selected && (
        <SubmissionDrawer submission={selected} onClose={() => setSelectedId(null)} />
      )}
    </div>
  );
}

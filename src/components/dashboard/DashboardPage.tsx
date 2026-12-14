import { useMemo } from "react";
import { useAuth } from "../../lib/auth";
import { useTheme } from "../../theme/ThemeContext";
import { useNav } from "../../lib/navigation";
import { monthLabel, deriveTitle, TYPE_LABELS, useReportedTerritories, useSubmissions } from "../../lib/submissions";
import { currentReportingMonth } from "../../forms/registry";
import { TERRITORIES } from "../../lib/constants";
import StatusBadge from "../feed/StatusBadge";
import { isLiveUrgent } from "../../lib/status";
import { replyLabel } from "../../lib/ticket";
import StatCard from "../ui/StatCard";
import {
  AlertTriangle,
  ArrowRight,
  Inbox,
  Map,
  RefreshCw,
} from "lucide-react";

export default function DashboardPage() {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { setPage } = useNav();
  const { submissions, loading, error } = useSubmissions(appUser);

  const month = currentReportingMonth();
  const inMonth = submissions.filter((s) => s.reportingMonth === month);

  const scopeCount = useMemo(() => {
    if (!appUser) return 0;
    if (appUser.role === "admin" || appUser.role === "executive") return TERRITORIES.length;
    if (appUser.role === "hr") {
      const set = new Set(appUser.territories);
      if (appUser.ownTerritory) set.add(appUser.ownTerritory);
      return set.size;
    }
    return 1;
  }, [appUser]);

  const { active, uncertain } = useReportedTerritories(appUser, month, submissions);
  const urgentCount = submissions.filter(isLiveUrgent).length;
  const followUpCount = submissions.filter((s) => s.status === "follow_up").length;

  const needsAttention = submissions
    .filter((s) => s.status === "pending" || s.status === "follow_up" || isLiveUrgent(s))
    .slice(0, 6);

  if (error)
    return <p role="alert" style={{ color: theme.urgentAlertText }}>We couldn’t load updates. Refresh the page to try again.</p>;
  if (loading)
    return <p className="text-sm" style={{ color: theme.emptySub }}>Loading…</p>;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="text-lg font-semibold tracking-tight" style={{ color: theme.headerTitle }}>
          Welcome back, {appUser?.displayName.split(" ")[0]}
        </h2>
        <p className="text-sm" style={{ color: theme.headerSubtitle }}>
          Here's where {monthLabel(month)} stands.
        </p>
      </div>

      <div className="flex gap-3 flex-wrap">
        <StatCard
          icon={Inbox}
          iconBg={theme.badgeCompletedBg}
          iconColor={theme.badgeCompletedText}
          value={inMonth.length}
          label="Submissions"
          context={monthLabel(month)}
          onClick={() => setPage("submissions", { month })}
        />
        <StatCard
          icon={Map}
          iconBg={theme.badgeTravelBg}
          iconColor={theme.badgeTravelText}
          value={uncertain ? "—" : `${active.size}/${scopeCount}`}
          label="Territories Active"
          context="full monthly received"
          onClick={() => setPage("analytics")}
        />
        <StatCard
          icon={AlertTriangle}
          iconBg={theme.badgeRejectedBg}
          iconColor={theme.badgeRejectedText}
          value={urgentCount}
          label="Urgent"
          context="unresolved"
          onClick={() => setPage("submissions", { urgent: "1" })}
        />
        <StatCard
          icon={RefreshCw}
          iconBg={theme.badgeShippingBg}
          iconColor={theme.badgeShippingText}
          value={followUpCount}
          label="Open Follow-Ups"
          context="open conversations"
          onClick={() => setPage("submissions", { status: "follow_up" })}
        />
      </div>

      <section
        className="rounded-2xl"
        style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
      >
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: `1px solid ${theme.panelHeaderBorder}` }}
        >
          <h3 className="font-semibold text-sm" style={{ color: theme.panelTitle }}>
            Needs attention
          </h3>
          <button
            onClick={() => setPage("submissions")}
            className="flex items-center gap-1 text-xs cursor-pointer"
            style={{ color: theme.portalLinkColor }}
          >
            View all <ArrowRight size={12} />
          </button>
        </div>
        <div className="p-3">
          {needsAttention.length === 0 ? (
            <div className="flex items-center gap-3 p-4 text-sm" style={{ color: theme.emptySub }}>
              <Inbox size={16} /> Nothing waiting on HR right now.
            </div>
          ) : (
            needsAttention.map((s) => (
              <button
                key={s.id}
                onClick={() => setPage("submissions", { submission: s.id })}
                className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 cursor-pointer text-left"
                style={{ background: "transparent" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = theme.rowHoverBg)}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium" style={{ color: theme.rowTitle }}>
                    {deriveTitle(s)}
                  </div>
                  <div className="text-xs" style={{ color: theme.rowRequester }}>
                    {s.submitterName} · {TYPE_LABELS[s.type]}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isLiveUrgent(s) && <AlertTriangle size={14} style={{ color: theme.urgentAlertIconColor }} />}
                  <StatusBadge status={s.status} label={replyLabel(s, s.submittedBy === appUser?.email)} />
                </div>
              </button>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

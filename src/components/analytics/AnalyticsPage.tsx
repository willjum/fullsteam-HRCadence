import { useMemo } from "react";
import { useViewState } from "../../lib/workspace";
import { useAuth } from "../../lib/auth";
import { useTheme } from "../../theme/ThemeContext";
import { FLAG_LABELS, TERRITORIES } from "../../lib/constants";
import { monthLabel, useReportedTerritories, useSubmissions } from "../../lib/submissions";
import { currentReportingMonth } from "../../forms/registry";
import type { Submission } from "../../types/models";
import StatCard from "../ui/StatCard";
import AnalyticsWorkspace from "./AnalyticsWorkspace";
import { AlertTriangle, CalendarClock, CheckCircle2, Inbox, Map as MapIcon, Send } from "lucide-react";

const FLAG_KEYS = Object.keys(FLAG_LABELS);

function Panel({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  const { theme } = useTheme();
  return (
    <section
      className="min-w-0 rounded-2xl"
      style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
    >
      <div className="px-5 py-4" style={{ borderBottom: `1px solid ${theme.panelHeaderBorder}` }}>
        <h2 className="font-semibold text-sm" style={{ color: theme.panelTitle }}>{title}</h2>
        {sub && <p className="text-xs mt-0.5" style={{ color: theme.panelCount }}>{sub}</p>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}


export default function AnalyticsPage() {
  const { appUser } = useAuth();
  if (!appUser) return null;
  if (appUser.dashboardRework) {
    if (appUser.role === "submitter") return null;
    const scope = JSON.stringify([appUser.email, appUser.role, appUser.territories, appUser.ownTerritory]);
    return <AnalyticsWorkspace key={scope} me={appUser} />;
  }
  return <ClassicAnalytics />;
}

function ClassicAnalytics() {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { submissions, loading, error } = useSubmissions(appUser);
  const [month, setMonth] = useViewState("analyticsMonth", currentReportingMonth());

  // Territories in MY scope (denominator for Active X/Y + heatmap rows).
  const scopeTerritories = useMemo(() => {
    if (!appUser) return [] as string[];
    if (appUser.role === "admin" || appUser.role === "executive") return [...TERRITORIES];
    if (appUser.role === "hr") {
      const set = new Set(appUser.territories);
      if (appUser.ownTerritory) set.add(appUser.ownTerritory);
      return [...TERRITORIES].filter((t) => set.has(t));
    }
    return appUser.ownTerritory ? [appUser.ownTerritory] : [];
  }, [appUser]);

  const monthOptions = useMemo(() => {
    const set = new Set(submissions.map((s) => s.reportingMonth));
    set.add(currentReportingMonth());
    return [...set].sort().reverse();
  }, [submissions]);

  const inMonth = submissions.filter((s) => s.reportingMonth === month);

  // KPIs
  const { active: activeTerritories, uncertain } = useReportedTerritories(appUser, month, submissions);
  // Historical measure: AI-flagged OR manager-declared (resolved included).
  const urgentCount = inMonth.filter((s) => s.urgent || s.type === "urgent_flag").length;
  const midMonthCount = inMonth.filter((s) => s.type === "mid_month").length;
  const notYet = scopeTerritories.filter((t) => !activeTerritories.has(t));

  // Trends: last 6 reporting months with data (padded to include selected).
  const trend = useMemo(() => {
    const counts = new Map<string, { total: number; urgent: number }>();
    for (const s of submissions) {
      const c = counts.get(s.reportingMonth) ?? { total: 0, urgent: 0 };
      c.total += 1;
      if (s.urgent || s.type === "urgent_flag") c.urgent += 1;
      counts.set(s.reportingMonth, c);
    }
    return [...counts.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([m, c]) => ({ month: m, ...c }));
  }, [submissions]);
  const trendMax = Math.max(1, ...trend.map((t) => t.total));

  // Heatmap: territory × flag counts for the selected month.
  const heat = useMemo(() => {
    const rows = scopeTerritories.map((t) => {
      const subs = inMonth.filter((s) => s.territory === t);
      const cells = FLAG_KEYS.map(
        (k) => subs.filter((s) => (s.flags as any)?.[k] === true).length
      );
      return { territory: t, cells, total: cells.reduce((a, b) => a + b, 0) };
    });
    rows.sort((a, b) => b.total - a.total);
    return rows;
  }, [inMonth, scopeTerritories]);
  const heatMax = Math.max(1, ...heat.flatMap((r) => r.cells));

  const heatCell = (count: number) => ({
    background:
      count === 0
        ? "transparent"
        : `color-mix(in srgb, ${theme.urgentAlertIconColor} ${Math.round((count / heatMax) * 55) + 15}%, transparent)`,
    color: count === 0 ? theme.emptySub : theme.rowTitle,
  });

  if (error)
    return <p role="alert" style={{ color: theme.urgentAlertText }}>We couldn’t load updates. Refresh the page to try again.</p>;
  if (loading)
    return <p className="text-sm" style={{ color: theme.emptySub }}>Loading analytics…</p>;

  return (
    <div className="flex flex-col gap-5">
      {/* Month picker */}
      <div className="flex items-center gap-3">
        <CalendarClock size={16} style={{ color: theme.filterIcon }} />
        <select
          aria-label="Reporting month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="text-sm rounded-lg px-3 py-2 cursor-pointer"
          style={{ background: theme.selectBg, border: `1px solid ${theme.selectBorder}`, color: theme.selectColor }}
        >
          {monthOptions.map((m) => (
            <option key={m} value={m}>{monthLabel(m)}</option>
          ))}
        </select>
      </div>

      {/* KPI cards */}
      <div className="flex gap-3 flex-wrap">
        <StatCard
          icon={Inbox}
          iconBg={theme.badgeCompletedBg}
          iconColor={theme.badgeCompletedText}
          value={inMonth.length}
          label="Submissions"
          context={monthLabel(month)}
        />
        <StatCard
          icon={MapIcon}
          iconBg={theme.badgeTravelBg}
          iconColor={theme.badgeTravelText}
          value={uncertain ? "—" : `${activeTerritories.size}/${scopeTerritories.length}`}
          label="Territories Active"
          context="full monthly received"
        />
        <StatCard
          icon={AlertTriangle}
          iconBg={theme.badgeRejectedBg}
          iconColor={theme.badgeRejectedText}
          value={urgentCount}
          label="Urgent Flags"
          context={monthLabel(month)}
        />
        <StatCard
          icon={CalendarClock}
          iconBg={theme.badgeEquipmentBg}
          iconColor={theme.badgeEquipmentText}
          value={midMonthCount}
          label="Mid-Month Updates"
          context={monthLabel(month)}
        />
        <StatCard
          icon={Send}
          iconBg={theme.badgePendingBg}
          iconColor={theme.badgePendingText}
          value={uncertain ? "—" : notYet.length}
          label="Not Yet Submitted"
          context="full monthly"
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Trends */}
        <Panel title="Submission Trends" sub="by reporting month">
          {trend.length === 0 ? (
            <p className="text-sm" style={{ color: theme.emptySub }}>No data yet.</p>
          ) : (
            <div className="flex items-end gap-1 sm:gap-4 h-44 pt-2">
              {trend.map((t) => (
                <div key={t.month} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-xs font-medium" style={{ color: theme.statCardValue }}>
                    {t.total}
                  </span>
                  <div
                    className="w-full max-w-14 rounded-t-lg transition-all"
                    style={{
                      height: `${(t.total / trendMax) * 100}%`,
                      minHeight: 6,
                      background:
                        t.month === month
                          ? theme.navActiveBarColor
                          : `color-mix(in srgb, ${theme.navActiveBarColor} 35%, transparent)`,
                    }}
                  />
                  <span className="text-[10px] whitespace-nowrap" style={{ color: theme.chartTickColor }}>
                    {monthLabel(t.month).replace(" 20", " '")}
                  </span>
                  {t.urgent > 0 && (
                    <span className="flex items-center gap-0.5 text-[10px]" style={{ color: theme.urgentAlertText }}>
                      <AlertTriangle size={9} /> {t.urgent}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </Panel>

        {/* Not yet submitted */}
        <Panel
          title="Not Yet Submitted"
          sub={`full monthly update for ${monthLabel(month)}`}
        >
          {uncertain ? <p role="status" style={{ color: theme.emptySub }}>Monthly filing status is unavailable.</p>
            : notYet.length === 0 ? (
            <div className="flex items-center gap-2 text-sm" style={{ color: theme.emptySub }}>
              <CheckCircle2 size={16} style={{ color: theme.approveBtnColor }} />
              Every territory has submitted. 🎉
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {notYet.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1.5 text-sm rounded-full px-3 py-1.5"
                  style={{
                    background: theme.urgentAlertBg,
                    border: `1px solid ${theme.urgentAlertBorder}`,
                    color: theme.urgentAlertText,
                  }}
                >
                  <Send size={12} />
                  {t}
                </span>
              ))}
            </div>
          )}
        </Panel>
      </div>

      {/* Heatmap */}
      <Panel
        title="Territory Issue Heatmap"
        sub={`AI-derived flags per territory — ${monthLabel(month)}`}
      >
        <div role="region" tabIndex={0} aria-label="Territory issue heatmap" className="overflow-x-auto">
          <table className="min-w-max w-full text-sm" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
            <thead>
              <tr>
                <th className="text-left text-xs font-medium py-2 pr-3" style={{ color: theme.tableHeaderText }}>
                  Territory
                </th>
                {FLAG_KEYS.map((k) => (
                  <th
                    key={k}
                    className="text-center text-xs font-medium py-2 px-2 whitespace-nowrap"
                    style={{ color: theme.tableHeaderText }}
                  >
                    {FLAG_LABELS[k]}
                  </th>
                ))}
                <th className="text-center text-xs font-semibold py-2 pl-2" style={{ color: theme.tableHeaderText }}>
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {heat.map((row) => (
                <tr key={row.territory}>
                  <td
                    className="py-1.5 pr-3 whitespace-nowrap font-medium"
                    style={{ color: theme.rowTitle, borderTop: `1px solid ${theme.rowBorder}` }}
                  >
                    {row.territory}
                  </td>
                  {row.cells.map((c, i) => (
                    <td key={i} className="p-1" style={{ borderTop: `1px solid ${theme.rowBorder}` }}>
                      <div
                        className="rounded-md text-center text-xs py-1.5 font-medium"
                        style={heatCell(c)}
                      >
                        {c === 0 ? "·" : c}
                      </div>
                    </td>
                  ))}
                  <td
                    className="py-1.5 pl-2 text-center font-semibold"
                    style={{
                      color: row.total > 0 ? theme.urgentAlertText : theme.emptySub,
                      borderTop: `1px solid ${theme.rowBorder}`,
                    }}
                  >
                    {row.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

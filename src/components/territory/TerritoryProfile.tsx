import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../lib/auth";
import { useTheme } from "../../theme/ThemeContext";
import { useNav } from "../../lib/navigation";
import { useWorkspace } from "../../lib/workspace";
import { useUi } from "../../lib/ui";
import { monthLabel, useSubmissions } from "../../lib/submissions";
import { currentReportingMonth } from "../../forms/registry";
import { FLAG_LABELS, TERRITORIES } from "../../lib/constants";
import { statusMeta, isLiveUrgent } from "../../lib/status";
import type { Submission } from "../../types/models";
import StatCard from "../ui/StatCard";
import SubmissionDrawer from "../drawer/SubmissionDrawer";
import { QueueRow } from "../../rework/ReworkDashboard";
import { territoryState, type TerritoryState } from "../../rework/queue";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Inbox,
  RefreshCw,
} from "lucide-react";

const STATE_LABEL: Record<TerritoryState, string> = {
  reviewed: "Reviewed",
  in_review: "In review",
  awaiting: "Awaiting update",
  missing: "Missing",
};

/** Last six reporting months, oldest → newest, as "YYYY-MM". */
function lastSixMonths(current: string): string[] {
  const [y, m] = current.split("-").map(Number);
  const out: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

export default function TerritoryProfile() {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { params, setPage } = useNav();
  const workspace = useWorkspace();
  const { setDrawerOpen } = useUi();
  const { submissions, loading, error } = useSubmissions(appUser);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const territory = params.t ?? "";
  const known = (TERRITORIES as readonly string[]).includes(territory);
  const month = currentReportingMonth();

  const mine = useMemo(
    () =>
      submissions
        .filter((s) => s.territory === territory)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [submissions, territory]
  );

  const selected = mine.find((s) => s.id === selectedId) ?? null;
  useEffect(() => {
    setDrawerOpen(selected !== null);
    return () => setDrawerOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected !== null]);

  const monthlyThisMonth = mine.find(
    (s) => s.type === "monthly_update" && s.reportingMonth === month
  );
  const state = territoryState(monthlyThisMonth, month);
  const stateColor: Record<TerritoryState, string> = {
    reviewed: theme.badgeApprovedText,
    in_review: theme.badgeCompletedText,
    awaiting: theme.badgePendingText,
    missing: theme.badgeRejectedText,
  };

  const urgentOpen = mine.filter(isLiveUrgent).length;
  const followUps = mine.filter((s) => s.status === "follow_up").length;
  const urgentAllTime = mine.filter((s) => s.urgent || s.type === "urgent_flag").length;

  // Flag breakdown across everything we can see for this territory.
  const flagCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.keys(FLAG_LABELS).forEach((k) => (counts[k] = 0));
    mine.forEach((s) => {
      Object.entries(s.flags ?? {}).forEach(([k, v]) => {
        if (v && k in counts) counts[k] += 1;
      });
    });
    return counts;
  }, [mine]);
  const maxFlag = Math.max(1, ...Object.values(flagCounts));

  // Six-month cadence strip: did a monthly land, and where did it end up?
  const cadence = lastSixMonths(month).map((m) => {
    const monthly = mine.find((s) => s.type === "monthly_update" && s.reportingMonth === m);
    return { m, monthly };
  });

  const outsideScope = appUser?.role === "hr" && !appUser.territories.includes(territory)
    && appUser.ownTerritory !== territory && !mine.length;
  if (!known || (!loading && !error && outsideScope)) {
    return (
      <div className="max-w-xl">
        <p className="text-sm" style={{ color: theme.emptySub }}>
          This territory is unavailable.{" "}
          <button className="cursor-pointer underline" style={{ color: theme.portalLinkColor }} onClick={() => setPage("dashboard")}>
            Back to home
          </button>
        </p>
      </div>
    );
  }

  if (error)
    return <p role="alert" style={{ color: theme.urgentAlertText }}>We couldn’t load updates. Refresh the page to try again.</p>;
  if (loading)
    return <p className="text-sm" style={{ color: theme.emptySub }}>Loading…</p>;

  return (
    <div className="flex flex-col gap-5">
      {/* Back + hero */}
      <div>
        {!workspace && <button
          onClick={() => setPage("dashboard")}
          className="flex items-center gap-1.5 text-xs mb-3 cursor-pointer"
          style={{ color: theme.emptySub }}
        >
          <ArrowLeft size={13} /> {appUser?.dashboardRework ? "Overview" : "Dashboard"}
        </button>}
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[11px] uppercase tracking-widest mb-1" style={{ color: theme.brandAccentText }}>
              Territory · {monthLabel(month)}
            </p>
            <h2
              className="text-2xl font-semibold tracking-tight"
              style={{ color: theme.headerTitle, fontFamily: theme.displayFont }}
            >
              {territory}
            </h2>
          </div>
          <span
            className="flex items-center gap-2 rounded-full px-3 py-1.5 text-xs"
            style={{ background: theme.statCardBg, border: `1px solid ${theme.statCardBorder}`, color: stateColor[state] }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: stateColor[state] }} />
            {STATE_LABEL[state]}
          </span>
        </div>
      </div>

      {/* Stat row */}
      <div className="flex gap-3 flex-wrap">
        <StatCard icon={Inbox} iconBg={theme.brandAccentBg} iconColor={theme.brandAccent}
          value={mine.length} label="Submissions on file" context="all visible history" />
        <StatCard icon={CheckCircle2} iconBg={theme.badgeApprovedBg} iconColor={theme.badgeApprovedText}
          value={mine.filter((s) => s.status === "resolved").length} label="Resolved" context="closed out" />
        <StatCard icon={AlertTriangle} iconBg={theme.badgeRejectedBg} iconColor={theme.badgeRejectedText}
          value={urgentOpen} label="Urgent open" context={`${urgentAllTime} all time`} />
        <StatCard icon={RefreshCw} iconBg={theme.badgeShippingBg} iconColor={theme.badgeShippingText}
          value={followUps} label="Open follow-ups" context="awaiting answers" />
      </div>

      {/* Cadence strip + flag breakdown */}
      <div className="flex flex-col lg:flex-row gap-5 items-stretch">
        <section
          className="flex-1 rounded-2xl p-5"
          style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
        >
          <h3 className="font-semibold text-sm mb-4" style={{ color: theme.panelTitle }}>
            Monthly cadence
          </h3>
          <div className="flex gap-2.5 flex-wrap">
            {cadence.map(({ m, monthly }) => {
              const landed = Boolean(monthly);
              const color = landed
                ? statusMeta(theme, monthly!.status).text
                : theme.emptySub;
              return (
                <button
                  key={m}
                  disabled={!landed}
                  onClick={() => monthly && setSelectedId(monthly.id)}
                  className={`flex-1 min-w-20 rounded-xl px-3 py-3 text-center transition-colors ${landed ? "cursor-pointer" : "cursor-default"}`}
                  style={{
                    background: landed ? theme.statCardBg : "transparent",
                    border: `1px ${landed ? "solid" : "dashed"} ${theme.statCardBorder}`,
                  }}
                  title={landed ? `${monthLabel(m)} — ${statusMeta(theme, monthly!.status).label}` : `${monthLabel(m)} — no monthly update`}
                >
                  <span className="block w-2 h-2 rounded-full mx-auto mb-2" style={{ background: color }} />
                  <span className="block text-[11px]" style={{ color: landed ? theme.panelTitle : theme.emptySub }}>
                    {monthLabel(m).split(" ")[0].slice(0, 3)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section
          className="flex-1 rounded-2xl p-5"
          style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
        >
          <h3 className="font-semibold text-sm mb-4" style={{ color: theme.panelTitle }}>
            What comes up here
          </h3>
          <div className="flex flex-col gap-2.5">
            {Object.entries(FLAG_LABELS).map(([k, label]) => {
              const n = flagCounts[k] ?? 0;
              return (
                <div key={k} className="flex items-center gap-3">
                  <span className="w-40 shrink-0 text-xs truncate" style={{ color: theme.headerSubtitle }}>
                    {label}
                  </span>
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: theme.statCardBg }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(n / maxFlag) * 100}%`,
                        background: n > 0 ? theme.brandAccent : "transparent",
                        opacity: 0.85,
                      }}
                    />
                  </div>
                  <span className="w-6 text-right text-xs" style={{ color: n > 0 ? theme.panelTitle : theme.emptySub }}>
                    {n}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* History */}
      <section
        className="rounded-2xl"
        style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
      >
        <div className="px-5 py-3.5" style={{ borderBottom: `1px solid ${theme.panelHeaderBorder}` }}>
          <h3 className="font-semibold text-sm" style={{ color: theme.panelTitle }}>
            Submission history
          </h3>
        </div>
        <div className="p-2.5 flex flex-col gap-0.5">
          {mine.length === 0 ? (
            <p className="py-8 text-center text-sm" style={{ color: theme.emptySub }}>
              No submissions on file for {territory} yet.
            </p>
          ) : (
            mine.map((s: Submission) => (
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

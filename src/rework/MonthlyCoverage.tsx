import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, Check, ChevronDown, History } from "lucide-react";
import { TERRITORIES } from "../lib/constants";
import { useNav } from "../lib/navigation";
import { useViewState } from "../lib/workspace";
import { monthLabel } from "../lib/submissions";
import { statusMeta } from "../lib/status";
import { useTheme } from "../theme/ThemeContext";
import type { AppUser, Submission } from "../types/models";
import type { OpenSubmission } from "./ReworkDashboard";
import { REVIEW_LABEL, reviewTicket, territoryState } from "./queue";

// The Kalends sunrise doubles as a meter. A sector is one assigned territory.
// For larger rosters the same path becomes a continuous progress arc.
function CoverageMark({ filed, total }: { filed: number; total: number }) {
  const step = 100 / total;
  const gap = total > 24 ? 0 : Math.min(1.8, step / 6);
  const segment = (step - gap) + " " + gap;
  const fill = gap ? segment.concat(" ").repeat(filed) + "0 100" : (filed * step) + " 100";
  const arc = "M 10.35 19.5 A 25 25 0 1 0 53.65 19.5";
  return (
    <svg className="ov-meter" aria-hidden viewBox="0 0 64 64" data-complete={total === filed}>
      <circle cx="32" cy="16" r="12" fill="currentColor" />
      {total === filed && <Check x={24} y={8} size={16} strokeWidth={3} color="var(--ov-surface)" />}
      <g strokeWidth="11" fill="none">
        <path d={arc} pathLength="100" stroke="var(--ov-line)" strokeDasharray={gap ? segment : undefined} />
        {filed > 0 && <path d={arc} pathLength="100" stroke="currentColor" strokeDasharray={fill} />}
      </g>
    </svg>
  );
}

// One roster for the mobile shortcut and full list. The queue's territory
// filter and a dual-role user's personal receipt do not change this scope.
export function monthlyCoverage(me: AppUser, monthly: Submission[], month: string) {
  const scope = TERRITORIES.filter(t => me.role !== "hr" || me.territories.includes(t));
  const reports = new Map<string, Submission>();
  // Input is newest first. Count a territory only once, even for duplicate history.
  for (const s of monthly) {
    if (s.reportingMonth === month && s.type === "monthly_update" && !reports.has(s.territory))
      reports.set(s.territory, s);
  }
  const missing = scope.filter(t => !reports.has(t));
  const received = scope.filter(t => reports.has(t));
  const active = received.filter(t => reports.get(t)?.status !== "resolved");
  const resolved = received.filter(t => reports.get(t)?.status === "resolved");
  const late = territoryState(undefined, month) === "missing";
  return { month, scope, reports, missing, received, active, resolved, late };
}

type Coverage = ReturnType<typeof monthlyCoverage>;

export function MonthlyShortcut({ coverage }: { coverage: Coverage }) {
  const { scope, month, received, late, missing } = coverage;
  if (!scope.length) return null;
  function jump() {
    const target = document.getElementById("ov-monthly");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "start" });
  }
  return (
    <button className="ov-month-jump" aria-controls="ov-monthly" onClick={jump}>
      <CoverageMark filed={received.length} total={scope.length} />
      <span>
        <strong>Monthly reports</strong>
        <span>{monthLabel(month)} · {received.length} of {scope.length} received</span>
      </span>
      {late && missing.length > 0 && <span className="ov-urgent">{missing.length} missing</span>}
      <ArrowDown size={17} aria-hidden />
    </button>
  );
}

interface CoverageProps {
  me: AppUser;
  coverage: Coverage;
  open: OpenSubmission;
  focusQueue: () => void;
}

export default function MonthlyCoverage({ me, coverage, open, focusQueue }: CoverageProps) {
  const { setPage } = useNav();
  const [completed, setCompleted] = useViewState("completed", false);
  const { theme } = useTheme();
  const { month, scope, reports, missing, received, active, resolved, late } = coverage;

  function row(t: string) {
    const record = reports.get(t);
    const profile = () => setPage("territory", { t });
    if (!record) return (
      <li key={t}>
        <button className="ov-territory ov-missing" onClick={profile} aria-label={t + " profile"}
          title={"View reporting history for " + t}>
          <span>{t}</span><ArrowUpRight size={16} aria-hidden />
        </button>
      </li>
    );
    const own = record.submittedBy === me.email;
    const status = statusMeta(theme, record.status);
    const { state } = reviewTicket(record);
    const label = own ? "Filed by you" : REVIEW_LABEL[state];
    const color = own ? theme.headerSubtitle : state === "new" || state === "replied" ? theme.brandAccentText : status.text;
    return (
      <li key={t}>
        <button className="ov-territory" onClick={() => open(record)}
          title={"Open " + monthLabel(month) + " monthly report for " + t}>
          <span>{t}</span>
          <span style={{ color }} title={label}>{!own && state === "waiting" ? "Waiting" : label}</span>
        </button>
        <button className="ov-profile" aria-label={t + " profile"} title={"Reporting history for " + t} onClick={profile}>
          <History size={15} aria-hidden />
        </button>
      </li>
    );
  }

  return (
    <aside className="ov-panel k-territories" id="ov-monthly" tabIndex={-1} aria-labelledby="ov-reports">
      <div className="ov-report-head">
        <div>
          <h2 id="ov-reports">Monthly reports</h2>
          <p>{monthLabel(month)}</p>
          {scope.length > 0 && <strong>{received.length} of {scope.length} received</strong>}
        </div>
        {scope.length > 0 && <CoverageMark filed={received.length} total={scope.length} />}
      </div>
      {!scope.length && <p className="ov-empty">No territories assigned for review.</p>}
      {missing.length > 0 && <section>
        <h3 className={late ? "ov-urgent" : undefined}>{late ? "Missing" : "Awaiting report"} · {missing.length}</h3>
        <ul>{missing.map(row)}</ul>
      </section>}
      {active.length > 0 && <section>
        <h3>Open reports · {active.length}</h3>
        <ul>{active.map(row)}</ul>
      </section>}
      {resolved.length > 0 && <details className="ov-completed" open={completed}
        onToggle={e => setCompleted(e.currentTarget.open)}>
        <summary><span><Check size={15} aria-hidden />Resolved · {resolved.length}</span>
          <ChevronDown size={16} aria-hidden /></summary>
        <ul>{resolved.map(row)}</ul>
      </details>}
      <div className="ov-report-foot">
        <button className="ov-link" onClick={() => setPage("analytics")}>View analytics <ArrowRight size={15} aria-hidden /></button>
        <button className="ov-link ov-return" onClick={focusQueue}>Back to queue <ArrowUp size={15} aria-hidden /></button>
      </div>
    </aside>
  );
}

import { ArrowUp, ArrowUpRight, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import type { Submission } from "../../types/models";
import type { Trends, TrendSelection, TrendSource } from "../../rework/analytics";
import { monthLabel } from "../../lib/submissions";
import { differenceCount } from "./TrendDifferences";

export const sourceName = { answers: "Manager answers", flags: "AI flags" } as const;
const alphabetical = (a: Submission, b: Submission) => a.territory.localeCompare(b.territory);

interface Props {
  trends: Trends;
  source: TrendSource;
  pick: TrendSelection;
  open: (s: Submission) => void;
  back: () => void;
  controls?: ReactNode;
}

// Keep the evidence limited to territory and month. Free text, employee
// names and conversations are only shown inside the existing report drawer.
export default function TrendReports({ trends, source, pick, open, back, controls }: Props) {
  const row = trends.rows.find(r => r.topic.key === pick.key);
  const period = trends.coverage.find(c => c.month === pick.month);
  const sourceLabel = sourceName[source];
  function heading(title: string, subtitle: string) {
    return <div className="an-title">
      <div aria-live="polite" aria-atomic="true">
        <h2 id="an-evidence">{controls && row ? "Supporting reports" : title}</h2>
        <p>{controls && row ? title + " · " : ""}{subtitle}</p>
      </div>
      {controls || <button className="an-back" onClick={back} aria-label="Back to topic trends"><ArrowUp size={17} aria-hidden /></button>}
    </div>;
  }
  function reportList(items: Submission[], differing?: Set<string>) {
    const note = source==="answers" ? "No AI flag" : "Manager answered No";
    return <ul className="an-list">{[...items].sort(alphabetical).map(s =>
      <li key={s.id}><button onClick={() => open(s)} aria-haspopup="dialog"
        aria-label={"Open " + s.territory + " · " + monthLabel(s.reportingMonth) +
          (differing?.has(s.id) ? " · "+note : "")}>
        <span>{s.territory}{differing?.has(s.id) && <small className="ad-tag">{note}</small>}</span>
        <ChevronRight size={16} aria-hidden />
      </button></li>
    )}</ul>;
  }

  if (pick.key === "coverage" && period) {
    const { received, used, unavailable, conflicts } = period;
    return <>
      {heading("Report coverage", monthLabel(period.month))}
      {!received && <p className="an-explain">No full monthly reports on file for this month.</p>}
      {!!used.length && <>
        <h3>Included · {used.length}</h3>
        {reportList(used)}
      </>}
      {!!unavailable.length && <>
        <h3>{sourceLabel} unavailable · {unavailable.length}</h3>
        {reportList(unavailable)}
      </>}
      {!!conflicts.length && <>
        <h3>Excluded · Multiple filings</h3>
        <ul className="an-list">{conflicts.slice().sort().map(name =>
          <li key={name} className="an-conflict">{name}</li>)}</ul>
      </>}
    </>;
  }
  if (!row) return null;
  const quantity = (n: number) => n + (n === 1 ? " territory" : " territories");
  if (period) {
    const items = row.cells.find(c => c.month === period.month)?.items ?? [];
    const differences = period.differences.filter(d=>d.topic.key===row.topic.key);
    const differing = new Set(differences.map(d=>d.report.id));
    // A No with an AI flag isn't part of the Yes total (and vice versa).
    // Keep the opposite cases reachable without adding them to that total.
    const outside = differences.filter(d=>d.aiOnly === (source==="answers"));
    return <>
      {heading(row.topic.label, monthLabel(period.month) + " · " + quantity(items.length) +
        (differences.length ? " · " + differenceCount(differences.length) : ""))}
      {items.length ? reportList(items,differing) : <p className="an-explain">
        {source === "answers" ? "No manager answered Yes to this topic" : "AI did not flag this topic"} in the {period.used.length === 1 ? "one report" : period.used.length + " reports"} included.
      </p>}
      {outside.length>0 && <div className="ad-outside">
        <h3>{source==="answers" ? "AI only" : "Manager only"} · Excluded from this count</h3>
        {outside.map(({report})=><button key={report.id} aria-haspopup="dialog" onClick={()=>open(report)}>
          {report.territory}<ArrowUpRight size={14} aria-hidden/>
        </button>)}
      </div>}
    </>;
  }
  const grouped = row.recurring.slice().sort((a,b) => alphabetical(a[0],b[0]));
  return <>
    {heading(row.topic.label, quantity(grouped.length) + " · 2+ months")}
    {grouped.length ? <>
      <ul className="an-list">{grouped.map(reports =>
        <li key={reports[0].territory} className="an-repeated">
          <strong>{reports[0].territory}</strong>
          <div>{reports.map(s => (
            <button key={s.id} onClick={() => open(s)} aria-haspopup="dialog" title={monthLabel(s.reportingMonth)}
              aria-label={"Open " + s.territory + " · " + monthLabel(s.reportingMonth)}>
              {monthLabel(s.reportingMonth).slice(0,3)}<ArrowUpRight size={13} aria-hidden />
            </button>
          ))}</div>
        </li>
      )}</ul>
      <p className="an-footnote">Choose a month to open the full report.</p>
    </> : <p className="an-explain">No territory raised this topic in two or more months.</p>}
  </>;
}

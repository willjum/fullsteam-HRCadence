import { useEffect, useMemo, useRef } from "react";
import { ArrowUpRight, BookOpen, Clock3, Info, LifeBuoy, MessagesSquare, MoveHorizontal, Users } from "lucide-react";
import type { TopicId } from "../../forms/monthly";
import { monthLabel } from "../../lib/submissions";
import { useViewState } from "../../lib/workspace";
import {
  selectionFor, summarizeTrends, type TrendFilters, type Trends, type TrendSelection, type TrendKey,
} from "../../rework/analytics";
import type { Submission } from "../../types/models";
import TrendReports, { sourceName } from "./TrendReports";
import "./analytics.css";
import TrendChart from "./TrendChart";
import TrendDifferences, { differenceCount } from "./TrendDifferences";

const icons = { delays: Clock3, sop: BookOpen, support: LifeBuoy, questions: MessagesSquare, events: Users };
// All rows share a zero baseline and scale. A missing month breaks the line.
function Sparkline({ cells, max }: { cells: Trends["rows"][number]["cells"]; max: number }) {
  const points = cells.map(({ count }, i) => count === null ? null :
    { x: 4 + i * 94 / (cells.length - 1), y: 28 - 23 * count / max });
  return <svg viewBox="0 0 102 32" className="an-line" aria-hidden="true" fill="none">
    {points.map((p, i) => {
      if (!p) return null;
      const prev = points[i - 1];
      return <g key={i}>
        {prev && <line x1={prev.x} y1={prev.y} x2={p.x} y2={p.y}
          stroke="currentColor" strokeWidth="1.8" />}
        <circle cx={p.x} cy={p.y} r={cells.length > 6 ? 2 : 2.8} fill="currentColor" />
      </g>;
    })}
  </svg>;
}

interface ChartProps {
  data: Trends;
  current: string;
  pick: TrendSelection;
  choose: (next: TrendSelection) => void;
}
function TrendMatrix({data, current, pick, choose}: ChartProps) {
  const { rows, coverage } = data;
  const scroller = useRef<HTMLDivElement>(null);
  const end = coverage[coverage.length - 1].month;
  useEffect(() => {
    const node = scroller.current!;
    node.scrollLeft = node.scrollWidth - node.clientWidth;
  }, [coverage.length, end]);
  const max = Math.max(1, ...rows.flatMap(row => row.cells.map(c => c.count ?? 0)));
  const crossYear = coverage[0].month.slice(0,4) !== coverage[coverage.length - 1].month.slice(0,4);
  return <div className="an-scroll" ref={scroller} role="region" aria-label="Monthly territory counts" tabIndex={0}>
    <table aria-label="Territories by topic and month" aria-describedby="an-method">
      <thead><tr>
        <th scope="col">Topic</th>
        <th scope="col" className="an-mini">Trend</th>
        {coverage.map(({month}, i) =>
          <th scope="col" key={month} aria-label={monthLabel(month) + (month === current ? " in progress" : "")}>
            {short(month)}{crossYear && (!i || month.endsWith("-01")) && " ’" + month.slice(2,4)}
            {month === current && <span className="an-live">In progress</span>}
          </th>
        )}
        <th scope="col" className="an-repeat">2+ months</th>
      </tr></thead>
      <tbody>
        {rows.map(({topic, cells, repeatCount}) => {
          const Icon = icons[topic.key];
          const selected = pick.key === topic.key;
          function number(month: string | null, count: number | null, differences=0) {
            const label = topic.label + ", " + (month ? monthLabel(month) : "2+ months");
            if (count === null) return <span className="an-null" title={month ? "No usable reports" : "No comparable territories"}>
              <span aria-hidden>—</span><span className="sr-only">Insufficient data</span>
            </span>;
            return <button className="an-number" aria-controls="an-reports" aria-pressed={selected && month === pick.month}
              data-zero={!count || undefined} data-diff={differences || undefined}
              title={differences ? differenceCount(differences)+" between manager answers and AI flags" : undefined}
              aria-label={label + ", " + count + (count === 1 ? " territory" : " territories")+
                (differences ? ", "+differenceCount(differences) : "")}
              onClick={() => choose({ key: topic.key, month })}>{count}</button>;
          }
          return <tr key={topic.key} data-current={selected || undefined}>
            <th scope="row"><span><Icon size={16} aria-hidden />{topic.label}</span></th>
            <td className="an-mini"><Sparkline cells={cells} max={max} /></td>
            {cells.map(({month, count, differenceCount}) => <td key={month}>{number(month, count, differenceCount)}</td>)}
            <td className="an-repeat">{number(null, repeatCount)}</td>
          </tr>;
        })}
      </tbody>
      <tfoot><tr>
        <th scope="row">Reports used <span className="an-of">/ received</span></th>
        <td className="an-mini" />
        {coverage.map(({month,received,used}) => <td key={month}>
          <button className="an-coverage" aria-pressed={pick.key === "coverage" && pick.month === month}
            aria-controls="an-reports" aria-label={monthLabel(month) + " coverage, " + used.length + " used of " + received + " received"}
            onClick={() => choose({key:"coverage", month})}>
            <strong>{used.length}</strong> / {received}
          </button>
        </td>)}
        <td className="an-repeat" />
      </tr></tfoot>
    </table>
  </div>;
}

const short = (month: string) => monthLabel(month).slice(0,3);

type Props = {
  reports: Submission[];
  current: string;
  filters: TrendFilters;
  setFilters: (next: TrendFilters) => void;
  view: "chart" | "table";
  open: (item: Submission) => void;
  compare: (key: TopicId, month: string) => void;
};

export default function TopicTrends({ reports, current, filters, setFilters, view, open, compare }: Props) {
  const [selection, setSelection] = useViewState("trendSelection", null);
  const [lastPoint, setLastPoint] = useViewState("trendPoint", null);
  const panel = useRef<HTMLElement>(null);
  const chart = useRef<HTMLElement>(null);
  const data = useMemo(() => summarizeTrends(reports, filters), [reports, filters]);

  const { source, span, territory } = filters;
  const suggested = selectionFor(data, selection);
  const latest = [...data.coverage].reverse().find(c => c.used.length);
  // Start with the strongest repeat topic, but show the exact reports
  // behind the headline. Keep the month pinned while inspecting repeats.
  const pick: TrendSelection = suggested.month === null && selection?.month !== null && latest
    ? { key: suggested.key, month: latest.month } : suggested;
  const topic = data.rows.find(r => r.topic.key === (pick.key === "coverage" ? lastPoint?.key : pick.key)) ?? data.rows[0];
  const period = data.coverage.find(c => c.month === (pick.month ?? lastPoint?.month)) ??
    latest ?? data.coverage[span-1];
  const cell = topic.cells.find(c => c.month === period.month)!;
  const graphical = view === "chart";
  const anyUsed = !!latest;
  const anyFiled = data.coverage.some(c => c.received);
  const alternative = source === "answers" ? "flags" : "answers";
  const canSwitch = !anyUsed && anyFiled && summarizeTrends(reports, {...filters, source: alternative})
    .coverage.some(c => c.used.length);
  const next = reports.some(s => (!territory || s.territory === territory) && s.reportingMonth === current);
  function change(patch: Partial<TrendFilters>) {
    setFilters({...filters, ...patch});
    if (!anyUsed) setSelection(null);
    else if (patch.source) setSelection(pick);
  }
  function choose(nextPick: TrendSelection, jump = !graphical) {
    setLastPoint({key: nextPick.key === "coverage" ? topic.topic.key : nextPick.key, month: nextPick.month ?? period.month});
    setSelection(nextPick);
    if (!jump) return;
    const evidence = panel.current!;
    // When the panels stack, take the reader to the evidence and offer
    // a direct return to the exact cell, including horizontally scrolled tables.
    if (graphical || evidence.getBoundingClientRect().top > chart.current!.getBoundingClientRect().bottom - 1) {
      evidence.focus({preventScroll:true});
      evidence.scrollIntoView({block:"start"});
    }
  }
  const sourceSwitch = <div className="an-source" role="group" aria-label="Topic source">
    {(["answers", "flags"] as const).map(key => <button key={key} aria-pressed={source === key}
      onClick={() => change({source: key})}>{sourceName[key]}</button>)}
  </div>;
  const noData = !anyUsed && <div className="an-empty" role="status">
    <p>{!anyFiled ? "No full monthly reports in this period." :
      sourceName[source] + " are unavailable for these reports."}</p>
    {canSwitch ? <button onClick={() => change({source:alternative})}>{alternative === "flags" ? "View AI flags" : "View manager answers"}</button>
      : next && current !== filters.end ? <button onClick={() => change({end:current})}>Include this month</button> : null}
  </div>;
  const reportControls = graphical && <div className="tc-tabs" role="group" aria-label="Supporting reports">
    <button disabled={cell.count === null} aria-pressed={pick.key !== "coverage" && !!pick.month}
      onClick={() => choose({key:topic.topic.key,month:period.month})}>
      {short(period.month)} <span>{cell.count ?? "—"}</span></button>
    <button disabled={topic.repeatCount === null} aria-pressed={pick.month === null}
      onClick={() => choose({key:topic.topic.key,month:null})}>
      2+ months <span>{topic.repeatCount ?? "—"}</span></button>
    <button aria-pressed={pick.key === "coverage"} onClick={() => choose({key:"coverage",month:period.month})}>
      Coverage <span>{period.used.length}/{period.received}</span></button>
  </div>;
  const guide = <div className="an-guide" id="an-method">
    <p>{!anyUsed ? "Only Full Monthly reports count toward trends." :
      !graphical ? "Choose a count to see the reports behind it." :
      data.coverage.filter(c => c.used.length).length === 1 ? "A trend needs reports from at least two months." :
      "Drag across the chart, select a month or use the arrow keys to see its reports."}</p>
    {period.used.length > 0 && topic.topic.fields.length === 1 && <button className="ar-jump"
      onClick={() => compare(topic.topic.fields[0], period.month)}>
      Compare manager answers <ArrowUpRight size={14} aria-hidden />
    </button>}
    <details>
      <summary><Info size={14} aria-hidden /> How counts work</summary>
      <p><strong>Full Monthly reports only.</strong> Mid-Month updates and Urgent Flags are excluded.
        Each territory counts once per topic per month. <strong>2+ months</strong> counts territories
        where the topic came up in at least two months. Employee events combine leave and exit interviews.</p>
      <p>Manager answers count Yes selections on the new form. AI flags count topics identified separately
        from the report text. A report needs all six answers or all six flags for the selected view.
        Imported reports count as received, but without recorded answers or flags they cannot contribute to trends.</p>
      <p>Zero means no included report raised the topic. A dash or a break in the line means
        there isn’t enough data. Multiple full reports for the same territory and month count as
        one filing and are excluded from trends.</p>
      <p><strong>Manager answers and AI flags.</strong> {data.compared
        ? data.compared + (data.compared===1 ? " report has" : " reports have") + " both complete sets."
        : "No reports in this period have both complete sets."} An amber outline marks a topic
        where the two differ for at least one territory that month. Each topic counts once per
        report, even when the totals match. Open a difference to read the original.</p>
    </details>
  </div>;
  return <>
    {data.differences.length>0 && <TrendDifferences items={data.differences} open={open}
      key={JSON.stringify([filters.end,span,territory])}/>}
    <div className={graphical ? "tc-layout" : "an-layout"} data-months={span}>
      {graphical ? <TrendChart key={filters.end + "-" + span} trends={data} topic={topic} month={period.month}
        current={current} empty={noData} source={sourceSwitch}
        select={(key: TrendKey, month: string) => choose({key, month})}
        coverage={month => choose({key:"coverage",month}, true)} /> :
      <section ref={chart} aria-labelledby="an-title" className="an-panel an-main">
        <div className="an-title">
          <div>
            <h2 id="an-title">Topic trends</h2>
            <p>Full Monthly reports only · {source === "answers" ? "Territories answering Yes" : "Territories with an AI flag"}</p>
          </div>
          {sourceSwitch}
        </div>
        {noData}
        <p className="an-swipe"><MoveHorizontal size={15} aria-hidden />Scroll sideways to see all {span} months</p>
        <TrendMatrix data={data} current={current} pick={pick} choose={choose} />
        {guide}
      </section>}
      <aside id="an-reports" ref={panel} tabIndex={-1} aria-labelledby="an-evidence" className="an-panel an-support">
        <TrendReports trends={data} source={source} pick={pick} open={open} controls={reportControls}
          back={() => {
            const target = chart.current?.querySelector<HTMLButtonElement>('table [aria-pressed="true"]');
            target?.focus({preventScroll:true});
            target?.scrollIntoView({block:"center", inline:"nearest"});
          }} />
      </aside>
      {graphical && guide}
    </div>
  </>;
}

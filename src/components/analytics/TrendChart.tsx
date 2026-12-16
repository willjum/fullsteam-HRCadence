import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarDays, ChevronDown } from "lucide-react";
import { monthLabel } from "../../lib/submissions";
import type { Trends, TrendKey } from "../../rework/analytics";
import { differenceCount } from "./TrendDifferences";
import "./trendChart.css";

type Row = Trends["rows"][number];
type Series = (number | null)[];
type Point = { x: number; y: number };
type Style = CSSProperties & Record<`--${string}`, string | number>;

const short = (month: string) => monthLabel(month).slice(0, 3);
const quantity = (n: number) => n + (n === 1 ? " territory" : " territories");
const differenceHint = (cell: Row["cells"][number]) =>
  cell.differenceCount ? ", "+differenceCount(cell.differenceCount) : "";
const xAt = (index: number, length: number) => 100 * index / (length - 1);
const yAt = (count: number, max: number) => 100 - count * 100 / max;

// Each run ends at a missing observation. Shape-preserving tangents keep
// the curve between its monthly endpoints, including around a local peak.
function paths(values: Series, max: number) {
  const runs: Point[][] = [];
  values.forEach((v, i) => {
    if (v === null) return;
    if (!i || values[i-1] === null) runs.push([]);
    runs[runs.length-1].push({x: xAt(i, values.length), y: yAt(v,max)});
  });
  return runs.map(points => {
    const delta = points.slice(1).map((p,i) => p.y - points[i].y);
    const tangent = points.map((_,i) => {
      const a = delta[i-1], b = delta[i];
      if (i === 0) return (b || 0) / 2;
      if (i === delta.length) return a / 2;
      return a*b > 0 ? (2*a*b)/(a+b) : 0;
    });
    const first = points[0], last = points[points.length-1];
    let line = "M" + first.x + "," + first.y;
    for (let i = 1; i < points.length; i++) {
      const a = points[i-1], b = points[i], dx = (b.x - a.x) / 3;
      line += " C" + (a.x + dx) + "," + (a.y + tangent[i-1]/3) +
        " " + (b.x - dx) + "," + (b.y - tangent[i]/3) + " " + b.x + "," + b.y;
    }
    return { first, single: points.length === 1, line, area: line + " V100 H" + first.x + " Z", key: last.x };
  });
}

// Animate only the drawing. Labels, keyboard values and report links always
// read from the actual data. Period or gap changes get a fresh drawing.
function useDrawing(values: Series, limit: number) {
  const [drawing, setDrawing] = useState(values);
  const last = useRef(values);
  const scale = useRef(limit);
  useLayoutEffect(() => {
    const from = last.current;
    const rescaled = scale.current !== limit;
    scale.current = limit;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const settle = () => setDrawing(last.current = values);
    if (rescaled || motion.matches || from.length !== values.length ||
        from.some((v,i) => (v === null) !== (values[i] === null)) ||
        from.every((v,i) => v === values[i])) {
      settle();
      return;
    }
    const start = performance.now();
    let animation: number;
    function frame(time: number) {
      const t = Math.min(1, Math.max(0, (time - start) / 420));
      if (t >= 1 || motion.matches) return settle();
      const blend = 1 - (1-t)**4;
      const next = values.map((v,i) => v === null ? null : from[i]! + (v - from[i]!) * blend);
      last.current = next;
      setDrawing(next);
      animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animation);
  }, [values, limit]);
  return drawing;
}

function MiniTrend({ cells, max, focus }: { cells: Row["cells"]; max: number; focus: number }) {
  const runs = paths(cells.map(c => c.count), max);
  const count = cells[focus].count;
  return <span aria-hidden className="tc-mini">
    <svg preserveAspectRatio="none" viewBox="0 0 100 100">
      {runs.map(r => r.single
        ? <path key={r.key} d={"M" + r.first.x + "," + r.first.y + " h.1"} strokeWidth="4" />
        : <path key={r.key} d={r.line} strokeWidth="1.7" />)}
    </svg>
    {count !== null && <i style={{left:xAt(focus,cells.length)+"%", top:yAt(count,max)+"%"}} />}
  </span>;
}

// With one reporting month, show the count out of the usable filings.
// One arc per territory. No percentage extrapolated from a small sample.
function MonthDial({count, total}: { count: number; total: number }) {
  const id = useId().replace(/:/g,"");
  const step = 280 / total;
  const gap = total > 1 ? Math.min(3, step * .18) : 0;
  return <div className="tc-dial">
    <svg aria-hidden viewBox="0 0 200 200" fill="none">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="var(--k-accent)" />
          <stop offset="100%" stopColor="var(--kw-accent)" />
        </linearGradient>
      </defs>
      {Array.from({length:total}, (_, i) =>
        <g key={i} strokeWidth="16" strokeDasharray={(step-gap)+" 360"}
          transform={"rotate("+(130+i*step+gap/2)+" 100 100)"}
          style={{"--tc-order":i/total} as Style}>
          <circle cx="100" cy="100" r="86" pathLength="360" stroke="var(--tc-soft)"/>
          <circle cx="100" cy="100" r="86" pathLength="360" stroke={"url(#"+id+")"} strokeOpacity={i < count ? 1 : 0}/>
        </g>)}
    </svg>
    <span className="tc-window"><strong key={count}>{count}</strong></span>
    <span>of {quantity(total)}</span>
  </div>;
}

interface ChartProps {
  trends: Trends;
  topic: Row;
  month: string;
  current: string;
  source: ReactNode;
  empty: ReactNode;
  select: (key: TrendKey, month: string) => void;
  coverage: (month: string) => void;
}

export default function TrendChart({trends, topic, month, current, source, empty, select, coverage}: ChartProps) {
  const { rows, coverage: periods } = trends;
  const index = periods.findIndex(p => p.month === month);
  const observed = periods.filter(p => p.used.length);
  const canShow = !!observed.length;
  const single = observed.length === 1;
  const [hover, setHover] = useState<number | null>(null);
  const focus = observed.length > 1 ? hover ?? index : index;
  const point = topic.cells[focus];
  const period = periods[focus];
  const values = useMemo(() => topic.cells.map(c => c.count), [topic]);
  const max = Math.max(1, ...rows.flatMap(r => r.cells.map(c => c.count ?? 0)));
  const limit = max < 4 ? max : Math.ceil(max/3)*3;
  const steps = Math.min(3, limit);
  const previous = topic.cells[focus-1];
  const comparable = previous?.count != null && point.count !== null;
  const difference = comparable ? point.count! - previous.count! : 0;
  const sameCoverage = comparable && period.used.length === periods[focus-1].used.length &&
    period.used.every(s => periods[focus-1].used.some(p => p.territory === s.territory));
  const missing = period.received ? "No usable reports" : "No reports received";
  const drawing = useDrawing(values,limit);
  const id = useId().replace(/:/g,"");
  const segments = paths(drawing,limit);
  const displayed = drawing[focus];
  const rowIndex = rows.indexOf(topic);
  const x = xAt(focus,periods.length);
  const mode = point.month === current ? " · In progress" : "";
  const label = monthLabel(point.month) + mode;
  const pin = (i: number) => {
    setHover(null);
    select(topic.topic.key, periods[i].month);
  };
  const reports = <button onClick={() => coverage(point.month)} aria-controls="an-reports">
    {period.received ? period.used.length + " of " + period.received + " reports used" : "View coverage"}
    <ChevronDown aria-hidden size={13}/>
  </button>;

  return <div className="tc-board an-panel">
    <section className="tc-feature" aria-label="Topic trends">
      <div className="tc-top">
        <div className="tc-heading">
          <h2 key={topic.topic.key} className="tc-in">{canShow ? topic.topic.label : "Topic trends"}</h2>
          {canShow && <>
            <ChevronDown size={17} aria-hidden />
            <select aria-label="Choose a topic" value={topic.topic.key}
              onChange={e => select(e.target.value as TrendKey, month)}>
              {rows.map(r => <option key={r.topic.key} value={r.topic.key}>{r.topic.label}</option>)}
            </select>
          </>}
        </div>
        {source}
      </div>
      {single && <>
        <div className="tc-single">
          {point.count !== null && <MonthDial count={point.count} total={period.used.length} />}
          <div className="tc-context">
            <time dateTime={point.month}>{label}</time>
            <p>{point.count === null ? missing : "One month of data"}</p>
            {reports}
          </div>
        </div>
        <div className="tc-dates" role="group" aria-label="Months in this period">
          {periods.map((p,i) => <button key={p.month} aria-pressed={i === index}
            aria-label={monthLabel(p.month) + (p.used.length ? differenceHint(topic.cells[i]) : ", no data")}
            data-diff={topic.cells[i].differenceCount || undefined}
            data-gap={!p.used.length || undefined} onClick={() => pin(i)}>
            {short(p.month)}
          </button>)}
        </div>
      </>}
      {canShow && !single && <>
        <div className="tc-headline">
          <div className="tc-reading">
            <span className="tc-window">
              <strong key={point.count ?? "gap"}>{point.count ?? "—"}</strong>
            </span>
            <span>{point.count === null ? missing : point.count === 1 ? "territory" : "territories"}</span>
            {sameCoverage && point.month !== current && difference !== 0 &&
              <span className="tc-change" key={point.month + topic.topic.key}>
                {difference > 0 ? <ArrowUpRight size={17} aria-hidden /> : <ArrowDownRight size={17} aria-hidden />}
                {difference > 0 ? "+" : "−"}{Math.abs(difference)} vs {short(previous.month)}
              </span>}
          </div>
          <div className="tc-context">
            <time dateTime={point.month}>{label}</time>
            <span aria-hidden>·</span>
            {reports}
          </div>
        </div>

        <div className="tc-plot" data-length={periods.length}>
          <div className="tc-inner">
            <div aria-hidden className="tc-grid">
              {Array.from({length:steps+1}, (_, i) => <div key={i}
                data-near={displayed != null && Math.abs(i/steps*100 - yAt(displayed,limit)) < 14 || undefined}
                style={{top:(i/steps*100)+"%"}}>
                <span>{limit - i*limit/steps}</span>
              </div>)}
            </div>
            <div className="tc-canvas" aria-hidden>
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
                <defs>
                  <linearGradient id={id+"-fill"} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="var(--k-accent)" stopOpacity=".29" />
                    <stop offset="64%" stopColor="var(--k-accent)" stopOpacity=".07" />
                    <stop offset="100%" stopColor="var(--k-accent)" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id={id+"-ink"} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0">
                    <stop stopColor="var(--k-accent)" />
                    <stop offset="100%" stopColor="var(--kw-accent)" />
                  </linearGradient>
                </defs>
                {segments.filter(r => !r.single).map(r => <g key={r.key}>
                  <path d={r.area} fill={"url(#"+id+"-fill)"} />
                  <path className="tc-trace" d={r.line} stroke={"url(#"+id+"-ink)"} strokeWidth="3" />
                </g>)}
              </svg>
              {drawing.map((v,i) => v === null ? null : <i key={i} className="tc-dot"
                data-diff={topic.cells[i].differenceCount || undefined}
                style={{left:xAt(i,drawing.length)+"%",top:yAt(v,limit)+"%"}} />)}
            </div>
            <div className="tc-probe" aria-hidden style={{left:x+"%"}} data-gap={displayed == null || undefined}>
              {displayed != null && <i data-diff={point.differenceCount || undefined} style={{top:yAt(displayed,limit)+"%"}} />}
            </div>
            {displayed != null && <div aria-hidden className="tc-level" style={{top:yAt(displayed,limit)+"%"}}>
              <span>{point.count}</span>
            </div>}
            <input type="range" min={0} max={periods.length-1} step={1} value={index}
              aria-label={topic.topic.label + " by month"} aria-controls="an-reports"
              aria-valuetext={monthLabel(month) + differenceHint(topic.cells[index]) + ", " +
                (values[index] == null ? "No data" : quantity(values[index]!))}
              onPointerMove={e => {
                if (e.pointerType !== "mouse" || e.buttons) return;
                const rect = e.currentTarget.parentElement!.getBoundingClientRect();
                setHover(Math.min(periods.length-1, Math.max(0, Math.round(
                  (e.clientX - rect.left) / rect.width * (periods.length-1)))));
              }}
              onPointerLeave={() => setHover(null)} onPointerDown={() => setHover(null)}
              onPointerCancel={() => setHover(null)} onKeyDown={() => setHover(null)}
              onChange={e => pin(e.currentTarget.valueAsNumber)} onClick={e => pin(e.currentTarget.valueAsNumber)} />
            <div className="tc-axis">
              {periods.map((p,i) => <button key={p.month} className="tc-tick"
                data-gap={!p.used.length || undefined} aria-label={monthLabel(p.month)+differenceHint(topic.cells[i])}
                data-adjacent={Math.abs(i-focus) === 1 || undefined}
                aria-pressed={i === index} data-current={i === focus || undefined} onClick={() => pin(i)}
                style={{left:xAt(i,periods.length)+"%"}}>
                <span>{short(p.month)}</span>
              </button>)}
            </div>
          </div>
        </div>
      </>}
      {!canShow && <div className="tc-no-data">
        <div className="tc-calendar" aria-hidden><CalendarDays size={30} strokeWidth={1.5}/></div>
        {empty}
      </div>}
    </section>
    <section className="tc-topics" aria-labelledby="tc-list">
      <div className="tc-topics-head"><h2 id="tc-list">Topics</h2><span>{short(point.month)} {point.month.slice(0,4)}</span></div>
      <div className="tc-choices" data-empty={!canShow || undefined}
        style={{"--tc-row":rowIndex, "--tc-total": rows.length} as Style}>
        {rows.map((row,i) => {
          const c = row.cells[focus];
          return <button className="tc-choice" aria-pressed={canShow && row === topic} key={row.topic.key}
            disabled={!canShow} style={{"--tc-i":i} as Style}
            aria-label={row.topic.label + ", " + monthLabel(c.month) + ", " +
              (c.count == null ? "No data" : quantity(c.count)) + differenceHint(c)}
            onClick={() => select(row.topic.key,point.month)}>
            <span>{row.topic.label}</span>
            {single ? <span className="tc-bar" aria-hidden>
              {c.count !== null && <i style={{width:c.count/period.used.length*100+"%"}} />}
            </span> : <MiniTrend cells={row.cells} max={limit} focus={focus}/>}
            <strong key={c.count ?? "missing"} data-diff={c.differenceCount || undefined}>{c.count ?? "—"}</strong>
          </button>;
        })}
      </div>
      <span className="tc-note">Full Monthly reports only</span>
    </section>
  </div>;
}

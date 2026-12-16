import { useMemo } from "react";
import { Archive, Check, CircleDashed, Files, Minus } from "lucide-react";
import { monthLabel } from "../../lib/submissions";
import { filingGrid, type Filing, type Inspect } from "../../rework/analyticsReview";
import type { Submission } from "../../types/models";

const marks = {
  filed: {label:"Filed",icon:Check},
  imported: {label:"Imported",icon:Archive},
  duplicate: {label:"Multiple reports",icon:Files},
  pending: {label:"In progress",icon:CircleDashed},
  absent: {label:"No report on file",icon:Minus},
} as const;
type Kind = keyof typeof marks;
function kind({month,reports}: Filing, current:string):Kind {
  if (reports.length > 1) return "duplicate";
  if (reports.length) return reports[0].imported ? "imported" : "filed";
  return month === current ? "pending" : "absent";
}
const short = (month:string) => monthLabel(month).slice(0,3);
type Props = {
  reports:Submission[]; territories:string[]; current:string; end:string; territory:string; inspect:Inspect;
};

export default function ReportingHistory({reports,territories,current,end,territory,inspect}:Props) {
  const {months,rows} = useMemo(()=>filingGrid(reports,territories,end,6,territory),[reports,territories,end,territory]);
  const used = new Set(rows.flatMap(row=>row.cells.map(cell=>kind(cell,current))));
  const yearBreak = months[0].slice(0,4) !== end.slice(0,4);
  return <section className="an-panel ar-history" aria-labelledby="historyTitle">
    <header className="ar-history-head">
      <div><h2 id="historyTitle">Full Monthly reports</h2>
        <p>{monthLabel(months[0])} – {monthLabel(end)}{end===current && " · "+short(current)+" in progress"}</p></div>
      <div className="ar-key">
        {(Object.keys(marks) as Kind[]).filter(key=>used.has(key)).map(key=>{
          const {label,icon:Icon} = marks[key];
          return <span key={key} data-kind={key}><Icon size={14} aria-hidden/>{label}</span>;
        })}
      </div>
    </header>
    <div className="ar-month-grid">
      <div className="ar-strip ar-months" aria-hidden>
        <span>Territory</span>
        {months.map(month=><span key={month} data-live={month===current || undefined}>
          {short(month)}{yearBreak && " ’"+month.slice(2,4)}
        </span>)}
      </div>
      <ul key={end}>
        {rows.map(row=><li className="ar-strip" key={row.territory}>
          <strong>{row.territory}</strong>
          {row.cells.map(cell=>{
            const key = kind(cell,current);
            const {icon:Icon,label} = marks[key];
            const title = row.territory+" · "+monthLabel(cell.month)+" · "+label;
            return <div className="ar-month" data-kind={key} key={cell.month}>
              <small aria-hidden>{short(cell.month)}</small>
              {cell.reports.length ?
                <button title={title} aria-label={title} aria-haspopup="dialog" onClick={()=>inspect(cell)}>
                  <Icon size={17} aria-hidden/>{key==="duplicate" && <span>{cell.reports.length}</span>}
                </button> :
                <span title={title}><Icon size={16} aria-hidden/><span className="sr-only">{title}</span></span>}
            </div>;
          })}
        </li>)}
      </ul>
    </div>
    <footer className="ar-foot">Select a filing to open its report. A dash means no report is on file for that month.</footer>
  </section>;
}

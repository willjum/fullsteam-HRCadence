import { useRef, useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { monthLabel } from "../../lib/submissions";
import { comparisonLabel, type TopicDifference } from "../../rework/analytics";
import type { Submission } from "../../types/models";
import "./differences.css";

export function differenceCount(n: number) {
  return n + (n===1 ? " difference" : " differences");
}

// Period-wide, independent of the active point and the positive-only
// supporting report list. A single report may differ on multiple topics.
export default function TrendDifferences({items,open}:{
  items: TopicDifference[];
  open: (report: Submission) => void;
}) {
  const [expanded,setExpanded] = useState(false);
  const [limit,setLimit] = useState(5);
  const list = useRef<HTMLUListElement>(null);
  const reports = new Set(items.map(d=>d.report.id)).size;
  const flagged = items.filter(d=>d.aiOnly).length;
  const remaining = Math.min(5, items.length-limit);
  function more() {
    setLimit(limit+remaining);
    requestAnimationFrame(()=>list.current?.querySelectorAll("button")[limit]?.focus());
  }
  return <section className="an-diffs an-panel" aria-label="Differences between manager answers and AI flags">
    <button className="ad-summary" aria-expanded={expanded} aria-controls="ad-details"
      onClick={()=>{setExpanded(!expanded); setLimit(5);}}>
      <i aria-hidden/>
      <span className="ad-heading">
        <strong>{differenceCount(items.length)} to review</strong>
        <span>{reports} {reports===1?"report":"reports"} · All topics</span>
      </span>
      <span className="ad-totals">
        {flagged>0 && <span>{flagged} AI only</span>}
        {items.length>flagged && <span>{items.length-flagged} manager only</span>}
      </span>
      <ChevronDown size={17} aria-hidden/>
    </button>
    <div id="ad-details" hidden={!expanded}>
      <ul ref={list}>
        {expanded && items.slice(0,limit).map(({report,topic,aiOnly})=>
          <li key={report.id+"-"+topic.key}>
            <button className="ad-row" aria-haspopup="dialog" onClick={()=>open(report)}>
              <strong>{report.territory}</strong>
              <span className="ad-topic">{topic.label}</span>
              <time dateTime={report.reportingMonth}>{monthLabel(report.reportingMonth)}</time>
              <span className="ad-pair" data-priority={aiOnly}>{comparisonLabel(aiOnly)}</span>
              <span className="sr-only">View submission</span><ArrowUpRight size={16} aria-hidden/>
            </button>
          </li>
        )}
      </ul>
      {remaining>0 && <button className="ad-more" onClick={more}>Show {remaining} more<ChevronDown size={15} aria-hidden/></button>}
    </div>
  </section>;
}

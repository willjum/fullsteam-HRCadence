import { useMemo } from "react";
import { ArrowUpRight, ChevronDown, Clock3, Info, TriangleAlert } from "lucide-react";
import { monthLabel, TYPE_LABELS } from "../../lib/submissions";
import { useViewState } from "../../lib/workspace";
import { activityAge, followFilters, openWork, type FollowFilter } from "../../rework/analyticsReview";
import { REVIEW_LABEL } from "../../rework/queue";
import type { AppUser, Submission } from "../../types/models";

const filters = Object.keys(followFilters) as FollowFilter[];
const activityDate = new Intl.DateTimeFormat("en-US",{
  timeZone:"America/Los_Angeles",year:"numeric",month:"short",day:"numeric",
  hour:"numeric",minute:"2-digit",timeZoneName:"short",
});
const description: Record<FollowFilter,string> = {
  all:"All unresolved work in your review queue",
  hr:"New, in review or awaiting HR after a reply",
  manager:"HR asked a question and is waiting for a reply",
  previous:"Open work from earlier reporting months",
  urgent:"Unresolved urgent flags and updates marked urgent",
};
interface Props {
  me:AppUser; submissions:Submission[]; current:string; now:number;
  territory:string; open:(id:string)=>void;
}

export default function FollowThrough({me,submissions,current,now,territory,open}: Props) {
  const [filter,choose] = useViewState("followFilter","all");
  const groups = useMemo(()=>openWork(submissions,me,current,now,territory),[submissions,me,current,now,territory]);
  const rows = groups[filter];

  return <section className="an-panel ar-follow" aria-label="Follow-through">
    <div className="ar-follow-tabs" role="group" aria-label="Open work">
      {filters.map(key=><button key={key} aria-pressed={filter===key} data-kind={key}
        onClick={()=>choose(key)}>{followFilters[key]} <span>{groups[key].length}</span></button>)}
    </div>
    <div className="ar-follow-head">
      <label className="an-picker">
        <Clock3 size={16} aria-hidden/><span>{followFilters[filter]} · {rows.length}</span><ChevronDown size={15} aria-hidden/>
        <select aria-label="Open work" value={filter} onChange={e=>choose(e.target.value as FollowFilter)}>
          {filters.map(key=><option key={key} value={key}>{followFilters[key]} · {groups[key].length}</option>)}
        </select>
      </label>
      <div role="status"><h2>{filter === "all" ? "Open updates" : followFilters[filter]}</h2>
        <p>{description[filter]} · Oldest activity first</p></div>
    </div>
    {rows.length ? <>
      <div className="ar-columns" aria-hidden><span>Territory & update</span><span>Next step</span><span>Last activity</span></div>
      <ul className="ar-work" key={filter}>
        {rows.map(({item,urgent,state,previous,activityTime,activity}) =>
          <li key={item.id}>
            <button onClick={()=>open(item.id)} aria-haspopup="dialog">
              <span className="ar-work-name">
                <strong>{item.territory}</strong>
                <small>{TYPE_LABELS[item.type]} · {monthLabel(item.reportingMonth)}</small>
              </span>
              <span className="ar-step">
                <span>{state === "waiting" ? "With manager" : "With HR"}</span>
                <small>
                  {urgent && <b><TriangleAlert size={13} aria-hidden/>Urgent</b>}
                  {state !== "waiting" && REVIEW_LABEL[state]}
                  {previous && <span>Carryover</span>}
                </small>
              </span>
              <time dateTime={activity} title={Number.isFinite(activityTime) ? activityDate.format(activityTime) : undefined}>
                <Clock3 size={14} aria-hidden/>{activityAge(activityTime,now)}
              </time>
              <ArrowUpRight size={16} aria-hidden/>
            </button>
          </li>)}
      </ul>
    </> : <p className="ar-none">{groups.all.length ? "No open updates match this filter." : "No open updates for this selection."}</p>}
    <details className="ar-foot">
      <summary><Info size={14} aria-hidden/> How follow-through works</summary>
      <p>Each open update is with HR or the manager. Urgent and carryover can overlap either group.
        A manager’s reply returns a question to HR. Activity includes filing, notes and status changes.
        Automatic emails and summaries don’t reset the clock.</p>
      <p>Personal submissions and historical items outside the review queue are excluded.</p>
    </details>
  </section>;
}

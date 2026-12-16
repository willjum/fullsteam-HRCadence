import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  ArrowDown, ArrowUpRight, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight,
  Clock3, Files, Flag, Inbox, MapPin, MessageCircle, Minus, Send, X,
} from "lucide-react";
import { currentReportingMonth } from "../../forms/registry";
import { useNav } from "../../lib/navigation";
import { monthLabel, TYPE_LABELS, useSubmissions } from "../../lib/submissions";
import { replyLabel } from "../../lib/ticket";
import { useUi } from "../../lib/ui";
import { REVIEW_LABEL, territoryState } from "../../rework/queue";
import { comparisonLabel, type TrendKey, type TrendSource } from "../../rework/analytics";
import type { ListEntry } from "../../rework/submissionList";
import { useTheme } from "../../theme/ThemeContext";
import type { AppUser, Submission } from "../../types/models";
import SubmissionDrawer from "../drawer/SubmissionDrawer";
import { monthlyTopics, territoryProfile, type Profile } from "./territory";
import "./profiles.css";

type Detail = { id: string; tab: "timeline" | "details" };
type Filter = "history" | "open" | "resolved" | {month: string} | {topic: TrendKey};
const day = new Intl.DateTimeFormat("en-US",{timeZone:"America/Los_Angeles", month:"short", day:"numeric", year:"numeric"});
const shortMonth = (key: string) => monthLabel(key).slice(0,3);
const conversation = (row: ListEntry) => row.state === "waiting" || row.state === "replied";

function stateLabel(row: ListEntry) {
  if (row.historical) return "Legacy pending";
  if (!row.own) return REVIEW_LABEL[row.state];
  return replyLabel(row.item,true) ?? (row.item.status === "pending" ? "Submitted" : REVIEW_LABEL[row.state]);
}

export default function TerritoryWorkspace({me}: {me: AppUser}) {
  const {params, setPage} = useNav();
  const {submissions, loading, error} = useSubmissions(me);
  const [now,setNow] = useState(Date.now);
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()),60000);
    return () => window.clearInterval(tick);
  },[]);
  const name = params.t ?? "";
  const month = currentReportingMonth();
  const profile = useMemo(() => territoryProfile(me,submissions,name,month,now),[me,submissions,name,month,now]);
  if (error) return <p role="alert">We couldn’t load updates. Refresh the page to try again.</p>;
  if (loading) return <p role="status">Loading territory…</p>;
  if (!profile) return <div className="pf-unavailable">This territory is unavailable.{" "}
    <button onClick={()=>setPage("dashboard")}>Back to home</button></div>;
  return <TerritoryView key={JSON.stringify([name,me.role,me.territories,me.ownTerritory])} profile={profile}/>;
}

function TerritoryView({profile}: {profile: Profile}) {
  const {theme} = useTheme();
  const {setPage} = useNav();
  const {setDrawerOpen} = useUi();
  const {name,areas,history,calendar,month,personal,onRoster,byId,open} = profile;
  const [ticket,setTicket] = useState<Detail|null>(null);
  const [filter,setFilter] = useState<Filter>("history");
  const [limit,setLimit] = useState(8);
  const [source,setSource] = useState<TrendSource>("answers");
  const trends = useMemo(()=>monthlyTopics(profile,source),[profile,source]);
  const {differences} = trends;
  const list = useRef<HTMLElement>(null);
  const reports = useRef<HTMLElement>(null);
  const selected = ticket && byId.get(ticket.id)?.item;
  const isOpen = !!selected;
  useEffect(()=>{
    if (!isOpen) return;
    setDrawerOpen(true);
    return ()=>setDrawerOpen(false);
  },[isOpen,setDrawerOpen]);

  function focus(node: HTMLElement|null) {
    node?.focus({preventScroll:true});
    node?.scrollIntoView({block:"start"});
  }
  function choose(next: Filter, jump=false) {
    setFilter(next);
    setLimit(8);
    if (jump) requestAnimationFrame(()=>focus(list.current));
  }
  function inspect(key: string, items: Submission[]) {
    if (items.length===1) setTicket({id:items[0].id, tab:"details"});
    else if (items.length) choose({month:key},true);
  }
  const current = calendar[calendar.length-1].reports;
  const latest = current.length===1 ? byId.get(current[0].id) : undefined;
  const missing = territoryState(undefined,month)==="missing";
  const monthStatus = latest ? stateLabel(latest) : current.length>1 ? current.length+" reports" :
    missing ? "Missing" : "Awaiting update";
  const topic = typeof filter==="object" && "topic" in filter ? trends.rows.find(r=>r.topic.key===filter.topic) : null;
  const filing = typeof filter==="object" && "month" in filter ? calendar.find(c=>c.month===filter.month) : null;
  const evidence = topic?.cells.flatMap(cell=>cell.items) ?? filing?.reports;
  const rows = evidence ? history.filter(row=>evidence.some(item=>item.id===row.item.id)) :
    typeof filter==="string" ? profile[filter] : history;
  const detail = topic ? topic.topic.label+" · "+(source==="answers"?"Manager answers":"AI flags")
    : filing ? monthLabel(filing.month)+" · Monthly reports" : "";
  const used = trends.coverage.filter(c=>c.used.length).length;
  const urgent = open.filter(row=>row.urgent).length;
  const tabs = [
    {id:"history",label:"All updates"}, {id:"open",label:"Open"}, {id:"resolved",label:"Resolved"},
  ] as const;
  const changeArea = (t:string) => setPage("territory",{t});
  return <div className="pf pf-territory" style={{
    "--pf-good":theme.badgeApprovedText, "--pf-warning":theme.badgePendingText,
    "--pf-info":theme.badgeTravelText, "--pf-soft":theme.rowAvatarBg,
  } as CSSProperties}>
    <div className="pf-heading">
      <div className="pf-area">
        <span className="pf-pin"><MapPin aria-hidden size={27} strokeWidth={1.7}/></span>
        <div>
          <div className="pf-name"><h2>{name}</h2>
            {areas.some(t=>t!==name) && <label className="pf-select">
              <ChevronDown size={20} aria-hidden/>
              <select aria-label="Switch territory" value={name} onChange={e=>changeArea(e.target.value)}>
                {!areas.includes(name) && <option value={name}>{name}</option>}
                {areas.map(t=><option key={t} value={t}>{t}</option>)}
              </select>
            </label>}
          </div>
          <p>{personal ? "Only your own submissions are visible." : !onRoster ? "Historical territory" :
            <>Monthly report <span>·</span> {monthLabel(month)}</>}</p>
        </div>
      </div>
      {!personal && onRoster && (current.length ?
        <button className="pf-current" onClick={()=>inspect(month,current)}>
          <span>{monthStatus}</span>{current.length===1 ? "Open report" : "View reports"}<ArrowUpRight size={16} aria-hidden/>
        </button> :
        <span className="pf-due" data-late={missing}><Clock3 size={16} aria-hidden/>{monthStatus}</span>)}
      {!personal && <button className="pf-jump" onClick={()=>focus(reports.current)}>Monthly history <ArrowDown size={15} aria-hidden/></button>}
    </div>

    <div className="pf-layout" data-personal={personal}>
      <section className="pf-panel pf-updates" tabIndex={-1} ref={list} aria-label="Submission history">
        <div className="pf-list-head">
          <h3>{personal?"Your submissions":"Submission history"}</h3>
          <p>{filter==="open" ? urgent ? <span className="pf-danger"><Flag size={13} aria-hidden/>{urgent} urgent</span> : "Review queue order"
            : detail ? rows.length+(rows.length===1?" report":" reports") : "Latest activity first"}</p>
        </div>
        {!personal && <div className="pf-filters" role="group" aria-label="Submission status">
          {tabs.map(({id,label})=><button key={id} aria-pressed={filter===id} onClick={()=>choose(id)}>
            {label} <span>{profile[id].length}
              {id==="open" && urgent>0 && <Flag className="pf-danger" size={12} aria-label={urgent+" urgent"}/>}
            </span>
          </button>)}
        </div>}
        {detail && <div className="pf-detail">
          <span>{detail}</span><button aria-label="Clear filter" onClick={()=>choose("history",true)}><X size={16} aria-hidden/></button>
        </div>}
        <div className="pf-list" aria-live="polite">
          {rows.length ? rows.slice(0,limit).map(row=><HistoryRow key={row.item.id} row={row}
            showDate={!!filing} onOpen={()=>setTicket({id:row.item.id,tab:conversation(row) && !evidence?"timeline":"details"})}/>) :
            <div className="pf-empty"><Inbox aria-hidden size={24}/>
              {!history.length ? personal ? "You haven’t submitted any updates here." : "No submissions on file yet." :
                filter==="open" ? "No open reviews for this territory." : filter==="resolved" ? "No resolved submissions yet." : "No matching reports."}
            </div>}
        </div>
        {rows.length>limit && <button className="pf-more" onClick={()=>{
          setLimit(limit+8);
          requestAnimationFrame(()=>list.current?.querySelectorAll<HTMLButtonElement>(".pf-row")[limit]?.focus());
        }}>Show {Math.min(rows.length-limit,8)} more <ChevronDown size={15} aria-hidden/></button>}
      </section>
      {!personal && <aside className="pf-panel pf-reports" aria-labelledby="pf-calendar" tabIndex={-1} ref={reports}>
        <div className="pf-calendar">
          <h3 id="pf-calendar">Monthly history</h3>
          <p>{monthLabel(calendar[0].month)} – {monthLabel(month)}</p>
          <div className="pf-months">
            {calendar.map(({month:key,reports:items})=>{
              const single = items.length===1 ? byId.get(items[0].id) : undefined;
              const filingLabel = single ? stateLabel(single) : items.length ? items.length+" reports" : "No report on file";
              const label = monthLabel(key)+" · "+filingLabel;
              return <button key={key} disabled={!items.length} title={label} aria-label={label}
                data-current={key===month} onClick={()=>inspect(key,items)}>
                <span>{single ? <Check size={16} strokeWidth={2.5} aria-hidden/> : items.length ?
                  <Files aria-hidden size={16}/> : <Minus aria-hidden size={13}/>}</span>
                {shortMonth(key)}
              </button>;
            })}
          </div>
          <div className="pf-key"><span><Check size={13} aria-hidden/> On file</span>
            {calendar.some(c=>!c.reports.length) && <span><Minus size={13} aria-hidden/> No report</span>}
            {calendar.some(c=>c.reports.length>1) && <span><Files size={13} aria-hidden/> Multiple</span>}
          </div>
        </div>
        <div className="pf-pattern">
          <h3>Monthly topics</h3>
          <div className="pf-source" role="group" aria-label="Topic source">
            {(["answers","flags"] as const).map(id=><button key={id} aria-pressed={source===id} onClick={()=>{
              if (source!==id && topic) choose("history");
              setSource(id);
            }}>{id==="answers"?"Manager answers":"AI flags"}</button>)}
          </div>
          {used ? <>
            <p>{used} of 6 months with {source==="answers"?"answers":"flags"}. Select a topic to see reports.</p>
            <div className="pf-chart" key={source}>
              <div className="pf-scale" aria-hidden><span/>{calendar.map(c=><span key={c.month}>{shortMonth(c.month)}</span>)}</div>
              {trends.rows.map(r=>{
                const hits = r.cells.filter(c=>c.count).map(c=>monthLabel(c.month));
                const different = differences.filter(d=>d.topic.key===r.topic.key);
                const comparison = different.map(d=>monthLabel(d.report.reportingMonth)+" · "+comparisonLabel(d.aiOnly));
                return <button key={r.topic.key} disabled={!hits.length} aria-pressed={topic?.topic.key===r.topic.key}
                  aria-label={r.topic.label+" · "+hits.length+" of "+used+(hits.length?" · "+hits.join(", "):"")+
                    (comparison.length?". Differences. "+comparison.join(". "):"")}
                  onClick={()=>choose({topic:r.topic.key},true)}>
                  <span>{r.topic.label}</span>
                  {r.cells.map(c=>{
                    const difference = different.find(d=>d.report.reportingMonth===c.month);
                    const label = difference ? comparisonLabel(difference.aiOnly) :
                      c.count===null ? "No data" : c.count ? "Raised" : "Not raised";
                    return <span key={c.month} className="pf-cell" data-value={c.count??"gap"} aria-hidden
                      data-diff={c.differenceCount || undefined} title={monthLabel(c.month)+" · "+label}/>;
                  })}
                </button>;
              })}
            </div>
            <div className="pf-key">
              <span><i className="pf-cell" data-value="1"/>{source==="answers"?"Yes":"Flagged"}</span>
              <span><i className="pf-cell" data-value="0"/>{source==="answers"?"No":"Not flagged"}</span>
              {used<6 && <span><i className="pf-cell" data-value="gap"/>No data</span>}
              {differences.length>0 && <span><i className="pf-cell" data-diff data-value="0" aria-hidden/>Difference</span>}
            </div>
          </> : <p className="pf-none">{!calendar.some(c=>c.reports.length) ? "No monthly reports on file for this period." :
            source==="answers" ? "No recorded Yes or No answers for this period. Open a report to read the original." :
            "No complete sets of AI flags for this period."}</p>}
          {calendar.some(c=>c.reports.length>1) && <p className="pf-note">Months with multiple reports are excluded. Select the month above to see each filing.</p>}
        </div>
        {differences.length>0 && <TopicDifferences differences={differences}
          onOpen={id=>setTicket({id,tab:"details"})}/>}
      </aside>}
    </div>
    {selected && ticket && <SubmissionDrawer submission={selected} initialTab={ticket.tab} onClose={()=>setTicket(null)}/>}
  </div>;
}

function TopicDifferences({differences,onOpen}:{
  differences:ReturnType<typeof monthlyTopics>["differences"]; onOpen:(id:string)=>void;
}) {
  const [expanded,setExpanded] = useState(false);
  const firstExtra = useRef<HTMLButtonElement>(null);
  const limit = 3;
  const count = differences.length;
  return <section className="pf-differences" aria-labelledby="pf-diff-heading">
    <h3 id="pf-diff-heading">{count} {count===1?"difference":"differences"} to review</h3>
    {differences.slice(0,expanded?count:limit).map(({topic,report:{reportingMonth:month,id},aiOnly},index)=>
      <button key={topic.key+month} className="pf-diff" aria-haspopup="dialog" ref={index===limit?firstExtra:null}
        onClick={()=>onOpen(id)}>
        <span>
          <strong>{topic.label} <span>· {monthLabel(month)}</span></strong>
          <span data-priority={aiOnly}>{comparisonLabel(aiOnly)}</span>
        </span>
        <span className="sr-only">View submission</span><ArrowUpRight size={16} aria-hidden/>
      </button>
    )}
    {count>limit && <button className="pf-diff-more" aria-expanded={expanded} onClick={()=>{
      setExpanded(!expanded);
      if (!expanded) requestAnimationFrame(()=>firstExtra.current?.focus());
    }}>{expanded?"Show fewer":"Show "+(count-limit)+" more"}<ChevronDown size={15} aria-hidden/></button>}
  </section>;
}

function HistoryRow({row,showDate,onOpen}:{row:ListEntry;showDate:boolean;onOpen:()=>void}) {
  const {item,urgent,own,state,activityTime,filedTime}=row;
  const Icon = item.type==="urgent_flag" ? Flag : item.type==="mid_month" ? Send : CalendarDays;
  const time = showDate ? filedTime : activityTime;
  return <button className="pf-row" aria-haspopup="dialog" onClick={onOpen} data-urgent={urgent}>
    <span className="pf-kind"><Icon size={18} aria-hidden/></span>
    <span className="pf-info">
      <strong>{TYPE_LABELS[item.type]} · {monthLabel(item.reportingMonth)}</strong>
      <span>{own?"Filed by you":item.submitterName}{item.imported && " · Imported"}</span>
    </span>
    <span className="pf-activity">
      <span data-state={own && item.status==="pending" ? "pending" : state}>
        {urgent && <span className="pf-danger"><Flag size={12} aria-hidden/>Urgent</span>}
        {conversation(row) ? <MessageCircle size={14} aria-hidden/> : state==="resolved" ? <CheckCircle2 size={14} aria-hidden/> : null}
        {stateLabel(row)}
      </span>
      <time dateTime={showDate?item.createdAt:row.activity}><span className="sr-only">{showDate?"Filed":"Last activity"} </span>
        {Number.isFinite(time)?day.format(time):"Date unavailable"}</time>
    </span>
    <ChevronRight size={15} aria-hidden/>
  </button>;
}

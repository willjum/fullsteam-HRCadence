import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  ArrowUpRight, CalendarDays, CalendarRange, ChartSpline, ChevronDown, ChevronLeft,
  ChevronRight, Clock3, ListChecks, Map as MapIcon, Table2, X,
} from "lucide-react";
import { currentReportingMonth } from "../../forms/registry";
import { useNav } from "../../lib/navigation";
import { monthLabel, useSubmissions } from "../../lib/submissions";
import { useUi } from "../../lib/ui";
import { useViewState } from "../../lib/workspace";
import { reviewScope, shiftMonth, type TrendFilters } from "../../rework/analytics";
import type { AnalyticsView, Filing } from "../../rework/analyticsReview";
import { reviewable } from "../../rework/queue";
import { useTheme } from "../../theme/ThemeContext";
import type { AppUser, Submission } from "../../types/models";
import SubmissionDrawer from "../drawer/SubmissionDrawer";
import { useDialogFocus } from "../ui/useDialogFocus";
import TopicTrends from "./TopicTrends";
import AnswerComparison from "./AnswerComparison";
import FollowThrough from "./FollowThrough";
import ReportingHistory from "./ReportingHistory";
import "./analyticsReview.css";

const views = [
  {id:"trends", label:"Trends", compact:"Trends", icon:ChartSpline},
  {id:"answers", label:"Compare answers", compact:"Answers", icon:ListChecks},
  {id:"follow", label:"Follow-through", compact:"Open work", icon:Clock3},
  {id:"history", label:"Reporting history", compact:"History", icon:CalendarRange},
] as const;

const short = (m: string) => monthLabel(m).slice(0, 3);
function rangeLabel(end: string, count: number) {
  if (count === 1) return monthLabel(end);
  const start = shiftMonth(end, 1 - count);
  const year = end.slice(0,4);
  return short(start) + (start.startsWith(year) ? "" : " " + start.slice(0,4)) + " – " + short(end) + " " + year;
}

interface ControlsProps {
  filters: TrendFilters;
  change: (patch: Partial<TrendFilters>) => void;
  ends: string[];
  territories: string[];
  section: AnalyticsView;
  view: "chart" | "table";
  setView: (next: "chart" | "table") => void;
}
function PeriodControls({ filters, change, section, ends, territories, view, setView }: ControlsProps) {
  const { end, territory } = filters;
  const span = section === "history" ? 6 : section === "answers" && !territory ? 1 : filters.span;
  const index = ends.indexOf(end);
  return <div className="an-controls" role="group" aria-label="Reporting filters">
    {section === "follow" ?
      <div className="ar-current"><span/> Open now <small>All months · All update types</small></div> :
      <div className="an-date">
      <button aria-label="Move back one month" disabled={index === ends.length - 1}
        onClick={() => change({end: ends[index + 1]})}><ChevronLeft size={18} aria-hidden /></button>
      <label className="an-picker">
        <CalendarDays size={17} aria-hidden />
        <span>{rangeLabel(end, span)}</span>
        {span === 1 && <span className="ar-short-date" aria-hidden>{short(end)} {end.slice(0,4)}</span>}
        <ChevronDown size={15} aria-hidden />
        <select value={end} aria-label="Reporting period" onChange={e => change({end: e.target.value})}>
          {ends.map((m, i) => <option value={m} key={m}>
            {rangeLabel(m, span)}{i === 0 ? " (in progress)" : ""}
          </option>)}
        </select>
      </label>
      <button aria-label="Move forward one month" disabled={index <= 0}
        onClick={() => change({end: ends[index - 1]})}><ChevronRight size={18} aria-hidden /></button>
    </div>}
    {(section === "trends" || section === "answers" && !!territory) && <div className="an-length" role="group" aria-label="Number of months" data-span={span}>
      {([3, 6, 12] as const).map(n => <button key={n} aria-pressed={span === n} aria-label={n + " months"}
        onClick={() => change({span: n})}>{n}<span> months</span></button>)}
    </div>}
    <label className="an-picker an-area" data-filtered={!!territory || undefined}>
        <MapIcon size={16} aria-hidden /><span>{territory || "All territories · " + territories.length}</span><ChevronDown size={15} aria-hidden />
      <select aria-label="Filter by territory" value={territory} onChange={e => change({ territory: e.target.value })}>
        <option value="">All territories</option>
        {territories.map(t => <option value={t} key={t}>{t}</option>)}
      </select>
    </label>
    {section === "trends" && <div className="tc-toggle" role="group" aria-label="Trend view">
      <button aria-label="Chart view" title="Chart view" aria-pressed={view === "chart"}
        onClick={() => setView("chart")}><ChartSpline size={17} aria-hidden /></button>
      <button aria-label="Table view" title="Table view" aria-pressed={view === "table"}
        onClick={() => setView("table")}><Table2 size={17} aria-hidden /></button>
    </div>}
    {section === "history" && end !== ends[0] &&
      <button className="ar-jump ar-latest" onClick={() => change({end: ends[0]})}>Latest</button>}
  </div>;
}

function Originals({filing, open, close}: {filing:Filing; open:(s:Submission)=>void; close:()=>void}) {
  const dialog = useDialogFocus(close);
  return <dialog ref={dialog} className="ar-originals an-panel" aria-labelledby="ar-original-title"
    onClick={event => { if (event.target === dialog.current) close(); }}>
    <div>
      <header><h2 id="ar-original-title">Multiple reports</h2>
        <button aria-label="Close report choices" onClick={close}><X size={18} /></button></header>
      <p>{filing.territory} · {monthLabel(filing.month)}</p>
      <p>These reports count as one filing. Both comparisons and trends exclude their answers.</p>
      {filing.reports.map((item,i) => <button key={item.id} onClick={() => open(item)}>
        <span>Report {i+1} · {item.imported ? "Imported" : "Kalends"}</span>
        <small>{new Date(item.createdAt).toLocaleDateString("en-US",{timeZone:"America/Los_Angeles"})}</small>
        <ArrowUpRight size={15} aria-hidden/>
      </button>)}
    </div>
  </dialog>;
}

export default function AnalyticsWorkspace({me}: {me: AppUser}) {
  const {theme} = useTheme();
  const {params, setPage} = useNav();
  const {submissions,loading,error} = useSubmissions(me);
  const {setDrawerOpen} = useUi();
  const [now,setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()),60000);
    return () => window.clearInterval(timer);
  },[]);
  const current = currentReportingMonth();
  const section = views.find(v => v.id === params.view)?.id ?? "trends";
  const [,remember] = useViewState("analyticsView",section);
  useLayoutEffect(() => { remember(section); },[section,remember]);
  const [filters,setFilters] = useViewState("trendFilters", {
    end:shiftMonth(current,-1), span:3, territory:"", source:"answers",
  });
  const [question,setQuestion] = useViewState("answerTopic","hrResponseDelays");
  const [answerEnd,setAnswerEnd] = useViewState("answerEnd","");
  const [historyEnd,setHistoryEnd] = useViewState("historyEnd","");
  const [view,setView] = useViewState("trendView","chart");
  const [ticketId,setTicketId] = useState("");
  const [choice,setChoice] = useState<Pick<Filing,"month"|"territory"> | null>(null);
  const activeView = useRef<HTMLButtonElement>(null);
  const scope = useMemo(() => reviewScope(me,submissions,current),[me,submissions,current]);
  // An action in a ticket can remove it from Follow-through. Leave the
  // confirmation open until dismissal, but never retain a lost permission.
  const ticket = !loading && !error && (section === "follow"
    ? submissions.find(s => s.id === ticketId && reviewable(me,s))
    : scope.reports.find(s => s.id === ticketId));
  const isOpen = !!ticket;
  useEffect(() => {
    if (!isOpen) return;
    setDrawerOpen(true);
    return () => setDrawerOpen(false);
  }, [isOpen, setDrawerOpen]);
  useEffect(() => { setTicketId(""); setChoice(null); },[section]);

  if (error) return <p role="alert" style={{color:theme.urgentAlertText}}>We couldn’t load updates. Refresh the page to try again.</p>;
  if (loading) return <p role="status" style={{color:theme.emptySub}}>Loading analytics…</p>;
  if (!scope.territories.length) return <p role="status">No territories assigned for review.</p>;

  const {territory} = filters;
  const {reports,territories,ends} = scope;
  const end = section === "history" ? historyEnd || current : section === "answers" ?
    answerEnd || filters.end : filters.end;
  const selected = {...filters,end};
  const originals = choice && [...new Map(reports
    .filter(s => s.territory === choice.territory && s.reportingMonth === choice.month)
    .map(s => [s.id,s])).values()];
  function visit(next: AnalyticsView) {
    if (next !== section) setPage("analytics",next === "trends" ? {} : {view:next});
  }
  function change(patch: Partial<TrendFilters>) {
    if (patch.end && section === "history") setHistoryEnd(patch.end === current ? "" : patch.end);
    else if (patch.end && section === "answers") setAnswerEnd(patch.end);
    else setFilters({...filters,...patch});
  }
  function inspect(filing: Filing) {
    if (filing.reports.length > 1) setChoice({month:filing.month,territory:filing.territory});
    else if (filing.reports[0]) setTicketId(filing.reports[0].id);
  }
  function closeTicket() {
    setTicketId("");
    // Native dialog focus restoration handles a surviving trigger.
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) activeView.current?.focus({preventScroll:true});
    });
  }

  return <div className="an" data-section={section} style={{
    "--an-shadow":theme.panelShadow, "--an-wash":theme.brandAccentBg, "--an-tint":theme.brandAccentBorder,
    "--an-inset":theme.tableHeaderBg, "--an-warn":theme.badgePendingText,
    "--ar-danger":theme.badgeRejectedText, "--ar-safe":theme.badgeApprovedText,
  } as CSSProperties}>
    <div className="ar-nav" role="group" aria-label="Analytics views">
      {views.map(({id,label,compact,icon:Icon}) => <button key={id} aria-label={label}
        ref={section === id ? activeView : undefined}
        aria-pressed={section === id} onClick={() => visit(id)}>
        <Icon size={16} aria-hidden/><span>{label}</span><span>{compact}</span>
      </button>)}
    </div>
    <PeriodControls section={section} filters={selected} change={change} ends={ends}
      territories={territories} view={view} setView={setView}/>
    {section === "trends" && <TopicTrends current={current} filters={filters} setFilters={setFilters}
      reports={reports} view={view} open={s=>setTicketId(s.id)} compare={(key,month)=>{
        setQuestion(key); setAnswerEnd(month); visit("answers");
      }}/>}
    {section === "answers" && <AnswerComparison reports={reports} territories={territories} filters={selected}
      question={question} select={setQuestion} inspect={inspect} current={current}
      territory={name => change({territory:name})} latest={()=>setAnswerEnd(current)}/>}
    {section === "follow" && <FollowThrough submissions={submissions} me={me} territory={territory}
      current={current} now={now} open={setTicketId}/>}
    {section === "history" && <ReportingHistory reports={reports} territories={territories}
      current={current} end={end} territory={territory} inspect={inspect}/>}
    {choice && !!originals?.length && <Originals filing={{...choice,reports:originals}}
      open={s=>setTicketId(s.id)} close={()=>setChoice(null)}/>}
    {ticket && <SubmissionDrawer submission={ticket} onClose={closeTicket}
      initialTab={section === "follow" && ticket.status === "follow_up" ? "timeline" : "details"}/>}
  </div>;
}

import { useMemo, useState } from "react";
import {
  ArrowLeft, ArrowUpRight, BookOpen, ChartSpline, Check, ChevronDown, Clock3, Eye, EyeOff,
  LifeBuoy, LockKeyhole, MessagesSquare, NotebookText, Users,
} from "lucide-react";
import { topics, type TopicId } from "../../forms/monthly";
import { monthLabel } from "../../lib/submissions";
import { reportDifferences, type TrendFilters } from "../../rework/analytics";
import { comparison, managerAnswer, restrictedAnswer, type Filing, type Inspect } from "../../rework/analyticsReview";
import type { Submission } from "../../types/models";

const questions = {
  hrResponseDelays: {label:"HR response delays", icon:Clock3},
  sopUpdates: {label:"SOPs & training", icon:BookOpen},
  protectedLeave: {label:"Protected leave", icon:Users},
  exitInterview: {label:"Exit interviews", icon:NotebookText},
  supportNeeded: {label:"HR support", icon:LifeBuoy},
  recurringQuestions: {label:"Recurring questions", icon:MessagesSquare},
} as const;

type Props = {
  reports: Submission[]; territories: string[]; filters: TrendFilters; current: string;
  question: TopicId; select: (key:TopicId) => void;
  territory: (name:string) => void; inspect: Inspect; latest: () => void;
};

export default function AnswerComparison(props: Props) {
  const {reports,territories,filters,question,select} = props;
  const filings = useMemo(() => comparison(reports,territories,filters),[reports,territories,filters]);
  return <section className="ar-compare an-panel" aria-label="Compare answers">
    <div className="ar-questions">
      <h2>Monthly questions</h2>
      <div role="group" aria-label="Question">
        {topics.map(({id}) => {
          const {label,icon:Icon} = questions[id];
          return <button key={id} aria-pressed={question === id} onClick={() => select(id)}>
            <Icon aria-hidden size={17}/>{label}
          </button>;
        })}
      </div>
      <label className="an-picker">
        <BookOpen size={16} aria-hidden/><span>{questions[question].label}</span><ChevronDown size={16} aria-hidden/>
        <select aria-label="Question" value={question} onChange={e => select(e.target.value as TopicId)}>
          {topics.map(({id}) => <option key={id} value={id}>{questions[id].label}</option>)}
        </select>
      </label>
    </div>
    {/* Returning or changing the comparison always starts with prose hidden. */}
    <Answers {...props} filings={filings} key={JSON.stringify([question,filters.territory,filters.end,filters.span])}/>
  </section>;
}

function Answers({question,filters,filings,inspect,territory,current,latest,reports}: Props & {filings:Filing[]}) {
  const [reading,setReading] = useState(false);
  const [positive,setPositive] = useState(false);
  const across = !!filters.territory;
  const sensitive = restrictedAnswer(question);
  const rows = filings.map(filing => ({filing,...managerAnswer(filing,question,reading)}));
  const yes = rows.filter(row => row.label === "Yes");
  const no = rows.filter(row => row.label === "No").length;
  const showYes = positive && yes.length > 0;
  const visible = showYes ? yes : rows;
  const canRead = sensitive ? rows.some(row => row.filing.reports.length === 1)
    : rows.some(row => row.label === "Yes" || row.label === "Text only");
  const empty = !filings.some(f => f.reports.length);
  const newer = empty && filters.end !== current && reports.some(s => s.reportingMonth === current &&
    (!across || s.territory === filters.territory));
  const ask = topics.find(t=>t.id===question)!.ask;
  return <div className="ar-answers">
    <header className="ar-answer-head">
      <div className="ar-kicker" data-repeat={!across && filters.end !== current || undefined}>
        {across ? <button onClick={()=>territory("")}><ArrowLeft size={14} aria-hidden/>All territories</button> :
          <span>Full Monthly · {monthLabel(filters.end)}{filters.end === current && " · In progress"}</span>}
        {across && <span>{filters.territory}</span>}
      </div>
      <h2>{ask}</h2>
      <div className="ar-tools">
        <div className="ar-summary" role="status">
          {empty ? <span>No Full Monthly reports in this period.</span> :
            sensitive && !reading ? <span><LockKeyhole size={13} aria-hidden/>Answers hidden</span> :
            !yes.length && !no ? <span>No recorded Yes or No choices</span> :
            <><span><b>{yes.length}</b> Yes</span><span><b>{no}</b> No</span>
              {rows.length > yes.length + no && <span>{rows.length-yes.length-no} without a choice</span>}</>}
        </div>
        <div className="ar-actions">
          {newer && <button onClick={latest}>Include this month</button>}
          {!!yes.length && yes.length !== rows.length && <button aria-pressed={showYes} onClick={()=>setPositive(!showYes)}>
            {showYes && <Check size={14} aria-hidden/>}Yes only
          </button>}
          {canRead && <button className="ar-read" aria-pressed={reading} onClick={()=>{
            setReading(!reading);
            if (sensitive) setPositive(false);
          }}>
            {reading ? <EyeOff size={15} aria-hidden/> : <Eye size={15} aria-hidden/>}
            {reading ? "Hide answers" : sensitive ? "Show choices" : "Read answers"}
          </button>}
        </div>
      </div>
    </header>
    <ul className="ar-answer-list" aria-label={questions[question].label + " responses"}>
      {visible.map(({filing,label,text,context}) => {
        const title = across ? monthLabel(filing.month) : filing.territory;
        const direct = filing.reports.length === 1;
        // Never infer or annotate an individual employee event from the grouped topic.
        const difference = direct && !sensitive && reportDifferences(filing.reports[0])
          ?.find(d=>d.topic.fields.length===1 && d.topic.fields[0]===question);
        return <li key={JSON.stringify([filing.territory,filing.month])} data-reading={reading || undefined}>
          <div className="ar-answer-row">
            {across ? <strong>{title}{filing.month === current && <small>In progress</small>}</strong> :
              <button className="ar-across" onClick={()=>territory(filing.territory)}
                title="Compare this territory across months" aria-label={"Compare "+title+" across months"}>
                <span>{title}</span><ChartSpline size={15} aria-hidden/>
              </button>}
            <span className="ar-response">
              <span className="ar-choice" data-answer={label} data-diff={difference ? true : undefined}>{label}</span>
              {difference && <small className="ad-answer"><span className="sr-only">Difference · </span>
                {difference.aiOnly?"AI flagged":"No AI flag"}</small>}
              {direct && filing.reports[0].imported && <small>Imported</small>}
              {context && <small>{context}</small>}
            </span>
            {!!filing.reports.length && <button className="ar-open" title={direct?"Open report":"Choose a report"}
              aria-label={(direct?"Open ":"Choose report for ")+filing.territory+" · "+monthLabel(filing.month)}
              onClick={()=>inspect(filing)}><ArrowUpRight size={17} aria-hidden/></button>}
          </div>
          {text && <blockquote dir="auto">{text}</blockquote>}
        </li>;
      })}
    </ul>
    <footer className="ar-foot">
      {sensitive ? "Employee details are available only in the original report." :
        across ? "Each row shows one reporting month. Text-only reports have no recorded Yes or No." :
        "Select a territory to compare months. The arrow opens the original report."}
    </footer>
  </div>;
}

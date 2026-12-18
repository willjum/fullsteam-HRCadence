import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ShieldCheck } from "lucide-react";
import { currentReportingMonth, getType, reportingMonthOptions, TYPES } from "../forms/registry";
import { answerDetails, other, progress, sopOptions, topics, type Answers, type FollowUp } from "../forms/monthly";
import { quickFields, quickLimit, quickPayload } from "../forms/quickFields";
import { Panel } from "./Shared";
import type { Case } from "./Requests";
import type { Person } from "./resources";

type UpdateType = typeof TYPES[number]["id"];
type Props = { me: Person; onSend: (item: Case) => void; close: () => void };
const examples: Record<UpdateType, Answers> = {
  monthly_update: {
    hrResponseDelays: "No", sopUpdates: "Yes", training: "Yes",
    sopName: "Our new coordinators would like a walkthrough of the shift handoff procedure.",
    protectedLeave: "No", exitInterview: "No", supportNeeded: "No", recurringQuestions: "No",
  },
  mid_month: { sopUpdates: "The handoff training went well. Both shifts are using the new checklist." },
  urgent_flag: {
    urgentIssue: "The next shift starts in two hours and the scheduling system is offline. Can HR confirm how to record attendance?",
    urgentWho: "Shift supervisors and branch coordinators",
  },
};

function MonthlyQuestions({ answers, edit }: { answers: Answers; edit: (key: string, value: string) => void }) {
  function yesNo(id: string, label: string) {
    return <label>{label}
      <select required value={answers[id] ?? ""} onChange={e => edit(id, e.target.value)}>
        <option value="">Choose an answer</option><option>Yes</option><option>No</option>
      </select>
    </label>;
  }

  function followUp(field: FollowUp) {
    const { id, label, kind } = field;
    if (kind === "binary") return yesNo(id, label);
    if (kind === "multi") return <fieldset>
      <legend>{label} Choose all that apply.</legend>
      <div className="ih-actions">
        {sopOptions.map(([key, name]) => {
          const active = answers[key] === "Yes";
          return <button key={key} type="button" className={active ? "ih-primary" : "ih-plain"}
            aria-pressed={active} onClick={() => edit(key, active ? "" : "Yes")}>
            {active && <Check size={15} aria-hidden />}{name}
          </button>;
        })}
      </div>
    </fieldset>;
    const optional = kind === "date" || id === other.id;
    const props = {
      value: answers[id] ?? "", required: !optional, maxLength: quickLimit,
      placeholder: field.hint, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => edit(id, e.target.value),
    };
    return <label>{label}{optional && " (optional)"}
      {kind === "note" ? <textarea {...props} rows={2} /> : <input {...props} type={kind} />}
    </label>;
  }

  return <>
    <p className="ih-meta" role="status">{progress(answers)} of {topics.length} topics complete. Choose Yes to add details.</p>
    {topics.map(topic => <Fragment key={topic.id}>
      {yesNo(topic.id, topic.ask)}
      {answers[topic.id] === "Yes" && topic.fields.map(field =>
        <Fragment key={field.id}>{followUp(field)}</Fragment>)}
    </Fragment>)}
    {followUp(other)}
  </>;
}

export default function Territory({ me, onSend, close }: Props) {
  const [step, go] = useState<"edit" | "review" | "done">("edit");
  const [type, setType] = useState<UpdateType>("monthly_update");
  const [month, setMonth] = useState(currentReportingMonth);
  const [receipt, setReceipt] = useState("");
  const start = useRef<HTMLDivElement>(null);
  // Monthly answers and mid-month prose use the same topic keys but different formats.
  const [forms, setForms] = useState<Record<UpdateType, Answers>>({ monthly_update: {}, mid_month: {}, urgent_flag: {} });
  const answers = forms[type];
  const edit = (key: string, value: string) => setForms(prev => ({
    ...prev, [type]: { ...prev[type], [key]: value },
  }));
  const months = reportingMonthOptions();
  const period = type === "urgent_flag" ? currentReportingMonth() : month;
  const monthLabel = months.find(m => m.value === period)?.label ?? period;
  const prompt = getType(type).label + " · " + monthLabel;
  const fields = type === "monthly_update" ? [] : quickFields(type);
  const valid = type === "monthly_update" ? progress(answers) === topics.length : !!quickPayload(type, answers);

  function details(): Answers {
    if (type !== "monthly_update") {
      return Object.fromEntries(fields.filter(f => answers[f.id]?.trim()).map(f => [f.title, answers[f.id].trim()]));
    }
    const summary = Object.fromEntries(topics.map(topic => [
      topic.short, [answers[topic.id], answerDetails(topic, answers)].filter(Boolean).join("\n"),
    ]));
    if (answers[other.id]?.trim()) summary[other.label] = answers[other.id].trim();
    return summary;
  }

  useLayoutEffect(() => {
    start.current?.closest("dialog")?.scrollTo(0, 0);
    start.current?.focus({ preventScroll: true });
  }, [step]);

  function submit() {
    if (step !== "review" || receipt || !valid) return;
    const id = "HR-" + crypto.randomUUID().slice(0, 6).toUpperCase();
    onSend({
      id, kind: "territories", updateType: type, branch: me.branch, by: me.displayName, filer: me.email,
      submitted: Date.now(), status: "Pending Review", owner: "Unassigned", history: [], prompt, details: details(),
    });
    setReceipt(id);
    go("done");
  }

  return <Panel close={close} title={step === "done" ? "Added to the preview" : "Territory update"}
    kicker={step === "done" ? receipt : step === "review" ? "Review your update" : "New request"}>
    <div className="ih-step" tabIndex={-1} ref={start}>
      {step === "edit" ? <form className="ih-form" autoComplete="off" onSubmit={e => {
        e.preventDefault();
        if (valid) go("review");
      }}>
        <div className="ih-example">
          <span>Use fictional details only.</span>
          <button type="button" className="ih-inline" onClick={() => setForms(prev => ({ ...prev, [type]: examples[type] }))}>Fill example</button>
        </div>
        <p className="ih-meta">{me.branch} · {me.displayName}</p>
        <div className="ih-pair">
          <label>Update type
            <select value={type} onChange={e => setType(e.target.value as UpdateType)}>
              {TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </label>
          {type === "urgent_flag" ? <p className="ih-notice">Preview only. This won’t alert HR.</p> :
            <label>Reporting month
              <select value={month} onChange={e => setMonth(e.target.value)}>
                {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </label>}
        </div>
        {type === "monthly_update" ? <MonthlyQuestions answers={answers} edit={edit} /> : <>
          {type === "mid_month" && <p className="ih-meta">Complete at least one topic. Skip the rest.</p>}
          {fields.map(f => <label key={f.id}>{f.title}{type === "urgent_flag" && !f.required && " (optional)"}
            <textarea rows={f.required ? 4 : 2} required={f.required} maxLength={quickLimit}
              value={answers[f.id] ?? ""} onChange={e => edit(f.id, e.target.value)} placeholder={f.question} />
          </label>)}
        </>}
        <div className="ih-actions">
          <button type="button" className="ih-plain" onClick={close}>Cancel</button>
          <button className="ih-primary" disabled={!valid}>Review update <ArrowRight size={16} aria-hidden /></button>
        </div>
      </form> : step === "review" ? <>
        <p className="ih-meta">{me.branch} · {me.displayName}</p>
        <div className="ih-quote"><strong>{prompt}</strong>
          {Object.entries(details()).map(([label, value]) => <p key={label}><small>{label}</small>{value}</p>)}
        </div>
        <div className="ih-notice"><ShieldCheck size={17} aria-hidden />This example goes only to the preview queue. It won’t file a report or notify HR.</div>
        <div className="ih-actions">
          <button className="ih-plain" onClick={() => go("edit")}><ArrowLeft size={15} aria-hidden />Edit</button>
          <button className="ih-primary" onClick={submit}><Check size={16} aria-hidden />Submit example</button>
        </div>
      </> : <>
        <div className="ih-notice" role="status"><CheckCircle2 size={20} aria-hidden />{prompt} · {me.branch}</div>
        <p className="ih-meta">No real report or email was sent. View this example in My requests until you reload the page.</p>
        <div className="ih-actions"><button className="ih-primary" onClick={close}>Done</button></div>
      </>}
    </div>
  </Panel>;
}

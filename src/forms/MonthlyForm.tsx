import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Check, CheckCircle2, CloudCheck, LockKeyhole,
  LoaderCircle, Pencil, Trash2, X } from "lucide-react";
import { useDialogFocus } from "../components/ui/useDialogFocus";
import { useTheme } from "../theme/ThemeContext";
import { createSubmission, monthLabel, useMonthlyClaim } from "../lib/submissions";
import { DraftConflict, type MonthlyDraft } from "../lib/monthlyDrafts";
import type { AppUser } from "../types/models";
import { answerDetails, complete, fieldError, isChoice, monthlyPayload, other, progress,
  sections, sopOptions, steps, topics, type Answers, type FollowUp, type MonthlySlot } from "./monthly";
import { useMonthlyDraft } from "./useMonthlyDraft";
import "./monthly.css";

type Change = (id: string, value: string) => void;

function YesNo({ id, label, value, change, error, number }: {
  id: string; label: string; value?: string; change: Change; error: boolean; number?: number;
}) {
  return <div className="mf-choice" role="radiogroup" aria-labelledby={"q-" + id}
    aria-required="true" aria-invalid={error} aria-describedby={error ? "err-" + id : undefined}>
    <span id={"q-" + id} className="mf-label">
      {number && <span className="mf-number" aria-hidden>{number}</span>}{label}
    </span>
    <span className="mf-pair">{["Yes", "No"].map(option => (
      <label key={option}>
        <input type="radio" name={id} value={option} checked={value === option}
          aria-invalid={error} onChange={() => change(id, option)} />
        <span>{option}</span>
      </label>
    ))}</span>
    {error && <span className="mf-error" id={"err-" + id}>Choose Yes or No.</span>}
  </div>;
}

function Detail({ field, a, change, check }: { field: FollowUp; a: Answers; change: Change; check: boolean }) {
  const { id, kind, label, hint } = field;
  const error = check && fieldError(field, a);
  const described = [hint && "hint-" + id, error && "err-" + id].filter(Boolean).join(" ") || undefined;
  const common = { id: "field-" + id, value: a[id] ?? "", "aria-invalid": !!error,
    "aria-required": field !== other && kind !== "date", "aria-describedby": described,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(id, e.target.value) };
  if (kind === "binary") return <YesNo id={id} label={label} value={a[id]} error={!!error} change={change} />;
  return <div className="mf-detail">
    {kind === "multi" ? <span id={"field-" + id} className="mf-label">{label}</span> :
      <label htmlFor={common.id} className="mf-label">{label}
        {!common["aria-required"] && <small> (optional)</small>}
      </label>}
    {hint && <p id={"hint-" + id}>{hint}</p>}
    {kind === "multi" ? <div className="mf-picks" role="group" aria-labelledby={common.id} aria-describedby={described}>
      {sopOptions.map(([key, text]) => <label key={key}>
        <input type="checkbox" checked={a[key] === "Yes"} aria-invalid={!!error}
          onChange={e => change(key, e.target.checked ? "Yes" : "")} />
        <span>{text}</span>
      </label>)}
    </div> : kind === "note" ? <textarea {...common} rows={3} maxLength={5000} /> :
      <input {...common} type={kind} maxLength={kind === "text" ? 5000 : undefined} />}
    {error && <span className="mf-error" id={"err-" + id}>{error}</span>}
  </div>;
}

type Prompt = "discard" | "leave" | "conflict";
function Confirm({ mode, cancel, confirm }: { mode: Prompt; cancel: () => void; confirm: () => void }) {
  const ref = useDialogFocus(cancel);
  const discard = mode === "discard";
  return <dialog ref={ref} className="k-dialog mf-confirm" aria-labelledby="mf-confirm-title"
    aria-describedby="mf-confirm-body" onClick={e => { e.stopPropagation(); if (e.target === e.currentTarget) cancel(); }}>
    <h3 id="mf-confirm-title">{discard ? "Discard this draft?" : "Leave without saving changes?"}</h3>
    <p id="mf-confirm-body">{discard ? "This removes your private draft on all devices. You can’t undo this." :
      mode === "conflict" ? "Your changes here will be lost. Any version saved on another device will stay intact." :
      "You’ll lose unsaved changes. Your last saved draft will stay available."}</p>
    <footer><button autoFocus onClick={cancel}>Keep editing</button>
      <button className="mf-danger" onClick={confirm}>{discard ? "Discard draft" : "Leave without saving"}</button>
    </footer>
  </dialog>;
}

interface Props {
  me: AppUser;
  slot: MonthlySlot;
  initial?: MonthlyDraft;
  onClose: (submitted: boolean) => void;
  onBack: () => void;
}

export default function MonthlyForm({ me, slot, initial, onClose, onBack }: Props) {
  const { theme } = useTheme();
  const draft = useMonthlyDraft(me.email, slot, initial);
  const { step, answers, status } = draft;
  const group = sections[step];
  const [check, setCheck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [prompt, setPrompt] = useState<Prompt>();
  const [editing, setEditing] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const canRead = me.role === "admin" || me.role === "executive" ||
    me.ownTerritory === slot.territory || (me.role === "hr" && me.territories.includes(slot.territory));
  const claim = useMonthlyClaim(canRead ? slot.territory : undefined, slot.reportingMonth);
  const filed = claim === "filed" && !done && !busy;
  const conflict = status === "conflict";
  const failed = status === "failed";
  const dirty = status !== "saved" && status !== "empty";
  const readOnly = conflict || filed;

  const dialog = useDialogFocus(() => { if (!prompt) void leave(); });
  useLayoutEffect(() => {
    body.current?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step, done, readOnly]);

  function change(id: string, value: string) {
    setError("");
    draft.edit({ step, answers: { ...answers, [id]: value } });
  }
  function go(to: number, editingFromReview = false) {
    setCheck(false);
    setEditing(editingFromReview);
    setError("");
    draft.edit({ step: to, answers });
  }
  function invalid() {
    setCheck(true);
    requestAnimationFrame(() => {
      const field = body.current?.querySelector<HTMLElement>('input[aria-invalid="true"],textarea[aria-invalid="true"]');
      field?.focus();
      field?.closest(".mf-choice, .mf-detail")?.scrollIntoView({ block: "nearest" });
    });
  }
  function advance() {
    if (!group.topics.every(q => complete(q, answers))) return invalid();
    go(editing ? sections.length : step + 1);
  }
  async function leave(back = false) {
    if (busy) return;
    if (done) return onClose(true);
    if (conflict || failed || (filed && dirty)) {
      setPrompt(conflict ? "conflict" : "leave");
      return;
    }
    setBusy(true);
    if (await draft.flush()) {
      if (back) onBack();
      else onClose(false);
    } else setBusy(false);
  }
  async function confirm() {
    const remove = prompt === "discard";
    setPrompt(undefined);
    if (!remove) return onClose(false);
    setBusy(true);
    if (await draft.discard()) onClose(false);
    else {
      setBusy(false);
      setError("We couldn’t remove this draft. Check your connection and try again.");
    }
  }
  async function submit() {
    const missing = sections.findIndex(s => s.topics.some(q => !complete(q, answers)));
    if (missing >= 0) { go(missing); invalid(); return; }
    if (fieldError(other, answers)) return invalid();
    setBusy(true);
    setError("");
    try {
      if (!await draft.flush() || !draft.revision.current) return;
      await createSubmission(me, { type: "monthly_update", territory: slot.territory,
        reportingMonth: slot.reportingMonth, ...monthlyPayload(answers) }, draft.revision.current);
      setDone(true);
    } catch (e) {
      if (e instanceof DraftConflict) draft.failed(e);
      else setError("We couldn’t submit your update. Your draft is saved. Check your connection or whether a report is already on file.");
    } finally { setBusy(false); }
  }
  const message = filed ? "A report is already on file for this month. You can review or discard this draft." :
    conflict ? "This draft changed on another device. Close and reopen it for the latest version. Your changes here haven’t been saved." :
    error || (failed ? "Changes haven’t saved. Check your connection and try again." : "");
  const locked = busy || filed || conflict;
  const month = monthLabel(slot.reportingMonth);

  return <dialog ref={dialog} className="k-dialog k-form mf" aria-labelledby="mf-title"
    onClick={e => { if (e.target === e.currentTarget && !prompt) void leave(); }}
    style={{ "--mf-line": theme.drawerBorder, "--mf-good": theme.badgeApprovedText,
      "--mf-danger": theme.badgeRejectedText,
      "--mf-wash": theme.brandAccentBg, "--mf-active": theme.brandAccentBorder,
      "--mf-shadow": theme.drawerShadow } as CSSProperties}>
    <div className="mf-frame">
      <header>
        <div className="mf-meta">
          <CalendarDays size={17} aria-hidden /><span>{month} <span aria-hidden>·</span> {slot.territory}</span>
          <button className="mf-icon" aria-label="Close" onClick={() => leave()} disabled={busy}><X size={19} /></button>
        </div>
        {!done && <>
          <div className="mf-title">
            <h2 id="mf-title" ref={heading} tabIndex={-1}>{readOnly ? "Your draft" : steps[step]}</h2>
            <span>{readOnly ? "Read only" : "Step " + (step + 1) + " of " + steps.length}</span>
          </div>
          {!readOnly && <div className="mf-track" aria-label="Monthly update"
            role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={step+1}
            aria-valuetext={`Step ${step + 1} of ${steps.length}, ${progress(answers)} of ${topics.length} topics complete`}>{steps.map((name, i) =>
            <span key={name} data-active={i <= step} />)}</div>}
        </>}
      </header>
      {done ? <section className="mf-done">
        <CheckCircle2 size={42} aria-hidden />
        <h2 id="mf-title" ref={heading} tabIndex={-1}>Update submitted</h2>
        <p>Your {month} report is with HR. You can follow its progress in History.</p>
        <button className="mf-primary" onClick={() => onClose(true)}>Done</button>
      </section> : <>
        <div className="mf-body" ref={body}>
          <fieldset key={step} className="mf-fields" disabled={locked} aria-label={readOnly ? "Saved answers" : steps[step]}>
            {group && !readOnly ? group.topics.map(topic => (
              <div key={topic.id} className="mf-question">
                <YesNo id={topic.id} number={topics.indexOf(topic)+1} label={topic.ask}
                  value={answers[topic.id]} change={change} error={check && !isChoice(answers[topic.id])} />
                {answers[topic.id] === "Yes" && <div className="mf-follow">
                  {topic.fields.map(f => <Detail key={f.id} field={f} a={answers} change={change} check={check} />)}
                </div>}
              </div>
            )) : <>
              <div className="mf-review">
                {topics.map(t => {
                  const details = answerDetails(t, answers);
                  return <div key={t.id}>
                    <strong>{t.short}</strong>
                    <span>{answers[t.id] || "Unanswered"}</span>
                    {!readOnly && <button aria-label={"Edit " + t.short} onClick={() => go(sections.findIndex(s => s.topics.includes(t)), true)}>
                      <Pencil size={14} aria-hidden />Edit</button>}
                    {details && <p>{details}</p>}
                  </div>;
                })}
              </div>
              <Detail field={other} a={answers} change={change} check={check} />
            </>}
          </fieldset>
        </div>
        {message && <div role="alert" className="mf-notice">{message}
          {failed && !filed && !error && <button onClick={() => draft.flush()} disabled={busy}>Retry save</button>}
        </div>}
        <div className="mf-state">
          <span role="status">
            {status === "saving" || status === "pending" ? <LoaderCircle size={15} aria-hidden /> :
              status === "saved" ? <CloudCheck size={16} aria-hidden /> : <LockKeyhole size={14} aria-hidden />}
            {status === "empty" ? "Drafts are private to you" : status === "saved" ? "Private draft saved" :
              failed || conflict ? "Unsaved changes" : "Saving…"}
          </span>
          {status !== "empty" && !conflict && <button type="button" onClick={() => setPrompt("discard")} disabled={busy}>
            <Trash2 size={14} aria-hidden />Discard draft</button>}
        </div>
        <footer>
          {!readOnly && <button className="mf-back" disabled={busy} onClick={() => {
            if (step) go(step - 1);
            else void leave(true);
          }}><ArrowLeft size={16} aria-hidden />Back</button>}
          <button className="mf-exit" onClick={() => leave()} disabled={busy}>
            {failed || readOnly || status === "empty" ? "Close" : "Save & exit"}
          </button>
          {readOnly ? null : group ? <button className="mf-primary" disabled={locked} onClick={advance}>
            {editing || step === sections.length - 1 ? "Review" : "Next"}<ArrowRight size={16} aria-hidden />
          </button> : <button className="mf-primary" disabled={locked} onClick={submit}>
            {busy ? "Please wait…" : "Submit update"}<Check size={16} aria-hidden />
          </button>}
        </footer>
      </>}
    </div>
    {prompt && <Confirm mode={prompt} cancel={() => setPrompt(undefined)} confirm={confirm} />}
  </dialog>;
}

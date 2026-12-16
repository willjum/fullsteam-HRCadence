import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowLeftRight, ArrowRight, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronUp,
  Flag, LockKeyhole, Mail, Plus, X,
} from "lucide-react";
import { useDialogFocus } from "../components/ui/useDialogFocus";
import { useDraftGuard } from "../components/ui/DraftGuard";
import { sectionNames } from "../components/shell/sections";
import { TERRITORIES } from "../lib/constants";
import { createSubmission, monthLabel } from "../lib/submissions";
import { useTheme } from "../theme/ThemeContext";
import type { AppUser } from "../types/models";
import type { MonthlySlot } from "./monthly";
import { currentReportingMonth, getType, reportingMonthOptions } from "./registry";
import { quickFields, quickLimit, quickPayload, type QuickType } from "./quickFields";
import "./quickUpdate.css";

interface Props {
  me: AppUser;
  type: QuickType;
  initial?: MonthlySlot;
  onClose: (submitted: boolean) => void;
  changeType: (slot: MonthlySlot) => void;
}

export default function QuickUpdate({ me, type, initial, onClose, changeType }: Props) {
  const { theme } = useTheme();
  const urgent = type === "urgent_flag";
  const fields = quickFields(type);
  const [selected, setSelected] = useState(initial?.territory ?? "");
  const territory = me.ownTerritory || selected;
  const [month, setMonth] = useState(initial?.reportingMonth ?? currentReportingMonth());
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState("");
  const [invalid, setInvalid] = useState<"territory" | "answer" | "">("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [receipt, setReceipt] = useState<MonthlySlot>();
  const sending = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const count = Object.values(answers).filter(v => v.trim()).length;
  const { guard, confirmation } = useDraftGuard(!receipt && count > 0);

  function leave(switchType = false) {
    if (receipt) return onClose(true);
    if (sending.current || confirmation) return;
    guard(() => switchType ? changeType({ territory, reportingMonth: month }) : onClose(false));
  }
  const dialog = useDialogFocus(() => leave());
  useLayoutEffect(() => { title.current?.focus({ preventScroll: true }); }, [receipt]);

  useLayoutEffect(() => {
    if (!expanded) return;
    const box = dialog.current?.querySelector<HTMLTextAreaElement>("#quick-" + expanded);
    box?.focus({ preventScroll: true });
    box?.closest(".qu-topic")?.scrollIntoView({ block: "nearest" });
  }, [expanded, dialog]);

  useEffect(() => {
    if (!busy) return;
    const timer = window.setTimeout(() => setWaiting(true), 5000);
    return () => window.clearTimeout(timer);
  }, [busy]);

  function showError(reason: "territory" | "answer") {
    setInvalid(reason);
    const selector = reason === "territory" ? "#quick-territory" :
      urgent ? "#quick-urgentIssue" : expanded ? "#quick-" + expanded : ".qu-topic-toggle";
    dialog.current?.querySelector<HTMLElement>(selector)?.focus();
  }

  async function submit() {
    if (sending.current || receipt) return;
    setFailure("");
    if (!territory) return showError("territory");
    const formData = quickPayload(type, answers);
    if (!formData) return showError("answer");
    setInvalid("");
    if (navigator.onLine === false) {
      setFailure("You’re offline. Keep this window open and try again when you reconnect.");
      return;
    }
    // A flag belongs to the Pacific month at send time, even across midnight.
    const slot = { territory, reportingMonth: urgent ? currentReportingMonth() : month };
    sending.current = true;
    setBusy(true);
    try {
      await createSubmission(me, { type, ...slot, formData });
      setReceipt(slot);
    } catch {
      sending.current = false;
      setFailure("We couldn’t submit this. Your answers are still here. Check your connection and try again.");
    } finally {
      setBusy(false);
      setWaiting(false);
    }
  }

  function change(key: string, text: string) {
    setAnswers(prev => ({ ...prev, [key]: text }));
    setFailure("");
    if (invalid === "answer" && text.trim() && (!urgent || key === "urgentIssue")) setInvalid("");
  }
  const months = reportingMonthOptions();
  const problem = invalid === "territory" ? "Choose the territory this update is for." :
    invalid === "answer" ? (urgent ? "Describe what’s urgent before sending." : "Add a note to at least one topic before sending.") : failure;

  return <dialog ref={dialog} className="k-dialog k-form qu" aria-labelledby="qu-title"
    style={{ "--qu-line": theme.drawerBorder, "--qu-shadow": theme.drawerShadow,
      "--qu-success": theme.badgeApprovedText } as CSSProperties}
    onClick={e => { if (e.target === e.currentTarget) leave(); }}>
    <div className="qu-frame">
      <div className="qu-tools">
        {!receipt && <>
          <h2 id="qu-title" ref={title} tabIndex={-1}>
            {urgent && <Flag size={22} aria-hidden />}{getType(type).label}
          </h2>
          <button className="qu-change" disabled={busy} aria-label="Change type" title="Change type" onClick={() => leave(true)}>
            <ArrowLeftRight size={16} aria-hidden /><span>Change type</span>
          </button>
        </>}
        <button aria-label="Close" disabled={busy} onClick={() => leave()}><X size={19} aria-hidden /></button>
      </div>
      {receipt ? <section className="qu-receipt">
        <CheckCircle2 size={42} aria-hidden />
        <h2 id="qu-title" tabIndex={-1} ref={title}>{urgent ? "Urgent flag submitted" : "Mid-month update submitted"}</h2>
        <p>{receipt.territory} · {monthLabel(receipt.reportingMonth)}</p>
        <p>{urgent ? "Your flag is marked urgent for HR review." : "Your update is ready for HR review."} Follow the conversation in {sectionNames(me).submissions}.</p>
        <button className="qu-send" onClick={() => onClose(true)}>Done</button>
      </section> : <>
        <div className="qu-scroll">
          <div className="qu-context">
              {me.ownTerritory ? <span className="qu-locked">
                <LockKeyhole size={14} aria-hidden /><span className="sr-only">Territory </span>{territory}
              </span> : <div className="qu-select">
                <select id="quick-territory" aria-label="Territory" aria-required="true" value={territory}
                  disabled={busy} aria-invalid={invalid === "territory"}
                  aria-describedby={invalid === "territory" ? "qu-error" : undefined}
                  onChange={e => { setSelected(e.target.value); setInvalid(""); setFailure(""); }}>
                  <option value="">Choose territory</option>
                  {TERRITORIES.map(name => <option key={name}>{name}</option>)}
                </select><ChevronDown size={14} aria-hidden />
              </div>}
              {!urgent && <div className="qu-select qu-month">
                <CalendarDays size={15} aria-hidden />
                <select aria-label="Reporting month" value={month} disabled={busy}
                  onChange={e => { setMonth(e.target.value); setFailure(""); }}>
                  {!months.some(m => m.value === month) && <option value={month}>{monthLabel(month)}</option>}
                  {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select><ChevronDown size={14} aria-hidden />
              </div>}
          </div>
          <fieldset disabled={busy} className="qu-fields" aria-describedby={invalid === "answer" ? "qu-error" : undefined}>
            {!urgent && <legend>Share only what changed. You can add more than one topic.</legend>}
            {fields.map(f => {
              const value = answers[f.id] ?? "";
              const filled = !!value.trim();
              const open = urgent || expanded === f.id;
              const badAnswer = f.required && invalid === "answer";
              const id = "quick-" + f.id;
              const notice = urgent && f.id === "urgentIssue";
              return <div className={urgent ? "qu-urgent" : "qu-topic"} key={id} data-expanded={open}>
                {!urgent && <button className="qu-topic-toggle" aria-expanded={open} aria-controls={id + "-editor"}
                  onClick={() => setExpanded(open ? "" : f.id)}>
                  <span>{f.title}</span>
                  {filled && <span className="qu-added"><Check size={15} aria-hidden />Added</span>}
                  {open ? <ChevronUp size={17} aria-hidden /> : filled ? <ChevronDown size={17} aria-hidden /> : <Plus size={17} aria-hidden />}
                </button>}
                <div id={id + "-editor"} hidden={!open} className="qu-editor">
                  <label htmlFor={id}>{urgent ? f.title : f.question}
                    {urgent && !f.required && <span> (optional)</span>}
                  </label>
                  {notice && <p id="qu-email"><Mail size={15} aria-hidden />
                    The first 600 characters may appear in the email alert. Add names in the next field.
                  </p>}
                  <textarea id={id} rows={urgent ? (f.required ? 4 : 2) : 3}
                    value={value} onChange={e => change(f.id, e.target.value)} maxLength={quickLimit}
                    placeholder={urgent ? f.question : undefined}
                    aria-required={f.required} aria-invalid={badAnswer}
                    aria-describedby={[notice && "qu-email", badAnswer && "qu-error"].filter(Boolean).join(" ") || undefined} />
                  {value.length >= quickLimit - 200 &&
                    <span className="qu-limit" role="status">{quickLimit - value.length} characters left</span>}
                </div>
              </div>;
            })}
          </fieldset>
        </div>
        {problem && <p id="qu-error" role="alert">{problem}</p>}
        {waiting && <p className="qu-wait" role="status">Waiting for confirmation. Keep this window open.</p>}
        <footer>
          <button disabled={busy} onClick={() => leave()}>Cancel</button>
          {!urgent && count > 0 && <span role="status">{count} {count === 1 ? "topic" : "topics"}</span>}
          <button className="qu-send" disabled={busy} onClick={submit}>
            {busy ? "Sending…" : urgent ? "Send urgent flag" : "Send update"}<ArrowRight size={16} aria-hidden />
          </button>
        </footer>
      </>}
    </div>
    {confirmation}
  </dialog>;
}

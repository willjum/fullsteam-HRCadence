import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MutableRefObject } from "react";
import {
  AlertTriangle, ArrowUpRight, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleDot,
  Clock3, FileText, Mail, MessageCircleQuestion, MessagesSquare, RotateCcw, Send, Sparkles, X,
} from "lucide-react";
import { useTheme } from "../../theme/ThemeContext";
import { useAuth } from "../../lib/auth";
import { useNav } from "../../lib/navigation";
import { FLAG_LABELS, QUESTIONS, type Status } from "../../lib/constants";
import { isLiveUrgent, relTime } from "../../lib/status";
import { useSummary, needsReply, replyLabel } from "../../lib/ticket";
import { addNote, monthLabel, TYPE_LABELS, updateStatus } from "../../lib/submissions";
import { reviewable } from "../../rework/queue";
import type { Submission } from "../../types/models";
import { useDialogFocus } from "../ui/useDialogFocus";
import { useDraftGuard } from "../ui/DraftGuard";
import StatusBadge from "../feed/StatusBadge";
import "./ticket.css";

type Tab = "details" | "timeline";
type Direction = "previous" | "next";
type Navigation = {
  position: number; total: number; matches: boolean;
  previous?: () => void; next?: () => void;
};
type Props = { submission: Submission; initialTab?: Tab; onClose: () => void; navigation?: Navigation };

export default function SubmissionDrawer(props: Props) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  // Keep a single modal and focus trap while the keyed ticket below resets
  // its draft, tab, pending actions and scroll position between reports.
  const dismiss = useRef(props.onClose);
  const dialog = useDialogFocus(() => dismiss.current());
  const { submission: s, navigation } = props;
  const direction = useRef<Direction | null>(null);
  useLayoutEffect(() => {
    if (!direction.current) return;
    const target = dialog.current?.querySelector<HTMLButtonElement>(
      '[data-step="' + direction.current + '"]:enabled'
    ) ?? dialog.current?.querySelector<HTMLButtonElement>(".ticket-close");
    target?.focus({ preventScroll: true });
    direction.current = null;
  }, [s.id, dialog]);
  const styles = {
    "--ticket-bg": theme.drawerBg, "--ticket-text": theme.drawerTitle, "--k-display": theme.displayFont,
    "--ticket-line": theme.drawerBorder, "--k-accent": theme.brandAccent,
    "--ticket-accent": theme.brandAccentText, "--ticket-tint": theme.brandAccentBg,
    "--ticket-warning": theme.badgeRejectedText, "--ticket-warning-bg": theme.badgeRejectedBg,
    "--ticket-success": theme.badgeApprovedText, "--ticket-shadow": theme.drawerShadow,
    "--ticket-body": theme.drawerDetailValue, "--ticket-chip": theme.drawerIdBg,
  } as CSSProperties;
  return (
    <dialog ref={dialog} aria-labelledby="submission-title" className="k-dialog k-drawer ticket"
      data-preview={appUser?.dashboardRework || undefined} style={styles}
      onClick={e => { if (e.target === e.currentTarget) dismiss.current(); }}>
      {navigation && <span className="sr-only" role="status" aria-atomic="true">
        Submission {navigation.position} of {navigation.total}. {s.territory}, {TYPE_LABELS[s.type]}, {monthLabel(s.reportingMonth)}.
        {!navigation.matches && " This submission no longer matches the filters."}
      </span>}
      <Ticket key={s.id} {...props} dismissRef={dismiss} direction={direction} />
    </dialog>
  );
}

function Ticket({ submission: s, initialTab, onClose, navigation, dismissRef, direction }: Props & {
  dismissRef: MutableRefObject<() => void>; direction: MutableRefObject<Direction | null>;
}) {
  const { appUser } = useAuth();
  const { setPage } = useNav();
  const own = appUser?.email === s.submittedBy;
  const reviewer = reviewable(appUser, s);
  const isImportedReport = !!appUser?.dashboardRework && appUser.role !== "submitter" && !!s.imported;
  const canOpenProfile = !(appUser?.dashboardRework && appUser.role === "submitter");
  const [tab, setTab] = useState<Tab>(initialTab ?? (own && needsReply(s) ? "timeline" : "details"));
  const [intent, setIntent] = useState<"question" | "resolve" | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const body = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const { guard, confirmation } = useDraftGuard(Boolean(draft.trim()));
  const dismiss = () => { if (!busy) guard(onClose); };
  const cancel = useRef<HTMLButtonElement>(null);
  const liveNavigation = useRef(navigation);
  useLayoutEffect(() => {
    dismissRef.current = dismiss;
    liveNavigation.current = navigation;
  });
  const resolved = s.status === "resolved";
  const asking = intent === "question";
  const urgent = isLiveUrgent(s);
  const message = asking ? "Ask a question" : own ? "Reply to HR" : "Add a note";
  const canAsk = reviewer && !resolved && s.status !== "follow_up";
  const questionStale = asking && !busy && !canAsk;

  // Mail receipts can arrive while a reviewer reads a long answer. Keep
  // their place in Details, and only follow new messages on Timeline.
  useEffect(() => {
    if (tab === "details" && body.current) body.current.scrollTop = 0;
  }, [tab]);
  useEffect(() => {
    if (tab === "timeline" && body.current) body.current.scrollTop = body.current.scrollHeight;
  }, [tab, s.notes.length]);
  useEffect(() => {
    if (asking) input.current?.focus();
    if (intent === "resolve") cancel.current?.focus();
  }, [intent, asking]);

  function step(to: Direction) {
    if (busy || !navigation?.[to]) return;
    // A neighbor can leave the filtered list during the discard prompt.
    guard(() => {
      const move = liveNavigation.current?.[to];
      if (move) {
        direction.current = to;
        move();
      }
    });
  }

  function arrow(e: KeyboardEvent<HTMLDivElement>) {
    if (!navigation || e.defaultPrevented || e.nativeEvent.isComposing || e.repeat ||
        e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !(e.target instanceof Element) ||
        e.target.closest("input, textarea, select, [contenteditable]")) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    step(e.key === "ArrowLeft" ? "previous" : "next");
  }

  function chooseTab(next: Tab) {
    setTab(next);
    setNotice("");
    if (intent === "resolve") setIntent(null);
  }

  function startQuestion() {
    setIntent("question");
    setNotice("");
    setError("");
  }

  async function save(status?: Status) {
    if (busy || !appUser || (status && !reviewer) || (!status && !own && !reviewer)) return;
    const text = draft.trim();
    const question = status === "follow_up";
    if ((!status || question) && !text) return;
    if (question && !canAsk) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      if (status) await updateStatus(s.id, status, appUser, question ? text : undefined);
      else await addNote(s, appUser, text);
      if (!status || question) {
        setDraft("");
        setTab("timeline");
      }
      setIntent(null);
      setNotice(question ? "Question sent" : status ? "Status updated" : own ? "Reply sent" : "Note added");
    } catch {
      setError(question ? "Question wasn’t sent. Please try again." : status
        ? "Status wasn’t saved. Please try again." : "Message wasn’t sent. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  // Keep review changes deliberate. Opening a drawer, switching tabs and
  // reading a manager's message must never write to Firestore.
  const reviewAction = s.status === "pending" ? "Start review" : resolved ? "Reopen" : "Resume review";
  const locked = busy || !!draft.trim() || !!intent;
  const quickAction = s.status === "in_review" ? "pending" : "in_review";
  const showReply = own && !resolved && needsReply(s);
  const label = replyLabel(s, own);

  return (
    <>
      <div className="k-drawer-inner ticket-frame" onKeyDown={arrow}>
        <header className="ticket-head">
          <div className="ticket-topline">
            <span className="ticket-kind" data-urgent={urgent || undefined}>
              {urgent ? <AlertTriangle size={15} /> : <FileText size={15} />}
              {TYPE_LABELS[s.type]}{urgent && s.type !== "urgent_flag" && " · Urgent"}
            </span>
            <span className="ticket-month">{monthLabel(s.reportingMonth)}</span>
            <button className="ticket-close" aria-label="Close" autoFocus disabled={busy} onClick={dismiss}><X size={19} /></button>
          </div>
          <div className="ticket-heading">
            <h2 id="submission-title">
              {canOpenProfile ? (
                <button title="Open territory profile" disabled={busy} onClick={() => guard(() => {
                  onClose();
                  setPage("territory", { t: s.territory });
                })}>{s.territory}<ArrowUpRight size={17} aria-hidden /></button>
              ) : s.territory}
            </h2>
            <div className="ticket-state" key={s.status + label}>
              <StatusBadge status={s.status} label={label} />
              {reviewer && !resolved && s.status !== "follow_up" && (
                <label className="ticket-status-option">
                  <ChevronDown size={15} aria-hidden />
                  <select aria-label="Change review stage" value={s.status} disabled={locked}
                    onChange={e => { if (e.target.value === quickAction) void save(quickAction); }}>
                    <option value={s.status}>{s.status === "pending" ? "Pending" : "In Review"}</option>
                    <option value={quickAction}>{quickAction === "pending" ? "Return to pending" : reviewAction}</option>
                  </select>
                </label>
              )}
            </div>
          </div>
          <p className="ticket-byline">{s.submitterName}<span aria-hidden> · </span>
            <time dateTime={s.createdAt} title={new Date(s.createdAt).toLocaleString()}>
              {new Date(s.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
            </time>
            {isImportedReport && <span> · Imported</span>}
          </p>
          <div className="ticket-toolbar">
            <div className="ticket-tabs" role="group" aria-label="Update views">
              <button aria-pressed={tab === "details"} onClick={() => chooseTab("details")}>
                <FileText size={15} /> Details
              </button>
              <button aria-pressed={tab === "timeline"} onClick={() => chooseTab("timeline")}>
                <MessagesSquare size={15} /> Timeline <span>{1 + s.notes.length}</span>
              </button>
            </div>
            {navigation && <div className="ticket-steps" role="group" aria-label="Browse submissions">
              <button data-step="previous" disabled={busy || !navigation.previous} onClick={() => step("previous")}
                aria-label="Previous submission" aria-keyshortcuts="ArrowLeft" title="Previous submission (←)">
                <ChevronLeft size={18} aria-hidden />
              </button>
              <span>{navigation.position} of {navigation.total}</span>
              <button data-step="next" disabled={busy || !navigation.next} onClick={() => step("next")}
                aria-label="Next submission" aria-keyshortcuts="ArrowRight" title="Next submission (→)">
                <ChevronRight size={18} aria-hidden />
              </button>
            </div>}
          </div>
        </header>

        <div ref={body} className="ticket-scroll k-drawer-body" tabIndex={0}
          role="region" aria-label={tab === "details" ? "Update details" : "Timeline"}>
          <div key={tab} className="ticket-view">
            {tab === "details" ? <Details submission={s} imported={isImportedReport} /> : <Timeline submission={s} />}
          </div>
        </div>
        <div className="ticket-controls" aria-busy={busy}>
          {navigation && !navigation.matches &&
            <p className="ticket-filter-note">This submission no longer matches your filters.</p>}
          {error && <p className="ticket-error" role="alert">{error}</p>}
          {notice && <p className="ticket-notice" role="status"><Check size={15}/>{notice}</p>}
          {intent === "resolve" && reviewer && !resolved ? (
            <div className="ticket-confirm">
              <p>Resolve this update? Kalends will close the review and send a confirmation email.</p>
              <div className="ticket-actions">
                <button ref={cancel} data-cancel disabled={busy} onClick={() => setIntent(null)}>Cancel</button>
                <button className="ticket-primary" disabled={busy} onClick={() => void save("resolved")}>
                  <CheckCircle2 size={16} />{busy ? "Saving…" : "Confirm resolution"}
                </button>
              </div>
            </div>
          ) : (asking || tab === "timeline") && (reviewer || own) ? (
            <form className="ticket-compose" onSubmit={e => { e.preventDefault(); void save(asking ? "follow_up" : undefined); }}>
              <label htmlFor="ticket-message">{message}</label>
              <p id="ticket-hint">
                {questionStale ? "The status changed. Cancel this question and review the timeline."
                  : asking ? "Sending moves this update to Follow-Up and includes your question in the email."
                  : resolved ? "This note stays on the closed update. No email will be sent."
                  : own ? "Your reply is visible to HR."
                  : canAsk ? "Visible to the submitter. Use Ask a question to request a reply."
                  : "Visible to the submitter. Adding a note won’t send an email."}
              </p>
              <div className="ticket-input">
                <textarea id="ticket-message" ref={input} rows={2} required maxLength={asking ? 600 : 5000}
                  value={draft} aria-label={message} aria-describedby="ticket-hint"
                  readOnly={busy} placeholder={asking ? "What do you need to know?" : message + "…"}
                  onChange={e => { setDraft(e.target.value); setError(""); setNotice(""); }} />
                {!asking && <button type="submit" aria-label={own ? "Send reply" : "Send note"}
                  disabled={!draft.trim() || busy} className="ticket-primary"><Send size={17} /></button>}
              </div>
              {asking ? (
                <div className="ticket-actions">
                  <button type="button" disabled={busy} onClick={() => { setIntent(null); setTab("timeline"); setError(""); }}>
                    Cancel
                  </button>
                  <button type="submit" className="ticket-primary" disabled={busy || !draft.trim() || draft.length > 600 || questionStale}>
                    <Send size={15}/>{busy ? "Sending…" : "Send question"}
                  </button>
                </div>
              ) : canAsk && (
                <button type="button" className="ticket-ask" disabled={busy || draft.length > 600} onClick={startQuestion}>
                  <MessageCircleQuestion size={14}/>Ask a question
                </button>
              )}
            </form>
          ) : reviewer ? (
            <div role="group" aria-label="Change status" className="ticket-actions">
              {draft.trim() ? <button onClick={() => chooseTab("timeline")}>Continue draft</button> : <>
                {canAsk && <button disabled={busy} onClick={startQuestion}><MessageCircleQuestion size={16}/>Ask a question</button>}
                {s.status === "follow_up" && <button disabled={busy} onClick={() => void save("in_review")}>Resume review</button>}
                {resolved
                  ? <button className="ticket-primary" disabled={busy} onClick={() => void save("in_review")}><RotateCcw size={15}/>Reopen</button>
                  : <button className="ticket-primary" disabled={busy} onClick={() => { setIntent("resolve"); setError(""); setNotice(""); }}>
                      <CheckCircle2 size={16}/>Resolve
                    </button>}
              </>}
            </div>
          ) : own && !resolved && (
            <div className="ticket-actions">
              <button className="ticket-primary" onClick={() => { chooseTab("timeline"); requestAnimationFrame(() => input.current?.focus()); }}>
                <MessagesSquare size={16} />{draft.trim() ? "Continue draft" : showReply ? "Reply to HR" : "Message HR"}
              </button>
            </div>
          )}
        </div>
      </div>
      {confirmation}
    </>
  );
}

function Details({ submission: s, imported }: { submission: Submission; imported: boolean }) {
  const flags = Object.keys(s.flags ?? {}).filter(key => s.flags?.[key as keyof typeof s.flags] && FLAG_LABELS[key]);
  const answers = QUESTIONS.filter(q => s.formData?.[q.id] !== undefined);
  const { text, unavailable } = useSummary(s);
  // Legacy records have no generated summary by design. Keep any explicit
  // flags and any summary supplied later, without a failure message.
  const showSummary = !imported || !unavailable;
  return (
    <>
      {(showSummary || flags.length > 0) && <section className="ticket-summary">
        {showSummary ? <>
          <h3><Sparkles size={16} />AI summary</h3>
          <p role={unavailable ? "status" : undefined}>{text}</p>
        </> : <h3>Issue flags</h3>}
        {flags.length > 0 && (
          <ul>{flags.map(key => <li key={key}>{FLAG_LABELS[key]}</li>)}</ul>
        )}
      </section>}
      <section className="ticket-answers">
        <h3>Full submission</h3>
        <dl>{answers.map(q => (
          <div key={q.id}>
            <dt>{q.short}</dt>
            <dd>{s.formData[q.id] || "—"}</dd>
          </div>
        ))}</dl>
        {!answers.length && <p>No responses were included in this update.</p>}
      </section>
    </>
  );
}

function Timeline({ submission: s }: { submission: Submission }) {
  const entries = [
    { content: "Submitted " + TYPE_LABELS[s.type] + " update", eventType: "created", author: s.submitterName, createdAt: s.createdAt },
    ...s.notes,
  ];
  return (
    <ol className="ticket-history">
      {entries.map((note, i) => {
        const email = note.eventType === "email_sent";
        const change = note.eventType === "status_change";
        const question = change && note.content.startsWith("Status → Follow-Up: ");
        const Icon = email ? Mail : change ? CircleDot : Clock3;
        return (
          <li key={i + note.createdAt} data-event={note.eventType}>
            <span className="ticket-marker" aria-hidden>
              {note.eventType === "note" ? note.author.split(/\s+/).slice(0, 2).map(n => n[0]).join("").toUpperCase()
                : <Icon size={15} />}
            </span>
            <div>
              <div className="ticket-attribution">
                <strong>{note.author}</strong>
                <time dateTime={note.createdAt} title={new Date(note.createdAt).toLocaleString()}>{relTime(note.createdAt)}</time>
              </div>
              {question && <p className="ticket-caption">Asked for follow-up</p>}
              <p>{question ? note.content.slice("Status → Follow-Up: ".length) : note.content}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

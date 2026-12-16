import { useDesktopLayout, useViewState } from "../lib/workspace";
import { ArrowRight, CheckCircle2, ChevronDown, ChevronRight, Flag, LockKeyhole, MessageSquare, PencilLine, Plus, Send } from "lucide-react";
import { useNav } from "../lib/navigation";
import { monthLabel, TYPE_LABELS, useMonthlyClaim } from "../lib/submissions";
import { relTime, statusMeta } from "../lib/status";
import { needsReply, replyLabel } from "../lib/ticket";
import { useTheme } from "../theme/ThemeContext";
import type { AppUser, Submission } from "../types/models";
import type { NewUpdateHandler, OpenSubmission } from "./ReworkDashboard";
import { TYPES } from "../forms/registry";
import { progress, topics } from "../forms/monthly";
import { slotId, type MonthlyDraft } from "../lib/monthlyDrafts";

function cycleRemaining(month: string) {
  const [year, period] = month.split("-").map(Number);
  const today = Number(new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone: "America/Los_Angeles" }).format(new Date()));
  const days = new Date(Date.UTC(year, period, 0)).getUTCDate() - today;
  return days === 0 ? "Last day of the cycle." : days + (days === 1 ? " day" : " days") + " left in this cycle.";
}

function PersonalRow({ item, open }: { item: Submission; open: OpenSubmission }) {
  const { theme } = useTheme();
  const status = statusMeta(theme, item.status);
  const reply = replyLabel(item, true);
  return (
    <button className="k-queue-row ov-row" onClick={() => open(item, reply ? "timeline" : "details")}>
      {reply && <MessageSquare size={17} aria-hidden />}
      <span className="ov-row-copy">
        <strong>{TYPE_LABELS[item.type]} · {monthLabel(item.reportingMonth)}</strong>
        <span>{item.territory}</span>
      </span>
      <span className="ov-row-state">
        <span style={{ color: status.text }}>{reply ?? status.label}</span>
        <time dateTime={item.updatedAt}>{relTime(item.updatedAt)}</time>
      </span>
      <ChevronRight size={16} aria-hidden />
    </button>
  );
}

interface PersonalProps {
  me: AppUser;
  drafts: { items: MonthlyDraft[]; error: boolean };
  records: Submission[];
  month: string;
  onNewUpdate: NewUpdateHandler;
  open: OpenSubmission;
}

export default function MyUpdates({ me, records, drafts, month, onNewUpdate, open }: PersonalProps) {
  const { setPage } = useNav();
  const mobile = !useDesktopLayout();
  const [expanded, setExpanded] = useViewState("personal", false);
  const manager = me.role === "submitter";
  const territory = me.ownTerritory;
  const claim = useMonthlyClaim(territory, month);
  const monthly = records.find(s => s.type === "monthly_update" && s.reportingMonth === month
    && (territory ? s.territory === territory : manager));
  const replies = records.filter(needsReply);
  const history = manager ? records.filter(s => !needsReply(s)) : [];
  // A receipt alone confirms coverage. It never exposes the proxy filer's record.
  const covered = !!monthly || claim === "filed";
  const current = !covered && territory && drafts.items.find(d => d.territory === territory && d.reportingMonth === month);
  const complete = current ? progress(current.answers) : 0;
  const openReplies = () => replies.length === 1 ? open(replies[0], "timeline") :
    setPage("submissions", { scope: "own", status: "follow_up", tab: "timeline", reply: "needed" });
  const others = drafts.items.filter(d => d !== current || !manager);
  const resume = (draft: MonthlyDraft) => onNewUpdate("monthly_update", draft);
  const draftList = <>
    {drafts.error && <p className="mf-draft-warning" role="status">Couldn’t load private drafts. Open Monthly update to try again.</p>}
    {others.map(d => <button key={slotId(d)} className="mf-draft-row" onClick={() => resume(d)}>
      <LockKeyhole size={16} aria-hidden />
      <span><strong>{monthLabel(d.reportingMonth)} · {d.territory}</strong>
        <small>{progress(d.answers)} of {topics.length} topics complete · Saved {relTime(d.savedAt)}</small></span>
      <span>{d === current ? "Continue draft" : "Open draft"}</span><ChevronRight size={15} aria-hidden />
    </button>)}
  </>;
  const title = monthly ? "Monthly update submitted"
    : covered ? "Monthly report on file"
    : current ? "Monthly update in progress"
    : claim === "checking" ? "Checking monthly status…"
    : claim === "unknown" ? "Monthly status unavailable"
    : territory ? "Monthly update is due" : "Submit an update";
  const help = monthly ? "You can open the report to see its status and messages from HR."
    : covered ? "Your territory’s report has already been filed for this month."
    : claim === "checking" ? "We’re checking for a report from your territory."
    : claim === "unknown" ? "We couldn’t verify this month’s report. Refresh to check again."
    : mobile && territory ? cycleRemaining(month)
    : (territory ? cycleRemaining(month) + " " : "") + "Answer six questions and add details where needed.";
  const viewAll = <button className="ov-link" onClick={() => setPage("submissions", { scope: "own" })}>
    View history <ArrowRight size={15} aria-hidden />
  </button>;

  const actions = (
    <div className="ov-actions">
      {monthly ? <button onClick={() => open(monthly)}><CheckCircle2 size={16} aria-hidden />View monthly update</button>
        : current && manager ? <button className="ov-primary" onClick={() => resume(current)}>
          <PencilLine size={16} aria-hidden />Continue draft
        </button> : !current && claim === "open" && <button className="ov-primary" onClick={() => onNewUpdate("monthly_update")}>
          <Plus size={16} aria-hidden />Monthly update
        </button>}
      {TYPES.filter(type => type.id !== "monthly_update").map(({ id, label }) => {
        const urgent = id === "urgent_flag";
        const Icon = urgent ? Flag : Send;
        return <button key={id} className={urgent ? "ov-urgent" : undefined} onClick={() => onNewUpdate(id)}>
          <Icon size={15} aria-hidden />{label}
        </button>;
      })}
    </div>
  );

  // Personal work is secondary for reviewers. Keep a reply one click away
  // even while the submitter controls are collapsed.
  if (!manager) {
    const receipt = covered ? "Monthly report on file" : claim !== "open" ? title : monthLabel(month);
    return (
      <section className="ov-panel k-personal">
        <div className="ov-personal-head">
          <h2>
            <button aria-expanded={expanded} aria-controls="ov-personal-actions" onClick={() => setExpanded(!expanded)}>
              <span>My updates <ChevronDown size={16} aria-hidden /></span>
              <span>{territory && territory + " · "}{receipt}{drafts.items.length > 0 && " · Private drafts (" + drafts.items.length + ")"}</span>
            </button>
          </h2>
          {replies.length > 0 &&
            <button className="ov-link" onClick={openReplies}>
              <MessageSquare size={15} aria-hidden />
              {replies.length === 1 ? "Needs your reply" : replies.length + " need your reply"}
              <ArrowRight size={14} aria-hidden />
            </button>}
        </div>
        <div id="ov-personal-actions" hidden={!expanded}>
          {draftList}
          <div className="ov-personal-options">{actions}{viewAll}</div>
        </div>
      </section>
    );
  }

  return (
    <>
      {mobile && replies.length > 0 && <aside className="ov-panel ov-replies ov-reply-prompt" aria-label="Questions from HR">
        <button className="ov-row k-queue-row" onClick={openReplies}>
          <span className="ov-reply-icon"><MessageSquare size={18} aria-hidden /></span>
          <span className="ov-row-copy">
            <strong>{replies.length === 1 ? "HR needs your reply" : replies.length + " updates need your reply"}</strong>
            <span>{replies.length === 1
              ? [TYPE_LABELS[replies[0].type], monthLabel(replies[0].reportingMonth),
                  replies[0].territory !== territory && replies[0].territory].filter(Boolean).join(" · ")
              : "View questions from HR"}</span>
          </span>
          <ChevronRight size={17} aria-hidden />
        </button>
      </aside>}
      <section className="ov-panel k-month">
        <div className="ov-personal-head">
          <div>
            <p className="ov-eyebrow">{territory ?? me.displayName} · {monthLabel(month)}</p>
            <h2>{title}</h2>
            {current ? <>
              {mobile && <div className="ov-progress" aria-hidden>
                {topics.map(({id},i) => <span key={id} data-complete={i < complete} />)}
              </div>}
              <p className="mf-saved-line"><LockKeyhole size={14} aria-hidden />
                {complete} of {topics.length} topics complete · Saved {relTime(current.savedAt)}</p>
            </> :
              <p className="ov-hint">{help}</p>}
          </div>
        </div>
        {actions}
        {draftList}
      </section>
      {!mobile && replies.length > 0 && <section className="ov-panel ov-replies">
        <div className="ov-heading"><h3>HR asked a follow-up</h3></div>
        {replies.map(s => <PersonalRow key={s.id} item={s} open={open} />)}
      </section>}
      <section className="ov-panel ov-history">
        <div className="ov-heading"><h3>Your submissions</h3>{viewAll}</div>
        {history.length > 0 ? history.slice(0, 6).map(s => <PersonalRow key={s.id} item={s} open={open} />)
          : <p className="ov-empty">{replies.length ? "No other submissions." : "Your first update will appear here."}</p>}
      </section>
    </>
  );
}

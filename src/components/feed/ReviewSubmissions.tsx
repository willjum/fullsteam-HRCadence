import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { CheckCircle2, ChevronRight, Clock3, Flag, Inbox, MessageCircle, SearchX } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { useNav } from "../../lib/navigation";
import { monthLabel, TYPE_LABELS } from "../../lib/submissions";
import { relTime } from "../../lib/status";
import { replyLabel } from "../../lib/ticket";
import { REVIEW_LABEL } from "../../rework/queue";
import { defaults, entriesFor, inScope, listResults, PAGE_SIZE, ticketPosition, type ListEntry } from "../../rework/submissionList";
import { useTheme } from "../../theme/ThemeContext";
import SubmissionDrawer from "../drawer/SubmissionDrawer";
import type { FeedProps } from "./SubmissionsPage";
import SubmissionFilters from "./SubmissionFilters";
import "../../styles/review-submissions.css";

const timeFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
  timeZone: "America/Los_Angeles", timeZoneName: "short",
});
const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles",
});

const isConversation = (row: ListEntry) => row.state === "replied" || row.state === "waiting";

function ReportRow({ row, selected, byFiling, grouped, topic, open }: {
  row: ListEntry; selected: boolean; byFiling: boolean; grouped: boolean; topic: string; open: (row: ListEntry) => void;
}) {
  const { item, topics, state, urgent, own, historical } = row;
  const conversation = isConversation(row);
  const date = byFiling ? item.createdAt : row.activity;
  const instant = byFiling ? row.filedTime : row.activityTime;
  const duplicateDate = grouped && row.filedTime === row.activityTime;
  const time = !Number.isFinite(instant) || duplicateDate ? "" :
    Date.now() - instant < 7 * 86400000 ? relTime(date) : shortDate.format(instant);
  const visibleTopics = topic ? [topic, ...topics.filter(t => t !== topic)] : topics;
  const label = historical ? "Legacy pending" : own ? replyLabel(item, true) ??
    (item.status === "pending" ? "Submitted" : REVIEW_LABEL[state]) : REVIEW_LABEL[state];
  const second = own ? "Filed by you" : item.submitterName !== item.territory ? item.submitterName : "";
  const urgentType = urgent && item.type === "urgent_flag";
  return (
    <button className="k-submission sl-row sl-grid" data-urgent={urgent || undefined}
      data-selected={selected || undefined} aria-haspopup="dialog"
      onClick={() => open(row)}>
      <span className="sl-who">
        <span className="sl-name"><strong>{grouped ? <>
          <span className="sr-only">{item.territory} · Submitted </span>{row.filed ? shortDate.format(row.filedTime) : "Date unavailable"}
        </> : item.territory}</strong>
          {urgent && !urgentType && <span className="sl-urgent"><Flag size={13} aria-hidden />Urgent</span>}
        </span>
        {(second || item.imported) && <span className="sl-meta">
          {second}{second && item.imported && " · "}{item.imported && "Imported"}
        </span>}
      </span>
      <span className="sl-what">
        <span className="sl-report">
          {urgentType ? <span className="sl-urgent"><Flag size={13} aria-hidden />{TYPE_LABELS[item.type]}</span> : TYPE_LABELS[item.type]}
          <span className="sl-month"> · {monthLabel(item.reportingMonth)}</span>
        </span>
        {topics.length > 0 && <span className="sl-meta sl-topics" title={topics.join(" · ")}>
          {visibleTopics[0]}{topics.length > 1 && <>
            <span className="sl-topic-extra"> · {visibleTopics[1]}{topics.length > 2 && " · +" + (topics.length - 2)}</span>
            <span className="sl-topic-count"> +{topics.length - 1}</span>
          </>}
        </span>}
      </span>
      <span className="sl-state" data-state={own && item.status === "pending" ? "pending" : state}>
        {conversation ? <MessageCircle size={15} aria-hidden /> : state === "resolved" ?
          <CheckCircle2 size={15} aria-hidden /> : state === "overdue" ? <Clock3 size={15} aria-hidden /> :
          <span className="sl-dot" aria-hidden />}
        {label}
      </span>
      {time ? <time dateTime={date} title={timeFormat.format(instant)}>
        <span className="sr-only">{byFiling ? "Submitted" : "Last activity"} </span>{time}
      </time> :
        <span className="sl-no-time" title={duplicateDate ? "No later activity recorded" : "Date unavailable"}>—</span>}
      <ChevronRight size={16} className="sl-arrow" aria-hidden />
    </button>
  );
}

export default function ReviewSubmissions({ submissions, filters, updateFilters, ticket, open, close, clearSearch }: FeedProps) {
  const { appUser } = useAuth();
  const { params, setPage } = useNav();
  const { theme } = useTheme();
  const [now, setNow] = useState(Date.now);
  const list = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const returnIndex = useRef<number | null>(null);
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(tick);
  }, []);

  const entries = useMemo(() => entriesFor(submissions, appUser, now), [submissions, appUser, now]);
  const scoped = useMemo(() => entries.filter(row => inScope(row, appUser, filters.scope)),
    [entries, appUser, filters.scope]);
  const query = params.q?.trim().toLowerCase() ?? "";
  const rows = useMemo(() => listResults(scoped, filters, query), [scoped, filters, query]);
  const position = useMemo(() => ticket?.order ? ticketPosition(ticket.order, rows, ticket.id) : null,
    [ticket?.id, ticket?.order, rows]);

  function read(row: ListEntry) {
    const order = ticket?.order ?? rows.map(r => r.item.id);
    open(row.item.id, isConversation(row) ? "timeline" : "details", order);
  }
  // Native dialog focus normally returns to the opening button. After
  // stepping, that button can be pages away or gone from this filter.
  useLayoutEffect(() => {
    if (ticket) {
      returnIndex.current = position?.returnIndex ?? null;
      return;
    }
    const index = returnIndex.current;
    if (index === null) return;
    if (index >= filters.limit) {
      updateFilters({ limit: Math.ceil((index + 1) / PAGE_SIZE) * PAGE_SIZE });
      return;
    }
    returnIndex.current = null;
    const target = list.current?.querySelectorAll<HTMLButtonElement>(".sl-row")[index]
      ?? panel.current?.querySelector<HTMLButtonElement>(".sl-tabs [aria-pressed=true]");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
  }, [ticket, position, filters.limit, updateFilters]);
  const byFiling = !filters.grouped && (filters.sort === "oldest" || filters.sort === "newest");
  const showScope = filters.scope === "own" || !!appUser.ownTerritory || entries.some(row => row.own);
  const caughtUp = filters.replyOnly && !entries.some(row => row.own && row.state === "waiting");
  const groups = new Map<string, number>();
  if (filters.grouped) {
    for (const { item } of rows) groups.set(item.territory, (groups.get(item.territory) ?? 0) + 1);
  }
  const showing = rows.slice(0, filters.limit);
  function showMore() {
    updateFilters({ limit: filters.limit + PAGE_SIZE });
    requestAnimationFrame(() => {
      const next = list.current?.querySelectorAll<HTMLButtonElement>(".sl-row")[filters.limit];
      next?.focus({ preventScroll: true });
      next?.scrollIntoView({ block: "nearest" });
    });
  }

  return (
    <section className="k-feed sl" aria-label="Submission history" style={{
      "--sl-tint": theme.brandAccentBg, "--sl-inset": theme.tableHeaderBg, "--sl-accent-line": theme.brandAccentBorder,
      "--sl-good": theme.badgeApprovedText, "--sl-warn": theme.badgePendingText, "--sl-blue": theme.badgeTravelText,
      "--sl-shadow": theme.panelShadow, "--sl-raised": theme.notifBg,
    } as CSSProperties}>
      {params.submission && !submissions.some(item => item.id === params.submission) && (
        <p role="status" className="sl-unavailable">This update is unavailable for this account.</p>
      )}
      <div className="sl-panel" ref={panel}>
        <SubmissionFilters filters={filters} updateFilters={updateFilters} rows={scoped}
          count={rows.length} showScope={showScope} query={query} clearSearch={clearSearch} />
        <p className="sr-only" role="status">{rows.length} matching submissions</p>
        {rows.length ? (
          <>
            <div className="sl-head sl-grid" aria-hidden="true">
              <span>{filters.grouped ? "Submitted" : "Territory"}</span><span>Submission</span><span>Status</span>
              <span>{byFiling ? "Submitted" : "Last activity"}</span>
            </div>
            <div ref={list} className="sl-results" data-grouped={filters.grouped || undefined}>
              {showing.map((row, index) => (
                <Fragment key={row.item.id}>
                  {filters.grouped && row.item.territory !== rows[index - 1]?.item.territory &&
                    <h3 className="sl-group-heading">{row.item.territory} <span>{groups.get(row.item.territory)}</span></h3>}
                  <ReportRow row={row} selected={row.item.id === ticket?.id} byFiling={byFiling}
                    grouped={filters.grouped} topic={filters.topic} open={read} />
                </Fragment>
              ))}
            </div>
            {rows.length > PAGE_SIZE && <div className="sl-more">
              <span>Showing {showing.length} of {rows.length}</span>
              {showing.length < rows.length && <button onClick={showMore}>
                Show {Math.min(rows.length - showing.length, PAGE_SIZE)} more
              </button>}
            </div>}
          </>
        ) : (
          <div className="sl-empty">
            {!scoped.length || caughtUp ? <Inbox size={23} aria-hidden /> : <SearchX size={23} aria-hidden />}
            <h2>{caughtUp ? "You’re caught up" : !scoped.length ? "No submissions yet" : "No matching submissions"}</h2>
            {scoped.length > 0 ? <button onClick={() => query ? setPage("submissions") :
              updateFilters({ ...defaults, scope: filters.scope, sort: filters.sort, grouped: filters.grouped })}>
              {caughtUp ? "View my submissions" : "Clear all filters"}
            </button> : <span>Reports will appear here when submitted.</span>}
          </div>
        )}
      </div>
      {ticket && <SubmissionDrawer submission={ticket.item} initialTab={ticket.tab} onClose={close}
        navigation={position && ticket.order.length > 1 ? {
          position: position.position, total: position.total, matches: position.matches,
          previous: position.previous && (() => read(position.previous)),
          next: position.next && (() => read(position.next)),
        } : undefined} />}
    </section>
  );
}

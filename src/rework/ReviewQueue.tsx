import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown, ChevronRight, Clock3, Flag, Inbox, ListFilter, MessageSquare, X } from "lucide-react";
import { useNav } from "../lib/navigation";
import { useViewState } from "../lib/workspace";
import { TERRITORIES } from "../lib/constants";
import { monthLabel, TYPE_LABELS } from "../lib/submissions";
import { relTime } from "../lib/status";
import { useSummary } from "../lib/ticket";
import type { AppUser, Submission } from "../types/models";
import { reviewTopics } from "./topics";
import { bucketize, legacyPending, reviewable, REVIEW_LABEL, type ReviewTicket } from "./queue";
import type { OpenSubmission } from "./ReworkDashboard";
import MonthlyCoverage, { monthlyCoverage, MonthlyShortcut } from "./MonthlyCoverage";
import { TYPES } from "../forms/registry";

const tabs = [
  { key: "review", label: "Needs review", next: "items for review", empty: "No reports need your review." },
  { key: "waiting", label: "Waiting", next: "waiting reports", empty: "No open questions are waiting on managers." },
  { key: "resolved", label: "Recently resolved", next: "recent resolutions", empty: "No reports resolved in the last 7 days." },
] as const;

function ReviewRow({ ticket, open }: { ticket: ReviewTicket; open: OpenSubmission }) {
  const { item, state, urgent, at } = ticket;
  const summary = useSummary(item);
  const labels = reviewTopics(item.flags);
  const conversation = state === "waiting" || state === "replied";
  return (
    <button className="k-queue-row ov-row ov-ticket" data-urgent={urgent}
      onClick={() => open(item, conversation ? "timeline" : "details")}>
      <span className="ov-row-copy">
        <span className="ov-ticket-title">
          <strong>{item.territory}</strong>
          {urgent && <span className="ov-urgent"><Flag size={13} aria-hidden />{item.type === "urgent_flag" ? "Urgent flag" : "Urgent"}</span>}
        </span>
        <span className="ov-ticket-meta">
          {!(item.type === "urgent_flag" && urgent) && TYPE_LABELS[item.type] + " · "}{monthLabel(item.reportingMonth)}
          {item.submitterName !== item.territory && <> <span className="ov-by">by {item.submitterName}</span></>}
        </span>
        {labels.length > 0 && <span className="ov-topics">
          {labels.slice(0, 2).join(" · ")}{labels.length > 2 && " · +" + (labels.length - 2)}
        </span>}
        {summary.unavailable && !item.imported && <span className="ov-warning">AI summary unavailable</span>}
      </span>
      <span className="ov-row-state">
        <span data-state={state}>
          {conversation && <MessageSquare size={13} aria-hidden />}
          {state === "overdue" && <Clock3 size={13} aria-hidden />}
          {REVIEW_LABEL[state]}
        </span>
        <time dateTime={at}>{relTime(at)}</time>
      </span>
      <ChevronRight aria-hidden size={16} />
    </button>
  );
}

// Keep the next section reachable even on a busy month. Switching list or
// territory resets the limit while the counts cover the entire result.
const batchSize = 6;
function ReviewRows({ items, open, limit, expand }: {
  items: ReviewTicket[]; open: OpenSubmission; limit: number; expand: () => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  function more() {
    expand();
    requestAnimationFrame(() => {
      const firstNew = list.current?.querySelectorAll<HTMLButtonElement>(".ov-row")[limit];
      firstNew?.focus({ preventScroll: true });
      firstNew?.scrollIntoView({ block: "nearest" });
    });
  }
  return (
    <div ref={list} className="ov-ticket-list">
      {items.slice(0, limit).map(ticket => <ReviewRow key={ticket.item.id} ticket={ticket} open={open} />)}
      {items.length > limit && <div className="ov-more">
        <button className="ov-link" onClick={more}>
          Show {Math.min(batchSize, items.length - limit)} more <ChevronDown size={15} aria-hidden />
        </button>
        <span>{limit} of {items.length} shown</span>
      </div>}
    </div>
  );
}

interface ReviewProps {
  me: AppUser;
  records: Submission[];
  month: string;
  open: OpenSubmission;
  queueRef: RefObject<HTMLElement>;
  focusQueue: () => void;
}

export default function ReviewQueue({ me, records, month, open, queueRef, focusQueue }: ReviewProps) {
  const { setPage, params, returning } = useNav();
  const [territory, setTerritory] = useViewState("territory", "");
  const [chosen, setChosen] = useViewState("list", null);
  const [showHistorical, setShowHistorical] = useViewState("historical", false);
  const [shortcuts, setShortcuts] = useViewState("shortcuts", false);
  const [more, setMore] = useViewState("more", { list: "", limit: batchSize });
  const [historicalLimit, setHistoricalLimit] = useViewState("historicalLimit", batchSize);
  // The sidebar count is for every assigned territory. Opening it explicitly
  // bypasses any pinned filter. Returning to Overview resumes the current list.
  useEffect(() => {
    if (params.queue !== "review" || returning) return;
    setTerritory("");
    setChosen("review");
    setMore({ list: "", limit: batchSize });
    const frame = requestAnimationFrame(focusQueue);
    return () => cancelAnimationFrame(frame);
  }, [params, returning]);
  // Refresh age labels and roll off old resolutions even on a quiet dashboard.
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(tick);
  }, []);
  const buckets = useMemo(() => bucketize(records, me, now), [records, me, now]);
  const monthly = useMemo(() => records.filter(s => s.reportingMonth === month), [records, month]);
  const coverage = monthlyCoverage(me, monthly, month);
  const pending = monthly.filter(s => !s.imported && s.status === "pending" && reviewable(me, s)).length;
  const urgent = buckets.review.concat(buckets.waiting).filter(t => t.urgent).length;
  const territories = useMemo(() => {
    const scope = new Set<string>(TERRITORIES.filter(t => me.role !== "hr" || me.territories.includes(t)));
    // Prior territories may still have live work without belonging on the
    // current monthly roster. Only allow names already visible for review.
    for (const s of records) if (reviewable(me, s)) scope.add(s.territory);
    return [...scope].sort((a, b) => a.localeCompare(b));
  }, [me, records]);
  const filter = territories.includes(territory) ? territory : "";
  const historical = useMemo(() => legacyPending(me, records)
    .map<ReviewTicket>(item => ({ item, urgent: false, state: "pending", at: item.createdAt })), [me, records]);
  const lists = tabs.map(tab => ({
    ...tab,
    items: filter ? buckets[tab.key].filter(t => t.item.territory === filter) : buckets[tab.key],
  }));

  // Automatic selection follows live work until a reviewer pins a tab.
  const next = lists.find(t => t.items.length > 0);
  const active = lists.find(t => t.key === chosen) ?? next ?? lists[0];
  const list = active.key + ":" + filter;
  const limit = more.list === list ? more.limit : batchSize;
  useEffect(() => {
    if (more.list !== list) setMore({ list, limit: batchSize });
  }, [list, more.list]);
  function selectTerritory(value: string) {
    setChosen(null);
    setTerritory(value);
    focusQueue();
  }

  return (
    <div className="ov-workspace">
      <MonthlyShortcut coverage={coverage} />
      <div className="ov-stack">
        <section className="ov-panel k-review-queue" ref={queueRef} tabIndex={-1} aria-labelledby="ov-heading">
          <div className="ov-heading">
            <h2 id="ov-heading">Review Queue</h2>
            <label className="ov-scope">
              <ListFilter size={15} aria-hidden />
              <span>{filter || "All territories"}</span>
              <ChevronDown size={14} aria-hidden />
              <select aria-label="Filter review queue by territory" value={filter}
                onChange={e => selectTerritory(e.currentTarget.value)}>
                <option value="">All territories</option>
                {territories.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
          </div>
          {filter && <div className="ov-filter">
            <button className="ov-link" onClick={() => selectTerritory("")}>Clear territory filter <X size={14} aria-hidden /></button>
          </div>}
          <div className="k-queue-tabs" role="group" aria-label="Review lists">
            {lists.map(t => (
              <button key={t.key} aria-pressed={active.key === t.key} onClick={() => setChosen(t.key)}>
                {t.label}
                <span>{t.items.length}
                  {t.key === "waiting" && t.items.some(i => i.urgent) &&
                    <Flag size={11} className="ov-urgent" aria-label="includes urgent" />}
                </span>
              </button>
            ))}
          </div>
          <p className="sr-only" role="status">{filter || "All territories"} · {active.label} · {active.items.length}</p>
          {active.items.length ? <ReviewRows key={list} items={active.items} open={open} limit={limit}
            expand={() => setMore({ list, limit: limit + batchSize })} /> :
            <div className="ov-empty">
              <Inbox size={24} aria-hidden />
              <p>{next ? active.empty : filter ? "No queue items for this territory."
                : "No open reviews or recent resolutions."}</p>
              {next && <button className="ov-link k-direct" onClick={() => { setChosen(next.key); focusQueue(); }}>
                View {next.next} ({next.items.length}) <ArrowRight size={15} aria-hidden />
              </button>}
            </div>}
          <div className="ov-queue-footer">
            <button className="ov-link" onClick={() => setPage("submissions", { scope: "review" })}>
              All reviews <ArrowUpRight size={15} aria-hidden />
            </button>
            <details className="ov-shortcuts" open={shortcuts} onToggle={e => setShortcuts(e.currentTarget.open)}>
              <summary>Submission shortcuts <ChevronDown size={14} aria-hidden /></summary>
              <div className="ov-quick">
                {urgent > 0 && <button className="ov-link ov-urgent" onClick={() =>
                  setPage("submissions", { scope: "review", urgent: "1" })}>
                  <Flag size={14} aria-hidden />{urgent} urgent · All months
                </button>}
                {pending > 0 && <button className="ov-link" onClick={() =>
                  setPage("submissions", { scope: "review", month, status: "pending" })}>
                  <Clock3 size={14} aria-hidden />{pending} awaiting review · {monthLabel(month)}
                </button>}
              </div>
              <div className="ov-types">
                <button className="ov-link" onClick={() => setPage("submissions", { month })}>
                  All {monthLabel(month)} submissions ({monthly.length})
                </button>
                {TYPES.map(({ id: type }) =>
                  <button className="ov-link" key={type} onClick={() => setPage("submissions", { type, month })}>
                    {TYPE_LABELS[type]} <span>{monthly.filter(s => s.type === type).length}</span>
                  </button>)}
              </div>
            </details>
          </div>
        </section>
        {historical.length > 0 && <details className="ov-panel ov-legacy" open={showHistorical}
          onToggle={e => setShowHistorical(e.currentTarget.open)}>
          <summary>Legacy pending ({historical.length}) <ChevronDown size={16} aria-hidden /></summary>
          <p>Imported submissions that still need a decision.</p>
          {showHistorical && <ReviewRows items={historical} open={open} limit={historicalLimit}
            expand={() => setHistoricalLimit(n => n + batchSize)} />}
        </details>}
      </div>
      <MonthlyCoverage me={me} coverage={coverage} open={open} focusQueue={focusQueue} />
    </div>
  );
}

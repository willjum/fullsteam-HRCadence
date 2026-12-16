import { feedMatches, tokens } from "../shell/search";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../lib/auth";
import { useTheme } from "../../theme/ThemeContext";
import { useNav } from "../../lib/navigation";
import { useWorkspace } from "../../lib/workspace";
import { defaults, PAGE_SIZE, type FeedFilters } from "../../rework/submissionList";
import ReviewSubmissions from "./ReviewSubmissions";
import { useUi } from "../../lib/ui";
import { Status, STATUSES, STATUS_LABELS } from "../../lib/constants";
import { monthLabel, TYPE_LABELS, useSubmissions } from "../../lib/submissions";
import { isLiveUrgent } from "../../lib/status";
import { reviewable } from "../../rework/queue";
import { needsReply } from "../../lib/ticket";
import type { Submission } from "../../types/models";
import SubmissionCard from "./SubmissionCard";
import SubmissionDrawer from "../drawer/SubmissionDrawer";
import StatCard from "../ui/StatCard";
import { AlertTriangle, CheckCircle2, Inbox, RefreshCw } from "lucide-react";

type StatusFilter = FeedFilters["statusFilter"];
type Ticket = { id: string; tab?: "details" | "timeline"; order?: readonly string[] };

function isStatus(v: string | undefined): v is Status {
  return STATUSES.includes(v as Status);
}

function filtersFromLink(params: Record<string, string>, reviewer: boolean): FeedFilters {
  return {
    ...defaults,
    statusFilter: isStatus(params.status) ? params.status : "all",
    urgentOnly: params.urgent === "1" && params.status !== "resolved",
    replyOnly: params.reply === "needed",
    monthFilter: params.month ?? "all",
    territoryFilter: "all",
    typeFilter: Object.keys(TYPE_LABELS).includes(params.type) ? params.type : "all",
    // A regular visit starts with reviewable history. Unscoped monthly and
    // search links still include exactly the visible records they promised.
    scope: reviewer && !Object.keys(params).length ? "review"
      : params.scope === "review" || params.scope === "own" ? params.scope : null,
  };
}

export default function SubmissionsPage({ deferTicket }: { deferTicket: boolean }) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { params, returning, setPage } = useNav();
  const workspace = useWorkspace();
  const reviewer = !!workspace && appUser?.role !== "submitter";
  const { setDrawerOpen } = useUi();
  const { submissions, loading, error } = useSubmissions(appUser);

  const [ticket, setTicket] = useState<Ticket | null>(null);

  // Resume the last visit from the sidebar or a territory. An explicit
  // shortcut, search, or new email always supplies a fresh set of filters.
  const [view, setView] = useState(() => {
    const saved = returning && workspace?.feed;
    const same = saved && JSON.stringify(params) === JSON.stringify(saved.params);
    return { params, workspace, filters: same ? saved.filters : filtersFromLink(params, reviewer) };
  });
  if (view.params !== params || view.workspace !== workspace) {
    setView({ params, workspace, filters: filtersFromLink(params, reviewer) });
    // Discard the old list order without destroying the current draft.
    // The scoped subscription below still gates the record itself.
    if (ticket?.order) setTicket({ id: ticket.id, tab: ticket.tab });
  }
  function updateFilters(change: Partial<FeedFilters>) {
    setView(current => ({ ...current, filters: { ...current.filters, limit: PAGE_SIZE, ...change } }));
  }
  // Removing the header query is a refinement of this list. Keep the
  // user's other choices and drop any consumed email link.
  function clearSearch() {
    const { q, submission, ...rest } = params;
    setView(current => ({ ...current, params: rest, filters: { ...current.filters, limit: PAGE_SIZE } }));
    setPage("submissions", rest);
  }
  useLayoutEffect(() => {
    if (!workspace) return;
    const { submission, ...listParams } = view.params;
    workspace.feed = { params: listParams, filters: view.filters };
  }, [workspace, view]);

  const selected = ticket && submissions.find(s => s.id === ticket.id);
  useEffect(() => {
    if (ticket && !loading && !error && !selected) setTicket(null);
  }, [ticket, selected, loading, error]);

  // ?submission=<id> deep link (notification emails) → open the drawer
  // directly. Consume the param once so closing the drawer sticks even while
  // live snapshots keep arriving.
  const consumedDeepLink = useRef<typeof params | null>(null);
  useEffect(() => {
    // A native dialog can take focus even above an inert background. Load
    // the feed during the intro, then consume the link on the first clear frame.
    if (deferTicket) return;
    if (!params.submission) {
      consumedDeepLink.current = null;
      return;
    }
    if (
      consumedDeepLink.current !== params &&
      submissions.some((s) => s.id === params.submission)
    ) {
      consumedDeepLink.current = params;
      // ?tab=timeline (notification "Reply in Kalends" links) lands the
      // deep-linked drawer on the Timeline tab, where the composer is.
      setTicket({ id: params.submission, tab: params.tab === "timeline" ? "timeline" : undefined });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deferTicket, params, submissions]);

  // Sidebar auto-collapses while the drawer is open (Purchasing behavior)
  const drawerOpen = !!selected;
  useEffect(() => {
    setDrawerOpen(drawerOpen);
    return () => setDrawerOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawerOpen]);

  if (loading)
    return <p className="text-sm" style={{ color: theme.emptySub }}>Loading submissions…</p>;
  if (error)
    return <p role="alert" style={{ color: theme.urgentAlertText }}>We couldn’t load submissions. Refresh the page to try again.</p>;

  const feed: FeedProps = {
    submissions, filters: view.filters, updateFilters, clearSearch,
    ticket: selected ? { ...ticket, item: selected } : null,
    open: (id, tab, order) => setTicket({ id, tab, order }),
    close: () => setTicket(null),
  };
  if (reviewer) return <ReviewSubmissions {...feed} />;
  return (
    <>
      <ClassicFeed {...feed} />
      {selected && (
        <SubmissionDrawer submission={selected} initialTab={ticket.tab} onClose={feed.close} />
      )}
    </>
  );
}

export interface FeedProps {
  submissions: Submission[];
  filters: FeedFilters;
  updateFilters: (change: Partial<FeedFilters>) => void;
  clearSearch: () => void;
  ticket: (Ticket & { item: Submission }) | null;
  open: (id: string, tab?: Ticket["tab"], order?: Ticket["order"]) => void;
  close: () => void;
}

function ClassicFeed({ submissions, filters, updateFilters, ticket, open }: FeedProps) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { params, setPage } = useNav();
  const q = params.q?.trim().toLowerCase() ?? "";
  const { statusFilter, urgentOnly, replyOnly, monthFilter, territoryFilter, typeFilter, scope } = filters;
  const months = useMemo(
    () => [...new Set(submissions.map(s => s.reportingMonth).concat(monthFilter === "all" ? [] : [monthFilter]))].sort().reverse(),
    [submissions, monthFilter]
  );
  const territories = useMemo(
    () => [...new Set(submissions.map((s) => s.territory))].sort(),
    [submissions]
  );

  // Scope narrows the pool BEFORE the filters, and the stat counters read the
  // same pool — every number on the page agrees with the list below it.
  // scope=review + pending excludes imported (legacy history is triaged on
  // the dashboard, not counted as live review work); imported URGENT stays —
  // open urgency is actionable whatever its origin (D2).
  const pool = submissions.filter((s) => {
    if (scope === "review") return reviewable(appUser, s);
    if (scope === "own") return appUser !== null && s.submittedBy === appUser.email;
    return true;
  });

  // Counts and rows share every non-status filter. Switching cards replaces
  // the previous status/urgency choice, so "Resolved" cannot retain "Urgent".
  const terms = tokens(q);
  const matching = pool.filter(s =>
    (monthFilter === "all" || s.reportingMonth === monthFilter) &&
    (territoryFilter === "all" || s.territory === territoryFilter) &&
    (typeFilter === "all" || s.type === typeFilter) &&
    (appUser?.dashboardRework ? feedMatches(s,q,terms,s.submittedBy===appUser.email) : !q || [s.territory, s.submitterName, s.reportingMonth, s.aiSummary ?? ""]
      .join(" ").toLowerCase().includes(q))
  );
  const filtered = matching.filter(s =>
    (!replyOnly || (s.submittedBy === appUser?.email && needsReply(s))) &&
    !(scope === "review" && statusFilter === "pending" && s.imported && !urgentOnly) &&
    (statusFilter === "all" || s.status === statusFilter) &&
    (!urgentOnly || isLiveUrgent(s))
  );

  function chooseStatus(next: StatusFilter, urgent = false) {
    updateFilters({ replyOnly: false, statusFilter: next, urgentOnly: urgent });
  }

  const personal = scope === "own" || appUser?.role === "submitter";
  const caughtUp = replyOnly && !submissions.some(s => s.submittedBy === appUser?.email && needsReply(s));
  const counters = {
    total: matching.length,
    urgent: matching.filter(isLiveUrgent).length,
    followUps: matching.filter((s) => s.status === "follow_up").length,
    resolved: matching.filter((s) => s.status === "resolved").length,
  };

  const selectStyle = {
    background: theme.selectBg,
    border: `1px solid ${theme.selectBorder}`,
    color: theme.selectColor,
  };

  return (
    <div className="k-feed flex flex-col gap-5" data-personal={personal || undefined}>
      {q && (
        <button className="self-start flex gap-2 text-sm rounded-lg px-3 py-2"
          style={{ background: theme.brandAccentBg, color: theme.brandAccentText }}
          aria-label="Clear search" onClick={() => setPage("submissions")}>
          Search results for “{params.q}” ×
        </button>
      )}
      {params.submission && !submissions.some(s => s.id === params.submission) && (
        <p role="status" style={{ color: theme.headerSubtitle }}>This update is unavailable for this account.</p>
      )}
      {/* Stat cards (clickable → filtered views) */}
      <div className="flex gap-3 flex-wrap">
        <StatCard
          icon={Inbox}
          iconBg={theme.badgeCompletedBg}
          iconColor={theme.badgeCompletedText}
          value={counters.total}
          label="Total Submissions"
          context={monthFilter === "all" ? "all months" : monthLabel(monthFilter)}
          active={statusFilter === "all" && !urgentOnly}
          onClick={() => chooseStatus("all")}
        />
        <StatCard
          icon={AlertTriangle}
          iconBg={theme.badgeRejectedBg}
          iconColor={theme.badgeRejectedText}
          value={counters.urgent}
          label="Urgent"
          context="unresolved"
          active={urgentOnly && statusFilter === "all"}
          onClick={() => chooseStatus("all", true)}
        />
        <StatCard
          icon={RefreshCw}
          iconBg={theme.badgeShippingBg}
          iconColor={theme.badgeShippingText}
          value={counters.followUps}
          label="Open Follow-Ups"
          context="open conversations"
          active={statusFilter === "follow_up" && !urgentOnly && !replyOnly}
          onClick={() => chooseStatus("follow_up")}
        />
        <StatCard
          icon={CheckCircle2}
          iconBg={theme.badgeApprovedBg}
          iconColor={theme.badgeApprovedText}
          value={counters.resolved}
          label="Resolved"
          context="closed out"
          active={statusFilter === "resolved"}
          onClick={() => chooseStatus("resolved")}
        />
      </div>

      {/* Filters */}
      <div className="k-filters flex items-center gap-2 flex-wrap">
        {replyOnly && (
          <button className="rounded-full px-3 py-1.5 text-sm"
            style={{ background: theme.brandAccentBg, color: theme.brandAccentText }}
            onClick={() => updateFilters({ replyOnly: false })} aria-label="Show all open follow-ups">Needs my reply ×</button>
        )}
        {scope && appUser?.role !== "submitter" && (
          <button
            onClick={() => updateFilters({ scope: null, replyOnly: false })}
            className="flex items-center gap-1.5 text-sm rounded-full px-3 py-1.5 cursor-pointer"
            style={{ background: theme.brandAccentBg, border: `1px solid ${theme.brandAccentBorder}`, color: theme.brandAccentText }}
            title="Clear scope — show the full feed"
          >
            {scope === "review" ? "Review scope" : "My submissions"} ×
          </button>
        )}
        {(["all", ...STATUSES] as StatusFilter[]).map((st) => (
          <button
            key={st}
            aria-pressed={statusFilter === st && !(urgentOnly && st === "all")}
            onClick={() => chooseStatus(st, urgentOnly && st !== "all" && st !== "resolved")}
            className="text-sm rounded-full px-3 py-1.5 cursor-pointer"
            style={
              statusFilter === st && !(urgentOnly && st === "all")
                ? { background: theme.filterBtnActiveBg, border: `1px solid ${theme.filterBtnActiveBorder}`, color: theme.filterBtnActiveText }
                : { background: theme.filterBtnBg, border: `1px solid ${theme.filterBtnBorder}`, color: theme.filterBtnText }
            }
          >
            {st === "all" ? "All" : STATUS_LABELS[st]}
          </button>
        ))}
        <button
          aria-pressed={urgentOnly}
          onClick={() => chooseStatus(statusFilter === "resolved" ? "all" : statusFilter, !urgentOnly)}
          className="flex items-center gap-1.5 text-sm rounded-full px-3 py-1.5 cursor-pointer"
          style={
            urgentOnly
              ? { background: theme.urgentAlertBg, border: `1px solid ${theme.urgentAlertBorder}`, color: theme.urgentAlertText }
              : { background: theme.filterBtnBg, border: `1px solid ${theme.filterBtnBorder}`, color: theme.filterBtnText }
          }
        >
          <AlertTriangle size={12} /> Urgent only
        </button>
        <div className="k-filter-divider w-px h-6 mx-1" style={{ background: theme.filterDivider }} />
        <select aria-label="Filter by month" value={monthFilter} onChange={(e) => updateFilters({ monthFilter: e.target.value })} className="text-sm rounded-lg px-2 py-1.5 cursor-pointer" style={selectStyle}>
          <option value="all">All months</option>
          {months.map((m) => (
            <option key={m} value={m}>{monthLabel(m)}</option>
          ))}
        </select>
        <select hidden={personal && territories.length < 2} aria-label="Filter by territory" value={territoryFilter} onChange={(e) => updateFilters({ territoryFilter: e.target.value })} className="text-sm rounded-lg px-2 py-1.5 cursor-pointer" style={selectStyle}>
          <option value="all">All territories</option>
          {territories.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select aria-label="Filter by update type" value={typeFilter} onChange={(e) => updateFilters({ typeFilter: e.target.value })} className="text-sm rounded-lg px-2 py-1.5 cursor-pointer" style={selectStyle}>
          <option value="all">All types</option>
          {Object.entries(TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {/* Feed */}
      {filtered.length === 0 ? (
        <div
          className="rounded-2xl p-10 flex flex-col items-center text-center gap-3"
          style={{ background: theme.panelBg, border: `1px solid ${theme.panelBorder}`, boxShadow: theme.panelShadow }}
        >
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ background: theme.emptyIconBg, border: `1px solid ${theme.emptyIconBorder}` }}
          >
            <Inbox size={20} style={{ color: theme.emptySub }} />
          </div>
          <h2 className="font-semibold" style={{ color: theme.emptyTitle }}>
            {caughtUp
              ? "You’re caught up" : submissions.length === 0 ? "No submissions yet" : "Nothing matches these filters"}
          </h2>
          <p className="text-sm max-w-sm" style={{ color: theme.emptySub }}>
            {caughtUp
              ? "No updates need your reply. Choose All to see your history."
              : submissions.length === 0
              ? personal ? "Use New Update to submit your first report." : "Updates will appear here as territory managers submit them."
              : "Try clearing a filter."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3" aria-label="Matching updates">
          {filtered.map((s: Submission) => (
            <SubmissionCard
              key={s.id}
              submission={s}
              selected={s.id === ticket?.id}
              onClick={() => {
                // ?tab=timeline (shell "personal follow-ups" link) means the
                // user came here to reply — open every card on the composer.
                open(s.id, replyOnly && params.tab === "timeline" ? "timeline" : undefined);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

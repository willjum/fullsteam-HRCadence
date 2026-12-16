import { useLayoutEffect, useMemo, useRef } from "react";
import { AlertTriangle, ChevronDown, Clock3, Inbox, ListFilter, MessagesSquare } from "lucide-react";
import { useTheme } from "../../theme/ThemeContext";
import { useAuth } from "../../lib/auth";
import { useNav } from "../../lib/navigation";
import { useSubmissions, monthLabel } from "../../lib/submissions";
import { isLiveUrgent } from "../../lib/status";
import { currentReportingMonth } from "../../forms/registry";
import { bucketize, reviewable } from "../../rework/queue";
import { needsReply } from "../../lib/ticket";
import { useDisclosure } from "./AccountMenu";

// One definition for the sidebar popover, the phone sheet and Classic's
// ribbon. Each count travels with its exact filter destination.
export function useSubmissionShortcuts(includeReview = true) {
  const { appUser } = useAuth();
  const { setPage } = useNav();
  const { submissions, loading, error } = useSubmissions(appUser);
  const month = currentReportingMonth();
  const reviews = appUser?.role !== "submitter";
  const { pending, urgent, replies, review, personal } = useMemo(() => {
    const queue = submissions.filter(s => reviewable(appUser, s));
    return {
      pending: queue.filter(s => !s.imported && s.status === "pending" && s.reportingMonth === month).length,
      urgent: queue.filter(isLiveUrgent).length,
      replies: submissions.filter(s => s.submittedBy === appUser?.email && needsReply(s)).length,
      personal: !!appUser?.ownTerritory || submissions.some(s => s.submittedBy === appUser?.email),
      review: includeReview && reviews && appUser ? bucketize(submissions, appUser).review.length : 0,
    };
  }, [appUser, month, reviews, includeReview, submissions]);

  const links = [
    { key: "review", Icon: Inbox, label: "Needs review", detail: "All territories", count: review,
      show: includeReview && reviews, go: () => setPage("dashboard", { queue: "review" }) },
    { key: "pending", Icon: Clock3, label: "Pending", detail: monthLabel(month), count: pending,
      show: reviews, go: () => setPage("submissions", { scope: "review", month, status: "pending" }) },
    { key: "urgent", Icon: AlertTriangle, label: "Urgent", detail: "All months", count: urgent,
      show: reviews, go: () => setPage("submissions", { scope: "review", urgent: "1" }) },
    { key: "reply", Icon: MessagesSquare, label: replies === 1 ? "Personal follow-up" : "Personal follow-ups",
      detail: "Needs your reply", count: replies, show: replies > 0,
      go: () => setPage("submissions", { scope: "own", status: "follow_up", tab: "timeline", reply: "needed" }) },
  ];
  return { month, reviews, replies, review, personal, loading, error,
    links: loading || error ? [] : links.filter(link => link.show) };
}

export default function Activity({ compact }: { compact?: boolean }) {
  const sidebar = compact !== undefined;
  const { theme } = useTheme();
  const { month, reviews, replies, review, links, loading, error } = useSubmissionShortcuts(sidebar);
  const { group, trigger, open, setOpen, id } = useDisclosure();
  const popover = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !sidebar) return;
    function align() {
      if (!popover.current || !trigger.current) return;
      const rect = trigger.current.getBoundingClientRect();
      const bottom = window.innerHeight - popover.current.offsetHeight - 12;
      popover.current.style.top = Math.max(12, Math.min(rect.top - 8, bottom)) + "px";
    }
    align();
    window.addEventListener("resize", align);
    document.addEventListener("scroll", align, true);
    return () => {
      window.removeEventListener("resize", align);
      document.removeEventListener("scroll", align, true);
    };
  }, [open, compact, replies, sidebar]);

  if (!reviews && (error || loading || !replies)) return null;
  const unavailable = error || loading;
  const shortcuts = links.map(({ key, Icon, label, detail, count, go }) => (
    <button key={key} onClick={go} title={key === "pending" ? "Awaiting review for " + detail : undefined}
      style={{ color: key === "urgent" && count ? theme.badgeRejectedText : key === "reply" ? theme.brandAccentText : undefined }}>
      <Icon size={sidebar ? 15 : 14} aria-hidden /><strong>{count}</strong>
      {sidebar ? <span>{label}<small>{key === "review" && "Overview · "}{detail}</small></span>
        : " " + (key === "pending" ? "awaiting review" : label.toLowerCase())}
    </button>
  ));
  if (!sidebar) return (
    <div className="k-activity" style={{ borderBottom: "1px solid " + theme.headerBorder }}>
      {unavailable ? <p role="status">{error ? "Update counts unavailable" : "Checking updates…"}</p> : shortcuts}
      <span>Territory Updates · {monthLabel(month)}</span>
    </div>
  );
  if (unavailable) return error ? <span className="sr-only" role="status">Update counts unavailable</span> : null;

  const count = reviews ? review : replies;
  const label = "Submission shortcuts · " + count + (count === 1 ? " needs" : " need") + (reviews ? " review" : " your reply");
  return (
    <div className="kw-shortcuts" ref={group}>
      <button className="kw-shortcut-trigger" ref={trigger} aria-label={label} aria-expanded={open}
        data-hint={label} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        {compact ? <ListFilter size={18} /> : <><span>{count}</span><ChevronDown size={12} /></>}
      </button>
      {open && <div className="kw-popover" ref={popover} id={id} role="group" aria-label="Submission shortcuts"
        style={{ background: theme.notifBg, borderColor: theme.notifBorder, boxShadow: theme.notifShadow }}>
        {shortcuts}
      </div>}
    </div>
  );
}

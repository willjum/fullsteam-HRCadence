import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef } from "react";
import { useTheme } from "../../theme/ThemeContext";
import { useAuth } from "../../lib/auth";
import { useNav } from "../../lib/navigation";
import { useSubmissions, monthLabel } from "../../lib/submissions";
import { isLiveUrgent } from "../../lib/status";
import { currentReportingMonth } from "../../forms/registry";
import { reviewable } from "../../rework/queue";
import { needsReply } from "../../lib/ticket";
import { AlertTriangle, Clock3, MessagesSquare } from "lucide-react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import "../../styles/kalends.css";

function Activity() {
  const { appUser } = useAuth();
  const { setPage } = useNav();
  const { theme } = useTheme();
  const { submissions, loading, error } = useSubmissions(appUser);
  const month = currentReportingMonth();
  const reviews = appUser?.role !== "submitter";
  const queue = submissions.filter(s => reviewable(appUser, s));
  const pending = queue.filter(s => !s.imported && s.status === "pending" && s.reportingMonth === month).length;
  const urgent = queue.filter(isLiveUrgent).length;
  const replies = submissions.filter(s => s.submittedBy === appUser?.email && needsReply(s)).length;
  if (!reviews && (error || loading || !replies)) return null;

  return (
    <div className="k-activity" style={{ borderBottom: "1px solid " + theme.headerBorder }}>
      {error || loading ? (
        <p role="status">{error ? "Update counts unavailable" : "Checking updates…"}</p>
      ) : (
        <>
          {reviews && <>
            <button onClick={() => setPage("submissions", { scope: "review", month, status: "pending" })}
              title={"Awaiting review for " + monthLabel(month)}>
              <Clock3 size={14} /><strong>{pending}</strong> awaiting review
            </button>
            <button onClick={() => setPage("submissions", { scope: "review", urgent: "1" })}
              style={{ color: urgent ? theme.badgeRejectedText : undefined }}>
              <AlertTriangle size={14} /><strong>{urgent}</strong> urgent
            </button>
          </>}
          {replies > 0 && <button onClick={() => setPage("submissions", { scope: "own", status: "follow_up", tab: "timeline", reply: "needed" })}
            style={{ color: theme.brandAccentText }}>
            <MessagesSquare size={14} /><strong>{replies}</strong> personal follow-up{replies === 1 ? "" : "s"}
          </button>}
        </>
      )}
      <span>Territory Updates · {monthLabel(month)}</span>
    </div>
  );
}

export default function AppShell({ children, onNewUpdate }: {
  children: ReactNode;
  onNewUpdate: () => void;
}) {
  const { theme } = useTheme();
  const { page, params } = useNav();
  const main = useRef<HTMLElement>(null);
  const route = page + JSON.stringify(params);
  const previous = useRef(route);
  useEffect(() => {
    if (route === previous.current) return;
    previous.current = route;
    if (!document.querySelector("dialog[open]")) {
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    }
  }, [route]);

  return (
    <div className="k-app" style={{
      background: theme.appBg, color: theme.headerTitle,
      "--k-border": theme.panelBorder, "--k-muted": theme.navInactiveText,
      "--k-hover": theme.notifItemHoverBg, "--k-panel": theme.notifBg,
      "--k-accent": theme.brandAccent, "--k-display": theme.displayFont,
    } as CSSProperties}>
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header onNewUpdate={onNewUpdate} />
        <Activity />
        <main ref={main} className="k-content" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}

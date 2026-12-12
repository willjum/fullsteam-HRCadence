import { ReactNode } from "react";
import { useTheme } from "../../theme/ThemeContext";
import { useAuth } from "../../lib/auth";
import { useSubmissions } from "../../lib/submissions";
import { isLiveUrgent } from "../../lib/status";
import Sidebar from "./Sidebar";
import Header from "./Header";

/** Quarter label for the ops ribbon, Pacific-ish (month precision is fine). */
function quarterLabel(): string {
  const now = new Date();
  return `Q${Math.floor(now.getMonth() / 3) + 1} ${now.getFullYear()}`;
}

function OpsRibbon({ pending, urgent }: { pending: number; urgent: number }) {
  const { theme } = useTheme();
  return (
    <div
      className="flex items-center justify-between gap-4 px-8 h-10 shrink-0 text-xs overflow-x-auto whitespace-nowrap"
      style={{ background: theme.headerBg, borderBottom: `1px solid ${theme.headerBorder}` }}
    >
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1.5" style={{ color: theme.badgeApprovedText }}>
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: theme.badgeApprovedText }} />
          Live
        </span>
        <span style={{ color: theme.headerDivider }}>|</span>
        <span style={{ color: theme.headerSubtitle }}>
          <span style={{ color: pending > 0 ? theme.badgePendingText : theme.headerSubtitle }}>{pending}</span>{" "}
          awaiting review
        </span>
        <span style={{ color: theme.headerSubtitle }}>
          <span style={{ color: urgent > 0 ? theme.badgeRejectedText : theme.headerSubtitle }}>{urgent}</span>{" "}
          urgent
        </span>
        <span style={{ color: theme.headerSubtitle }}>
          Last updated <span style={{ color: theme.headerTitle }}>just now</span>
        </span>
      </div>
      <span className="hidden sm:block" style={{ color: theme.headerSubtitle }}>
        Full Steam Staffing · HR Territory Ops · {quarterLabel()}
      </span>
    </div>
  );
}

export default function AppShell({
  children,
  onNewUpdate,
}: {
  children: ReactNode;
  onNewUpdate: () => void;
}) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  // One scoped live subscription powers the ribbon + sidebar badges. Pages run
  // their own identical queries; the SDK shares the underlying watch streams.
  const { submissions } = useSubmissions(appUser);
  const pending = submissions.filter((s) => s.status === "pending").length;
  const urgent = submissions.filter(isLiveUrgent).length;

  return (
    <div className="min-h-screen flex" style={{ background: theme.appBg }}>
      {/* Ambient glows */}
      <div
        className="fixed -top-40 -left-40 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ background: theme.ambientGlow1 }}
      />
      <div
        className="fixed -bottom-40 -right-40 w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ background: theme.ambientGlow2 }}
      />

      <Sidebar onNewUpdate={onNewUpdate} pendingCount={pending} urgentCount={urgent} />

      <div className="flex-1 flex flex-col min-w-0">
        <Header onNewUpdate={onNewUpdate} />
        <OpsRibbon pending={pending} urgent={urgent} />
        <main className="relative flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}

import { useTheme } from "../../theme/ThemeContext";
import { FLAG_LABELS } from "../../lib/constants";
import { deriveTitle, TYPE_LABELS } from "../../lib/submissions";
import { isLiveUrgent, typeMeta } from "../../lib/status";
import type { Submission } from "../../types/models";
import StatusBadge from "./StatusBadge";
import { replyLabel, useSummary } from "../../lib/ticket";
import { useAuth } from "../../lib/auth";
import { initials } from "../../lib/users";
import { AlertTriangle, Sparkles } from "lucide-react";

export default function SubmissionCard({
  submission: s,
  selected,
  onClick,
}: {
  submission: Submission;
  selected: boolean;
  onClick: () => void;
}) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const summary = useSummary(s);
  const activeFlags = Object.entries(s.flags ?? {}).filter(([, v]) => v);

  return (
    <button
      onClick={onClick}
      className="k-submission w-full text-left rounded-2xl p-4 sm:p-5 cursor-pointer transition-colors"
      style={{
        background: selected ? theme.rowSelectedBg : theme.panelBg,
        border: `1px solid ${theme.panelBorder}`,
        boxShadow: theme.panelShadow,
      }}
      onMouseEnter={(e) => {
        if (!selected) e.currentTarget.style.background = theme.rowHoverBg;
      }}
      onMouseLeave={(e) => {
        if (!selected) e.currentTarget.style.background = theme.panelBg;
      }}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
            style={{
              background: theme.rowAvatarBg,
              border: `1px solid ${theme.rowAvatarBorder}`,
              color: theme.rowAvatarColor,
            }}
          >
            {initials(s.submitterName)}
          </div>
          <div className="min-w-0">
            <div
              className="text-sm font-medium"
              style={{ color: selected ? theme.rowTitleSelected : theme.rowTitle }}
            >
              {deriveTitle(s)}
            </div>
            <div className="text-xs truncate" style={{ color: theme.rowRequester }}>
              {s.submitterName} ·{" "}
              {new Date(s.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isLiveUrgent(s) && s.type !== "urgent_flag" && (
            <span
              className="inline-flex items-center gap-1 text-xs font-medium rounded-full px-2.5 py-1"
              style={{
                background: theme.urgentAlertBg,
                border: `1px solid ${theme.urgentAlertBorder}`,
                color: theme.urgentAlertText,
              }}
            >
              <AlertTriangle size={11} /> Urgent
            </span>
          )}
          <span
            className="inline-block text-xs font-medium rounded-full px-2.5 py-1"
            style={{
              background: typeMeta(theme, s.type).bg,
              color: typeMeta(theme, s.type).text,
              border: `1px solid color-mix(in srgb, ${typeMeta(theme, s.type).text} 25%, transparent)`,
            }}
          >
            {TYPE_LABELS[s.type]}
          </span>
          <StatusBadge status={s.status} label={replyLabel(s, s.submittedBy === appUser?.email)} />
        </div>
      </div>

      {/* AI summary */}
      <div className="mt-3 flex items-start gap-2">
        <Sparkles size={14} className="mt-0.5 shrink-0" style={{ color: theme.drawerPillIcon }} />
        <p className="text-sm leading-relaxed" style={{ color: theme.drawerDesc }}>
          {summary.text}
        </p>
      </div>

      {/* Flags */}
      {activeFlags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {activeFlags.map(([k]) => (
            <span
              key={k}
              className="text-xs font-medium rounded-full px-2 py-0.5"
              style={{
                background: theme.badgePendingBg,
                border: `1px solid color-mix(in srgb, ${theme.badgePendingText} 25%, transparent)`,
                color: theme.badgePendingText,
              }}
            >
              {FLAG_LABELS[k] ?? k}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}

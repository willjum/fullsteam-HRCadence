import { useEffect, useState } from "react";
import { useTheme } from "../../theme/ThemeContext";
import { useAuth } from "../../lib/auth";
import { useNav } from "../../lib/navigation";
import { canAct } from "../../lib/visibility";
import { FLAG_LABELS, QUESTIONS, Status, STATUSES } from "../../lib/constants";
import { statusMeta, typeMeta, relTime } from "../../lib/status";
import { addNote, monthLabel, TYPE_LABELS, updateStatus } from "../../lib/submissions";
import type { Submission } from "../../types/models";
import StatusBadge from "../feed/StatusBadge";
import { AlertTriangle, Send, Sparkles, X } from "lucide-react";

type Tab = "details" | "timeline";

export default function SubmissionDrawer({
  submission: s,
  onClose,
}: {
  submission: Submission;
  onClose: () => void;
}) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { setPage } = useNav();
  const [tab, setTab] = useState<Tab>("details");
  const [noteDraft, setNoteDraft] = useState("");
  const [busy, setBusy] = useState(false);

  // Gotcha #3: the drawer is reused across cards — reset ALL per-item state.
  useEffect(() => {
    setTab("details");
    setNoteDraft("");
    setBusy(false);
  }, [s.id]);

  const mayAct = appUser ? canAct(appUser, s) : false;
  // TAB1: submitters may REPLY (append notes) on their own submissions —
  // rules enforce append-only; status actions stay reviewer-only (mayAct).
  const mayReply = mayAct || appUser?.email === s.submittedBy;
  const activeFlags = Object.entries(s.flags ?? {}).filter(([, v]) => v);

  const timeline = [
    {
      author: s.submitterName,
      avatar: "",
      content: `Submitted ${TYPE_LABELS[s.type]} update`,
      eventType: "created",
      createdAt: s.createdAt,
    },
    ...s.notes,
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const submitNote = async () => {
    if (!appUser || !noteDraft.trim()) return;
    setBusy(true);
    await addNote(s.id, appUser, noteDraft.trim());
    setNoteDraft("");
    setBusy(false);
  };

  const tm = typeMeta(theme, s.type);
  const typeBadge = { background: tm.bg, color: tm.text };

  return (
    <>
      {/* Scrim */}
      <div className="fixed inset-0 z-30" style={{ background: "rgba(0,0,0,0.35)" }} onClick={onClose} />

      <aside
        className="fixed right-3 top-3 bottom-3 z-40 flex flex-col rounded-2xl overflow-hidden"
        style={{
          width: "min(clamp(560px, 46vw, 760px), calc(100vw - 24px))",
          background: theme.drawerBg,
          border: `1px solid ${theme.drawerBorder}`,
          boxShadow: theme.drawerShadow,
          animation: "fssDrawerIn 0.22s ease",
        }}
      >
        {/* ── Header ──────────────────────────────────────────────── */}
        <div className="p-5 pb-0 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Reference pill: period · territory */}
              <button
                onClick={() => { onClose(); setPage("territory", { t: s.territory }); }}
                title={`Open ${s.territory}'s territory profile`}
                className="text-[11px] font-medium tracking-wide rounded-md px-2 py-1 uppercase cursor-pointer transition-colors"
                style={{
                  background: theme.drawerIdBg,
                  border: `1px solid ${theme.drawerIdBorder}`,
                  color: theme.drawerIdColor,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = theme.brandAccentText)}
                onMouseLeave={(e) => (e.currentTarget.style.color = theme.drawerIdColor)}
              >
                {monthLabel(s.reportingMonth)} · {s.territory} ↗
              </button>
              <span
                className="text-xs font-medium rounded-full px-2.5 py-1"
                style={{
                  ...typeBadge,
                  border: `1px solid color-mix(in srgb, ${typeBadge.color} 25%, transparent)`,
                }}
              >
                {TYPE_LABELS[s.type]}
              </span>
              {s.urgent && (
                <span
                  className="inline-flex items-center gap-1 text-xs font-medium rounded-full px-2 py-1"
                  style={{
                    background: theme.urgentAlertBg,
                    border: `1px solid ${theme.urgentAlertBorder}`,
                    color: theme.urgentAlertText,
                  }}
                >
                  <AlertTriangle size={11} /> Urgent
                </span>
              )}
            </div>
            <button
              aria-label="Close"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
              style={{
                background: theme.drawerCloseBg,
                border: `1px solid ${theme.drawerCloseBorder}`,
                color: theme.drawerCloseColor,
              }}
            >
              <X size={15} />
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 flex-wrap">
            <h2 className="text-lg font-semibold tracking-tight" style={{ color: theme.drawerTitle }}>
              {s.territory}
            </h2>
            <StatusBadge status={s.status} />
          </div>
          <div className="mt-1 text-xs" style={{ color: theme.drawerMeta }}>
            {s.submitterName} ·{" "}
            {new Date(s.createdAt).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </div>

          {/* Status actions */}
          {mayAct && (
            <div className="mt-4 flex flex-wrap gap-2">
              {STATUSES.filter((st) => st !== s.status).map((st: Status) => {
                const m = statusMeta(theme, st);
                return (
                  <button
                    key={st}
                    disabled={busy}
                    onClick={async () => {
                      if (!appUser) return;
                      setBusy(true);
                      await updateStatus(s.id, st, appUser);
                      setBusy(false);
                    }}
                    className="text-sm font-medium rounded-lg px-3 py-1.5 cursor-pointer disabled:opacity-50"
                    style={{
                      background: m.bg,
                      border: `1px solid color-mix(in srgb, ${m.text} 30%, transparent)`,
                      color: m.text,
                    }}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Tab bar */}
          <div className="mt-4 flex items-end gap-5" style={{ borderBottom: `1px solid ${theme.drawerTabBorder}` }}>
            {(
              [
                { id: "details", label: "Details" },
                { id: "timeline", label: `Timeline (${timeline.length})` },
              ] as { id: Tab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="relative pb-2.5 text-sm cursor-pointer"
                style={{ color: tab === t.id ? theme.drawerTabActive : theme.drawerTabInactive }}
              >
                {t.label}
                {tab === t.id && (
                  <span
                    className="absolute left-0 right-0 -bottom-px h-0.5 rounded-full"
                    style={{ background: theme.drawerTabLine }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ── Body ────────────────────────────────────────────────── */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
          {tab === "details" ? (
            <>
              {/* AI summary + flags */}
              <section
                className="rounded-xl p-4"
                style={{ background: theme.drawerDetailTableBg, border: `1px solid ${theme.drawerDetailTableBorder}` }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles size={14} style={{ color: theme.drawerPillIcon }} />
                  <h3 className="text-sm font-medium" style={{ color: theme.drawerTitle }}>
                    AI Summary
                  </h3>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: theme.drawerDesc }}>
                  {s.aiSummary ?? "Pending — generated automatically a few seconds after submission."}
                </p>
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
              </section>

              {/* Key/value table of the six fields + context */}
              <section>
                <h3
                  className="text-[11px] font-medium uppercase tracking-wider mb-2"
                  style={{ color: theme.drawerSectionLabel }}
                >
                  Full submission
                </h3>
                <div
                  className="rounded-xl overflow-hidden"
                  style={{ border: `1px solid ${theme.drawerDetailTableBorder}` }}
                >
                  {QUESTIONS.filter((q) => s.formData?.[q.id] !== undefined).map((q, i, arr) => (
                    <div
                      key={q.id}
                      className="p-4"
                      style={{
                        background: theme.drawerDetailTableBg,
                        borderBottom: i < arr.length - 1 ? `1px solid ${theme.drawerDetailRowBorder}` : "none",
                      }}
                    >
                      <div className="text-xs font-medium mb-1" style={{ color: theme.drawerDetailKey }}>
                        {q.short}
                      </div>
                      <div className="text-sm whitespace-pre-wrap" style={{ color: theme.drawerDetailValue }}>
                        {s.formData[q.id] || "—"}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <section className="flex flex-col gap-4">
              {timeline.map((n, i) => (
                <div key={`${n.createdAt}-${i}`} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-semibold shrink-0"
                      style={{
                        background: theme.tlNoteAvatarBg,
                        border: `1px solid ${theme.tlNoteAvatarBorder}`,
                        color: theme.tlNoteAvatarColor,
                      }}
                    >
                      {n.avatar ||
                        n.author
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((p) => p[0]?.toUpperCase())
                          .join("")}
                    </div>
                    {i < timeline.length - 1 && (
                      <div className="w-px flex-1 mt-1" style={{ background: theme.tlLine }} />
                    )}
                  </div>
                  <div className="pb-1 min-w-0">
                    <div className="text-xs" style={{ color: theme.tlAuthor }}>
                      <span className="font-medium">{n.author}</span>
                      <span title={new Date(n.createdAt).toLocaleString()}> · {relTime(n.createdAt)}</span>
                    </div>
                    <div className="text-sm mt-0.5 whitespace-pre-wrap" style={{ color: theme.drawerDesc }}>
                      {n.content}
                    </div>
                  </div>
                </div>
              ))}
            </section>
          )}
        </div>

        {/* Note composer — pinned, Timeline tab only */}
        {mayReply && tab === "timeline" && (
          <div
            className="p-4 shrink-0 flex items-end gap-2"
            style={{ borderTop: `1px solid ${theme.drawerActionBorder}` }}
          >
            <textarea
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Add a note…"
              rows={2}
              className="flex-1 text-sm rounded-xl px-3 py-2 resize-none"
              style={{
                background: theme.searchBg,
                border: `1px solid ${theme.searchBorder}`,
                color: theme.searchColor,
              }}
            />
            <button
              aria-label="Send note"
              disabled={busy || !noteDraft.trim()}
              onClick={submitNote}
              className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer disabled:opacity-40"
              style={{
                background: theme.ctaBg,
                border: `1px solid ${theme.ctaBorder}`,
                color: theme.ctaText,
              }}
            >
              <Send size={15} />
            </button>
          </div>
        )}
      </aside>
    </>
  );
}

import { useEffect, useReducer } from "react";
import type { Submission } from "../types/models";
import { AI_GRACE_MS, aiUnavailable, followUpBall } from "./status";

export function needsReply(s: Submission) {
  return followUpBall(s) === "needs_reply";
}

// The displayed owner changes with each human reply. Keep the persisted
// workflow state intact until a reviewer resumes or resolves the ticket.
export function replyLabel(s: Submission, personal: boolean): string | undefined {
  switch (followUpBall(s)) {
    case "needs_reply": return personal ? "Needs your reply" : "Waiting for manager";
    case "waiting_on_hr": return personal ? "Waiting for HR" : "Manager replied";
    default: return undefined;
  }
}

/** Refresh a missing summary even if the backend never sends another snapshot. */
export function useSummary(s: Submission) {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const text = s.aiSummary?.trim();
  const unavailable = !text && (s.imported || s.status === "resolved" || s.aiSummary !== undefined || aiUnavailable(s));
  const pending = !text && !unavailable;
  useEffect(() => {
    if (!pending) return;
    const remaining = Date.parse(s.createdAt) + AI_GRACE_MS - Date.now();
    const timer = window.setTimeout(refresh, Math.max(0, remaining) + 1);
    return () => window.clearTimeout(timer);
  }, [pending, s.createdAt]);
  return {
    unavailable,
    text: text || (unavailable
      ? "AI summary unavailable. Review the submitted answers."
      : "Preparing the summary. You can review the answers now."),
  };
}

import { onDocumentWritten } from "firebase-functions/v2/firestore";
import * as logger from "firebase-functions/logger";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import {
  publicAppOrigin,
  mailRoute,
  SMTP_PASS,
  SMTP_USER,
  makeTransport,
  monthLabel,
  sendCardEmail,
} from "./mail";

const TYPE_LABELS: Record<string, string> = {
  monthly_update: "Full Monthly Update",
  mid_month: "Mid-Month Update",
  urgent_flag: "Urgent Flag",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  in_review: "In Review",
  follow_up: "Follow-Up",
  resolved: "Resolved",
};

/** Eyebrow badge + escalation per event kind (template's subject_context). */
const EVENT_BADGE: Record<string, { context: string; urgent: boolean; cta: string }> = {
  created: { context: "New Submission", urgent: false, cta: "View in Kalends" },
  created_urgent: { context: "URGENT FLAG", urgent: true, cta: "Review flag" },
  ai_urgent: { context: "URGENT", urgent: true, cta: "Review now" },
  follow_up: { context: "HR has a question", urgent: false, cta: "Reply in Kalends" },
  resolved: { context: "Resolved", urgent: false, cta: "View in Kalends" },
  manager_reply: { context: "Manager replied", urgent: false, cta: "Read the reply" },
};

type RecipientKind = "reviewers" | "reviewers_admins" | "submitter";
interface Evt {
  kind: string;
  recipients: RecipientKind;
  subject: string;
  intro: string;
  quote?: { label: string; text: string };
}

/**
 * TAB1-SUBMISSIONS.md notification matrix — diff-driven, ONE email per
 * qualifying write, recipients derived server-side from the doc + users.
 * Every send is echoed into the submission timeline (eventType "email_sent");
 * that echo write matches no event below, so it cannot cascade.
 */
export const notifyOnSubmissionWrite = onDocumentWritten(
  {
    document: "submissions/{id}",
    secrets: [SMTP_USER, SMTP_PASS],
    timeoutSeconds: 120,
  },
  async (event) => {
    const after = event.data?.after;
    const before = event.data?.before;
    if (!after?.exists) return; // deletions: nothing to say
    const a = after.data()!;
    const b = before?.exists ? before.data()! : null;
    const id = event.params.id;

    // K3 import guard: historical ingestion must be silent — no created /
    // created_urgent email per legacy record. Later GENUINE activity on an
    // imported doc (status change, reply) notifies normally via the diffs.
    if (!b && a.imported === true) return;

    const route = mailRoute(a.territory);
    if (route.mode === "skip") return;

    const notes: any[] = Array.isArray(a.notes) ? a.notes : [];
    const newest = notes.length ? notes[notes.length - 1] : null;
    const notesGrew = b ? notes.length > (Array.isArray(b.notes) ? b.notes.length : 0) : false;
    // Loop guard: short-circuit ONLY when this write is our own echo (notes
    // grew and the new tail is an email_sent entry). A note-less later write
    // (e.g. the AI function setting urgent) must still be evaluated even
    // though an old echo sits at the tail.
    if (notesGrew && newest?.eventType === "email_sent") return;

    const typeLabel = TYPE_LABELS[a.type] ?? String(a.type);
    const title = `${monthLabel(a.reportingMonth)} — ${a.territory}`;

    // ── Exactly one event per write, in priority order ──────────────────
    let evt: Evt | null = null;
    if (!b) {
      evt =
        a.type === "urgent_flag"
          ? {
              kind: "created_urgent",
              recipients: "reviewers_admins",
              subject: `[URGENT] Urgent Flag — ${a.territory}`,
              intro: `${a.submitterName} raised an Urgent Flag for ${a.territory}. This skipped the monthly cycle on purpose.`,
              quote: a.formData?.urgentIssue
                ? { label: "What's urgent", text: String(a.formData.urgentIssue).slice(0, 600) }
                : undefined,
            }
          : {
              kind: "created",
              recipients: "reviewers",
              subject: `[New Submission] ${title}`,
              intro: `${a.submitterName} submitted a ${typeLabel}. The AI summary and issue flags will appear in the dashboard momentarily.`,
            };
    } else if (b.urgent !== true && a.urgent === true && a.type !== "urgent_flag") {
      evt = {
        kind: "ai_urgent",
        recipients: "reviewers_admins",
        subject: `[URGENT] ${title}`,
        intro: `AI review flagged this ${typeLabel} as time-sensitive.`,
        quote: a.aiSummary ? { label: "AI summary", text: String(a.aiSummary).slice(0, 600) } : undefined,
      };
    } else if (b.status !== "follow_up" && a.status === "follow_up") {
      // Quote HR's actual QUESTION: the same write carries the attributed
      // status_change note ("Status → Follow-Up: <question>"). Strip the
      // prefix; a bare status flip (no question given) quotes nothing
      // rather than quoting the mechanical "Status → Follow-Up" line.
      let question: string | null = null;
      if (notesGrew && newest?.eventType === "status_change" && typeof newest.content === "string") {
        const m = newest.content.match(/^Status → [^:]+: ([\s\S]+)$/);
        if (m) question = m[1].trim();
      }
      evt = {
        kind: "follow_up",
        recipients: "submitter",
        subject: `HR has a question — ${title}`,
        intro: `HR set your ${typeLabel} to Follow-Up and needs something from you. Reply directly in the dashboard.`,
        quote: question
          ? { label: `From ${newest?.author ?? "HR"}`, text: question.slice(0, 600) }
          : undefined,
      };
    } else if (b.status !== "resolved" && a.status === "resolved") {
      evt = {
        kind: "resolved",
        recipients: "submitter",
        subject: `Resolved — ${title}`,
        intro: `Your ${typeLabel} has been reviewed and resolved. Nothing further is needed.`,
      };
    } else if (
      notesGrew &&
      newest?.eventType === "note" &&
      (newest.bySubmitter ?? newest.author === a.submitterName) &&
      a.status !== "resolved"
    ) {
      evt = {
        kind: "manager_reply",
        recipients: "reviewers",
        subject: `Manager replied — ${title}`,
        intro: `${a.submitterName} replied on their ${typeLabel}.`,
        quote: { label: `${a.submitterName} wrote`, text: String(newest.content ?? "").slice(0, 600) },
      };
    }
    if (!evt) return;

    // ── Recipients, server-derived (active users only) ───────────────────
    const db = getFirestore();
    const usersSnap = await db.collection("users").get();
    const reviewers: string[] = [];
    const admins: string[] = [];
    const nameOf = new Map<string, string>();
    usersSnap.forEach((d) => {
      const u = d.data();
      if (u.active !== true) return;
      nameOf.set(d.id, String(u.displayName ?? "Team member"));
      // Never route a review to its filer, even if they're the only HR
      // reviewer. Exclude them BEFORE deciding on independent admin fallback.
      if (d.id === a.submittedBy) return;
      if (u.role === "hr" && Array.isArray(u.territories) && u.territories.includes(a.territory))
        reviewers.push(d.id);
      if (u.role === "admin") admins.push(d.id);
    });

    let to: string[];
    if (evt.recipients === "submitter") {
      // Only another reviewer can change status. The active manager must
      // receive the question even if the two people share a display name.
      to = nameOf.has(a.submittedBy) ? [a.submittedBy] : [];
    } else {
      to = [...reviewers];
      if (evt.recipients === "reviewers_admins")
        admins.forEach((e) => { if (!to.includes(e)) to.push(e); });
      if (to.length === 0) to = [...admins]; // unassigned territory → admins fallback
    }

    if (!to.length) {
      logger.warn("notify: no recipients", { id, kind: evt.kind, territory: a.territory });
      return;
    }

    const badge = EVENT_BADGE[evt.kind] ?? EVENT_BADGE.created;
    // Reply-type CTAs land on the drawer's Timeline tab (the composer);
    // everything else keeps the Details default.
    const wantsTimeline = evt.kind === "follow_up" || evt.kind === "manager_reply";
    const ctaUrl =
      `${publicAppOrigin()}/#/submissions?submission=${encodeURIComponent(id)}` +
      (wantsTimeline ? "&tab=timeline" : "");
    const sent = await sendCardEmail(makeTransport(), {
      to,
      subject: evt.subject,
      subjectContext: badge.context,
      urgent: badge.urgent,
      intro: evt.intro,
      territory: String(a.territory),
      typeLabel,
      monthLabel: monthLabel(String(a.reportingMonth)),
      submittedBy: String(a.submitterName ?? a.submittedBy),
      statusLabel: STATUS_LABELS[String(a.status)] ?? String(a.status),
      quote: evt.quote,
      cta: { label: badge.cta, url: ctaUrl },
    });
    if (!sent) return; // failure logged in sendCardEmail; no echo, no retry storm

    // ── Timeline echo — history lives in ONE place ───────────────────────
    // NOTE: send happens BEFORE the echo; enabling retry on this function
    // would risk double-sends (crash between send and echo replays the send).
    // Display names, not emails, in the echo — the submitter can read it.
    // TRUTHFUL delivery logging (Council P1): when the test override
    // redirected the mail, the echo says so instead of naming recipients
    // who never received anything.
    const names = to.map((e) => nameOf.get(e) ?? e).join(", ");
    const redirected = route.mode === "test";
    await after.ref.update({
      notes: FieldValue.arrayUnion({
        author: "Kalends",
        avatar: "KA",
        content: redirected
          ? `Email for ${names} redirected to the test inbox (${evt.kind.replace(/_/g, " ")} — test mode)`
          : `Emailed ${names} (${evt.kind.replace(/_/g, " ")})`,
        eventType: "email_sent",
        createdAt: new Date().toISOString(),
      }),
    });

    logger.info("notify sent", { id, kind: evt.kind, recipients: to.length });
  }
);

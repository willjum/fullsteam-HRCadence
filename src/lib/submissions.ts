import { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
  writeBatch,
  Query,
} from "firebase/firestore";
import { db } from "./firebase";
import { visibleSubmissions } from "./visibility";
import type { AppUser, Submission, TimelineNote } from "../types/models";
import type { Status } from "./constants";
import { STATUS_LABELS } from "./constants";
import { changeDraft } from "./monthlyDrafts";

/**
 * Live submissions, SCOPED per role. firestore.rules rejects out-of-scope
 * queries (a bare fetch-all is denied for hr/submitter), so:
 *   admin/executive → whole collection
 *   hr              → territory-in-list UNION own submissions (2 listeners)
 *   submitter       → own submissions only
 * Sorting is client-side (avoids composite indexes on where+orderBy).
 */
export function useSubmissions(me: AppUser | null) {
  const scope = JSON.stringify([me?.email, me?.role, me?.territories]);
  const [loadedScope, setLoadedScope] = useState("");
  const [chunks, setChunks] = useState<Record<string, Submission[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!me) return;
    setLoadedScope(scope);
    setChunks({});
    setLoading(true);
    setError(null);

    const col = collection(db, "submissions");
    const queries: { key: string; q: Query }[] = [];

    if (me.role === "admin" || me.role === "executive") {
      queries.push({ key: "all", q: query(col) });
    } else if (me.role === "hr") {
      if (me.territories.length > 0) {
        // 'in' throws on an empty array — guarded above.
        queries.push({
          key: "scope",
          q: query(col, where("territory", "in", me.territories)),
        });
      }
      queries.push({
        key: "own",
        q: query(col, where("submittedBy", "==", me.email)),
      });
    } else {
      queries.push({
        key: "own",
        q: query(col, where("submittedBy", "==", me.email)),
      });
    }

    // Repeated snapshots on one listener cannot finish the other half of HR's union.
    const pending = new Set(queries.map(({ key }) => key));
    let active = true;
    const unsubs = queries.map(({ key, q }) =>
      onSnapshot(
        q,
        { includeMetadataChanges: true },
        (snap) => {
          // A locally queued batch can still lose a concurrent monthly
          // filing. Keep displaying the last confirmed state until ack.
          if (!active || snap.metadata.hasPendingWrites) return;
          const list = snap.docs.map(
            (d) => ({ ...(d.data() as Omit<Submission, "id">), id: d.id } as Submission)
          );
          setChunks((prev) => ({ ...prev, [key]: list }));
          pending.delete(key);
          if (pending.size === 0) setLoading(false);
        },
        (e) => {
          if (!active) return;
          setError(e.message || "Could not load updates.");
          setLoading(false);
        }
      )
    );
    return () => {
      active = false;
      unsubs.forEach((u) => u());
    };
  }, [scope]);

  const submissions = useMemo(() => {
    const byId = new Map<string, Submission>();
    for (const list of Object.values(chunks))
      for (const s of list) byId.set(s.id, s);
    // Defense-in-depth on top of the scoped queries:
    const visible = visibleSubmissions([...byId.values()], me);
    visible.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    return visible;
  }, [chunks, me]);

  if (scope !== loadedScope) return { submissions: [], loading: true, error: null };
  return { submissions, loading, error };
}

// ── Writes ────────────────────────────────────────────────────────────────

function makeNote(
  me: AppUser,
  content: string,
  eventType: TimelineNote["eventType"]
): TimelineNote {
  return {
    author: me.displayName,
    avatar: me.displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join(""),
    content,
    eventType,
    createdAt: new Date().toISOString(),
  };
}

/** THE one path for status changes — always attributed in the timeline. */
export async function updateStatus(
  id: string,
  status: Status,
  me: AppUser,
  reason?: string
) {
  await updateDoc(doc(db, "submissions", id), {
    status,
    updatedAt: new Date().toISOString(),
    notes: arrayUnion(
      makeNote(
        me,
        reason?.trim()
          ? `Status → ${STATUS_LABELS[status]}: ${reason.trim()}`
          : `Status → ${STATUS_LABELS[status]}`,
        "status_change"
      )
    ),
  });
}

/** Notes are OBJECTS (never loose args) — Purchasing gotcha #4. */
export async function addNote(s: Submission, me: AppUser, content: string) {
  await updateDoc(doc(db, "submissions", s.id), {
    updatedAt: new Date().toISOString(),
    notes: arrayUnion({ ...makeNote(me, content, "note"), bySubmitter: me.email === s.submittedBy }),
  });
}

/** Create — shape must satisfy firestore.rules (no aiSummary/flags, urgent
 *  false, empty notes, submittedBy == me, status pending). */
export async function createSubmission(
  me: AppUser,
  data: {
    type: Submission["type"];
    territory: string;
    reportingMonth: string;
    formData: Record<string, string>;
    monthlyResponses?: Submission["monthlyResponses"];
  },
  draftRevision?: string
) {
  const now = new Date().toISOString();
  const body = {
    ...data,
    submittedBy: me.email,
    submitterName: me.displayName,
    status: "pending",
    urgent: false,
    notes: [],
    createdAt: now,
    updatedAt: now,
  };

  if (data.type !== "monthly_update") {
    await addDoc(collection(db, "submissions"), body);
    return;
  }

  // Monthly = atomic one-per-(territory, Pacific month), Council P1. The
  // submission and its claim are ONE batch: the claim doc id is
  // {territory}_{YYYY-MM} and claims are create-only in rules for every
  // role, so a second filing fails at the database no matter what the
  // filer could see. Rules also require the pair to arrive together
  // (getAfter cross-checks).
  const subRef = doc(collection(db, "submissions"));
  const claimRef = doc(db, "monthlyClaims", `${data.territory}_${data.reportingMonth}`);
  const receipt = {
    territory: data.territory,
    reportingMonth: data.reportingMonth,
    submissionId: subRef.id,
  };
  if (draftRevision) {
    // A failed filing leaves both the draft and the monthly slot untouched.
    await changeDraft(me.email, data, draftRevision, (tx, ref) => {
      tx.set(subRef, body);
      tx.set(claimRef, receipt);
      tx.delete(ref);
    });
    return;
  }
  const batch = writeBatch(db);
  batch.set(subRef, body);
  batch.set(claimRef, receipt);
  await batch.commit();
}

/** A territory's monthly claim for one month — proves "report on file"
 *  without access to the record itself (reads are scoped in rules).
 *  Distinct from "you submitted": that needs submittedBy === your email. */
export function useMonthlyClaim(territory: string | undefined, reportingMonth: string) {
  type Receipt = "checking" | "unknown" | "filed" | "open";
  const key = territory ? territory + "_" + reportingMonth : "";
  const [receipt, setReceipt] = useState<{ key: string; state: Receipt }>();
  useEffect(() => {
    if (!key) return;
    return onSnapshot(
      doc(db, "monthlyClaims", key),
      { includeMetadataChanges: true },
      snap => {
        const { hasPendingWrites, fromCache } = snap.metadata;
        if (!hasPendingWrites)
          setReceipt({ key, state: snap.exists() ? "filed" : fromCache ? "checking" : "open" });
      },
      () => setReceipt({ key, state: "unknown" })
    );
  }, [key]);
  if (!key) return "open";
  return receipt?.key === key ? receipt.state : "checking";
}

/** Classic and Analytics include a user's own territory in their totals.
 * Include a proxy filing without requesting the report behind the receipt. */
export function useReportedTerritories(me: AppUser | null, month: string, records: Submission[]) {
  const active = new Set(records.filter(s => s.type === "monthly_update" && s.reportingMonth === month)
    .map(s => s.territory));
  const own = me?.ownTerritory;
  const limited = own && (me.role === "submitter" || (me.role === "hr" && !me.territories.includes(own)));
  const receipt = useMonthlyClaim(limited ? own : undefined, month);
  if (own && receipt === "filed") active.add(own);
  const uncertain = Boolean(own && !active.has(own) && (receipt === "unknown" || receipt === "checking"));
  return { active, uncertain };
}

// ── Display helpers ───────────────────────────────────────────────────────

export function monthLabel(reportingMonth: string): string {
  const [y, m] = reportingMonth.split("-").map(Number);
  if (!y || !m) return reportingMonth;
  return new Date(y, m - 1, 1).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export function deriveTitle(s: Submission): string {
  return `${monthLabel(s.reportingMonth)} — ${s.territory}`;
}

export const TYPE_LABELS: Record<Submission["type"], string> = {
  monthly_update: "Full Monthly",
  mid_month: "Mid-Month",
  urgent_flag: "Urgent Flag",
};

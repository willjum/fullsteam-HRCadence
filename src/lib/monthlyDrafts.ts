import { useEffect, useState } from "react";
import {
  collection, doc, getDocFromServer, onSnapshot, runTransaction, serverTimestamp,
  type DocumentSnapshot, type DocumentReference, type Transaction,
} from "firebase/firestore";
import type { AppUser } from "../types/models";
import { steps, visibleAnswers, type Answers, type MonthlySlot } from "../forms/monthly";
import { db } from "./firebase";

export interface MonthlyDraft extends MonthlySlot {
  revision: string;
  step: number;
  answers: Answers;
  savedAt: string;
}

export const slotId = (slot: MonthlySlot) => slot.territory + "_" + slot.reportingMonth;
const drafts = (email: string) => collection(db, "users", email, "monthlyDrafts");
const refFor = (email: string, slot: MonthlySlot) => doc(drafts(email), slotId(slot));

function readDraft(snap: DocumentSnapshot): MonthlyDraft | null {
  if (!snap.exists()) return null;
  const data = snap.data();
  if (data.version !== 1 || !data.revision || !data.answers || !Number.isInteger(data.step)
      || data.step < 0 || data.step >= steps.length || slotId(data as MonthlySlot) !== snap.id) {
    throw new Error("Unsupported monthly draft");
  }
  return { territory: data.territory, reportingMonth: data.reportingMonth, revision: data.revision,
    step: data.step, answers: visibleAnswers(data.answers), savedAt: data.savedAt.toDate().toISOString() };
}

export async function loadDraft(email: string, slot: MonthlySlot) {
  return readDraft(await getDocFromServer(refFor(email, slot)));
}

// Only the author receives this stream. Never include drafts in useSubmissions.
export function useMonthlyDrafts(me: AppUser | null) {
  const email = me?.dashboardRework ? me.email : "";
  const [result, setResult] = useState<{ email: string; items: MonthlyDraft[]; error?: boolean }>();
  useEffect(() => {
    if (!email) return;
    const failed = () => setResult({ email, items: [], error: true });
    return onSnapshot(drafts(email), { includeMetadataChanges: true }, snap => {
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      try {
        const items = snap.docs.map(d => readDraft(d)!).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
        setResult({ email, items });
      } catch { failed(); }
    }, failed);
  }, [email]);
  if (!email || email !== result?.email) return { items: [], error: false };
  return { items: result.items.filter(d => !me?.ownTerritory || d.territory === me.ownTerritory), error: !!result.error };
}

export class DraftConflict extends Error {}

// Compare and write in the same transaction. A stale device can neither
// overwrite nor discard a newer revision, even during a submit or retry.
export function changeDraft(email: string, slot: MonthlySlot, revision: string | null,
  write: (transaction: Transaction, ref: DocumentReference) => void) {
  const ref = refFor(email, slot);
  return runTransaction(db, async tx => {
    const stored = await tx.get(ref);
    if (stored.exists() ? !revision || stored.data().revision !== revision : revision !== null)
      throw new DraftConflict();
    write(tx, ref);
  });
}

export async function saveDraft(email: string, slot: MonthlySlot, revision: string | null, step: number, answers: Answers) {
  const next = doc(drafts(email)).id;
  await changeDraft(email, slot, revision, (tx, ref) => tx.set(ref, {
    version: 1, territory: slot.territory, reportingMonth: slot.reportingMonth, revision: next,
    answers: visibleAnswers(answers), step, savedAt: serverTimestamp(),
  }));
  return next;
}

export const discardDraft = (email: string, slot: MonthlySlot, revision: string) =>
  changeDraft(email, slot, revision, (tx, ref) => tx.delete(ref));

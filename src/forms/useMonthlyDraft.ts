import { useEffect, useRef, useState } from "react";
import { discardDraft, DraftConflict, saveDraft, type MonthlyDraft } from "../lib/monthlyDrafts";
import type { Answers, MonthlySlot } from "./monthly";

type Status = "empty" | "pending" | "saving" | "saved" | "failed" | "conflict";
type Page = { step: number; answers: Answers };

// An editor is mounted for one account and one reporting slot. The input
// state stays responsive while transactions are serialized in edit order.
export function useMonthlyDraft(email: string, slot: MonthlySlot, initial?: MonthlyDraft) {
  const [page, setPage] = useState<Page>({ step: initial?.step ?? 0, answers: initial?.answers ?? {} });
  const [status, setStatus] = useState<Status>(initial ? "saved" : "empty");
  const revision = useRef(initial?.revision ?? null);
  const latest = useRef(page);
  const saved = useRef(page);
  const writing = useRef<Promise<boolean> | null>(null);
  const timer = useRef<number>();
  const ended = useRef(false);
  const conflict = useRef(false);

  function failed(e: unknown) {
    if (e instanceof DraftConflict) conflict.current = true;
    setStatus(conflict.current ? "conflict" : "failed");
    return false;
  }

  function flush(): Promise<boolean> {
    window.clearTimeout(timer.current);
    if (ended.current || conflict.current) return Promise.resolve(false);
    if (writing.current) return writing.current;
    if (latest.current === saved.current) return Promise.resolve(true);
    setStatus("saving");
    writing.current = (async () => {
      try {
        while (!ended.current && latest.current !== saved.current) {
          const next = latest.current;
          revision.current = await saveDraft(email, slot, revision.current, next.step, next.answers);
          saved.current = next;
        }
        if (!ended.current) setStatus("saved");
        return !ended.current;
      } catch (error) {
        return failed(error);
      } finally {
        writing.current = null;
      }
    })();
    return writing.current;
  }

  function edit(next: Page) {
    latest.current = next;
    setPage(next);
    if (conflict.current) return;
    window.clearTimeout(timer.current);
    if (!writing.current) {
      setStatus("pending");
      timer.current = window.setTimeout(flush, 550);
    }
  }

  async function discard() {
    window.clearTimeout(timer.current);
    if (writing.current) await writing.current;
    if (conflict.current) return false;
    try {
      if (revision.current) await discardDraft(email, slot, revision.current);
      ended.current = true;
      return true;
    } catch (error) {
      // A rejected delete does not make a previously confirmed save dirty.
      if (error instanceof DraftConflict || latest.current !== saved.current) return failed(error);
      return false;
    }
  }

  useEffect(() => {
    ended.current = false;
    const warn = (event: BeforeUnloadEvent) => {
      if (ended.current || latest.current === saved.current) return;
      event.preventDefault();
      event.returnValue = true;
    };
    const saveOnHide = () => { if (document.hidden) void flush(); };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", saveOnHide);
    return () => {
      ended.current = true;
      window.clearTimeout(timer.current);
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", saveOnHide);
    };
  }, []);

  return { ...page, status, revision, edit, flush, discard, failed };
}

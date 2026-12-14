import { useEffect, useState } from "react";
import { useTheme } from "../../theme/ThemeContext";
import { useDialogFocus } from "./useDialogFocus";

/** Keep drafts in component memory. Never copy HR responses into browser storage. */
export function useDraftGuard(dirty: boolean) {
  const [pending, setPending] = useState<(() => void) | null>(null);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function guard(action: () => void) {
    if (dirty) setPending(() => action);
    else action();
  }

  const confirmation = pending && (
    <DiscardDialog onStay={() => setPending(null)} onLeave={() => {
      setPending(null);
      pending();
    }} />
  );
  return { guard, confirmation };
}

function DiscardDialog({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  const { theme } = useTheme();
  const dialog = useDialogFocus(onStay);
  return (
    <dialog ref={dialog} className="k-dialog" aria-labelledby="discard-title" aria-describedby="discard-help"
      style={{ width: "min(380px, calc(100vw - 32px))", background: theme.drawerBg, color: theme.drawerTitle,
        boxShadow: theme.drawerShadow, border: "1px solid " + theme.drawerBorder }}
      onClick={e => { e.stopPropagation(); if (e.target === e.currentTarget) onStay(); }}>
      <div className="p-6">
        <h2 id="discard-title" className="text-lg font-semibold" style={{ fontFamily: theme.displayFont }}>Discard your draft?</h2>
        <p id="discard-help" className="mt-2 text-sm" style={{ color: theme.drawerDesc }}>
          You’ll lose the text you haven’t sent.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button autoFocus onClick={onStay} className="min-h-11 px-4 rounded-xl font-medium"
            style={{ background: theme.ctaBg, color: theme.ctaText, border: "1px solid " + theme.brandAccentBorder }}>
            Keep editing
          </button>
          <button onClick={onLeave} className="min-h-11 px-4 rounded-xl font-medium"
            style={{ color: theme.badgeRejectedText }}>Discard</button>
        </div>
      </div>
    </dialog>
  );
}

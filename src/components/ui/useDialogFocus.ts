import { useLayoutEffect, useRef } from "react";

/** The native modal makes the rest of the page inert and restores trigger focus. */
export function useDialogFocus(onDismiss: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const dismiss = useRef(onDismiss);
  useLayoutEffect(() => { dismiss.current = onDismiss; }, [onDismiss]);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    // Some WebKit close requests send a non-cancelable cancel event.
    // Handle Escape first so a dirty dialog can keep its draft visible.
    // Never let Escape on the confirmation dismiss the parent as well.
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing) return;
      if (!(event.target instanceof Element) || event.target.closest("dialog") !== dialog) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) dismiss.current();
    };
    const cancel = (event: Event) => {
      event.preventDefault();
      if (event.cancelable) dismiss.current();
      else window.setTimeout(() => {
        if (!dialog.isConnected) return;
        if (!dialog.open) dialog.showModal();
        dismiss.current();
      }, 0);
    };
    dialog.addEventListener("keydown", onKey);
    dialog.addEventListener("cancel", cancel);
    dialog.showModal();
    return () => {
      dialog.removeEventListener("keydown", onKey);
      dialog.removeEventListener("cancel", cancel);
      dialog.close();
    };
  }, []);
  return ref;
}

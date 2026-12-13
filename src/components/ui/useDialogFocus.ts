import { useLayoutEffect, useRef } from "react";

/** The native modal makes the rest of the page inert and restores trigger focus. */
export function useDialogFocus(onDismiss: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const dismiss = useRef(onDismiss);
  useLayoutEffect(() => { dismiss.current = onDismiss; }, [onDismiss]);

  useLayoutEffect(() => {
    const dialog = ref.current!;
    const cancel = (event: Event) => {
      event.preventDefault();
      dismiss.current();
    };
    dialog.addEventListener("cancel", cancel);
    dialog.showModal();
    return () => {
      dialog.removeEventListener("cancel", cancel);
      dialog.close();
    };
  }, []);
  return ref;
}

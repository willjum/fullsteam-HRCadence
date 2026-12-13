import { useEffect } from "react";
import { useDialogFocus } from "../ui/useDialogFocus";
import Sidebar from "./Sidebar";

export default function MobileNavigation({ onClose }: { onClose: () => void }) {
  const ref = useDialogFocus(onClose);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 960px)");
    const resize = () => { if (desktop.matches) onClose(); };
    desktop.addEventListener("change", resize);
    window.addEventListener("hashchange", onClose);
    return () => {
      desktop.removeEventListener("change", resize);
      window.removeEventListener("hashchange", onClose);
    };
  }, [onClose]);

  return (
    <dialog ref={ref} className="k-dialog k-navigation" aria-label="Navigation"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <Sidebar onDismiss={onClose} />
    </dialog>
  );
}

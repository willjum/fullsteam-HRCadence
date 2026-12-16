import { createPortal } from "react-dom";
import { Check, Moon, Sun, X } from "lucide-react";
import { useTheme } from "../../theme/ThemeContext";
import { THEMES, type ThemeTokens } from "../../theme/themes";
import { useDialogFocus } from "../ui/useDialogFocus";

function Preview({ t }: { t: ThemeTokens }) {
  return (
    <span aria-hidden className="flex h-24 overflow-hidden rounded-lg"
      style={{ background: t.appBg, border: "1px solid " + t.panelBorder }}>
      <span className="w-1/4 p-1.5 space-y-1" style={{ background: t.sidebarBg, borderRight: "1px solid " + t.panelBorder }}>
        <span className="block w-2/3 h-1 rounded mb-2" style={{ background: t.headerTitle }} />
        <span className="block h-2 rounded" style={{ background: t.brandAccent }} />
        <span className="block h-1 rounded" style={{ background: t.panelBorder }} />
      </span>
      <span className="flex-1 p-2 space-y-1">
        <span className="flex justify-between py-1"><span className="w-1/3 h-1 rounded" style={{ background: t.headerTitle }} />
          <span className="w-1/4 h-1.5 rounded" style={{ background: t.ctaBg }} /></span>
        <span className="block rounded p-1.5 space-y-1" style={{ background: t.panelBg, border: "1px solid " + t.panelBorder }}>
          {[1,2,3].map(i => <span key={i} className="block h-1 rounded" style={{ background: t.panelBorder }} />)}
        </span>
      </span>
    </span>
  );
}

export default function AppearanceModal({ onClose }: { onClose: () => void }) {
  const { theme, setTheme } = useTheme();
  const dialog = useDialogFocus(onClose);
  return createPortal(
    <dialog className="k-dialog k-appearance" aria-label="Appearance" ref={dialog}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="p-5 space-y-4" style={{ background: theme.drawerBg, color: theme.headerTitle,
        border: "1px solid " + theme.drawerBorder, boxShadow: theme.drawerShadow }}>
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold tracking-tight" style={{ fontFamily: theme.displayFont }}>Appearance</h2>
          <button className="k-icon" aria-label="Close" onClick={onClose}><X size={18} /></button>
        </div>
        <div className="flex flex-wrap gap-3">
          {Object.values(THEMES).map(t => {
            const selected = theme.id === t.id;
            const Icon = t.isDark ? Moon : Sun;
            return (
              <button key={t.id} aria-pressed={selected} onClick={() => setTheme(t.id)}
                className="flex-1 min-w-32 rounded-xl p-2.5 text-left"
                style={{ background: selected ? theme.brandAccentBg : theme.appBg,
                  border: "1px solid " + (selected ? theme.brandAccent : theme.panelBorder) }}>
                <Preview t={t} />
                <span className="flex items-center gap-2 mt-3 text-sm font-semibold">
                  <Icon size={15} />{t.label}
                  {selected && <Check size={16} className="ml-auto" style={{ color: theme.brandAccentText }} />}
                </span>
                <span className="block mt-1 text-xs" style={{ color: theme.headerSubtitle }}>{t.isDark ? "Dark" : "Light"}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs" style={{ color: theme.headerSubtitle }}>Saved in this browser.</p>
          <button className="rounded-lg px-5 py-2 font-semibold text-sm" style={{ background: theme.ctaBg, color: theme.ctaText }}
            onClick={onClose}>Done</button>
        </div>
      </div>
    </dialog>, document.body
  );
}

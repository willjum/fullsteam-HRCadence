import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "../../theme/ThemeContext";
import { THEMES, ThemeId } from "../../theme/themes";
import { Check, Moon, Sun, X } from "lucide-react";

const DESCRIPTIONS: Record<ThemeId, string> = {
  dark: "The original deep-black theme",
  "dark-hc": "Black, with brighter text",
  "dark-rose": "Deep black, rose accents",
  light: "Clean, cool white",
  "light-warm": "Soft, warm paper tones",
  "light-rose": "Crisp white, rose accents",
};

function ThemeCard({
  id,
  selected,
  onSelect,
}: {
  id: ThemeId;
  selected: boolean;
  onSelect: () => void;
}) {
  const { theme } = useTheme();
  const t = THEMES[id];
  return (
    <button
      onClick={onSelect}
      className="text-left rounded-xl p-3 cursor-pointer relative"
      style={{
        background: theme.panelBg,
        border: `1px solid ${selected ? theme.navActiveBorder : theme.panelBorder}`,
        boxShadow: selected ? `0 0 0 1px ${theme.navActiveBorder}` : "none",
      }}
    >
      {/* Mini preview */}
      <div
        className="rounded-lg p-2.5 mb-2.5 flex flex-col gap-1.5"
        style={{ background: t.appBg, border: `1px solid ${t.panelBorder}` }}
      >
        <div className="h-1.5 rounded-full w-3/4" style={{ background: t.rowTitle, opacity: 0.85 }} />
        <div className="h-1.5 rounded-full w-1/2" style={{ background: t.emptySub, opacity: 0.6 }} />
        <div className="flex items-center gap-1 mt-0.5">
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: t.navActiveBarColor }} />
          <div className="h-1 rounded-full w-1/3" style={{ background: t.emptySub, opacity: 0.4 }} />
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-sm font-medium" style={{ color: theme.rowTitle }}>
            {t.label}
          </div>
          <div className="text-xs mt-0.5" style={{ color: theme.emptySub }}>
            {DESCRIPTIONS[id]}
          </div>
        </div>
        {selected && (
          <div
            className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
            style={{ background: t.navActiveBarColor }}
          >
            <Check size={12} color="#fff" />
          </div>
        )}
      </div>
    </button>
  );
}

export default function AppearanceModal({ onClose }: { onClose: () => void }) {
  const { theme, darkPref, lightPref, setTheme } = useTheme();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const sectionLabel = {
    color: theme.navSectionLabel,
  };

  // Portal to <body>: the sidebar is position:sticky, which creates a
  // stacking context — a fixed modal rendered inside it would paint UNDER
  // the main content regardless of z-index.
  return createPortal(
    <>
      <div className="fixed inset-0 z-40" style={{ background: "rgba(0,0,0,0.5)" }} onClick={onClose} />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          className="w-full max-w-lg rounded-2xl pointer-events-auto overflow-hidden"
          style={{
            background: theme.drawerBg,
            border: `1px solid ${theme.drawerBorder}`,
            boxShadow: theme.drawerShadow,
          }}
        >
          <div
            className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: `1px solid ${theme.drawerHeaderBorder}` }}
          >
            <div>
              <h2 className="font-semibold" style={{ color: theme.drawerTitle }}>
                Appearance
              </h2>
              <p className="text-xs mt-0.5" style={{ color: theme.drawerMeta }}>
                Set your dark and light themes
              </p>
            </div>
            <button
              aria-label="Close"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
              style={{
                background: theme.drawerCloseBg,
                border: `1px solid ${theme.drawerCloseBorder}`,
                color: theme.drawerCloseColor,
              }}
            >
              <X size={15} />
            </button>
          </div>

          <div className="p-5 flex flex-col gap-5">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider mb-2" style={sectionLabel}>
                <Moon size={11} /> Dark mode preference
              </div>
              <div className="grid grid-cols-3 gap-3">
                <ThemeCard id="dark" selected={darkPref === "dark"} onSelect={() => setTheme("dark")} />
                <ThemeCard id="dark-hc" selected={darkPref === "dark-hc"} onSelect={() => setTheme("dark-hc")} />
                <ThemeCard id="dark-rose" selected={darkPref === "dark-rose"} onSelect={() => setTheme("dark-rose")} />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider mb-2" style={sectionLabel}>
                <Sun size={11} /> Light mode preference
              </div>
              <div className="grid grid-cols-3 gap-3">
                <ThemeCard id="light" selected={lightPref === "light"} onSelect={() => setTheme("light")} />
                <ThemeCard id="light-warm" selected={lightPref === "light-warm"} onSelect={() => setTheme("light-warm")} />
                <ThemeCard id="light-rose" selected={lightPref === "light-rose"} onSelect={() => setTheme("light-rose")} />
              </div>
            </div>
          </div>

          <div
            className="flex items-center justify-between px-5 py-4"
            style={{ borderTop: `1px solid ${theme.drawerActionBorder}` }}
          >
            <p className="text-xs" style={{ color: theme.emptySub }}>
              The Dark/Light toggle uses these picks.
            </p>
            <button
              onClick={onClose}
              className="text-sm rounded-lg px-4 py-2 font-medium cursor-pointer"
              style={{ background: theme.ctaBg, border: `1px solid ${theme.ctaBorder}`, color: theme.ctaText }}
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}

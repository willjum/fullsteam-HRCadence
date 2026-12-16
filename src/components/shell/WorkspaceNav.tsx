import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { useTheme } from "../../theme/ThemeContext";
import { useSectionNavigation } from "../../lib/workspace";
import { useUi } from "../../lib/ui";
import { roleName, sectionNames, sectionsFor } from "./sections";
import KalendsLogo from "../brand/KalendsLogo";
import AccountMenu from "./AccountMenu";
import Activity from "./Activity";

export default function WorkspaceNav() {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { section, visit } = useSectionNavigation();
  const { sidebarCollapsed: compact, setSidebarCollapsed } = useUi();
  const nav = useRef<HTMLElement>(null);
  const [hint, setHint] = useState<{ label: string; y: number } | null>(null);

  // One selection bar travels between sections, including when a nested
  // profile is opened. Measure the active row so new groups need no offsets.
  useLayoutEffect(() => {
    const root = nav.current;
    if (!root) return;
    const active = root.querySelector<HTMLElement>("[aria-current]");
    function align() {
      if (active) root.style.setProperty("--kw-current", active.offsetTop + "px");
    }
    align();
    const observer = new ResizeObserver(align);
    observer.observe(root);
    return () => observer.disconnect();
  }, [section, compact, appUser]);

  if (!appUser) return null;
  const titles = sectionNames(appUser);
  const groups = sectionsFor(appUser, true);

  function showHint(target: EventTarget) {
    const button = (target as Element).closest<HTMLElement>("[data-hint]");
    const label = button?.dataset.hint;
    if (!label || (!compact && !button.classList.contains("kw-shortcut-trigger")) || button.getAttribute("aria-expanded") === "true") {
      setHint(null);
      return;
    }
    const rect = button.getBoundingClientRect();
    setHint({ label, y: rect.top + rect.height / 2 });
  }
  return (
    <aside className="k-rail k-desktop-rail kw-rail" data-collapsed={compact}
      style={{ "--kw-rail": theme.sidebarBg, "--kw-active": theme.navActiveBg, "--kw-selected": theme.navActiveText,
        "--kw-pill": theme.navBadgeBg, "--kw-shadow": theme.notifShadow } as CSSProperties}
      onPointerOver={e => showHint(e.target)} onPointerLeave={() => setHint(null)}
      onFocus={e => showHint(e.target)} onBlur={() => setHint(null)}
      onClick={() => setHint(null)} onKeyDown={e => { if (e.key === "Escape") setHint(null); }}>
      <div className="k-brand-row">
        <KalendsLogo onDark={theme.isDark} compact={compact} width={142} />
        <button className="k-icon kw-fold" title={compact ? "Expand" : "Collapse"}
          aria-label={compact ? "Expand" : "Collapse"} data-hint="Expand sidebar"
          onClick={() => setSidebarCollapsed(!compact)}>
          {compact ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>
      <div className="kw-scroll" onScroll={() => setHint(null)}>
        <nav ref={nav} aria-label="Main">
          {groups.map(({ title, items }) => (
            <div role="group" aria-label={title} key={title} className="kw-group">
              <p className="k-nav-label" aria-hidden>{title}</p>
              {items.map(({ id, icon: Icon }) => (
                <div className="kw-item" key={id}>
                  <button className="kw-link" aria-label={titles[id]} data-hint={titles[id]}
                    aria-current={section === id ? "page" : undefined} onClick={() => visit(id)}>
                    <Icon aria-hidden size={18} strokeWidth={1.8} />
                    <span>{titles[id]}</span>
                  </button>
                  {id === "submissions" && <Activity compact={compact} />}
                </div>
              ))}
            </div>
          ))}
        </nav>
      </div>
      <AccountMenu role={roleName(appUser)} />
      {hint && <span className="kw-hint" aria-hidden style={{ top: hint.y }}>{hint.label}</span>}
    </aside>
  );
}

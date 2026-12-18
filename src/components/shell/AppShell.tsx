import type { CSSProperties, ReactNode } from "react";
import { useLayoutEffect, useRef } from "react";
import { useTheme } from "../../theme/ThemeContext";
import { useAuth } from "../../lib/auth";
import { useNav } from "../../lib/navigation";
import { useDesktopLayout, useWorkspaceMemory, WorkspaceContext } from "../../lib/workspace";
import Activity from "./Activity";
import Sidebar from "./Sidebar";
import WorkspaceNav from "./WorkspaceNav";
import Header from "./Header";
import "../../styles/kalends.css";
import "../../styles/workspace.css";
import "../../styles/mobile-workspace.css";

export default function AppShell({ children, onNewUpdate }: {
  children: ReactNode;
  onNewUpdate: () => void;
}) {
  const { theme } = useTheme();
  const { page, params, returning } = useNav();
  const { appUser } = useAuth();
  const workspace = useWorkspaceMemory(appUser);
  const desktop = useDesktopLayout();
  const mobile = !!workspace && !desktop;
  const preview = page === "preview";
  const main = useRef<HTMLElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const previous = useRef(params);
  useLayoutEffect(() => {
    if (!workspace) return;
    const before = history.scrollRestoration;
    history.scrollRestoration = "manual";
    function raised() { shell.current?.toggleAttribute("data-raised", window.scrollY > 4); }
    raised();
    window.addEventListener("scroll", raised, { passive: true });
    return () => {
      history.scrollRestoration = before;
      window.removeEventListener("scroll", raised);
    };
  }, [workspace]);

  useLayoutEffect(() => {
    const changed = previous.current !== params;
    previous.current = params;
    const content = main.current;
    if (!content) return;
    let observer: ResizeObserver | undefined;
    if (changed && !document.querySelector("dialog[open]")) {
      const target = returning && !params.submission && page !== "territory" ? workspace?.scroll[page] ?? 0 : 0;
      content.focus({ preventScroll: true });
      window.scrollTo(0, target);
      if (workspace && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        content.animate([{ opacity: 0.72 }, { opacity: 1 }], { duration: 155, easing: "ease-out" });
      }
      // A live list can initially be just its loading message. Retry once
      // it grows, but never keep pulling a user back after they take over.
      if (target > window.scrollY + 1) {
        observer = new ResizeObserver(() => {
          window.scrollTo(0, target);
          if (window.scrollY >= target - 1) observer?.disconnect();
        });
        observer.observe(content);
      }
    }
    if (!workspace) return;
    const remember = () => { workspace.scroll[page] = window.scrollY; };
    remember();
    window.addEventListener("scroll", remember, { passive: true });
    const stop = () => observer?.disconnect();
    const timer = observer && window.setTimeout(stop, 4000);
    if (observer) {
      window.addEventListener("wheel", stop, { passive: true });
      window.addEventListener("keydown", stop);
      window.addEventListener("pointerdown", stop);
    }
    return () => {
      window.clearTimeout(timer);
      stop();
      window.removeEventListener("scroll", remember);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("keydown", stop);
      window.removeEventListener("pointerdown", stop);
    };
  }, [page, params, returning, workspace]);

  return (
    <WorkspaceContext.Provider value={workspace}>
      <div ref={shell} className={"k-app" + (workspace ? (desktop ? " kw" : " km") : "")} style={{
        background: theme.appBg, color: theme.headerTitle,
        "--k-border": theme.panelBorder, "--k-muted": theme.navInactiveText,
        "--k-hover": theme.notifItemHoverBg, "--k-panel": theme.notifBg,
        "--k-accent": theme.brandAccent, "--k-display": theme.displayFont,
        "--kw-line": theme.filterBtnBorder, "--kw-canvas": theme.appBg, "--kw-ink": theme.headerTitle,
        "--kw-surface": theme.panelBg, "--kw-accent": theme.brandAccentText,
        "--km-selected": theme.navActiveBg, "--km-cta": theme.ctaBg, "--km-cta-ink": theme.ctaText,
        "--km-shadow": theme.notifShadow, "--km-danger": theme.badgeRejectedText,
      } as CSSProperties}>
        {!preview && (!workspace ? <Sidebar /> : desktop && <WorkspaceNav />)}
        <div className="flex-1 flex flex-col min-w-0">
          {!preview && <Header mobile={mobile} onNewUpdate={onNewUpdate} />}
          {!workspace && <Activity />}
          <main ref={main} className={preview ? "k-content ih-content" : "k-content"} tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
    </WorkspaceContext.Provider>
  );
}

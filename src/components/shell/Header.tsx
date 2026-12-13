import { useEffect, useRef, useState } from "react";
import { useTheme } from "../../theme/ThemeContext";
import { useNav, Page } from "../../lib/navigation";
import { useAuth } from "../../lib/auth";
import { initials } from "../../lib/users";
import KalendsLogo from "../brand/KalendsLogo";
import AppearanceModal from "./AppearanceModal";
import MobileNavigation from "./MobileNavigation";
import { LogOut, Menu, Moon, Palette, Plus, Search, Sun, X } from "lucide-react";

const TITLES: Record<Page, string> = {
  dashboard: "Overview", submissions: "Submissions", analytics: "Analytics",
  users: "Users", territory: "Territory profile",
};

export default function Header({ onNewUpdate }: { onNewUpdate: () => void }) {
  const { theme, setFamily } = useTheme();
  const { page, params, setPage } = useNav();
  const { appUser, signOutUser } = useAuth();
  const manager = appUser?.dashboardRework && appUser.role === "submitter";
  const title = manager ? (page === "submissions" ? "History" : "My updates")
    : page === "dashboard" && !appUser?.dashboardRework ? "Dashboard" : TITLES[page];
  const [panel, setPanel] = useState<"menu" | "search" | "account" | "appearance" | null>(null);
  const [q, setQ] = useState(params.q ?? "");
  const input = useRef<HTMLInputElement>(null);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  const account = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => { setQ(params.q ?? ""); }, [params.q, page]);
  useEffect(() => {
    if (panel === "search") input.current?.focus();
  }, [panel]);

  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPanel("search");
        input.current?.focus();
      } else if (e.key === "Escape") {
        if (panel === "account") account.current?.focus();
        if (input.current === document.activeElement) {
          input.current?.blur();
          searchTrigger.current?.focus();
        }
        setPanel(null);
      }
    }
    function outside(e: Event) {
      if (panel === "account" && !menu.current?.contains(e.target as Node)) {
        // Moving focus into a newly mounted dialog can fire before effect cleanup.
        setPanel(current => current === "account" ? null : current);
      }
    }
    document.addEventListener("keydown", keys);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", keys);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [panel]);

  return (
    <>
      <header className="k-header" style={{ background: theme.headerBg, borderBottom: "1px solid " + theme.headerBorder }}>
        <button className="k-icon k-mobile" aria-label="Open navigation" aria-haspopup="dialog"
          aria-expanded={panel === "menu"} onClick={() => setPanel("menu")}><Menu size={20} /></button>
        <button className="k-mobile k-home" aria-label="Kalends home" onClick={() => setPage("dashboard")}>
          <KalendsLogo onDark={theme.isDark} width={110} />
        </button>
        <h1 className="k-heading">{title}</h1>
        <div className="k-search-space">
          <button ref={searchTrigger} aria-label="Search updates" aria-expanded={panel === "search"}
            className="k-icon k-mobile" onClick={() => setPanel("search")}><Search size={18} /></button>
          <form role="search" className={"k-search" + (panel === "search" ? " k-open" : "")}
            onSubmit={e => {
              e.preventDefault();
              setPage("submissions", q.trim() ? { q: q.trim() } : {});
              input.current?.blur();
              setPanel(null);
            }}
            style={{ background: theme.searchBg, borderColor: theme.searchBorder, color: theme.searchColor }}>
            <button aria-label="Run search" className="k-icon"><Search size={16} /></button>
            <input ref={input} value={q} onChange={e => setQ(e.target.value)}
              aria-label="Search updates" type="search" placeholder="Search updates" enterKeyHint="search" />
            <kbd aria-hidden>⌘ K</kbd>
            <button className="k-mobile k-icon" type="button" aria-label="Close search"
              onClick={() => { setPanel(null); searchTrigger.current?.focus(); }}><X size={18} /></button>
          </form>
        </div>
        <button className="k-icon k-family" aria-label={theme.isDark ? "Use light theme" : "Use dark theme"}
          title={theme.isDark ? "Use light theme" : "Use dark theme"}
          onClick={() => setFamily(theme.isDark ? "light" : "dark")}>
          {theme.isDark ? <Sun size={17} /> : <Moon size={17} />}
        </button>
        <button aria-label="New Update" title="New Update" className="k-new" onClick={onNewUpdate}
          style={{ background: theme.ctaBg, borderColor: theme.ctaBorder, color: theme.ctaText }}>
          <Plus size={18} /><span>New Update</span>
        </button>
        <div className="relative shrink-0" ref={menu}>
          <button ref={account} aria-label="Account settings" aria-expanded={panel === "account"}
            className="k-icon" onClick={() => setPanel(panel === "account" ? null : "account")}>
            <span className="k-avatar" style={{ background: theme.rowAvatarBg, color: theme.rowAvatarColor }}>
              {initials(appUser?.displayName ?? "?")}
            </span>
          </button>
          {panel === "account" && (
            <div className="k-account" style={{ background: theme.notifBg, borderColor: theme.notifBorder, boxShadow: theme.notifShadow }}>
              <p className="px-3 pb-2 pt-1 text-sm font-medium">{appUser?.displayName}</p>
              <button className="k-nav-link" onClick={() => { account.current?.focus(); setPanel("appearance"); }}>
                <Palette size={16} />Appearance…
              </button>
              <button className="k-nav-link" onClick={signOutUser}><LogOut size={16} />Sign out</button>
            </div>
          )}
        </div>
        {panel === "menu" && <MobileNavigation onClose={() => setPanel(null)} />}
        {panel === "appearance" && <AppearanceModal onClose={() => setPanel(null)} />}
      </header>
      <h1 className="k-mobile k-heading">{title}</h1>
    </>
  );
}

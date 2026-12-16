import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTheme } from "../../theme/ThemeContext";
import { useNav } from "../../lib/navigation";
import { useAuth } from "../../lib/auth";
import { useSectionNavigation, useWorkspace } from "../../lib/workspace";
import KalendsLogo from "../brand/KalendsLogo";
import AccountMenu from "./AccountMenu";
import MobileNavigation from "./MobileNavigation";
import MobileWorkspace from "./MobileWorkspace";
import { initials } from "../../lib/users";
import { ArrowLeft, ChevronRight, Menu, Moon, Plus, Search, Sun, X } from "lucide-react";
import { sectionNames } from "./sections";
import { searchShortcut } from "./searchShortcut";
import GlobalSearch from "./GlobalSearch";

export default function Header({ mobile, onNewUpdate }: { mobile: boolean; onNewUpdate: () => void }) {
  const { theme, setTheme } = useTheme();
  const { page, params, setPage } = useNav();
  const { appUser } = useAuth();
  const workspace = useWorkspace();
  const { section, visit } = useSectionNavigation();
  const manager = appUser?.dashboardRework && appUser.role === "submitter";
  const titles = sectionNames(appUser);
  const title = titles[page];
  const shortcut = mobile ? "" : searchShortcut(navigator);
  const [panel, setPanel] = useState<"menu" | "search" | null>(null);
  const [q, setQ] = useState(params.q ?? "");
  const input = useRef<HTMLInputElement>(null);
  const searchTrigger = useRef<HTMLButtonElement>(null);

  // Close transient controls when a link, browser Back or rotation changes
  // the destination. The underlying view state lives in the workspace.
  useLayoutEffect(() => { setPanel(null); }, [params, mobile]);
  useLayoutEffect(() => {
    if (!workspace || page==="territory") return;
    workspace.recent=[page,...(workspace.recent ?? []).filter(id=>id!==page)].slice(0,4);
  },[workspace,page]);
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
        if (input.current === document.activeElement) {
          input.current?.blur();
          searchTrigger.current?.focus();
        }
        setPanel(null);
      }
    }
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, []);

  return (
    <>
      <header className="k-header" style={{ background: theme.headerBg, borderBottom: "1px solid " + theme.headerBorder }}>
        {!workspace && <button className="k-icon k-mobile" aria-label="Open navigation" aria-haspopup="dialog"
          aria-expanded={panel === "menu"} onClick={() => setPanel("menu")}><Menu size={20} /></button>}
        {mobile && page === "territory" ? (
          <button className="k-icon km-back" aria-label={"Back to " + titles[section]}
            onClick={() => visit(section)}><ArrowLeft size={21} /></button>
        ) : (
          <button className="k-mobile k-home" aria-label="Kalends home"
            onClick={() => {
              if (!mobile) setPage("dashboard");
              else if (page === "dashboard") window.scrollTo(0, 0);
              else visit("dashboard");
            }}>
            <KalendsLogo onDark={theme.isDark} compact={mobile} width={110} />
          </button>
        )}
        {workspace && !mobile && page === "territory" && (
          <nav className="kw-path" aria-label="Breadcrumb">
            <button onClick={() => visit(section)}>{titles[section]}</button>
            <ChevronRight size={15} aria-hidden />
          </nav>
        )}
        <h1 className="k-heading">{title}</h1>
        {workspace ? <div className="k-search-space">
          <button ref={searchTrigger} className="gs-trigger" aria-label="Search Kalends"
            aria-keyshortcuts="Control+k Meta+k" aria-haspopup="dialog" aria-expanded={panel==="search"}
            style={mobile ? undefined : {background:theme.searchBg,borderColor:theme.searchBorder}}
            onClick={()=>setPanel("search")}>
            <Search size={mobile ? 18 : 16} aria-hidden/>
            {!mobile && <><span>Search Kalends</span>{shortcut && <kbd aria-hidden>{shortcut}</kbd>}</>}
          </button>
        </div> : <div className="k-search-space">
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
            <input ref={input} value={q} onChange={e => setQ(e.target.value)} aria-keyshortcuts="Control+k Meta+k"
              aria-label="Search updates" type="search" placeholder="Search updates" enterKeyHint="search" />
            {shortcut && <kbd aria-hidden className="whitespace-nowrap">{shortcut}</kbd>}
            <button className="k-mobile k-icon" type="button" aria-label="Close search"
              onClick={() => { setPanel(null); searchTrigger.current?.focus(); }}><X size={18} /></button>
          </form>
        </div>}
        {!workspace && <button className="k-icon k-family" aria-label={theme.isDark ? "Use light theme" : "Use dark theme"}
          title={theme.isDark ? "Use light theme" : "Use dark theme"}
          onClick={() => setTheme(theme.isDark ? "light" : "dark")}>
          {theme.isDark ? <Sun size={17} /> : <Moon size={17} />}
        </button>}
        {mobile && manager ? (
          <button className="k-icon" aria-label="Account settings" aria-haspopup="dialog"
            aria-expanded={panel === "menu"} onClick={() => setPanel("menu")}>
            <span className="k-avatar" style={{ background: theme.rowAvatarBg, color: theme.rowAvatarColor }}>
              {initials(appUser.displayName)}
            </span>
          </button>
        ) : (
          <button aria-label="New Update" aria-haspopup="dialog" title="New Update" className="k-new" onClick={onNewUpdate}
            data-primary={!!manager}
            style={workspace && !manager ? undefined : { background: theme.ctaBg, borderColor: theme.ctaBorder, color: theme.ctaText }}>
            <Plus size={mobile ? 21 : 18} />{!mobile && <span>New Update</span>}
          </button>
        )}
        {!workspace && <AccountMenu />}
        {!workspace && panel === "menu" && <MobileNavigation onClose={() => setPanel(null)} />}
      </header>
      {workspace && panel==="search" && <GlobalSearch key={JSON.stringify([appUser.email,appUser.role,appUser.territories])}
        me={appUser} close={()=>setPanel(null)} create={onNewUpdate} />}
      {!workspace && <h1 className="k-mobile k-heading">{title}</h1>}
      {mobile && <MobileWorkspace open={panel === "menu"} onOpen={() => setPanel("menu")}
        onClose={() => setPanel(null)} onNewUpdate={onNewUpdate} />}
    </>
  );
}

import { useEffect, useRef, useState } from "react";
import { useTheme } from "../../theme/ThemeContext";
import { useNav, Page } from "../../lib/navigation";
import { useAuth } from "../../lib/auth";
import AppearanceModal from "./AppearanceModal";
import { ChevronDown, LogOut, Moon, Palette, Plus, Search, Sun } from "lucide-react";

const TITLES: Record<Page, { title: string; subtitle: string }> = {
  dashboard: { title: "Dashboard", subtitle: "What needs HR attention" },
  submissions: { title: "Submissions", subtitle: "Territory updates feed" },
  analytics: { title: "Analytics", subtitle: "Trends, flags & territory heatmap" },
  users: { title: "Users", subtitle: "Roles & territory assignments" },
  territory: { title: "Territory Profile", subtitle: "History, flags & open items" },
};

function initialsOf(name: string): string {
  return name.split(" ").map((p) => p[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
}

export default function Header({ onNewUpdate }: { onNewUpdate: () => void }) {
  const { theme, setFamily } = useTheme();
  const { page, setPage } = useNav();
  const { appUser, signOutUser } = useAuth();
  const t = TITLES[page];

  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // ⌘K / Ctrl+K focuses search (Purchasing parity).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Close the user menu on outside click.
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  const submitSearch = () => {
    const query = q.trim();
    setPage("submissions", query ? { q: query } : {});
    inputRef.current?.blur();
  };

  const segment = (family: "dark" | "light", label: string, Icon: typeof Moon) => {
    const active = theme.isDark === (family === "dark");
    return (
      <button
        onClick={() => setFamily(family)}
        className="flex items-center gap-1.5 text-sm rounded-lg px-3 py-1.5 cursor-pointer transition-colors"
        style={
          active
            ? { background: theme.filterBtnActiveBg, border: `1px solid ${theme.filterBtnActiveBorder}`, color: theme.filterBtnActiveText }
            : { border: "1px solid transparent", color: theme.filterBtnText }
        }
      >
        <Icon size={13} />
        {label}
      </button>
    );
  };

  return (
    <header
      className="sticky top-0 z-10 flex items-center gap-4 px-8 h-16 shrink-0"
      style={{ background: theme.headerBg, borderBottom: `1px solid ${theme.headerBorder}` }}
    >
      <div className="shrink-0">
        <h1 className="text-2xl font-semibold tracking-tight leading-tight" style={{ color: theme.headerTitle }}>
          {t.title}
        </h1>
        <p className="text-xs" style={{ color: theme.headerSubtitle }}>
          {t.subtitle}
        </p>
      </div>

      {/* Search — filters the submissions feed */}
      <div className="flex-1 flex justify-center px-2 min-w-0">
        <div
          className="flex items-center gap-2.5 rounded-xl px-3.5 h-10 w-full max-w-md transition-colors"
          style={{
            background: focused ? theme.searchFocusBg : theme.searchBg,
            border: `1px solid ${focused ? theme.searchFocusBorder : theme.searchBorder}`,
            boxShadow: focused ? theme.searchFocusShadow : "none",
          }}
        >
          <Search size={14} className="shrink-0" style={{ color: theme.searchIconColor }} />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(e) => { if (e.key === "Enter") submitSearch(); }}
            placeholder="Search updates, territories, people..."
            className="flex-1 min-w-0 bg-transparent outline-none text-sm"
            style={{ color: theme.searchColor }}
          />
          <span
            className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px]"
            style={{ background: theme.kbdBg, border: `1px solid ${theme.kbdBorder}`, color: theme.kbdColor }}
          >
            ⌘K
          </span>
        </div>
      </div>

      {/* Dark / Light segmented toggle */}
      <div
        className="hidden md:flex items-center gap-0.5 rounded-xl p-1 shrink-0"
        style={{ background: theme.bellBg, border: `1px solid ${theme.bellBorder}` }}
      >
        {segment("dark", "Dark", Moon)}
        {segment("light", "Light", Sun)}
      </div>

      {/* New Update CTA (Purchasing-parity header placement) */}
      <button
        onClick={onNewUpdate}
        className="hidden sm:flex items-center gap-2 rounded-xl px-4 h-10 text-sm font-medium cursor-pointer transition-colors shrink-0"
        style={{ background: theme.ctaBg, border: `1px solid ${theme.ctaBorder}`, color: theme.ctaText }}
        onMouseEnter={(e) => (e.currentTarget.style.background = theme.ctaHoverBg)}
        onMouseLeave={(e) => (e.currentTarget.style.background = theme.ctaBg)}
      >
        <Plus size={15} />
        New Update
      </button>

      {/* User pill + menu */}
      <div className="relative shrink-0" ref={menuRef}>
        <button
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-2.5 rounded-xl pl-1.5 pr-2.5 h-10 cursor-pointer transition-colors"
          style={{ background: theme.userPillBg, border: `1px solid ${theme.userPillBorder}` }}
          onMouseEnter={(e) => (e.currentTarget.style.background = theme.userPillHoverBg)}
          onMouseLeave={(e) => (e.currentTarget.style.background = theme.userPillBg)}
        >
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[11px] font-semibold"
            style={{ background: theme.ctaIconBg, color: theme.ctaIconColor }}
          >
            {initialsOf(appUser?.displayName ?? "?")}
          </span>
          <span className="hidden lg:block text-sm" style={{ color: theme.userPillText }}>
            {appUser?.displayName.split(" ")[0]} {appUser?.displayName.split(" ")[1]?.[0]}.
          </span>
          <ChevronDown size={13} style={{ color: theme.userPillCaret }} />
        </button>

        {menuOpen && (
          <div
            className="absolute right-0 top-full mt-2 min-w-44 rounded-xl overflow-hidden z-30"
            style={{ background: theme.notifBg, border: `1px solid ${theme.notifBorder}`, boxShadow: theme.notifShadow }}
          >
            <button
              onClick={() => { setMenuOpen(false); setAppearanceOpen(true); }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm cursor-pointer text-left"
              style={{ color: theme.userWidgetName }}
            >
              <Palette size={14} style={{ color: theme.userWidgetSettings }} />
              Appearance…
            </button>
            <button
              onClick={signOutUser}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm cursor-pointer text-left"
              style={{ color: theme.userWidgetName, borderTop: `1px solid ${theme.notifHeaderBorder}` }}
            >
              <LogOut size={14} style={{ color: theme.userWidgetSettings }} />
              Sign out
            </button>
          </div>
        )}
      </div>

      {appearanceOpen && <AppearanceModal onClose={() => setAppearanceOpen(false)} />}
    </header>
  );
}

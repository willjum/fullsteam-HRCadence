import { useEffect, useId, useRef, useState } from "react";
import { ChevronsUpDown, LogOut, Moon, Palette, Sun, UserRound } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { useNav } from "../../lib/navigation";
import { initials } from "../../lib/users";
import { useTheme } from "../../theme/ThemeContext";
import AppearanceModal from "./AppearanceModal";

// Native buttons keep their normal tab order. Dismiss on focus-out or pointer
// outside, and return to the trigger only for an explicit keyboard dismissal.
export function useDisclosure() {
  const [open, setOpen] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const { page, params } = useNav();
  useEffect(() => setOpen(false), [page, params]);
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (!group.current?.contains(e.target as Node)) setOpen(false);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        trigger.current?.focus();
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return { group, trigger, id, open, setOpen };
}

export default function AccountMenu({ role }: { role?: string }) {
  const { appUser, signOutUser } = useAuth();
  const { page, params, setPage } = useNav();
  const { theme, setTheme } = useTheme();
  const { group, trigger, id, open, setOpen } = useDisclosure();
  const [appearance, setAppearance] = useState(false);
  if (!appUser) return null;
  return (
    <div className={role ? "kw-user" : "relative shrink-0"} ref={group}>
      <button ref={trigger} aria-label="Account settings" aria-controls={open ? id : undefined}
        data-profile={role && (page==="profile" || page==="territory" && params.from==="profile") || undefined}
        aria-describedby={role ? id + "-user" : undefined}
        aria-expanded={open} data-hint={role ? "Account settings" : undefined}
        className={role ? "kw-user-trigger" : "k-icon"} onClick={() => setOpen(!open)}>
        <span className="k-avatar" style={{ background: theme.rowAvatarBg, color: theme.rowAvatarColor }}>
          {initials(appUser.displayName)}
        </span>
        {role && <>
          <span id={id + "-user"} className="kw-identity">
            <strong>{appUser.displayName}</strong>
            <span>{role}</span>
          </span>
          <ChevronsUpDown size={15} aria-hidden />
        </>}
      </button>
      {open && (
        <div id={id} className="k-account" style={{ background: theme.notifBg, borderColor: theme.notifBorder, boxShadow: theme.notifShadow }}>
          <p className="px-3 pb-2 pt-1 text-sm font-medium">{appUser.displayName}</p>
          {appUser.dashboardRework && <button className="k-nav-link" aria-current={page==="profile"?"page":undefined}
            onClick={()=>{ setOpen(false); setPage("profile"); }}>
            <UserRound size={16} aria-hidden/>My profile
          </button>}
          {role && <button className="k-nav-link" onClick={() => setTheme(theme.isDark ? "light" : "dark")}>
            {theme.isDark ? <Sun size={16} /> : <Moon size={16} />}
            {theme.isDark ? "Use light theme" : "Use dark theme"}
          </button>}
          <button className="k-nav-link" onClick={() => {
            trigger.current?.focus();
            setOpen(false);
            setAppearance(true);
          }}>
            <Palette size={16} />Appearance…
          </button>
          <button className="k-nav-link" onClick={signOutUser}><LogOut size={16} />Sign out</button>
        </div>
      )}
      {appearance && <AppearanceModal onClose={() => setAppearance(false)} />}
    </div>
  );
}

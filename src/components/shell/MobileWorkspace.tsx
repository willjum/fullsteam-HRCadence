import { Fragment, useState, type CSSProperties } from "react";
import { ChevronRight, Ellipsis, History, LogOut, Palette, Plus, UserRound, X } from "lucide-react";
import { useAuth } from "../../lib/auth";
import { useNav } from "../../lib/navigation";
import { initials } from "../../lib/users";
import { useSectionNavigation } from "../../lib/workspace";
import { useTheme } from "../../theme/ThemeContext";
import { useDialogFocus } from "../ui/useDialogFocus";
import { useSubmissionShortcuts } from "./Activity";
import AppearanceModal from "./AppearanceModal";
import { roleName, sectionNames, sectionsFor } from "./sections";

interface MobileProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onNewUpdate: () => void;
}

export default function MobileWorkspace({ open, onOpen, onClose, onNewUpdate }: MobileProps) {
  const { appUser } = useAuth();
  const { page } = useNav();
  const { section, visit } = useSectionNavigation();
  const [appearance, setAppearance] = useState(false);
  if (!appUser) return null;

  const manager = appUser.role === "submitter";
  const labels = sectionNames(appUser);
  const tabs = sectionsFor(appUser, true).flatMap(group => group.items).filter(item => item.mobileTab);
  const active = tabs.findIndex(tab => tab.id === section);
  // The middle manager control is an action. It never becomes a destination.
  const position = active < 0 ? (manager ? -1 : tabs.length) : manager && active > 0 ? active + 1 : active;
  return (
    <>
      <nav className="km-dock" aria-label="Main">
        <div className="km-tabs" data-outside={position<0 || undefined} style={{ "--slots": tabs.length + 1, "--slot": position } as CSSProperties}>
          {tabs.map(({ id, icon }) => {
            const Icon = manager && id === "submissions" ? History : icon;
            return (
              <Fragment key={id}>
                <button aria-current={section === id ? (page === id ? "page" : "location") : undefined}
                  onClick={() => page === id ? window.scrollTo(0, 0) : visit(id)}>
                  <Icon size={20} strokeWidth={section === id ? 2 : 1.75} aria-hidden />
                  <span>{labels[id]}</span>
                </button>
                {manager && id === "dashboard" && (
                  <button className="km-create" aria-label="New Update" aria-haspopup="dialog" onClick={onNewUpdate}>
                    <Plus size={22} strokeWidth={2.2} aria-hidden />
                    <span>New update</span>
                  </button>
                )}
              </Fragment>
            );
          })}
          {!manager && <button aria-haspopup="dialog" aria-expanded={open}
            aria-current={active < 0 ? "location" : undefined} onClick={onOpen}>
            <Ellipsis size={22} aria-hidden />
            <span>More</span>
          </button>}
        </div>
      </nav>
      {open && <MoreSheet onClose={onClose} onAppearance={() => { onClose(); setAppearance(true); }} />}
      {appearance && <AppearanceModal onClose={() => setAppearance(false)} />}
    </>
  );
}

function MoreSheet({ onClose, onAppearance }: { onClose: () => void; onAppearance: () => void }) {
  const { appUser, signOutUser } = useAuth();
  const { theme } = useTheme();
  const { page, setPage } = useNav();
  const { visit } = useSectionNavigation();
  const { links, personal, loading, error } = useSubmissionShortcuts();
  const dialog = useDialogFocus(onClose);
  if (!appUser) return null;
  const labels = sectionNames(appUser);
  const manager = appUser.role === "submitter";
  const secondary = sectionsFor(appUser, true)
    .map(group => ({ ...group, items: group.items.filter(item => !item.mobileTab) }))
    .filter(group => group.items.length);

  return (
    <dialog ref={dialog} className="k-dialog km-sheet" aria-labelledby="km-title"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="km-sheet-body">
        <div className="km-sheet-heading">
          <h2 id="km-title">{manager ? "Account" : "More"}</h2>
          <button className="k-icon" aria-label="Close" onClick={onClose}><X size={19} /></button>
        </div>
        <div className="km-sheet-scroll">
          {(!manager || links.length > 0) && <section aria-label="Submission shortcuts">
            {!manager && <h3>Workspace</h3>}
            <div className="km-group">
              {loading || error ? (
                <p role="status">{error ? "Update counts unavailable" : "Checking updates…"}</p>
              ) : links.map(({ key, Icon, label, detail, count, go }) => (
                <button key={key} data-kind={key} data-empty={!count} onClick={() => { onClose(); go(); }}>
                  <Icon size={18} aria-hidden />
                  <span>{key === "reply" ? "Reply to HR" : label}
                    <small>{key === "reply" ? "My submissions" : detail}</small>
                  </span>
                  <strong>{count}</strong>
                  <ChevronRight size={16} aria-hidden />
                </button>
              ))}
              {!manager && personal && <button onClick={() => { onClose(); setPage("submissions", { scope: "own" }); }}>
                <UserRound size={18} aria-hidden /><span>My updates</span><ChevronRight size={16} aria-hidden />
              </button>}
            </div>
          </section>}
          {secondary.map(({ title, items }) => (
            <section key={title}>
              <h3>{title}</h3>
              <div className="km-group">
                {items.map(({ id, icon: Icon }) => (
                  <button key={id} aria-current={page === id ? "page" : undefined}
                    onClick={() => { onClose(); visit(id); }}>
                    <Icon size={18} aria-hidden /><span>{labels[id]}</span><ChevronRight size={16} aria-hidden />
                  </button>
                ))}
              </div>
            </section>
          ))}
          <section aria-label="Account details">
            <div className="km-person">
              <span className="k-avatar" style={{ background: theme.rowAvatarBg, color: theme.rowAvatarColor }}>
                {initials(appUser.displayName)}
              </span>
              <div><strong>{appUser.displayName}</strong><p>{roleName(appUser)}</p></div>
            </div>
            <div className="km-group">
              <button aria-current={page==="profile"?"page":undefined} onClick={()=>{onClose(); visit("profile");}}>
                <UserRound size={18} aria-hidden/><span>My profile</span><ChevronRight size={16} aria-hidden/>
              </button>
              <button aria-haspopup="dialog" onClick={onAppearance}>
                <Palette size={18} aria-hidden /><span>Appearance</span>
                <span className="km-theme-name">{theme.label}</span><ChevronRight size={16} aria-hidden />
              </button>
              <button onClick={signOutUser}><LogOut size={18} aria-hidden /><span>Sign out</span></button>
            </div>
          </section>
        </div>
      </div>
    </dialog>
  );
}

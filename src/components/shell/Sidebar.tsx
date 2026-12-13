import { useAuth } from "../../lib/auth";
import { useTheme } from "../../theme/ThemeContext";
import { useNav, Page } from "../../lib/navigation";
import { useUi } from "../../lib/ui";
import { canManageUsers } from "../../lib/visibility";
import { initials } from "../../lib/users";
import KalendsLogo from "../brand/KalendsLogo";
import { BarChart3, ChevronLeft, ChevronRight, Inbox, LayoutDashboard, Users, X } from "lucide-react";

const roles = { admin: "Admin", executive: "Executive", hr: "HR reviewer", submitter: "Territory manager" };

export default function Sidebar({ onDismiss }: { onDismiss?: () => void }) {
  const { theme } = useTheme();
  const { appUser } = useAuth();
  const { page, setPage } = useNav();
  const { sidebarCollapsed, setSidebarCollapsed } = useUi();
  if (!appUser) return null;
  const collapsed = !onDismiss && sidebarCollapsed;
  const manager = appUser.dashboardRework && appUser.role === "submitter";
  const role = appUser.role === "hr" && appUser.ownTerritory ? "HR reviewer & manager" : roles[appUser.role];

  function navItem(id: Page, label: string, Icon: typeof Inbox) {
    const active = page === id;
    return (
      <button
        title={label} aria-label={label} aria-current={active ? "page" : undefined}
        className="k-nav-link"
        onClick={() => { onDismiss?.(); setPage(id); }}
        style={active
          ? { background: theme.navActiveBg, borderColor: theme.navActiveBorder, color: theme.navActiveText }
          : { color: theme.navInactiveText }}
      >
        <Icon size={17} aria-hidden />
        {!collapsed && label}
      </button>
    );
  }

  return (
    <aside
      className={"k-rail " + (onDismiss ? "k-mobile-rail" : "k-desktop-rail")}
      data-collapsed={collapsed}
      style={{ background: theme.sidebarBg, borderRight: "1px solid " + theme.sidebarBorderRight }}
    >
      <div className="k-brand-row">
        <div>
          <KalendsLogo onDark={theme.isDark} compact={collapsed} width={142} />
          {!collapsed && (
            <p className="mt-2 text-[11px] leading-snug" style={{ color: theme.navInactiveText }}>
              People Operations Platform
            </p>
          )}
        </div>
        {onDismiss && <button aria-label="Close navigation" className="k-icon"
          style={{ color: theme.headerTitle }} onClick={onDismiss}><X size={19} /></button>}
      </div>
      <nav className="flex flex-col gap-1 flex-1" aria-label="Main">
        {!collapsed && <p className="k-nav-label" style={{ color: theme.navInactiveText }}>Territory updates</p>}
        {navItem("dashboard", manager ? "My updates" : appUser.dashboardRework ? "Overview" : "Dashboard", LayoutDashboard)}
        {navItem("submissions", manager ? "History" : "Submissions", Inbox)}
        {!manager && navItem("analytics", "Analytics", BarChart3)}
        {canManageUsers(appUser) && (
          <div className="mt-4 pt-4" style={{ borderTop: "1px solid " + theme.sidebarDivider }}>
            {!collapsed && <p className="k-nav-label" style={{ color: theme.navInactiveText }}>Administration</p>}
            {navItem("users", "Users", Users)}
          </div>
        )}
      </nav>
      <div className="k-identity" title={appUser.displayName} style={{ borderTop: "1px solid " + theme.sidebarDivider }}>
        <span className="k-avatar" style={{ background: theme.rowAvatarBg, color: theme.rowAvatarColor }}>
          {initials(appUser.displayName)}
        </span>
        {!collapsed && <div className="min-w-0">
          <p className="text-sm font-medium truncate" style={{ color: theme.userWidgetName }}>{appUser.displayName}</p>
          <p className="text-xs" style={{ color: theme.userWidgetRole }}>{role}</p>
        </div>}
      </div>
      {!onDismiss && (
        <button title={collapsed ? "Expand" : "Collapse"} aria-label={collapsed ? "Expand" : "Collapse"}
          onClick={() => setSidebarCollapsed(!collapsed)}
          className="k-nav-link justify-center" style={{ color: theme.navInactiveText, borderColor: theme.collapseBorder }}>
          {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} />Collapse</>}
        </button>
      )}
    </aside>
  );
}

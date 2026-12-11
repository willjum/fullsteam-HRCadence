import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../lib/auth";
import { useTheme } from "../../theme/ThemeContext";
import { useNav, Page } from "../../lib/navigation";
import { useUi } from "../../lib/ui";
import { canManageUsers } from "../../lib/visibility";
import { initials } from "../../lib/users";
import AppearanceModal from "./AppearanceModal";
import { AlertTriangle,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Inbox,
  LayoutDashboard,
  LogOut,
  Palette,
  Plus,
  Settings,
  Users,
} from "lucide-react";

const NAV: { id: Page; label: string; icon: typeof Inbox; adminOnly?: boolean }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "submissions", label: "Submissions", icon: Inbox },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "users", label: "Users", icon: Users, adminOnly: true },
];

const ROLE_LABEL: Record<string, string> = {
  admin: "Admin",
  executive: "Executive",
  hr: "HR Reviewer",
  submitter: "Territory Manager",
};

export default function Sidebar({
  onNewUpdate,
  pendingCount = 0,
  urgentCount = 0,
}: {
  onNewUpdate: () => void;
  pendingCount?: number;
  urgentCount?: number;
}) {
  const { theme } = useTheme();
  const { appUser, signOutUser } = useAuth();
  const { page, setPage } = useNav();
  const { sidebarCollapsed: collapsed, setSidebarCollapsed } = useUi();
  const [menuOpen, setMenuOpen] = useState(false);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const toggleCollapsed = () => setSidebarCollapsed(!collapsed);

  // Close the settings menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [menuOpen]);

  const items = NAV.filter((n) => !n.adminOnly || canManageUsers(appUser));

  return (
    <aside
      className="shrink-0 h-screen sticky top-0 flex flex-col transition-all duration-200"
      style={{
        width: collapsed ? 72 : 240,
        background: theme.sidebarBg,
        borderRight: `1px solid ${theme.sidebarBorderRight}`,
      }}
    >
      {/* Brand */}
      <div className={`pt-6 pb-4 ${collapsed ? "px-0 flex justify-center" : "px-5"}`}>
        <div className={`flex items-center ${collapsed ? "" : "gap-2.5"}`}>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: theme.ctaIconBg, color: theme.ctaIconColor }}
            title="HrCadence"
          >
            <ClipboardList size={18} />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-semibold tracking-tight leading-tight" style={{ color: theme.brandName }}>
                HrCadence
              </div>
              <div className="text-[11px] uppercase tracking-wider" style={{ color: theme.brandSub }}>
                HR Territory Ops
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Primary CTA */}
      <div className={`pb-4 ${collapsed ? "px-3" : "px-4"}`}>
        <button
          onClick={onNewUpdate}
          title="New Update"
          className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium cursor-pointer transition-colors"
          style={{
            background: theme.ctaBg,
            border: `1px solid ${theme.ctaBorder}`,
            color: theme.ctaText,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = theme.ctaHoverBg)}
          onMouseLeave={(e) => (e.currentTarget.style.background = theme.ctaBg)}
        >
          <Plus size={16} />
          {!collapsed && "New Update"}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3">
        {!collapsed && (
          <div
            className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wider"
            style={{ color: theme.navSectionLabel }}
          >
            Menu
          </div>
        )}
        <div className="flex flex-col gap-1">
          {items.map(({ id, label, icon: Icon }) => {
            const active = page === id;
            return (
              <button
                key={id}
                onClick={() => setPage(id)}
                title={label}
                className={`relative flex items-center gap-3 rounded-lg py-2 text-sm cursor-pointer ${
                  collapsed ? "justify-center px-0" : "px-3 text-left"
                }`}
                style={
                  active
                    ? {
                        background: theme.navActiveBg,
                        border: `1px solid ${theme.navActiveBorder}`,
                        color: theme.navActiveText,
                      }
                    : { border: "1px solid transparent", color: theme.navInactiveText }
                }
              >
                {active && (
                  <span
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full"
                    style={{ background: theme.navActiveBarColor }}
                  />
                )}
                <Icon
                  size={16}
                  style={{ color: active ? theme.navActiveIconColor : theme.navInactiveIconColor }}
                />
                {!collapsed && <span className="flex-1">{label}</span>}
                {!collapsed && id === "submissions" && pendingCount > 0 && (
                  <span
                    className="rounded-full px-1.5 py-0.5 text-[10px] leading-none"
                    style={{
                      background: theme.navBadgeBg,
                      border: `1px solid ${theme.navBadgeBorder}`,
                      color: theme.navBadgeText,
                    }}
                  >
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Urgent alert (Purchasing parity) — only when something is burning */}
      {!collapsed && urgentCount > 0 && (
        <div className="px-4 pb-3">
          <button
            onClick={() => setPage("submissions", { urgent: "1" })}
            className="w-full rounded-xl px-3.5 py-3 text-left cursor-pointer"
            style={{ background: theme.urgentAlertBg, border: `1px solid ${theme.urgentAlertBorder}` }}
          >
            <p className="text-xs font-medium flex items-center gap-2" style={{ color: theme.urgentAlertText }}>
              <AlertTriangle size={13} style={{ color: theme.urgentAlertIconColor }} />
              {urgentCount} urgent item{urgentCount === 1 ? "" : "s"} open
            </p>
            <p className="text-[11px] mt-0.5 pl-[21px]" style={{ color: theme.urgentAlertSub }}>
              Needs immediate review
            </p>
          </button>
        </div>
      )}

      {/* User widget + settings menu */}
      <div className={`relative ${collapsed ? "p-3" : "p-4"}`} style={{ borderTop: `1px solid ${theme.sidebarDivider}` }} ref={menuRef}>
        {menuOpen && (
          <div
            className="absolute bottom-full mb-2 left-3 right-3 min-w-44 rounded-xl overflow-hidden z-20"
            style={{
              background: theme.notifBg,
              border: `1px solid ${theme.notifBorder}`,
              boxShadow: theme.notifShadow,
            }}
          >
            <button
              onClick={() => {
                setMenuOpen(false);
                setAppearanceOpen(true);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm cursor-pointer text-left"
              style={{ color: theme.notifItemTitle }}
              onMouseEnter={(e) => (e.currentTarget.style.background = theme.notifItemHoverBg)}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <Palette size={15} style={{ color: theme.navInactiveIconColor }} />
              Appearance…
            </button>
            <div style={{ borderTop: `1px solid ${theme.notifItemBorder}` }} />
            <button
              onClick={signOutUser}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm cursor-pointer text-left"
              style={{ color: theme.notifItemTitle }}
              onMouseEnter={(e) => (e.currentTarget.style.background = theme.notifItemHoverBg)}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <LogOut size={15} style={{ color: theme.navInactiveIconColor }} />
              Sign out
            </button>
          </div>
        )}

        {collapsed ? (
          <button
            onClick={() => setMenuOpen((o) => !o)}
            title={appUser?.displayName}
            className="w-full flex justify-center cursor-pointer"
          >
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold"
              style={{
                background: theme.rowAvatarBg,
                border: `1px solid ${theme.rowAvatarBorder}`,
                color: theme.rowAvatarColor,
              }}
            >
              {appUser ? initials(appUser.displayName) : "?"}
            </div>
          </button>
        ) : (
          <div
            className="flex items-center gap-3 rounded-xl p-3"
            style={{ background: theme.userWidgetBg, border: `1px solid ${theme.userWidgetBorder}` }}
          >
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0"
              style={{
                background: theme.rowAvatarBg,
                border: `1px solid ${theme.rowAvatarBorder}`,
                color: theme.rowAvatarColor,
              }}
            >
              {appUser ? initials(appUser.displayName) : "?"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate" style={{ color: theme.userWidgetName }}>
                {appUser?.displayName}
              </div>
              <div className="text-xs truncate" style={{ color: theme.userWidgetRole }}>
                {ROLE_LABEL[appUser?.role ?? ""] ?? appUser?.role}
              </div>
            </div>
            <button
              aria-label="Settings"
              title="Settings"
              onClick={() => setMenuOpen((o) => !o)}
              className="cursor-pointer p-1.5 rounded-lg"
              style={{ color: theme.userWidgetSettings }}
            >
              <Settings size={15} />
            </button>
          </div>
        )}
      </div>

      {/* Collapse */}
      <div className={`pb-4 ${collapsed ? "px-3" : "px-4"}`}>
        <button
          onClick={toggleCollapsed}
          title={collapsed ? "Expand" : "Collapse"}
          className="w-full flex items-center justify-center gap-2 rounded-xl py-2 text-sm cursor-pointer"
          style={{
            color: theme.collapseColor,
            border: `1px solid ${theme.collapseBorder}`,
            background: "transparent",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = theme.collapseHoverBg)}
          onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          {!collapsed && "Collapse"}
        </button>
      </div>

      {appearanceOpen && <AppearanceModal onClose={() => setAppearanceOpen(false)} />}
    </aside>
  );
}

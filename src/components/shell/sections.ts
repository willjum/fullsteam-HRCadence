import { BarChart3, CircleHelp, Inbox, LayoutDashboard, PanelsTopLeft, Users } from "lucide-react";
import type { AppUser } from "../../types/models";
import type { Page } from "../../lib/navigation";
import { canManageUsers } from "../../lib/visibility";

const roles = { admin: "Admin", executive: "Executive", hr: "HR reviewer", submitter: "Territory manager" };

// Only controls a fictional UI walkthrough. Never grants review or write privileges.
export function canPreviewTools(user: AppUser | null) {
  return user?.active === true && user.dashboardRework === true &&
    ["admin","executive","hr"].includes(user.role);
}

export function roleName(user: AppUser) {
  return user.role === "hr" && user.ownTerritory ? "HR reviewer & manager" : roles[user.role];
}

export function sectionNames(user: AppUser): Record<Page, string> {
  const manager = user.dashboardRework && user.role === "submitter";
  return {
    preview: "HR tools preview",
    dashboard: manager ? "My updates" : user.dashboardRework ? "Overview" : "Dashboard",
    submissions: manager ? "History" : "Submissions",
    analytics: "Analytics", users: "Users", territory: "Territory profile", profile: "My profile", help:"Help center", faq:"FAQs",
  };
}

type Item = { id: Page; icon: typeof Inbox; mobileTab?: boolean };
type Group = { title: string; items: Item[] };

// Classic keeps its existing group. The preview puts the workspace first
// and moves administration into More on small screens.
export function sectionsFor(user: AppUser, separateOverview: boolean): Group[] {
  const home: Item = { id: "dashboard", icon: LayoutDashboard, mobileTab: true };
  const updates: Item[] = [{ id: "submissions", icon: Inbox, mobileTab: true }];
  if (!user.dashboardRework || user.role !== "submitter") updates.push({ id: "analytics", icon: BarChart3, mobileTab: true });
  const groups: Group[] = [];
  if (separateOverview) groups.push({ title: "Workspace", items: [home] });
  else updates.unshift(home);
  groups.push({ title: "Territory updates", items: updates });
  if (canPreviewTools(user)) groups.push({ title: "Explore", items: [{ id: "preview", icon: PanelsTopLeft }] });
  if (canManageUsers(user)) groups.push({ title: "Administration", items: [{ id: "users", icon: Users }] });
  if (user.dashboardRework) groups.push({ title: "Support", items: [{ id: "help", icon: CircleHelp }] });
  return groups;
}

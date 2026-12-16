import { createContext, useContext, useLayoutEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useNav, type Page } from "./navigation";
import type { QueueBuckets } from "../rework/queue";
import type { AppUser } from "../types/models";
import type { FeedFilters } from "../rework/submissionList";
import type { TrendFilters, TrendKey, TrendSelection } from "../rework/analytics";
import type { TopicId } from "../forms/monthly";
import type { AnalyticsView, FollowFilter } from "../rework/analyticsReview";

type Preferences = {
  territory: string;
  list: keyof QueueBuckets | null;
  more: { list: string; limit: number };
  historicalLimit: number;
  historical: boolean;
  shortcuts: boolean;
  completed: boolean;
  personal: boolean;
  analyticsMonth: string;
  trendFilters: TrendFilters;
  trendSelection: TrendSelection | null;
  trendView: "chart" | "table";
  trendPoint: { key: TrendKey; month: string } | null;
  analyticsView: AnalyticsView;
  answerTopic: TopicId;
  answerEnd: string;
  followFilter: FollowFilter;
  historyEnd: string;
};

// Only one view per section, in memory for the current account and scope.
// No records, notes, open drawers or draft messages are saved here.
interface Workspace {
  views: Partial<Preferences>;
  recent?: Page[];
  scroll: Partial<Record<Page, number>>;
  feed?: { params: Record<string, string>; filters: FeedFilters };
}

export const WorkspaceContext = createContext<Workspace | null>(null);
export const useWorkspace = () => useContext(WorkspaceContext);

const wide = window.matchMedia("(min-width: 960px)");
function subscribe(listener: () => void) {
  wide.addEventListener("change", listener);
  return () => wide.removeEventListener("change", listener);
}

export function useDesktopLayout() {
  return useSyncExternalStore(subscribe, () => wide.matches);
}

// The current user's choices should survive a layout change, including
// rotating a tablet across the desktop breakpoint.
export function useWorkspaceMemory(user: AppUser | null) {
  const scope = user?.dashboardRework
    ? JSON.stringify([user.email, user.role, user.territories, user.ownTerritory]) : null;
  return useMemo<Workspace | null>(() => scope ? { views: {}, scroll: {} } : null, [scope]);
}

export function useViewState<K extends keyof Preferences>(key: K, initial: Preferences[K]) {
  const workspace = useWorkspace();
  const [value, setValue] = useState<Preferences[K]>(() => (workspace?.views[key] ?? initial) as Preferences[K]);
  useLayoutEffect(() => {
    if (workspace) workspace.views[key] = value;
  }, [workspace, key, value]);
  return [value, setValue] as const;
}

export function useSectionNavigation() {
  const { page, params, setPage, resumePage } = useNav();
  const workspace = useWorkspace();
  const parent = params.from === "submissions" || params.from === "profile" ? params.from : "dashboard";
  const section = page === "territory" ? parent : page === "faq" ? "help" : page;
  function visit(id: Page) {
    if (page === id && !(page==="help" && params.view)) return;
    if (id==="help" || id==="faq") return setPage(id);
    const view = workspace?.views.analyticsView;
    const destination = id === "analytics" && view && view !== "trends" ? {view} :
      id === "submissions" ? workspace?.feed?.params : undefined;
    resumePage(id, destination);
  }
  return { section, visit };
}

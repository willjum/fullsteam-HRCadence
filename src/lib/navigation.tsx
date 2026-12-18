import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

const PAGES = ["dashboard", "submissions", "analytics", "users", "territory", "help", "faq", "profile", "preview"] as const;
export type Page = typeof PAGES[number];

interface NavState {
  page: Page;
  params: Record<string, string>;
  returning?: boolean;
}

interface NavContextValue extends NavState {
  /** Navigate; params become hash query (e.g. #/submissions?status=follow_up). */
  setPage: (p: Page, params?: Record<string, string>) => void;
  resumePage: (p: Page, params?: Record<string, string>) => void;
}

const NavContext = createContext<NavContextValue>({
  page: "dashboard",
  params: {},
  setPage: () => {},
  resumePage: () => {},
});

function parseHash(): NavState {
  const h = window.location.hash.replace(/^#\/?/, "");
  const [p, qs] = h.split("?");
  return {
    page: PAGES.includes(p as Page) ? (p as Page) : "dashboard",
    params: Object.fromEntries(new URLSearchParams(qs ?? "")),
  };
}

/** Hash links are explicit destinations. Section returns may resume the last view. */
export function NavProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<NavState>(parseHash);

  useEffect(() => {
    const onHash = () => {
      const next = parseHash();
      // A programmatic change also emits hashchange. Keep the first transition
      // intact so the second event doesn't reset a just-restored view.
      setState(prev => {
        if (prev.page === next.page && JSON.stringify(prev.params) === JSON.stringify(next.params)) return prev;
        return { ...next, returning: prev.page !== next.page };
      });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const navigate = (p: Page, params: Record<string, string> = {}, returning = false) => {
    if (p === "territory") {
      const from = state.page === "territory" ? state.params.from : state.page;
      if (from === "submissions" || from === "profile") params = { ...params, from };
    }
    const qs = Object.keys(params).length ? `?${new URLSearchParams(params)}` : "";
    window.location.hash = `/${p}${qs}`;
    setState({ page: p, params, returning });
  };

  return (
    <NavContext.Provider value={{ ...state, setPage: navigate, resumePage: (p, params) => navigate(p, params, true) }}>
      {children}
    </NavContext.Provider>
  );
}

export function useNav() {
  return useContext(NavContext);
}

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

export type Page = "dashboard" | "submissions" | "analytics" | "users" | "territory";

const PAGES: Page[] = ["dashboard", "submissions", "analytics", "users", "territory"];

interface NavState {
  page: Page;
  params: Record<string, string>;
}

interface NavContextValue extends NavState {
  /** Navigate; params become hash query (e.g. #/submissions?status=follow_up). */
  setPage: (p: Page, params?: Record<string, string>) => void;
}

const NavContext = createContext<NavContextValue>({
  page: "dashboard",
  params: {},
  setPage: () => {},
});

function parseHash(): NavState {
  const h = window.location.hash.replace(/^#\/?/, "");
  const [p, qs] = h.split("?");
  return {
    page: PAGES.includes(p as Page) ? (p as Page) : "dashboard",
    params: Object.fromEntries(new URLSearchParams(qs ?? "")),
  };
}

/** Tiny hash-based navigation — enough for a 4-page app, no router dep. */
export function NavProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<NavState>(parseHash);

  useEffect(() => {
    const onHash = () => setState(parseHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const setPage = (p: Page, params?: Record<string, string>) => {
    const qs = params && Object.keys(params).length ? `?${new URLSearchParams(params)}` : "";
    window.location.hash = `/${p}${qs}`;
    setState({ page: p, params: params ?? {} });
  };

  return (
    <NavContext.Provider value={{ ...state, setPage }}>
      {children}
    </NavContext.Provider>
  );
}

export function useNav() {
  return useContext(NavContext);
}

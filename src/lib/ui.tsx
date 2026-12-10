import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from "react";

/** Cross-component UI state: sidebar collapse + drawer coordination.
 *  When a detail drawer opens, the sidebar auto-collapses (Purchasing
 *  behavior) and restores to its previous state when the drawer closes. */
interface UiContextValue {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  setDrawerOpen: (v: boolean) => void;
}

const UiContext = createContext<UiContextValue>({
  sidebarCollapsed: false,
  setSidebarCollapsed: () => {},
  setDrawerOpen: () => {},
});

function readCollapsed(): boolean {
  try {
    return localStorage.getItem("fss-sidebar-collapsed") === "1";
  } catch {
    return false;
  }
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [sidebarCollapsed, setCollapsedState] = useState(readCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const preDrawerCollapsed = useRef<boolean | null>(null);

  const setSidebarCollapsed = (v: boolean) => {
    setCollapsedState(v);
    try {
      localStorage.setItem("fss-sidebar-collapsed", v ? "1" : "0");
    } catch {}
  };

  // Auto-collapse while a drawer is open; restore afterwards.
  useEffect(() => {
    if (drawerOpen) {
      preDrawerCollapsed.current = sidebarCollapsed;
      setCollapsedState(true); // don't persist — it's temporary
    } else if (preDrawerCollapsed.current !== null) {
      setCollapsedState(preDrawerCollapsed.current);
      preDrawerCollapsed.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawerOpen]);

  return (
    <UiContext.Provider value={{ sidebarCollapsed, setSidebarCollapsed, setDrawerOpen }}>
      {children}
    </UiContext.Provider>
  );
}

export function useUi() {
  return useContext(UiContext);
}

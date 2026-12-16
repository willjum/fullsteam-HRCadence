import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import { type ThemeId, type ThemeTokens, THEMES } from "./themes";

interface ThemeContextValue {
  themeId: ThemeId;
  theme: ThemeTokens;
  setTheme: (id: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  themeId: "dark",
  theme: THEMES.dark,
  setTheme: () => {},
});

function savedTheme(): ThemeId {
  try {
    const stored = localStorage.getItem("fss-theme");
    if (stored && Object.prototype.hasOwnProperty.call(THEMES, stored)) return stored as ThemeId;
    if (stored && ["light-warm", "light-rose", "enterprise", "editorial"].includes(stored)) return "light";
  } catch { /* Storage is optional. */ }
  // Includes retired dark variants and first visits.
  return "dark";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setTheme] = useState<ThemeId>(savedTheme);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = themeId;
    try { localStorage.setItem("fss-theme", themeId); } catch { /* Private browsing. */ }
  }, [themeId]);
  return (
    <ThemeContext.Provider value={{ themeId, theme: THEMES[themeId], setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

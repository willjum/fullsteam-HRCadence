import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { ThemeId, ThemeTokens, THEMES } from "./themes";

const DARK_VARIANTS: ThemeId[] = ["dark", "dark-hc", "dark-rose"];
const LIGHT_VARIANTS: ThemeId[] = ["light", "light-warm", "light-rose"];

interface ThemeContextValue {
  themeId: ThemeId;
  theme: ThemeTokens;
  setTheme: (id: ThemeId) => void;
  /** The user's chosen variant within each family — used by the Dark/Light toggle. */
  darkPref: ThemeId;
  lightPref: ThemeId;
  /** Switch to a family using that family's saved preference. */
  setFamily: (family: "dark" | "light") => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  themeId: "dark",
  theme: THEMES.dark,
  setTheme: () => {},
  darkPref: "dark",
  lightPref: "light",
  setFamily: () => {},
});

function readPref(key: string, allowed: ThemeId[], fallback: ThemeId): ThemeId {
  try {
    const v = localStorage.getItem(key);
    if (v && allowed.includes(v as ThemeId)) return v as ThemeId;
  } catch {}
  return fallback;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [darkPref, setDarkPref] = useState<ThemeId>(() => readPref("fss-theme-dark", DARK_VARIANTS, "dark"));
  const [lightPref, setLightPref] = useState<ThemeId>(() => readPref("fss-theme-light", LIGHT_VARIANTS, "light"));

  const [themeId, setThemeId] = useState<ThemeId>(() => {
    try {
      const stored = localStorage.getItem("fss-theme");
      if (stored && stored in THEMES) return stored as ThemeId;
      // legacy ids
      if (stored === "enterprise" || stored === "editorial") return "light";
    } catch {}
    return "dark";
  });

  // Setting a theme also records it as the preference for its family, so the
  // Dark/Light toggle will return to this exact variant next time.
  function setTheme(id: ThemeId) {
    setThemeId(id);
    if (THEMES[id].isDark) setDarkPref(id);
    else setLightPref(id);
  }

  function setFamily(family: "dark" | "light") {
    setTheme(family === "dark" ? darkPref : lightPref);
  }

  useEffect(() => {
    try { localStorage.setItem("fss-theme", themeId); } catch {}
    document.documentElement.setAttribute("data-theme", themeId);
  }, [themeId]);
  useEffect(() => { try { localStorage.setItem("fss-theme-dark", darkPref); } catch {} }, [darkPref]);
  useEffect(() => { try { localStorage.setItem("fss-theme-light", lightPref); } catch {} }, [lightPref]);

  return (
    <ThemeContext.Provider value={{ themeId, theme: THEMES[themeId], setTheme, darkPref, lightPref, setFamily }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

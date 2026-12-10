import { useTheme } from "../../theme/ThemeContext";
import { useNav, Page } from "../../lib/navigation";
import { Moon, Sun } from "lucide-react";

const TITLES: Record<Page, { title: string; subtitle: string }> = {
  dashboard: { title: "Dashboard", subtitle: "What needs HR attention" },
  submissions: { title: "Submissions", subtitle: "Territory updates feed" },
  analytics: { title: "Analytics", subtitle: "Trends, flags & territory heatmap" },
  users: { title: "Users", subtitle: "Roles & territory assignments" },
};

export default function Header() {
  const { theme, setFamily } = useTheme();
  const { page } = useNav();
  const t = TITLES[page];

  const segment = (family: "dark" | "light", label: string, Icon: typeof Moon) => {
    const active = theme.isDark === (family === "dark");
    return (
      <button
        onClick={() => setFamily(family)}
        className="flex items-center gap-1.5 text-sm rounded-lg px-3 py-1.5 cursor-pointer transition-colors"
        style={
          active
            ? {
                background: theme.filterBtnActiveBg,
                border: `1px solid ${theme.filterBtnActiveBorder}`,
                color: theme.filterBtnActiveText,
              }
            : { border: "1px solid transparent", color: theme.filterBtnText }
        }
      >
        <Icon size={13} />
        {label}
      </button>
    );
  };

  return (
    <header
      className="sticky top-0 z-10 flex items-center justify-between px-8 h-16 shrink-0"
      style={{ background: theme.headerBg, borderBottom: `1px solid ${theme.headerBorder}` }}
    >
      <div>
        <h1 className="text-2xl font-semibold tracking-tight leading-tight" style={{ color: theme.headerTitle }}>
          {t.title}
        </h1>
        <p className="text-xs" style={{ color: theme.headerSubtitle }}>
          {t.subtitle}
        </p>
      </div>

      {/* Dark / Light segmented toggle (uses the Appearance picks) */}
      <div
        className="flex items-center gap-0.5 rounded-xl p-1"
        style={{ background: theme.bellBg, border: `1px solid ${theme.bellBorder}` }}
      >
        {segment("dark", "Dark", Moon)}
        {segment("light", "Light", Sun)}
      </div>
    </header>
  );
}

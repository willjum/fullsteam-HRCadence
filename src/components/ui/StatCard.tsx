import { useTheme } from "../../theme/ThemeContext";
import type { LucideIcon } from "lucide-react";

/** Purchasing-parity stat card: colored icon tile top-left, context pill
 *  top-right, big tight value, muted label. Clickable ones get the
 *  statCardHover treatment and navigate to a pre-filtered view. */
export default function StatCard({
  icon: Icon,
  iconBg,
  iconColor,
  value,
  label,
  context,
  onClick,
  active,
}: {
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
  value: string | number;
  label: string;
  context?: string;
  onClick?: () => void;
  active?: boolean;
}) {
  const { theme } = useTheme();
  const clickable = Boolean(onClick);

  return (
    <div
      onClick={onClick}
      tabIndex={clickable ? 0 : undefined}
      aria-pressed={clickable ? active : undefined}
      onKeyDown={e => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      role={clickable ? "button" : undefined}
      className={`k-stat flex-1 min-w-44 rounded-2xl px-5 py-5 flex flex-col gap-4 transition-all duration-200 ${
        clickable ? "cursor-pointer" : ""
      }`}
      style={{
        background: active ? theme.statCardHoverBg : theme.statCardBg,
        border: `1px solid ${active ? theme.statCardHoverBorder : theme.statCardBorder}`,
        boxShadow: theme.statCardShadow,
      }}
      onMouseEnter={(e) => {
        if (!clickable) return;
        e.currentTarget.style.background = theme.statCardHoverBg;
        e.currentTarget.style.borderColor = theme.statCardHoverBorder;
      }}
      onMouseLeave={(e) => {
        if (!clickable) return;
        e.currentTarget.style.background = active ? theme.statCardHoverBg : theme.statCardBg;
        e.currentTarget.style.borderColor = active ? theme.statCardHoverBorder : theme.statCardBorder;
      }}
    >
      <div className="flex items-start justify-between">
        <div
          className="flex items-center justify-center rounded-xl"
          style={{ width: 38, height: 38, background: iconBg }}
        >
          <Icon size={18} style={{ color: iconColor }} />
        </div>
        {context && (
          <div
            className="flex items-center gap-1 rounded-full px-2 py-0.5"
            style={{ background: theme.navBadgeBg, border: `1px solid ${theme.navBadgeBorder}` }}
          >
            <span style={{ color: theme.navBadgeText, fontSize: 10.5 }}>{context}</span>
          </div>
        )}
      </div>
      <div>
        <p
          style={{
            color: theme.statCardValue,
            fontSize: 28,
            letterSpacing: "-0.03em",
            lineHeight: 1.1,
            fontWeight: 600,
          }}
        >
          {value}
        </p>
        <p style={{ color: theme.statCardLabel, fontSize: 13, marginTop: 4 }}>{label}</p>
      </div>
    </div>
  );
}

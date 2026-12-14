import { useTheme } from "../../theme/ThemeContext";
import { Status } from "../../lib/constants";
import { statusMeta } from "../../lib/status";

/** ONE badge for the ONE status system (src/lib/status.ts) — used on the
 *  feed, drawer, dashboard, and analytics so colors match everywhere. */
export default function StatusBadge({ status, label }: { status: Status; label?: string }) {
  const { theme } = useTheme();
  const m = statusMeta(theme, status);
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-medium rounded-full px-2.5 py-1 whitespace-nowrap"
      style={{
        background: m.bg,
        color: m.text,
        border: `1px solid color-mix(in srgb, ${m.text} 25%, transparent)`,
      }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.text }} />
      {label || m.label}
    </span>
  );
}

import logoDark from "./kalends-logo-on-dark.svg";
import logoLight from "./kalends-logo-on-light.svg";
import markDark from "./kalends-mark-on-dark.svg";
import markLight from "./kalends-mark-on-light.svg";

/** Choose artwork by the actual surface, independent of the OS appearance. */
export default function KalendsLogo({
  onDark,
  compact = false,
  width = 160,
}: {
  onDark: boolean;
  compact?: boolean;
  width?: number;
}) {
  const logo = onDark ? logoDark : logoLight;
  const mark = onDark ? markDark : markLight;
  return (
    <img
      src={compact ? mark : logo}
      alt="Kalends"
      title={compact ? "Kalends" : undefined}
      width={compact ? 32 : width}
      height={compact ? 32 : Math.round(width * 64 / 289)}
      className="block h-auto max-w-full shrink-0"
      draggable={false}
    />
  );
}

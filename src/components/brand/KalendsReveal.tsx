import type { CSSProperties } from "react";
import logo from "./kalends-logo-on-dark.svg";
import "../../styles/kalends-entry.css";

export const ENTRY_TIMING = {
  signIn: { reveal: 1870, fade: 300 },
  refresh: { reveal: 1320, fade: 235 },
};

// Subpaths of kalends-mark-on-dark.svg in the original left-to-right
// drawing order. Each piece has its own transform origin for the reveal.
const segments = [
  "M5.161 14.574A32 32 0 0 0 1.266 23.087L13.589 26.414L12.993 19.802Z",
  "M0.718 25.259A32 32 0 0 0 0.106 34.6L16.404 32.907L13.795 28.343Z",
  "M0.366 36.825A32 32 0 0 0 3.116 45.773L20.275 37.078L17.318 34.632Z",
  "M4.15 47.76A32 32 0 0 0 9.903 55.146L24.175 39.424L21.619 38.43Z",
  "M11.576 56.635A32 32 0 0 0 19.579 61.491L27.758 40.589L25.78 40.358Z",
  "M21.673 62.288A32 32 0 0 0 30.88 63.98L31.09 41.077L29.522 41.07Z",
  "M33.12 63.98A32 32 0 0 0 42.327 62.288L34.478 41.07L32.91 41.077Z",
  "M44.421 61.491A32 32 0 0 0 52.424 56.635L38.22 40.358L36.242 40.589Z",
  "M54.097 55.146A32 32 0 0 0 59.85 47.76L42.381 38.43L39.825 39.424Z",
  "M60.884 45.773A32 32 0 0 0 63.634 36.825L46.682 34.632L43.725 37.078Z",
  "M63.894 34.6A32 32 0 0 0 63.282 25.259L50.205 28.343L47.596 32.907Z",
  "M62.734 23.087A32 32 0 0 0 58.839 14.574L51.007 19.802L50.411 26.414Z",
];

type Props = {
  timing: typeof ENTRY_TIMING.signIn;
  playing: boolean;
  starting?: boolean;
  leaving?: boolean;
  waiting?: boolean;
};

/** A horizon with fine nested contours, all moving as a single layer.
 * The line and gradient share the same vanishing point at 800,112. */
function Horizon() {
  return (
    <svg className="ke-horizon" viewBox="0 0 1600 440" preserveAspectRatio="none" fill="none">
      <defs>
        <linearGradient id="ke-edge">
          <stop stopColor="var(--ke-rose)" stopOpacity=".04" />
          <stop offset=".23" stopColor="var(--ke-rose)" stopOpacity=".64" />
          <stop offset=".48" stopColor="var(--ke-fire)" />
          <stop offset=".5" stopColor="var(--ke-ivory)" />
          <stop offset=".52" stopColor="var(--ke-fire)" />
          <stop offset=".77" stopColor="var(--ke-rose)" stopOpacity=".64" />
          <stop offset="1" stopColor="var(--ke-rose)" stopOpacity=".04" />
        </linearGradient>
        <radialGradient id="ke-shadow" cx=".5" cy="-.05" r=".75">
          <stop stopColor="var(--ke-wine)" />
          <stop offset=".46" stopColor="var(--ke-night)" />
          <stop offset="1" stopColor="var(--ke-black)" />
        </radialGradient>
        <path id="ke-arc" d="M-100 312 Q800 -88 1700 312" />
      </defs>
      <path d="M-100 312 Q800 -88 1700 312V450H-100Z" fill="url(#ke-shadow)" />
      <g stroke="url(#ke-edge)">
        <use href="#ke-arc" strokeWidth="14" className="ke-blur" opacity=".44" />
        <use href="#ke-arc" strokeWidth="4" className="ke-glow" opacity=".75" />
        <use href="#ke-arc" strokeWidth="1.6" />
        {Array.from({ length: 16 }, (_, i) => (
          <use key={i} href="#ke-arc" y={6 + i * 5 + i * i * .84} opacity={.24 / (1 + i * .45)} />
        ))}
      </g>
    </svg>
  );
}

/** The email's K, letter reveal, twelve sectors, sunrise and one pulse.
 * A fixed scene with no data requests, remote artwork or per-frame JS. */
export default function KalendsReveal({ timing, playing, starting, leaving, waiting }: Props) {
  const style = { "--film": timing.reveal + "ms", "--dissolve": timing.fade + "ms" } as CSSProperties;
  return (
    <div className="k-entry" role="status" aria-label="Opening Kalends"
      data-start={starting || undefined} data-play={playing || undefined} data-leaving={leaving || undefined} style={style}>
      <div className="ke-scene" aria-hidden="true">
        <div className="ke-atmosphere" />
        <div className="ke-orbits" />
        <div className="ke-dust" />
        <div className="ke-landscape">
          <Horizon />
          <div className="ke-light" />
        </div>
        <div className="ke-grain" />
        <div className="ke-lockup">
          <div className="ke-emblem">
            <svg viewBox="0 0 64 64" fill="currentColor" className="ke-mark">
              {segments.map((d, i) =>
                <path key={i} d={d} style={{ "--i": i } as CSSProperties} />
              )}
              <circle className="ke-sun" cx="32" cy="16.6" r="15.7" />
            </svg>
          </div>
          <div className="ke-name">
            <svg className="ke-letters" viewBox="81 11 205 43">
              <image href={logo} width="289" height="64" />
            </svg>
          </div>
          <div className="ke-caption">People Operations Platform</div>
        </div>
      </div>
      {waiting && <span className="ke-wait">Opening Kalends…</span>}
    </div>
  );
}

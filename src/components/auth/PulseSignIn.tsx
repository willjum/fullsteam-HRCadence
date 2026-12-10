import type { CSSProperties } from "react";
import { useAuth } from "../../lib/auth";

// "Monthly Pulse" sign-in page (Figma Make design, July 2026 refresh).
// All styling lives in src/styles/pulse-signin.css, scoped under .cadence-root.

const territories = [
  [79, 99],
  [238, 70],
  [406, 99],
  [566, 77],
  [55, 212],
  [219, 231],
  [407, 205],
  [583, 230],
  [89, 347],
  [247, 322],
  [419, 350],
  [576, 327],
] as const;

const signals = [
  "M15 46h15l6-7 7 13 8-10 6 4h32",
  "M15 46h21l6-5 6 5h8l6-10 7 16 5-6h15",
  "M15 46h14l5 4 7-10 7 6h10l5-4 5 4h21",
  "M15 46h26l6-5 5 8 6-13 7 10h24",
] as const;

export default function PulseSignIn() {
  const { signIn, error } = useAuth();

  return (
    <div className="cadence-root">
      <div className="cadence-shell mx-auto flex min-h-svh flex-col">
        <header className="cadence-header relative z-10 flex items-center justify-between gap-4">
          <div className="flex shrink-0 items-center gap-3">
            <span className="cadence-mark grid size-10 place-items-center" aria-hidden="true">
              <svg width="23" height="23" viewBox="0 0 24 24" fill="none">
                <path
                  d="M2.5 12h4l2.8-5.5 4.2 11 2.8-5.5h5.2"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M20.5 10.9h2.2v2.2h-2.2z" fill="currentColor" />
              </svg>
            </span>
            <div>
              <p className="cadence-wordmark">HrCadence</p>
              <p className="cadence-mono cadence-brand-caption">HR Territory Updates</p>
            </div>
          </div>

          <span className="cadence-mono cadence-workspace inline-flex items-center gap-2">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M8 1.9 14.1 5v6L8 14.1 1.9 11V5L8 1.9Z M2.2 5.2 8 8.1l5.8-2.9M8 8.1v5.7"
                stroke="currentColor"
                strokeWidth="1.15"
                strokeLinejoin="round"
              />
            </svg>
            Full Steam Staffing
          </span>
        </header>

        <main className="cadence-main relative grid flex-1 items-center" aria-labelledby="page-title">
          <div className="cadence-intro relative z-10 min-w-0">
            <p className="cadence-mono cadence-eyebrow flex items-center gap-2.5">
              <span aria-hidden="true" />
              People Operations
            </p>
            <h1 id="page-title" className="cadence-title">
              <span className="block">Every territory.</span>
              <span className="block">Every month.</span>
              <span className="cadence-title-last block">One pulse.</span>
            </h1>
            <p className="cadence-summary">
              Monthly territory reports in one place. AI flags what needs HR’s attention, and only the
              right people have access.
            </p>

            <section className="cadence-card" aria-labelledby="sign-in-title">
              <h2 id="sign-in-title">Welcome back</h2>
              <p className="cadence-card-intro">Sign in to your HR workspace.</p>

              <button
                type="button"
                className="cadence-google relative flex w-full cursor-pointer items-center justify-center gap-2.5"
                onClick={signIn}
                aria-describedby="workspace-policy"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 48 48"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M43.61 24.46c0-1.36-.12-2.67-.34-3.92H24v7.43h11.04a9.43 9.43 0 0 1-4.1 6.19v5.15h6.63c3.86-3.56 6.04-8.8 6.04-14.85Z" />
                  <path d="M24 44c5.51 0 10.13-1.83 13.51-4.96l-6.63-5.15c-1.84 1.24-4.19 1.98-6.88 1.98-5.33 0-9.85-3.6-11.47-8.44H5.69v5.31A20 20 0 0 0 24 44Z" />
                  <path d="M12.53 27.43a12.04 12.04 0 0 1 0-6.86v-5.31H5.69a20 20 0 0 0 0 17.48l6.84-5.31Z" />
                  <path d="M24 12.13c3 0 5.69 1.03 7.81 3.06l5.86-5.86A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.69 15.26l6.84 5.31c1.62-4.84 6.14-8.44 11.47-8.44Z" />
                </svg>
                Continue with Google
                <svg
                  className="cadence-button-arrow absolute"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 8h9.5m-4-4 4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              {error && (
                <p
                  role="alert"
                  className="mt-3 text-sm"
                  style={{ color: "var(--cadence-ember)" }}
                >
                  {error}
                </p>
              )}

              <div id="workspace-policy" className="cadence-policy flex items-start gap-2.5">
                <svg
                  className="mt-0.5 shrink-0"
                  width="15"
                  height="15"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="3.2"
                    y="7"
                    width="9.6"
                    height="6.8"
                    rx="1.5"
                    stroke="currentColor"
                    strokeWidth="1.15"
                  />
                  <path
                    d="M5.2 7V4.8a2.8 2.8 0 1 1 5.6 0V7M8 9.7v1.6"
                    stroke="currentColor"
                    strokeWidth="1.15"
                    strokeLinecap="round"
                  />
                </svg>
                <div>
                  <p>Access restricted to Full Steam Staffing Workspace accounts.</p>
                  <p>All sign-ins are logged and monitored.</p>
                </div>
              </div>
            </section>
          </div>

          <figure className="cadence-map pointer-events-none min-w-0 select-none" aria-hidden="true">
            <div className="cadence-map-header flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="cadence-map-index cadence-mono">01</span>
                <p className="cadence-mono cadence-map-title">The Monthly Pulse</p>
              </div>
              <span className="cadence-mono cadence-node-count inline-flex items-center gap-2">
                <span aria-hidden="true" />
                12 Territories
              </span>
            </div>

            <svg className="cadence-diagram block h-auto w-full" viewBox="0 0 744 476" fill="none">
              <g className="cadence-orbits">
                <circle cx="372" cy="237" r="82" />
                <circle cx="372" cy="237" r="144" />
                <circle cx="372" cy="237" r="206" strokeDasharray="2 6" />
                <path d="M372 24v426M119 237h506" strokeDasharray="2 8" />
              </g>
              <g className="cadence-crosshairs">
                <path d="M31 31h12m-6-6v12m664-6h12m-6-6v12M31 445h12m-6-6v12m664-6h12m-6-6v12M366 31h12m-6-6v12m-6 406h12m-6-6v12M31 237h12m-6-6v12m664-6h12m-6-6v12" />
              </g>
              <g className="cadence-traces">
                <path d="M130 132h81v-28h79v28h168v-22h160" />
                <path d="M107 245h85v19h79v-26h188v25h176" />
                <path d="M141 380h82v-25h76v28h172v-23h157" />
                <path d="M130 132v58h-23v55m0 0v69h34v66M290 104v79h-19v81m0 0v44h28v47M458 132v61h1v45m0 0v70h12v75M618 110v77h17v76m0 0v58h-7v39" />
                <path d="M192 264v44h79m188-115h-57v-61m57 176h86v52" strokeDasharray="3 5" />
              </g>
              <g className="cadence-junctions">
                <circle cx="211" cy="132" r="2.5" />
                <circle cx="271" cy="183" r="2.5" />
                <circle cx="402" cy="132" r="2.5" />
                <circle cx="618" cy="187" r="2.5" />
                <circle cx="192" cy="264" r="2.5" />
                <circle cx="365" cy="238" r="2.5" />
                <circle cx="545" cy="263" r="2.5" />
                <circle cx="141" cy="314" r="2.5" />
                <circle cx="223" cy="380" r="2.5" />
                <circle cx="372" cy="383" r="2.5" />
                <circle cx="545" cy="360" r="2.5" />
              </g>
              <circle className="cadence-pulse-ring" cx="372" cy="237" r="166" />

              {territories.map(([x, y], index) => {
                const number = String(index + 1).padStart(2, "0");
                return (
                  <g
                    key={number}
                    className="cadence-territory"
                    data-territory={number}
                    transform={`translate(${x} ${y})`}
                    style={{ "--tile-delay": `${(index * 0.8 - 5.05).toFixed(2)}s` } as CSSProperties}
                  >
                    <g className="cadence-tile">
                      <rect className="cadence-tile-base" width="104" height="66" rx="10" />
                      <path className="cadence-tile-baseline" d="M15 46h74" />
                      <path className="cadence-tile-wave" d={signals[index % signals.length]} />
                      <circle className="cadence-tile-dot" cx="86" cy="19" r="2.5" />
                      <g className="cadence-tile-warm">
                        <rect width="104" height="66" rx="10" />
                        <path d={signals[index % signals.length]} />
                        <circle cx="86" cy="19" r="2.5" />
                      </g>
                      <text className="cadence-mono cadence-tile-label" x="15" y="22">
                        T–{number}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>

            <div className="cadence-map-footer flex items-center justify-between gap-4">
              <div className="flex items-center gap-5">
                <span className="inline-flex items-center gap-2">
                  <i className="cadence-legend-node" /> Territory node
                </span>
                <span className="inline-flex items-center gap-2">
                  <i className="cadence-legend-pulse" /> Reporting pulse
                </span>
              </div>
              <span className="cadence-mono cadence-cycle">Cycle / Monthly</span>
            </div>
          </figure>
        </main>

        <footer className="cadence-footer relative z-10 flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
          <p>
            Trouble signing in?{" "}
            <a href="mailto:help@fullsteamstaffing.com">help@fullsteamstaffing.com</a>
          </p>
          <p className="cadence-mono cadence-footer-label inline-flex items-center gap-2">
            <span aria-hidden="true" />
            Internal use only
          </p>
        </footer>
      </div>
    </div>
  );
}

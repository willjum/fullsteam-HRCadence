import { lazy, Suspense, useEffect, useRef, useState, type ComponentType, type PointerEvent } from "react";
import { ArrowRight, ArrowUpRight, LockKeyhole, Pause, Play, RotateCcw, X } from "lucide-react";
import { useAuth } from "../../lib/auth";
import KalendsLogo from "../brand/KalendsLogo";
import mark from "../brand/kalends-mark-on-dark.svg";
import Watercolor from "../brand/Watercolor";
import "../../styles/first-light.css";
import "../../styles/watercolor.css";

// The classic rollback is handled by PulseSignIn.
const watercolor = import.meta.env.VITE_KALENDS_SIGN_IN !== "first-light";
const connection = (navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } }).connection;
const stillArt = () => motion.matches || (watercolor && !!connection?.saveData);

const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

function StillMark() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="sky"><img className="still-mark" src={mark} alt="" /></div>
    </div>
  );
}

// A stale tab can sign out after a release has replaced the artwork chunk.
// Keep the login controls available even if that request fails.
const FirstLight = lazy<ComponentType>(() =>
  import("../brand/FirstLight").catch(() => ({ default: StillMark }))
);

function GoogleMark() {
  return (
    <svg className="google-mark" viewBox="0 0 48 48" width="21" height="21" aria-hidden>
      <path d="M43.61 24.46c0-1.36-.12-2.67-.34-3.92H24v7.43h11.04a9.43 9.43 0 0 1-4.1 6.19v5.15h6.63c3.86-3.56 6.04-8.8 6.04-14.85Z"/>
      <path d="M24 44c5.51 0 10.13-1.83 13.51-4.96l-6.63-5.15c-1.84 1.24-4.19 1.98-6.88 1.98-5.33 0-9.85-3.6-11.47-8.44H5.69v5.31A20 20 0 0 0 24 44Z"/>
      <path d="M12.53 27.43a12.04 12.04 0 0 1 0-6.86v-5.31H5.69a20 20 0 0 0 0 17.48l6.84-5.31Z"/>
      <path d="M24 12.13c3 0 5.69 1.03 7.81 3.06l5.86-5.86A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.69 15.26l6.84 5.31c1.62-4.84 6.14-8.44 11.47-8.44Z"/>
    </svg>
  );
}

function signInMessage(error: string) {
  if (error.includes("auth/popup-blocked")) return "Allow pop-ups for Kalends, then try again.";
  if (error.includes("auth/network-request-failed")) return "Check your connection and try signing in again.";
  if (error.includes("auth/")) return "Google sign-in couldn’t finish. Try again or use the help link below.";
  return error;
}

export default function FirstLightSignIn() {
  const { signIn, error } = useAuth();
  const [pending, setPending] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(stillArt);
  const [filmReady, setFilmReady] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [replay, setReplay] = useState(0);
  const help = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const update = () => setReduced(stillArt());
    connection?.addEventListener?.("change", update);
    motion.addEventListener("change", update);
    return () => {
      motion.removeEventListener("change", update);
      connection?.removeEventListener?.("change", update);
    };
  }, []);

  async function requestSignIn() {
    if (pending) return;
    setPending(true);
    try {
      // Open the popup in the original click. AuthProvider owns errors and
      // account checks, and KalendsEntry owns the post-login animation.
      await signIn();
    } finally {
      setPending(false);
    }
  }

  function lean(event: PointerEvent<HTMLDivElement>) {
    if (paused || reduced || event.pointerType !== "mouse") return;
    const view = event.currentTarget;
    const bounds = view.getBoundingClientRect();
    view.style.setProperty("--mx", String((event.clientX - bounds.left) / bounds.width - .5));
    view.style.setProperty("--my", String((event.clientY - bounds.top) / bounds.height - .5));
  }

  return (
    <div
      className={watercolor ? "k-signin k-watercolor" : "k-signin"}
      data-still={paused || reduced || undefined}
      onPointerMove={watercolor ? undefined : lean}
      onPointerLeave={watercolor ? undefined : ({ currentTarget }) => {
        if (paused) return;
        currentTarget.style.removeProperty("--mx");
        currentTarget.style.removeProperty("--my");
      }}
    >
      <header>
        <div className="signature">
          <KalendsLogo onDark={!watercolor} width={162} />
          <span>People Operations Platform</span>
        </div>
        <span className="company">Full Steam <span>Staffing</span></span>
      </header>
      <main aria-labelledby="signin-title">
        {watercolor ? (
          <Watercolor still={reduced} paused={paused} suspended={pending || helpOpen}
            replay={replay} onReady={setFilmReady} onPause={setPaused} />
        ) : (
          <Suspense fallback={<StillMark />}>
            <FirstLight key={replay} />
          </Suspense>
        )}
        <section>
          <div className="eyebrow">
            <svg width="46" height="15" viewBox="0 0 46 15" fill="none" aria-hidden="true">
              <path stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"
                d="M1 8h13l3-4 4 9 5-11 3 6h16" />
            </svg>
            Your HR workspace
          </div>
          <h1 id="signin-title">Every person.<br />Every team.<br /><em>One pulse.</em></h1>
          <div className="signin">
            <p id="signin-account">Use your Full Steam Staffing Google account.</p>
            <button type="button" className="google" onClick={requestSignIn}
              aria-disabled={pending} aria-busy={pending} aria-describedby="signin-account workspace-policy">
              <GoogleMark />
              {pending ? "Waiting for Google…" : "Continue with Google"}
              <ArrowRight aria-hidden size={19} strokeWidth={1.6} />
            </button>
            {error && <p role="alert">{signInMessage(error)}</p>}
            <p className="policy" id="workspace-policy">
              <LockKeyhole aria-hidden size={14} />All sign-ins are logged and monitored.
            </p>
          </div>
        </section>
      </main>
      <footer>
        <button type="button" className="help" aria-haspopup="dialog" onClick={() => {
          help.current?.showModal();
          setHelpOpen(true);
        }}>
          Trouble signing in? <ArrowUpRight aria-hidden size={15} />
        </button>
        <span className="internal">Internal use only</span>
        {!reduced && (!watercolor || filmReady) && (
          <div className="transport" role="group" aria-label="Background motion">
            <button type="button" title={watercolor ? "Replay film" : "Replay entrance"}
              aria-label={watercolor ? "Replay film" : "Replay entrance"}
              onClick={() => { setPaused(false); setReplay(n => n + 1); }}>
              <RotateCcw aria-hidden size={16} />
            </button>
            <button type="button" onClick={() => setPaused(!paused)}
              aria-label={paused ? "Play motion" : "Pause motion"} title={paused ? "Play motion" : "Pause motion"}>
              {paused ? <Play aria-hidden size={16} /> : <Pause aria-hidden size={16} />}
            </button>
          </div>
        )}
      </footer>
      <dialog ref={help} onClose={() => setHelpOpen(false)} aria-labelledby="signin-help-title"
        onClick={event => { if (event.target === help.current) help.current.close(); }}>
        <article>
          <button type="button" onClick={() => help.current?.close()} aria-label="Close help"><X aria-hidden size={19} /></button>
          <h2 id="signin-help-title">Trouble signing in?</h2>
          <p>Choose your work Google account. If the sign-in window didn’t open, allow pop-ups for Kalends and try again.</p>
          <p>Still stuck? Contact Full Steam support at <a href="mailto:help@fullsteamstaffing.com">help@fullsteamstaffing.com</a>.</p>
        </article>
      </dialog>
    </div>
  );
}

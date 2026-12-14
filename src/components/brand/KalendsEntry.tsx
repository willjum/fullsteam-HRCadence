import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import KalendsReveal, { ENTRY_TIMING } from "./KalendsReveal";

// Hosting can restrict the intro to the existing admin-managed Preview
// accounts, or switch it off without touching identity or session storage.
const rollout = import.meta.env.VITE_KALENDS_INTRO ?? "all";
const reload = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "reload";
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

type Props = {
  interactive: boolean;
  ready: boolean;
  signedIn: boolean;
  failed: boolean;
  preview: boolean;
  children: (covered: boolean) => ReactNode;
};

/** A single entrance per sign-in or restored session. Loading runs in
 * parallel with the animation. Its clock never grants access to the app. */
export default function KalendsEntry({ interactive, ready, signedIn, failed, preview, children }: Props) {
  const content = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(motionPreference.matches);
  const [played, setPlayed] = useState(false);
  const [finished, setFinished] = useState(false);
  const timing = interactive ? ENTRY_TIMING.signIn : ENTRY_TIMING.refresh;
  const enabled = rollout === "all" || (rollout === "preview" && preview);
  const canPlay = !finished && !failed && !reduced && enabled;
  const animate = canPlay && (signedIn || reload);
  const exit = ready && animate && played;
  const covered = !ready || animate;

  useEffect(() => {
    if (finished) return;
    const update = () => setReduced(motionPreference.matches);
    motionPreference.addEventListener("change", update);
    return () => motionPreference.removeEventListener("change", update);
  }, [finished]);

  // Timers also complete if browser animations are disabled or throttled.
  useEffect(() => {
    if (!animate || played) return;
    const timer = window.setTimeout(() => setPlayed(true), timing.reveal);
    return () => window.clearTimeout(timer);
  }, [animate, played, timing]);

  useEffect(() => {
    if (!exit) return;
    const timer = window.setTimeout(() => setFinished(true), timing.fade);
    return () => window.clearTimeout(timer);
  }, [exit, timing]);

  useLayoutEffect(() => {
    if (content.current) content.current.inert = covered;
    if (!covered && !finished) setFinished(true);
  }, [covered, finished]);

  // Keep keyboard shortcuts out of the inert workspace. Escape skips
  // the artwork, never the Firebase or account checks.
  useEffect(() => {
    if (!covered) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFinished(true);
      if (event.key === "Escape" || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k"))
        event.stopImmediatePropagation();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [covered]);

  return (
    <>
      <div ref={content} style={{ display: "contents" }} aria-hidden={covered || undefined}>
        {ready && children(covered)}
      </div>
      {covered && <KalendsReveal timing={timing} playing={animate} starting={canPlay && !animate}
        leaving={exit} waiting={!ready} />}
    </>
  );
}

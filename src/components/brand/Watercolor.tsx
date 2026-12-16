import { useEffect, useRef } from "react";
import welcome from "./watercolor/welcome.webp";
import type { Player } from "./watercolor/film";

type Props = {
  still: boolean;
  paused: boolean;
  suspended: boolean;
  replay: number;
  onReady: (ready: boolean) => void;
  onPause: (paused: boolean) => void;
};

/** The artwork is decorative. No promises, media, or pointer events should
 * ever sit between the account button and its Google popup. */
export default function Watercolor({ still, paused, suspended, replay, onReady, onPause }: Props) {
  const art = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const playback = useRef({ paused, suspended, replay });

  useEffect(() => {
    playback.current = { paused, suspended, replay };
    player.current?.sync(paused, suspended, replay);
  }, [paused, suspended, replay]);

  useEffect(() => {
    onReady(false);
    if (still) return;
    let active = true;
    const stage = art.current!;
    import("./watercolor/film").then(({ mount }) => {
      if (!active) return;
      player.current = mount(stage, state => {
        if (!active) return;
        if (state === "blocked") onPause(true);
        onReady(state !== "failed");
      });
      const current = playback.current;
      // Preserve the user's pause across a temporary motion/data preference.
      if (current.paused) onReady(true);
      player.current.sync(current.paused, current.suspended, current.replay);
    }).catch(() => {
      if (!active) return;
      player.current?.destroy();
      onReady(false);
    });
    return () => {
      active = false;
      player.current?.destroy();
      player.current = null;
    };
  }, [still, onReady, onPause]);

  return (
    <div ref={art} className="painting" aria-hidden="true">
      <img src={welcome} alt="" width="1000" height="800" draggable={false}
        onError={event => { event.currentTarget.hidden = true; }} />
      {!still && <>
        <div className="footage">
          <video muted loop playsInline disablePictureInPicture preload="auto" />
        </div>
        <canvas className="paper" />
        <canvas className="light" width="700" height="560" />
        <canvas className="matte" width="440" height="352" />
        <canvas className="spray" />
        <canvas className="brush" />
      </>}
    </div>
  );
}

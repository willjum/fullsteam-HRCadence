import desktop from "./desktop.mp4";
import mobile from "./mobile.mp4";
import edges from "./edges.png";
import note from "./note.webp";
import inbox from "./inbox.webp";
import { notePosition, paintedDetails } from "./details";
import { paperWashes } from "./pigment";
import { context, ease, illumination, paperEdge, scenes, type Canvas } from "./paper";

const fps = 24;
const W = 1402, H = 1122;
// Both MP4s carry the final edit at normal playback speed. Start and length
// are in 24ths of a second. Count maps the artwork to the original camera track.
const shots = [
  { start: 0, length: 104, count: 104, x: .504, y: .7 },
  { start: 104, length: 120, count: 104, x: .48, y: .455 },
  { start: 224, length: 144, count: 92, x: .37, y: .34 },
  { start: 368, length: 168, count: 108, x: .66, y: .4 },
  { start: 536, length: 144, count: 140, x: .58, y: .56 },
];
const duration = shots.reduce((total, shot) => total + shot.length, 0) / fps;

async function load(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

function paint(sheet: Canvas, movie: HTMLVideoElement, details: ReturnType<typeof paintedDetails>,
  index: number, progress: number, clearInk: boolean) {
  const shot = shots[index];
  const scale = [
    .086 * ease((((progress - 1) * shot.count) / fps + 2.18) / 2.25), 0,
    .022 * (1 - ease(progress)), .041 * ease(progress), .038 * (1 - ease(progress)),
  ][index];
  const lens = { k: 1 + scale, x: -scale * shot.x, y: -scale * shot.y };
  // The decoder owns the visible picture. Only paint the two small inserts
  // over it. A delayed JS callback cannot hold back or fast-forward the film.
  movie.style.transform = `translate(${lens.x * 100}%, ${lens.y * 100}%) scale(${lens.k})`;
  const hasInk = index === 1 || index === 3;
  if (hasInk || clearInk) sheet.clearRect(0, 0, sheet.canvas.width, sheet.canvas.height);
  if (hasInk) {
    sheet.save();
    sheet.scale(sheet.canvas.width / W, sheet.canvas.height / H);
    sheet.transform(lens.k, 0, 0, lens.k, lens.x * W, lens.y * H);
    // Both the original letterforms and the hit areas follow the lens.
    const [z, dx, dy] = index === 1 ? notePosition(progress * shot.count) : [1.064, 0, 0];
    const x = (1 - z) * .5 + dx, y = (1 - z) * .5 + dy;
    sheet.transform(z, 0, 0, z, x * W, y * H);
    lens.x += x * lens.k;
    lens.y += y * lens.k;
    lens.k *= z;
    if (index === 1) details.note(sheet, progress * 5.62 - .47);
    else details.inbox(sheet, progress * 6.45 - .59);
    sheet.restore();
  }
  return lens;
}

export type Player = {
  sync: (paused: boolean, suspended: boolean, replay: number) => void;
  destroy: () => void;
};

export function mount(art: HTMLDivElement, status: (state: "ready" | "blocked" | "failed") => void): Player {
  const movie = art.querySelector("video")!;
  const layer = (cls: string) => art.querySelector<HTMLCanvasElement>("." + cls)!;
  const sheet = context(layer("paper"));
  const glow = context(layer("light"));
  const matte = context(layer("matte"));
  // Pick once per visit. Rotation/resizing must not download a second film.
  const small = matchMedia("(max-width: 800px), (max-height: 570px)").matches;
  sheet.canvas.width = small ? 800 : W;
  sheet.canvas.height = small ? 640 : H;
  let mask: ReturnType<typeof paperEdge>;
  let details: ReturnType<typeof paintedDetails>;
  let stains: ReturnType<typeof paperWashes>;
  let paused = false, suspended = false, disposed = false, loaded = false, started = false;
  let notified = false, generation = 0, replay = 0, lastFrame = -1;
  let animation = 0, lastShot = -1, lastLight = -1;
  let away = false;

  function draw(seconds: number) {
    if (movie.seeking || movie.readyState < 2 || !loaded || disposed) return;
    const frame = Math.min(Math.floor(duration * fps) - 1, Math.max(0, Math.floor(seconds * fps)));
    if (frame === lastFrame) return;
    lastFrame = frame;
    let i = shots.length - 1;
    while (i > 0 && frame < shots[i].start) i--;
    const shot = shots[i];
    const progress = Math.max(0, Math.min(1, (seconds * fps - shot.start) / shot.length));
    const blend = ease(1 + (progress - 1) * shot.count / (fps * .52));
    const edge = mask(i, blend);
    const lens = paint(sheet, movie, details, i, progress, lastShot === 1 || lastShot === 3);
    stains.draw(seconds, scenes[i], scenes[(i + 1) % scenes.length], blend, lens);
    // The diffuse lighting changes much more slowly than the moving image.
    if (i !== lastShot || blend || Math.abs(seconds - lastLight) >= .09) {
      illumination(glow, edge, seconds);
      lastLight = seconds;
    }
    lastShot = i;
    if (!notified) {
      notified = true;
      art.dataset.playing = "true";
      status("ready");
    }
  }

  function stop() {
    generation++;
    movie.pause();
    cancelAnimationFrame(animation);
    animation = 0;
  }

  function destroy() {
    if (disposed) return;
    disposed = true;
    stop();
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("pagehide", hide);
    window.removeEventListener("pageshow", show);
    movie.onerror = movie.onloadedmetadata = movie.onpause = null;
    movie.removeAttribute("src");
    movie.load();
    stains?.destroy();
    delete art.dataset.playing;
  }

  function fail() {
    if (disposed) return;
    destroy();
    status("failed");
  }

  function advancing() {
    return !disposed && !paused && !suspended && !away && !document.hidden;
  }

  // Always sample the media clock for decorations. Some browsers expose
  // requestVideoFrameCallback but can stop delivering notifications.
  function tick() {
    if (!advancing()) return;
    try {
      draw(movie.currentTime);
      animation = requestAnimationFrame(tick);
    } catch {
      fail();
    }
  }

  function hide() { away = true; sync(); }
  function show() { away = false; sync(); }

  function allowManualPlay() {
    paused = true;
    stop();
    status("blocked");
  }

  function sync() {
    if (disposed) return;
    if (!advancing()) {
      if (suspended || away || document.hidden) stains?.clearBrush();
      stop();
      return;
    }
    if (!started) {
      started = true;
      movie.muted = true;
      movie.playsInline = true;
      // An OS interruption may pause the media independently of the controls.
      movie.onpause = () => {
        if (advancing() && movie.paused && !movie.ended) allowManualPlay();
      };
      movie.onerror = fail;
      movie.onloadedmetadata = () => {
        if (!Number.isFinite(movie.duration) || Math.abs(movie.duration - duration) > .08) fail();
      };
      movie.src = small ? mobile : desktop;
      Promise.all([load(edges), load(note), load(inbox)]).then(([atlas, paper, screen]) => {
        if (disposed) return;
        mask = paperEdge(atlas, matte);
        details = paintedDetails(paper, screen);
        stains = paperWashes(art, layer("spray"), layer("brush"));
        loaded = true;
        sync();
      }).catch(fail);
      return;
    }
    if (!loaded || !movie.paused) return;
    const id = ++generation;
    movie.play().then(() => {
      if (id === generation) tick();
    }).catch(error => {
      if (id !== generation) return;
      if (error.name === "NotAllowedError" || error.name === "AbortError") allowManualPlay();
      else fail();
    });
  }

  document.addEventListener("visibilitychange", sync);
  window.addEventListener("pagehide", hide);
  window.addEventListener("pageshow", show);
  return {
    sync(pause, suspend, counter) {
      if (disposed) return;
      paused = pause;
      suspended = suspend;
      if (replay !== counter && loaded) {
        lastFrame = -1;
        movie.currentTime = 0;
        stains.clearBrush();
      }
      replay = counter;
      sync();
    },
    destroy,
  };
}

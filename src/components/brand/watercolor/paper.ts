export const scenes = ["welcome", "note", "relief", "inbox", "planner"] as const;

export type Scene = typeof scenes[number];

export type Lens = {
  k: number;
  x: number;
  y: number;
};

export type Canvas = CanvasRenderingContext2D;

export function context(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx)
    throw new Error("No canvas context");
  return ctx;
}
export const clamp = (x: number) => Math.max(0, Math.min(1, x));

export function ease(x: number) { x = clamp(x); return x * x * (3 - 2 * x); }

export function surface(w: number, h: number) {
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  return context(out);
}
// Keep the fibers fixed across frames and across visits.

export function grain() {
  let seed = 729;
  const mw = 440, mh = 352;

  function sample() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }

  function texture(step: number) {
    const stride = 2 + Math.ceil(mw / step);
    const grain = Float32Array.from({ length: stride * (2 + Math.ceil(mh / step)) }, () => sample() - .5);
    return (x: number, y: number) => {
      const u = x / step, v = y / step, i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j), p = i + stride * j;
      return (grain[p] * (1 - a) + grain[p + 1] * a) * (1 - b) + (grain[p + stride] * (1 - a) + grain[p + stride + 1] * a) * b;
    };
  }
  return { sample, texture };
}
// The atlas stores one alpha mask per scene. Only the soft fringe blends
// across cuts. The moving people are always drawn from a single frame.

export function paperEdge(atlas: HTMLImageElement, matte: Canvas) {
  const borders = surface(440, 352);
  let outline = -1;
  return (index: number, wet: number) => {
    if (outline === index && !wet)
      return borders.canvas;
    borders.clearRect(0, 0, 440, 352);
    borders.globalCompositeOperation = "lighter";
    borders.globalAlpha = 1 - wet;
    borders.drawImage(atlas, 0, index * 352, 440, 352, 0, 0, 440, 352);
    if (wet) {
      borders.globalAlpha = wet;
      borders.drawImage(atlas, 0, (index + 1) % scenes.length * 352, 440, 352, 0, 0, 440, 352);
    }
    // White disappears against the page under the painting's multiply blend.
    // Only update this small inverse mask when the contour actually changes.
    matte.globalCompositeOperation = 'source-over';
    matte.fillStyle = 'white';
    matte.fillRect(0, 0, 440, 352);
    matte.globalCompositeOperation = 'destination-out';
    matte.drawImage(borders.canvas, 0, 0);
    outline = wet ? -1 : index;
    return borders.canvas;
  };
}

export function illumination(glow: Canvas, borders: HTMLCanvasElement, t: number) {
  const sin = Math.sin;
  glow.clearRect(0, 0, 700, 560);
  glow.save();
  // Diffuse light through a window, followed by soft projected leaf shadows.
  const cx = 380 + 146 * sin(.255 * t), cy = 213 + 74 * sin(.358 * t);
  const sun = glow.createRadialGradient(cx, cy, 22, cx, cy, 315);
  sun.addColorStop(0, 'rgba(255,224,168,.35)');
  sun.addColorStop(.6, 'rgba(255,222,173,.15)');
  sun.addColorStop(1, 'rgba(255,235,196,0)');
  glow.fillStyle = sun;
  glow.fillRect(0, 0, 700, 560);
  for (let i = 0; i < 9; i++) {
    const wind = sin(t * .79 + i * .36) * 6 + sin(t * 1.4 + i * .25) * 2;
    glow.save();
    glow.translate(80 + i * 72 + wind * 1.6, 478 - 39 * sin(i * .93) + wind);
    glow.rotate(-.66 + .11 * sin(t * .65 + i));
    glow.scale(3, 1);
    const shade = glow.createRadialGradient(0, 0, 1, 0, 0, 32);
    shade.addColorStop(0, 'rgba(42,32,70,.25)');
    shade.addColorStop(1, 'rgba(86,60,80,0)');
    glow.fillStyle = shade;
    glow.fillRect(-32, -32, 64, 64);
    glow.restore();
  }
  glow.restore();
  glow.globalCompositeOperation = 'destination-in';
  glow.drawImage(borders, 0, 0, 700, 560);
  glow.globalCompositeOperation = 'source-over';
}

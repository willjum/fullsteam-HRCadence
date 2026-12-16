import { clamp, context, ease, grain, surface, type Lens, type Scene, type Canvas } from "./paper";
type Drop = {
  x: number;
  y: number;
  rot: number;
  squash: number;
  shape?: number;
  pool?: boolean;
};
type Fleck = Drop & {
  d: number;
  color: number;
  phase: number;
  strength: number;
};
type Trail = {
  x: number;
  y: number;
  time: number;
  pool: boolean;
  color: number;
  life: number;
  size: number;
  spray: {
    rot: number;
    size: number;
    squash: number;
    shape: number;
    distance: number;
  }[];
};
type Paint = [
  number,
  Scene,
  Scene,
  number,
  Lens
];
// Individual stains keep their paper grain while the water settles. All distances in CSS px.

export function paperWashes(art: HTMLElement, canvas: HTMLCanvasElement, brush: HTMLCanvasElement) {
  const page = art.closest<HTMLElement>('.k-signin');
  const main = art.closest('main'), policy = page?.querySelector('.policy');
  const header = page?.querySelector('header'), footer = page?.querySelector('footer');
  const section = policy?.closest('section');
  if (!page || !main || !policy || !header || !footer || !section) {
    return { draw() {}, clearBrush() {}, destroy() {} };
  }
  const { texture } = grain();
  const ctx = context(canvas);
  const tints = ['#ab364b', '#db7156', '#b37a27', '#505071', '#6b7048'];
  const sequence = { welcome: [0, 2, 3], note: [2, 0, 4], relief: [3, 1, 2], inbox: [2, 3, 0], planner: [0, 4, 2] };
  let state = 742;

  function rnd() { state = (Math.imul(1664525, state) + 1013904223) >>> 0; return state / 4294967296; }
  // The center holds little pigment. More settles at the outer drying edge.
  const tiles = tints.map(tint => Array.from({ length: 4 }, () => {
    const b = surface(96, 96), image = b.createImageData(96, 96), pixels = image.data;
    const seed = rnd() * 18;
    for (let y = 0, p = 3; y < 96; y++)
      for (let x = 0; x < 96; x++, p += 4) {
        const u = (x - 48) / 36, v = (y - 48) / 36, a = Math.atan2(v, u);
        const radius = 1 + .094 * Math.sin(a * 3 + seed) + .048 * Math.sin(a * 5 - 2 * seed) + .032 * Math.cos(a * 11 + seed) + .014 * Math.sin(a * 27) + .042 * (rnd() - .5);
        const r = Math.hypot(u, v) / radius;
        const tide = ease((r - .81) / .15) * .4;
        const sediment = .36 + .15 * v + .08 * Math.sin(4 * u + seed) + .19 * rnd();
        pixels[p] = 255 * ease((1 - r) / .06) * (tide + sediment);
      }
    b.putImageData(image, 0, 0);
    b.globalCompositeOperation = 'source-in';
    b.fillStyle = tint;
    b.fillRect(0, 0, 96, 96);
    return b.canvas;
  }));
  // Transparent puddles are separate from the sharp little splashes. A ragged
  // line of sediment forms where each shallow puddle meets dry paper.
  const pools = tints.map(tint => {
    const b = surface(192, 192), image = b.createImageData(192, 192);
    const broad = texture(28), small = texture(9), grain = texture(2);
    for (let y = 0, p = 3; y < 192; y++)
      for (let x = 0; x < 192; x++, p += 4) {
        const r = Math.hypot(x - 96, y - 96) / 67;
        const water = 1 - r + .65 * broad(x, y) + .22 * small(x, y) + .1 * grain(x, y);
        const rim = ease(water / .046) * ease((.114 - water) / .085);
        image.data[p] = 255 * ease((1.4 - r) / .22) * (.55 * rim + ease(water / .28) * (.43 + .2 * grain(x, y) + .15 * rnd()));
      }
    b.putImageData(image, 0, 0);
    b.globalCompositeOperation = 'source-in';
    b.fillStyle = tint;
    b.fillRect(0, 0, 192, 192);
    return b.canvas;
  });
  let w = 0, h = 0, marks: Fleck[] = [], last: Paint | null = null, lastPaint = -1;

  function layout() {
    // Fit the whole painted edge into the band alongside the sign-in.
    // On phones the art flows above the copy, so the text itself sets the limit.
    const area = main.getBoundingClientRect();
    if (getComputedStyle(art).position === 'absolute') {
      const top = header.getBoundingClientRect().bottom + 4;
      const end = Math.min(policy.getBoundingClientRect().bottom + 24, footer.getBoundingClientRect().top - 5);
      art.style.setProperty('--fit', Math.max(0, end - top) * 1402 / 1122 + 'px');
      const half = art.getBoundingClientRect().height / 2;
      const middle = Math.max(top + half, Math.min(area.top + area.height / 2, end - half));
      art.style.setProperty('--mid', middle - area.top + 'px');
    }
    else {
      art.style.removeProperty('--fit');
      art.style.removeProperty('--mid');
    }
    const view = art.getBoundingClientRect();
    if (w === view.width && h === view.height)
      return;
    w = view.width;
    h = view.height;
    if (!w || !h)
      return;
    state = 2671;
    const ratio = Math.min(devicePixelRatio, 1.65, 1700 / Math.max(w, h));
    canvas.width = Math.round(w * 1.1 * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, w * .05 * ratio, 0);
    marks = [];
    // Shallow blooms bridge the edges of the illustration and the smaller flecks.
    for (const [u, v, diameter, angle, color] of [
      [.105, .31, .31, -.91, 1], [.073, .325, .19, -.43, 1], [.09, .682, .27, .8, 0],
      [.153, .776, .29, .75, 2], [.27, .863, .22, .32, 0], [.84, .225, .36, .89, 1],
      [.924, .362, .26, 1.01, 1], [.925, .653, .28, -.94, 2], [.823, .769, .29, -.66, 0]
    ]) {
      marks.push({ x: u * w, y: v * h, d: diameter * w, rot: angle, squash: .43 + rnd() * .41, color, phase: rnd(), strength: .23 + rnd() * .09, pool: true });
    }
    // A few pigment flecks break away from the wet margins.
    for (const [u, v, size, angle, pigment, count] of [
      [.053, .238, 15, 3.96, 1, 7], [.025, .71, 10, 2.68, 0, 6], [.15, .852, 16, 2.15, 2, 7],
      [.973, .648, 14, .32, 1, 7], [.909, .18, 14, -.86, 2, 6]
    ]) {
      const weight = Math.max(.48, Math.min(1.25, w / 700));
      for (let i = 0; i < count; i++) {
        const jump = i ? Math.pow(rnd(), .73) * size * 4.4 * weight : 0;
        const dir = angle + (rnd() - .5) * 2.5;
        const x = u * w + jump * Math.cos(dir), y = v * h + jump * Math.sin(dir);
        const d = size * weight * (i ? .13 + rnd() ** 2 * .55 : 1);
        if (x < d - w * .035 || x > w * 1.035 - d || y < d || y > h - d)
          continue;
        marks.push({ x, y, d, rot: dir + rnd(), squash: .63 + .32 * rnd(), color: pigment, shape: Math.floor(rnd() * 4), phase: rnd(), strength: .48 + .39 * rnd() });
      }
    }
    resizeBrush(ratio);
    lastPaint = -1;
    if (last)
      draw(...last);
  }

  function stamp(target: Canvas, m: Drop, size: number, alpha: number, tint: number) {
    if (alpha < .008)
      return;
    target.save();
    target.translate(m.x, m.y);
    target.rotate(m.rot);
    target.scale(1, m.squash);
    target.globalAlpha = clamp(alpha);
    target.drawImage(m.pool ? pools[tint] : tiles[tint][m.shape], -size / 2, -size / 2, size, size);
    target.restore();
  }
  let lens = { k: 1, x: 0, y: 0 };

  function draw(time: number, from: Scene, to: Scene, blend: number, camera: Lens) {
    lens = camera;
    if (hover && from === 'inbox' && blend === 0)
      queue();
    if (last && lastPaint >= 0 && time - lastPaint < .09 && from === last[1] && to === last[2] && blend === last[3])
      return;
    if (last && last[1] !== from)
      leave();
    if (hover && blend > 0)
      leave();
    last = [time, from, to, blend, camera];
    lastPaint = time;
    ctx.clearRect(-.05 * w - 1, 0, w * 1.1 + 2, h + 1);
    for (const m of marks) {
      const age = (time / 11 + m.phase) % 1;
      const soaked = ease(age * 8), fade = ease((1 - age) * 4);
      const wetness = m.pool ? .86 + .14 * Math.sin(2 * Math.PI * age) : soaked * fade;
      const opacity = m.strength * wetness * (m.pool ? 1 : .99 - .26 * age);
      const d = m.d * (m.pool ? .9 + .13 * wetness : .48 + .55 * Math.sqrt(soaked) + .19 * Math.sqrt(age));
      const mix = ease((blend - m.phase * .36) / .64);
      const current = sequence[from][m.color], after = sequence[to][m.color];
      stamp(ctx, m, d, opacity * (current === after ? 1 : 1 - mix), current);
      if (current !== after)
        stamp(ctx, m, d, opacity * mix, after);
    }
  }
  // The brush has a separate, short-lived clock. It can be tried on a paused
  // painting without advancing the story or swallowing a tap meant for sign-in.
  const wet = context(brush);
  let trail: Trail[] = [], hover: {
    row: number;
    time: number;
    left?: number;
  } | null = null, frame = 0, lastTip: {
    x: number;
    y: number;
    time: number;
  } | null = null, brushScale = 1;
  const granules = texture(2), coarse = texture(27), fine = texture(9);
  // Accumulate overlapping water first so neighboring marks share a single drying edge.
  // Only visit the wet pixels, using a capped resolution independent of Retina scale.
  const colors = ['#ca3251', '#ea725c', '#e99a25', '#5753a2', '#688261'].map(hex => hex.slice(1).match(/../g).map(x => parseInt(x, 16)));
  const tooth = Float32Array.from({ length: 256 * 256 }, (_, i) => {
    const x = i % 256, y = i >> 8;
    return .44 * coarse(x, y) + .26 * fine(x, y) + .135 * granules(x, y) + .095 * (rnd() - .5);
  });
  let wash: Canvas | null, scale: number, width: number, height: number, density: Float32Array, active: Uint32Array, output: ImageData;

  function newWash() {
    scale = Math.min(1.15, 1200 / Math.max(w, h));
    width = Math.ceil(w * scale);
    height = Math.ceil(h * scale);
    wash = surface(width, height);
    density = new Float32Array(width * height);
    active = new Uint32Array(density.length);
    output = wash.createImageData(width, height);
  }

  function flow(now: number) {
    if (!trail.length)
      return;
    if (!wash)
      newWash();
    let count = 0, x0 = width, y0 = height, x1 = 0, y1 = 0;
    for (const d of trail) {
      const t = clamp((now - d.time) / d.life);
      const spread = 1 - Math.exp(-10 * t);
      const radius = d.size * (.24 + .52 * spread + .34 * Math.sqrt(t));
      const amount = ease(t * 24) * ease((1 - t) * 1.6);
      const r = radius * scale, xx = d.x * scale, yy = d.y * scale;
      const left = Math.max(0, Math.floor(xx - r)), right = Math.min(width, Math.ceil(xx + r));
      const top = Math.max(0, Math.floor(yy - r)), bottom = Math.min(height, Math.ceil(yy + r));
      const strength = amount * (d.pool ? 1 : .64);
      for (let y = top; y < bottom; y++) {
        const vertical = (y - yy) / r;
        for (let x = left, p = y * width + x; x < right; x++, p++) {
          const horizontal = (x - xx) / r;
          const drop = 1 - horizontal * horizontal - vertical * vertical;
          if (drop <= 0 || strength <= 0)
            continue;
          if (!density[p])
            active[count++] = p;
          density[p] += drop * drop * strength;
        }
      }
      x0 = Math.min(x0, left);
      y0 = Math.min(y0, top);
      x1 = Math.max(x1, right);
      y1 = Math.max(y1, bottom);
      for (const dot of d.spray) {
        const distance = radius * (.86 + dot.distance * .72);
        const spot = { ...dot, x: d.x + Math.cos(dot.rot) * distance, y: d.y + Math.sin(dot.rot) * distance };
        stamp(wet, spot, dot.size * spread, amount * .7, d.color);
      }
    }
    if (!count)
      return;
    const data = output.data, palette = sequence[last[1]];
    for (let i = 0; i < count; i++) {
      const p = active[i], x = p % width, y = Math.floor(p / width);
      const u = x / scale / w, v = y / scale / h;
      const onArt = ease((1 - Math.hypot(2 * u - 1, 2 * v - 1)) / .2);
      // Mirror the noise tile so a broad wash doesn't pick up seams.
      const grain = tooth[(((y & 255) ^ ((y >> 8 & 1) * 255)) << 8) + ((x & 255) ^ ((x >> 8 & 1) * 255))];
      const water = density[p] * Math.max(.05, 1 + grain * 2.45) + grain * .79 * ease(density[p] * 15);
      const edge = ease((water - .09) / .16) * (1 - ease((water - .25) / .39));
      const hue = 2 * clamp((x / width + y / height - .28) * .68 + grain * .17);
      const a = colors[palette[hue < 1 ? 0 : 1]], b = colors[palette[hue < 1 ? 1 : 2]];
      const lift = onArt * ease((water - .29) / 1.2) * .9;
      for (let k = 0; k < 3; k++) {
        const tone = a[k] + (b[k] - a[k]) * ease(hue < 1 ? hue : hue - 1);
        data[p * 4 + k] = tone + (255 - tone) * lift + grain * 43;
      }
      data[p * 4 + 3] = (1 - onArt * .37) * (46 + 99 * grain + 48 * edge) * ease((water - .035) / .2);
      density[p] = 0;
    }
    wash.putImageData(output, 0, 0, x0, y0, x1 - x0, y1 - y0);
    wet.drawImage(wash.canvas, x0, y0, x1 - x0, y1 - y0, x0 / scale, y0 / scale, (x1 - x0) / scale, (y1 - y0) / scale);
    for (let i = 0; i < count; i++)
      data[active[i] * 4 + 3] = 0;
  }

  function clearBrush() {
    cancelAnimationFrame(frame);
    frame = 0;
    trail = [];
    hover = null;
    lastTip = null;
    wet.clearRect(0, 0, w, h);
  }

  function resizeBrush(ratio: number) {
    clearBrush();
    wash = null;
    brush.width = Math.round(w * ratio);
    brush.height = canvas.height;
    wet.setTransform(ratio, 0, 0, ratio, 0, 0);
    brushScale = Math.min(1.2, Math.max(.65, w / 665));
  }

  function markRow(row: number, strength: number) {
    wet.save();
    wet.translate(w * lens.x, h * lens.y);
    wet.scale(lens.k, lens.k);
    wet.translate(w * .404, h * (.288 + .061 * row));
    wet.scale(w * .395, h * .044);
    wet.globalCompositeOperation = 'multiply';
    wet.fillStyle = row === 1 ? '#dc5267' : '#ed9c27';
    wet.globalAlpha = .32 * strength;
    wet.beginPath();
    wet.moveTo(0, -.18);
    wet.lineTo(.03, -.46);
    wet.quadraticCurveTo(.51, -.53, .976, -.38);
    wet.lineTo(1, .06);
    wet.lineTo(.967, .42);
    wet.quadraticCurveTo(.46, .55, .027, .43);
    wet.closePath();
    wet.fill();
    wet.restore();
  }

  function diffuse(now: number) {
    frame = 0;
    wet.clearRect(0, 0, w, h);
    trail = trail.filter(d => now - d.time < d.life);
    flow(now);
    if (hover) {
      const level = hover.left ? ease(1 - (now - hover.left) / 550) : ease((now - hover.time) / 250);
      if (hover.left && level === 0)
        hover = null;
      else if (last[1] === 'inbox')
        markRow(hover.row, level);
    }
    if (trail.length || hover && (hover.left || now - hover.time < 260))
      frame = requestAnimationFrame(diffuse);
  }

  function queue() { if (!frame)
    frame = requestAnimationFrame(diffuse); }

  function leave() {
    lastTip = null;
    if (hover && !hover.left) {
      hover.left = performance.now();
      queue();
    }
  }

  function touch(e: PointerEvent) {
    if (!last || !w || !h || !e.isPrimary || !(e.target instanceof Element) || e.target.closest('button,dialog,a,header,footer,section'))
      return leave();
    const rect = art.getBoundingClientRect(), time = performance.now();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const u = x / w, v = y / h;
    if (Math.hypot((u - .5) / .49, (v - .5) / .49) > 1)
      return leave();
    // The pigment stays on the sheet. Subject hits follow the camera.
    const sx = (u - lens.x) / lens.k, sy = (v - lens.y) / lens.k;
    const row = Math.round((sy - .288) / .061);
    if (last[1] === 'inbox' && last[3] === 0 && row >= 0 && row < 3 && Math.abs(sy - .288 - row * .061) < .03 && sx > .4 && sx < .81) {
      if (!hover || hover.row !== row || hover.left)
        hover = { row, time };
    }
    else if (hover && !hover.left)
      hover.left = time;
    if (lastTip && time - lastTip.time < 280 && Math.hypot(x - lastTip.x, y - lastTip.y) < brushScale * 13) {
      if (hover)
        queue();
      return;
    }
    const start = !lastTip || time - lastTip.time > 300;
    const dx = start ? 0 : x - lastTip.x, dy = start ? 0 : y - lastTip.y;
    const angle = Math.atan2(dy, dx);
    const color = sequence[last[1]][Math.min(2, Math.floor((x / w + y / h) * 1.5))];
    const steps = Math.min(18, Math.max(1, Math.ceil(Math.hypot(dx, dy) / (brushScale * 18))));
    for (let i = 0; i < steps; i++) {
      const pool = start || rnd() > .88;
      const spray = Array.from({ length: pool ? 4 : 0 }, () => ({
        rot: angle + (.45 + rnd() * 5.4), size: (3 + rnd() ** 2 * 12) * brushScale,
        squash: .65 + rnd() * .32, shape: Math.floor(4 * rnd()), distance: rnd()
      }));
      trail.push({ x: x - dx * i / steps, y: y - dy * i / steps, time, pool, color,
        life: 2200 + rnd() * 430, size: (pool ? 68 : 39) * brushScale * (.85 + .32 * rnd()), spray });
    }
    if (trail.length > 72)
      trail.splice(0, trail.length - 72);
    lastTip = { x, y, time };
    queue();
  }
  layout();
  const resize = new ResizeObserver(layout);
  for (const node of [page, main, art, header, footer, policy, section])
    resize.observe(node);

  function end(event: PointerEvent) { if (event.pointerType === 'touch')
    leave(); }
  page.addEventListener('pointermove', touch, { passive: true });
  page.addEventListener('pointerdown', touch, { passive: true });
  page.addEventListener('pointerleave', leave);
  page.addEventListener('pointercancel', leave);
  page.addEventListener('pointerup', end);
  return {
    draw, clearBrush,
    destroy() {
      resize.disconnect();
      art.style.removeProperty('--fit');
      art.style.removeProperty('--mid');
      page.removeEventListener('pointermove', touch);
      page.removeEventListener('pointerdown', touch);
      page.removeEventListener('pointerleave', leave);
      page.removeEventListener('pointercancel', leave);
      page.removeEventListener('pointerup', end);
      clearBrush();
    }
  };
}

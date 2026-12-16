import { ease, grain, surface, type Canvas } from "./paper";
// Values are measured every four source frames in the note shot.
// Each row holds scale and horizontal/vertical offsets in artwork units.
const track = [
  [1.063, 0.0000857, -0.0005357],
  [1.067, 0.0001714, -0.0006429],
  [1.0705, 0.0000857, -0.0004286],
  [1.0755, 0.0002571, -0.0005357],
  [1.079, 0.0002571, -0.0003214],
  [1.084, 0.0002571, -0.0003214],
  [1.0875, 0.0002571, -0.0001071],
  [1.093, 0.0002571, -0.0003214],
  [1.096, 0.0003429, -0.0001071],
  [1.0995, 0.0002571, -0.0004286],
  [1.1045, 0.0000857, 0],
  [1.109, 0.0003429, 0.0001071],
  [1.1135, 0.0003429, 0],
  [1.1175, 0.0004286, 0.0002143],
  [1.1205, 0.0003429, 0.0002143],
  [1.127, 0.0005143, 0.0002143],
  [1.13, 0.0003429, 0.0003214],
  [1.135, 0.0006, 0.0002143],
  [1.1405, 0.0006, 0.0001071],
  [1.144, 0.0005143, 0.0003214],
  [1.148, 0.0004286, 0.0003214],
  [1.154, 0.0006, 0.0003214],
  [1.1575, 0.0006, 0.0002143],
  [1.1615, 0.0007714, 0.00075],
  [1.167, 0.0005143, 0.0004286],
  [1.1715, 0.0006857, 0.0006429],
  [1.1765, 0.0005143, 0.0005357],
  [1.1795, 0.0006, 0.0006429]
];

export function notePosition(frame: number) {
  const q = Math.min(track.length - 1.001, frame / 4);
  const a = Math.floor(q);
  return track[a].map((v, i) => v + (track[a + 1][i] - v) * (q - a));
}
// Preserve the actual painted lettering independently of generated motion.
// Feather into the surrounding paper without blending in the rest of a still.
function inset(img: HTMLImageElement, x: number, y: number, soft: number) {
  const w = img.naturalWidth, h = img.naturalHeight;
  const ctx = surface(w, h);
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'destination-in';
  for (const [dx, dy] of [[w, 0], [0, h]]) {
    const fade = ctx.createLinearGradient(0, 0, dx, dy);
    const d = soft / (dx + dy);
    for (const [t, v] of [[0, 0], [d, 1], [1 - d, 1], [1, 0]])
      fade.addColorStop(t, 'rgba(0,0,0,' + v + ')');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, w, h);
  }
  return (sheet: Canvas) => sheet.drawImage(ctx.canvas, x, y);
}

export function paintedDetails(note: HTMLImageElement, screen: HTMLImageElement) {
  const { sample } = grain();
  const { sin, PI, exp } = Math;
  const slide = (a: number, b: number, t: number) => a + (b - a) * t;
  const cue = (t: number, a: number, b: number) => ease((t - a) / (b - a));
  const noteX = 295, noteY = 341;
  const paper = inset(note, noteX, noteY, 23);
  const subjects = inset(screen, 642, 281, 14);
  // Trace the actual handwritten strokes. A removable paper veil covers
  // only the ink. The final frame uses the original lettering pixel for pixel.

  function lettering(img: HTMLImageElement) {
    const lines = [
      'M413 457 Q465 393 440 474 Q423 529 471 453 Q469 509 494 480 Q521 435 503 414 M501 477 Q537 451 523 451 Q492 498 548 462 Q580 398 562 416 Q521 500 580 452 Q592 430 586 448 Q553 480 607 451 Q623 416 625 443 Q599 484 616 434 Q634 449 639 431 L636 452 Q656 408 653 447 Q672 407 672 444 Q688 449 706 418 Q677 418 697 442 L722 427 M767 387 Q725 465 781 412 M741 411 L776 403 M784 412 Q777 446 798 415 Q800 387 780 423 M791 403 Q802 414 820 400',
      'M338 570 Q370 551 410 541 M369 555 L346 636 M345 596 L386 580 M398 591 Q381 644 417 587 Q410 635 454 554 Q461 522 444 555 Q411 650 476 560 Q489 513 467 565 Q452 624 488 589',
      'M559 536 C576 507 486 539 546 561 C587 584 486 615 517 576 M584 532 Q550 621 605 551 Q586 541 593 572 Q609 583 628 545 Q602 595 634 544 Q636 594 652 540 L650 564 Q673 518 667 559 Q688 520 688 552 L704 545 M561 555 L590 549',
      'M769 496 C781 467 704 495 758 521 C798 548 693 577 731 536 M792 490 Q762 584 811 512 Q784 557 813 514 Q818 551 848 472 C834 450 812 610 834 555 Q840 509 836 514 Q854 522 869 467 C849 451 837 594 859 552 L854 511 L882 502 Q878 537 900 490 L895 511 Q915 473 918 501 Q931 519 947 478 C939 470 919 514 939 500 L954 478 Q945 582 913 571 Q897 554 972 499 M770 512 L806 502 M881 478 L882 478'
    ];
    const paths = lines.map(s => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', s);
      return p;
    });
    const left = 320, top = 370, width = 672, height = 288;
    const mask = surface(width, height);
    mask.drawImage(img, left - noteX, top - noteY, width, height, 0, 0, width, height);
    const cover = mask.getImageData(0, 0, width, height), pixels = cover.data;
    const base = pixels.slice();
    const order = new Float32Array(width * height).fill(-1);
    const best = new Float32Array(order.length).fill(1e6);
    // Allocate slightly more time to the capitals and the word breaks.
    const beats = [-.33, 1.18, 1.93, 2.75, 3.84];
    paths.forEach((p, i) => {
      const length = p.getTotalLength();
      for (let d = 0; d <= length; d += 1.6) {
        const point = p.getPointAtLength(d);
        const x = Math.round(point.x) - left, y = Math.round(point.y) - top;
        for (let j = Math.max(y - 16, 0); j <= Math.min(height - 1, y + 16); j++) {
          for (let k = Math.max(x - 16, 0); k <= Math.min(width - 1, x + 16); k++) {
            const at = j * width + k, delta = (k - x) ** 2 + (j - y) ** 2;
            if (delta < best[at]) {
              best[at] = delta;
              order[at] = slide(beats[i], beats[i + 1] - .075, d / length);
            }
          }
        }
      }
    });
    const active = [];
    for (let p = 0; p < order.length; p++) {
      const a = 4 * p;
      pixels[a + 3] = 0;
      if (order[p] < -0.5 || best[p] > 220 || base[a] > 237 || base[a + 1] > 219)
        continue;
      let donor = p;
      // Sample a neighboring warm, uninked fiber along the same sheet.
      for (let radius = 3; radius <= 19; radius += 2) {
        for (const delta of [width, -width, 1, -1]) {
          const q = p + delta * radius;
          if (base[4 * q] > 238 && base[4 * q + 1] > 194) {
            donor = q;
            break;
          }
        }
        if (donor !== p)
          break;
      }
      if (donor === p)
        continue;
      for (let k = 0; k < 3; k++)
        pixels[a + k] = base[4 * donor + k];
      active.push(p);
    }
    return (c: Canvas, t: number) => {
      if (t > 3.95)
        return;
      for (const p of active)
        pixels[p * 4 + 3] = 255 * ease((order[p] - t + .062) / .091);
      mask.putImageData(cover, 0, 0);
      c.drawImage(mask.canvas, left, top);
    };
  }
  // Screen cues sit in the same coordinate space as the painted inbox.
  // A small brush cursor follows each message before moving to the next.
  const arrow = new Path2D('M0 0 L5 30 L12 22 L19 34 L24 31 L17 19 L28 18 Z');
  const strokes = Array.from({ length: 3 }, (_, row) => {
    const stroke = surface(570, 60);
    for (let j = 0; j < 37; j++) {
      stroke.strokeStyle = row === 1 ? 'rgba(204,63,89,.068)' : 'rgba(226,142,23,.077)';
      stroke.lineWidth = 1 + sample() * 6;
      stroke.beginPath();
      const y = 10 + sample() * 39;
      stroke.moveTo(5 + sample() * 20, y);
      stroke.bezierCurveTo(167, y - 4 * sample(), 340, y + 4 * sample(), 542 + sample() * 22, y + 3);
      stroke.stroke();
    }
    return stroke.canvas;
  });

  function inbox(c: Canvas, t: number) {
    subjects(c);
    const dwell = 1.43;
    let x = 1054, y = 516;
    for (let i = 0; i < 3; i++) {
      const elapsed = t - i * dwell;
      const d = cue(elapsed, -.55, .19);
      const dest = [1002, 944, 979][i];
      x = slide(x, dest, d) - 54 * sin(PI * d);
      y = slide(y, 337 + 68.6 * i, d);
      if (elapsed < 0)
        continue;
      const length = 570 * cue(elapsed, .06, .85);
      if (!length)
        continue;
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = (.88 - .51 * cue(elapsed, 1.06, 1.64)) * (1 - cue(t, 4.82, 5.76));
      c.drawImage(strokes[i], 0, 0, length, 60, 563, 294 + i * 69, length, 60);
      c.restore();
    }
    c.save();
    c.globalAlpha = .82 * cue(t, -.65, -.26) * (1 - cue(t, 4.12, 4.54));
    c.translate(x, y);
    const down = 1 - .18 * exp(-1 * (((t + .48) % dwell - .715) / .106) ** 2);
    c.scale(down, down);
    c.lineWidth = 3;
    c.lineJoin = 'round';
    c.strokeStyle = '#fff1da';
    c.stroke(arrow);
    c.fillStyle = '#48313d';
    c.fill(arrow);
    c.restore();
  }
  const write = lettering(note);
  return { inbox, note(c: Canvas, t: number) { paper(c); write(c, t); } };
}

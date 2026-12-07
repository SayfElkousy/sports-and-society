/**
 * Hand-drawn canvas helpers: controlled wobble, overshooting architectural lines, and a small
 * library of original pictograms. Everything in the city's illustration layer is drawn with these.
 */
import { rng } from './rng';

type C = CanvasRenderingContext2D;
const R = rng(1891);

export const FONT = {
  display: (px: number, w = 800) => `${w} ${px}px "Barlow Condensed", "Arial Narrow", sans-serif`,
  serif: (px: number, italic = false, w = 400) => `${italic ? 'italic ' : ''}${w} ${px}px "Source Serif 4", Georgia, serif`,
  mono: (px: number, w = 700) => `${w} ${px}px "Space Grotesk", "Inter", sans-serif`,
  sans: (px: number, w = 600) => `${w} ${px}px "Inter", system-ui, sans-serif`,
};

/** A line drawn twice with slight wobble and overshoot, like an architect's pen. */
export function sketchLine(c: C, x1: number, y1: number, x2: number, y2: number, opts: { wobble?: number; width?: number; color?: string; passes?: number; overshoot?: number } = {}) {
  const { wobble = 1.2, width = 2, color = '#2a2622', passes = 2, overshoot = 0 } = opts;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  c.strokeStyle = color;
  c.lineCap = 'round';
  for (let p = 0; p < passes; p++) {
    c.lineWidth = width * (p === 0 ? 1 : 0.6);
    c.globalAlpha = p === 0 ? 1 : 0.55;
    const o = overshoot * (0.5 + R.next());
    const ax = x1 - ux * o + (R.next() - 0.5) * wobble;
    const ay = y1 - uy * o + (R.next() - 0.5) * wobble;
    const bx = x2 + ux * o + (R.next() - 0.5) * wobble;
    const by = y2 + uy * o + (R.next() - 0.5) * wobble;
    const mx = (ax + bx) / 2 + (R.next() - 0.5) * wobble * 1.6;
    const my = (ay + by) / 2 + (R.next() - 0.5) * wobble * 1.6;
    c.beginPath();
    c.moveTo(ax, ay);
    c.quadraticCurveTo(mx, my, bx, by);
    c.stroke();
  }
  c.globalAlpha = 1;
}

export function sketchRect(c: C, x: number, y: number, w: number, h: number, opts: Parameters<typeof sketchLine>[5] = {}) {
  const o = { overshoot: 3, ...opts };
  sketchLine(c, x, y, x + w, y, o);
  sketchLine(c, x + w, y, x + w, y + h, o);
  sketchLine(c, x + w, y + h, x, y + h, o);
  sketchLine(c, x, y + h, x, y, o);
}

export function sketchCircle(c: C, cx: number, cy: number, r: number, opts: { width?: number; color?: string; fill?: string } = {}) {
  const { width = 2, color = '#2a2622', fill } = opts;
  if (fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fill();
  }
  c.strokeStyle = color;
  for (let p = 0; p < 2; p++) {
    c.lineWidth = width * (p ? 0.6 : 1);
    c.globalAlpha = p ? 0.55 : 1;
    c.beginPath();
    const start = R.next() * Math.PI * 2;
    for (let i = 0; i <= 40; i++) {
      const a = start + (i / 40) * Math.PI * 2.08;
      const rr = r + (R.next() - 0.5) * width * 0.8;
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();
  }
  c.globalAlpha = 1;
}

/** Paper or plaster ground with fibres. */
export function paper(c: C, w: number, h: number, color: string, speck = 0.05, seed = 7) {
  const r = rng(seed);
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
  const n = Math.floor((w * h) / 90);
  for (let i = 0; i < n; i++) {
    c.fillStyle = r.chance(0.5) ? `rgba(0,0,0,${speck * r.next()})` : `rgba(255,255,255,${speck * 1.2 * r.next()})`;
    c.fillRect(r.next() * w, r.next() * h, 1 + r.next() * 2, 1 + r.next() * 1.5);
  }
}

export function text(c: C, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'center', maxW?: number) {
  c.font = font;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = 'middle';
  if (maxW) {
    const m = c.measureText(s).width;
    if (m > maxW) {
      c.save();
      c.translate(x, y);
      c.scale(maxW / m, 1);
      c.fillText(s, 0, 0);
      c.restore();
      return;
    }
  }
  c.fillText(s, x, y);
}

/** Wrap text into lines that fit a width. */
export function wrap(c: C, s: string, font: string, maxW: number): string[] {
  c.font = font;
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (c.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

/* ---------------- the anonymous athlete, in several poses ---------------- */

type Pose = 'sprint' | 'shoot' | 'celebrate' | 'kick' | 'stand' | 'dribble';
// Joint coordinates in a 180 × 270 frame: head, neck, hip, and limb chains.
const POSES: Record<Pose, { head: [number, number]; torso: [number, number, number, number]; limbs: number[][] }> = {
  sprint: { head: [123, 34], torso: [111, 62, 90, 140], limbs: [[103, 72, 79, 101, 67, 128], [117, 70, 137, 98, 159, 84], [89, 139, 73, 194, 39, 225, 27, 234], [97, 137, 134, 162, 124, 213, 144, 219]] },
  shoot: { head: [92, 40], torso: [92, 66, 90, 148], limbs: [[96, 74, 112, 44, 116, 8], [88, 74, 104, 46, 112, 12], [86, 146, 78, 200, 70, 252, 84, 256], [96, 146, 106, 196, 104, 250, 118, 254]] },
  celebrate: { head: [90, 36], torso: [90, 62, 90, 146], limbs: [[96, 70, 128, 44, 150, 10], [84, 70, 52, 44, 30, 10], [84, 146, 66, 196, 52, 248, 38, 252], [96, 146, 116, 196, 132, 246, 146, 250]] },
  kick: { head: [70, 40], torso: [76, 64, 92, 144], limbs: [[80, 74, 52, 100, 34, 92], [84, 72, 112, 92, 136, 84], [90, 142, 74, 196, 64, 250, 80, 256], [96, 140, 136, 158, 170, 138]] },
  stand: { head: [90, 34], torso: [90, 60, 90, 146], limbs: [[98, 70, 108, 112, 112, 150], [82, 70, 72, 112, 68, 150], [84, 146, 82, 200, 80, 256], [96, 146, 98, 200, 100, 256]] },
  dribble: { head: [100, 44], torso: [96, 70, 86, 148], limbs: [[102, 78, 124, 112, 138, 140], [90, 78, 70, 112, 62, 136], [84, 146, 64, 196, 56, 250, 72, 254], [92, 146, 116, 194, 120, 248, 136, 252]] },
};

export function drawAthlete(c: C, x: number, y: number, h: number, pose: Pose, color: string, opts: { outline?: string; ball?: 'basket' | 'soccer' } = {}) {
  const s = h / 270;
  const P = POSES[pose];
  c.save();
  c.translate(x - 90 * s, y - 270 * s);
  c.scale(s, s);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const draw = (col: string, extra: number) => {
    c.strokeStyle = col;
    c.fillStyle = col;
    c.beginPath();
    c.arc(P.head[0], P.head[1], 15 + extra / 2, 0, Math.PI * 2);
    c.fill();
    c.lineWidth = 30 + extra;
    c.beginPath();
    c.moveTo(P.torso[0], P.torso[1]);
    c.lineTo(P.torso[2], P.torso[3]);
    c.stroke();
    P.limbs.forEach((l, i) => {
      c.lineWidth = (i < 2 ? 12 : 19) + extra;
      c.beginPath();
      c.moveTo(l[0], l[1]);
      for (let k = 2; k < l.length; k += 2) c.lineTo(l[k], l[k + 1]);
      c.stroke();
    });
  };
  if (opts.outline) draw(opts.outline, 8);
  draw(color, 0);
  if (opts.ball) {
    const [bx, by] = pose === 'shoot' ? [118, -14] : pose === 'kick' ? [178, 150] : pose === 'dribble' ? [146, 210] : [160, 80];
    drawBall(c, bx, by, 16, opts.ball, color);
  }
  c.restore();
}

export function drawBall(c: C, x: number, y: number, r: number, kind: 'basket' | 'soccer', ink: string, fill?: string) {
  c.save();
  c.fillStyle = fill ?? (kind === 'basket' ? '#d9772e' : '#f6f0e2');
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = ink;
  c.lineWidth = Math.max(1.5, r * 0.12);
  c.stroke();
  c.beginPath();
  if (kind === 'basket') {
    c.moveTo(x - r, y);
    c.lineTo(x + r, y);
    c.moveTo(x, y - r);
    c.lineTo(x, y + r);
    c.moveTo(x - r * 0.7, y - r * 0.7);
    c.quadraticCurveTo(x, y, x - r * 0.7, y + r * 0.7);
    c.moveTo(x + r * 0.7, y - r * 0.7);
    c.quadraticCurveTo(x, y, x + r * 0.7, y + r * 0.7);
    c.stroke();
  } else {
    c.fillStyle = ink;
    const pent = (px: number, py: number, pr: number) => {
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        c.lineTo(px + Math.cos(a) * pr, py + Math.sin(a) * pr);
      }
      c.closePath();
      c.fill();
    };
    pent(x, y, r * 0.32);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
      pent(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82, r * 0.2);
    }
  }
  c.restore();
}

export function drawJersey(c: C, x: number, y: number, w: number, color: string, num: string, ink: string, numColor = '#f6f0e2') {
  const h = w * 1.05;
  c.save();
  c.translate(x - w / 2, y - h / 2);
  c.fillStyle = color;
  c.strokeStyle = ink;
  c.lineWidth = Math.max(2, w * 0.03);
  c.beginPath();
  c.moveTo(w * 0.3, 0);
  c.quadraticCurveTo(w * 0.5, w * 0.12, w * 0.7, 0);
  c.lineTo(w, w * 0.18);
  c.lineTo(w * 0.86, w * 0.4);
  c.lineTo(w * 0.78, w * 0.34);
  c.lineTo(w * 0.78, h);
  c.lineTo(w * 0.22, h);
  c.lineTo(w * 0.22, w * 0.34);
  c.lineTo(w * 0.14, w * 0.4);
  c.lineTo(0, w * 0.18);
  c.closePath();
  c.fill();
  c.stroke();
  text(c, num, w / 2, h * 0.6, FONT.display(w * 0.42), numColor);
  c.restore();
}

export function drawSneaker(c: C, x: number, y: number, w: number, color: string, ink: string) {
  c.save();
  c.translate(x, y);
  c.scale(w / 100, w / 100);
  c.fillStyle = color;
  c.strokeStyle = ink;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-50, 8);
  c.lineTo(-48, -22);
  c.quadraticCurveTo(-30, -30, -14, -22);
  c.quadraticCurveTo(10, -8, 40, -4);
  c.quadraticCurveTo(52, 0, 50, 12);
  c.lineTo(-50, 12);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#f6f0e2';
  c.fillRect(-50, 6, 100, 8);
  c.strokeRect(-50, 6, 100, 8);
  for (let i = 0; i < 4; i++) sketchLine(c, -26 + i * 9, -20 + i * 3, -18 + i * 9, -12 + i * 3, { width: 2, color: ink, wobble: 0.4, passes: 1 });
  c.restore();
}

export function drawTrophy(c: C, x: number, y: number, h: number, color: string, ink: string) {
  c.save();
  c.translate(x, y);
  const s = h / 100;
  c.scale(s, s);
  c.fillStyle = color;
  c.strokeStyle = ink;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-26, -50);
  c.lineTo(26, -50);
  c.quadraticCurveTo(26, 0, 6, 8);
  c.lineTo(6, 26);
  c.lineTo(20, 34);
  c.lineTo(20, 46);
  c.lineTo(-20, 46);
  c.lineTo(-20, 34);
  c.lineTo(-6, 26);
  c.lineTo(-6, 8);
  c.quadraticCurveTo(-26, 0, -26, -50);
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(-30, -32, 10, Math.PI * 0.5, Math.PI * 1.5);
  c.arc(30, -32, 10, Math.PI * 1.5, Math.PI * 0.5);
  c.stroke();
  c.restore();
}

/** A hand-drawn arrow with a loose head. */
export function drawArrow(c: C, x1: number, y1: number, x2: number, y2: number, color: string, width = 4) {
  sketchLine(c, x1, y1, x2, y2, { width, color, wobble: 3, overshoot: 0 });
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hl = width * 5;
  sketchLine(c, x2, y2, x2 - Math.cos(a - 0.5) * hl, y2 - Math.sin(a - 0.5) * hl, { width, color, wobble: 1.5 });
  sketchLine(c, x2, y2, x2 - Math.cos(a + 0.5) * hl, y2 - Math.sin(a + 0.5) * hl, { width, color, wobble: 1.5 });
}

export function drawHoop(c: C, x: number, y: number, s: number, ink: string) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  sketchRect(c, -30, -40, 60, 40, { color: ink, width: 3 });
  sketchRect(c, -12, -28, 24, 18, { color: ink, width: 2 });
  c.strokeStyle = '#d9772e';
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(0, 4, 14, 4, 0, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = ink;
  c.lineWidth = 1.5;
  for (let i = -12; i <= 12; i += 6) {
    c.beginPath();
    c.moveTo(i, 6);
    c.lineTo(i * 0.6, 26);
    c.stroke();
  }
  c.restore();
}

export { R as drawRng };

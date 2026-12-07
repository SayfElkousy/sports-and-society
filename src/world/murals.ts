/**
 * HERO MURALS — wall-sized paintings, each with a reason to be there. Seen from two blocks away they
 * celebrate; up close most of them say something else as well. Canvas painters, drawn for this project.
 * The walls now carry photographs (photoMurals.ts); these stand in if the photographs cannot be decoded.
 */
import { rng } from './rng';
import { FONT, text, wrap } from './draw';
import { athlete, ball, tone, SKINS, type Joints, type Look, type PoseName } from './figures';

type C = CanvasRenderingContext2D;
type Pt = [number, number];
const TAU = Math.PI * 2;

/* ------------------------------------------------------------------ paint helpers */

export const INKS = {
  night: '#16203a',
  navy: '#1f2f57',
  duke: '#0a4f9e',
  sky: '#6fb3d9',
  ice: '#cfe6ee',
  teal: '#1f8a83',
  green: '#2f7d4f',
  lime: '#b9d44a',
  sun: '#f2b62f',
  orange: '#e8742c',
  coral: '#ef5b46',
  red: '#c8342f',
  wine: '#6d1f3a',
  pink: '#f08bb0',
  violet: '#6b3fa0',
  lilac: '#b9a2e0',
  cream: '#f5ecd8',
  bone: '#e6dac0',
  ink: '#1b1714',
  slate: '#4b535d',
  fog: '#a9b1b5',
};
const K = INKS;

export const fillBg = (c: C, w: number, h: number, col: string) => {
  c.fillStyle = col;
  c.fillRect(0, 0, w, h);
};
export const poly = (c: C, pts: Pt[], col: string) => {
  c.fillStyle = col;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};
export const disc = (c: C, x: number, y: number, r: number, col: string) => {
  c.fillStyle = col;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
export const ring = (c: C, x: number, y: number, r: number, col: string, lw: number, a0 = 0, a1 = TAU) => {
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.beginPath();
  c.arc(x, y, r, a0, a1);
  c.stroke();
};
/** rays from a point: the sign-painter's sunburst */
export function burst(c: C, x: number, y: number, R: number, n: number, col: string, rot = 0) {
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU;
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, R, a, a + TAU / n / 2);
    c.closePath();
    c.fill();
  }
}
/** halftone dots fading along y */
export function halftone(c: C, x0: number, y0: number, w: number, h: number, s: number, col: string, up = true) {
  c.fillStyle = col;
  for (let j = 0; j * s < h; j++)
    for (let i = 0; i * s < w; i++) {
      const u = (j * s) / h;
      const r = s * 0.52 * (up ? u : 1 - u);
      if (r < 0.6) continue;
      c.beginPath();
      c.arc(x0 + i * s + (j % 2 ? s / 2 : 0), y0 + j * s, r, 0, TAU);
      c.fill();
    }
}
/** sign-painter lettering with an extruded drop side */
export function block(c: C, s: string, x: number, y: number, px: number, face: string, side: string, depth = px * 0.07, align: CanvasTextAlign = 'center', maxW?: number) {
  c.save();
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.font = FONT.display(px);
  if (maxW) {
    const m = c.measureText(s).width;
    if (m > maxW) c.font = FONT.display((px * maxW) / m);
  }
  c.fillStyle = side;
  for (let i = Math.ceil(depth); i > 0; i -= 1.5) c.fillText(s, x + i, y + i);
  c.fillStyle = face;
  c.fillText(s, x, y);
  c.restore();
}
const stencil = (c: C, s: string, x: number, y: number, px: number, col: string, align: CanvasTextAlign = 'left', rot = 0) => {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.font = FONT.mono(px);
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = col;
  c.fillText(s, 0, 0);
  c.restore();
};
export function star(c: C, x: number, y: number, r: number, col: string, n = 5, inner = 0.42, rot = -Math.PI / 2) {
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n;
    const q = i % 2 ? r * inner : r;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
  c.fill();
}
/** a tapering ribbon along points */
function ribbon(c: C, pts: Pt[], w0: number, w1: number, col: string) {
  c.strokeStyle = col;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const N = 60;
  const at = (t: number): Pt => {
    const f = t * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(f));
    const u = f - i;
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const q = (k: 0 | 1) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u * u * u);
    return [q(0), q(1)];
  };
  for (let i = 0; i < N; i++) {
    const a = at(i / N);
    const b = at((i + 1) / N);
    c.lineWidth = w0 + (w1 - w0) * (i / N);
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.stroke();
  }
}
/** rows of heads and shoulders */
export function crowd(c: C, x0: number, y0: number, w: number, h: number, size: number, cols: string[], seed = 5, arms = 0.2) {
  const r = rng(seed);
  for (let y = y0; y < y0 + h; y += size * 0.62)
    for (let x = x0 - size; x < x0 + w + size; x += size * 0.78) {
      const jx = x + r.range(-0.18, 0.18) * size;
      const jy = y + r.range(-0.12, 0.12) * size;
      const col = r.pick(cols);
      c.fillStyle = col;
      c.beginPath();
      c.arc(jx, jy, size * 0.2, 0, TAU);
      c.fill();
      c.beginPath();
      c.ellipse(jx, jy + size * 0.52, size * 0.36, size * 0.36, 0, Math.PI, TAU);
      c.fill();
      c.fillRect(jx - size * 0.36, jy + size * 0.5, size * 0.72, size * 0.3);
      if (r.chance(arms)) {
        c.strokeStyle = col;
        c.lineWidth = size * 0.14;
        c.lineCap = 'round';
        for (const s of [-1, 1]) {
          c.beginPath();
          c.moveTo(jx + s * size * 0.3, jy + size * 0.36);
          c.lineTo(jx + s * size * 0.42, jy - size * 0.34);
          c.stroke();
        }
      }
    }
}
function crack(c: C, x: number, y: number, len: number, ang: number, col: string, lw: number, r: ReturnType<typeof rng>, depth = 0) {
  let px = x;
  let py = y;
  let a = ang;
  c.strokeStyle = col;
  c.lineCap = 'round';
  const n = 9;
  for (let i = 0; i < n; i++) {
    a += r.range(-0.55, 0.55);
    const nx = px + (Math.cos(a) * len) / n;
    const ny = py + (Math.sin(a) * len) / n;
    c.lineWidth = lw * (1 - i / n) + 0.8;
    c.beginPath();
    c.moveTo(px, py);
    c.lineTo(nx, ny);
    c.stroke();
    if (depth < 2 && r.chance(0.28)) crack(c, nx, ny, len * 0.4, a + r.pick([-0.9, 0.9]), col, lw * 0.6, r, depth + 1);
    px = nx;
    py = ny;
  }
}
/** fabric-like wear so paint sits on masonry: roller streaks, chips and a soft dirt line */
export function wear(c: C, w: number, h: number, seed: number, k = 1) {
  const r = rng(seed * 131 + 7);
  for (let i = 0; i < 260 * k; i++) {
    c.fillStyle = r.chance(0.5) ? 'rgba(255,250,235,0.035)' : 'rgba(20,14,8,0.035)';
    c.fillRect(r.range(0, w), r.range(0, h), r.range(2, 8), r.range(30, 220));
  }
  for (let i = 0; i < 420 * k; i++) {
    c.fillStyle = `rgba(70,46,34,${r.range(0.12, 0.4)})`;
    const s = r.range(0.8, 3.2);
    c.fillRect(r.range(0, w), h * Math.pow(r.next(), 0.6), s * r.range(1, 2.4), s);
  }
  const g = c.createLinearGradient(0, h * 0.86, 0, h);
  g.addColorStop(0, 'rgba(30,22,16,0)');
  g.addColorStop(1, 'rgba(30,22,16,0.24)');
  c.fillStyle = g;
  c.fillRect(0, h * 0.86, w, h * 0.14);
}
const arrow = (c: C, a: Pt, b: Pt, col: string, lw: number) => {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(a[0], a[1]);
  c.lineTo(b[0], b[1]);
  c.stroke();
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(b[0], b[1]);
    c.lineTo(b[0] - Math.cos(ang + s * 0.5) * lw * 4.2, b[1] - Math.sin(ang + s * 0.5) * lw * 4.2);
    c.stroke();
  }
};
/** draw only inside a figure: re-traces the figure flat into a layer and composites */
function inside(c: C, w: number, h: number, mask: (m: C) => void, paint: (p: C) => void) {
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w);
  cv.height = Math.ceil(h);
  const p = cv.getContext('2d')!;
  mask(p);
  p.globalCompositeOperation = 'source-in';
  const cv2 = document.createElement('canvas');
  cv2.width = cv.width;
  cv2.height = cv.height;
  paint(cv2.getContext('2d')!);
  p.drawImage(cv2, 0, 0);
  c.drawImage(cv, 0, 0, w, h);
}
const mic = (c: C, x: number, y: number, s: number, rot: number, col: string, head: string) => {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.fillStyle = col;
  c.fillRect(-s * 0.12, 0, s * 0.24, s * 1.5);
  c.fillStyle = head;
  c.beginPath();
  c.ellipse(0, -s * 0.1, s * 0.3, s * 0.36, 0, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.35)';
  c.lineWidth = s * 0.04;
  for (const d of [-0.15, 0.05]) {
    c.beginPath();
    c.ellipse(0, s * d - s * 0.05, s * 0.28, s * 0.06, 0, 0, TAU);
    c.stroke();
  }
  c.restore();
};
const bubble = (c: C, x: number, y: number, w: number, h: number, col: string, s: string, ink: string, px: number, rot = 0, side = 1) => {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.fillStyle = col;
  const r = Math.min(h * 0.4, 18);
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, r);
  c.fill();
  c.beginPath();
  c.moveTo(side * w * 0.2, h / 2 - 1);
  c.lineTo(side * w * 0.34, h / 2 + h * 0.34);
  c.lineTo(side * w * 0.05, h / 2 - 1);
  c.fill();
  c.font = FONT.sans(px, 700);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = ink;
  wrap(c, s, FONT.sans(px, 700), w - px).forEach((l, i, a) => {
    c.font = FONT.sans(px, 700);
    c.fillText(l, 0, (i - (a.length - 1) / 2) * px * 1.15);
  });
  c.restore();
};

/* ------------------------------------------------------------------ the murals */

export interface Mural {
  /** shown on the map legend and in the notes; never as a museum label on the wall */
  title: string;
  paint: (c: C, w: number, h: number) => void;
}

export const MURALS: Record<string, Mural> = {
  /* C.B. Claiborne: a drive through a wall. Stone and grey on one side, a lit court on the other. */
  claiborne: {
    title: 'C.B. Claiborne, 35',
    paint(c, w, h) {
      fillBg(c, w, h, K.slate);
      const bx = w * 0.43;
      // the older institution: Gothic stone, drawn in cool greys
      for (let y = 0; y < h; y += h * 0.032)
        for (let x = -((y / (h * 0.032)) % 2) * w * 0.035; x < bx + 60; x += w * 0.07) {
          c.fillStyle = ['#555d66', '#4d555e', '#5f6770', '#586069'][Math.floor((x * 7 + y * 3) % 4 + 4) % 4];
          c.fillRect(x + 1.5, y + 1.5, w * 0.07 - 3, h * 0.032 - 3);
        }
      const arch = (x: number, y: number, aw: number, ah: number, col: string) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(x - aw / 2, y);
        c.lineTo(x - aw / 2, y - ah * 0.55);
        c.quadraticCurveTo(x - aw * 0.45, y - ah * 0.86, x, y - ah);
        c.quadraticCurveTo(x + aw * 0.45, y - ah * 0.86, x + aw / 2, y - ah * 0.55);
        c.lineTo(x + aw / 2, y);
        c.fill();
      };
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const x = w * (0.075 + i * 0.125);
          const y = h * (0.36 + j * 0.27);
          arch(x, y, w * 0.096, h * 0.23, '#7b838b');
          arch(x, y, w * 0.076, h * 0.205, '#2c333b');
          c.fillStyle = '#7b838b';
          c.fillRect(x - 2, y - h * 0.19, 4, h * 0.19);
        }
      // the bright court
      const g = c.createLinearGradient(bx, 0, w, h);
      g.addColorStop(0, '#0f5fb8');
      g.addColorStop(1, '#063a7a');
      poly(c, [[bx + w * 0.07, 0], [w, 0], [w, h], [bx - w * 0.09, h]], K.duke);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(bx + w * 0.07, 0);
      c.lineTo(w, 0);
      c.lineTo(w, h);
      c.lineTo(bx - w * 0.09, h);
      c.fill();
      c.save();
      c.beginPath();
      c.moveTo(bx + w * 0.07, 0);
      c.lineTo(w, 0);
      c.lineTo(w, h);
      c.lineTo(bx - w * 0.09, h);
      c.clip();
      burst(c, w * 0.84, h * 0.2, h * 1.2, 30, 'rgba(111,179,217,0.2)', 0.1);
      disc(c, w * 0.86, h * 0.34, w * 0.2, K.sun);
      poly(c, [[bx - w * 0.1, h], [bx - w * 0.06, h * 0.76], [w, h * 0.68], [w, h]], '#e8a35a');
      c.strokeStyle = K.cream;
      c.lineWidth = w * 0.012;
      c.beginPath();
      c.ellipse(w * 0.82, h * 0.86, w * 0.22, h * 0.07, -0.06, 0, TAU);
      c.stroke();
      c.beginPath();
      c.moveTo(bx - w * 0.08, h * 0.83);
      c.lineTo(w, h * 0.75);
      c.stroke();
      // the number, as large as a house
      c.globalAlpha = 0.95;
      block(c, '35', w * 0.74, h * 0.36, h * 0.36, K.cream, '#05264f', h * 0.018);
      c.globalAlpha = 1;
      c.restore();
      // the wall breaking where he comes through
      const r = rng(23);
      for (let i = 0; i < 46; i++) {
        const t = i / 45;
        const x = bx + w * (0.07 - 0.16 * t) + r.range(-0.035, 0.035) * w;
        const s = r.range(0.012, 0.04) * w;
        const y = h * t;
        poly(c, [[x, y], [x + s, y + r.range(-0.3, 0.3) * s], [x + s * 0.8, y + s], [x - s * 0.2, y + s * 0.8]], r.pick(['#7b838b', '#5f6770', '#8d959c', '#4d555e']));
      }
      for (let i = 0; i < 26; i++) {
        const a = r.range(-0.9, 0.9);
        const d = r.range(0.08, 0.26) * w;
        const s = r.range(0.006, 0.022) * w;
        poly(c, [[bx + Math.cos(a) * d, h * 0.55 + Math.sin(a) * d], [bx + Math.cos(a) * d + s, h * 0.55 + Math.sin(a) * d + s * 0.2], [bx + Math.cos(a) * d + s * 0.6, h * 0.55 + Math.sin(a) * d + s]], '#9aa2a9');
      }
      // the player: half in grey, half in colour
      const look: Look = { skin: '#6b4331', top: '#f5f1e6', trim: K.duke, shorts: '#f5f1e6', stripes: K.duke, num: '35', hairStyle: 'short', shoe: '#f5f1e6', sock: '#f5f1e6', outline: 'rgba(8,24,48,0.9)', outlineW: 0.02 };
      const px = bx - w * 0.01;
      const py = h * 0.93;
      const ph = h * 0.64;
      const j = athlete(c, px, py, ph, 'drive', look);
      ball(c, j.wrN[0] + w * 0.035, j.wrN[1] + h * 0.035, h * 0.034);
      inside(c, w, h, (m) => {
        m.save();
        m.beginPath();
        m.moveTo(0, 0);
        m.lineTo(bx + w * 0.0, 0);
        m.lineTo(bx - w * 0.06, h);
        m.lineTo(0, h);
        m.clip();
        athlete(m, px, py, ph, 'drive', { ...look, flat: '#000', outline: undefined });
        m.restore();
      }, (p) => {
        p.fillStyle = 'rgba(70,80,90,0.62)';
        p.fillRect(0, 0, w, h);
      });
      block(c, 'C.B. CLAIBORNE', w * 0.745, h * 0.085, h * 0.085, K.cream, '#05264f', h * 0.006, 'center', w * 0.46);
      stencil(c, '1966 – 1969', w * 0.745, h * 0.14, h * 0.024, K.ice, 'center');
      // small things: a key, a closed door, and a hand-lettered line of chalk dates on the stone side
      stencil(c, '1965', w * 0.03, h * 0.955, h * 0.02, '#c9d0d6');
      stencil(c, '1969', w * 0.12, h * 0.975, h * 0.02, '#c9d0d6', 'left', -0.05);
      wear(c, w, h, 23);
    },
  },

  /* Rising over Chilo's: a hero from the square, a spreadsheet from the sidewalk. */
  ascend: {
    title: 'Ascend',
    paint(c, w, h) {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#ef5b46');
      g.addColorStop(0.55, '#f2a03a');
      g.addColorStop(1, '#f6d27a');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      burst(c, w * 0.5, h * 0.36, h, 24, 'rgba(255,240,205,0.22)');
      disc(c, w * 0.5, h * 0.36, w * 0.4, K.cream);
      halftone(c, 0, h * 0.62, w, h * 0.38, w * 0.03, 'rgba(109,31,58,0.55)');
      const look: Look = { skin: '#5b3a29', top: K.teal, trim: K.sun, shorts: K.teal, stripes: K.sun, num: '1', hairStyle: 'afro', shoe: K.cream, sock: K.cream, outline: K.night, outlineW: 0.022 };
      const j = athlete(c, w * 0.4, h * 0.96, h * 0.84, 'dunk', look);
      ball(c, j.wrN[0] + w * 0.01, j.wrN[1] - h * 0.045, w * 0.075);
      // up close: measurements stencilled across the body
      inside(c, w, h, (m) => void athlete(m, w * 0.4, h * 0.96, h * 0.84, 'dunk', { ...look, flat: '#000', outline: undefined }), (p) => {
        const s = ['VERT 41.5', 'LOAD 87%', 'WINGSPAN 6′11″', 'VALUE $2.4M', 'HR 178', 'GRADE A−', 'EFF 24.1', 'RISK 0.31', 'AGE 22', 'BURST 94'];
        for (let i = 0; i < 62; i++) stencil(p, s[i % s.length], (i % 4) * w * 0.27 + (Math.floor(i / 4) % 2) * w * 0.1 - w * 0.06, Math.floor(i / 4) * h * 0.062 + h * 0.05, w * 0.026, 'rgba(255,246,225,0.62)', 'left', -0.06);
      });
      block(c, 'RISE', w * 0.5, h * 0.93, w * 0.26, K.cream, K.wine, w * 0.016);
      wear(c, w, h, 4);
    },
  },

  /* The visual thesis of the city: the two halves meet at centre court. */
  thesis: {
    title: 'Love the game / Question the system',
    paint(c, w, h) {
      const m = w / 2;
      fillBg(c, m, h, K.sun);
      c.fillStyle = K.night;
      c.fillRect(m, 0, m, h);
      c.save();
      c.beginPath();
      c.rect(0, 0, m, h);
      c.clip();
      burst(c, m * 0.5, h * 0.5, w, 22, 'rgba(255,244,214,0.35)');
      c.restore();
      // right: a blueprint grid
      c.strokeStyle = 'rgba(111,179,217,0.16)';
      c.lineWidth = 2;
      for (let x = m; x < w; x += w * 0.025) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
      }
      for (let y = 0; y < h; y += w * 0.025) {
        c.beginPath();
        c.moveTo(m, y);
        c.lineTo(w, y);
        c.stroke();
      }
      // the floor, shared
      poly(c, [[0, h * 0.8], [m, h * 0.74], [m, h], [0, h]], K.coral);
      poly(c, [[m, h * 0.74], [w, h * 0.8], [w, h], [m, h]], '#2c3a63');
      c.strokeStyle = K.cream;
      c.lineWidth = w * 0.007;
      c.beginPath();
      c.ellipse(m, h * 0.88, w * 0.15, h * 0.085, 0, 0, TAU);
      c.stroke();
      c.beginPath();
      c.moveTo(m, h * 0.74);
      c.lineTo(m, h);
      c.stroke();
      // left: what people love
      crowd(c, 0, h * 0.56, m, h * 0.2, w * 0.035, [K.wine, K.red, '#8c3f1f', K.orange, K.violet], 9, 0.4);
      const A = (x: number, y: number, s: number, p: PoseName, l: Look, flip = false) => athlete(c, x * w, y * h, s * h, p, { outline: 'rgba(40,20,10,0.85)', outlineW: 0.02, ...l }, { flip });
      A(0.27, 0.9, 0.42, 'cheer', { skin: '#d9ae88', top: K.red, shorts: K.night, leg: 1, hairStyle: 'pony', num: '7' });
      A(0.35, 0.92, 0.43, 'cheer', { skin: '#5b3a29', top: K.duke, shorts: K.slate, leg: 1, hairStyle: 'fade', num: '10' }, true);
      A(0.185, 0.95, 0.44, 'teach', { skin: '#7a4b32', top: K.cream, shorts: K.slate, leg: 1, sleeve: 0.5, hairStyle: 'cap', hair: K.red }, true);
      const kid = A(0.075, 0.96, 0.3, 'jumper', { skin: '#8f5d3f', top: K.teal, shorts: K.night, hairStyle: 'braids' });
      ball(c, kid.wrN[0] + 8, kid.wrN[1] - h * 0.04, h * 0.032);
      // a hot dog, a speaker, a scoreboard
      c.fillStyle = K.ink;
      c.fillRect(w * 0.345, h * 0.2, w * 0.135, h * 0.13);
      text(c, 'HOME 88', w * 0.4125, h * 0.24, FONT.mono(h * 0.036), K.sun);
      text(c, 'AWAY 88', w * 0.4125, h * 0.29, FONT.mono(h * 0.036), K.cream);
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(w * (0.05 + i * 0.07), h * (0.34 + (i % 2) * 0.05));
        c.rotate(-0.2 + i * 0.12);
        c.font = FONT.display(h * 0.07);
        c.fillStyle = K.wine;
        c.fillText('♪', 0, 0);
        c.restore();
      }
      c.fillStyle = K.ink;
      c.beginPath();
      c.roundRect(w * 0.385, h * 0.6, w * 0.06, h * 0.22, 6);
      c.fill();
      disc(c, w * 0.415, h * 0.75, w * 0.021, K.slate);
      disc(c, w * 0.415, h * 0.75, w * 0.01, K.ink);
      disc(c, w * 0.415, h * 0.65, w * 0.013, K.slate);
      // right: what deserves a question
      // a contract unrolling
      poly(c, [[w * 0.56, h * 0.28], [w * 0.69, h * 0.24], [w * 0.71, h * 0.62], [w * 0.58, h * 0.66]], K.cream);
      for (let i = 0; i < 8; i++) {
        c.strokeStyle = i === 5 ? K.red : '#8a8171';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(w * (0.575 + i * 0.002), h * (0.33 + i * 0.037));
        c.lineTo(w * (0.68 + i * 0.001 - (i % 3) * 0.015), h * (0.302 + i * 0.037));
        c.stroke();
      }
      text(c, 'X ________', w * 0.63, h * 0.605, FONT.mono(h * 0.03), K.red);
      // a camera
      c.save();
      c.translate(w * 0.93, h * 0.22);
      c.rotate(0.35);
      c.fillStyle = K.fog;
      c.fillRect(-w * 0.06, -h * 0.04, w * 0.1, h * 0.085);
      disc(c, -w * 0.065, 0, h * 0.034, K.slate);
      disc(c, -w * 0.065, 0, h * 0.018, K.coral);
      c.restore();
      poly(c, [[w * 0.873, h * 0.25], [w * 0.73, h * 0.7], [w * 0.83, h * 0.76]], 'rgba(239,91,70,0.25)');
      const runner = A(0.79, 0.94, 0.52, 'stride', { skin: '#a9734f', top: K.ice, shorts: K.teal, hairStyle: 'bun', outline: 'rgba(8,12,30,0.9)' });
      // tape on the knee and ankle
      c.strokeStyle = K.cream;
      c.lineWidth = h * 0.016;
      for (const q of [runner.knN, runner.anF]) for (const d of [-0.016, 0.004, 0.024]) {
        c.beginPath();
        c.moveTo(q[0] - h * 0.034, q[1] + d * h);
        c.lineTo(q[0] + h * 0.034, q[1] + d * h + h * 0.006);
        c.stroke();
      }
      // odds and money
      text(c, '+150', w * 0.9, h * 0.5, FONT.mono(h * 0.06), K.lime);
      text(c, '−220', w * 0.93, h * 0.58, FONT.mono(h * 0.06), K.coral);
      // a protest sign and a microphone
      c.fillStyle = '#b48a5e';
      c.fillRect(w * 0.637, h * 0.7, w * 0.007, h * 0.26);
      c.save();
      c.translate(w * 0.64, h * 0.78);
      c.rotate(-0.07);
      c.fillStyle = K.coral;
      c.fillRect(-w * 0.042, -h * 0.09, w * 0.084, h * 0.15);
      text(c, 'WHO', 0, -h * 0.05, FONT.display(h * 0.056), K.cream);
      text(c, 'PAYS?', 0, h * 0.012, FONT.display(h * 0.056), K.cream);
      c.restore();
      mic(c, w * 0.94, h * 0.8, h * 0.1, -0.4, K.fog, K.slate);
      // the ball in the air over centre court belongs to both
      ball(c, m, h * 0.6, h * 0.075);
      ring(c, m, h * 0.6, h * 0.1, K.cream, 4);
      const a = athlete(c, m - w * 0.055, h * 0.97, h * 0.42, 'layup', { skin: '#6b4331', top: K.coral, shorts: K.coral, hairStyle: 'fade', outline: K.ink, outlineW: 0.022 });
      void a;
      athlete(c, m + w * 0.055, h * 0.97, h * 0.42, 'layup', { skin: '#c08c63', top: K.sky, shorts: K.sky, hairStyle: 'pony', outline: K.ink, outlineW: 0.022 }, { flip: true });
      block(c, 'LOVE THE GAME', m * 0.5, h * 0.1, h * 0.15, K.wine, '#fff0c8', h * 0.006, 'center', m * 0.86);
      block(c, 'QUESTION THE SYSTEM', m * 1.5, h * 0.1, h * 0.12, K.cream, '#0a0f20', h * 0.008, 'center', m * 0.9);
      wear(c, w, h, 41);
    },
  },

  /* Manny Pacquiao: fist → athlete → migration → community → identity. */
  pacquiao: {
    title: 'Transnational fist',
    paint(c, w, h) {
      // an ocean with a city on either shore
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#f2b62f');
      g.addColorStop(0.3, '#ef7a3c');
      g.addColorStop(0.5, '#0f4f7d');
      g.addColorStop(1, '#0b2a52');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // an eight-rayed sun behind him
      c.save();
      c.translate(w * 0.5, h * 0.3);
      for (let i = 0; i < 8; i++) {
        c.rotate(TAU / 8);
        poly(c, [[-w * 0.05, -w * 0.3], [0, -w * 0.62], [w * 0.05, -w * 0.3]], '#ffe08a');
        poly(c, [[-w * 0.1, -w * 0.28], [-w * 0.085, -w * 0.5], [-w * 0.06, -w * 0.28]], '#ffe08a');
        poly(c, [[w * 0.06, -w * 0.28], [w * 0.085, -w * 0.5], [w * 0.1, -w * 0.28]], '#ffe08a');
      }
      c.restore();
      disc(c, w * 0.5, h * 0.3, w * 0.3, K.cream);
      // waves
      for (let r = 0; r < 7; r++) {
        c.strokeStyle = r % 2 ? 'rgba(207,230,238,0.5)' : 'rgba(111,179,217,0.6)';
        c.lineWidth = w * 0.012;
        c.beginPath();
        for (let x = -20; x <= w + 20; x += 6) c.lineTo(x, h * (0.52 + r * 0.022) + Math.sin(x * 0.03 + r * 1.3) * h * 0.005);
        c.stroke();
      }
      // street grids of two cities
      const grid = (x0: number, x1: number, y0: number, y1: number, col: string, tilt: number) => {
        c.save();
        c.beginPath();
        c.rect(x0, y0, x1 - x0, y1 - y0);
        c.clip();
        c.strokeStyle = col;
        c.lineWidth = w * 0.006;
        for (let i = -10; i < 20; i++) {
          c.beginPath();
          c.moveTo(x0 + i * w * 0.05, y0);
          c.lineTo(x0 + i * w * 0.05 + tilt * (y1 - y0), y1);
          c.stroke();
          c.beginPath();
          c.moveTo(x0, y0 + i * h * 0.024);
          c.lineTo(x1, y0 + i * h * 0.024 + tilt * w * 0.03);
          c.stroke();
        }
        c.restore();
      };
      poly(c, [[0, h * 0.5], [w * 0.28, h * 0.53], [w * 0.2, h * 0.69], [0, h * 0.72]], '#15633f');
      grid(0, w * 0.24, h * 0.52, h * 0.7, 'rgba(245,236,216,0.5)', 0.2);
      poly(c, [[w, h * 0.5], [w * 0.74, h * 0.53], [w * 0.8, h * 0.69], [w, h * 0.72]], '#7b2d26');
      grid(w * 0.78, w, h * 0.52, h * 0.7, 'rgba(245,236,216,0.5)', -0.2);
      // ring ropes, three of them, in red, white and blue
      const crowdTop = h * 0.83;
      crowd(c, 0, crowdTop, w, h * 0.2, w * 0.062, ['#0a1a36', '#132a4f', '#1d3a66', '#0f2244', '#2a1a2c'], 88, 0.45);
      // the fighter
      const look: Look = { skin: '#a9734f', top: '#a9734f', shorts: K.cream, stripes: K.red, hairStyle: 'short', glove: K.red, shoe: K.cream, sock: K.cream, outline: '#0b1730', outlineW: 0.018, sleeve: 0 };
      // routes leave the far glove first, so they pass behind him
      const P = (x: number, y: number): Pt => [x * w, y * h];
      const routes: [Pt[], string][] = [
        [[P(0.84, 0.335), P(0.95, 0.44), P(0.86, 0.55), P(0.6, 0.6), P(0.3, 0.585), P(0.12, 0.6)], '#ffe08a'],
        [[P(0.84, 0.335), P(1.02, 0.5), P(0.9, 0.62), P(0.55, 0.66), P(0.16, 0.65)], K.coral],
        [[P(0.84, 0.335), P(0.9, 0.2), P(0.6, 0.06), P(0.2, 0.12), P(-0.02, 0.25)], K.sky],
      ];
      for (const [pts, col] of routes) ribbon(c, pts, w * 0.02, w * 0.008, col);
      const j = athlete(c, w * 0.31, h * 0.86, h * 0.6, 'punch', look);
      const glove = j.wrN;
      for (const [pts, col] of routes) {
        const q = [glove, pts[1], pts[2]] as Pt[];
        ribbon(c, [glove, [(glove[0] + pts[1][0]) / 2, (glove[1] + pts[1][1]) / 2], q[1]], w * 0.024, w * 0.018, col);
        c.setLineDash([]);
      }
      disc(c, glove[0] + w * 0.02, glove[1], w * 0.082, K.red);
      disc(c, glove[0] + w * 0.028, glove[1] - w * 0.02, w * 0.052, '#e2574a');
      for (let i = 0; i < 3; i++) {
        const y = h * (0.72 + i * 0.04);
        ribbon(c, [[-10, y], [w * 0.3, y + h * 0.008], [w * 0.7, y + h * 0.008], [w + 10, y]], w * 0.02, w * 0.02, [K.red, K.cream, '#1f5fb0'][i]);
      }
      // ports of call, arrows, a bell, a ticket stub
      const pin = (x: number, y: number, s: string, al: CanvasTextAlign) => {
        disc(c, x * w, y * h, w * 0.016, K.cream);
        disc(c, x * w, y * h, w * 0.008, K.red);
        stencil(c, s, x * w + (al === 'left' ? 1 : -1) * w * 0.026, y * h, w * 0.023, K.cream, al);
      };
      pin(0.035, 0.63, 'GENERAL SANTOS', 'left');
      pin(0.05, 0.56, 'MANILA', 'left');
      pin(0.9, 0.58, 'LOS ANGELES', 'right');
      pin(0.93, 0.635, 'LAS VEGAS', 'right');
      arrow(c, P(0.36, 0.565), P(0.55, 0.56), K.cream, w * 0.007);
      arrow(c, P(0.6, 0.64), P(0.42, 0.645), K.cream, w * 0.007);
      c.save();
      c.translate(w * 0.84, h * 0.9);
      c.rotate(-0.14);
      c.fillStyle = K.bone;
      c.fillRect(-w * 0.13, -h * 0.026, w * 0.26, h * 0.052);
      c.fillStyle = '#0b1730';
      for (let i = 0; i < 6; i++) disc(c, w * 0.08, -h * 0.02 + i * h * 0.008, w * 0.004, '#0b1730');
      text(c, 'RINGSIDE', -w * 0.02, -h * 0.008, FONT.display(w * 0.05), K.red);
      text(c, 'ADMIT A COMMUNITY', -w * 0.02, h * 0.014, FONT.mono(w * 0.018), '#0b1730');
      c.restore();
      // bell
      c.fillStyle = K.sun;
      c.beginPath();
      c.arc(w * 0.12, h * 0.9, w * 0.06, Math.PI, 0);
      c.fill();
      c.fillRect(w * 0.052, h * 0.9, w * 0.136, h * 0.008);
      disc(c, w * 0.12, h * 0.914, w * 0.015, K.ink);
      block(c, 'PACQUIAO', w * 0.5, h * 0.965, w * 0.15, K.cream, '#05122a', w * 0.01, 'center', w * 0.9);
      wear(c, w, h, 8);
    },
  },

  /* The other side of the same building: the routes arrive. */
  'pacquiao-west': {
    title: 'Where the routes land',
    paint(c, w, h) {
      fillBg(c, w, h, '#0b2a52');
      burst(c, w, h * 0.1, h * 1.4, 26, 'rgba(242,182,47,0.16)');
      const P = (x: number, y: number): Pt => [x * w, y * h];
      crowd(c, 0, h * 0.58, w, h * 0.5, w * 0.1, ['#f2b62f', '#ef5b46', '#f5ecd8', '#6fb3d9', '#c8342f', '#e8742c'], 12, 0.5);
      for (const [pts, col] of [
        [[P(1.05, 0.12), P(0.7, 0.2), P(0.4, 0.12), P(0.18, 0.42), P(0.2, 0.62)], '#ffe08a'],
        [[P(1.05, 0.2), P(0.75, 0.32), P(0.55, 0.26), P(0.5, 0.5), P(0.52, 0.64)], K.coral],
        [[P(1.05, 0.28), P(0.86, 0.4), P(0.78, 0.36), P(0.84, 0.54), P(0.82, 0.64)], K.sky],
      ] as [Pt[], string][]) {
        ribbon(c, pts, w * 0.012, w * 0.034, col);
        const e = pts[pts.length - 1];
        disc(c, e[0], e[1], w * 0.045, col);
        disc(c, e[0], e[1], w * 0.02, '#0b2a52');
      }
      // gloves hung from a nail: the first thing carried home
      for (const [x, y, rot] of [[0.2, 0.2, -0.2], [0.31, 0.22, 0.25]] as const) {
        c.save();
        c.translate(x * w, y * h);
        c.rotate(rot);
        c.fillStyle = K.red;
        c.beginPath();
        c.ellipse(0, w * 0.05, w * 0.062, w * 0.08, 0, 0, TAU);
        c.fill();
        c.fillRect(-w * 0.042, -w * 0.06, w * 0.084, w * 0.09);
        c.fillStyle = K.cream;
        c.fillRect(-w * 0.045, -w * 0.075, w * 0.09, w * 0.028);
        c.restore();
      }
      c.strokeStyle = K.cream;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(w * 0.2, h * 0.165);
      c.lineTo(w * 0.26, h * 0.09);
      c.lineTo(w * 0.31, h * 0.19);
      c.stroke();
      block(c, 'HOME CORNERS', w * 0.5, h * 0.5, w * 0.15, K.cream, '#05122a', w * 0.01, 'center', w * 0.88);
      wear(c, w, h, 81);
    },
  },

  /* Simone Biles: the frame fractures, the person does not. */
  biles: {
    title: 'Greatness ≠ invulnerability',
    paint(c, w, h) {
      const g = c.createRadialGradient(w * 0.5, h * 0.45, 10, w * 0.5, h * 0.45, h * 0.8);
      g.addColorStop(0, '#7c3f9e');
      g.addColorStop(0.6, '#3a1f66');
      g.addColorStop(1, '#1a1140');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const r = rng(64);
      for (let i = 0; i < 70; i++) star(c, r.range(0, w), r.range(0, h), r.range(2, 9), r.pick(['#fff3c4', '#ffd66a', '#e6d6ff']), 4, 0.25);
      // camera flashes from the stands
      crowd(c, 0, h * 0.86, w, h * 0.16, w * 0.05, ['#120b2e', '#1b1140', '#24164f'], 33, 0.2);
      for (let i = 0; i < 16; i++) star(c, r.range(0, w), h * r.range(0.86, 0.97), r.range(6, 15), '#fff', 4, 0.18, r.next());
      // ribbons that trace a full rotation
      const cx = w * 0.5;
      const cy = h * 0.47;
      for (const [R0, col, lw, off] of [[0.36, K.sun, 0.03, 0.2], [0.41, K.coral, 0.022, 0.9], [0.31, K.sky, 0.018, 2.1]] as const) {
        c.strokeStyle = col;
        c.lineCap = 'round';
        for (let i = 0; i < 90; i++) {
          const t = i / 90;
          const a = off + t * TAU * 1.35;
          const R = w * R0 * (0.62 + 0.5 * t);
          c.lineWidth = w * lw * (0.25 + t);
          c.beginPath();
          c.arc(cx, cy + Math.sin(t * 5) * h * 0.02, R, a, a + 0.12);
          c.stroke();
        }
      }
      // the frame of scores around her
      const fx0 = w * 0.09;
      const fy0 = h * 0.1;
      const fw = w * 0.82;
      const fh = h * 0.7;
      c.strokeStyle = '#e8d9ff';
      c.lineWidth = w * 0.026;
      c.strokeRect(fx0, fy0, fw, fh);
      const sc = ['9.8', '15.4', '6.8', '10', '16.1', '−0.1', '14.9', '9.9', '1ST', '15.7'];
      for (let i = 0; i < 11; i++) {
        stencil(c, sc[i % 10], fx0 + (fw * (i + 0.5)) / 11, fy0 + w * 0.045, w * 0.03, '#cdb8f2', 'center');
        stencil(c, sc[(i + 4) % 10], fx0 + (fw * (i + 0.5)) / 11, fy0 + fh - w * 0.045, w * 0.03, '#cdb8f2', 'center');
      }
      for (let i = 0; i < 9; i++) {
        stencil(c, sc[(i + 2) % 10], fx0 + w * 0.05, fy0 + (fh * (i + 0.7)) / 9.4, w * 0.026, '#cdb8f2', 'center', -Math.PI / 2);
        stencil(c, sc[(i + 6) % 10], fx0 + fw - w * 0.05, fy0 + (fh * (i + 0.7)) / 9.4, w * 0.026, '#cdb8f2', 'center', Math.PI / 2);
      }
      // it is the frame that cracks
      const cr = rng(2021);
      for (const [x, y, a] of [[fx0, fy0 + fh * 0.28, 2.7], [fx0 + fw, fy0 + fh * 0.2, 0.3], [fx0 + fw * 0.24, fy0, -1.9], [fx0 + fw * 0.8, fy0 + fh, 1.2], [fx0 + fw, fy0 + fh * 0.72, 0.1], [fx0, fy0 + fh * 0.82, 3.4]] as const) {
        crack(c, x, y, w * 0.16, a, '#1a1140', w * 0.014, cr);
        c.save();
        c.translate(x, y);
        c.rotate(a);
        poly(c, [[-w * 0.03, -w * 0.03], [w * 0.01, -w * 0.006], [w * 0.032, w * 0.03], [-w * 0.012, w * 0.022]], '#2a1650');
        c.restore();
        c.save();
        c.translate(x + Math.cos(a) * w * 0.05, y + Math.sin(a) * w * 0.05);
        c.rotate(a + 0.6);
        c.fillStyle = '#e8d9ff';
        c.fillRect(-w * 0.018, -w * 0.011, w * 0.045, w * 0.022);
        c.restore();
      }
      // her: whole, bigger than the frame, mid-split
      athlete(c, cx - w * 0.01, cy + h * 0.06, h * 0.64, 'split', { skin: '#6b4331', top: K.coral, trim: K.sun, shorts: K.coral, shoe: '#6b4331', hairStyle: 'bun', sleeve: 1, outline: '#140a30', outlineW: 0.02 }, { anchor: 'pelvis', rot: -12 });
      for (let i = 0; i < 5; i++) star(c, w * (0.16 + i * 0.17), h * 0.055, w * 0.026, K.sun);
      block(c, 'GREATNESS ≠', w * 0.5, h * 0.865, w * 0.12, K.sun, '#140a30', w * 0.008, 'center', w * 0.9);
      block(c, 'INVULNERABILITY', w * 0.5, h * 0.945, w * 0.115, K.cream, '#140a30', w * 0.008, 'center', w * 0.9);
      wear(c, w, h, 19);
    },
  },

  /* Outside the gym: rules drawn as boxes, bodies that do not fit them. */
  uniforms: {
    title: 'Who decides?',
    paint(c, w, h) {
      fillBg(c, w, h, '#f0d9c0');
      halftone(c, 0, 0, w, h * 0.5, w * 0.025, 'rgba(239,91,70,0.18)', false);
      poly(c, [[0, h * 0.72], [w, h * 0.66], [w, h], [0, h]], K.teal);
      const A = (x: number, s: number, p: PoseName, l: Look, flip = false) => athlete(c, w * x, h * 0.83, h * s, p, { outline: '#2a1a14', outlineW: 0.018, ...l }, { flip });
      A(0.14, 0.5, 'sprint', { skin: '#a9734f', top: K.duke, shorts: K.night, hairStyle: 'hijab', hair: K.night, sleeve: 1, leg: 1, shoe: K.coral });
      A(0.34, 0.5, 'serve', { skin: '#5b3a29', top: K.ink, shorts: K.ink, hairStyle: 'braids', sleeve: 1, leg: 1, shoe: K.cream });
      A(0.53, 0.48, 'header', { skin: '#d9ae88', top: K.coral, shorts: K.cream, hairStyle: 'pony', sleeve: 0.45, sock: K.coral });
      A(0.71, 0.5, 'jumper', { skin: '#7a4b32', top: K.violet, shorts: K.violet, hairStyle: 'bun', leg: 0.35, sleeve: 0.2, band: K.sun });
      A(0.89, 0.5, 'beam', { skin: '#8f5d3f', top: K.sun, shorts: K.sun, hairStyle: 'short', sleeve: 1, leg: 1 });
      // regulation outlines: dashed boxes with measurements, each one missing the body
      const spec = (x: number, y: number, bw: number, bh: number, s: string) => {
        c.save();
        c.setLineDash([w * 0.016, w * 0.011]);
        c.strokeStyle = K.red;
        c.lineWidth = w * 0.007;
        c.strokeRect(x * w, y * h, bw * w, bh * h);
        c.restore();
        stencil(c, s, (x + bw) * w, y * h - h * 0.013, w * 0.021, K.red, 'right');
      };
      spec(0.08, 0.33, 0.11, 0.1, 'HEAD: UNCOVERED');
      spec(0.28, 0.44, 0.1, 0.26, 'LEG ≤ 8 CM');
      spec(0.47, 0.46, 0.1, 0.22, 'SHIRT: FITTED');
      spec(0.65, 0.6, 0.11, 0.13, 'SHORT ≥ 12 CM');
      spec(0.84, 0.4, 0.09, 0.34, 'SLEEVE 10 CM');
      block(c, 'WHO GETS TO DECIDE', w * 0.5, h * 0.1, w * 0.1, K.wine, '#f7eeda', w * 0.005, 'center', w * 0.9);
      block(c, 'WHAT AN ATHLETE WEARS?', w * 0.5, h * 0.2, w * 0.1, K.wine, '#f7eeda', w * 0.005, 'center', w * 0.9);
      // the tape measure that runs the length of the wall, and stops
      c.fillStyle = K.sun;
      c.fillRect(0, h * 0.93, w * 0.86, h * 0.034);
      for (let i = 0; i < 60; i++) {
        c.fillStyle = K.ink;
        c.fillRect(i * w * 0.0143, h * 0.93, 2, h * (i % 5 ? 0.012 : 0.022));
      }
      poly(c, [[w * 0.86, h * 0.93], [w * 0.885, h * 0.94], [w * 0.872, h * 0.95], [w * 0.89, h * 0.964], [w * 0.86, h * 0.964]], K.sun);
      wear(c, w, h, 15);
    },
  },

  /* Allen Iverson: the path of a crossover, and everything that gathered around it. */
  iverson: {
    title: 'Crossover',
    paint(c, w, h) {
      fillBg(c, w, h, K.ink);
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#2a1a5e');
      g.addColorStop(1, '#8e1f2f');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      // the crossover itself: a ball path cutting hard left to right
      const path: Pt[] = [[w * 0.02, h * 0.3], [w * 0.2, h * 0.78], [w * 0.36, h * 0.42], [w * 0.52, h * 0.86], [w * 0.76, h * 0.4], [w * 1.0, h * 0.08]];
      ribbon(c, path, w * 0.012, w * 0.09, K.sun);
      ribbon(c, path.map(([x, y]) => [x + w * 0.02, y + h * 0.02] as Pt), w * 0.008, w * 0.04, K.orange);
      // earlier positions of the same body
      for (let i = 0; i < 4; i++) athlete(c, w * (0.13 + i * 0.1), h * 0.93, h * 0.66, i % 2 ? 'drive' : 'crossover', { flat: `rgba(185,162,224,${0.12 + i * 0.07})` }, { flip: i % 2 === 1 });
      const j = athlete(c, w * 0.58, h * 0.93, h * 0.7, 'crossover', { skin: '#7a4b32', top: K.cream, trim: K.red, shorts: K.cream, stripes: K.red, num: '3', hairStyle: 'braids', band: K.red, sleeve: 0, shoe: K.cream, outline: '#0d0a1c', outlineW: 0.02 });
      // the arm sleeve
      c.strokeStyle = K.ink;
      c.lineCap = 'round';
      c.lineWidth = h * 0.03;
      c.beginPath();
      c.moveTo(j.elF[0], j.elF[1]);
      c.lineTo(j.wrF[0], j.wrF[1]);
      c.stroke();
      ball(c, j.wrN[0] + w * 0.02, j.wrN[1] + h * 0.05, h * 0.045);
      // microphones crowd in from the right; the word that replaced a season
      const r = rng(3);
      for (let i = 0; i < 9; i++) mic(c, w * r.range(0.82, 1.02), h * (0.16 + i * 0.09), h * 0.07, -1.35 + r.range(-0.3, 0.3), K.slate, i % 3 ? K.fog : K.coral);
      for (let i = 0; i < 26; i++) stencil(c, 'practice', w * 0.63 + (i % 4) * w * 0.1 + (Math.floor(i / 4) % 2) * w * 0.04, h * (0.04 + Math.floor(i / 4) * 0.035), w * 0.02, `rgba(245,236,216,${0.2 + (i % 5) * 0.1})`);
      block(c, 'CROSS', w * 0.26, h * 0.13, h * 0.2, K.cream, '#0d0a1c', h * 0.011);
      block(c, 'OVER', w * 0.22, h * 0.31, h * 0.2, K.sun, '#0d0a1c', h * 0.011);
      wear(c, w, h, 3);
    },
  },

  /* Caitlin Clark: long arcs under a hot light, and the cloud of things said about them. */
  clark: {
    title: 'From the logo',
    paint(c, w, h) {
      fillBg(c, w, h, '#14264a');
      poly(c, [[w * 0.62, 0], [w * 0.86, 0], [w * 0.62, h * 0.96], [w * 0.02, h * 0.96]], 'rgba(255,238,180,0.16)');
      poly(c, [[w * 0.7, 0], [w * 0.8, 0], [w * 0.5, h * 0.96], [w * 0.16, h * 0.96]], 'rgba(255,238,180,0.28)');
      poly(c, [[0, h * 0.9], [w, h * 0.84], [w, h], [0, h]], '#d9953f');
      c.strokeStyle = K.cream;
      c.lineWidth = w * 0.01;
      c.beginPath();
      c.ellipse(w * 0.3, h * 0.96, w * 0.2, h * 0.045, -0.03, 0, TAU);
      c.stroke();
      const j = athlete(c, w * 0.28, h * 0.93, h * 0.6, 'jumper', { skin: '#e8c6a4', top: K.sun, trim: K.night, shorts: K.sun, num: '22', hairStyle: 'pony', hair: '#4a2f1e', shoe: K.cream, sock: K.cream, outline: '#0a1428', outlineW: 0.02 });
      // the arcs: one made of light, others of commentary
      for (let i = 0; i < 4; i++) {
        c.strokeStyle = i === 0 ? K.sun : 'rgba(207,230,238,0.35)';
        c.lineWidth = i === 0 ? w * 0.02 : w * 0.006;
        c.setLineDash(i ? [w * 0.02, w * 0.014] : []);
        c.beginPath();
        c.moveTo(j.wrN[0], j.wrN[1]);
        c.quadraticCurveTo(w * (0.62 - i * 0.03), -h * (0.14 - i * 0.08), w * 0.93, h * (0.36 + i * 0.02));
        c.stroke();
      }
      c.setLineDash([]);
      ball(c, w * 0.66, h * 0.115, w * 0.055);
      c.strokeStyle = K.orange;
      c.lineWidth = w * 0.014;
      c.beginPath();
      c.ellipse(w * 0.93, h * 0.38, w * 0.06, h * 0.013, 0, 0, TAU);
      c.stroke();
      for (let i = 0; i < 5; i++) {
        c.strokeStyle = K.cream;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(w * (0.875 + i * 0.027), h * 0.385);
        c.lineTo(w * (0.9 + i * 0.015), h * 0.46);
        c.stroke();
      }
      const says: [number, number, number, string, string][] = [
        [0.7, 0.54, 0.3, 'overrated', K.coral], [0.84, 0.62, 0.28, 'GOAT', K.lime], [0.62, 0.66, 0.26, 'actually,', K.sky], [0.8, 0.74, 0.34, 'she changed everything', K.sun],
        [0.6, 0.79, 0.24, 'wait', K.cream], [0.9, 0.83, 0.22, 'rigged', K.coral], [0.68, 0.87, 0.28, 'protect her', K.lilac], [0.53, 0.57, 0.18, '…', K.cream],
      ];
      says.forEach(([x, y, bw, s, col], i) => bubble(c, x * w, y * h, bw * w, h * 0.056, col, s, K.ink, w * 0.032, (i % 3 - 1) * 0.06, i % 2 ? 1 : -1));
      block(c, '22', w * 0.13, h * 0.12, h * 0.17, K.sun, '#0a1428', h * 0.008);
      wear(c, w, h, 22);
    },
  },

  /* Athlete activism: generations connected by line, not by age. */
  voice: {
    title: 'The athlete has a voice',
    paint(c, w, h) {
      fillBg(c, w, h, '#c8342f');
      burst(c, w * 0.5, h * 0.52, w, 28, 'rgba(109,31,58,0.5)');
      // newspaper fragments
      const r = rng(1968);
      for (let i = 0; i < 16; i++) {
        c.save();
        c.translate(r.range(0, w), r.range(0.02, 0.6) * h);
        c.rotate(r.range(-0.4, 0.4));
        const nw = r.range(0.1, 0.2) * w;
        const nh = nw * r.range(0.7, 1.2);
        c.globalAlpha = 0.92;
        c.fillStyle = r.pick(['#efe6d2', '#e2d6bc', '#f5ecd8']);
        c.fillRect(-nw / 2, -nh / 2, nw, nh);
        c.fillStyle = 'rgba(40,32,26,0.75)';
        c.fillRect(-nw * 0.42, -nh * 0.4, nw * 0.84, nh * 0.12);
        for (let l = 0; l < 7; l++) c.fillRect(-nw * 0.42, -nh * 0.2 + l * nh * 0.085, nw * r.range(0.3, 0.84), nh * 0.03);
        c.restore();
      }
      // three raised fists from three sports, very large
      const fist = (x: number, y: number, s: number, skin: string, cuff: string, glove?: string) => {
        c.fillStyle = '#1b1714';
        c.beginPath();
        c.roundRect(x - s * 0.56, y - s * 0.62, s * 1.12, s * 1.1, s * 0.3);
        c.fill();
        c.fillStyle = '#1b1714';
        c.fillRect(x - s * 0.4, y, s * 0.8, s * 3.2);
        const col = glove ?? skin;
        c.fillStyle = col;
        c.fillRect(x - s * 0.34, y + s * 0.3, s * 0.68, s * 2.9);
        c.fillStyle = tone(col, 0.74);
        c.fillRect(x - s * 0.34, y + s * 0.3, s * 0.26, s * 2.9);
        c.fillStyle = col;
        c.beginPath();
        c.roundRect(x - s * 0.5, y - s * 0.55, s, s * 0.98, s * 0.25);
        c.fill();
        for (let i = 0; i < 4; i++) {
          c.fillStyle = i % 2 ? col : tone(col, 1.1);
          c.beginPath();
          c.roundRect(x - s * 0.49 + i * s * 0.245, y - s * 0.6, s * 0.235, s * 0.62, s * 0.1);
          c.fill();
          c.strokeStyle = 'rgba(27,23,20,0.55)';
          c.lineWidth = s * 0.03;
          c.stroke();
        }
        c.fillStyle = tone(col, 0.84);
        c.beginPath();
        c.roundRect(x - s * 0.5, y - s * 0.02, s * 0.72, s * 0.27, s * 0.12);
        c.fill();
        c.fillStyle = cuff;
        c.fillRect(x - s * 0.37, y + s * 0.95, s * 0.74, s * 0.3);
      };
      fist(w * 0.2, h * 0.36, w * 0.15, '#5b3a29', K.cream, '#1f1c1a');
      fist(w * 0.8, h * 0.36, w * 0.15, '#8f5d3f', K.sky);
      fist(w * 0.5, h * 0.24, w * 0.19, '#7a4b32', K.sun);
      // a podium and lines that organise: track lanes become basketball lines become arms linked
      poly(c, [[0, h * 0.7], [w, h * 0.7], [w, h], [0, h]], K.night);
      for (let i = 0; i < 6; i++) {
        c.strokeStyle = i % 2 ? K.cream : K.sun;
        c.lineWidth = w * 0.006;
        c.beginPath();
        c.moveTo(0, h * (0.74 + i * 0.045));
        c.bezierCurveTo(w * 0.3, h * (0.74 + i * 0.045), w * 0.35, h * (0.86 - i * 0.012), w * 0.5, h * (0.86 - i * 0.012));
        c.bezierCurveTo(w * 0.65, h * (0.86 - i * 0.012), w * 0.7, h * (0.74 + i * 0.045), w, h * (0.74 + i * 0.045));
        c.stroke();
      }
      const gen: [number, PoseName, Look][] = [
        [0.08, 'march', { flat: '#f5ecd8', hairStyle: 'afro' }], [0.2, 'fist', { flat: '#f2b62f', hairStyle: 'short' }], [0.33, 'speak', { flat: '#f5ecd8', hairStyle: 'bun' }],
        [0.67, 'stand', { flat: '#f5ecd8', hairStyle: 'hijab' }], [0.8, 'fist', { flat: '#f2b62f', hairStyle: 'braids' }], [0.92, 'march', { flat: '#f5ecd8', hairStyle: 'fade' }],
      ];
      gen.forEach(([x, p, l], i) => athlete(c, w * x, h * 0.955, h * 0.23, p, l, { flip: i > 2 }));
      c.fillStyle = K.cream;
      c.fillRect(w * 0.43, h * 0.8, w * 0.14, h * 0.16);
      c.fillRect(w * 0.395, h * 0.86, w * 0.21, h * 0.1);
      mic(c, w * 0.5, h * 0.735, w * 0.05, 0, K.fog, K.ink);
      stencil(c, '1968', w * 0.2, h * 0.985, w * 0.026, K.sun, 'center');
      stencil(c, '2016', w * 0.67, h * 0.985, w * 0.026, K.sun, 'center');
      stencil(c, '2020', w * 0.8, h * 0.985, w * 0.026, K.sun, 'center');
      block(c, 'THE ATHLETE', w * 0.5, h * 0.56, w * 0.13, K.cream, '#3a0d16', w * 0.009, 'center', w * 0.92);
      block(c, 'HAS A VOICE', w * 0.5, h * 0.65, w * 0.13, K.sun, '#3a0d16', w * 0.009, 'center', w * 0.92);
      wear(c, w, h, 68);
    },
  },

  /* Tech: the same runner, hero first and data second. The motif: the number covers the silhouette. */
  data: {
    title: 'Athlete as data',
    paint(c, w, h) {
      fillBg(c, w, h, '#0f6f79');
      for (let i = 0; i < 9; i++) {
        c.fillStyle = i % 2 ? '#0c616b' : '#12808a';
        poly(c, [[0, h * (0.5 + i * 0.07)], [w, h * (0.3 + i * 0.09)], [w, h * (0.36 + i * 0.09)], [0, h * (0.54 + i * 0.07)]], i % 2 ? '#0c616b' : '#158b95');
      }
      disc(c, w * 0.46, h * 0.36, w * 0.36, K.sun);
      const look: Look = { skin: '#8f5d3f', top: K.coral, trim: K.cream, shorts: K.night, hairStyle: 'bun', shoe: K.lime, outline: '#07282c', outlineW: 0.02, num: '8' };
      const px = w * 0.5;
      const py = h * 0.93;
      const ph = h * 0.82;
      athlete(c, px, py, ph, 'sprint', look);
      // dissolve from the trailing side into cells and digits
      inside(c, w, h, (m) => {
        athlete(m, px, py, ph, 'sprint', { ...look, flat: '#000', outline: undefined });
      }, (p) => {
        const r = rng(8);
        const s = w * 0.026;
        for (let y = 0; y < h; y += s)
          for (let x = 0; x < w; x += s) {
            const t = 1 - (x / w - 0.06) / 0.62;
            if (r.next() > t) continue;
            p.fillStyle = r.pick(['#0f6f79', '#0a4d55', '#158b95']);
            p.fillRect(x, y, s + 0.5, s + 0.5);
            p.fillStyle = '#b8f2d8';
            p.font = FONT.mono(s * 0.8);
            p.textAlign = 'center';
            p.textBaseline = 'middle';
            p.fillText(String(r.int(0, 9)), x + s / 2, y + s / 2);
          }
      });
      const r = rng(81);
      for (let i = 0; i < 90; i++) {
        const t = Math.pow(r.next(), 1.6);
        c.globalAlpha = 1 - t;
        stencil(c, String(r.int(10, 99)), w * (0.28 - t * 0.28), h * r.range(0.16, 0.9), w * 0.028, '#b8f2d8', 'center');
      }
      c.globalAlpha = 1;
      block(c, 'PERSONAL BEST', w * 0.5, h * 0.07, w * 0.13, K.cream, '#07282c', w * 0.008, 'center', w * 0.9);
      wear(c, w, h, 80);
    },
  },

  /* Tech courtyard: cones of attention meet on one body. */
  scan: {
    title: 'Watched',
    paint(c, w, h) {
      fillBg(c, w, h, '#20304f');
      for (let i = 0; i < 4; i++) {
        c.strokeStyle = 'rgba(111,179,217,0.25)';
        c.lineWidth = w * 0.01;
        c.strokeRect(w * (0.06 + i * 0.05), h * (0.04 + i * 0.03), w * (0.88 - i * 0.1), h * (0.92 - i * 0.06));
      }
      const cams: Pt[] = [[0.08, 0.1], [0.92, 0.13], [0.06, 0.5], [0.94, 0.55]];
      for (const [x, y] of cams) poly(c, [[x * w, y * h], [w * 0.36, h * 0.36], [w * 0.64, h * 0.72]], 'rgba(185,212,74,0.2)');
      const j = athlete(c, w * 0.47, h * 0.84, h * 0.6, 'stride', { skin: '#5b3a29', top: K.cream, shorts: K.coral, hairStyle: 'fade', shoe: K.sun, outline: '#0a1428', outlineW: 0.02 });
      c.strokeStyle = K.lime;
      c.lineWidth = w * 0.006;
      for (const k of ['head', 'elN', 'wrN', 'knN', 'anN', 'knF', 'elF', 'anF', 'hipN', 'shN'] as (keyof Joints)[]) {
        const q = j[k] as Pt;
        ring(c, q[0], q[1], w * 0.026, K.lime, w * 0.006);
        disc(c, q[0], q[1], w * 0.008, K.lime);
      }
      const t = [['HR', '171'], ['SLEEP', '5:12'], ['GPS', 'ON'], ['MOOD', '?'], ['SHARED WITH', '14']];
      t.forEach(([a, b], i) => {
        stencil(c, a, w * (i % 2 ? 0.95 : 0.05), h * (0.2 + i * 0.13), w * 0.034, '#8fd3c0', i % 2 ? 'right' : 'left');
        stencil(c, b, w * (i % 2 ? 0.95 : 0.05), h * (0.235 + i * 0.13), w * 0.06, K.cream, i % 2 ? 'right' : 'left');
      });
      for (const [x, y] of cams) {
        c.save();
        c.translate(x * w, y * h);
        c.fillStyle = K.fog;
        c.fillRect(-w * 0.04, -w * 0.03, w * 0.08, w * 0.06);
        disc(c, 0, 0, w * 0.02, K.ink);
        disc(c, 0, 0, w * 0.008, K.coral);
        c.restore();
      }
      block(c, 'FASTER', w * 0.5, h * 0.91, w * 0.13, K.cream, '#0a1428', w * 0.008, 'center');
      block(c, 'WATCHED', w * 0.5, h * 0.965, w * 0.1, K.lime, '#0a1428', w * 0.006, 'center');
      wear(c, w, h, 57);
    },
  },

  /* Social: a neighbourhood portrait that the block has been posting over. */
  obscured: {
    title: 'Somewhere under here',
    paint(c, w, h) {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#6fb3d9');
      g.addColorStop(1, '#f5d9a8');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      burst(c, w * 0.5, h * 0.45, w, 24, 'rgba(255,255,255,0.28)');
      athlete(c, w * 0.48, h * 0.98, h * 0.9, 'cheer', { skin: '#7a4b32', top: K.sun, shorts: K.duke, hairStyle: 'afro', num: '9', trim: K.duke, outline: K.night, outlineW: 0.02 });
      // denser to the right, where the crowd of comments starts
      const r = rng(606);
      const says = ['washed', 'TRADE HIM', '84 → 82', 'mid', 'top 5 easily', 'source?', 'cooked', 'LOCK', 'built different', 'prove it', 'who?', 'carried', 'ratio', 'clutch', 'not him', 'numbers don’t lie', 'overpaid', 'GOAT', 'stick to sports', 'bust'];
      for (let i = 0; i < 120; i++) {
        const t = r.next();
        const x = w * (0.1 + 0.95 * Math.pow(t, 0.62));
        const y = h * r.range(0.04, 0.97);
        if (x < w * 0.36 && r.chance(0.6)) continue;
        const s = r.pick(says);
        const px = w * r.range(0.02, 0.046);
        bubble(c, x, y, px * (s.length * 0.58 + 1.8), px * 2, r.pick([K.cream, '#ffffff', K.coral, K.lime, K.sky, K.sun, K.lilac]), s, K.ink, px, r.range(-0.14, 0.14), r.chance(0.5) ? 1 : -1);
      }
      for (let i = 0; i < 12; i++) arrow(c, [w * r.range(0.4, 0.95), h * r.range(0.1, 0.9)], [w * r.range(0.4, 0.8), h * r.range(0.2, 0.8)], r.pick([K.red, K.lime, K.ink]), w * 0.008);
      wear(c, w, h, 66);
    },
  },

  /* Market: the price tag covers the silhouette. */
  asset: {
    title: 'Per unit',
    paint(c, w, h) {
      fillBg(c, w, h, '#f2b62f');
      for (let i = 0; i < 14; i++) poly(c, [[i * w * 0.14 - w * 0.4, 0], [i * w * 0.14 - w * 0.33, 0], [i * w * 0.14 + w * 0.2, h], [i * w * 0.14 + w * 0.13, h]], '#f6c653');
      athlete(c, w * 0.46, h * 0.95, h * 0.86, 'layup', { flat: K.night });
      ball(c, w * 0.64, h * 0.09, w * 0.07);
      // the tag hangs across the chest
      c.save();
      c.translate(w * 0.5, h * 0.42);
      c.rotate(0.16);
      c.fillStyle = K.red;
      c.beginPath();
      c.moveTo(-w * 0.36, 0);
      c.lineTo(-w * 0.24, -h * 0.085);
      c.lineTo(w * 0.38, -h * 0.085);
      c.lineTo(w * 0.38, h * 0.085);
      c.lineTo(-w * 0.24, h * 0.085);
      c.closePath();
      c.fill();
      c.strokeStyle = K.cream;
      c.lineWidth = w * 0.01;
      c.stroke();
      disc(c, -w * 0.25, 0, w * 0.03, '#f2b62f');
      block(c, '$2,400,000', w * 0.07, -h * 0.012, w * 0.135, K.cream, '#6d1f3a', w * 0.006, 'center', w * 0.56);
      stencil(c, 'OR BEST OFFER', w * 0.07, h * 0.055, w * 0.036, K.cream, 'center');
      c.restore();
      c.strokeStyle = K.cream;
      c.lineWidth = w * 0.01;
      c.beginPath();
      c.moveTo(w * 0.26, h * 0.38);
      c.quadraticCurveTo(w * 0.3, h * 0.24, w * 0.44, h * 0.26);
      c.stroke();
      // barcode along the foot
      const r = rng(24);
      for (let x = w * 0.08; x < w * 0.92; ) {
        const bw = r.range(2, 11);
        c.fillStyle = K.night;
        c.fillRect(x, h * 0.955, bw, h * 0.035);
        x += bw + r.range(3, 9);
      }
      // and in the same ink, small, at the edge of the wall
      stencil(c, 'somebody’s kid', w * 0.94, h * 0.9, w * 0.026, K.night, 'right');
      wear(c, w, h, 24);
    },
  },

  /* Stadium: a ticket that turns into a passport that turns into a border. */
  ticket: {
    title: 'Admit',
    paint(c, w, h) {
      fillBg(c, w, h, '#12503f');
      for (let i = 0; i < 12; i++) {
        c.fillStyle = i % 2 ? '#12503f' : '#165c48';
        c.fillRect((i * w) / 12, 0, w / 12 + 1, h);
      }
      // a stadium, small, where every line is trying to go
      const sx = w * 0.5;
      const sy = h * 0.17;
      c.fillStyle = K.cream;
      c.beginPath();
      c.ellipse(sx, sy, w * 0.2, h * 0.07, 0, 0, TAU);
      c.fill();
      c.fillStyle = '#2f9a62';
      c.beginPath();
      c.ellipse(sx, sy, w * 0.12, h * 0.035, 0, 0, TAU);
      c.fill();
      const r = rng(48);
      // crowd lines from every direction: some arrive, some stop
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI + 0.02;
        const x0 = sx + Math.cos(a) * w * 0.75;
        const y0 = sy + Math.sin(a) * h * 1.05;
        const stop = r.chance(0.42);
        const t = stop ? 0.46 : 0.82;
        const x1 = x0 + (sx - x0) * t;
        const y1 = y0 + (sy - y0) * t;
        c.setLineDash(stop ? [w * 0.014, w * 0.012] : []);
        c.strokeStyle = stop ? 'rgba(239,91,70,0.85)' : [K.sun, K.sky, K.cream, K.lime][i % 4];
        c.lineWidth = w * 0.008;
        c.beginPath();
        c.moveTo(x0, y0);
        c.lineTo(x1, y1);
        c.stroke();
        c.setLineDash([]);
        if (stop) {
          c.save();
          c.translate(x1, y1);
          c.rotate(a);
          c.fillStyle = K.coral;
          c.fillRect(-w * 0.006, -w * 0.028, w * 0.012, w * 0.056);
          c.restore();
        } else disc(c, x1, y1, w * 0.011, K.cream);
        athlete(c, x1 + (x0 - x1) * 0.12, y1 + (y0 - y1) * 0.12 + h * 0.05, h * 0.085, r.pick(['stand', 'march', 'cheer'] as PoseName[]), { flat: stop ? '#0a2f26' : r.pick([K.sun, K.cream, K.sky, K.coral]) });
      }
      // the document
      c.save();
      c.translate(w * 0.5, h * 0.74);
      c.rotate(-0.06);
      const tw = w * 0.84;
      const th = h * 0.26;
      c.fillStyle = K.cream;
      c.fillRect(-tw / 2, -th / 2, tw * 0.46, th);
      c.fillStyle = '#233b6e';
      c.fillRect(-tw * 0.04, -th / 2, tw * 0.3, th);
      c.fillStyle = '#b9c3c9';
      c.fillRect(tw * 0.26, -th / 2, tw * 0.24, th);
      c.fillStyle = '#12503f';
      for (let i = 0; i < 9; i++) disc(c, -tw / 2, -th / 2 + (i + 0.5) * (th / 9), th * 0.03, '#12503f');
      text(c, 'ADMIT ONE', -tw * 0.27, -th * 0.22, FONT.display(th * 0.26), K.red);
      text(c, 'ROW 1 · SEAT 10', -tw * 0.27, th * 0.02, FONT.mono(th * 0.09), K.ink);
      text(c, 'WELCOME, WORLD', -tw * 0.27, th * 0.24, FONT.display(th * 0.13), K.green);
      disc(c, tw * 0.11, -th * 0.08, th * 0.2, '#d9b75e');
      disc(c, tw * 0.11, -th * 0.08, th * 0.15, '#233b6e');
      text(c, 'PASSPORT', tw * 0.11, th * 0.28, FONT.mono(th * 0.11), '#d9b75e');
      c.save();
      c.translate(tw * 0.27, th * 0.12);
      c.rotate(-0.3);
      c.strokeStyle = K.red;
      c.lineWidth = th * 0.03;
      c.strokeRect(-th * 0.36, -th * 0.16, th * 0.72, th * 0.32);
      text(c, 'PENDING', 0, 0, FONT.mono(th * 0.14), K.red);
      c.restore();
      // barbed line where the paper runs out
      c.strokeStyle = K.ink;
      c.lineWidth = 4;
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.moveTo(tw * 0.28, -th * 0.34 + k * th * 0.22);
        c.lineTo(tw * 0.5, -th * 0.34 + k * th * 0.22);
        c.stroke();
        for (let q = 0; q < 6; q++) {
          const x = tw * (0.3 + q * 0.036);
          const y = -th * 0.34 + k * th * 0.22;
          c.beginPath();
          c.moveTo(x - 6, y - 7);
          c.lineTo(x + 6, y + 7);
          c.moveTo(x + 6, y - 7);
          c.lineTo(x - 6, y + 7);
          c.stroke();
        }
      }
      c.restore();
      wear(c, w, h, 48);
    },
  },

  /* The Playground: nothing to decode. */
  play: {
    title: 'Next',
    paint(c, w, h) {
      fillBg(c, w, h, '#ef5b46');
      const blob = (x: number, y: number, r: number, col: string, n: number) => {
        c.fillStyle = col;
        c.beginPath();
        for (let i = 0; i <= 60; i++) {
          const a = (i / 60) * TAU;
          const q = r * (1 + 0.14 * Math.sin(a * n + n));
          c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
        }
        c.fill();
      };
      blob(w * 0.2, h * 0.3, w * 0.3, K.sun, 3);
      blob(w * 0.82, h * 0.26, w * 0.26, K.teal, 4);
      blob(w * 0.55, h * 0.66, w * 0.34, K.pink, 3);
      blob(w * 0.06, h * 0.86, w * 0.24, K.violet, 4);
      blob(w * 0.97, h * 0.8, w * 0.24, K.lime, 3);
      const A = (x: number, y: number, s: number, p: PoseName, l: Look, flip = false, rot = 0) => athlete(c, w * x, h * y, h * s, p, { outline: '#2a1218', outlineW: 0.02, ...l }, { flip, rot });
      const k1 = A(0.2, 0.62, 0.44, 'jumper', { skin: '#5b3a29', top: K.cream, shorts: K.duke, hairStyle: 'braids' });
      ball(c, k1.wrN[0] + 10, k1.wrN[1] - h * 0.04, h * 0.04);
      A(0.5, 0.5, 0.4, 'bicycle', { skin: '#d9ae88', top: K.green, shorts: K.cream, hairStyle: 'short', sock: K.green });
      ball(c, w * 0.6, h * 0.12, h * 0.034, 'soccer');
      A(0.81, 0.6, 0.42, 'cheer', { skin: '#8f5d3f', top: K.sun, shorts: K.red, hairStyle: 'afro' });
      A(0.18, 0.97, 0.4, 'skate', { skin: '#c08c63', top: K.night, shorts: K.sky, leg: 0.6, sleeve: 0.5, hairStyle: 'helmet', hair: K.coral });
      c.fillStyle = K.ink;
      c.beginPath();
      c.roundRect(w * 0.08, h * 0.975, w * 0.24, h * 0.012, 6);
      c.fill();
      A(0.5, 0.97, 0.42, 'stride', { skin: '#a9734f', top: K.violet, shorts: K.violet, hairStyle: 'hijab', hair: K.night, sleeve: 1, leg: 1 });
      A(0.8, 0.97, 0.36, 'sit', { skin: '#7a4b32', top: K.cream, shorts: K.slate, leg: 1, sleeve: 0.5, hairStyle: 'cap', hair: K.red }, true);
      block(c, 'I GOT NEXT', w * 0.5, h * 0.06, h * 0.1, K.cream, '#6d1f3a', h * 0.006, 'center', w * 0.9);
      wear(c, w, h, 90);
    },
  },

  flight: {
    title: 'Flight school',
    paint(c, w, h) {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1f2f7a');
      g.addColorStop(0.6, '#2f8fb8');
      g.addColorStop(1, '#8fd6c6');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (const [x, y, s] of [[0.2, 0.2, 1], [0.8, 0.34, 0.8], [0.3, 0.58, 1.1], [0.78, 0.74, 0.9]] as const) for (const [dx, dy, r] of [[-0.12, 0, 0.07], [0, -0.02, 0.1], [0.12, 0, 0.08], [0.05, 0.02, 0.09]]) disc(c, (x + dx * s) * w, (y * h) + dy * w, r * s * w, 'rgba(255,255,255,0.86)');
      // the same jump, four moments, from the hopscotch to the sky
      const steps: [number, number, number, PoseName][] = [[0.18, 0.96, 0.17, 'sprint'], [0.36, 0.84, 0.2, 'layup'], [0.58, 0.68, 0.25, 'layup'], [0.56, 0.47, 0.42, 'dunk']];
      steps.forEach(([x, y, s, p], i) => athlete(c, w * x, h * y, h * s, p, { skin: '#6b4331', top: [K.sun, K.coral, K.coral, K.sun][i], shorts: K.cream, hairStyle: 'fade', num: i === 3 ? '9' : undefined, trim: K.night, outline: '#0c1c4a', outlineW: 0.02, shoe: K.red }));
      ball(c, w * 0.74, h * 0.035, w * 0.075);
      c.strokeStyle = K.cream;
      c.lineWidth = w * 0.012;
      c.setLineDash([w * 0.03, w * 0.03]);
      c.beginPath();
      c.moveTo(w * 0.1, h * 0.95);
      c.quadraticCurveTo(w * 0.6, h * 0.78, w * 0.66, h * 0.06);
      c.stroke();
      c.setLineDash([]);
      wear(c, w, h, 91);
    },
  },

  /* Over the Title IX court. */
  ninth: {
    title: 'Evening slot',
    paint(c, w, h) {
      fillBg(c, w, h, '#5b2f86');
      burst(c, w * 0.5, h * 0.95, h * 1.2, 30, 'rgba(240,139,176,0.3)');
      disc(c, w * 0.5, h * 0.24, w * 0.3, K.cream);
      const A = (x: number, y: number, s: number, p: PoseName, l: Look, flip = false) => athlete(c, w * x, h * y, h * s, p, { outline: '#1f0d38', outlineW: 0.02, ...l }, { flip });
      const j = A(0.46, 0.56, 0.48, 'layup', { skin: '#8f5d3f', top: K.sun, trim: K.violet, shorts: K.sun, hairStyle: 'braids', num: '37', shoe: K.cream });
      ball(c, j.wrN[0], j.wrN[1] - h * 0.032, w * 0.06);
      A(0.22, 0.82, 0.36, 'guard', { skin: '#d9ae88', top: K.coral, shorts: K.coral, hairStyle: 'pony', num: '72', trim: K.cream });
      A(0.8, 0.82, 0.36, 'cheer', { skin: '#5b3a29', top: K.teal, shorts: K.teal, hairStyle: 'bun', num: '9', trim: K.cream }, true);
      // hands in
      for (let i = 0; i < 7; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        ribbon(c, [[w * 0.5 + Math.cos(a) * w * 0.48, h * 1.0 + Math.sin(a) * h * 0.02], [w * 0.5 + Math.cos(a) * w * 0.24, h * 0.95], [w * 0.5 + Math.cos(a) * w * 0.05, h * 0.9]], w * 0.06, w * 0.045, SKINS[i]);
      }
      block(c, 'OUR COURT', w * 0.5, h * 0.06, w * 0.18, K.cream, '#1f0d38', w * 0.01, 'center', w * 0.88);
      wear(c, w, h, 37);
    },
  },

  /* Sunisa Lee: gymnastics as geometry, belonging as layers. */
  suni: {
    title: 'Layers',
    paint(c, w, h) {
      fillBg(c, w, h, '#f5ecd8');
      // stitched geometry: spirals, crosses and triangles in bands
      const bands = [K.duke, K.coral, K.teal, K.sun, K.violet, K.red];
      for (let i = 0; i < 6; i++) {
        const y = h * (0.02 + i * 0.165);
        c.fillStyle = bands[i];
        c.globalAlpha = 0.9;
        c.fillRect(0, y, w, h * 0.06);
        c.globalAlpha = 1;
        for (let x = 0; x < 10; x++) {
          const cx = w * (x + 0.5) * 0.1;
          const cy = y + h * 0.03;
          c.save();
          c.translate(cx, cy);
          if (i % 3 === 0) {
            c.rotate(Math.PI / 4);
            c.fillStyle = K.cream;
            c.fillRect(-w * 0.025, -w * 0.025, w * 0.05, w * 0.05);
            c.fillStyle = bands[(i + 1) % 6];
            c.fillRect(-w * 0.013, -w * 0.013, w * 0.026, w * 0.026);
          } else if (i % 3 === 1) {
            c.strokeStyle = K.cream;
            c.lineWidth = w * 0.008;
            c.beginPath();
            for (let t = 0; t < 14; t += 0.3) c.lineTo(Math.cos(t) * t * w * 0.0026, Math.sin(t) * t * w * 0.0026);
            c.stroke();
          } else poly(c, [[-w * 0.03, w * 0.025], [0, -w * 0.03], [w * 0.03, w * 0.025]], K.cream);
          c.restore();
        }
      }
      disc(c, w * 0.5, h * 0.48, w * 0.36, K.night);
      ring(c, w * 0.5, h * 0.48, w * 0.36, K.sun, w * 0.02);
      for (let i = 0; i < 5; i++) ring(c, w * 0.5, h * 0.48, w * (0.12 + i * 0.05), 'rgba(111,179,217,0.45)', 2);
      // bars, and a body making circles around them
      c.fillStyle = K.cream;
      c.fillRect(w * 0.1, h * 0.34, w * 0.8, h * 0.012);
      c.fillRect(w * 0.16, h * 0.63, w * 0.8, h * 0.012);
      for (let i = 0; i < 5; i++) athlete(c, w * 0.5, h * 0.48, h * 0.4, 'twist', { flat: `rgba(240,139,176,${0.1 + i * 0.05})` }, { anchor: 'pelvis', rot: -130 + i * 34 });
      athlete(c, w * 0.5, h * 0.49, h * 0.46, 'beam', { skin: '#d9ae88', top: K.red, trim: K.cream, shorts: K.red, shoe: '#d9ae88', hairStyle: 'bun', sleeve: 1, outline: '#0a1428', outlineW: 0.02 }, { anchor: 'pelvis', rot: 18 });
      for (let i = 0; i < 5; i++) star(c, w * (0.2 + i * 0.15), h * 0.9, w * 0.035, i === 2 ? K.sun : K.duke);
      block(c, 'SUNI', w * 0.5, h * 0.952, w * 0.12, K.night, K.sun, w * 0.007);
      wear(c, w, h, 20);
    },
  },

  /* The recovery centre. */
  rest: {
    title: 'Rest is part of performance',
    paint(c, w, h) {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#9ccfd6');
      g.addColorStop(1, '#e6efe0');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      disc(c, w * 0.72, h * 0.22, w * 0.17, '#fff5dc');
      for (let i = 0; i < 4; i++) ring(c, w * 0.72, h * 0.22, w * (0.2 + i * 0.05), 'rgba(255,255,255,0.45)', w * 0.01);
      poly(c, [[0, h * 0.7], [w * 0.4, h * 0.62], [w, h * 0.72], [w, h], [0, h]], '#5f9c86');
      poly(c, [[0, h * 0.8], [w * 0.6, h * 0.74], [w, h * 0.82], [w, h], [0, h]], '#3f7d6b');
      const j = athlete(c, w * 0.42, h * 0.82, h * 0.6, 'sit', { skin: '#6b4331', top: K.cream, shorts: K.duke, hairStyle: 'bun', sleeve: 0.5, shoe: K.cream, outline: '#173a36', outlineW: 0.018 });
      c.fillStyle = '#b48a5e';
      c.fillRect(w * 0.2, h * 0.66, w * 0.34, h * 0.022);
      c.fillRect(w * 0.23, h * 0.68, w * 0.02, h * 0.14);
      c.fillRect(w * 0.5, h * 0.68, w * 0.02, h * 0.14);
      // bandages interrupt the silhouette: knee, ankle, wrist; and one around a small red heart
      c.strokeStyle = '#fff7ea';
      c.lineCap = 'round';
      c.lineWidth = h * 0.017;
      for (const q of [j.knN, j.anN, j.wrN]) for (const d of [-0.018, 0, 0.018]) {
        c.beginPath();
        c.moveTo(q[0] - h * 0.036, q[1] + d * h - h * 0.005);
        c.lineTo(q[0] + h * 0.036, q[1] + d * h + h * 0.005);
        c.stroke();
      }
      c.fillStyle = K.coral;
      c.beginPath();
      c.arc(w * 0.8, h * 0.5, w * 0.05, Math.PI, 0);
      c.arc(w * 0.9, h * 0.5, w * 0.05, Math.PI, 0);
      c.lineTo(w * 0.85, h * 0.585);
      c.closePath();
      c.fill();
      c.lineWidth = w * 0.022;
      c.beginPath();
      c.moveTo(w * 0.76, h * 0.54);
      c.lineTo(w * 0.94, h * 0.5);
      c.stroke();
      block(c, 'REST IS PART', w * 0.5, h * 0.88, w * 0.12, K.cream, '#173a36', w * 0.007, 'center', w * 0.9);
      block(c, 'OF PERFORMANCE', w * 0.5, h * 0.95, w * 0.12, K.sun, '#173a36', w * 0.007, 'center', w * 0.9);
      wear(c, w, h, 72);
    },
  },

  /* Celebrity corner: one, then five, then twenty. */
  famous: {
    title: 'Who owns the image?',
    paint(c, w, h) {
      fillBg(c, w, h, '#16131f');
      const cell = (x: number, y: number, cw: number, ch: number, i: number, bg: string, fg: string) => {
        c.save();
        c.beginPath();
        c.rect(x, y, cw - 4, ch - 4);
        c.clip();
        c.fillStyle = bg;
        c.fillRect(x, y, cw, ch);
        burst(c, x + cw / 2, y + ch / 2, cw, 14, 'rgba(255,255,255,0.16)', i);
        athlete(c, x + cw * 0.5, y + ch * 1.36, ch * 1.2, 'flex', { flat: fg, hairStyle: 'fade' });
        c.restore();
      };
      const pal: [string, string][] = [['#f2b62f', '#1b1714'], ['#ef5b46', '#16203a'], ['#f08bb0', '#3a0d4a'], ['#6fb3d9', '#16203a'], ['#b9d44a', '#12503f'], ['#b9a2e0', '#2a1650'], ['#e8742c', '#5b1a12']];
      // the first portrait is a person
      c.save();
      c.beginPath();
      c.rect(0, h * 0.68, w, h * 0.32);
      c.clip();
      c.fillStyle = '#e6dac0';
      c.fillRect(0, h * 0.68, w, h * 0.32);
      athlete(c, w * 0.5, h * 1.205, h * 0.46, 'flex', { skin: '#8f5d3f', top: K.teal, shorts: K.night, hairStyle: 'fade', outline: '#1b1714', outlineW: 0.02 });
      c.restore();
      for (let i = 0; i < 5; i++) cell((i * w) / 5 + 2, h * 0.47, w / 5, h * 0.2, i, pal[i][0], pal[i][1]);
      for (let i = 0; i < 20; i++) cell((i % 5) * (w / 5) + 2, h * (0.02 + Math.floor(i / 5) * 0.11), w / 5, h * 0.11, i, pal[(i * 3) % 7][0], pal[(i * 3) % 7][1]);
      c.fillStyle = 'rgba(22,19,31,0.86)';
      c.fillRect(0, h * 0.905, w, h * 0.095);
      text(c, 'WHO OWNS THE IMAGE', w * 0.5, h * 0.932, FONT.display(w * 0.1), K.cream, 'center', w * 0.92);
      text(c, 'OF AN ATHLETE?', w * 0.5, h * 0.974, FONT.display(w * 0.085), K.sun, 'center', w * 0.92);
      wear(c, w, h, 50);
    },
  },

  /* Kroc Gym, the long wall. */
  barbell: {
    title: 'Everybody under the bar',
    paint(c, w, h) {
      fillBg(c, w, h, '#1b1714');
      for (let i = 0; i < 24; i++) poly(c, [[i * w * 0.05 - 60, 0], [i * w * 0.05 - 20, 0], [i * w * 0.05 + 60, h], [i * w * 0.05 + 20, h]], i % 2 ? '#241f1b' : '#1b1714');
      // plates the size of rooms
      const plate = (x: number, r: number, col: string) => {
        disc(c, x, h * 0.375, r, col);
        ring(c, x, h * 0.375, r * 0.82, 'rgba(0,0,0,0.25)', r * 0.06);
        disc(c, x, h * 0.375, r * 0.34, tone(col, 0.7));
        disc(c, x, h * 0.375, r * 0.12, '#d8d4cc');
      };
      plate(w * 0.075, h * 0.44, K.red);
      plate(w * 0.925, h * 0.44, K.duke);
      c.fillStyle = '#cfcac0';
      c.fillRect(w * 0.075, h * 0.35, w * 0.85, h * 0.05);
      c.fillStyle = '#8d877d';
      c.fillRect(w * 0.075, h * 0.385, w * 0.85, h * 0.015);
      const lifters: Look[] = [
        { skin: '#5b3a29', top: K.sun, shorts: K.night, hairStyle: 'bun' },
        { skin: '#d9ae88', top: K.violet, shorts: K.ink, hairStyle: 'short', leg: 1 },
        { skin: '#8f5d3f', top: K.coral, shorts: K.coral, hairStyle: 'hijab', hair: K.wine, sleeve: 1, leg: 1 },
        { skin: '#c08c63', top: K.teal, shorts: K.slate, hairStyle: 'fade', sleeve: 0.45 },
        { skin: '#7a4b32', top: K.cream, shorts: K.duke, hairStyle: 'afro' },
        { skin: '#e8c6a4', top: K.pink, shorts: K.ink, hairStyle: 'pony' },
      ];
      lifters.forEach((l, i) => athlete(c, w * (0.2 + i * 0.12), h * 0.985, h * 0.56 * (1 + [0.06, -0.06, 0, 0.1, -0.03, 0.02][i]), 'press', { outline: '#0d0a08', outlineW: 0.022, ...l }));
      block(c, 'KROC', w * 0.5, h * 0.17, h * 0.27, K.sun, '#6d1f3a', h * 0.02);
      wear(c, w, h, 13);
    },
  },

  /* Above Chilo's: the city in four words. */
  'never-just-sport': {
    title: 'Sport is never just sport',
    paint(c, w, h) {
      fillBg(c, w, h, K.cream);
      const cols = [K.red, K.sun, K.duke, K.green];
      cols.forEach((col, i) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(0, h * (0.6 + i * 0.1));
        c.bezierCurveTo(w * 0.3, h * (0.48 + i * 0.1), w * 0.7, h * (0.76 + i * 0.08), w, h * (0.56 + i * 0.1));
        c.lineTo(w, h);
        c.lineTo(0, h);
        c.fill();
      });
      athlete(c, w * 0.16, h * 0.97, h * 0.5, 'jumper', { skin: '#6b4331', top: K.night, shorts: K.night, hairStyle: 'fade', outline: K.cream, outlineW: 0.02 });
      athlete(c, w * 0.39, h * 0.98, h * 0.5, 'fist', { skin: '#8f5d3f', top: K.cream, shorts: K.ink, leg: 1, hairStyle: 'bun', outline: K.ink, outlineW: 0.02 });
      athlete(c, w * 0.6, h * 0.98, h * 0.48, 'speak', { skin: '#d9ae88', top: K.violet, shorts: K.slate, leg: 1, sleeve: 1, hairStyle: 'short', outline: K.cream, outlineW: 0.02 });
      athlete(c, w * 0.83, h * 0.97, h * 0.5, 'kick', { skin: '#a9734f', top: K.red, shorts: K.cream, hairStyle: 'pony', sock: K.red, outline: K.cream, outlineW: 0.02 });
      block(c, 'SPORT IS NEVER', w / 2, h * 0.14, h * 0.2, K.ink, K.bone, 0, 'center', w * 0.92);
      block(c, 'JUST SPORT', w / 2, h * 0.36, h * 0.24, K.red, K.ink, h * 0.01, 'center', w * 0.92);
      wear(c, w, h, 1);
    },
  },

  /* Stadium: the crowd surrounds the silhouette. */
  supporters: {
    title: 'For all eleven',
    paint(c, w, h) {
      fillBg(c, w, h, '#0f3f33');
      crowd(c, 0, 0, w, h, h * 0.16, [K.red, K.cream, K.sun, '#1f6b52', K.sky, K.orange], 7, 0.5);
      disc(c, w * 0.5, h * 0.56, h * 0.48, '#0f3f33');
      athlete(c, w * 0.5, h * 0.99, h * 0.9, 'cheer', { flat: K.cream });
      for (const s of [-1, 1]) ribbon(c, [[w * 0.5 + s * h * 0.1, h * 0.14], [w * 0.5 + s * w * 0.2, h * 0.1], [w * 0.5 + s * w * 0.34, h * 0.24], [w * 0.5 + s * w * 0.5, h * 0.14]], h * 0.12, h * 0.12, s > 0 ? K.red : K.sun);
      block(c, 'WE SING FOR', w * 0.2, h * 0.5, h * 0.24, K.cream, '#072019', h * 0.016, 'center', w * 0.3);
      block(c, 'ALL ELEVEN', w * 0.8, h * 0.5, h * 0.24, K.cream, '#072019', h * 0.016, 'center', w * 0.3);
      wear(c, w, h, 11, 0.5);
    },
  },
  /* An older neighbourhood mural, half hidden by a newer board. */
  community: {
    title: 'The block, 1974',
    paint(c, w, h) {
      fillBg(c, w, h, '#c9a56a');
      for (let i = 0; i < 5; i++) poly(c, [[0, h * (0.2 + i * 0.16)], [w, h * (0.1 + i * 0.18)], [w, h * (0.2 + i * 0.18)], [0, h * (0.28 + i * 0.16)]], ['#b5533a', '#c98a3f', '#5f8a7a', '#8a6a9a', '#b5533a'][i]);
      const P: PoseName[] = ['teach', 'cheer', 'stand', 'hug', 'jumper', 'sit'];
      for (let i = 0; i < 6; i++) athlete(c, w * (0.12 + i * 0.155), h * (0.95 - (i % 2) * 0.05), h * (i % 3 === 1 ? 0.4 : 0.52), P[i], { skin: SKINS[(i * 3) % 8], top: ['#8a3a2a', '#c98a3f', '#3f6a7a', '#d9c59a', '#5f7a4a', '#7a4a6a'][i], shorts: '#4a3a2c', leg: i % 2, sleeve: 0.5, hairStyle: (['afro', 'braids', 'cap', 'bun', 'fade', 'short'] as const)[i] });
      block(c, 'EVERYBODY', w * 0.5, h * 0.12, w * 0.16, K.cream, '#6a3a22', w * 0.008);
      block(c, 'PLAYS', w * 0.5, h * 0.25, w * 0.16, K.cream, '#6a3a22', w * 0.008);
      c.fillStyle = 'rgba(214,190,150,0.28)';
      c.fillRect(0, 0, w, h);
      wear(c, w, h, 74, 2.4);
    },
  },
  lift: {
    title: 'Chalk up',
    paint(c, w, h) {
      fillBg(c, w, h, K.sun);
      for (let i = 0; i < 12; i++) poly(c, [[i * w * 0.1 - w * 0.1, 0], [i * w * 0.1 - w * 0.05, 0], [i * w * 0.1 + w * 0.06, h], [i * w * 0.1 + w * 0.01, h]], i % 3 ? '#f6c653' : K.coral);
      const P: PoseName[] = ['deadlift', 'press', 'flex', 'press', 'deadlift'];
      P.forEach((p, i) => {
        const x = w * (0.12 + i * 0.19);
        const j = athlete(c, x, h * 0.98, h * (p === 'press' ? 0.72 : 0.82), p, { skin: SKINS[[0, 5, 2, 6, 3][i]], top: [K.teal, K.violet, K.night, K.red, K.duke][i], shorts: K.ink, hairStyle: (['bun', 'short', 'afro', 'pony', 'fade'] as const)[i], outline: '#2a1218', outlineW: 0.022 }, { flip: i > 2 });
        if (p === 'flex') return;
        const y = (j.wrN[1] + j.wrF[1]) / 2;
        const cx = (j.wrN[0] + j.wrF[0]) / 2;
        c.fillStyle = K.slate;
        c.fillRect(cx - h * 0.4, y - 4, h * 0.8, 8);
        for (const s of [-1, 1]) disc(c, cx + s * h * 0.37, y, h * 0.12, s > 0 ? K.red : K.duke);
      });
      wear(c, w, h, 61, 0.4);
    },
  },
  /* Kroc, inside the door: numbers first. */
  measure: {
    title: 'Measured',
    paint(c, w, h) {
      fillBg(c, w, h, '#e9e4d8');
      c.strokeStyle = 'rgba(200,52,47,0.35)';
      c.lineWidth = 2;
      for (let x = 0; x < w; x += h * 0.1) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, h);
        c.stroke();
      }
      for (let y = 0; y < h; y += h * 0.1) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(w, y);
        c.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const x = w * (0.1 + i * 0.16);
        athlete(c, x, h * 0.97, h * 0.8, 'stand', { flat: `rgba(27,23,20,${0.75 - i * 0.08})` });
        c.strokeStyle = K.red;
        c.lineWidth = 3;
        c.strokeRect(x - h * 0.14, h * 0.14, h * 0.28, h * 0.83);
        for (let k = 0; k < 4; k++) stencil(c, ['BMI', 'CM', 'KG', '%'][k] + ' ' + (18 + ((i * 7 + k * 11) % 60)), x + h * 0.17, h * (0.28 + k * 0.18), h * 0.055, K.red);
      }
      wear(c, w, h, 31, 0.4);
    },
  },
  /* Kroc, the far wall: people, and hardly a number. */
  bodies: {
    title: 'All of them athletes',
    paint(c, w, h) {
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#f2b62f');
      g.addColorStop(0.5, '#ef5b46');
      g.addColorStop(1, '#6b3fa0');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const P: PoseName[] = ['press', 'flex', 'deadlift', 'sit', 'serve', 'split', 'cheer', 'kick', 'guard', 'stand', 'beam', 'stride'];
      P.forEach((p, i) => {
        c.save();
        const x = w * (0.045 + i * 0.083);
        const wide = [1.25, 1, 1.1, 1, 0.85, 0.9, 1.35, 1, 1.15, 0.8, 0.95, 0.9][i];
        c.translate(x, h * (p === 'split' ? 0.66 : 0.97));
        c.scale(wide, 1);
        athlete(c, 0, 0, h * [0.74, 0.8, 0.8, 0.74, 0.74, 0.6, 0.76, 0.74, 0.8, 0.7, 0.72, 0.76][i], p, { skin: SKINS[(i * 5 + 1) % 8], top: [K.night, K.cream, K.teal, K.duke, K.lime, K.pink][i % 6], shorts: [K.ink, K.wine, K.night][i % 3], hairStyle: (['bun', 'fade', 'hijab', 'braids', 'pony', 'short', 'afro'] as const)[i % 7], ...(i % 7 === 2 ? { hair: K.night } : {}), leg: i % 4 === 0 ? 1 : 0, sleeve: i % 3 === 0 ? 0.5 : 0, outline: '#2a1218', outlineW: 0.018 });
        c.restore();
      });
      wear(c, w, h, 32, 0.4);
    },
  },
};

export const MURAL_KEYS = Object.keys(MURALS);

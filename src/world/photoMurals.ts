/**
 * PHOTO MURALS — the author's photographs, painted onto the hero walls. Each file in src/assets/photos was
 * enlarged, cut out where it needed to be, and put through a brush filter; here it is set on a painted ground.
 * If the photographs cannot be decoded, the drawn mural of the same name in murals.ts is used instead.
 * Nobody is named on a wall unless the photograph or poster itself prints the name.
 */
import { FONT, text } from './draw';
import { POWER_MURALS } from './powerArt';
import { block, burst, crowd, disc, fillBg, halftone, INKS as K, MURALS, poly, ring, wear, type Mural } from './murals';

type C = CanvasRenderingContext2D;

const FILES = import.meta.glob('../assets/photos/*.webp', { eager: true, import: 'default', query: '?inline' }) as Record<string, string>;
const IMG = new Map<string, HTMLImageElement>();

/** Decode every photograph. Resolves either way: a wall without its photograph keeps its drawn mural. */
export async function loadPhotos() {
  await Promise.all(
    Object.entries(FILES).map(async ([path, url]) => {
      const im = new Image();
      im.src = url;
      try {
        await im.decode();
        IMG.set(path.split('/').pop()!.replace('.webp', ''), im);
      } catch {
        /* the drawn mural stands in */
      }
    }),
  );
}

/* ---------------------------------------------------------------- tools */

const canvas = (w: number, h: number) => {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(w));
  cv.height = Math.max(1, Math.round(h));
  return cv;
};
const cache = new Map<string, HTMLCanvasElement>();
/** the photograph's shape filled with one colour */
function flat(name: string, col: string) {
  const key = `${name}|${col}`;
  let cv = cache.get(key);
  if (!cv) {
    const im = IMG.get(name)!;
    cv = canvas(im.width, im.height);
    const c = cv.getContext('2d')!;
    c.drawImage(im, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = col;
    c.fillRect(0, 0, cv.width, cv.height);
    cache.set(key, cv);
  }
  return cv;
}
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** a stencil: the photograph in a few flat spray colours, dark to light */
function stencilled(name: string, cols: string[]) {
  const key = `${name}|${cols.join()}`;
  let cv = cache.get(key);
  if (!cv) {
    const im = IMG.get(name)!;
    cv = canvas(im.width, im.height);
    const c = cv.getContext('2d')!;
    c.drawImage(im, 0, 0);
    const d = c.getImageData(0, 0, cv.width, cv.height);
    const p = d.data;
    const hist = new Array(256).fill(0);
    let n = 0;
    for (let i = 0; i < p.length; i += 4)
      if (p[i + 3] > 128) {
        hist[Math.round(0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2])]++;
        n++;
      }
    // half equal-area, half equal-step levels, so a dark photograph still separates
    const lut = new Uint8Array(256);
    let run = 0;
    for (let l = 0; l < 256; l++) {
      run += hist[l];
      lut[l] = Math.min(cols.length - 1, Math.floor((0.6 * (run / n) + 0.4 * (l / 255)) * cols.length));
    }
    const pal = cols.map(rgb);
    for (let i = 0; i < p.length; i += 4) {
      const q = pal[lut[Math.round(0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2])]];
      p[i] = q[0];
      p[i + 1] = q[1];
      p[i + 2] = q[2];
    }
    c.putImageData(d, 0, 0);
    cache.set(key, cv);
  }
  return cv;
}
interface Cut {
  /** height, or width when `w` is given */
  h?: number;
  w?: number;
  flip?: boolean;
  rot?: number;
  /** sticker edge */
  edge?: string;
  edgeW?: number;
  /** stencil colours, dark to light; or one colour for a silhouette */
  inks?: string[];
  alpha?: number;
  shadow?: string;
}
/** A cut-out athlete standing on (x, y): x is the middle, y the lower edge. */
function cut(c: C, name: string, x: number, y: number, o: Cut) {
  const im = IMG.get(name)!;
  const s = o.h ? o.h / im.height : o.w! / im.width;
  const w = im.width * s;
  const h = im.height * s;
  const src = !o.inks ? im : o.inks.length === 1 ? flat(name, o.inks[0]) : stencilled(name, o.inks);
  c.save();
  c.translate(x, y - h / 2);
  c.rotate(((o.rot ?? 0) * Math.PI) / 180);
  if (o.flip) c.scale(-1, 1);
  c.imageSmoothingQuality = 'high';
  c.globalAlpha = o.alpha ?? 1;
  const e = o.edgeW ?? h * 0.008;
  if (o.shadow) c.drawImage(flat(name, o.shadow), -w / 2 + e * 3, -h / 2 + e * 3, w, h);
  if (o.edge) {
    const f = flat(name, o.edge);
    for (let i = 0; i < 20; i++) c.drawImage(f, -w / 2 + Math.cos(i * 0.31416) * e, -h / 2 + Math.sin(i * 0.31416) * e, w, h);
  }
  c.drawImage(src, -w / 2, -h / 2, w, h);
  c.restore();
}
/** A whole photograph filling a rectangle; (fx, fy) is the point kept in view. */
function fill(c: C, name: string, x: number, y: number, w: number, h: number, fx = 0.5, fy = 0.5, zoom = 1, inks?: string[]) {
  const im = IMG.get(name)!;
  const s = Math.max(w / im.width, h / im.height) * zoom;
  const sw = w / s;
  const sh = h / s;
  const sx = Math.min(im.width - sw, Math.max(0, im.width * fx - sw / 2));
  const sy = Math.min(im.height - sh, Math.max(0, im.height * fy - sh / 2));
  c.imageSmoothingQuality = 'high';
  c.drawImage(inks ? stencilled(name, inks) : im, sx, sy, sw, sh, x, y, w, h);
}
const fade = (c: C, x: number, y0: number, w: number, y1: number, col: string, up = false) => {
  const [r, g, b] = rgb(col);
  const gr = c.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(up ? 1 : 0, `rgba(${r},${g},${b},0)`);
  gr.addColorStop(up ? 0 : 1, `rgba(${r},${g},${b},1)`);
  c.fillStyle = gr;
  c.fillRect(x, y0, w, y1 - y0);
};
/** overspray: the soft edge a can leaves around a stencil */
const spray = (c: C, x: number, y: number, r: number, col: string, a = 0.55) => {
  const [R, G, B] = rgb(col);
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${R},${G},${B},${a})`);
  g.addColorStop(1, `rgba(${R},${G},${B},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
};
const drips = (c: C, x: number, y: number, w: number, len: number, col: string, n = 9) => {
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const u = (i * 0.618 + 0.13) % 1;
    const q = w * 0.006 * (1 + ((i * 7) % 3) * 0.4);
    c.beginPath();
    c.roundRect(x + u * w, y, q, len * (0.3 + ((i * 0.37) % 0.7)), q);
    c.fill();
  }
};
/** Two short lines at the foot of a wall, painted over a darker band. */
function title(c: C, w: number, h: number, a: string, b: string, colA: string, colB: string, side: string, at = 0.885, px = 0.12) {
  const p = Math.min(w * px, h * 0.085);
  block(c, a, w / 2, h * at, p, colA, side, p * 0.06, 'center', w * 0.92);
  if (b) block(c, b, w / 2, h * at + p * 0.92, p, colB, side, p * 0.06, 'center', w * 0.92);
}

/* ---------------------------------------------------------------- the walls */

const SPEC: Record<string, { title: string; needs: string[]; paint: (c: C, w: number, h: number) => void }> = {
  /* the film poster, at the size of the building */
  claiborne: {
    title: 'C.B. Claiborne',
    needs: ['claiborne'],
    paint(c, w, h) {
      fillBg(c, w, h, K.cream);
      c.fillStyle = '#0a4f9e';
      c.fillRect(w * 0.1, h * 0.05, w * 0.84, h * 0.71);
      c.save();
      c.beginPath();
      c.rect(w * 0.1, h * 0.05, w * 0.84, h * 0.71);
      c.clip();
      burst(c, w * 0.45, h * 0.4, w, 20, 'rgba(111,179,217,0.16)');
      c.restore();
      halftone(c, w * 0.1, h * 0.5, w * 0.84, h * 0.26, w * 0.014, 'rgba(22,32,58,0.3)');
      cut(c, 'claiborne', w * 0.33, h * 0.985, { h: h * 0.91, edge: K.cream, edgeW: w * 0.006 });
      const L = (s: string, y: number, px: number, col: string) => block(c, s, w * 0.92, y, px, col, '#07305f', px * 0.05, 'right', w * 0.42);
      L('C.B.', h * 0.14, w * 0.2, '#f08a2e');
      L('CLAIBORNE', h * 0.225, w * 0.088, K.cream);
      ['DUKE’S', 'FIRST BLACK', 'BASKETBALL', 'PLAYER'].forEach((s, i) => L(s, h * (0.31 + i * 0.04), w * 0.056, K.cream));
      block(c, 'POWER TO', w * 0.93, h * 0.845, w * 0.1, '#f08a2e', K.ink, w * 0.006, 'right', w * 0.4);
      block(c, 'THE PLAYER', w * 0.93, h * 0.905, w * 0.1, '#f08a2e', K.ink, w * 0.006, 'right', w * 0.4);
      wear(c, w, h, 3);
    },
  },
  ascend: {
    title: 'Rise',
    needs: ['fist'],
    paint(c, w, h) {
      fillBg(c, w, h, K.orange);
      burst(c, w * 0.5, h * 0.4, h, 20, '#f2b62f');
      disc(c, w * 0.5, h * 0.4, w * 0.44, K.cream);
      halftone(c, 0, h * 0.7, w, h * 0.3, w * 0.03, 'rgba(109,31,58,0.6)');
      cut(c, 'fist', w * 0.54, h * 1.06, { h: h * 1.03, edge: K.cream, edgeW: w * 0.012 });
      block(c, 'RISE', w * 0.5, h * 0.91, w * 0.36, K.cream, K.wine, w * 0.02);
      wear(c, w, h, 4);
    },
  },
  'never-just-sport': {
    title: 'Sport is never just sport',
    needs: ['silver', 'fist', 'fist2'],
    paint(c, w, h) {
      fillBg(c, w, h, K.cream);
      [K.red, K.sun, K.duke, K.green].forEach((col, i) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(0, h * (0.58 + i * 0.1));
        c.bezierCurveTo(w * 0.3, h * (0.46 + i * 0.1), w * 0.7, h * (0.74 + i * 0.08), w, h * (0.54 + i * 0.1));
        c.lineTo(w, h);
        c.lineTo(0, h);
        c.fill();
      });
      block(c, 'LOOK HOW INCREDIBLE', w / 2, h * 0.11, h * 0.17, K.ink, K.bone, 0, 'center', w * 0.92);
      block(c, 'SPORT IS', w / 2, h * 0.27, h * 0.18, K.red, K.ink, h * 0.008, 'center', w * 0.8);
      cut(c, 'silver', w * 0.24, h * 1.22, { h: h * 0.72, edge: K.cream });
      cut(c, 'fist2', w * 0.77, h * 1.22, { h: h * 0.86, edge: K.cream });
      cut(c, 'fist', w * 0.5, h * 1.36, { h: h * 0.97, edge: K.cream });
      wear(c, w, h, 1);
    },
  },
  thesis: {
    title: 'Love the game / Question the system',
    needs: ['flag', 'gymnast', 'handshake', 'crutches'],
    paint(c, w, h) {
      const m = w / 2;
      fillBg(c, m, h, K.sun);
      c.fillStyle = K.night;
      c.fillRect(m, 0, m, h);
      c.save();
      c.beginPath();
      c.rect(0, 0, m, h);
      c.clip();
      burst(c, m * 0.5, h * 0.55, w, 22, 'rgba(255,244,214,0.4)');
      crowd(c, 0, h * 0.82, m, h * 0.2, w * 0.04, [K.wine, K.red, K.orange, K.violet], 9, 0.4);
      cut(c, 'gymnast', m * 0.44, h * 0.6, { w: m * 0.82, edge: K.cream });
      cut(c, 'flag', m * 0.5, h * 1.06, { w: m * 0.9, edge: K.cream });
      c.restore();
      c.save();
      c.beginPath();
      c.rect(m, 0, m, h);
      c.clip();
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
      cut(c, 'handshake', m * 1.5, h * 0.58, { w: m * 0.94, edge: K.sky, edgeW: h * 0.004 });
      fill(c, 'sideline', m, h * 0.6, m, h * 0.4, 0.45, 0.2, 1.05);
      c.fillStyle = K.coral;
      c.fillRect(m, h * 0.585, m, h * 0.015);
      c.restore();
      c.fillStyle = K.cream;
      c.fillRect(m - w * 0.004, 0, w * 0.008, h);
      c.fillStyle = K.sun;
      c.fillRect(0, 0, m, h * 0.17);
      block(c, 'LOVE THE GAME', m * 0.5, h * 0.09, h * 0.14, K.wine, '#fff0c8', h * 0.006, 'center', m * 0.88);
      c.fillStyle = K.night;
      c.fillRect(m, 0, m, h * 0.17);
      block(c, 'MEET THE PERSON', m * 1.5, h * 0.09, h * 0.12, K.cream, '#0a0f20', h * 0.008, 'center', m * 0.9);
      wear(c, w, h, 41);
    },
  },
  asset: {
    title: 'Who pays?',
    needs: ['crutches'],
    paint(c, w, h) {
      fillBg(c, w, h, K.sun);
      fill(c, 'crutches', 0, h * 0.02, w, h * 0.84, 0.43, 0.2);
      fade(c, 0, h * 0.66, w, h * 0.86, '#16203a');
      c.fillStyle = K.night;
      c.fillRect(0, h * 0.855, w, h * 0.145);
      c.fillStyle = K.sun;
      c.fillRect(0, 0, w, h * 0.022);
      block(c, 'MORE GAMES.', w / 2, h * 0.8, w * 0.17, K.cream, K.ink, w * 0.008, 'center', w * 0.9);
      block(c, 'SAME BODY.', w / 2, h * 0.875, w * 0.17, K.sun, K.ink, w * 0.008, 'center', w * 0.9);
      c.fillStyle = K.cream;
      for (let i = 0; i < 46; i++) c.fillRect(w * (0.08 + i * 0.0185), h * 0.93, w * (0.004 + ((i * 7) % 5) * 0.002), h * 0.05);
      wear(c, w, h, 22);
    },
  },
  iverson: {
    title: 'Crossover',
    needs: ['dribble'],
    paint(c, w, h) {
      fillBg(c, w, h, '#3a0d4a');
      burst(c, w * 0.6, h * 0.6, w * 1.4, 18, 'rgba(200,52,47,0.35)');
      spray(c, w * 0.6, h * 0.6, w * 0.6, '#f08bb0', 0.4);
      cut(c, 'dribble', w * 0.42, h * 1.02, { h: h * 0.82, flip: true, inks: ['#6b3fa0'], alpha: 0.6 });
      cut(c, 'dribble', w * 0.5, h * 1.02, { h: h * 0.84, flip: true, inks: ['#ef5b46'], alpha: 0.7 });
      cut(c, 'dribble', w * 0.56, h * 1.02, { h: h * 0.86, inks: ['#1f0d38', '#4a1f78', '#8a3f9a', '#ef5b46', '#f2b62f', '#f5ecd8'], edge: '#1f0d38' });
      block(c, 'CROSS', w * 0.03, h * 0.1, h * 0.17, K.cream, '#1f0d38', h * 0.012, 'left');
      block(c, 'OVER', w * 0.03, h * 0.25, h * 0.17, K.sun, '#1f0d38', h * 0.012, 'left');
      wear(c, w, h, 12);
    },
  },
  clark: {
    title: 'You either fit in or you get lost',
    needs: ['cover'],
    paint(c, w, h) {
      fillBg(c, w, h, K.night);
      fill(c, 'cover', 0, 0, w, h, 0.5, 0.5);
      // sprayed colour let into the edges, so the page becomes a wall
      c.save();
      c.globalCompositeOperation = 'soft-light';
      spray(c, 0, h * 0.35, w * 0.6, K.orange, 0.8);
      spray(c, w, h * 0.85, w * 0.6, K.violet, 0.7);
      c.restore();
      for (let i = 0; i < 4; i++) {
        c.fillStyle = [K.coral, K.sun, K.teal, K.violet][i];
        c.fillRect(0, h * (0.972 + i * 0.007), w, h * 0.007);
      }
      wear(c, w, h, 14, 0.7);
    },
  },
  pacquiao: {
    title: 'In the ring',
    needs: ['boxers'],
    paint(c, w, h) {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#f2b62f');
      g.addColorStop(0.42, '#ef7a3c');
      g.addColorStop(0.62, '#0f4f7d');
      g.addColorStop(1, '#0b2a52');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      burst(c, w * 0.5, h * 0.36, h, 16, 'rgba(255,224,138,0.45)');
      disc(c, w * 0.5, h * 0.36, w * 0.42, K.cream);
      for (let i = 0; i < 3; i++) {
        c.fillStyle = [K.red, K.cream, K.duke][i];
        c.fillRect(0, h * (0.46 + i * 0.13), w, h * 0.014);
      }
      cut(c, 'boxers', w * 0.5, h * 0.87, { w: w * 0.98, edge: K.cream, edgeW: w * 0.01 });
      c.fillStyle = '#0b2a52';
      c.fillRect(0, h * 0.84, w, h * 0.16);
      crowd(c, 0, h * 0.96, w, h * 0.05, w * 0.06, ['#16203a', '#1f2f57', '#0f4f7d'], 5, 0.3);
      block(c, 'TWO CORNERS', w / 2, h * 0.885, w * 0.15, K.cream, K.ink, w * 0.008, 'center', w * 0.9);
      block(c, 'ONE RING', w / 2, h * 0.945, w * 0.12, K.sun, K.ink, w * 0.007, 'center', w * 0.9);
      wear(c, w, h, 15);
    },
  },
  'pacquiao-west': {
    title: 'Home corners',
    needs: ['boxers'],
    paint(c, w, h) {
      fillBg(c, w, h, K.night);
      burst(c, w * 0.7, h * 0.1, h * 1.2, 26, 'rgba(111,179,217,0.16)');
      cut(c, 'boxers', w * 0.5, h * 0.86, { h: h * 0.82, flip: true, inks: ['#16203a', '#1f2f57', '#0a4f9e', '#6fb3d9', '#f5ecd8'] });
      crowd(c, 0, h * 0.82, w, h * 0.2, w * 0.07, [K.coral, K.sun, K.sky, K.cream, K.orange], 8, 0.5);
      c.fillStyle = K.night;
      c.fillRect(0, h * 0.715, w, h * 0.1);
      block(c, 'HOME CORNERS', w / 2, h * 0.765, w * 0.15, K.sun, K.ink, w * 0.008, 'center', w * 0.9);
      wear(c, w, h, 16);
    },
  },
  ninth: {
    title: 'Our court',
    needs: ['face'],
    paint(c, w, h) {
      fillBg(c, w, h, K.violet);
      burst(c, w * 0.5, h * 0.5, h, 24, 'rgba(58,13,74,0.6)');
      disc(c, w * 0.5, h * 0.46, w * 0.47, K.sun);
      cut(c, 'face', w * 0.5, h * 0.82, { w: w * 0.98, inks: ['#2a0d45', '#6b3fa0', '#c9557a', '#ef8a5b', '#f2b62f', '#f5ecd8'], edge: '#2a0d45' });
      c.fillStyle = '#2a0d45';
      c.fillRect(0, h * 0.81, w, h * 0.19);
      drips(c, 0, h * 0.8, w, h * 0.05, '#2a0d45', 12);
      for (let i = 0; i < 4; i++) ring(c, w * 0.5, h * 1.05, w * (0.3 + i * 0.08), 'rgba(242,182,47,0.5)', w * 0.012);
      block(c, 'OUR', w / 2, h * 0.08, w * 0.3, K.cream, '#2a0d45', w * 0.016);
      block(c, 'COURT', w / 2, h * 0.89, w * 0.3, K.cream, K.coral, w * 0.016, 'center', w * 0.92);
      wear(c, w, h, 17);
    },
  },
  famous: {
    title: 'Who owns the image?',
    needs: ['face', 'flag', 'lifter', 'runner', 'dribble', 'sprinter', 'claiborne', 'fist'],
    paint(c, w, h) {
      fillBg(c, w, h, '#16131f');
      const pal = [
        ['#1b1714', '#c8342f', '#f2b62f', '#fff0c8'],
        ['#16203a', '#1f8a83', '#6fb3d9', '#e6f4f2'],
        ['#3a0d4a', '#c9557a', '#f08bb0', '#ffe6ee'],
        ['#12503f', '#2f7d4f', '#b9d44a', '#f5ffd0'],
        ['#2a1650', '#6b3fa0', '#b9a2e0', '#f3ecff'],
        ['#5b1a12', '#e8742c', '#f2b62f', '#fff5dc'],
      ];
      // name, then the head: centre and size as fractions of the cut-out's width
      const heads: [string, number, number, number][] = [
        ['face', 0.55, 0.52, 0.95],
        ['flag', 0.573, 0.31, 0.2],
        ['lifter', 0.36, 0.22, 0.5],
        ['runner', 0.36, 0.25, 0.75],
        ['dribble', 0.635, 0.15, 0.27],
        ['claiborne', 0.53, 0.17, 0.5],
        ['sprinter', 0.14, 0.12, 0.3],
        ['fist', 0.55, 0.78, 0.5],
      ];
      const cw = w / 4;
      const ch = (h * 0.88) / 7;
      for (let i = 0; i < 28; i++) {
        const [name, fx, fy, fs] = heads[(i * 3 + Math.floor(i / 4)) % 8];
        const p = pal[(i * 5 + Math.floor(i / 4) * 2) % 6];
        const x = (i % 4) * cw;
        const y = Math.floor(i / 4) * ch;
        const im = IMG.get(name)!;
        const s = (cw * 0.92) / (im.width * fs);
        c.save();
        c.beginPath();
        c.rect(x + 3, y + 3, cw - 6, ch - 6);
        c.clip();
        c.fillStyle = p[2];
        c.fillRect(x, y, cw, ch);
        burst(c, x + cw / 2, y + ch / 2, cw, 14, 'rgba(255,255,255,0.18)', i);
        c.imageSmoothingQuality = 'high';
        c.drawImage(stencilled(name, p), x + cw / 2 - im.width * fx * s, y + ch / 2 - im.width * fy * s, im.width * s, im.height * s);
        c.restore();
      }
      text(c, 'ATTENTION IS', w * 0.5, h * 0.918, FONT.display(w * 0.1), K.cream, 'center', w * 0.92);
      text(c, 'A PRODUCT', w * 0.5, h * 0.967, FONT.display(w * 0.095), K.sun, 'center', w * 0.92);
      wear(c, w, h, 50);
    },
  },
  data: {
    title: 'Personal best',
    needs: ['sprinter'],
    paint(c, w, h) {
      fillBg(c, w, h, K.teal);
      burst(c, w * 0.55, h * 0.5, h, 20, 'rgba(20,90,90,0.5)');
      disc(c, w * 0.52, h * 0.42, w * 0.4, K.sun);
      for (let i = 0; i < 7; i++) poly(c, [[0, h * (0.74 + i * 0.04)], [w, h * (0.7 + i * 0.05)], [w, h * (0.706 + i * 0.05)], [0, h * (0.746 + i * 0.04)]], 'rgba(245,236,216,0.8)');
      for (let i = 3; i > 0; i--) cut(c, 'sprinter', w * (0.5 + i * 0.07), h * 0.9, { w: w * 0.96, inks: ['#f5ecd8'], alpha: 0.13 });
      cut(c, 'sprinter', w * 0.5, h * 0.9, { w: w * 0.96, edge: K.cream, edgeW: w * 0.01 });
      block(c, 'PERSONAL', w / 2, h * 0.075, w * 0.19, K.cream, '#0c3f42', w * 0.01, 'center', w * 0.9);
      block(c, 'BEST', w / 2, h * 0.175, w * 0.19, K.cream, '#0c3f42', w * 0.01, 'center', w * 0.9);
      wear(c, w, h, 21);
    },
  },
  scan: {
    title: 'Faster / watched',
    needs: ['runner'],
    paint(c, w, h) {
      fillBg(c, w, h, '#13233f');
      for (let i = 0; i < 6; i++) {
        c.strokeStyle = 'rgba(111,179,217,0.25)';
        c.lineWidth = 3;
        c.strokeRect(w * (0.04 + i * 0.05), h * (0.03 + i * 0.03), w * (0.92 - i * 0.1), h * (0.8 - i * 0.05));
      }
      spray(c, w * 0.5, h * 0.5, w * 0.7, '#6fb3d9', 0.35);
      cut(c, 'runner', w * 0.5, h * 0.87, { h: h * 0.82, edge: K.cream, edgeW: w * 0.007 });
      c.fillStyle = '#13233f';
      c.fillRect(0, h * 0.85, w, h * 0.15);
      // corner brackets, as a camera would draw them
      c.strokeStyle = K.lime;
      c.lineWidth = w * 0.012;
      for (const [x, y, sx, sy] of [[0.1, 0.05, 1, 1], [0.9, 0.05, -1, 1], [0.1, 0.83, 1, -1], [0.9, 0.83, -1, -1]]) {
        c.beginPath();
        c.moveTo(w * x, h * y + sy * w * 0.12);
        c.lineTo(w * x, h * y);
        c.lineTo(w * x + sx * w * 0.12, h * y);
        c.stroke();
      }
      block(c, 'FASTER', w / 2, h * 0.895, w * 0.17, K.cream, '#0a1224', w * 0.008);
      block(c, 'WATCHED', w / 2, h * 0.958, w * 0.17, K.lime, '#0a1224', w * 0.008);
      wear(c, w, h, 23);
    },
  },
  biles: {
    title: 'Greatness is not invulnerability',
    needs: ['runner'],
    paint(c, w, h) {
      fillBg(c, w, h, K.violet);
      for (let i = 0; i < 9; i++) ring(c, w * 0.5, h * 0.42, w * (0.14 + i * 0.075), [K.sun, K.coral, K.sky][i % 3], w * 0.02, i * 0.7, i * 0.7 + 4.4);
      cut(c, 'runner', w * 0.5, h * 1.12, { h: h * 1.08, edge: K.cream, edgeW: w * 0.008 });
      c.fillStyle = '#2a1650';
      c.fillRect(0, h * 0.8, w, h * 0.2);
      drips(c, 0, h * 0.79, w, h * 0.05, '#2a1650', 14);
      block(c, 'PERFORM', w / 2, h * 0.855, h * 0.09, K.sun, '#16092c', h * 0.006, 'center', w * 0.92);
      block(c, 'MORE', w / 2, h * 0.94, h * 0.09, K.cream, '#16092c', h * 0.006, 'center', w * 0.92);
      wear(c, w, h, 5);
    },
  },
  rest: {
    title: 'Rest is part of performance',
    needs: ['crutches'],
    paint(c, w, h) {
      fillBg(c, w, h, '#9ccfd6');
      fill(c, 'crutches', 0, 0, w, h * 0.84, 0.43, 0.2, 1.1, ['#0f3436', '#1f6f70', '#4aa79f', '#9ccfd6', '#e6efe0', '#fffaf0']);
      fade(c, 0, h * 0.66, w, h * 0.84, '#173a36');
      c.fillStyle = '#173a36';
      c.fillRect(0, h * 0.835, w, h * 0.165);
      title(c, w, h, 'RECOVERY', 'CENTER', K.cream, K.sun, '#0b211f', 0.875, 0.15);
      wear(c, w, h, 72);
    },
  },
  uniforms: {
    title: 'Who gets to decide what an athlete wears?',
    needs: ['dribble'],
    paint(c, w, h) {
      fillBg(c, w, h, '#f2d3c0');
      halftone(c, 0, 0, w, h * 0.5, w * 0.02, 'rgba(239,91,70,0.25)', false);
      disc(c, w * 0.56, h * 0.6, w * 0.38, K.teal);
      for (let i = 0; i < 4; i++) ring(c, w * 0.56, h * 0.6, w * (0.4 + i * 0.03), [K.sun, K.coral, K.violet, K.sky][i], w * 0.016);
      cut(c, 'dribble', w * 0.48, h * 1.01, { h: h * 0.76, edge: K.cream, edgeW: w * 0.009 });
      block(c, 'STRONGER.', w / 2, h * 0.075, h * 0.1, K.wine, '#fff0e4', h * 0.004, 'center', w * 0.92);
      block(c, 'FASTER.', w / 2, h * 0.18, h * 0.1, K.wine, '#fff0e4', h * 0.004, 'center', w * 0.92);
      wear(c, w, h, 6);
    },
  },
  obscured: {
    title: 'Who gets to run?',
    needs: ['flag'],
    paint(c, w, h) {
      fillBg(c, w, h, '#16203a');
      burst(c, w * 0.5, h * 0.55, w * 1.3, 24, 'rgba(111,179,217,0.22)');
      crowd(c, 0, h * 0.76, w, h * 0.12, w * 0.05, ['#1f2f57', '#2a3a66', '#0f4f7d'], 9, 0.5);
      cut(c, 'flag', w * 0.48, h * 0.9, { w: w * 0.98, edge: K.cream, edgeW: w * 0.007 });
      c.fillStyle = K.green;
      c.fillRect(0, h * 0.865, w, h * 0.135);
      c.fillStyle = K.sun;
      c.fillRect(0, h * 0.855, w, h * 0.012);
      block(c, 'THE ATHLETE', w / 2, h * 0.934, h * 0.11, K.cream, '#0f3f2a', h * 0.007, 'center', w * 0.92);
      wear(c, w, h, 18);
    },
  },
  voice: {
    title: 'The athlete has a voice',
    needs: ['salute'],
    paint(c, w, h) {
      fillBg(c, w, h, K.red);
      fill(c, 'salute', 0, 0, w, h * 0.86, 0.5, 0.36);
      fade(c, 0, h * 0.7, w, h * 0.84, '#8c1f1c');
      c.fillStyle = '#8c1f1c';
      c.fillRect(0, h * 0.835, w, h * 0.165);
      block(c, 'THE ATHLETE', w / 2, h * 0.845, h * 0.095, K.cream, K.ink, h * 0.008, 'center', w * 0.92);
      block(c, 'THE PERSON', w / 2, h * 0.938, h * 0.095, K.sun, K.ink, h * 0.008, 'center', w * 0.92);
      wear(c, w, h, 19);
    },
  },
  ticket: {
    title: 'The handshake',
    needs: ['handshake'],
    paint(c, w, h) {
      fillBg(c, w, h, '#0f5a40');
      burst(c, w * 0.5, h * 0.5, w, 26, 'rgba(20,110,80,0.55)');
      // a pitch under the stage
      c.strokeStyle = 'rgba(245,236,216,0.6)';
      c.lineWidth = w * 0.006;
      c.strokeRect(w * 0.04, h * 0.1, w * 0.92, h * 0.66);
      ring(c, w * 0.5, h * 0.43, w * 0.2, 'rgba(245,236,216,0.6)', w * 0.006);
      spray(c, w * 0.5, h * 0.4, w * 0.5, '#f2b62f', 0.6);
      cut(c, 'handshake', w * 0.5, h * 0.77, { w: w * 0.98, edge: K.cream, edgeW: w * 0.006 });
      c.fillStyle = '#072019';
      c.fillRect(0, h * 0.76, w, h * 0.24);
      block(c, 'THE PRICE OF', w / 2, h * 0.825, h * 0.1, K.cream, K.ink, h * 0.005, 'center', w * 0.9);
      block(c, 'THE GLOBAL GAME', w / 2, h * 0.925, h * 0.12, K.sun, K.ink, h * 0.006, 'center', w * 0.9);
      wear(c, w, h, 24);
    },
  },
  community: {
    title: 'Everybody plays',
    needs: ['lifter', 'flag', 'runner', 'claiborne', 'gymnast', 'dribble'],
    paint(c, w, h) {
      fillBg(c, w, h, '#c9a56a');
      for (let i = 0; i < 5; i++) poly(c, [[0, h * (0.2 + i * 0.16)], [w, h * (0.1 + i * 0.18)], [w, h * (0.2 + i * 0.18)], [0, h * (0.28 + i * 0.16)]], ['#b5533a', '#c98a3f', '#5f8a7a', '#8a6a9a', '#b5533a'][i]);
      cut(c, 'flag', w * 0.5, h * 0.75, { w: w * 0.75, edge: '#e6dac0' });
      cut(c, 'runner', w * 0.87, h * 1.08, { h: h * 0.72, edge: '#e6dac0' });
      cut(c, 'lifter', w * 0.64, h * 1.02, { h: h * 0.4, edge: '#e6dac0' });
      cut(c, 'dribble', w * 0.34, h * 1.02, { h: h * 0.44, edge: '#e6dac0' });
      cut(c, 'claiborne', w * 0.1, h * 1.02, { h: h * 0.66, edge: '#e6dac0' });
      block(c, 'EVERYBODY', w * 0.5, h * 0.1, w * 0.16, K.cream, '#6a3a22', w * 0.008);
      block(c, 'PLAYS', w * 0.5, h * 0.22, w * 0.16, K.cream, '#6a3a22', w * 0.008);
      c.fillStyle = 'rgba(214,190,150,0.28)';
      c.fillRect(0, 0, w, h);
      wear(c, w, h, 74, 2.4);
    },
  },
  suni: {
    title: 'Layers',
    needs: ['beam'],
    paint(c, w, h) {
      fillBg(c, w, h, K.cream);
      const bands = [K.duke, K.coral, K.teal, K.sun, K.violet, K.red];
      const band = (y: number, i: number) => {
        c.fillStyle = bands[i % 6];
        c.fillRect(0, y, w, h * 0.055);
        for (let x = 0; x < 10; x++) {
          c.save();
          c.translate(w * (x + 0.5) * 0.1, y + h * 0.0275);
          if (i % 2) poly(c, [[-w * 0.03, w * 0.022], [0, -w * 0.026], [w * 0.03, w * 0.022]], K.cream);
          else {
            c.rotate(Math.PI / 4);
            c.fillStyle = K.cream;
            c.fillRect(-w * 0.022, -w * 0.022, w * 0.044, w * 0.044);
            c.fillStyle = bands[(i + 1) % 6];
            c.fillRect(-w * 0.011, -w * 0.011, w * 0.022, w * 0.022);
          }
          c.restore();
        }
      };
      for (let i = 0; i < 3; i++) band(h * (0.015 + i * 0.07), i);
      for (let i = 0; i < 3; i++) band(h * (0.79 + i * 0.07), i + 3);
      fill(c, 'beam', 0, h * 0.225, w, h * 0.555, 0.5, 0.5);
      c.fillStyle = K.sun;
      c.fillRect(0, h * 0.22, w, h * 0.01);
      c.fillRect(0, h * 0.775, w, h * 0.01);
      wear(c, w, h, 20);
    },
  },
  play: {
    title: 'I got next',
    needs: ['claiborne', 'dribble', 'gymnast', 'sprinter'],
    paint(c, w, h) {
      fillBg(c, w, h, K.coral);
      disc(c, w * 0.15, h * 0.28, w * 0.36, K.sun);
      disc(c, w * 0.95, h * 0.4, w * 0.42, K.teal);
      disc(c, w * 0.4, h * 0.75, w * 0.46, K.pink);
      disc(c, w * 0.98, h * 0.9, w * 0.3, K.lime);
      disc(c, 0, h * 0.95, w * 0.24, K.violet);
      cut(c, 'gymnast', w * 0.66, h * 0.44, { w: w * 0.6, edge: K.cream });
      cut(c, 'claiborne', w * 0.2, h * 0.66, { h: h * 0.5, edge: K.cream });
      cut(c, 'sprinter', w * 0.68, h * 0.74, { h: h * 0.32, edge: K.cream });
      cut(c, 'dribble', w * 0.48, h * 1.02, { h: h * 0.4, edge: K.cream });
      block(c, 'I GOT NEXT', w / 2, h * 0.06, w * 0.2, K.cream, K.wine, w * 0.011, 'center', w * 0.92);
      wear(c, w, h, 25);
    },
  },
  flight: {
    title: 'Flight',
    needs: ['gymnast', 'fist2', 'sprinter', 'claiborne'],
    paint(c, w, h) {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1a2a6c');
      g.addColorStop(0.55, '#2f8fc2');
      g.addColorStop(1, '#8fd0c8');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,0.88)';
      for (const [x, y, s] of [[0.2, 0.22, 1], [0.82, 0.36, 1.1], [0.15, 0.55, 1.2], [0.8, 0.7, 0.9]]) {
        for (const [a, b, r] of [[-0.1, 0, 0.07], [0, -0.02, 0.1], [0.11, 0, 0.07]]) {
          c.beginPath();
          c.arc(w * (x + a * s), h * y + w * b, w * r * s, 0, Math.PI * 2);
          c.fill();
        }
      }
      cut(c, 'sprinter', w * 0.48, h * 0.99, { w: w * 0.86, edge: K.cream, flip: true });
      cut(c, 'claiborne', w * 0.4, h * 0.74, { h: h * 0.4, edge: K.cream, rot: 6 });
      cut(c, 'gymnast', w * 0.5, h * 0.36, { w: w * 0.94, edge: K.cream, rot: -8 });
      wear(c, w, h, 26);
    },
  },
  supporters: {
    title: 'We sing',
    needs: ['flag'],
    paint(c, w, h) {
      fillBg(c, w, h, '#0f3f33');
      crowd(c, 0, 0, w, h, h * 0.16, [K.red, K.cream, K.sun, '#1f6b52', K.sky, K.orange], 7, 0.5);
      c.fillStyle = 'rgba(15,63,51,0.75)';
      c.fillRect(0, h * 0.3, w, h * 0.42);
      disc(c, w * 0.5, h * 0.5, h * 0.62, '#0f3f33');
      cut(c, 'flag', w * 0.5, h * 1.02, { h: h * 1.0, edge: K.cream });
      block(c, 'WE SING FOR', w * 0.155, h * 0.51, h * 0.22, K.cream, '#072019', h * 0.016, 'center', w * 0.27);
      block(c, 'EVERYONE', w * 0.845, h * 0.51, h * 0.22, K.cream, '#072019', h * 0.016, 'center', w * 0.27);
      wear(c, w, h, 11, 0.5);
    },
  },
  barbell: {
    title: 'Many kinds of strong',
    needs: ['lifter'],
    paint(c, w, h) {
      fillBg(c, w, h, '#1b1714');
      for (let i = 0; i < 24; i++) poly(c, [[i * w * 0.05 - 60, 0], [i * w * 0.05 - 20, 0], [i * w * 0.05 + 60, h], [i * w * 0.05 + 20, h]], i % 2 ? '#2a1a18' : '#1b1714');
      const plate = (x: number, r: number, col: string) => {
        disc(c, x, h * 0.5, r, col);
        ring(c, x, h * 0.5, r * 0.82, 'rgba(0,0,0,0.25)', r * 0.06);
        disc(c, x, h * 0.5, r * 0.3, '#2a2622');
        disc(c, x, h * 0.5, r * 0.12, '#d8d4cc');
      };
      c.fillStyle = '#cfcac0';
      c.fillRect(0, h * 0.475, w, h * 0.05);
      plate(w * 0.06, h * 0.46, K.red);
      plate(w * 0.94, h * 0.46, K.duke);
      disc(c, w * 0.5, h * 0.55, h * 0.54, K.red);
      cut(c, 'lifter', w * 0.5, h * 1.01, { h: h * 0.99, edge: K.cream, edgeW: h * 0.012 });
      block(c, 'BIGGER.', w * 0.25, h * 0.26, h * 0.24, K.sun, '#6d1f3a', h * 0.016, 'center', w * 0.22);
      block(c, 'STRONGER.', w * 0.75, h * 0.26, h * 0.24, K.sun, '#6d1f3a', h * 0.016, 'center', w * 0.22);
      wear(c, w, h, 13);
    },
  },
  lift: {
    title: 'Chalk up',
    needs: ['lifter'],
    paint(c, w, h) {
      fillBg(c, w, h, K.sun);
      const inks = [
        ['#2a1650', '#6b3fa0', '#b9a2e0', '#f5ecd8'],
        ['#0c3f42', '#1f8a83', '#6fb3d9', '#f5ecd8'],
        ['#5b1a12', '#c8342f', '#ef8a5b', '#fff0c8'],
        ['#16203a', '#0a4f9e', '#6fb3d9', '#f5ecd8'],
        ['#3a0d4a', '#c9557a', '#f08bb0', '#ffe6ee'],
      ];
      for (let i = 0; i < 5; i++) {
        c.save();
        c.beginPath();
        c.rect((i * w) / 5, 0, w / 5 - 4, h);
        c.clip();
        c.fillStyle = [K.sun, K.coral, K.lime, K.orange, K.sky][i];
        c.fillRect((i * w) / 5, 0, w / 5, h);
        burst(c, (i + 0.5) * (w / 5), h * 0.5, w, 18, 'rgba(255,255,255,0.22)');
        cut(c, 'lifter', (i + 0.5) * (w / 5), h * 1.02, { h: h * 0.98, inks: inks[i], flip: i % 2 === 1 });
        c.restore();
      }
      wear(c, w, h, 61, 0.4);
    },
  },
  measure: {
    title: 'Measured',
    needs: ['fist', 'fist2', 'silver', 'runner', 'lifter', 'claiborne'],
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
      // silhouettes only: measured, and no longer anyone in particular
      ['silver', 'runner', 'claiborne', 'lifter', 'fist2', 'fist'].forEach((n, i) => {
        const x = w * (0.1 + i * 0.16);
        c.save();
        c.beginPath();
        c.rect(x - h * 0.26, h * 0.08, h * 0.52, h * 0.88);
        c.clip();
        cut(c, n, x, h * 0.96, { h: h * (n === 'lifter' ? 0.5 : 0.84), inks: ['#1b1714'], alpha: 0.82 });
        c.restore();
        c.strokeStyle = K.red;
        c.lineWidth = 3;
        c.strokeRect(x - h * 0.26, h * 0.08, h * 0.52, h * 0.88);
      });
      wear(c, w, h, 31, 0.4);
    },
  },
  bodies: {
    title: 'All of them athletes',
    needs: ['lifter', 'flag', 'runner', 'claiborne', 'gymnast', 'dribble', 'sprinter', 'boxers', 'fist', 'fist2', 'silver'],
    paint(c, w, h) {
      const g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#f2b62f');
      g.addColorStop(0.5, '#ef5b46');
      g.addColorStop(1, '#6b3fa0');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const P: [string, number, number][] = [['lifter', 0.055, 0.86], ['sprinter', 0.165, 0.86], ['claiborne', 0.262, 0.95], ['flag', 0.365, 0.92], ['runner', 0.468, 1.05], ['dribble', 0.56, 0.9], ['gymnast', 0.675, 0.82], ['boxers', 0.785, 0.92], ['silver', 0.862, 0.86], ['fist', 0.908, 1.0], ['fist2', 0.955, 0.92]];
      for (const [n, x, s] of P) cut(c, n, w * x, h * 1.01, { h: h * s, edge: K.cream, edgeW: h * 0.012 });
      wear(c, w, h, 32, 0.4);
    },
  },
};

/** The painting for a wall: the photograph when it is there, the drawn mural when it is not. */
/* ------------------------------------------------------------------ street walls: one per exposed side wall */
const WALL_WORDS = ['HOOP', 'RUN', 'JUMP', 'PLAY', 'FLOW', 'RISE', 'CITY', 'SPRINT', 'GAME', 'BOUNCE', 'SWING', 'LIFT', 'GOAL', 'SPIN'];
const WALL_INKS: [string, string, string, string][] = [
  [K.night, K.red, K.coral, K.cream],
  [K.wine, K.violet, K.sun, K.cream],
  [K.night, K.duke, K.sky, K.cream],
  [K.ink, K.green, K.lime, K.cream],
  [K.wine, K.red, K.sun, K.bone],
  [K.night, K.violet, K.lilac, K.cream],
];
const WALL_PHOTOS = ['dribble', 'gymnast', 'fist', 'runner', 'lifter', 'sprinter', 'silver', 'boxers', 'salute', 'beam', 'fist2', 'claiborne'];
/** A wall-sized painting built from the photograph stencils; no two neighbours share a photograph or a palette. */
export function wallArt(i: number): Mural {
  return {
    title: 'Street wall',
    paint(c, w, h) {
      const ink = WALL_INKS[i % WALL_INKS.length];
      const word = WALL_WORDS[(i * 5) % WALL_WORDS.length];
      const photo = WALL_PHOTOS[(i * 7) % WALL_PHOTOS.length];
      const bg = [K.sun, K.coral, K.sky, K.cream, K.lilac, K.lime][(i * 5 + 1) % 6];
      fillBg(c, w, h, bg);
      const style = i % 4;
      if (style === 0) burst(c, w * 0.5, h * 0.58, Math.max(w, h) * 1.2, 22, 'rgba(255,255,255,0.3)');
      if (style === 1) for (let k = 0; k < 7; k++) ring(c, w * 0.5, h * 0.5, Math.min(w, h) * (0.1 + k * 0.09), [ink[1], K.cream, ink[2]][k % 3], Math.min(w, h) * 0.03);
      if (style === 2) {
        for (let k = 0; k < 9; k++) {
          c.fillStyle = [ink[1], ink[2], K.cream][k % 3];
          c.beginPath();
          c.moveTo(-w * 0.2 + k * w * 0.2, h);
          c.lineTo(w * 0.15 + k * w * 0.2, 0);
          c.lineTo(w * 0.24 + k * w * 0.2, 0);
          c.lineTo(-w * 0.1 + k * w * 0.2, h);
          c.fill();
        }
      }
      if (style === 3) {
        c.fillStyle = ink[1];
        c.fillRect(0, h * 0.55, w, h * 0.45);
        disc(c, w * 0.5, h * 0.5, Math.min(w, h) * 0.36, ink[2]);
      }
      if (IMG.get(photo)) {
        const im = IMG.get(photo)!;
        const k = Math.min((w * 0.96) / im.width, (h * 0.72) / im.height);
        cut(c, photo, w * 0.5, h * 0.8, { h: im.height * k, inks: ink, edge: K.cream, edgeW: w * 0.01, flip: i % 2 === 1 });
      }
      const fs = Math.min(h * 0.2, (w * 1.7) / word.length);
      block(c, word, w / 2, h * 0.88, fs, style === 2 ? ink[0] : K.cream, style === 2 ? K.cream : ink[0], fs * 0.06, 'center', w * 0.9);
      spray(c, w * 0.12, h * 0.96, w * 0.12, ink[2], 60);
      drips(c, 0, h * 0.98, w, h * 0.02, ink[1], 9);
      wear(c, w, h, 100 + i);
    },
  };
}

export function muralFor(key: string): Mural | undefined {
  if (key.startsWith('wall-')) return wallArt(Number(key.slice(5)));
  if (key.startsWith('power-')) return POWER_MURALS[key];
  const p = SPEC[key];
  return p && p.needs.every((n) => IMG.has(n)) ? p : MURALS[key];
}
export const releasePhotoCache = () => cache.clear();
export const PHOTO_MURAL_KEYS = Object.keys(SPEC);
export const PHOTO_NAMES = Object.keys(FILES).map((f) => f.split('/').pop()!.replace('.webp', ''));
export const photoNeeds = (key: string) => SPEC[key]?.needs ?? [];

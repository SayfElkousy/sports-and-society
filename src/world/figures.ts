/**
 * Painted athletes: an articulated, cel-shaded figure for murals, posters and courts.
 * Poses are joint angles, so every body keeps its proportions. Faces are never drawn: people are
 * told apart by movement, number, hair, clothing and the symbols around them.
 *
 * Angles are degrees in the picture plane for a figure facing right: 0 hangs straight down,
 * 90 points forward (right), 180 points up, -90 points back.
 */
type C = CanvasRenderingContext2D;

export interface Pose {
  /** torso lean, positive = forward */
  lean: number;
  /** half-width of the shoulders and hips: 0.05 in profile, 0.11 square-on */
  sh: number;
  hip: number;
  /** [upper, fore] for the near and far arm */
  armN: [number, number];
  armF: [number, number];
  /** [thigh, shin, foot] for the near and far leg */
  legN: [number, number, number];
  legF: [number, number, number];
  head?: number;
  /** rotate the whole figure (flips, twists) */
  spin?: number;
}

export const POSES = {
  dunk: { lean: 10, sh: 0.085, hip: 0.05, armN: [158, 172], armF: [40, 105], legN: [58, -38, 50], legF: [-12, -62, 10], head: 14 },
  layup: { lean: 6, sh: 0.07, hip: 0.045, armN: [165, 178], armF: [35, 80], legN: [85, -10, 70], legF: [-18, -30, 30], head: 18 },
  jumper: { lean: -3, sh: 0.07, hip: 0.045, armN: [128, 172], armF: [120, 165], legN: [14, -16, 55], legF: [2, -20, 45], head: 10 },
  crossover: { lean: 34, sh: 0.1, hip: 0.06, armN: [10, 62], armF: [-42, -8], legN: [70, -6, 85], legF: [-38, -70, 60], head: 4 },
  drive: { lean: 26, sh: 0.085, hip: 0.05, armN: [28, 80], armF: [-50, 20], legN: [62, -22, 70], legF: [-42, -70, 40], head: 0 },
  sprint: { lean: 14, sh: 0.06, hip: 0.04, armN: [-58, 28], armF: [58, 138], legN: [78, -18, 70], legF: [-36, -78, 10], head: 2 },
  stride: { lean: 8, sh: 0.06, hip: 0.04, armN: [52, 130], armF: [-48, 30], legN: [-30, -66, 25], legF: [48, -4, 80], head: 2 },
  kick: { lean: -14, sh: 0.085, hip: 0.05, armN: [-70, -55], armF: [72, 92], legN: [64, 46, 115], legF: [-10, -22, 80], head: 10 },
  bicycle: { lean: -10, sh: 0.085, hip: 0.05, armN: [-50, -30], armF: [60, 70], legN: [100, 78, 130], legF: [40, -30, 70], head: 12, spin: -96 },
  header: { lean: 14, sh: 0.085, hip: 0.05, armN: [-64, -20], armF: [66, 120], legN: [-20, -62, 10], legF: [8, -40, 30], head: -6 },
  guard: { lean: 10, sh: 0.085, hip: 0.06, armN: [52, 152], armF: [78, 158], legN: [-24, -34, 78], legF: [34, 4, 88], head: 4 },
  punch: { lean: 18, sh: 0.1, hip: 0.06, armN: [94, 92], armF: [60, 150], legN: [-36, -42, 72], legF: [44, 2, 88], head: 2 },
  split: { lean: -4, sh: 0.075, hip: 0.05, armN: [128, 140], armF: [-138, -150], legN: [96, 92, 98], legF: [-94, -92, -88], head: 8 },
  twist: { lean: 4, sh: 0.06, hip: 0.04, armN: [118, 36], armF: [104, 22], legN: [4, 0, 10], legF: [-3, -5, 8], head: 10, spin: 152 },
  tuck: { lean: 34, sh: 0.06, hip: 0.04, armN: [52, 70], armF: [44, 60], legN: [122, -18, 50], legF: [112, -26, 45], head: -16, spin: 108 },
  beam: { lean: 0, sh: 0.095, hip: 0.05, armN: [100, 94], armF: [-100, -94], legN: [4, -2, 20], legF: [72, 70, 78], head: 4 },
  fist: { lean: 0, sh: 0.105, hip: 0.06, armN: [172, 178], armF: [-8, 2], legN: [7, 2, 60], legF: [-7, -2, -50], head: -14 },
  stand: { lean: 0, sh: 0.105, hip: 0.06, armN: [12, 4], armF: [-12, -4], legN: [6, 2, 60], legF: [-6, -2, -50], head: 0 },
  speak: { lean: 4, sh: 0.1, hip: 0.06, armN: [40, 128], armF: [-14, 20], legN: [6, 2, 60], legF: [-8, -2, 40], head: 6 },
  march: { lean: 8, sh: 0.07, hip: 0.045, armN: [150, 168], armF: [-24, 12], legN: [28, 2, 86], legF: [-20, -32, 60], head: 4 },
  press: { lean: 0, sh: 0.11, hip: 0.07, armN: [150, 184], armF: [-150, -184], legN: [16, 4, 70], legF: [-16, -4, -70], head: 0 },
  deadlift: { lean: 48, sh: 0.085, hip: 0.06, armN: [2, 0], armF: [2, 0], legN: [44, -20, 84], legF: [38, -24, 84], head: 18 },
  flex: { lean: 0, sh: 0.115, hip: 0.06, armN: [98, 188], armF: [-98, -188], legN: [12, 3, 60], legF: [-12, -3, -60], head: 0 },
  cheer: { lean: -4, sh: 0.1, hip: 0.06, armN: [152, 164], armF: [-152, -166], legN: [10, -4, 60], legF: [-12, -8, -30], head: 6 },
  serve: { lean: -10, sh: 0.09, hip: 0.055, armN: [150, 196], armF: [140, 160], legN: [18, -26, 60], legF: [-10, -28, 70], head: 24 },
  swing: { lean: 12, sh: 0.095, hip: 0.06, armN: [66, 96], armF: [74, 100], legN: [-26, -34, 70], legF: [32, 10, 88], head: 4 },
  skate: { lean: 40, sh: 0.085, hip: 0.055, armN: [18, 62], armF: [48, 70], legN: [60, -14, 88], legF: [-44, -56, 60], head: -14 },
  sit: { lean: 10, sh: 0.085, hip: 0.06, armN: [30, 60], armF: [20, 55], legN: [84, 2, 88], legF: [78, -4, 88], head: 12 },
  teach: { lean: 8, sh: 0.085, hip: 0.055, armN: [98, 112], armF: [70, 100], legN: [8, -2, 80], legF: [-10, -8, 80], head: 10 },
  hug: { lean: 6, sh: 0.085, hip: 0.055, armN: [80, 84], armF: [110, 80], legN: [6, 0, 80], legF: [-8, -4, 80], head: 4 },
} satisfies Record<string, Pose>;
export type PoseName = keyof typeof POSES;

export interface Look {
  skin?: string;
  top?: string;
  trim?: string;
  shorts?: string;
  shoe?: string;
  sock?: string;
  hair?: string;
  hairStyle?: 'fade' | 'afro' | 'bun' | 'braids' | 'cap' | 'hijab' | 'short' | 'pony' | 'bald' | 'helmet';
  num?: string;
  /** sleeve and leg coverage, 0 bare to 1 full length */
  sleeve?: number;
  leg?: number;
  glove?: string;
  band?: string;
  /** flat silhouette in one colour */
  flat?: string;
  outline?: string;
  outlineW?: number;
  /** multiply-darkened side; 0 turns shading off */
  shadeK?: number;
  ball?: 'basket' | 'soccer' | 'none';
  stripes?: string;
}

type Pt = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const step = (p: Pt, deg: number, len: number): Pt => [p[0] + Math.sin(rad(deg)) * len, p[1] + Math.cos(rad(deg)) * len];
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export interface Joints {
  pelvis: Pt; neck: Pt; head: Pt; headA: number;
  shN: Pt; shF: Pt; elN: Pt; elF: Pt; wrN: Pt; wrF: Pt;
  hipN: Pt; hipF: Pt; knN: Pt; knF: Pt; anN: Pt; anF: Pt; toN: Pt; toF: Pt;
}

/** Forward kinematics in figure units (1 = standing height), pelvis at the origin, y down. */
export function solve(p: Pose): Joints {
  const up = 180 - p.lean;
  const pelvis: Pt = [0, 0];
  const neck = step(pelvis, up, 0.29);
  const px = Math.cos(rad(p.lean));
  const py = Math.sin(rad(p.lean));
  const chest = step(pelvis, up, 0.265);
  const shN: Pt = [chest[0] + px * p.sh, chest[1] + py * p.sh];
  const shF: Pt = [chest[0] - px * p.sh, chest[1] - py * p.sh];
  const hipN: Pt = [px * p.hip, py * p.hip];
  const hipF: Pt = [-px * p.hip, -py * p.hip];
  const elN = step(shN, p.armN[0], 0.165);
  const wrN = step(elN, p.armN[1], 0.155);
  const elF = step(shF, p.armF[0], 0.165);
  const wrF = step(elF, p.armF[1], 0.155);
  const knN = step(hipN, p.legN[0], 0.245);
  const anN = step(knN, p.legN[1], 0.235);
  const knF = step(hipF, p.legF[0], 0.245);
  const anF = step(knF, p.legF[1], 0.235);
  const headA = p.lean * 0.5 - (p.head ?? 0);
  const head = step(neck, 180 - headA, 0.1);
  const j: Joints = { pelvis, neck, head, headA, shN, shF, elN, elF, wrN, wrF, hipN, hipF, knN, knF, anN, anF, toN: step(anN, p.legN[2], 0.1), toF: step(anF, p.legF[2], 0.1) };
  if (p.spin) {
    const c = Math.cos(rad(p.spin));
    const s = Math.sin(rad(p.spin));
    for (const k of Object.keys(j) as (keyof Joints)[]) {
      if (k === 'headA') continue;
      const [x, y] = j[k] as Pt;
      (j[k] as Pt) = [x * c - (y + 0.12) * s, x * s + (y + 0.12) * c - 0.12];
    }
    j.headA -= -p.spin;
  }
  return j;
}

/** Lighten or darken a hex colour. */
export function tone(hex: string, k: number): string {
  if (hex[0] !== '#') return hex;
  const n = parseInt(hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k <= 1 ? v * k : v + (255 - v) * (k - 1))));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Path of a tapered limb: the hull of two circles. */
function limbPath(c: C, a: Pt, b: Pt, ra: number, rb: number) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const d = Math.hypot(dx, dy) || 1e-6;
  const ang = Math.atan2(dy, dx);
  const off = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d)));
  c.moveTo(a[0] + Math.cos(ang + off) * ra, a[1] + Math.sin(ang + off) * ra);
  c.arc(a[0], a[1], ra, ang + off, ang - off, false);
  c.arc(b[0], b[1], rb, ang - off, ang + off, false);
  c.closePath();
}

/**
 * Draw a figure. (x, y) is where the lowest foot rests, h its standing height in pixels.
 * Returns the joints in canvas space, so murals can attach gloves, balls, ribbons and lines.
 */
export function athlete(c: C, x: number, y: number, h: number, pose: PoseName | Pose, look: Look = {}, opts: { flip?: boolean; anchor?: 'feet' | 'pelvis'; rot?: number } = {}): Joints {
  const p: Pose = typeof pose === 'string' ? POSES[pose] : pose;
  const j = solve(p);
  const low = Math.max(j.toN[1], j.toF[1], j.anN[1], j.anF[1]) + 0.03;
  const oy = opts.anchor === 'pelvis' ? 0 : -low;
  const fx = opts.flip ? -1 : 1;
  const L = { skin: '#8a5a3c', top: '#c8423a', shorts: '#1f2a44', shoe: '#f6f0e2', hair: '#1d1714', hairStyle: 'fade', sleeve: 0, leg: 0, shadeK: 0.72, ...look } as Required<Pick<Look, 'skin' | 'top' | 'shorts' | 'shoe' | 'hair' | 'hairStyle' | 'sleeve' | 'leg' | 'shadeK'>> & Look;
  c.save();
  c.translate(x, y);
  if (opts.rot) c.rotate(rad(opts.rot));
  c.scale(h * fx, h);
  c.translate(0, oy);
  c.lineJoin = 'round';

  const flat = L.flat;
  // Shapes queue up per body part, so one outline runs round the whole part and the light side is
  // continuous across its joints.
  let queue: { path: () => void; color: string; light: Pt }[] = [];
  const fill = (path: () => void, color: string, light: Pt = [0.014, -0.012]) => void queue.push({ path, color, light });
  const flush = () => {
    const q = queue;
    queue = [];
    if (L.outline) {
      c.strokeStyle = L.outline;
      c.lineWidth = L.outlineW ?? 0.022;
      for (const s of q) {
        c.beginPath();
        s.path();
        c.stroke();
      }
    }
    for (let i = 0; i < q.length; ) {
      let n = i;
      while (n < q.length && q[n].color === q[i].color) n++;
      const run = q.slice(i, n);
      const col = q[i].color;
      c.save();
      c.beginPath();
      for (const s of run) s.path();
      c.clip();
      c.fillStyle = flat ?? (L.shadeK ? tone(col, L.shadeK) : col);
      c.fillRect(-3, -3, 6, 6);
      if (!flat && L.shadeK) {
        c.fillStyle = col;
        for (const s of run) {
          c.save();
          c.translate(s.light[0], s.light[1]);
          c.beginPath();
          s.path();
          c.fill();
          c.restore();
        }
      }
      c.restore();
      i = n;
    }
  };
  const limb = (a: Pt, b: Pt, ra: number, rb: number, color: string) => fill(() => limbPath(c, a, b, ra, rb), color, [0.015, -0.011]);

  const arm = (sh: Pt, el: Pt, wr: Pt, far: boolean) => {
    const hexSkin = far && !flat ? toHex(tone(L.skin, 0.82)) : L.skin;
    const topC = far && !flat ? toHex(tone(L.top, 0.84)) : L.top;
    limb(sh, el, 0.045, 0.034, hexSkin);
    limb(el, mix(el, wr, 0.35), 0.034, 0.037, hexSkin);
    limb(mix(el, wr, 0.3), wr, 0.037, 0.022, hexSkin);
    const hr = L.glove ? 0.056 : 0.029;
    const tip = mix(el, wr, 1.14);
    fill(() => limbPath(c, wr, tip, hr * 0.86, hr), L.glove ?? hexSkin);
    if (L.sleeve > 0) {
      const s = L.sleeve;
      if (s <= 0.5) limb(sh, mix(sh, el, s * 2), 0.054, 0.048, topC);
      else {
        limb(sh, el, 0.052, 0.043, topC);
        limb(el, mix(el, wr, (s - 0.5) * 2 * 0.95), 0.043, 0.032, topC);
      }
    }
    if (L.band && !flat) limb(mix(el, wr, 0.8), mix(el, wr, 0.93), 0.027, 0.026, L.band);
    flush();
  };
  const leg = (hip: Pt, kn: Pt, an: Pt, to: Pt, far: boolean) => {
    const skin = far && !flat ? toHex(tone(L.skin, 0.82)) : L.skin;
    const sh = far && !flat ? toHex(tone(L.shorts, 0.82)) : L.shorts;
    const shoe = far && !flat ? toHex(tone(L.shoe, 0.86)) : L.shoe;
    const heel = mix(an, to, -0.22);
    limb(hip, kn, 0.068, 0.045, skin);
    const calf = mix(kn, an, 0.32);
    limb(kn, calf, 0.044, 0.051, skin);
    limb(calf, an, 0.051, 0.027, skin);
    if (L.sock) limb(mix(kn, an, 0.62), an, 0.042, 0.031, far ? toHex(tone(L.sock, 0.86)) : L.sock);
    fill(() => limbPath(c, [heel[0], heel[1] + 0.006], [to[0], to[1] + 0.008], 0.034, 0.025), shoe);
    if (L.leg >= 0.95) {
      limb(hip, kn, 0.074, 0.051, sh);
      limb(kn, calf, 0.051, 0.056, sh);
      limb(calf, mix(kn, an, 0.9), 0.056, 0.036, sh);
    } else {
      const t = 0.5 + L.leg * 0.5;
      limb(hip, mix(hip, kn, t), 0.077, L.leg > 0.3 ? 0.07 : 0.08, sh);
    }
    if (!far) limb(mix(j.hipF, j.hipN, 0.15), j.hipN, 0.07, 0.072, sh);
    flush();
    if (L.stripes && !flat && L.leg < 0.95) {
      c.strokeStyle = L.stripes;
      c.lineWidth = 0.018;
      c.lineCap = 'butt';
      c.beginPath();
      const e = mix(hip, kn, 0.5 + L.leg * 0.5);
      c.moveTo(hip[0], hip[1]);
      c.lineTo(e[0] + (e[0] - hip[0]) * 0.3, e[1] + (e[1] - hip[1]) * 0.3);
      c.stroke();
    }
  };

  arm(j.shF, j.elF, j.wrF, true);
  leg(j.hipF, j.knF, j.anF, j.toF, true);
  leg(j.hipN, j.knN, j.anN, j.toN, false);
  // neck
  limb(j.neck, mix(j.neck, j.head, 0.6), 0.038, 0.034, flat ? L.skin : toHex(tone(L.skin, 0.88)));
  flush();
  // torso
  const waistN = mix(j.shN, j.hipN, 0.62);
  const waistF = mix(j.shF, j.hipF, 0.62);
  const torso = () => {
    const n = 0.05;
    const ux = Math.cos(Math.atan2(j.shN[1] - j.shF[1], j.shN[0] - j.shF[0]));
    const uy = Math.sin(Math.atan2(j.shN[1] - j.shF[1], j.shN[0] - j.shF[0]));
    const o = (q: Pt, d: number): Pt => [q[0] + ux * d, q[1] + uy * d];
    const a = o(j.shF, -n * 0.85);
    const b = o(j.shN, n * 0.85);
    const w1 = o(waistN, 0.036);
    const w0 = o(waistF, -0.036);
    const h1 = o(j.hipN, 0.06);
    const h0 = o(j.hipF, -0.06);
    const nt = mix(j.neck, j.head, 0.12);
    c.moveTo(a[0], a[1]);
    c.quadraticCurveTo(mix(a, nt, 0.5)[0], mix(a, nt, 0.5)[1] - 0.022, nt[0], nt[1]);
    c.quadraticCurveTo(mix(b, nt, 0.5)[0], mix(b, nt, 0.5)[1] - 0.022, b[0], b[1]);
    c.bezierCurveTo(b[0] + ux * 0.02, b[1] + 0.07, w1[0], w1[1] - 0.05, w1[0], w1[1]);
    c.quadraticCurveTo(h1[0] - ux * 0.01, h1[1] - 0.04, h1[0], h1[1]);
    c.lineTo(h0[0], h0[1]);
    c.quadraticCurveTo(h0[0] + ux * 0.01, h0[1] - 0.04, w0[0], w0[1]);
    c.bezierCurveTo(w0[0], w0[1] - 0.05, a[0] - ux * 0.02, a[1] + 0.07, a[0], a[1]);
    c.closePath();
  };
  fill(torso, L.top, [0.032, -0.016]);
  flush();
  if (!flat && L.trim) {
    c.save();
    c.beginPath();
    torso();
    c.clip();
    c.strokeStyle = L.trim;
    c.lineWidth = 0.018;
    for (const [s, w] of [[j.shN, waistN], [j.shF, waistF]] as const) {
      c.beginPath();
      c.moveTo(s[0], s[1] - 0.02);
      c.lineTo(w[0], w[1]);
      c.stroke();
    }
    c.restore();
  }
  if (L.num && !flat) {
    const mid = mix(mix(j.shN, j.shF, 0.5), j.pelvis, 0.42);
    c.save();
    c.translate(mid[0], mid[1]);
    c.rotate(rad(p.lean + (p.spin ?? 0)));
    c.scale(fx / 100, 1 / 100);
    c.font = `800 ${Math.max(9, 16 * Math.min(1, p.sh / 0.085))}px "Barlow Condensed", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = L.trim ?? '#f6f0e2';
    c.fillText(L.num, 0, 0);
    c.restore();
  }

  // head
  c.save();
  c.translate(j.head[0], j.head[1]);
  c.rotate(rad(j.headA));
  const headPath = () => c.ellipse(0, 0, 0.054, 0.068, 0, 0, Math.PI * 2);
  const hs = L.hairStyle;
  const hc = flat ?? L.hair;
  if (hs === 'afro') fill(() => c.arc(-0.008, -0.03, 0.092, 0, Math.PI * 2), hc);
  if (hs === 'pony') fill(() => limbPath(c, [-0.045, -0.03], [-0.15, 0.04], 0.036, 0.012), hc);
  if (hs === 'braids') for (const d of [0, 1, 2]) fill(() => limbPath(c, [-0.03, -0.01 + d * 0.012], [-0.1 - d * 0.015, 0.06 + d * 0.03], 0.017, 0.01), hc);
  if (hs === 'hijab') fill(() => { c.ellipse(-0.012, 0.004, 0.074, 0.086, 0, 0, Math.PI * 2); }, hc);
  if (queue.length) flush();
  fill(headPath, L.skin, [0.016, -0.01]);
  // a jaw and nose in profile, just enough to say which way the person is looking
  fill(() => { c.moveTo(0.03, 0.02); c.quadraticCurveTo(0.072, 0.012, 0.058, -0.02); c.quadraticCurveTo(0.05, 0.05, 0.02, 0.066); c.closePath(); }, L.skin, [0.016, -0.01]);
  flush();
  const cap = (top: number, front: number) => {
    c.save();
    c.beginPath();
    c.rect(-0.2, -0.2, 0.4, 0.2 + top);
    c.moveTo(-0.2, top);
    c.lineTo(-0.012, top);
    c.lineTo(-0.03, 0.04);
    c.lineTo(-0.2, 0.04);
    c.closePath();
    c.clip();
    c.beginPath();
    c.ellipse(-0.004, -0.004, 0.059 + front, 0.073, 0, 0, Math.PI * 2);
    c.fillStyle = hc;
    c.fill();
    c.restore();
  };
  if (hs === 'fade') cap(-0.024, 0);
  else if (hs === 'short' || hs === 'pony' || hs === 'braids') cap(-0.016, 0.003);
  else if (hs === 'bun') {
    cap(-0.018, 0.002);
    fill(() => c.arc(-0.034, -0.076, 0.036, 0, Math.PI * 2), hc);
    flush();
  } else if (hs === 'afro') cap(-0.03, 0.01);
  else if (hs === 'cap') {
    cap(-0.02, 0.004);
    fill(() => limbPath(c, [0.02, -0.026], [0.1, -0.02], 0.012, 0.008), hc);
    flush();
  } else if (hs === 'hijab') {
    c.beginPath();
    c.ellipse(0.014, 0.004, 0.044, 0.058, 0, 0, Math.PI * 2);
    c.fillStyle = flat ?? L.skin;
    c.fill();
  } else if (hs === 'helmet') {
    fill(() => c.ellipse(-0.006, -0.014, 0.076, 0.08, 0, 0, Math.PI * 2), hc);
    flush();
    c.beginPath();
    c.moveTo(0.02, 0.0);
    c.lineTo(0.08, 0.0);
    c.lineTo(0.07, 0.05);
    c.lineTo(0.02, 0.06);
    c.closePath();
    c.fillStyle = flat ?? L.skin;
    c.fill();
  }
  if (L.band && !flat && hs !== 'hijab' && hs !== 'helmet') {
    c.strokeStyle = L.band;
    c.lineWidth = 0.02;
    c.beginPath();
    c.moveTo(-0.056, -0.024);
    c.lineTo(0.056, -0.03);
    c.stroke();
  }
  c.restore();

  arm(j.shN, j.elN, j.wrN, false);

  // canvas-space joints for attachments
  const r0 = rad(opts.rot ?? 0);
  const out = { headA: j.headA } as Joints;
  for (const k of Object.keys(j) as (keyof Joints)[]) {
    if (k === 'headA') continue;
    const [a, b] = j[k] as Pt;
    const px = a * h * fx;
    const py = (b + oy) * h;
    (out[k] as Pt) = [x + px * Math.cos(r0) - py * Math.sin(r0), y + px * Math.sin(r0) + py * Math.cos(r0)];
  }
  c.restore();
  return out;
}

function toHex(rgb: string) {
  if (rgb[0] === '#') return rgb;
  const m = rgb.match(/\d+/g)!.map(Number);
  return `#${m.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export const SKINS = ['#5b3a29', '#7a4b32', '#8f5d3f', '#a9734f', '#c08c63', '#d9ae88', '#e8c6a4', '#6b4331'];

/** A painted ball. */
export function ball(c: C, x: number, y: number, r: number, kind: 'basket' | 'soccer' | 'tennis' = 'basket') {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fillStyle = kind === 'basket' ? '#d8742e' : kind === 'tennis' ? '#d3dc4a' : '#f6f3ea';
  c.fill();
  c.save();
  c.clip();
  c.fillStyle = kind === 'basket' ? '#a9531c' : 'rgba(40,40,60,0.2)';
  c.beginPath();
  c.arc(-r * 0.3, r * 0.35, r * 1.05, 0, Math.PI * 2);
  c.arc(r * 0.22, -r * 0.25, r * 1.1, 0, Math.PI * 2, true);
  c.fill();
  c.strokeStyle = '#221a16';
  c.lineWidth = r * 0.09;
  if (kind === 'basket') {
    c.beginPath();
    c.moveTo(-r, 0);
    c.quadraticCurveTo(0, r * 0.25, r, 0);
    c.moveTo(0, -r);
    c.quadraticCurveTo(r * 0.25, 0, 0, r);
    c.stroke();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(s * r * 1.25, 0, r * 0.95, 0, Math.PI * 2);
      c.stroke();
    }
  } else if (kind === 'soccer') {
    const pent = (cx: number, cy: number, pr: number, a0: number) => {
      c.beginPath();
      for (let i = 0; i < 5; i++) c.lineTo(cx + Math.cos(a0 + (i * Math.PI * 2) / 5) * pr, cy + Math.sin(a0 + (i * Math.PI * 2) / 5) * pr);
      c.closePath();
      c.fillStyle = '#221a16';
      c.fill();
    };
    pent(0, 0, r * 0.36, -Math.PI / 2);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      pent(Math.cos(a) * r * 1.0, Math.sin(a) * r * 1.0, r * 0.36, a + Math.PI);
      c.beginPath();
      c.moveTo(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36);
      c.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7);
      c.stroke();
    }
  }
  c.restore();
  c.restore();
}

/**
 * PAINTINGS FOR KROC GYM, the combat-sports headquarters: fight posters, the fighter cards (front and back),
 * the octagon mat, the ring apron, the office sign, the labels of the outer cage, the event-night screen, and
 * THE HAND, the recurring symbol of control over something other people create and love.
 * Images and labels only. The fighters on the cards are invented; no painting carries a statistic or claim
 * about any real promotion. The author's writing does the explaining.
 */
import { FONT, text } from './draw';
import { athlete } from './figures';
import { INKS as K, burst, disc, fillBg, poly, ring, wear } from './murals';
import { rng } from './rng';

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const GOLD = '#d9b25a';
const GOLD_L = '#f4dc94';

/* ------------------------------------------------------------------ THE HAND */
export interface HandLook {
  skin?: string;
  sleeve?: string;
  cuff?: string;
  /** 0 open, fingers hanging; 1 curled round something */
  curl?: number;
  /** draw the gold cufflink */
  link?: boolean;
}
/**
 * A hand seen from above, fingers pointing down, coming in from a suit sleeve at the top. (x, y) is the
 * middle of the knuckles; `s` is the hand's width. Returns the fingertip positions (for strings).
 */
export function hand(c: C, x: number, y: number, s: number, rot = 0, look: HandLook = {}): [number, number][] {
  const L = { skin: '#c99a76', sleeve: '#1b2233', cuff: '#f2efe6', curl: 0, link: true, ...look };
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const u = s / 100;
  // the sleeve and the shirt cuff, coming from above
  poly(c, [[-46 * u, -150 * u], [46 * u, -150 * u], [40 * u, -58 * u], [-40 * u, -58 * u]], L.sleeve);
  c.fillStyle = 'rgba(255,255,255,0.07)';
  c.fillRect(-30 * u, -150 * u, 10 * u, 92 * u);
  // a light edge so the sleeve reads against a dark wall
  c.strokeStyle = 'rgba(244,220,148,0.55)';
  c.lineWidth = 2.5 * u;
  c.beginPath();
  c.moveTo(-46 * u, -150 * u);
  c.lineTo(-40 * u, -58 * u);
  c.moveTo(46 * u, -150 * u);
  c.lineTo(40 * u, -58 * u);
  c.stroke();
  poly(c, [[-41 * u, -62 * u], [41 * u, -62 * u], [39 * u, -40 * u], [-39 * u, -40 * u]], L.cuff);
  if (L.link) {
    disc(c, 24 * u, -51 * u, 5.5 * u, GOLD);
    disc(c, 24 * u, -51 * u, 2.5 * u, GOLD_L);
  }
  // the back of the hand
  c.fillStyle = L.skin;
  c.beginPath();
  c.moveTo(-36 * u, -42 * u);
  c.lineTo(36 * u, -42 * u);
  c.quadraticCurveTo(48 * u, -10 * u, 44 * u, 8 * u);
  c.lineTo(-44 * u, 8 * u);
  c.quadraticCurveTo(-46 * u, -14 * u, -36 * u, -42 * u);
  c.fill();
  // four fingers, slightly different lengths, hanging down (shorter and knuckled when curled)
  const tips: [number, number][] = [];
  const lens = [52, 62, 60, 48];
  const xs = [-31, -11, 10, 30];
  for (let i = 0; i < 4; i++) {
    const len = lens[i] * (1 - L.curl * 0.55) * u;
    const fx = xs[i] * u;
    const fw = (i === 3 ? 15 : 18) * u;
    c.fillStyle = L.skin;
    c.beginPath();
    c.moveTo(fx - fw / 2, 0);
    c.lineTo(fx - fw / 2 + 1 * u, len);
    c.arc(fx + 0.5 * u, len, fw / 2 - 0.5 * u, Math.PI, 0, true);
    c.lineTo(fx + fw / 2, 0);
    c.closePath();
    c.fill();
    // a knuckle crease and a nail
    c.fillStyle = 'rgba(80,40,20,0.22)';
    c.fillRect(fx - fw * 0.32, len * 0.42, fw * 0.64, 1.6 * u);
    c.fillStyle = 'rgba(255,240,230,0.35)';
    c.beginPath();
    c.ellipse(fx + 0.5 * u, len - 2 * u, fw * 0.28, 5 * u, 0, 0, TAU);
    c.fill();
    tips.push([fx, len + fw / 2]);
  }
  // the thumb, angled in from the side
  c.fillStyle = L.skin;
  c.save();
  c.translate(42 * u, -18 * u);
  c.rotate(-0.55 - L.curl * 0.5);
  c.beginPath();
  c.moveTo(-9 * u, 0);
  c.lineTo(-8 * u, 40 * u);
  c.arc(0, 40 * u, 8.5 * u, Math.PI, 0, true);
  c.lineTo(9 * u, 0);
  c.closePath();
  c.fill();
  c.restore();
  // shade on the side away from the light
  c.fillStyle = 'rgba(40,20,10,0.16)';
  c.fillRect(-44 * u, -40 * u, 10 * u, 48 * u);
  c.restore();
  // fingertips in canvas space
  return tips.map(([tx, ty]) => [x + tx * Math.cos(rot) - ty * Math.sin(rot), y + tx * Math.sin(rot) + ty * Math.cos(rot)]);
}

/* ------------------------------------------------------------------ posters */
const FIGHT_POSTERS = [
  { top: 'KROC', mid: 'FIGHT NIGHT', bot: 'SATURDAY · DOORS 7 PM', bg: ['#c8342f', '#3a0d10'], fg: '#f5ecd8' },
  { top: 'MAIN EVENT', mid: 'TITLE FIGHT', bot: 'FIVE ROUNDS · LIVE', bg: ['#1b2f5c', '#070b18'], fg: '#ffd060' },
  { top: 'AMATEUR', mid: 'OPEN SPARRING', bot: 'ALL WEIGHTS · THURSDAYS', bg: ['#f2b62f', '#8a4a12'], fg: '#14161c' },
  { top: 'WEIGH-IN', mid: 'FRIDAY NOON', bot: 'PUBLIC · FREE ENTRY', bg: ['#1f8a83', '#0a2a2a'], fg: '#f5ecd8' },
] as const;
export const FIGHT_POSTER_COUNT = FIGHT_POSTERS.length;
/** A fight-night poster: two fighters squaring up. Invented events only. */
export function fightPoster(i: number) {
  return (c: C, w: number, h: number) => {
    const p = FIGHT_POSTERS[i % FIGHT_POSTERS.length];
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, p.bg[0]);
    g.addColorStop(1, p.bg[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    burst(c, w * 0.5, h * 0.62, h, 22, 'rgba(255,255,255,0.08)');
    const skins = ['#8a5a3c', '#c99a76', '#5a3a26', '#e0b48e'];
    const a = skins[i % 4];
    const b = skins[(i + 2) % 4];
    athlete(c, w * 0.32, h * 0.8, h * 0.44, i % 2 ? 'punch' : 'guard', { skin: a, top: a, shorts: '#c8342f', glove: '#c8342f', sleeve: 0 });
    athlete(c, w * 0.68, h * 0.8, h * 0.44, 'guard', { skin: b, top: b, shorts: '#1f5fa8', glove: '#1f5fa8', sleeve: 0 }, { flip: true });
    text(c, p.top, w / 2, h * 0.08, FONT.display(h * 0.065), p.fg, 'center', w * 0.9);
    text(c, p.mid, w / 2, h * 0.17, FONT.display(h * 0.105), p.fg, 'center', w * 0.92);
    c.fillStyle = 'rgba(0,0,0,0.55)';
    c.fillRect(0, h * 0.84, w, h * 0.16);
    text(c, p.bot, w / 2, h * 0.9, FONT.mono(h * 0.04), p.fg, 'center', w * 0.9);
    text(c, 'KROC GYM · BILES WAY', w / 2, h * 0.96, FONT.mono(h * 0.026), 'rgba(245,236,216,0.75)', 'center', w * 0.9);
    wear(c, w, h, 300 + i, 0.6);
  };
}

/** A wide fight-promotion billboard for the rooftops: a face-off and a belt. */
export function fightBillboard(c: C, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, '#3a0d10');
  g.addColorStop(0.5, '#14161c');
  g.addColorStop(1, '#0b1430');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  burst(c, w / 2, h * 0.6, w, 22, 'rgba(255,255,255,0.06)');
  athlete(c, w * 0.17, h * 0.98, h * 0.86, 'guard', { skin: '#8a5a3c', top: '#8a5a3c', shorts: '#c8342f', glove: '#c8342f', sleeve: 0 });
  athlete(c, w * 0.83, h * 0.98, h * 0.86, 'guard', { skin: '#e0b48e', top: '#e0b48e', shorts: '#1f5fa8', glove: '#1f5fa8', sleeve: 0 }, { flip: true });
  belt(c, w / 2, h * 0.62, w * 0.3);
  text(c, 'FIGHT NIGHT', w / 2, h * 0.2, FONT.display(h * 0.24), '#f5ecd8');
  text(c, 'LIVE · SATURDAY · KROC GYM', w / 2, h * 0.88, FONT.mono(h * 0.07), GOLD);
}

/* ------------------------------------------------------------------ the fighter cards (invented fighters) */
export const CARDS = [
  { role: 'CHAMPION', rank: 'C', weight: 'LIGHTWEIGHT', lb: '155 LB', w: 24, l: 2, tier: ['#f4dc94', '#8a6a2a'], skin: '#8a5a3c', shorts: '#c8342f', pose: 'guard' },
  { role: 'CONTENDER', rank: '#2', weight: 'WELTERWEIGHT', lb: '170 LB', w: 19, l: 4, tier: ['#e6e8ea', '#6b7480'], skin: '#c99a76', shorts: '#1f5fa8', pose: 'punch' },
  { role: 'CONTENDER', rank: '#5', weight: 'BANTAMWEIGHT', lb: '135 LB', w: 15, l: 3, tier: ['#e6e8ea', '#6b7480'], skin: '#5a3a26', shorts: '#1f8a83', pose: 'guard', hair: 'bun' },
  { role: 'PROSPECT', rank: '#14', weight: 'FEATHERWEIGHT', lb: '145 LB', w: 9, l: 0, tier: ['#e6a86a', '#6d3a1a'], skin: '#e0b48e', shorts: '#6b3fa0', pose: 'punch' },
  { role: 'VETERAN', rank: '#11', weight: 'HEAVYWEIGHT', lb: '265 LB', w: 31, l: 12, tier: ['#e6a86a', '#6d3a1a'], skin: '#a0704c', shorts: '#14161c', pose: 'guard' },
  { role: 'DEBUT', rank: 'NR', weight: 'FLYWEIGHT', lb: '125 LB', w: 6, l: 1, tier: ['#9fd4e8', '#245a7a'], skin: '#7a4a30', shorts: '#e8742c', pose: 'guard', hair: 'bun' },
] as const;

export function cardFront(i: number) {
  return (c: C, w: number, h: number) => {
    const d = CARDS[i];
    // a foil frame, then the dark card
    const fg = c.createLinearGradient(0, 0, w, h);
    fg.addColorStop(0, d.tier[0]);
    fg.addColorStop(0.5, d.tier[1]);
    fg.addColorStop(1, d.tier[0]);
    c.fillStyle = fg;
    c.fillRect(0, 0, w, h);
    const m = w * 0.05;
    const g = c.createLinearGradient(0, m, 0, h - m);
    g.addColorStop(0, '#20242e');
    g.addColorStop(1, '#0b0d12');
    c.fillStyle = g;
    c.fillRect(m, m, w - 2 * m, h - 2 * m);
    burst(c, w / 2, h * 0.42, h * 0.6, 18, 'rgba(255,255,255,0.05)');
    // the rank badge and the role
    disc(c, w * 0.2, h * 0.1, w * 0.12, d.tier[0]);
    text(c, d.rank, w * 0.2, h * 0.1 + 2, FONT.display(w * 0.12), '#14161c');
    text(c, d.role, w * 0.62, h * 0.08, FONT.display(w * 0.1), d.tier[0], 'center', w * 0.56);
    text(c, d.weight, w * 0.62, h * 0.13, FONT.mono(w * 0.05), '#cfd6de', 'center', w * 0.56);
    const hair = 'hair' in d ? d.hair : 'fade';
    athlete(c, w / 2, h * 0.66, h * 0.46, d.pose, { skin: d.skin, top: hair === 'bun' ? '#14161c' : d.skin, shorts: d.shorts, glove: d.shorts, sleeve: 0, hairStyle: hair });
    // the stat strip
    c.fillStyle = 'rgba(0,0,0,0.6)';
    c.fillRect(m, h * 0.7, w - 2 * m, h * 0.25);
    c.strokeStyle = d.tier[0];
    c.lineWidth = 2;
    c.strokeRect(m + 4, h * 0.7 + 4, w - 2 * m - 8, h * 0.25 - 8);
    const cols: [string, string][] = [
      ['RECORD', `${d.w}–${d.l}`],
      ['WINS', String(d.w)],
      ['LOSSES', String(d.l)],
      ['WEIGHT', d.lb],
    ];
    cols.forEach(([k, v], n) => {
      const x = m + ((w - 2 * m) * (n + 0.5)) / cols.length;
      text(c, k, x, h * 0.76, FONT.mono(w * 0.04), '#9aa4b0', 'center', (w - 2 * m) / cols.length - 6);
      text(c, v, x, h * 0.85, FONT.display(w * (n === 3 ? 0.07 : 0.1)), '#f5ecd8', 'center', (w - 2 * m) / cols.length - 6);
    });
    text(c, 'KROC FIGHT LEAGUE', w / 2, h * 0.92, FONT.mono(w * 0.035), d.tier[0]);
  };
}

/** The back of every card: paperwork, with the lines left blank. Labels only. */
export const CARD_BACK = ['CONTRACT', 'HEALTH', 'CAREER LENGTH', 'BARGAINING POWER', 'TRAINING COSTS', 'PERSONAL RISK'] as const;
export function cardBack(i: number) {
  return (c: C, w: number, h: number) => {
    const r = rng(40 + i);
    fillBg(c, w, h, '#efe9db');
    for (let k = 0; k < 900; k++) {
      c.fillStyle = r.chance(0.5) ? 'rgba(120,100,70,0.05)' : 'rgba(255,255,255,0.2)';
      c.fillRect(r.range(0, w), r.range(0, h), 2, 2);
    }
    c.strokeStyle = '#2a2622';
    c.lineWidth = 3;
    c.strokeRect(w * 0.05, h * 0.03, w * 0.9, h * 0.94);
    text(c, CARDS[i].role, w / 2, h * 0.09, FONT.display(w * 0.1), '#2a2622');
    text(c, CARDS[i].weight, w / 2, h * 0.14, FONT.mono(w * 0.045), '#6b6358');
    CARD_BACK.forEach((k, n) => {
      const y = h * (0.24 + n * 0.1);
      text(c, k, w * 0.1, y, FONT.mono(w * 0.05), '#2a2622', 'left', w * 0.8);
      c.strokeStyle = 'rgba(42,38,34,0.5)';
      c.lineWidth = 1.5;
      c.setLineDash([6, 6]);
      c.beginPath();
      c.moveTo(w * 0.1, y + h * 0.04);
      c.lineTo(w * 0.9, y + h * 0.04);
      c.stroke();
      c.setLineDash([]);
    });
    // two signature lines and a seal
    for (const [x, l] of [[0.3, 'FIGHTER'], [0.7, 'PROMOTION']] as const) {
      c.strokeStyle = '#2a2622';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(w * (x - 0.17), h * 0.9);
      c.lineTo(w * (x + 0.17), h * 0.9);
      c.stroke();
      text(c, l, w * x, h * 0.93, FONT.mono(w * 0.035), '#6b6358');
    }
    ring(c, w * 0.78, h * 0.83, w * 0.07, '#8a1f1c', 3);
    disc(c, w * 0.78, h * 0.83, w * 0.05, 'rgba(138,31,28,0.25)');
  };
}

/* ------------------------------------------------------------------ the octagon, the ring, the office */
export function octagonMat(c: C, w: number, h: number) {
  fillBg(c, w, h, '#14161c');
  const cx = w / 2;
  const cy = h / 2;
  const R = w * 0.49;
  const oct = (r: number) => Array.from({ length: 8 }, (_, i) => [cx + r * Math.cos(Math.PI / 8 + (i * TAU) / 8), cy + r * Math.sin(Math.PI / 8 + (i * TAU) / 8)] as [number, number]);
  poly(c, oct(R), '#1f2433');
  poly(c, oct(R * 0.94), '#262c3d');
  c.strokeStyle = '#c8342f';
  c.lineWidth = w * 0.012;
  c.beginPath();
  oct(R * 0.94).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.stroke();
  ring(c, cx, cy, R * 0.36, 'rgba(245,236,216,0.35)', w * 0.006);
  text(c, 'KROC', cx, cy - h * 0.02, FONT.display(h * 0.16), '#f5ecd8');
  text(c, 'FIGHT LEAGUE', cx, cy + h * 0.09, FONT.mono(h * 0.04), GOLD);
  // the corners: red and blue
  disc(c, cx - R * 0.66, cy + R * 0.66, R * 0.06, '#c8342f');
  disc(c, cx + R * 0.66, cy - R * 0.66, R * 0.06, '#1f5fa8');
  wear(c, w, h, 61, 0.8);
}
export function ringApron(c: C, w: number, h: number) {
  fillBg(c, w, h, '#8a1f1c');
  c.fillStyle = 'rgba(0,0,0,0.25)';
  c.fillRect(0, h * 0.82, w, h * 0.18);
  text(c, 'KROC BOXING', w / 2, h * 0.46, FONT.display(h * 0.62), '#f5ecd8', 'center', w * 0.92);
}
export function officeSign(c: C, w: number, h: number) {
  fillBg(c, w, h, '#14161c');
  c.strokeStyle = GOLD;
  c.lineWidth = 3;
  c.strokeRect(4, 4, w - 8, h - 8);
  text(c, 'PROMOTIONS · EXECUTIVE OFFICE', w / 2, h / 2 + 2, FONT.display(h * 0.56), GOLD_L, 'center', w * 0.92);
}
export function rosterWall(c: C, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1c1f27');
  g.addColorStop(1, '#0c0e13');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // spotlight pools behind where the cards hang
  for (let i = 0; i < 6; i++) {
    const x = w * (0.1 + i * 0.16);
    const gg = c.createRadialGradient(x, h * 0.55, 4, x, h * 0.55, h * 0.6);
    gg.addColorStop(0, 'rgba(255,224,160,0.22)');
    gg.addColorStop(1, 'rgba(255,224,160,0)');
    c.fillStyle = gg;
    c.fillRect(x - h * 0.6, 0, h * 1.2, h);
  }
  text(c, 'THE ROSTER', w * 0.5, h * 0.1, FONT.display(h * 0.11), '#f5ecd8');
  c.fillStyle = '#c8342f';
  c.fillRect(w * 0.42, h * 0.17, w * 0.16, h * 0.012);
  wear(c, w, h, 77, 0.6);
}
/** The back wall of the office: dark panelling, a belt in a case, and the hand. */
export function officeWall(c: C, w: number, h: number) {
  fillBg(c, w, h, '#3a2416');
  for (let i = 0; i < 9; i++) {
    c.fillStyle = i % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,220,170,0.05)';
    c.fillRect((w * i) / 9, 0, w / 9, h);
    c.fillStyle = 'rgba(0,0,0,0.3)';
    c.fillRect((w * i) / 9, 0, 3, h);
  }
  // a championship belt in a lit case
  const bx = w * 0.22;
  c.fillStyle = '#0e0f13';
  c.fillRect(bx - w * 0.13, h * 0.18, w * 0.26, h * 0.42);
  const lg = c.createRadialGradient(bx, h * 0.38, 4, bx, h * 0.38, w * 0.14);
  lg.addColorStop(0, 'rgba(255,230,170,0.35)');
  lg.addColorStop(1, 'rgba(255,230,170,0)');
  c.fillStyle = lg;
  c.fillRect(bx - w * 0.13, h * 0.18, w * 0.26, h * 0.42);
  belt(c, bx, h * 0.4, w * 0.22);
  // the hand, framed: holding the strings of a small figure
  const hx = w * 0.7;
  c.fillStyle = '#0e0f13';
  c.fillRect(hx - w * 0.16, h * 0.1, w * 0.32, h * 0.72);
  c.strokeStyle = GOLD;
  c.lineWidth = 4;
  c.strokeRect(hx - w * 0.16 + 6, h * 0.1 + 6, w * 0.32 - 12, h * 0.72 - 12);
  const tips = hand(c, hx, h * 0.3, w * 0.12, 0, { sleeve: '#2a2f3a' });
  puppet(c, tips, hx, h * 0.72, h * 0.22, '#c8342f');
}
/** a championship belt, seen from the front */
export function belt(c: C, x: number, y: number, w: number) {
  const h = w * 0.22;
  c.fillStyle = '#1a1a1a';
  c.fillRect(x - w / 2, y - h / 2, w, h);
  const g = c.createLinearGradient(x, y - h, x, y + h);
  g.addColorStop(0, GOLD_L);
  g.addColorStop(0.5, GOLD);
  g.addColorStop(1, '#7a5a20');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(x, y, w * 0.2, h * 0.9, 0, 0, TAU);
  c.fill();
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(x + s * w * 0.32, y, w * 0.09, h * 0.55, 0, 0, TAU);
    c.fill();
  }
  disc(c, x, y, h * 0.42, '#c8342f');
  disc(c, x, y, h * 0.2, GOLD_L);
}
/** strings from fingertips down to a small figure: the puppet */
export function puppet(c: C, tips: [number, number][], x: number, footY: number, h: number, col: string) {
  athlete(c, x, footY, h, 'guard', { flat: col });
  c.strokeStyle = 'rgba(240,230,210,0.75)';
  c.lineWidth = Math.max(1, h * 0.008);
  const ends: [number, number][] = [
    [x - h * 0.2, footY - h * 0.62],
    [x - h * 0.05, footY - h * 0.95],
    [x + h * 0.12, footY - h * 0.7],
    [x + h * 0.08, footY - h * 0.08],
  ];
  tips.forEach(([tx, ty], i) => {
    const [ex, ey] = ends[i % ends.length];
    c.beginPath();
    c.moveTo(tx, ty);
    c.lineTo(ex, ey);
    c.stroke();
  });
}

/* ------------------------------------------------------------------ the event-night screen over the cage */
export const FLOW = [
  { id: 'fan', label: 'FAN BUYS TICKET' },
  { id: 'event', label: 'EVENT' },
  { id: 'broadcast', label: 'BROADCAST' },
  { id: 'sponsor', label: 'SPONSORSHIP' },
  { id: 'promotion', label: 'PROMOTION' },
  { id: 'fighter', label: 'FIGHTER' },
] as const;
const NODE: Record<(typeof FLOW)[number]['id'], [number, number]> = {
  fan: [0.12, 0.78],
  event: [0.36, 0.78],
  broadcast: [0.3, 0.45],
  sponsor: [0.7, 0.45],
  promotion: [0.5, 0.18],
  fighter: [0.86, 0.78],
};
const EDGES: [keyof typeof NODE, keyof typeof NODE, number][] = [
  ['fan', 'event', 1],
  ['event', 'broadcast', 2],
  ['event', 'sponsor', 3],
  ['event', 'promotion', 4],
  ['broadcast', 'promotion', 4],
  ['sponsor', 'promotion', 4],
  ['promotion', 'fighter', 5],
];
/** The screen: a fight-night card while idle; the money's route, one step at a time, while `step` is set. */
export function jumbotron(c: C, w: number, h: number, step: number | null, t: number) {
  fillBg(c, w, h, '#07090d');
  if (step === null) {
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#3a0d10');
    g.addColorStop(1, '#0b1430');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    burst(c, w / 2, h * 0.55, w, 24, 'rgba(255,255,255,0.05)', t * 0.05);
    athlete(c, w * 0.3, h * 0.92, h * 0.62, 'guard', { flat: '#c8342f' });
    athlete(c, w * 0.7, h * 0.92, h * 0.62, 'guard', { flat: '#1f5fa8' }, { flip: true });
    text(c, 'KROC FIGHT NIGHT', w / 2, h * 0.14, FONT.display(h * 0.17), '#f5ecd8');
    text(c, 'LIVE FROM BILES WAY', w / 2, h * 0.27, FONT.mono(h * 0.05), GOLD);
    return;
  }
  // the route of the money, symbolic: every line the same width, no amounts
  const P = (id: keyof typeof NODE) => [NODE[id][0] * w, NODE[id][1] * h] as const;
  for (const [a, b, s] of EDGES) {
    if (s > step) continue;
    const [ax, ay] = P(a);
    const [bx, by] = P(b);
    c.strokeStyle = 'rgba(217,178,90,0.45)';
    c.lineWidth = h * 0.012;
    c.beginPath();
    c.moveTo(ax, ay);
    c.lineTo(bx, by);
    c.stroke();
    // coins moving along it
    for (let k = 0; k < 4; k++) {
      const u = (t * 0.35 + k / 4 + s * 0.13) % 1;
      disc(c, ax + (bx - ax) * u, ay + (by - ay) * u, h * 0.016, GOLD_L);
    }
  }
  FLOW.forEach((n, i) => {
    if (i > step) return;
    const [x, y] = P(n.id);
    const top = n.id === 'promotion';
    const bw = w * (top ? 0.24 : 0.2);
    const bh = h * 0.12;
    c.fillStyle = top ? GOLD : i === step ? '#f5ecd8' : '#1d222b';
    c.fillRect(x - bw / 2, y - bh / 2, bw, bh);
    c.strokeStyle = top ? GOLD_L : '#6fb3d9';
    c.lineWidth = 2;
    c.strokeRect(x - bw / 2, y - bh / 2, bw, bh);
    text(c, n.label, x, y + 2, FONT.display(h * 0.06), top || i === step ? '#14161c' : '#f5ecd8', 'center', bw - 10);
  });
  // fighters at street level, the promotion above
  text(c, step < 5 ? 'WHO GENERATES THE VALUE?' : 'WHO CONTROLS WHERE IT GOES?', w / 2, h * 0.94, FONT.display(h * 0.07), '#f5ecd8');
}

/* ------------------------------------------------------------------ chain link */
export function chainLink(c: C, w: number, h: number) {
  c.clearRect(0, 0, w, h);
  c.strokeStyle = 'rgba(30,32,36,0.95)';
  c.lineWidth = Math.max(2, w / 64);
  const s = w / 8;
  for (let i = -8; i < 16; i++) {
    c.beginPath();
    c.moveTo(i * s, 0);
    c.lineTo(i * s + h, h);
    c.stroke();
    c.beginPath();
    c.moveTo(i * s, 0);
    c.lineTo(i * s - h, h);
    c.stroke();
  }
}

/** the labels on the outer cage */
export const SYSTEM = ['CONTRACTS', 'PROMOTION', 'MATCHMAKING', 'PAY', 'MEDIA', 'RANKINGS', 'ACCESS'] as const;
export function systemLabel(word: string) {
  return (c: C, w: number, h: number) => {
    fillBg(c, w, h, '#f5ecd8');
    c.fillStyle = '#c8342f';
    c.fillRect(0, 0, w, h * 0.12);
    c.fillRect(0, h * 0.88, w, h * 0.12);
    text(c, word, w / 2, h / 2 + 2, FONT.display(h * 0.6), '#14161c', 'center', w * 0.92);
  };
}
export { K };

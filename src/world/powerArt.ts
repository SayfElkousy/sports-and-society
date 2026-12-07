/**
 * PAINTINGS FOR THE "WHO CONTROLS SPORT?" LAYER: the trophy wall and what is behind it, the back of the soccer
 * ground, the football concourse, the Clubhouse and a few street walls. Images, labels and numbers only. Every
 * number comes from FIGURES (the author's essays); no painting carries an explanation or a claim of its own.
 */
import { FIGURES } from '../content/exhibits';
import { FONT, text, drawTrophy } from './draw';
import { athlete } from './figures';
import { INKS as K, block, burst, crowd, disc, fillBg, halftone, poly, ring, wear, type Mural } from './murals';
import { rng } from './rng';
import { belt, hand, puppet } from './ufcArt';

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const GOLD = '#d9b25a';
const GOLD_D = '#8a6a2a';
const GOLD_L = '#f4dc94';

/** A cup with handles, on a base: the shared trophy shape (centre-bottom at x, y). */
export function cup(c: C, x: number, y: number, h: number, col: string, kind = 0) {
  c.save();
  c.translate(x, y);
  const s = h / 100;
  c.scale(s, s);
  c.fillStyle = col;
  c.beginPath();
  if (kind % 3 === 0) {
    // a tall cup with big ears
    c.moveTo(-24, -100);
    c.lineTo(24, -100);
    c.quadraticCurveTo(26, -52, 6, -44);
    c.lineTo(6, -24);
    c.lineTo(22, -14);
    c.lineTo(22, 0);
    c.lineTo(-22, 0);
    c.lineTo(-22, -14);
    c.lineTo(-6, -24);
    c.lineTo(-6, -44);
    c.quadraticCurveTo(-26, -52, -24, -100);
    c.fill();
    c.lineWidth = 7;
    c.strokeStyle = col;
    c.beginPath();
    c.ellipse(-30, -78, 12, 20, 0, Math.PI * 0.5, Math.PI * 1.5);
    c.stroke();
    c.beginPath();
    c.ellipse(30, -78, 12, 20, 0, Math.PI * 1.5, Math.PI * 0.5);
    c.stroke();
  } else if (kind % 3 === 1) {
    // a globe on a stem
    c.arc(0, -70, 24, 0, TAU);
    c.moveTo(-8, -48);
    c.lineTo(8, -48);
    c.lineTo(14, -10);
    c.lineTo(26, 0);
    c.lineTo(-26, 0);
    c.lineTo(-14, -10);
    c.closePath();
    c.fill();
  } else {
    // a jug
    c.moveTo(-18, -96);
    c.lineTo(18, -96);
    c.lineTo(14, -84);
    c.quadraticCurveTo(34, -60, 16, -30);
    c.lineTo(10, -16);
    c.lineTo(24, 0);
    c.lineTo(-24, 0);
    c.lineTo(-10, -16);
    c.lineTo(-16, -30);
    c.quadraticCurveTo(-34, -60, -14, -84);
    c.closePath();
    c.fill();
  }
  c.restore();
}

function confetti(c: C, w: number, h: number, seed: number, cols: string[], n = 260) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    c.save();
    c.translate(r.range(0, w), r.range(0, h));
    c.rotate(r.range(0, TAU));
    c.fillStyle = r.pick(cols);
    c.fillRect(-w * 0.004, -w * 0.0015, w * 0.008, w * 0.003);
    c.restore();
  }
}

/* ----------------------------------------------------------- the trophy wall: front */
export function trophyFront(c: C, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#5ec0ee');
  g.addColorStop(0.62, '#1c63b0');
  g.addColorStop(1, '#0d2a5a');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  burst(c, w * 0.5, h * 0.92, w * 1.1, 30, 'rgba(255,255,255,0.12)');
  halftone(c, 0, 0, w, h * 0.5, w * 0.018, 'rgba(255,255,255,0.16)', false);
  const n = Math.max(1, Math.min(20, Number(FIGURES.soccer.trophies) || 10));
  // a podium of cups, the tallest in the middle
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const mid = 1 - Math.abs(t - 0.5) * 2;
    const x = w * (0.07 + t * 0.86);
    const ht = h * (0.3 + mid * 0.34);
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.fillRect(x - w * 0.035, h * 0.8, w * 0.07, h * 0.02);
    cup(c, x + w * 0.006, h * 0.8 + h * 0.006, ht, 'rgba(8,20,48,0.45)', i);
    cup(c, x, h * 0.8, ht, GOLD, i);
    c.save();
    c.globalAlpha = 0.55;
    cup(c, x - ht * 0.05, h * 0.8 - ht * 0.02, ht * 0.86, GOLD_L, i);
    c.restore();
  }
  // the crowd with scarves up
  crowd(c, 0, h * 0.82, w, h * 0.2, h * 0.07, ['#0d2a5a', '#6fb3d9', '#f5ecd8', '#0a4f9e'], 12, 0.6);
  confetti(c, w, h * 0.7, 3, [GOLD_L, '#ffffff', '#6fb3d9', '#f2b62f']);
  wear(c, w, h, 21, 0.4);
}

/* ----------------------------------------------------------- the trophy wall: back */
export function trophyBack(c: C, w: number, h: number) {
  const F = FIGURES.soccer;
  fillBg(c, w, h, '#efe8d6');
  // ledger lines
  c.strokeStyle = 'rgba(40,90,160,0.18)';
  c.lineWidth = 1;
  for (let y = h * 0.04; y < h; y += h * 0.035) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(w, y);
    c.stroke();
  }
  c.strokeStyle = 'rgba(200,52,47,0.35)';
  c.beginPath();
  c.moveTo(w * 0.06, 0);
  c.lineTo(w * 0.06, h);
  c.stroke();
  // flows, left to right: three sources into one node into the club
  const node = (x: number, y: number, r: number, fill: string, draw?: () => void) => {
    disc(c, x, y, r, fill);
    ring(c, x, y, r, '#1b1714', r * 0.08);
    draw?.();
  };
  const flow = (x0: number, y0: number, x1: number, y1: number, wd: number, col: string) => {
    c.strokeStyle = col;
    c.lineWidth = wd;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x0, y0);
    c.bezierCurveTo((x0 + x1) / 2, y0, (x0 + x1) / 2, y1, x1, y1);
    c.stroke();
  };
  const L = [0.22, 0.5, 0.78].map((k) => h * k);
  const mid: [number, number] = [w * 0.5, h * 0.5];
  const club: [number, number] = [w * 0.82, h * 0.5];
  flow(w * 0.14, L[0], mid[0], mid[1] - h * 0.06, h * 0.05, 'rgba(217,178,90,0.85)');
  flow(w * 0.14, L[1], mid[0], mid[1], h * 0.08, 'rgba(217,178,90,0.85)');
  flow(w * 0.14, L[2], mid[0], mid[1] + h * 0.06, h * 0.05, 'rgba(217,178,90,0.85)');
  flow(mid[0], mid[1], club[0], club[1], h * 0.13, 'rgba(184,140,60,0.9)');
  // dollar marks riding the flows
  const r = rng(8);
  for (let i = 0; i < 26; i++) {
    const t = r.range(0.05, 0.95);
    const x = w * 0.14 + (club[0] - w * 0.14) * t;
    const y = h * 0.5 + Math.sin(t * 9 + i) * h * 0.12 * (1 - t);
    text(c, '$', x, y, FONT.display(h * 0.05), 'rgba(27,23,20,0.55)');
  }
  // sources: gold bars, a mine headframe, a tower
  node(w * 0.12, L[0], h * 0.085, '#f4dc94', () => {
    for (let i = 0; i < 3; i++) poly(c, [[w * 0.09 + i * h * 0.03, L[0] + h * 0.03], [w * 0.1 + i * h * 0.03, L[0] - h * 0.01], [w * 0.115 + i * h * 0.03, L[0] - h * 0.01], [w * 0.125 + i * h * 0.03, L[0] + h * 0.03]], GOLD_D);
  });
  node(w * 0.12, L[1], h * 0.085, '#e6dac0', () => {
    c.strokeStyle = '#1b1714';
    c.lineWidth = h * 0.008;
    c.beginPath();
    c.moveTo(w * 0.1, L[1] + h * 0.05);
    c.lineTo(w * 0.12, L[1] - h * 0.05);
    c.lineTo(w * 0.14, L[1] + h * 0.05);
    c.moveTo(w * 0.105, L[1] + h * 0.02);
    c.lineTo(w * 0.135, L[1] + h * 0.02);
    c.stroke();
    disc(c, w * 0.12, L[1] - h * 0.05, h * 0.015, '#1b1714');
  });
  node(w * 0.12, L[2], h * 0.085, '#cfe6ee', () => {
    c.fillStyle = '#1b1714';
    c.fillRect(w * 0.113, L[2] - h * 0.05, h * 0.03, h * 0.09);
    c.beginPath();
    c.arc(w * 0.12 + h * 0.003, L[2] - h * 0.05, h * 0.02, Math.PI, 0);
    c.fill();
  });
  // the middle node and the club
  node(mid[0], mid[1], h * 0.12, '#1b1714', () => text(c, '?', mid[0], mid[1] + h * 0.01, FONT.display(h * 0.14), GOLD_L));
  node(club[0], club[1], h * 0.15, '#6fb3d9', () => {
    c.fillStyle = '#0d2a5a';
    c.beginPath();
    c.moveTo(club[0] - h * 0.08, club[1] - h * 0.08);
    c.lineTo(club[0] + h * 0.08, club[1] - h * 0.08);
    c.lineTo(club[0] + h * 0.08, club[1] + h * 0.02);
    c.quadraticCurveTo(club[0], club[1] + h * 0.12, club[0] - h * 0.08, club[1] + h * 0.02);
    c.closePath();
    c.fill();
    disc(c, club[0], club[1] - h * 0.02, h * 0.03, '#f5ecd8');
  });
  // the author's numbers, as a ledger
  const rows: [string, string][] = [
    ['VALUATION', [F.valuationFrom && `${F.valuationFrom} (${F.valuationFromYear})`, F.valuationTo && `${F.valuationTo} (${F.valuationToYear})`].filter(Boolean).join('  →  ')],
    ['REVENUE', [F.revenueFrom, F.revenueTo].filter(Boolean).join('  →  ')],
    ['TRANSFER SPENDING', F.transferSpending],
    ['CHARGES', F.charges],
  ];
  rows
    .filter(([, v]) => v)
    .forEach(([k, v], i) => {
      const y = h * (0.12 + i * 0.075);
      text(c, k, w * 0.66, y, FONT.mono(h * 0.03), '#4b535d', 'left');
      text(c, v, w * 0.97, y, FONT.display(h * 0.05), '#1b1714', 'right');
    });
  wear(c, w, h, 22, 0.5);
}

/* ----------------------------------------------------------- the ownership wall */
export function ownershipWall(c: C, w: number, h: number) {
  fillBg(c, w, h, '#14161c');
  halftone(c, 0, h * 0.6, w, h * 0.4, w * 0.02, 'rgba(217,178,90,0.18)');
  const tiers: { y: number; label: string; r: number; col: string; n: number }[] = [
    { y: 0.17, label: 'CLUB', r: 0.07, col: '#6fb3d9', n: 1 },
    { y: 0.5, label: 'OWNERSHIP GROUP', r: 0.085, col: GOLD, n: 1 },
    { y: 0.83, label: 'POLITICAL / ECONOMIC POWER', r: 0.1, col: '#c8342f', n: 1 },
  ];
  // lines first, then the nodes over them
  c.strokeStyle = 'rgba(244,220,148,0.9)';
  c.lineWidth = h * 0.012;
  c.beginPath();
  c.moveTo(w / 2, h * 0.17);
  c.lineTo(w / 2, h * 0.83);
  c.stroke();
  for (const y of [0.33, 0.66]) {
    poly(c, [[w / 2 - h * 0.035, h * y - h * 0.02], [w / 2 + h * 0.035, h * y - h * 0.02], [w / 2, h * y + h * 0.035]], '#f4dc94');
  }
  // branches out of each lower tier: many small unlabelled boxes
  const r = rng(4);
  for (const [y, n, spread] of [[0.5, 6, 0.42], [0.83, 10, 0.46]] as const) {
    for (let i = 0; i < n; i++) {
      const x = w / 2 + (i / (n - 1) - 0.5) * 2 * w * spread;
      const yy = h * y + (i % 2 ? 1 : -1) * h * 0.09;
      c.strokeStyle = 'rgba(244,220,148,0.35)';
      c.lineWidth = h * 0.004;
      c.beginPath();
      c.moveTo(w / 2, h * y);
      c.quadraticCurveTo((w / 2 + x) / 2, yy, x, yy);
      c.stroke();
      c.fillStyle = r.pick(['#2a2e38', '#3a2e22', '#2e2a3a']);
      c.fillRect(x - h * 0.025, yy - h * 0.018, h * 0.05, h * 0.036);
      c.strokeStyle = 'rgba(244,220,148,0.6)';
      c.strokeRect(x - h * 0.025, yy - h * 0.018, h * 0.05, h * 0.036);
    }
  }
  for (const t of tiers) {
    disc(c, w / 2, h * t.y, h * t.r, t.col);
    ring(c, w / 2, h * t.y, h * t.r, '#f5ecd8', h * 0.008);
    const fs = h * 0.055;
    c.fillStyle = 'rgba(20,22,28,0.85)';
    const tw = Math.min(w * 0.9, fs * t.label.length * 0.5 + fs);
    c.fillRect(w / 2 - tw / 2, h * t.y + h * t.r + h * 0.01, tw, fs * 1.2);
    text(c, t.label, w / 2, h * t.y + h * t.r + h * 0.01 + fs * 0.62, FONT.display(fs), '#f5ecd8', 'center', w * 0.88);
  }
  wear(c, w, h, 41, 0.5);
}

/* ----------------------------------------------------------- the back of the stadium */
export function backMural(c: C, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#3b1d2a');
  g.addColorStop(0.45, '#b5532f');
  g.addColorStop(0.62, '#e0a352');
  g.addColorStop(1, '#5a3423');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  disc(c, w * 0.18, h * 0.42, h * 0.16, 'rgba(255,220,160,0.85)');
  // smoke on the horizon
  const r = rng(13);
  for (let i = 0; i < 4; i++) {
    const x = w * (0.08 + i * 0.09);
    for (let k = 0; k < 9; k++) disc(c, x + k * w * 0.012 + r.range(-6, 6), h * (0.58 - k * 0.055), h * (0.03 + k * 0.012), `rgba(40,30,34,${0.5 - k * 0.04})`);
  }
  // dunes
  c.fillStyle = '#7a4a2c';
  c.beginPath();
  c.moveTo(0, h * 0.66);
  for (let x = 0; x <= w; x += w / 12) c.quadraticCurveTo(x + w / 24, h * (0.6 + r.range(-0.03, 0.03)), x + w / 12, h * 0.66);
  c.lineTo(w, h);
  c.lineTo(0, h);
  c.fill();
  // a mine headframe
  c.strokeStyle = '#1c1411';
  c.lineWidth = h * 0.012;
  const hx = w * 0.3;
  c.beginPath();
  c.moveTo(hx - h * 0.09, h * 0.7);
  c.lineTo(hx, h * 0.34);
  c.lineTo(hx + h * 0.09, h * 0.7);
  for (let i = 1; i < 6; i++) {
    c.moveTo(hx - h * 0.09 * (1 - i / 6), h * (0.7 - i * 0.06));
    c.lineTo(hx + h * 0.09 * (1 - (i - 1) / 6), h * (0.7 - (i - 1) * 0.06));
  }
  c.stroke();
  ring(c, hx, h * 0.34, h * 0.03, '#1c1411', h * 0.01);
  // trucks along the ridge
  for (let i = 0; i < 4; i++) {
    const x = w * (0.36 + i * 0.06);
    c.fillStyle = '#2a1d17';
    c.fillRect(x, h * 0.66, w * 0.045, h * 0.04);
    c.fillRect(x + w * 0.045, h * 0.675, w * 0.015, h * 0.025);
    disc(c, x + w * 0.01, h * 0.705, h * 0.01, '#14100e');
    disc(c, x + w * 0.04, h * 0.705, h * 0.01, '#14100e');
  }
  // gold rising out of the ground into a stadium
  for (let i = 0; i < 70; i++) {
    const t = i / 70;
    const x = hx + (w * 0.82 - hx) * t + r.range(-h * 0.03, h * 0.03);
    const y = h * 0.6 - Math.sin(t * Math.PI) * h * 0.4 + r.range(-h * 0.03, h * 0.03);
    disc(c, x, y, h * 0.014, i % 3 ? GOLD : GOLD_L);
  }
  c.fillStyle = '#1c1411';
  c.beginPath();
  c.ellipse(w * 0.84, h * 0.6, w * 0.12, h * 0.09, 0, Math.PI, 0);
  c.fill();
  for (const x of [0.74, 0.94]) c.fillRect(w * x, h * 0.36, h * 0.012, h * 0.24);
  // workers, backs to us, in a line
  for (let i = 0; i < 11; i++) {
    const x = w * (0.05 + i * 0.085) + r.range(-8, 8);
    const s = h / 640;
    c.fillStyle = ['#e8742c', '#d9d24a', '#8a8f90'][i % 3];
    c.beginPath();
    c.moveTo(x - 50 * s, h);
    c.lineTo(x - 40 * s, h - 110 * s);
    c.quadraticCurveTo(x, h - 140 * s, x + 40 * s, h - 110 * s);
    c.lineTo(x + 50 * s, h);
    c.fill();
    c.fillStyle = ['#4f3326', '#6b4331', '#7f5238'][i % 3];
    disc(c, x, h - 152 * s, 26 * s, c.fillStyle as string);
    c.fillStyle = ['#f2c230', '#f5f2ea'][i % 2];
    c.beginPath();
    c.arc(x, h - 160 * s, 30 * s, Math.PI, 0);
    c.fill();
  }
  wear(c, w, h, 61, 0.8);
}

/* ----------------------------------------------------------- the financial room's screens */
export function financeScreen(c: C, w: number, h: number) {
  const F = FIGURES.soccer;
  fillBg(c, w, h, '#06121f');
  c.strokeStyle = 'rgba(111,179,217,0.12)';
  c.lineWidth = 1;
  for (let x = 0; x < w; x += w / 24) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, h);
    c.stroke();
  }
  for (let y = 0; y < h; y += h / 10) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(w, y);
    c.stroke();
  }
  const panel = (x0: number, title: string, a: string, b: string, ya: string, yb: string, k: number) => {
    const pw = w * 0.3;
    text(c, title, x0 + pw / 2, h * 0.1, FONT.mono(h * 0.06), '#6fb3d9', 'center', pw);
    const base = h * 0.82;
    const bw = pw * 0.3;
    const ha = h * 0.55 * k;
    const hb = h * 0.55;
    c.fillStyle = 'rgba(111,179,217,0.55)';
    c.fillRect(x0 + pw * 0.12, base - ha, bw, ha);
    c.fillStyle = '#f4dc94';
    c.fillRect(x0 + pw * 0.58, base - hb, bw, hb);
    if (a) text(c, a, x0 + pw * 0.12 + bw / 2, base - ha - h * 0.05, FONT.display(h * 0.08), '#e6f3ff');
    if (b) text(c, b, x0 + pw * 0.58 + bw / 2, base - hb - h * 0.05, FONT.display(h * 0.08), '#f4dc94');
    if (ya) text(c, ya, x0 + pw * 0.12 + bw / 2, base + h * 0.07, FONT.mono(h * 0.05), '#6fb3d9');
    if (yb) text(c, yb, x0 + pw * 0.58 + bw / 2, base + h * 0.07, FONT.mono(h * 0.05), '#6fb3d9');
  };
  const num = (s: string) => parseFloat(s.replace(/[^0-9.]/g, '')) || 1;
  panel(w * 0.02, 'VALUATION', F.valuationFrom, F.valuationTo, F.valuationFromYear, F.valuationToYear, Math.min(1, num(F.valuationFrom) / num(F.valuationTo)));
  panel(w * 0.35, 'REVENUE', F.revenueFrom, F.revenueTo, '', '', Math.min(1, num(F.revenueFrom) / num(F.revenueTo)));
  // transfer spending as a stack of coins
  const x0 = w * 0.68;
  const pw = w * 0.3;
  text(c, 'TRANSFER SPENDING', x0 + pw / 2, h * 0.1, FONT.mono(h * 0.06), '#6fb3d9', 'center', pw);
  for (let i = 0; i < 13; i++) {
    c.fillStyle = i % 2 ? GOLD : GOLD_L;
    c.beginPath();
    c.ellipse(x0 + pw / 2, h * 0.8 - i * h * 0.04, pw * 0.22, h * 0.03, 0, 0, TAU);
    c.fill();
  }
  if (F.transferSpending) text(c, F.transferSpending, x0 + pw / 2, h * 0.18 + h * 0.08, FONT.display(h * 0.12), '#f4dc94');
}

/* ----------------------------------------------------------- the trophy room's back panel */
export function velvet(c: C, w: number, h: number) {
  const g = c.createRadialGradient(w / 2, h * 0.3, 10, w / 2, h * 0.5, w * 0.7);
  g.addColorStop(0, '#2a4f8f');
  g.addColorStop(1, '#0b1a36');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) {
    const x = (w * (i + 0.5)) / 6;
    const s = c.createRadialGradient(x, 0, 2, x, h * 0.4, h * 0.6);
    s.addColorStop(0, 'rgba(255,240,200,0.35)');
    s.addColorStop(1, 'rgba(255,240,200,0)');
    c.fillStyle = s;
    c.fillRect(x - w / 6, 0, w / 3, h);
  }
  text(c, 'TROPHY ROOM', w / 2, h * 0.08, FONT.display(h * 0.09), GOLD_L);
}

export function plainSign(word: string, bg: string, fg: string, font = FONT.display) {
  return (c: C, w: number, h: number) => {
    fillBg(c, w, h, bg);
    text(c, word, w / 2, h / 2 + h * 0.04, font(h * 0.62), fg, 'center', w * 0.9);
  };
}

/* ----------------------------------------------------------- the football concourse */
/** The tour poster. The support act's name is painted separately so it can be covered. */
export function tourPoster(c: C, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#ff8a3d');
  g.addColorStop(0.5, '#e0306a');
  g.addColorStop(1, '#3a1f7a');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  burst(c, w * 0.5, h * 0.62, h * 1.2, 26, 'rgba(255,255,255,0.08)');
  // a stage and a crowd of raised hands
  c.fillStyle = '#14101e';
  c.fillRect(w * 0.1, h * 0.58, w * 0.8, h * 0.04);
  for (let i = 0; i < 6; i++) {
    c.fillStyle = 'rgba(255,240,200,0.18)';
    c.beginPath();
    c.moveTo(w * (0.15 + i * 0.14), h * 0.58);
    c.lineTo(w * (0.05 + i * 0.16), h * 0.2);
    c.lineTo(w * (0.15 + i * 0.16), h * 0.2);
    c.fill();
  }
  crowd(c, 0, h * 0.66, w, h * 0.34, h * 0.05, ['#14101e', '#24183a', '#3a1f4a'], 31, 0.9);
  text(c, 'ED SHEERAN', w / 2, h * 0.11, FONT.display(h * 0.11), '#fff6e8', 'center', w * 0.9);
  text(c, 'STADIUM TOUR', w / 2, h * 0.2, FONT.display(h * 0.05), '#fff6e8', 'center', w * 0.9);
  // the support line is left as an empty band: the name sits on its own layer
  text(c, 'WITH', w / 2, h * 0.27, FONT.mono(h * 0.03), 'rgba(255,246,232,0.85)');
  text(c, 'SEPTEMBER 2026', w / 2, h * 0.43, FONT.mono(h * 0.035), '#fff6e8');
  text(c, 'METLIFE STADIUM', w / 2, h * 0.49, FONT.mono(h * 0.03), 'rgba(255,246,232,0.85)');
  text(c, 'GILLETTE STADIUM', w / 2, h * 0.535, FONT.mono(h * 0.03), 'rgba(255,246,232,0.85)');
  wear(c, w, h, 72, 0.5);
}
export function tourName(c: C, w: number, h: number) {
  c.clearRect(0, 0, w, h);
  text(c, 'MACKLEMORE', w / 2, h / 2 + h * 0.04, FONT.display(h * 0.8), '#fff6e8', 'center', w * 0.96);
}
/** the strip pasted over the name */
export function tourPatch(c: C, w: number, h: number) {
  fillBg(c, w, h, '#f1ece2');
  const r = rng(5);
  for (let i = 0; i < 60; i++) {
    c.fillStyle = `rgba(0,0,0,${r.range(0.02, 0.07)})`;
    c.fillRect(r.range(0, w), r.range(0, h), r.range(4, 30), 1.5);
  }
  c.strokeStyle = 'rgba(0,0,0,0.12)';
  c.lineWidth = 2;
  c.strokeRect(1, 1, w - 2, h - 2);
}

const POSTERS: { top: string; mid: string; bot: string; bg: [string, string]; fg: string; kind: 'truck' | 'ball' | 'guitar' | 'pitch' }[] = [
  { top: 'MONSTER TRUCK', mid: 'RALLY', bot: 'DIRT NIGHT', bg: ['#f2b62f', '#c8342f'], fg: '#14161c', kind: 'truck' },
  { top: 'WORLD CUP 2026', mid: 'MATCH DAY', bot: 'GRASS PITCH', bg: ['#1f8a5a', '#0d3b2a'], fg: '#f5ecd8', kind: 'pitch' },
  { top: 'SUMMER', mid: 'CONCERT SERIES', bot: 'FLOOR TICKETS', bg: ['#6a3dd0', '#1c0f3a'], fg: '#8de0ff', kind: 'guitar' },
  { top: 'SUNDAY', mid: 'FOOTBALL', bot: 'KICKOFF 1PM', bg: ['#1b2f5c', '#0b1430'], fg: '#ffd060', kind: 'ball' },
];
export function eventPoster(i: number) {
  return (c: C, w: number, h: number) => {
    const p = POSTERS[i % POSTERS.length];
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, p.bg[0]);
    g.addColorStop(1, p.bg[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    burst(c, w * 0.5, h * 0.55, h, 20, 'rgba(255,255,255,0.1)');
    if (p.kind === 'truck') {
      c.fillStyle = '#14161c';
      c.fillRect(w * 0.18, h * 0.42, w * 0.64, h * 0.12);
      c.fillRect(w * 0.3, h * 0.34, w * 0.3, h * 0.09);
      for (const x of [0.28, 0.72]) {
        disc(c, w * x, h * 0.6, w * 0.15, '#14161c');
        disc(c, w * x, h * 0.6, w * 0.06, p.bg[0]);
      }
    } else if (p.kind === 'pitch') {
      c.fillStyle = '#2f9a5a';
      c.fillRect(w * 0.1, h * 0.36, w * 0.8, h * 0.3);
      c.strokeStyle = '#f5ecd8';
      c.lineWidth = w * 0.01;
      c.strokeRect(w * 0.12, h * 0.38, w * 0.76, h * 0.26);
      c.beginPath();
      c.moveTo(w / 2, h * 0.38);
      c.lineTo(w / 2, h * 0.64);
      c.stroke();
      ring(c, w / 2, h * 0.51, w * 0.08, '#f5ecd8', w * 0.01);
    } else if (p.kind === 'guitar') {
      athlete(c, w * 0.5, h * 0.7, h * 0.4, 'cheer', { flat: p.fg });
    } else {
      athlete(c, w * 0.5, h * 0.7, h * 0.42, 'sprint', { flat: p.fg, hairStyle: 'helmet' });
    }
    text(c, p.top, w / 2, h * 0.1, FONT.display(h * 0.08), p.fg, 'center', w * 0.9);
    text(c, p.mid, w / 2, h * 0.2, FONT.display(h * 0.1), p.fg, 'center', w * 0.9);
    text(c, p.bot, w / 2, h * 0.86, FONT.mono(h * 0.045), p.fg, 'center', w * 0.9);
    wear(c, w, h, 80 + i, 0.5);
  };
}
/** The event sequence of the transformation interaction, as a venue schedule. Labels only. */
export const EVENTS = [
  { id: 'game', name: 'NFL game' },
  { id: 'concert', name: 'Concert' },
  { id: 'trucks', name: 'Other event: monster trucks' },
  { id: 'worldcup', name: 'World Cup' },
  { id: 'game2', name: 'NFL game' },
] as const;
export type EventId = (typeof EVENTS)[number]['id'];
export function scheduleBoard(c: C, w: number, h: number) {
  fillBg(c, w, h, '#101318');
  text(c, 'VENUE SCHEDULE', w / 2, h * 0.08, FONT.display(h * 0.07), '#ffd060');
  EVENTS.forEach((e, i) => {
    const y = h * (0.22 + i * 0.15);
    c.fillStyle = i % 2 ? '#171b22' : '#1d222b';
    c.fillRect(w * 0.05, y - h * 0.06, w * 0.9, h * 0.12);
    text(c, ['SUN', 'FRI', 'SAT', 'JUNE', 'SUN'][i], w * 0.1, y, FONT.mono(h * 0.045), '#6fb3d9', 'left');
    text(c, e.name.toUpperCase(), w * 0.32, y, FONT.display(h * 0.06), '#f5ecd8', 'left', w * 0.6);
  });
}
export function clubSign(c: C, w: number, h: number) {
  fillBg(c, w, h, '#16261c');
  c.strokeStyle = GOLD;
  c.lineWidth = h * 0.05;
  c.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
  text(c, 'THE CLUBHOUSE', w / 2, h * 0.54, FONT.serif(h * 0.5, false, 600), GOLD_L, 'center', w * 0.86);
}
export function membersPlaque(c: C, w: number, h: number) {
  fillBg(c, w, h, '#b89a5a');
  c.strokeStyle = '#5a4520';
  c.lineWidth = h * 0.06;
  c.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
  text(c, 'MEMBERS ONLY', w / 2, h * 0.54, FONT.serif(h * 0.36, false, 600), '#3a2a10', 'center', w * 0.84);
}
export function holeFlag(label: string, i: number) {
  return (c: C, w: number, h: number) => {
    fillBg(c, w, h, ['#c8342f', '#f2b62f', '#f5ecd8', '#1f6b52', '#0a4f9e', '#6b3fa0'][i % 6]);
    text(c, label, w / 2, h * 0.56, FONT.display(h * 0.62), i % 6 === 2 ? '#1b1714' : '#ffffff', 'center', w * 0.92);
  };
}
/** The green: mown stripes, a fringe and six cups. Paths between them are drawn by the 3D layer. */
export function greenTop(c: C, w: number, h: number) {
  fillBg(c, w, h, '#2f7d3f');
  for (let i = 0; i < 14; i++) {
    c.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
    c.fillRect((w * i) / 14, 0, w / 14 + 1, h);
  }
  const r = rng(3);
  for (let i = 0; i < 6000; i++) {
    c.fillStyle = r.chance(0.5) ? 'rgba(160,210,120,0.12)' : 'rgba(20,60,30,0.12)';
    c.fillRect(r.range(0, w), r.range(0, h), 1.5, 3);
  }
}
export function carpet(c: C, w: number, h: number) {
  fillBg(c, w, h, '#2a1a1c');
  const s = w / 10;
  for (let x = 0; x < w; x += s)
    for (let y = 0; y < h; y += s) {
      c.strokeStyle = 'rgba(217,178,90,0.25)';
      c.lineWidth = s * 0.04;
      c.beginPath();
      c.moveTo(x + s / 2, y + s * 0.15);
      c.lineTo(x + s * 0.85, y + s / 2);
      c.lineTo(x + s / 2, y + s * 0.85);
      c.lineTo(x + s * 0.15, y + s / 2);
      c.closePath();
      c.stroke();
      disc(c, x + s / 2, y + s / 2, s * 0.05, 'rgba(217,178,90,0.35)');
    }
}
export function panelling(c: C, w: number, h: number) {
  fillBg(c, w, h, '#3b2416');
  const r = rng(9);
  for (let i = 0; i < 400; i++) {
    c.strokeStyle = `rgba(${r.int(20, 40)},${r.int(10, 22)},${r.int(4, 12)},0.35)`;
    c.lineWidth = r.range(1, 3);
    const y = r.range(0, h);
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(w * 0.3, y + r.range(-6, 6), w * 0.6, y + r.range(-6, 6), w, y + r.range(-6, 6));
    c.stroke();
  }
  // raised panels
  for (let x = 0; x < w; x += w / 4)
    for (const [y0, y1] of [[0.06, 0.45], [0.53, 0.94]]) {
      c.strokeStyle = 'rgba(0,0,0,0.45)';
      c.lineWidth = w * 0.01;
      c.strokeRect(x + w * 0.03, h * y0, w / 4 - w * 0.06, h * (y1 - y0));
      c.strokeStyle = 'rgba(217,178,90,0.3)';
      c.lineWidth = w * 0.004;
      c.strokeRect(x + w * 0.04, h * y0 + w * 0.01, w / 4 - w * 0.08, h * (y1 - y0) - w * 0.02);
    }
}

/** Land shapes for a small world map, as rough polygons in 0..1 coordinates (x east, y south). */
const LAND: [number, number][][] = [
  // North America
  [[0.05, 0.18], [0.16, 0.1], [0.3, 0.12], [0.33, 0.2], [0.27, 0.3], [0.24, 0.4], [0.2, 0.44], [0.16, 0.38], [0.11, 0.33], [0.07, 0.26]],
  // South America
  [[0.25, 0.48], [0.31, 0.5], [0.35, 0.58], [0.31, 0.74], [0.28, 0.86], [0.26, 0.74], [0.24, 0.6]],
  // Europe
  [[0.45, 0.16], [0.53, 0.12], [0.58, 0.18], [0.55, 0.28], [0.48, 0.3], [0.45, 0.24]],
  // Africa
  [[0.45, 0.34], [0.55, 0.32], [0.62, 0.42], [0.6, 0.56], [0.55, 0.72], [0.5, 0.66], [0.47, 0.5], [0.43, 0.42]],
  // Arabian Peninsula
  [[0.6, 0.36], [0.66, 0.36], [0.69, 0.44], [0.65, 0.48], [0.61, 0.43]],
  // Asia
  [[0.58, 0.12], [0.75, 0.08], [0.92, 0.14], [0.9, 0.28], [0.8, 0.38], [0.74, 0.44], [0.7, 0.34], [0.62, 0.3]],
  // Australia
  [[0.82, 0.6], [0.9, 0.58], [0.93, 0.66], [0.87, 0.72], [0.81, 0.68]],
];
export const US_AT: [number, number] = [0.2, 0.3];
export const SA_AT: [number, number] = [0.645, 0.42];
export function worldMap(c: C, w: number, h: number) {
  fillBg(c, w, h, '#e9dfc6');
  c.fillStyle = 'rgba(80,60,30,0.08)';
  for (let x = 0; x < w; x += w / 36) c.fillRect(x, 0, 1, h);
  for (let y = 0; y < h; y += h / 18) c.fillRect(0, y, w, 1);
  for (const land of LAND) {
    c.fillStyle = '#b9ab88';
    c.beginPath();
    land.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)));
    c.closePath();
    c.fill();
    c.strokeStyle = '#7a6a48';
    c.lineWidth = 2;
    c.stroke();
  }
  // the route, as a dotted arc between two pins
  const [ax, ay] = [US_AT[0] * w, US_AT[1] * h];
  const [bx, by] = [SA_AT[0] * w, SA_AT[1] * h];
  c.strokeStyle = GOLD_D;
  c.lineWidth = h * 0.012;
  c.setLineDash([h * 0.03, h * 0.02]);
  c.beginPath();
  c.moveTo(ax, ay);
  c.quadraticCurveTo((ax + bx) / 2, Math.min(ay, by) - h * 0.32, bx, by);
  c.stroke();
  c.setLineDash([]);
  for (const [x, y, label, al] of [[ax, ay, 'UNITED STATES', 'right'], [bx, by, 'SAUDI ARABIA', 'left']] as const) {
    disc(c, x, y, h * 0.03, '#c8342f');
    ring(c, x, y, h * 0.03, '#f5ecd8', h * 0.008);
    text(c, label, x + (al === 'left' ? h * 0.05 : -h * 0.05), y + h * 0.075, FONT.display(h * 0.055), '#3a2a10', al);
  }
  c.strokeStyle = '#3b2416';
  c.lineWidth = h * 0.03;
  c.strokeRect(0, 0, w, h);
}
export function golfCalendar(c: C, w: number, h: number) {
  fillBg(c, w, h, '#f5ecd8');
  c.fillStyle = '#16261c';
  c.fillRect(0, 0, w, h * 0.2);
  text(c, 'GOLF DAYS', w / 2, h * 0.1, FONT.display(h * 0.12), GOLD_L);
  const n = Number(FIGURES.golf.golfDays) || 0;
  const cols = 21;
  const rows = 14;
  const cw = (w * 0.9) / cols;
  const ch = (h * 0.6) / rows;
  for (let i = 0; i < cols * rows; i++) {
    const x = w * 0.05 + (i % cols) * cw;
    const y = h * 0.24 + Math.floor(i / cols) * ch;
    c.strokeStyle = 'rgba(27,23,20,0.25)';
    c.lineWidth = 1;
    c.strokeRect(x, y, cw, ch);
    if (i < n) {
      c.strokeStyle = '#1b1714';
      c.lineWidth = Math.max(1, cw * 0.06);
      c.beginPath();
      c.moveTo(x + cw * 0.4, y + ch * 0.85);
      c.lineTo(x + cw * 0.4, y + ch * 0.15);
      c.stroke();
      poly(c, [[x + cw * 0.4, y + ch * 0.15], [x + cw * 0.85, y + ch * 0.3], [x + cw * 0.4, y + ch * 0.45]], '#c8342f');
    }
  }
  if (n) text(c, String(FIGURES.golf.golfDays), w / 2, h * 0.92, FONT.display(h * 0.12), '#16261c');
}
export function investGraphic(c: C, w: number, h: number) {
  fillBg(c, w, h, '#0e3b2c');
  halftone(c, 0, h * 0.5, w, h * 0.5, w * 0.03, 'rgba(244,220,148,0.2)');
  // towers rising, and an arrow over them
  const r = rng(6);
  for (let i = 0; i < 9; i++) {
    const x = w * (0.08 + i * 0.1);
    const th = h * (0.2 + (i / 9) * 0.5 + r.range(0, 0.08));
    c.fillStyle = i % 2 ? '#1c5a44' : '#246b52';
    c.fillRect(x, h * 0.9 - th, w * 0.07, th);
  }
  c.strokeStyle = GOLD_L;
  c.lineWidth = h * 0.03;
  c.beginPath();
  c.moveTo(w * 0.08, h * 0.78);
  c.lineTo(w * 0.4, h * 0.55);
  c.lineTo(w * 0.55, h * 0.62);
  c.lineTo(w * 0.86, h * 0.22);
  c.stroke();
  poly(c, [[w * 0.92, h * 0.14], [w * 0.8, h * 0.18], [w * 0.88, h * 0.29]], GOLD_L);
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? GOLD : GOLD_L;
    c.beginPath();
    c.ellipse(w * 0.2, h * 0.9 - i * h * 0.035, w * 0.08, h * 0.022, 0, 0, TAU);
    c.fill();
  }
  text(c, 'INVESTMENT', w / 2, h * 0.08, FONT.display(h * 0.08), GOLD_L);
}
/** Framed photographs on the clubhouse wall: handshakes, a ribbon, a swing, a trophy, a podium. Faceless. */
export function clubPhoto(i: number) {
  return (c: C, w: number, h: number) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, ['#a9c4cf', '#c9b48a', '#b7c9a3', '#cdb9a0', '#a9b7c9'][i % 5]);
    g.addColorStop(1, ['#5f7a52', '#7a6a48', '#4f6a42', '#6a5a48', '#4f5a6a'][i % 5]);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const k = i % 5;
    if (k === 0 || k === 3) {
      athlete(c, w * 0.32, h * 0.95, h * 0.78, 'hug', { flat: '#1f1a18', hairStyle: 'short' });
      athlete(c, w * 0.68, h * 0.95, h * 0.78, 'hug', { flat: '#2a2420', hairStyle: 'short' }, { flip: true });
    } else if (k === 1) {
      athlete(c, w * 0.5, h * 0.95, h * 0.8, 'swing', { flat: '#1f1a18', hairStyle: 'cap' });
    } else if (k === 2) {
      for (let j = 0; j < 4; j++) athlete(c, w * (0.18 + j * 0.21), h * 0.95, h * 0.72, 'stand', { flat: ['#1f1a18', '#2a2420', '#1f1a18', '#3a302a'][j], hairStyle: 'short' });
      c.fillStyle = '#c8342f';
      c.fillRect(w * 0.1, h * 0.55, w * 0.8, h * 0.03);
    } else {
      athlete(c, w * 0.4, h * 0.95, h * 0.78, 'stand', { flat: '#1f1a18', hairStyle: 'short' });
      drawTrophy(c, w * 0.68, h * 0.62, h * 0.4, GOLD, '#3a2a10');
    }
    c.strokeStyle = GOLD;
    c.lineWidth = w * 0.05;
    c.strokeRect(0, 0, w, h);
  };
}
/** A golf ball whose dimples are a globe: land in grey, sea in white. */
export function golfGlobe(c: C, w: number, h: number) {
  fillBg(c, w, h, '#f7f5ef');
  for (const land of LAND) {
    c.fillStyle = '#d9d6cc';
    c.beginPath();
    land.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h)));
    c.closePath();
    c.fill();
  }
  const s = w / 64;
  for (let y = s / 2; y < h; y += s * 0.9)
    for (let x = ((y / s) % 2) * (s / 2); x < w; x += s) {
      const gd = c.createRadialGradient(x - s * 0.12, y - s * 0.12, 0, x, y, s * 0.42);
      gd.addColorStop(0, 'rgba(0,0,0,0.14)');
      gd.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gd;
      c.fillRect(x - s / 2, y - s / 2, s, s);
    }
}
export function courseModel(c: C, w: number, h: number) {
  fillBg(c, w, h, '#4f8a3a');
  const r = rng(17);
  // fairway, water, bunkers, a green
  c.fillStyle = '#6fae4a';
  c.beginPath();
  c.moveTo(w * 0.05, h * 0.85);
  c.bezierCurveTo(w * 0.3, h * 0.6, w * 0.5, h * 0.9, w * 0.85, h * 0.25);
  c.lineTo(w * 0.95, h * 0.35);
  c.bezierCurveTo(w * 0.6, h * 1.0, w * 0.35, h * 0.75, w * 0.15, h * 0.95);
  c.fill();
  c.fillStyle = '#3f8fbf';
  c.beginPath();
  c.ellipse(w * 0.6, h * 0.5, w * 0.12, h * 0.1, 0.3, 0, TAU);
  c.fill();
  c.fillStyle = '#e8d9a8';
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.ellipse(w * r.range(0.2, 0.9), h * r.range(0.2, 0.8), w * 0.04, h * 0.03, r.range(0, 3), 0, TAU);
    c.fill();
  }
  disc(c, w * 0.88, h * 0.28, w * 0.06, '#8fd06a');
  for (let i = 0; i < 40; i++) disc(c, r.range(0, w), r.range(0, h), w * 0.012, '#2f5a22');
}

/* ----------------------------------------------------------- the field cross-section */
export function crossLabel(c: C, w: number, h: number) {
  fillBg(c, w, h, '#14161c');
  text(c, 'GRASS', w * 0.25, h * 0.2, FONT.display(h * 0.22), '#b9e36a');
  text(c, 'TURF', w * 0.75, h * 0.2, FONT.display(h * 0.22), '#8de0ff');
  const L = ['BLADES', 'ROOT ZONE', 'SAND', 'GRAVEL'];
  const R = ['FIBRES', 'RUBBER INFILL', 'SHOCK PAD', 'STONE BASE'];
  L.forEach((s, i) => text(c, s, w * 0.25, h * (0.42 + i * 0.15), FONT.mono(h * 0.09), '#f5ecd8', 'center', w * 0.45));
  R.forEach((s, i) => text(c, s, w * 0.75, h * (0.42 + i * 0.15), FONT.mono(h * 0.09), '#f5ecd8', 'center', w * 0.45));
}

/* ----------------------------------------------------------- street walls */
export const POWER_MURALS: Record<string, Mural> = {
  /* A giant football shirt built out of tiny currency symbols. */
  'power-shirt': {
    title: 'The shirt',
    paint(c, w, h) {
      fillBg(c, w, h, K.sky);
      burst(c, w * 0.5, h * 0.45, Math.max(w, h), 24, 'rgba(255,255,255,0.18)');
      const shirt = new Path2D();
      const sx = w * 0.5;
      const top = h * 0.12;
      const sw = Math.min(w * 0.9, h * 0.62);
      shirt.moveTo(sx - sw * 0.18, top);
      shirt.quadraticCurveTo(sx, top + sw * 0.1, sx + sw * 0.18, top);
      shirt.lineTo(sx + sw * 0.5, top + sw * 0.14);
      shirt.lineTo(sx + sw * 0.44, top + sw * 0.4);
      shirt.lineTo(sx + sw * 0.32, top + sw * 0.36);
      shirt.lineTo(sx + sw * 0.32, top + sw * 1.05);
      shirt.lineTo(sx - sw * 0.32, top + sw * 1.05);
      shirt.lineTo(sx - sw * 0.32, top + sw * 0.36);
      shirt.lineTo(sx - sw * 0.44, top + sw * 0.4);
      shirt.lineTo(sx - sw * 0.5, top + sw * 0.14);
      shirt.closePath();
      c.save();
      c.clip(shirt);
      fillBg(c, w, h, K.navy);
      const sym = ['$', '€', '£', '¥'];
      const s = Math.max(10, sw / 26);
      let n = 0;
      for (let y = top; y < top + sw * 1.1; y += s * 0.9)
        for (let x = sx - sw * 0.55; x < sx + sw * 0.55; x += s * 0.7) text(c, sym[n++ % 4], x, y, FONT.display(s), (n + Math.floor(y / s)) % 7 === 0 ? GOLD_L : '#6fb3d9');
      c.restore();
      c.strokeStyle = K.cream;
      c.lineWidth = sw * 0.012;
      c.stroke(shirt);
      block(c, '10', sx, top + sw * 0.62, sw * 0.34, K.cream, K.navy, sw * 0.02);
      wear(c, w, h, 77);
    },
  },
  /* A golfer's swing ends in a map. */
  'power-green': {
    title: 'The green',
    paint(c, w, h) {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0e3b2c');
      g.addColorStop(1, '#2f7d4f');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      ring(c, w * 0.5, h * 0.42, Math.min(w, h) * 0.36, 'rgba(244,220,148,0.4)', Math.min(w, h) * 0.02);
      ring(c, w * 0.5, h * 0.42, Math.min(w, h) * 0.26, 'rgba(244,220,148,0.25)', Math.min(w, h) * 0.015);
      // nodes and lines, like a putting green seen from above
      const pts: [number, number][] = [[0.25, 0.3], [0.75, 0.3], [0.5, 0.42], [0.22, 0.58], [0.78, 0.58], [0.5, 0.66]];
      c.strokeStyle = GOLD_L;
      c.lineWidth = Math.min(w, h) * 0.01;
      for (const [a, b] of [[0, 1], [0, 2], [1, 2], [2, 3], [2, 4], [3, 5], [4, 5], [2, 5], [0, 3], [1, 4]])
        c.beginPath(), c.moveTo(pts[a][0] * w, pts[a][1] * h), c.lineTo(pts[b][0] * w, pts[b][1] * h), c.stroke();
      for (const [x, y] of pts) {
        disc(c, x * w, y * h, Math.min(w, h) * 0.035, '#14161c');
        disc(c, x * w, y * h, Math.min(w, h) * 0.02, GOLD_L);
      }
      athlete(c, w * 0.5, h * 0.98, h * 0.3, 'swing', { flat: K.cream, hairStyle: 'cap' });
      wear(c, w, h, 79);
    },
  },
  /* Trophies, raised, in a crowd. */
  'power-trophy': {
    title: 'Glory',
    paint(c, w, h) {
      trophyFront(c, w, h);
    },
  },
  /* Grass on one side of the wall, turf on the other. */
  'power-turf': {
    title: 'Two surfaces',
    paint(c, w, h) {
      fillBg(c, w, h, '#4f7a35');
      c.fillStyle = '#1f7f45';
      c.fillRect(w / 2, 0, w / 2, h);
      const r = rng(2);
      for (let i = 0; i < 3000; i++) {
        const x = r.range(0, w / 2);
        c.strokeStyle = r.pick(['#6a9a40', '#3f6a2a', '#8ab25a']);
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x, r.range(0, h));
        c.lineTo(x + r.range(-3, 3), r.range(0, h));
        c.stroke();
      }
      c.strokeStyle = 'rgba(8,30,18,0.6)';
      c.lineWidth = 3;
      for (let y = 0; y < h; y += h / 14) c.beginPath(), c.moveTo(w / 2, y), c.lineTo(w, y), c.stroke();
      c.fillStyle = 'rgba(10,20,14,0.45)';
      for (let i = 0; i < 2000; i++) c.fillRect(r.range(w / 2, w), r.range(0, h), 3, 3);
      athlete(c, w * 0.5, h * 0.95, h * 0.62, 'sprint', { flat: K.cream, hairStyle: 'helmet' });
      const F = FIGURES.football;
      if (F.playersForGrass) block(c, F.playersForGrass, w * 0.25, h * 0.2, Math.min(w * 0.18, h * 0.16), K.cream, '#2f4a20', h * 0.01);
      wear(c, w, h, 82);
    },
  },
  /* THE HAND ABOVE THE GAME, four times in the city. Over Chilo's Square: a hand holds the trophy above the fans. */
  'power-hand-trophy': {
    title: 'The hand and the trophy',
    paint(c, w, h) {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0b1430');
      g.addColorStop(1, '#1f2f57');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      burst(c, w * 0.5, h * 0.42, Math.max(w, h), 26, 'rgba(244,220,148,0.08)');
      // the fans, reaching up
      crowd(c, -w * 0.05, h * 0.74, w * 1.1, h * 0.3, Math.max(14, w * 0.06), [K.red, K.cream, K.sky, K.sun, K.coral], 31, 0.9);
      // the cup, held up out of reach
      cup(c, w * 0.5, h * 0.62, h * 0.3, GOLD, 0);
      c.fillStyle = 'rgba(255,255,255,0.18)';
      c.fillRect(w * 0.47, h * 0.36, w * 0.012, h * 0.16);
      hand(c, w * 0.5, h * 0.3, Math.min(w * 0.32, h * 0.2), 0, { curl: 0.55 });
      wear(c, w, h, 501);
    },
  },
  /* Over the Title IX court: strings from the fingers to a player in the air. */
  'power-hand-strings': {
    title: 'The hand and the strings',
    paint(c, w, h) {
      fillBg(c, w, h, K.orange);
      halftone(c, 0, h * 0.5, w, h * 0.5, Math.max(10, w * 0.03), 'rgba(200,52,47,0.35)');
      // the court below
      c.strokeStyle = K.cream;
      c.lineWidth = w * 0.012;
      c.beginPath();
      c.arc(w * 0.5, h * 1.02, w * 0.42, Math.PI, 0);
      c.stroke();
      const tips = hand(c, w * 0.5, h * 0.2, Math.min(w * 0.36, h * 0.16), 0, { sleeve: '#14161c' });
      puppet(c, tips, w * 0.5, h * 0.88, h * 0.5, K.ink);
      disc(c, w * 0.66, h * 0.4, w * 0.05, K.red);
      wear(c, w, h, 502);
    },
  },
  /* Over the Social Media Block: the hand holds the microphone, the speaker's speech bubble is empty. */
  'power-hand-mic': {
    title: 'The hand and the microphone',
    paint(c, w, h) {
      fillBg(c, w, h, K.violet);
      burst(c, w * 0.3, h * 0.7, Math.max(w, h), 18, 'rgba(255,255,255,0.06)');
      athlete(c, w * 0.32, h * 0.97, h * 0.5, 'speak', { flat: K.ink });
      // an empty speech bubble
      c.fillStyle = K.cream;
      c.beginPath();
      c.ellipse(w * 0.32, h * 0.34, w * 0.2, h * 0.08, 0, 0, Math.PI * 2);
      c.fill();
      poly(c, [[w * 0.3, h * 0.41], [w * 0.36, h * 0.41], [w * 0.31, h * 0.47]], K.cream);
      // the microphone, on a long stand, held from above and turned away
      c.strokeStyle = '#1b1714';
      c.lineWidth = w * 0.02;
      c.beginPath();
      c.moveTo(w * 0.7, h * 0.3);
      c.lineTo(w * 0.62, h * 0.62);
      c.stroke();
      c.fillStyle = '#2a2622';
      c.beginPath();
      c.ellipse(w * 0.61, h * 0.65, w * 0.045, h * 0.035, 0.3, 0, Math.PI * 2);
      c.fill();
      hand(c, w * 0.7, h * 0.2, Math.min(w * 0.3, h * 0.14), 0.2, { curl: 0.6 });
      wear(c, w, h, 503);
    },
  },
  /* Over the Tech Block: a hand grips a whole stadium, the players tiny inside it. */
  'power-hand-stadium': {
    title: 'The hand and the stadium',
    paint(c, w, h) {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#2f7d4f');
      g.addColorStop(1, '#0d3b2a');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      const cx = w * 0.5;
      const cy = h * 0.66;
      const R = w * 0.42;
      // the bowl: stands, a pitch, tiny players
      c.fillStyle = '#d9d2c4';
      c.beginPath();
      c.ellipse(cx, cy, R, R * 0.5, 0, 0, Math.PI * 2);
      c.fill();
      crowd(c, cx - R, cy - R * 0.5, R * 2, R * 0.26, Math.max(6, w * 0.02), [K.red, K.sky, K.sun, K.cream], 7, 0.3);
      c.fillStyle = '#3f8a3a';
      c.beginPath();
      c.ellipse(cx, cy + R * 0.05, R * 0.66, R * 0.3, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = K.cream;
      c.lineWidth = 2;
      c.strokeRect(cx - R * 0.46, cy - R * 0.14, R * 0.92, R * 0.38);
      for (let i = 0; i < 8; i++) athlete(c, cx - R * 0.36 + i * R * 0.1, cy + R * (0.1 + (i % 2) * 0.08), h * 0.06, 'sprint', { flat: i % 2 ? K.red : K.cream });
      // the fingers come over the rim
      hand(c, cx, cy - R * 0.62, Math.min(w * 0.5, h * 0.28), 0, { curl: 0.5 });
      belt(c, w * 0.16, h * 0.12, w * 0.2);
      wear(c, w, h, 504);
    },
  },
};

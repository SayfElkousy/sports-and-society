/**
 * COURTS AND PAINTED GROUND. Every playing surface is a piece of public art with its own idea, and all
 * of them share one kit of shapes: big curves, silhouettes, halftones and cream lines.
 */
import { rng } from './rng';
import { FONT, text } from './draw';
import { athlete } from './figures';
import { INKS as K, block, burst, halftone } from './murals';

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const LINE = '#f7f0df';

/** Basketball lines. u = pixels per metre. Draws a full court, or one half with the hoop at -x. */
function hoopLines(c: C, W: number, H: number, u: number, half: boolean, col = LINE) {
  const m = u * 0.5;
  c.strokeStyle = col;
  c.lineWidth = u * 0.09;
  c.lineCap = 'butt';
  c.strokeRect(m, m, W - 2 * m, H - 2 * m);
  if (!half) {
    c.beginPath();
    c.moveTo(W / 2, m);
    c.lineTo(W / 2, H - m);
    c.stroke();
    c.beginPath();
    c.arc(W / 2, H / 2, u * 1.7, 0, TAU);
    c.stroke();
  }
  for (const s of half ? [1] : [1, -1]) {
    c.save();
    c.translate(s > 0 ? m : W - m, H / 2);
    c.scale(s, 1);
    const kw = u * 2.0;
    const kl = Math.min(u * 5.2, (half ? W * 0.5 : W * 0.23));
    c.strokeRect(0, -kw, kl, kw * 2);
    c.beginPath();
    c.arc(kl, 0, u * 1.6, -Math.PI / 2, Math.PI / 2);
    c.stroke();
    c.setLineDash([u * 0.35, u * 0.3]);
    c.beginPath();
    c.arc(kl, 0, u * 1.6, Math.PI / 2, -Math.PI / 2);
    c.stroke();
    c.setLineDash([]);
    const R = Math.min(u * 6.2, H / 2 - m - u * 0.35);
    const cx = u * 1.1;
    c.beginPath();
    c.moveTo(0, -R);
    c.lineTo(cx, -R);
    c.arc(cx, 0, R, -Math.PI / 2, Math.PI / 2);
    c.lineTo(0, R);
    c.stroke();
    c.beginPath();
    c.arc(cx, 0, u * 0.9, -Math.PI / 2, Math.PI / 2);
    c.stroke();
    c.restore();
  }
}
/** scuffs, ball marks and sun fade */
function scuff(c: C, W: number, H: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = r.chance(0.5) ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
    c.beginPath();
    c.ellipse(r.range(0, W), r.range(0, H), r.range(1, 14), r.range(0.8, 3), r.range(0, 3), 0, TAU);
    c.fill();
  }
  for (let i = 0; i < 9; i++) {
    c.strokeStyle = 'rgba(30,24,20,0.2)';
    c.lineWidth = 1.5;
    c.beginPath();
    let x = r.range(0, W);
    let y = r.range(0, H);
    c.moveTo(x, y);
    for (let k = 0; k < 8; k++) c.lineTo((x += r.range(-40, 40)), (y += r.range(-40, 40)));
    c.stroke();
  }
}
const wave = (c: C, pts: [number, number][], col: string) => {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i + 2 < pts.length + 1; i += 3) c.bezierCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i + 2][0], pts[i + 2][1]);
  c.closePath();
  c.fill();
};

export interface GroundArt {
  /** pixels per metre */
  u: number;
  paint: (c: C, W: number, H: number, u: number) => void;
}

export const COURT_ART: Record<string, GroundArt> = {
  /* C.B. Claiborne Court: a boundary line crossed at half court. */
  claiborne: {
    u: 58,
    paint(c, W, H, u) {
      c.fillStyle = K.duke;
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#59636d';
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(W * 0.44, 0);
      c.lineTo(W * 0.34, H);
      c.lineTo(0, H);
      c.fill();
      for (let y = 0; y < H; y += u * 0.7)
        for (let x = -((y / (u * 0.7)) % 2) * u * 0.8; x < W * 0.4; x += u * 1.6) {
          c.save();
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(W * 0.44, 0);
          c.lineTo(W * 0.34, H);
          c.lineTo(0, H);
          c.clip();
          c.strokeStyle = 'rgba(255,255,255,0.08)';
          c.lineWidth = 3;
          c.strokeRect(x, y, u * 1.6, u * 0.7);
          c.restore();
        }
      wave(c, [[W * 0.55, 0], [W * 0.75, H * 0.3], [W * 0.6, H * 0.7], [W * 0.82, H], [W, H], [W, H], [W, H], [W, 0], [W, 0], [W, 0]], '#e8a35a');
      wave(c, [[W * 0.72, 0], [W * 0.9, H * 0.3], [W * 0.74, H * 0.6], [W * 0.94, H], [W, H], [W, H], [W, H], [W, 0], [W, 0], [W, 0]], K.sun);
      c.fillStyle = K.cream;
      c.beginPath();
      c.arc(W / 2, H / 2, u * 1.7, 0, TAU);
      c.fill();
      block(c, '35', W / 2, H / 2, u * 2.5, K.duke, '#05264f', u * 0.08);
      c.fillStyle = 'rgba(8,40,90,0.75)';
      c.fillRect(u * 0.5, H / 2 - u * 2, u * 5.2, u * 4);
      c.fillStyle = K.duke;
      c.fillRect(W - u * 5.7, H / 2 - u * 2, u * 5.2, u * 4);
      athlete(c, W * 0.33, H * 0.9, H * 0.7, 'drive', { flat: 'rgba(247,240,223,0.9)' });
      c.save();
      c.translate(W * 0.83, H * 0.5);
      c.rotate(-Math.PI / 2);
      text(c, 'CLAIBORNE COURT', 0, 0, FONT.display(u * 1.1), 'rgba(8,40,90,0.85)', 'center', H * 0.86);
      c.restore();
      hoopLines(c, W, H, u, false);
      scuff(c, W, H, 23);
    },
  },
  /* The Long Three: arcs further and further out. */
  arcs: {
    u: 62,
    paint(c, W, H, u) {
      c.fillStyle = '#1b2d57';
      c.fillRect(0, 0, W, H);
      const cols = [K.sun, K.orange, K.coral, '#b03a5b', K.violet, '#3f3a8c', '#1b2d57'];
      for (let i = cols.length - 1; i >= 0; i--) {
        c.fillStyle = cols[i];
        c.beginPath();
        c.arc(u * 1.6, H / 2, u * (2.6 + i * 1.75), 0, TAU);
        c.fill();
      }
      for (const [a, s] of [[0.5, 'in'], [-0.45, 'no way'], [0.1, 'again']] as const) {
        c.save();
        c.translate(u * 1.6, H / 2);
        c.rotate(a);
        text(c, s.toUpperCase(), u * 9.2, 0, FONT.display(u * 0.6), 'rgba(247,240,223,0.8)');
        c.restore();
      }
      block(c, '22', W * 0.88, H * 0.8, u * 2.4, K.sun, '#0a1428', u * 0.09);
      hoopLines(c, W, H, u, true);
      scuff(c, W, H, 22);
    },
  },
  /* Our court. */
  ninth: {
    u: 58,
    paint(c, W, H, u) {
      c.fillStyle = K.teal;
      c.fillRect(0, 0, W, H);
      wave(c, [[0, H * 0.2], [W * 0.25, -H * 0.2], [W * 0.4, H * 0.8], [W * 0.62, H * 0.3], [W * 0.8, 0], [W, H * 0.4], [W, H * 0.4], [W, 0], [0, 0], [0, 0]], K.pink);
      wave(c, [[0, H * 0.75], [W * 0.2, H * 0.3], [W * 0.45, H * 1.3], [W * 0.7, H * 0.7], [W * 0.85, H * 0.45], [W, H], [W, H], [W, H], [0, H], [0, H]], K.violet);
      wave(c, [[0, H], [W * 0.3, H * 0.62], [W * 0.5, H * 1.1], [W * 0.75, H * 0.92], [W * 0.9, H * 0.8], [W, H], [W, H], [W, H], [0, H], [0, H]], K.sun);
      halftone(c, W * 0.6, 0, W * 0.4, H * 0.5, u * 0.42, 'rgba(247,240,223,0.35)', false);
      c.fillStyle = K.cream;
      c.beginPath();
      c.arc(W / 2, H / 2, u * 1.7, 0, TAU);
      c.fill();
      block(c, 'IX', W / 2, H / 2, u * 2.3, K.violet, K.pink, u * 0.08);
      athlete(c, W * 0.3, H * 0.94, H * 0.72, 'layup', { flat: 'rgba(31,13,56,0.85)', hairStyle: 'braids' });
      athlete(c, W * 0.71, H * 0.94, H * 0.66, 'jumper', { flat: 'rgba(31,13,56,0.85)', hairStyle: 'pony' }, { flip: true });
      hoopLines(c, W, H, u, false);
      scuff(c, W, H, 9);
    },
  },
  'play-a': {
    u: 58,
    paint(c, W, H, u) {
      c.fillStyle = K.coral;
      c.fillRect(0, 0, W, H);
      burst(c, u * 1.6, H / 2, W * 1.2, 26, K.sun);
      c.fillStyle = K.night;
      c.beginPath();
      c.arc(u * 1.6, H / 2, u * 3.4, 0, TAU);
      c.fill();
      for (let i = 0; i < 5; i++) athlete(c, W * 0.52 + i * u * 1.15, H * (0.86 - i * 0.05), H * 0.46, i % 2 ? 'jumper' : 'layup', { flat: [K.night, K.wine, K.violet, K.teal, K.cream][i] });
      hoopLines(c, W, H, u, true);
      scuff(c, W, H, 5);
    },
  },
  'play-b': {
    u: 58,
    paint(c, W, H, u) {
      c.fillStyle = K.lime;
      c.fillRect(0, 0, W, H);
      for (let i = 0; i < 7; i++) {
        c.strokeStyle = [K.green, K.teal, K.duke, K.violet, K.coral, K.orange, K.sun][i];
        c.lineWidth = u * 0.9;
        c.beginPath();
        c.arc(W * 1.02, H * 1.05, u * (2.2 + i * 1.6), Math.PI, Math.PI * 1.5);
        c.stroke();
      }
      text(c, 'BE BACK BEFORE THE LIGHTS', W * 0.5, H * 0.1, FONT.display(u * 0.7), K.night, 'center', W * 0.86);
      hoopLines(c, W, H, u, true, K.night);
      scuff(c, W, H, 6);
    },
  },
  /* The soccer cage: a street drawn as a pitch. */
  cage: {
    u: 48,
    paint(c, W, H, u) {
      c.fillStyle = '#1f8a5a';
      c.fillRect(0, 0, W, H);
      for (let i = 0; i < 10; i++) {
        c.fillStyle = i % 2 ? '#1f8a5a' : '#27996a';
        c.fillRect((i * W) / 10, 0, W / 10 + 1, H);
      }
      wave(c, [[W * 0.2, 0], [W * 0.42, H * 0.3], [W * 0.3, H * 0.7], [W * 0.5, H], [W * 0.7, H], [W * 0.7, H], [W * 0.7, H], [W * 0.5, H * 0.6], [W * 0.62, H * 0.3], [W * 0.4, 0]], K.sun);
      c.strokeStyle = LINE;
      c.lineWidth = u * 0.1;
      const m = u * 0.4;
      c.strokeRect(m, m, W - 2 * m, H - 2 * m);
      c.beginPath();
      c.moveTo(W / 2, m);
      c.lineTo(W / 2, H - m);
      c.stroke();
      c.beginPath();
      c.arc(W / 2, H / 2, u * 1.6, 0, TAU);
      c.stroke();
      for (const s of [0, 1]) c.strokeRect(s ? W - m - u * 2.4 : m, H / 2 - u * 2.4, u * 2.4, u * 4.8);
      athlete(c, W * 0.27, H * 0.88, H * 0.66, 'kick', { flat: 'rgba(247,240,223,0.9)' });
      athlete(c, W * 0.72, H * 0.9, H * 0.62, 'bicycle', { flat: 'rgba(22,32,58,0.8)' });
      text(c, '10', W * 0.5, H * 0.5, FONT.display(u * 1.8), K.night);
      scuff(c, W, H, 10);
    },
  },
};

/** Paint on plazas, crossings and sidewalks. Transparent where nothing is painted. */
export const GROUND_ART: Record<string, GroundArt> = {
  /* Chilo's Square: one long ribbon from the bar to the boulevard. */
  square: {
    u: 34,
    paint(c, W, H) {
      wave(c, [[0, H * 0.2], [W * 0.3, 0], [W * 0.4, H * 0.5], [W, H * 0.3], [W, H * 0.62], [W, H * 0.62], [W, H * 0.62], [W * 0.5, H * 0.8], [W * 0.3, H * 0.3], [0, H * 0.5]], 'rgba(239,91,70,0.82)');
      wave(c, [[0, H * 0.5], [W * 0.3, H * 0.3], [W * 0.5, H * 0.8], [W, H * 0.62], [W, H * 0.8], [W, H * 0.8], [W, H * 0.8], [W * 0.5, H], [W * 0.3, H * 0.5], [0, H * 0.68]], 'rgba(242,182,47,0.85)');
      wave(c, [[0, H * 0.68], [W * 0.3, H * 0.5], [W * 0.5, H], [W, H * 0.8], [W, H * 0.95], [W, H * 0.95], [W, H * 0.95], [W * 0.5, H * 1.12], [W * 0.3, H * 0.68], [0, H * 0.84]], 'rgba(31,138,131,0.85)');
      scuffAlpha(c, W, H, 3);
    },
  },
  /* A crossing painted as keys of colour. */
  crossing: {
    u: 40,
    paint(c, W, H) {
      const cols = [K.coral, K.sun, K.teal, K.duke, K.violet, K.pink, K.lime];
      const n = 12;
      for (let i = 0; i < n; i++) {
        c.fillStyle = cols[i % 7];
        c.globalAlpha = 0.88;
        c.fillRect((i * W) / n + W * 0.01, 0, W / n - W * 0.02, H);
      }
      c.globalAlpha = 1;
      scuffAlpha(c, W, H, 4);
    },
  },
  /* Activism plaza: lanes that gather at a microphone. */
  gather: {
    u: 30,
    paint(c, W, H) {
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU;
        c.strokeStyle = [K.red, K.cream, K.sun, K.night][i % 4];
        c.globalAlpha = 0.8;
        c.lineWidth = W * 0.012;
        c.beginPath();
        c.moveTo(W / 2 + Math.cos(a) * W * 0.5, H / 2 + Math.sin(a) * H * 0.5);
        c.quadraticCurveTo(W / 2 + Math.cos(a + 0.5) * W * 0.3, H / 2 + Math.sin(a + 0.5) * H * 0.3, W / 2 + Math.cos(a + 0.2) * W * 0.1, H / 2 + Math.sin(a + 0.2) * H * 0.1);
        c.stroke();
      }
      c.globalAlpha = 0.9;
      c.fillStyle = K.red;
      c.beginPath();
      c.arc(W / 2, H / 2, W * 0.1, 0, TAU);
      c.fill();
      c.globalAlpha = 1;
      scuffAlpha(c, W, H, 68);
    },
  },
  /* Olympic-style plaza: a running track that bends and stops. */
  track: {
    u: 34,
    paint(c, W, H, u) {
      const lanes = 6;
      const lw = u * 0.95;
      for (let i = 0; i < lanes; i++) {
        c.strokeStyle = i % 2 ? '#b5483a' : '#c25545';
        c.lineWidth = lw + 1;
        c.beginPath();
        c.ellipse(W / 2, H / 2, W / 2 - lw * (i + 0.6), H / 2 - lw * (i + 0.6), 0, 0, TAU);
        c.stroke();
      }
      for (let i = 0; i <= lanes; i++) {
        c.strokeStyle = 'rgba(247,240,223,0.9)';
        c.lineWidth = u * 0.07;
        c.beginPath();
        c.ellipse(W / 2, H / 2, W / 2 - lw * (i + 0.1), H / 2 - lw * (i + 0.1), 0, 0, TAU);
        c.stroke();
      }
      for (let i = 0; i < lanes; i++) text(c, String(i + 1), W / 2, lw * (i + 0.62), FONT.display(u * 0.7), LINE);
      c.globalCompositeOperation = 'destination-out';
      const r = rng(36);
      for (let i = 0; i < 260; i++) {
        c.fillStyle = `rgba(0,0,0,${r.range(0.05, 0.35)})`;
        c.beginPath();
        c.arc(r.range(0, W), r.range(0, H), r.range(1, 7), 0, TAU);
        c.fill();
      }
      c.globalCompositeOperation = 'source-over';
    },
  },
  /* Stadium square: the crowd's chalk before a match. */
  fans: {
    u: 28,
    paint(c, W, H, u) {
      const s = ['OLÉ', '¡VAMOS!', 'SING', 'ALLEZ', 'يلا', '대~한민국', 'FORZA', 'VAI!'];
      const cols = [K.sun, K.cream, K.coral, K.sky, K.lime, K.pink];
      const r = rng(11);
      for (let i = 0; i < 8; i++) {
        c.save();
        c.translate((W * (i + 0.5)) / 8, H * r.range(0.35, 0.65));
        c.rotate(r.range(-0.18, 0.18));
        c.globalAlpha = 0.8;
        text(c, s[i], 0, 0, FONT.display(u * 1.9), cols[i % 6]);
        c.restore();
      }
      c.globalAlpha = 1;
      scuffAlpha(c, W, H, 12);
    },
  },
  /* Chalk on the sidewalk: hopscotch, a small hoop, an arrow. */
  chalk: {
    u: 40,
    paint(c, W, H, u) {
      c.strokeStyle = 'rgba(247,240,223,0.85)';
      c.lineWidth = u * 0.06;
      const b = u * 0.8;
      let y = H * 0.1;
      [1, 2, 1, 2, 1].forEach((n, i) => {
        for (let k = 0; k < n; k++) {
          c.strokeRect(W / 2 - (n * b) / 2 + k * b, y, b, b);
          text(c, String(i + 1 + k), W / 2 - (n * b) / 2 + (k + 0.5) * b, y + b / 2, FONT.display(b * 0.6), ['#f08bb0', '#f2b62f', '#6fb3d9'][i % 3]);
        }
        y += b;
      });
      scuffAlpha(c, W, H, 1);
    },
  },
  /* What the podium casts when nobody is standing on it. */
  fistShadow: {
    u: 60,
    paint(c, W, H) {
      c.fillStyle = 'rgba(24,18,26,0.5)';
      c.fillRect(W * 0.34, H * 0.42, W * 0.32, H * 0.58);
      c.beginPath();
      c.roundRect(W * 0.2, H * 0.1, W * 0.6, H * 0.36, W * 0.12);
      c.fill();
      c.globalCompositeOperation = 'destination-out';
      for (let i = 1; i < 4; i++) c.fillRect(W * (0.2 + i * 0.15) - 3, H * 0.1, 5, H * 0.17);
      c.globalCompositeOperation = 'source-over';
    },
  },
  stencilHuman: {
    u: 90,
    paint(c, W, H) {
      athlete(c, W * 0.5, H * 0.96, H * 0.8, 'stand', { flat: 'rgba(247,240,223,0.85)' });
      scuffAlpha(c, W, H, 7);
    },
  },
};

function scuffAlpha(c: C, W: number, H: number, seed: number) {
  const r = rng(seed);
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 520; i++) {
    c.fillStyle = `rgba(0,0,0,${r.range(0.08, 0.5)})`;
    c.beginPath();
    c.ellipse(r.range(0, W), r.range(0, H), r.range(1, 16), r.range(0.8, 3.4), r.range(0, 3), 0, TAU);
    c.fill();
  }
  c.globalCompositeOperation = 'source-over';
}

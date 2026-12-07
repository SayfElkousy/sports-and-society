/**
 * Tileable surface textures, drawn once at load. Each maps to a fixed real-world size (see `M`),
 * so a brick is the same size on every building. Colour comes from vertex colours; these
 * textures are mostly light so the tint shows through.
 */
import * as THREE from 'three';
import { rng } from './rng';
import { CSS } from './palette';
import { drawBall, drawHoop, sketchLine, FONT, text } from './draw';

/** Metres covered by one repeat of each texture. */
export const M = { brick: 3, stucco: 4, wood: 3, asphalt: 10, sidewalk: 4, grass: 6, gravel: 5, roof: 6, stone: 3, concrete: 4, metal: 2, shutter: 2.4, tile: 1.2 };

function tex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat = true) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  draw(c);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function noise(c: CanvasRenderingContext2D, w: number, h: number, amount: number, seed: number, size = 2) {
  const r = rng(seed);
  for (let i = 0; i < (w * h) / 40; i++) {
    const v = r.next();
    c.fillStyle = v > 0.5 ? `rgba(255,255,255,${amount * r.next()})` : `rgba(0,0,0,${amount * r.next()})`;
    c.fillRect(r.next() * w, r.next() * h, size * r.next() + 1, size * r.next() + 1);
  }
}

/** Light-valued brick so the vertex colour decides red, brown, cream or painted. */
/** Courses per 3 m texture repeat: real New York brick is laid about 12 courses to the metre. */
const BRICK_ROWS = 36;
const BRICK_PX = 1024;
/** Common bond: a course of headers (short ends) every sixth course, as on most tenement walls. */
const isHeader = (row: number) => row % 6 === 5;
export function brickTexture() {
  return tex(BRICK_PX, BRICK_PX, (c) => {
    const r = rng(23);
    const S = BRICK_PX;
    c.fillStyle = '#bdb2a2'; // mortar
    c.fillRect(0, 0, S, S);
    const bh = S / BRICK_ROWS;
    const m = 2.5; // mortar joint, px
    for (let row = 0; row < BRICK_ROWS; row++) {
      const bw = isHeader(row) ? bh * 1.45 : bh * 2.9;
      const off = isHeader(row) ? bw / 2 : row % 2 ? bw / 2 : 0;
      for (let x = -bw * 2; x < S + bw; x += bw) {
        let l = 0.8 + r.next() * 0.22;
        if (r.chance(0.04)) l *= 0.76; // a clinker
        const warm = r.range(-0.04, 0.05); // some bricks redder, some browner
        const R = Math.round(255 * Math.min(1, l * (1 + warm)));
        const G = Math.round(255 * Math.min(1, l * 0.955));
        const B = Math.round(255 * Math.min(1, l * (0.93 - warm * 0.6)));
        c.fillStyle = `rgb(${R},${G},${B})`;
        c.fillRect(x + off + m / 2, row * bh + m / 2, bw - m, bh - m);
        c.fillStyle = 'rgba(0,0,0,0.12)';
        c.fillRect(x + off + m / 2, row * bh + bh - m / 2 - 2, bw - m, 2);
        if (r.chance(0.25)) {
          c.fillStyle = `rgba(0,0,0,${0.03 + r.next() * 0.06})`;
          c.fillRect(x + off + r.next() * bw * 0.5, row * bh + m / 2, bw * r.range(0.15, 0.45), bh - m);
        }
      }
    }
    // soot and patched repointing at the scale of a whole wall section
    for (let i = 0; i < 18; i++) {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      const a = r.range(0.03, 0.08);
      g.addColorStop(0, `rgba(40,30,24,${a})`);
      g.addColorStop(1, 'rgba(40,30,24,0)');
      c.save();
      c.translate(r.next() * S, r.next() * S);
      c.scale(r.range(60, 200), r.range(40, 140));
      c.fillStyle = g;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    }
    noise(c, S, S, 0.07, 5, 1);
  });
}

/** A height field turned into a tangent-space normal map (Sobel), for raised bricks and blocks. */
function normalTex(w: number, h: number, height: (c: CanvasRenderingContext2D) => void, strength = 2.5) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  height(c);
  const src = c.getImageData(0, 0, w, h).data;
  const out = c.createImageData(w, h);
  const H = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (H(x + 1, y - 1) + 2 * H(x + 1, y) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x - 1, y) - H(x - 1, y + 1)) * strength;
      const dy = (H(x - 1, y + 1) + 2 * H(x, y + 1) + H(x + 1, y + 1) - H(x - 1, y - 1) - 2 * H(x, y - 1) - H(x + 1, y - 1)) * strength;
      const n = new THREE.Vector3(-dx, dy, 1).normalize();
      const i = (y * w + x) * 4;
      out.data[i] = (n.x * 0.5 + 0.5) * 255;
      out.data[i + 1] = (n.y * 0.5 + 0.5) * 255;
      out.data[i + 2] = (n.z * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  c.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export function brickNormal() {
  const S = 512;
  return normalTex(S, S, (c) => {
    const r = rng(23);
    c.fillStyle = '#3a3a3a';
    c.fillRect(0, 0, S, S);
    const bh = S / BRICK_ROWS;
    for (let row = 0; row < BRICK_ROWS; row++) {
      const bw = isHeader(row) ? bh * 1.45 : bh * 2.9;
      const off = isHeader(row) ? bw / 2 : row % 2 ? bw / 2 : 0;
      for (let x = -bw * 2; x < S + bw; x += bw) {
        const v = 190 + r.int(-14, 14);
        c.fillStyle = `rgb(${v},${v},${v})`;
        c.fillRect(x + off + 1.2, row * bh + 1.2, bw - 2.4, bh - 2.4);
      }
    }
    noise(c, S, S, 0.25, 6, 1);
  }, 1.4);
}

/** Dressed stone (limestone bases, cornices, lintels): smooth ashlar with fine, pale joints. */
const STONE_ROWS = 5;
export function stoneTexture() {
  return tex(512, 512, (c) => {
    const r = rng(91);
    const S = 512;
    c.fillStyle = '#cfc8bb';
    c.fillRect(0, 0, S, S);
    const bh = S / STONE_ROWS;
    for (let row = 0; row < STONE_ROWS; row++) {
      let x = row % 2 ? -bh * 1.1 : 0;
      while (x < S) {
        const bw = bh * r.range(1.6, 2.6);
        const g = 236 + r.int(-8, 8);
        c.fillStyle = `rgb(${g},${g - 3},${g - 8})`;
        c.fillRect(x + 1.5, row * bh + 1.5, Math.min(bw, S - x) - 3, bh - 3);
        x += bw;
      }
    }
    // the joint must also wrap at the right-hand edge
    c.fillStyle = '#cfc8bb';
    c.fillRect(S - 1.5, 0, 1.5, S);
    noise(c, S, S, 0.06, 93, 2);
    for (let i = 0; i < 40; i++) {
      c.fillStyle = `rgba(90,80,64,${r.range(0.02, 0.05)})`;
      c.fillRect(r.next() * S, r.next() * S, r.range(10, 60), r.range(4, 30));
    }
  });
}
export function stoneNormal() {
  // the same block layout as stoneTexture (same seed and draw order), as a height field
  return normalTex(256, 256, (c) => {
    const r = rng(91);
    const S = 256;
    const k = 0.5;
    c.fillStyle = '#404040';
    c.fillRect(0, 0, S, S);
    const bh = S / STONE_ROWS;
    for (let row = 0; row < STONE_ROWS; row++) {
      let x = row % 2 ? -bh * 1.1 : 0;
      while (x < S) {
        const bw = bh * r.range(1.6, 2.6);
        r.int(-8, 8);
        c.fillStyle = '#c8c8c8';
        c.fillRect(x + 1.5 * k, row * bh + 1.5 * k, Math.min(bw, S - x) - 3 * k, bh - 3 * k);
        x += bw;
      }
    }
    noise(c, S, S, 0.15, 94, 1);
  }, 0.7);
}

/** Board-formed concrete: faint panel joints and tie holes. */
export function concreteTexture() {
  return tex(256, 256, (c) => {
    c.fillStyle = '#e6e2dc';
    c.fillRect(0, 0, 256, 256);
    noise(c, 256, 256, 0.1, 101, 3);
    c.fillStyle = 'rgba(0,0,0,0.12)';
    c.fillRect(0, 127, 256, 2);
    c.fillRect(127, 0, 2, 256);
    for (const [x, y] of [[32, 32], [96, 32], [160, 32], [224, 32], [32, 96], [96, 96], [160, 96], [224, 96]]) {
      c.beginPath();
      c.arc(x, y, 2.4, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.arc(x, y + 128, 2.4, 0, Math.PI * 2);
      c.fill();
    }
    // rain streaks
    const r = rng(103);
    for (let i = 0; i < 14; i++) {
      const x = r.next() * 256;
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, 'rgba(60,52,44,0.10)');
      g.addColorStop(1, 'rgba(60,52,44,0)');
      c.fillStyle = g;
      c.fillRect(x, 0, r.range(2, 6), r.range(60, 256));
    }
  });
}

/** Alpha gradient for contact shadows: dark at the wall (v = 1), fading out (v = 0). */
export function contactTexture() {
  const cv = document.createElement('canvas');
  cv.width = 4;
  cv.height = 64;
  const c = cv.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, '#7a7a7a');
  g.addColorStop(1, '#000000');
  c.fillStyle = g;
  c.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(cv);
  return t;
}

/** Painted steel: a light, slightly mottled surface so railings and frames are not flat plastic. */
export function metalTexture() {
  return tex(128, 128, (c) => {
    c.fillStyle = '#eeeeee';
    c.fillRect(0, 0, 128, 128);
    noise(c, 128, 128, 0.12, 111, 2);
    const r = rng(113);
    for (let i = 0; i < 10; i++) {
      c.fillStyle = `rgba(120,70,40,${0.05 + r.next() * 0.08})`; // rust spots
      c.beginPath();
      c.arc(r.next() * 128, r.next() * 128, r.range(1, 4), 0, Math.PI * 2);
      c.fill();
    }
  });
}

/** Roll-down steel shutters: horizontal corrugation. */
export function shutterTexture() {
  return tex(128, 128, (c) => {
    for (let y = 0; y < 128; y += 8) {
      const g = c.createLinearGradient(0, y, 0, y + 8);
      g.addColorStop(0, '#f4f4f2');
      g.addColorStop(0.5, '#c9c9c6');
      g.addColorStop(1, '#a9a9a6');
      c.fillStyle = g;
      c.fillRect(0, y, 128, 8);
    }
    noise(c, 128, 128, 0.08, 121, 2);
  });
}
export function shutterNormal() {
  return normalTex(64, 64, (c) => {
    for (let y = 0; y < 64; y++) {
      const v = 128 + Math.sin((y / 4) * Math.PI) * 100;
      c.fillStyle = `rgb(${v},${v},${v})`;
      c.fillRect(0, y, 64, 1);
    }
  }, 1.2);
}

/** White subway tile with dark grout, for station walls and the gym. */
export function tileTexture() {
  return tex(128, 128, (c) => {
    c.fillStyle = '#8a857c';
    c.fillRect(0, 0, 128, 128);
    for (let row = 0; row < 8; row++) {
      const off = row % 2 ? 16 : 0;
      for (let x = -32; x < 160; x += 32) {
        c.fillStyle = '#fbf9f3';
        c.fillRect(x + off + 1, row * 16 + 1, 30, 14);
        c.fillStyle = 'rgba(255,255,255,0.6)';
        c.fillRect(x + off + 2, row * 16 + 2, 12, 3);
      }
    }
  });
}

/**
 * Facade texture for the distant skyline: one repeat = one bay (2.7 m) by one floor (3.1 m).
 * The emissive variant lights a random scatter of windows.
 */
export function facadeTextures() {
  const W = 512;
  const cols = 8;
  const rows = 8;
  const cw = W / cols;
  const rh = W / rows;
  const r = rng(131);
  const lit: boolean[] = Array.from({ length: cols * rows }, () => r.chance(0.07));
  const blind: number[] = Array.from({ length: cols * rows }, () => (r.chance(0.45) ? r.range(0.15, 0.7) : 0));
  const tone: number[] = Array.from({ length: cols * rows }, () => r.int(-14, 14));
  const map = tex(W, W, (c) => {
    c.fillStyle = '#e4ded4';
    c.fillRect(0, 0, W, W);
    noise(c, W, W, 0.05, 133, 2);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const wx = x * cw + cw * 0.26;
        const wy = y * rh + rh * 0.2;
        const ww = cw * 0.48;
        const wh = rh * 0.56;
        // a pale sill and a lintel shadow
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.fillRect(wx - 2, wy + wh, ww + 4, 3);
        c.fillStyle = 'rgba(0,0,0,0.12)';
        c.fillRect(wx - 2, wy - 3, ww + 4, 3);
        const g = 112 + tone[i];
        c.fillStyle = lit[i] ? '#e9cf9c' : `rgb(${g - 18},${g - 4},${g + 8})`;
        c.fillRect(wx, wy, ww, wh);
        if (!lit[i] && blind[i]) {
          c.fillStyle = 'rgba(232,224,206,0.9)';
          c.fillRect(wx, wy, ww, wh * blind[i]);
        }
        // sky reflection on the upper pane and a sash bar
        c.fillStyle = 'rgba(200,220,235,0.18)';
        c.fillRect(wx, wy, ww, wh * 0.45);
        c.fillStyle = 'rgba(40,36,32,0.55)';
        c.fillRect(wx, wy + wh * 0.48, ww, 2);
      }
  });
  const emissive = tex(W, W, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, W);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++)
        if (lit[y * cols + x]) {
          c.fillStyle = '#8a6a36';
          c.fillRect(x * cw + cw * 0.26, y * rh + rh * 0.2, cw * 0.48, rh * 0.56);
        }
  });
  return { map, emissive, bayW: 2.7 * cols, floorH: 3.1 * rows };
}

export function stuccoTexture() {
  return tex(256, 256, (c) => {
    c.fillStyle = '#eee8dc';
    c.fillRect(0, 0, 256, 256);
    noise(c, 256, 256, 0.07, 9, 3);
    const r = rng(11);
    for (let i = 0; i < 10; i++) {
      const x = r.next() * 256;
      const y = r.next() * 256;
      sketchLine(c, x, y, x + r.range(-6, 6), y + r.range(10, 30), { width: 1, color: 'rgba(58,49,41,0.18)', wobble: 1, passes: 1 });
    }
  });
}

export function woodTexture() {
  return tex(256, 256, (c) => {
    const r = rng(31);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const g = 230 + r.int(-14, 10);
      c.fillStyle = `rgb(${g},${g - 6},${g - 14})`;
      c.fillRect(0, (i * 256) / n, 256, 256 / n);
      sketchLine(c, 0, (i * 256) / n, 256, (i * 256) / n, { width: 1.5, color: 'rgba(58,49,41,0.4)', wobble: 1, passes: 1 });
    }
    noise(c, 256, 256, 0.06, 3);
  });
}

export function asphaltTexture() {
  return tex(512, 512, (c) => {
    c.fillStyle = '#e0dcd6';
    c.fillRect(0, 0, 512, 512);
    noise(c, 512, 512, 0.16, 41, 3);
    const r = rng(43);
    for (let i = 0; i < 7; i++) {
      let x = r.next() * 512;
      let y = r.next() * 512;
      for (let k = 0; k < 5; k++) {
        const nx = x + r.range(-30, 30);
        const ny = y + r.range(-30, 30);
        sketchLine(c, x, y, nx, ny, { width: 1, color: 'rgba(40,36,32,0.25)', wobble: 2, passes: 1 });
        x = nx;
        y = ny;
      }
    }
  });
}

export function sidewalkTexture() {
  return tex(256, 256, (c) => {
    c.fillStyle = '#f1ece2';
    c.fillRect(0, 0, 256, 256);
    noise(c, 256, 256, 0.06, 51);
    for (let i = 0; i <= 4; i++) {
      sketchLine(c, 0, i * 64, 256, i * 64, { width: 1.6, color: 'rgba(58,49,41,0.32)', wobble: 1.2, passes: 1 });
      sketchLine(c, i * 64, 0, i * 64, 256, { width: 1.6, color: 'rgba(58,49,41,0.32)', wobble: 1.2, passes: 1 });
    }
  });
}

export function grassTexture() {
  return tex(256, 256, (c) => {
    c.fillStyle = '#e9efd9';
    c.fillRect(0, 0, 256, 256);
    const r = rng(61);
    for (let i = 0; i < 900; i++) {
      const x = r.next() * 256;
      const y = r.next() * 256;
      c.strokeStyle = `rgba(${r.chance(0.5) ? '60,90,40' : '255,255,230'},${0.12 + r.next() * 0.14})`;
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + r.range(-2, 2), y - r.range(3, 7));
      c.stroke();
    }
  });
}

export function gravelTexture() {
  return tex(256, 256, (c) => {
    c.fillStyle = '#efe6d2';
    c.fillRect(0, 0, 256, 256);
    noise(c, 256, 256, 0.18, 71, 3);
  });
}

export function roofTexture() {
  return tex(256, 256, (c) => {
    c.fillStyle = '#e4e0da';
    c.fillRect(0, 0, 256, 256);
    noise(c, 256, 256, 0.1, 81, 3);
    for (let i = 0; i < 8; i++) sketchLine(c, 0, i * 32 + 16, 256, i * 32 + 16, { width: 1, color: 'rgba(0,0,0,0.12)', wobble: 1, passes: 1 });
  });
}

/** White/grey stripes; the awning's vertex colour tints the white bands. */
export function awningTexture() {
  return tex(64, 64, (c) => {
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : '#e9e4da';
      c.fillRect(i * 16, 0, 16, 64);
    }
    noise(c, 64, 64, 0.05, 2);
  });
}

export function chainlinkTexture() {
  const t = tex(64, 64, (c) => {
    c.clearRect(0, 0, 64, 64);
    c.strokeStyle = 'rgba(60,60,58,0.9)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 32);
    c.lineTo(32, 0);
    c.lineTo(64, 32);
    c.lineTo(32, 64);
    c.closePath();
    c.moveTo(-32, 32);
    c.lineTo(0, 0);
    c.moveTo(64, 0);
    c.lineTo(96, 32);
    c.stroke();
  });
  return t;
}

/** A full basketball court, painted the city's way: terracotta key, forest border. */
export function courtTexture(variant: 'terracotta' | 'blue' | 'green' = 'terracotta') {
  const base = variant === 'blue' ? '#6f8ea3' : variant === 'green' ? '#5f8a63' : CSS.court;
  return tex(
    1024,
    560,
    (c) => {
      const W = 1024;
      const H = 560;
      c.fillStyle = CSS.courtOuter;
      c.fillRect(0, 0, W, H);
      const m = 40;
      c.fillStyle = base;
      c.fillRect(m, m, W - 2 * m, H - 2 * m);
      noise(c, W, H, 0.06, 13, 3);
      const line = (x1: number, y1: number, x2: number, y2: number) => sketchLine(c, x1, y1, x2, y2, { width: 6, color: '#f6f0e2', wobble: 1.5 });
      line(m, m, W - m, m);
      line(W - m, m, W - m, H - m);
      line(W - m, H - m, m, H - m);
      line(m, H - m, m, m);
      line(W / 2, m, W / 2, H - m);
      c.strokeStyle = '#f6f0e2';
      c.lineWidth = 6;
      c.beginPath();
      c.arc(W / 2, H / 2, 62, 0, Math.PI * 2);
      c.stroke();
      for (const side of [0, 1]) {
        const x0 = side ? W - m : m;
        const dir = side ? -1 : 1;
        c.fillStyle = side ? 'rgba(47,93,74,0.55)' : 'rgba(47,93,74,0.55)';
        c.fillRect(side ? x0 - 190 : x0, H / 2 - 64, 190, 128);
        line(x0, H / 2 - 64, x0 + dir * 190, H / 2 - 64);
        line(x0, H / 2 + 64, x0 + dir * 190, H / 2 + 64);
        line(x0 + dir * 190, H / 2 - 64, x0 + dir * 190, H / 2 + 64);
        c.beginPath();
        c.arc(x0 + dir * 190, H / 2, 64, side ? Math.PI / 2 : -Math.PI / 2, side ? -Math.PI / 2 : Math.PI / 2, false);
        c.stroke();
        c.beginPath();
        c.arc(x0 + dir * 52, H / 2, 236, side ? Math.PI / 2 + 0.25 : -Math.PI / 2 + 0.25, side ? -Math.PI / 2 - 0.25 : Math.PI / 2 - 0.25, side ? false : false);
        c.stroke();
      }
      text(c, '23', W / 2, H / 2, FONT.display(64), 'rgba(246,240,226,0.85)');
    },
    false,
  );
}

export function pitchTexture() {
  return tex(
    1024,
    664,
    (c) => {
      const W = 1024;
      const H = 664;
      for (let i = 0; i < 12; i++) {
        c.fillStyle = i % 2 ? '#6e9a5a' : '#78a463';
        c.fillRect((i * W) / 12, 0, W / 12 + 1, H);
      }
      noise(c, W, H, 0.05, 17, 3);
      const m = 30;
      const line = (x1: number, y1: number, x2: number, y2: number) => sketchLine(c, x1, y1, x2, y2, { width: 4, color: '#f6f0e2', wobble: 1.2 });
      line(m, m, W - m, m);
      line(W - m, m, W - m, H - m);
      line(W - m, H - m, m, H - m);
      line(m, H - m, m, m);
      line(W / 2, m, W / 2, H - m);
      c.strokeStyle = '#f6f0e2';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(W / 2, H / 2, 82, 0, Math.PI * 2);
      c.stroke();
      for (const s of [0, 1]) {
        const x0 = s ? W - m : m;
        const d = s ? -1 : 1;
        line(x0, H / 2 - 180, x0 + d * 150, H / 2 - 180);
        line(x0 + d * 150, H / 2 - 180, x0 + d * 150, H / 2 + 180);
        line(x0 + d * 150, H / 2 + 180, x0, H / 2 + 180);
        line(x0, H / 2 - 80, x0 + d * 50, H / 2 - 80);
        line(x0 + d * 50, H / 2 - 80, x0 + d * 50, H / 2 + 80);
        line(x0 + d * 50, H / 2 + 80, x0, H / 2 + 80);
      }
    },
    false,
  );
}

/** Painted ground decals for plazas: a hand-drawn compass and hopscotch-style court art. */
export function plazaArtTexture() {
  return tex(
    512,
    512,
    (c) => {
      c.clearRect(0, 0, 512, 512);
      c.strokeStyle = 'rgba(47,93,74,0.7)';
      drawHoop(c, 256, 200, 2.2, 'rgba(42,38,34,0.7)');
      drawBall(c, 256, 360, 40, 'basket', 'rgba(42,38,34,0.8)', 'rgba(217,119,46,0.85)');
    },
    false,
  );
}

/**
 * A glass curtain wall: 1.5 m mullions, a vision band and a darker spandrel per 3.15 m floor.
 * One repeat covers 6.3 m × 6.3 m (four panels across, two floors up). Some panes show blinds.
 */
export const CURTAIN_REPEAT = 6.3;
export function curtainTexture() {
  return tex(512, 512, (c) => {
    const r = rng(77);
    const S = 512;
    const colW = S / 4;
    const flH = S / 2;
    c.fillStyle = '#c4c8ca';
    c.fillRect(0, 0, S, S);
    for (let f = 0; f < 2; f++)
      for (let i = 0; i < 4; i++) {
        const x = i * colW + 3;
        const y = f * flH + 3;
        const w = colW - 6;
        // spandrel band
        c.fillStyle = '#56626b';
        c.fillRect(x, y, w, flH * 0.22);
        // vision glass
        const g = 200 + r.int(-22, 18);
        const gy = y + flH * 0.22 + 3;
        const gh = flH - 6 - flH * 0.22 - 3;
        c.fillStyle = `rgb(${g - 30},${g - 12},${g})`;
        c.fillRect(x, gy, w, gh);
        if (r.chance(0.45)) {
          c.fillStyle = r.chance(0.5) ? 'rgba(236,230,214,0.85)' : 'rgba(210,204,190,0.8)';
          c.fillRect(x, gy, w, gh * r.range(0.15, 0.6));
        }
        // the transom line
        c.fillStyle = '#9aa1a5';
        c.fillRect(x, gy + gh * 0.82, w, 2);
      }
    noise(c, S, S, 0.04, 78, 2);
  });
}

/** Dappled leaves for the tree crowns. */
export function leafTexture() {
  return tex(256, 256, (c) => {
    const r = rng(55);
    c.fillStyle = '#d8d8d8';
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) {
      const v = r.int(150, 255);
      c.fillStyle = `rgb(${v},${v},${Math.round(v * 0.94)})`;
      c.beginPath();
      c.ellipse(r.next() * 256, r.next() * 256, r.range(2, 6), r.range(1.5, 4), r.next() * Math.PI, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 300; i++) {
      c.fillStyle = `rgba(30,40,20,${r.range(0.15, 0.4)})`;
      c.fillRect(r.next() * 256, r.next() * 256, r.range(2, 5), r.range(2, 5));
    }
  });
}

/**
 * City grime: vertical rain streaks, soot blotches and a darker street-level band, computed from
 * world position so every wall weathers differently. Applied to masonry and concrete materials.
 */
export function weather(mat: THREE.Material, strength = 1) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGrime = { value: strength };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWP;
uniform float uGrime;
float gH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gN(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(gH(i), gH(i+vec2(1,0)), f.x), mix(gH(i+vec2(0,1)), gH(i+vec2(1,1)), f.x), f.y); }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{
  float hz = vWP.x + vWP.z;
  float streak = gN(vec2(hz * 2.1, vWP.y * 0.11));
  float wide = gN(vec2(hz * 0.45, vWP.y * 0.05 + 7.0));
  float blot = gN(vec2(hz * 0.16 + 3.0, vWP.y * 0.2));
  float g = 1.0 - uGrime * (0.16 * smoothstep(0.5, 0.95, streak) + 0.12 * smoothstep(0.35, 0.9, wide) + 0.1 * blot);
  g *= mix(0.84, 1.0, smoothstep(0.15, 2.8, vWP.y));
  diffuseColor.rgb *= g;
}`,
      );
  };
  mat.customProgramCacheKey = () => `weather-${strength}`;
  return mat;
}

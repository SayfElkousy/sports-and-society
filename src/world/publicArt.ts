/**
 * PUBLIC ART IN THE STREET — sculptures, banners, posters, vendors, wires and the small contradictions.
 * Nothing here has a museum label. Big pieces are meant to be seen from a block away; the rest rewards
 * coming back.
 */
import * as THREE from 'three';
import { rng } from './rng';
import { mtx } from './geo';
import { CYL, CYL6, CONE, SPHERE, atlasQuad, hash, sub, type CityKit } from './city';
import { CURB_H, STREET_Z, buildingHeight, footprint, type CityPlan, type Facing } from './layout';
import { FONT, text } from './draw';
import { INKS as K, block } from './murals';
import { WALL_POSTERS, climateBall, lampBanner, poster, ticker } from './streetArt';

const N: Record<Facing, [number, number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
const YAW: Record<Facing, number> = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };

/** A poster on a wall: (x, z) on the wall plane, y the centre. */
function paste(k: CityKit, key: string, x: number, y: number, z: number, facing: Facing, w = 1.1, h = 1.65, tilt = 0) {
  const lw = w >= h ? 400 : 200;
  const uv = k.posterAtlas.add(`street-${key}`, lw, Math.round((lw * h) / w), poster(key));
  const [nx, nz] = N[facing];
  atlasQuad(k.b.poster, mtx(x + nx * 0.03, CURB_H + y, z + nz * 0.03, YAW[facing], 1, 1, 1, 0, tilt), w, h, uv);
}

/** A scrolling strip of light. */
export function led(k: CityKit, kind: 'odds' | 'stadium' | 'news', x: number, y: number, z: number, facing: Facing, w: number, h: number) {
  const cv = document.createElement('canvas');
  cv.width = 2048;
  cv.height = 64;
  ticker(kind)(cv.getContext('2d')!, 2048, 64);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(w / h / 32, 1);
  k.anim.tickers.push(t);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
  const [nx, nz] = N[facing];
  mesh.position.set(x + nx * 0.2, CURB_H + y, z + nz * 0.2);
  mesh.rotation.y = YAW[facing];
  k.extra.push(mesh);
  k.b.metal.box(0, 0, -0.06, w + 0.24, h + 0.24, 0.1, { color: 0x1c1b1a, matrix: mtx(x + nx * 0.2, CURB_H + y, z + nz * 0.2, YAW[facing]) });
}

export function buildPublicArt(k: CityKit, plan: CityPlan) {
  const r = rng(4004);
  const p = k.b.paint;
  const mt = k.b.metal;
  const cone = (m: THREE.Matrix4, col: number) => p.geometry(CONE, m, col);

  /* ------------------------------------------------ posters on every exposed side wall */
  const FACE: Record<Facing, { left: Facing; right: Facing }> = { s: { left: 'w', right: 'e' }, n: { left: 'e', right: 'w' }, e: { left: 's', right: 'n' }, w: { left: 'n', right: 's' } };
  const stopClear = (x: number, z: number) => plan.spots.every((s) => Math.hypot(s.x - x, s.z - z) > 2.2);
  for (const b of plan.buildings) {
    if (b.backdrop || b.landmark) continue;
    const f = footprint(b);
    for (const side of ['left', 'right'] as const) {
      if (!b.sides?.[side]) continue;
      const dir = FACE[b.facing][side];
      const low = plan.heroes.some((h) => h.facing === dir && h.y < 4 && h.x > f.x0 - 1 && h.x < f.x1 + 1 && h.z > f.z0 - 1 && h.z < f.z1 + 1);
      if (low) continue;
      const [nx, nz] = N[dir];
      const len = nx ? f.z1 - f.z0 : f.x1 - f.x0;
      const pr = rng(hash(b.id + side));
      let u = -len / 2 + 1.6 + pr.range(0, 2);
      while (u < len / 2 - 1.2) {
        const n = pr.int(1, 3);
        for (let i = 0; i < n && u < len / 2 - 0.8; i++, u += 1.2) {
          const x = nx ? (nx > 0 ? f.x1 : f.x0) : (f.x0 + f.x1) / 2 + u;
          const z = nx ? (f.z0 + f.z1) / 2 + u : nz > 0 ? f.z1 : f.z0;
          if (stopClear(x, z)) paste(k, pr.pick(WALL_POSTERS), x, 1.9 + pr.range(-0.08, 0.1), z, dir, 1.1, 1.65, pr.range(-0.03, 0.03));
        }
        u += pr.range(2.5, 6);
      }
    }
  }

  /* ------------------------------------------------ lamp-post banners */
  plan.items.forEach((it, i) => {
    if (it.kind !== 'lamp' || Math.abs(it.x) > 102 || i % 2) return;
    const uv = k.posterAtlas.add(`lamp-${i % 6}`, 96, 256, lampBanner(i % 6));
    const m = mtx(it.x, CURB_H, it.z, (it.rot ?? 0) + Math.PI / 2);
    mt.box(0.5, 5.5, 0, 0.9, 0.04, 0.04, { color: 0x3a3836, matrix: m });
    mt.box(0.5, 3.6, 0, 0.9, 0.04, 0.04, { color: 0x3a3836, matrix: m });
    atlasQuad(k.b.poster, sub(m, mtx(0.52, 4.55, 0.012)), 0.7, 1.86, uv);
    atlasQuad(k.b.poster, sub(m, mtx(0.52, 4.55, -0.012, Math.PI)), 0.7, 1.86, uv);
  });

  /* ------------------------------------------------ strings of pennants over the streets */
  const pennants = (x0: number, z0: number, x1: number, z1: number, y: number, cols: number[]) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.75);
    const yaw = Math.atan2(-(z1 - z0), x1 - x0);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const sag = Math.sin(t * Math.PI) * 1.1;
      const m = mtx(x0 + (x1 - x0) * t, y - sag, z0 + (z1 - z0) * t, yaw);
      for (const s of [1, -1]) {
        const a = new THREE.Vector3(-s * 0.26, 0, 0);
        const c = new THREE.Vector3(s * 0.26, 0, 0);
        const d = new THREE.Vector3(0, -0.6, 0);
        p.quad(a, d, c, c, [[0, 0], [0, 0], [0, 0], [0, 0]], cols[i % cols.length], 0, m);
      }
      mt.box(0, 0.01, 0, 0.78, 0.02, 0.02, { color: 0x3a3836, matrix: m });
    }
  };
  const fest = [0xc8342f, 0xf2b62f, 0x1f8a83, 0x0a4f9e, 0xf5ecd8, 0x6b3fa0, 0xe8742c];
  for (const z of [-16, -4, 8, 18]) pennants(-44.4, z, -25.6, z + 1.5, 8.6, fest);
  for (const x of [42, 56, 70, 84]) pennants(x, 22.6, x + 2, 41.4, 8.8, [0xc8342f, 0xf5ecd8, 0x2f7d4f, 0xf2b62f, 0x0a4f9e]);
  for (const z of [46, 54, 62, 70]) pennants(-4.4, z, 4.4, z + 0.6, 8.4, fest);
  for (const x of [-80, -66, -52]) pennants(x, -41.6, x + 1, -22.6, 8.8, fest);

  /* a cloth banner over Iverson Lane, and a quieter sign in a window beneath it */
  {
    const uv = k.posterAtlas.add('banner-champs', 640, 96, (c, w, h) => {
      c.fillStyle = K.red;
      c.fillRect(0, 0, w, h);
      block(c, 'CITY CHAMPIONS · 3RD YEAR RUNNING', w / 2, h / 2, h * 0.6, K.cream, K.wine, 3, 'center', w - 40);
    });
    for (const s of [0, Math.PI]) atlasQuad(k.b.poster, mtx(-35, CURB_H + 9.4, -20.4, s), 15, 2.2, uv);
    paste(k, 'protest', -21.2, 5.7, -41.46, 's', 1.0, 0.95, 0.04);
  }

  /* ------------------------------------------------ wires and poles down Pacquiao Street */
  for (const x of [-98.6]) {
    let prev: THREE.Vector3 | null = null;
    for (let z = -88; z <= 88; z += 22) {
      if (STREET_Z.some((s) => Math.abs(s - z) < 9)) continue;
      k.b.wood.geometry(CYL6, mtx(x, CURB_H + 4.6, z, 0, 0.13, 9.2, 0.13), 0x5c4632);
      k.b.wood.box(x, CURB_H + 8.5, z, 2.2, 0.14, 0.14, { color: 0x5c4632 });
      mt.geometry(CYL, mtx(x + 0.35, CURB_H + 7.3, z, 0, 0.24, 0.8, 0.24), 0x8a8f90);
      k.circles.push({ x, z, r: 0.25 });
      const top = new THREE.Vector3(x, CURB_H + 8.6, z);
      if (prev) {
        for (const dx of [-0.9, 0, 0.9]) {
          const S = 8;
          for (let i = 0; i < S; i++) {
            const a = prev.clone().lerp(top, i / S);
            const b = prev.clone().lerp(top, (i + 1) / S);
            a.y -= Math.sin((i / S) * Math.PI) * 0.8;
            b.y -= Math.sin(((i + 1) / S) * Math.PI) * 0.8;
            const len = a.distanceTo(b);
            mt.box(0, 0, 0, 0.03, 0.03, len, { color: 0x1c1b1a, matrix: mtx(x + dx, (a.y + b.y) / 2, (a.z + b.z) / 2, 0, 1, 1, 1, Math.atan2(a.y - b.y, b.z - a.z)) });
          }
        }
      }
      prev = top;
    }
  }

  /* ------------------------------------------------ ivy on quiet walls */
  for (const [x, z, y0, w, facing] of [[-82, -60, 1, 4, 'e'], [75.2, 8.6, 1, 5, 'n'], [-16.3, 21.6, 0.5, 2.4, 'e'], [-60.6, 17, 1, 5, 'e'], [20.2, 52.6, 1, 4, 'n'], [44.4, -78, 1, 5, 'w']] as const) {
    const [nx, nz] = N[facing];
    for (let i = 0; i < 26; i++) {
      const u = r.range(-w / 2, w / 2);
      const y = y0 + Math.pow(r.next(), 1.5) * 7;
      const s = r.range(0.35, 0.8);
      k.trees.crown2.add(mtx(x + nx * 0.1 + (nx ? 0 : u), CURB_H + y, z + nz * 0.1 + (nx ? u : 0), 0, nx ? 0.16 : s, s, nx ? s : 0.16), r.pick([0x55763c, 0x638548, 0x4a6a34, 0x6f9150]));
    }
  }

  /* ------------------------------------------------ the climate ball: walk around it */
  {
    const x = 68.5;
    const z = 42.4;
    const R = 1.9;
    p.geometry(CYL, mtx(x, CURB_H + 0.2, z, 0, 2.3, 0.4, 2.3), 0x3a4a42);
    const t = new THREE.CanvasTexture(climateBall(k.quality === 'low' ? 160 : 320));
    t.colorSpace = THREE.SRGBColorSpace;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }));
    ball.position.set(x, CURB_H + 0.4 + R, z);
    // the perfect side faces the boulevard
    ball.rotation.y = Math.PI;
    ball.castShadow = ball.receiveShadow = k.quality !== 'low';
    k.extra.push(ball);
    k.circles.push({ x, z, r: 2.3 });
    // water and shade for the queue
    for (const hx of [72.6, 74.2]) {
      mt.box(hx, CURB_H + 0.75, 45.4, 0.5, 1.5, 0.4, { color: 0x2f8fb8 });
      mt.box(hx, CURB_H + 1.25, 45.1, 0.36, 0.06, 0.3, { color: 0xd8e4e8 });
      p.box(hx, CURB_H + 1.62, 45.4, 0.5, 0.24, 0.4, { color: 0xf5ecd8 });
      k.rects.push({ x0: hx - 0.25, x1: hx + 0.25, z0: 45.1, z1: 45.6, h: 1.5 });
    }
    
  }

  /* ------------------------------------------------ a green promise above two idling buses */
  {
    for (const bx of [-64]) {
      const m = mtx(bx, 0, 36.2, 0);
      p.box(0, 1.75, 0, 10.4, 2.5, 2.5, { color: bx > 80 ? 0xf5ecd8 : 0x2f5d8a, matrix: m });
      p.box(0, 3.06, 0, 10, 0.14, 2.2, { color: 0xd8d4c8, matrix: m });
      k.b.glass.box(0, 2.25, 0, 9.8, 1.05, 2.54, { color: 0x2c3a44, matrix: m });
      k.b.glass.box(0, 2.1, 0, 10.44, 1.3, 2.1, { color: 0x2c3a44, matrix: m });
      p.box(0, 0.75, 0, 10.42, 0.16, 2.54, { color: 0xc8342f, matrix: m });
      for (const wx of [-3.4, 3.2]) for (const wz of [-1.1, 1.1]) mt.geometry(CYL, sub(m, mtx(wx, 0.5, wz, 0, 0.5, 0.3, 0.5, Math.PI / 2)), 0x1c1b1a);
      k.rects.push({ x0: bx - 5.2, x1: bx + 5.2, z0: 34.95, z1: 37.45, h: 3.2 });
      k.anim.steam.push({ x: bx + 5.6, z: 36.6 }, { x: bx + 5.9, z: 36.0 });
    }
  }

  /* ------------------------------------------------ Olympic-style plaza: torch, flags, two questions and a gap */
  {
    // the flame stands in the space between the two questions
    const tx = -94.0;
    const tz = 49.7;
    k.b.stone.geometry(CYL, mtx(tx, CURB_H + 0.25, tz, 0, 1.4, 0.5, 1.4), 0xd8cfbf);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      mt.box(0, 0, 0, 0.14, 4.8, 0.3, { color: 0xc9a24a, matrix: mtx(tx + Math.cos(a) * 0.5, CURB_H + 2.8, tz + Math.sin(a) * 0.5, -a, 1, 1, 1, 0, 0.1) });
    }
    mt.geometry(CYL, mtx(tx, CURB_H + 5.3, tz, 0, 1.0, 0.5, 1.0), 0xc9a24a);
    for (const [s, h, col] of [[0.85, 1.9, 0xff8a2a], [0.6, 2.4, 0xffc24a], [0.32, 2.0, 0xfff0b0]] as const) k.b.glow.geometry(CONE, mtx(tx, CURB_H + 5.5 + h / 2, tz, 0, s, h, s), col);
    k.circles.push({ x: tx, z: tz, r: 1.4 });
    const cols = [0xc8342f, 0xf5ecd8, 0x2f5d8a, 0xf2b62f, 0x2f7d4f, 0x6b3fa0, 0xe8742c, 0x1f8a83];
    cols.forEach((col, i) => k.anim.flags.push({ x: -94.2 + i * 3.1, y: 6.0, z: 39.4, rot: 0, color: col, w: 1.7, h: 1.1 }));
    cols.forEach((_, i) => mt.geometry(CYL6, mtx(-94.2 + i * 3.1, CURB_H + 3.3, 39.4, 0, 0.05, 6.6, 0.05), 0xcfcac0));
    // what was left at the edge of the celebration: a glove, a ribbon, a folded paper
    p.geometry(SPHERE, mtx(-92.3, CURB_H + 0.12, 47.2, 0.4, 0.2, 0.12, 0.13), 0x1b1714);
    p.box(-92.2, CURB_H + 0.02, 51.6, 0.5, 0.02, 0.34, { color: 0xefe6d2 });
    p.box(-92.0, CURB_H + 0.03, 52.3, 0.9, 0.02, 0.08, { color: 0xc8342f });
  }

  /* ------------------------------------------------ activism plaza: a fist the size of a house */
  {
    const m = mtx(-59.5, CURB_H, 56.4, Math.PI);
    const c1 = 0x8a5a3c;
    const c2 = 0x9a6846;
    k.b.concrete.box(0, 0.3, 0, 4.4, 0.6, 2.6, { color: 0xbdb6aa, uvScale: 4, matrix: m });
    p.box(0, 2.3, 0, 1.6, 3.6, 1.2, { color: c1, matrix: m, ao: 2 });
    p.box(0, 3.7, 0, 1.78, 0.5, 1.36, { color: 0xf2b62f, matrix: m });
    p.box(0, 4.8, 0, 2.3, 1.7, 1.5, { color: c1, matrix: m });
    for (let i = 0; i < 4; i++) p.box(-0.87 + i * 0.58, 5.45, 0.5, 0.54, 1.25, 0.95, { color: i % 2 ? c1 : c2, matrix: m });
    p.box(0.1, 4.66, 0.86, 1.75, 0.5, 0.5, { color: c2, matrix: m });
    k.lines.box(0, 4.8, 0.1, 2.3, 1.9, 1.7, m);
    k.rects.push({ x0: -61.7, x1: -57.3, z0: 55.1, z1: 57.7, h: 6 });
    // placards leaning where people left them
    const words = ['EQUAL PAY', 'SAFE COACHES', 'OUR COURT', 'LISTEN', 'REST'];
    words.forEach((w, i) => {
      const uv = k.posterAtlas.add(`placard-${w}`, 160, 110, (c, cw, ch) => {
        c.fillStyle = [K.sun, K.cream, K.coral, K.sky, K.lime][i];
        c.fillRect(0, 0, cw, ch);
        text(c, w, cw / 2, ch / 2, FONT.display(40), K.ink, 'center', cw - 14);
      });
      const pm = mtx(-65 + i * 1.5, CURB_H, 58.7, Math.PI, 1, 1, 1, 0.16);
      k.b.wood.box(0, 0.8, 0, 0.06, 1.6, 0.04, { color: 0xb48a5e, matrix: pm });
      atlasQuad(k.b.poster, sub(pm, mtx(0, 1.5, 0.04)), 1.2, 0.82, uv);
    });
  }

  /* ------------------------------------------------ the betting shop, and the quiet thing beside it */
  {
    led(k, 'odds', 5, 5.1, -41.44, 's', 9.4, 0.62);
    led(k, 'odds', 5, 6.0, -41.44, 's', 9.4, 0.36);
  }
  /* LED ribbons elsewhere: the stadium, the cinema block, the social lane */
  led(k, 'news', 4.4, 5.4, 64, 'w', 10, 0.5);

  /* ------------------------------------------------ the social lane: comments thicken with every step */
  {
    const cr = rng(606);
    const says = ['washed', 'TRADE HIM', 'top 5 easily', 'source?', 'cooked', 'LOCK', 'prove it', 'carried', 'ratio', 'not him', 'overpaid', 'GOAT', 'stick to sports', 'who asked', 'bust', '84 → 82'];
    const cols = ['#ffffff', K.cream, K.coral, K.lime, K.sky, K.sun, K.lilac];
    for (let i = 0; i < 120; i++) {
      const t = Math.sqrt(i / 120);
      const z = 44 + t * 29 + cr.range(-1, 1);
      const side = i % 2 ? 1 : -1;
      const say = says[i % says.length];
      const col = cols[i % cols.length];
      const uv = k.posterAtlas.add(`say-${i % 24}`, 200, 70, (c, w, h) => {
        c.fillStyle = '#2a2622';
        c.fillRect(0, 0, w, h);
        c.fillStyle = col;
        c.fillRect(3, 3, w - 6, h - 6);
        text(c, say, w / 2, h / 2 + 1, FONT.sans(30, 700), K.ink, 'center', w - 24);
      });
      const w = cr.range(1.2, 1.5 + t * 1.8);
      // keep clear of the big mural on the west wall of the entrance
      if (z > 73 || z < 44 || (z < 55.6 && side < 0 && cr.chance(0.5))) continue;
      atlasQuad(k.b.poster, mtx(side * (z < 55.6 ? 5.86 : 4.2), CURB_H + cr.range(2.6, 4 + t * 8), z, side > 0 ? -Math.PI / 2 : Math.PI / 2, 1, 1, 1, 0, cr.range(-0.09, 0.09)), w, w * 0.35, uv);
    }
  }

  /* ------------------------------------------------ Kroc Gym: plates, sign, black steel */
  {
    const g = plan.kroc;
    const z1 = g.z + g.d / 2;
    for (const [x, R, col] of [[49.2, 1.7, 0xc8342f], [50.9, 1.25, 0xf2b62f]] as const) {
      mt.geometry(CYL, mtx(x, CURB_H + R, z1 + 1.5, 0.35, R, 0.34, R, Math.PI / 2), col);
      mt.geometry(CYL, mtx(x, CURB_H + R, z1 + 1.5, 0.35, R * 0.34, 0.4, R * 0.34, Math.PI / 2), 0x2a2826);
      k.circles.push({ x, z: z1 + 1.5, r: R * 0.6 });
    }
    const uv = k.posterAtlas.add('kroc-roof', 640, 170, (c, w, h) => {
      c.fillStyle = '#141210';
      c.fillRect(0, 0, w, h);
      block(c, 'KROC GYM', w / 2, h / 2, h * 0.86, K.sun, K.red, 7, 'center', w - 40);
    });
    for (let i = 0; i < 5; i++) mt.box(g.x - 13.8 + i * 2.6, CURB_H + 13, z1 - 0.62, 0.16, 4, 0.16, { color: 0x1c1b1a });
    mt.box(g.x - 8.6, CURB_H + 14.2, z1 - 0.35, 11.4, 3.1, 0.2, { color: 0x1c1b1a });
    atlasQuad(k.b.poster, mtx(g.x - 8.6, CURB_H + 14.2, z1 - 0.23), 11, 2.92, uv);
    for (const x of [g.x - 15.4, g.x - 10, g.x + 10, g.x + 15.4]) mt.box(x, CURB_H + 5.5, z1 + 0.12, 0.36, 11, 0.3, { color: 0x1c1b1a });
    mt.box(g.x, CURB_H + 4.55, z1 + 0.14, g.w, 0.3, 0.34, { color: 0xf2b62f });
    mt.box(g.x, CURB_H + 10.9, z1 + 0.14, g.w, 0.36, 0.34, { color: 0x1c1b1a });
  }
  /* next door, the scoreboard that only appears at the recovery centre */
  paste(k, 'human', 88.2, 5.7, -41.44, 's', 1.9, 1.5);

  /* ------------------------------------------------ small contradictions */
  // a sneaker and the hands behind it, side by side under the price tag
  paste(k, 'sneaker', 44.47, 2.0, 13.6, 'w', 1.6, 2.4);
  paste(k, 'labor', 44.47, 2.0, 15.4, 'w', 1.6, 2.4);
  // a perfect rating, torn across the face
  paste(k, 'perfect', -25.53, 1.9, -50.4, 'w', 1.3, 1.95, -0.04);
  // a camera looks straight at a fitness-tracker ad
  paste(k, 'watch', 10.03, 1.95, -44.2, 'e', 1.3, 1.95);
  {
    const cm = mtx(13.4, CURB_H + 3.1, -44.2, -Math.PI / 2);
    mt.geometry(CYL6, mtx(13.6, CURB_H + 1.6, -44.2, 0, 0.06, 3.2, 0.06), 0x3a3836);
    mt.box(0, 0, 0, 0.3, 0.26, 0.6, { color: 0xd8d4cc, matrix: cm });
    k.b.glow.geometry(SPHERE, sub(cm, mtx(0, 0, 0.32, 0, 0.06, 0.06, 0.06)), 0xff3a2a);
  }
  // a door numbered 35, beside the wall he came through
  paste(k, 'door35', 25.56, 1.3, -19.4, 'e', 1.3, 2.5);
  // gloves on a fire escape above Pacquiao Street
  {
    const b = plan.buildings.find((q) => q.id.startsWith('w-w') && q.fireEscape && !q.blank?.length) ?? plan.buildings.find((q) => q.id.startsWith('w-w'));
    if (b) {
      const f = footprint(b);
      for (const [dy, dz] of [[0, 0], [-0.22, 0.24]]) {
        p.geometry(SPHERE, mtx(f.x0 - 1.35, CURB_H + 6.6 + dy, b.z + dz, 0, 0.17, 0.23, 0.17), 0xc8342f);
        p.box(f.x0 - 1.35, CURB_H + 6.88 + dy, b.z + dz, 0.2, 0.16, 0.2, { color: 0xf5ecd8 });
      }
    }
  }
  // a bet, facing the half courts where the kids shoot
  {
    const uv = k.posterAtlas.add('street-bet', 512, 220, poster('bet', false));
    const b = plan.buildings.find((q) => q.id === 'w-n-0');
    if (b) {
      const f = footprint(b);
      const y = CURB_H + buildingHeight(b) + 3.2;
      for (const x of [f.x0 + 2, f.x1 - 2]) mt.box(x, y - 2, f.z0 + 0.7, 0.16, 3.4, 0.16, { color: 0x34322f });
      mt.box((f.x0 + f.x1) / 2, y, f.z0 + 0.7, 9.2, 4.1, 0.2, { color: 0x2a2826 });
      atlasQuad(k.b.poster, mtx((f.x0 + f.x1) / 2, y, f.z0 + 0.58, Math.PI), 9, 3.87, uv);
    }
  }
  // a new board over the right half of an old mural
  {
    const h = plan.heroes.find((q) => q.key === 'community');
    if (h) {
      const uv = k.posterAtlas.add('street-trending', 400, 440, poster('trending', false));
      const w = h.w * 0.54;
      mt.box(h.x + 0.2, CURB_H + h.y + h.h * 0.54, h.z - h.w * 0.23, 0.3, w * 1.1 + 0.3, w + 0.3, { color: 0x1c1b1a });
      atlasQuad(k.b.poster, mtx(h.x + 0.37, CURB_H + h.y + h.h * 0.54, h.z - h.w * 0.23, Math.PI / 2), w, w * 1.1, uv);
    }
  }
  // the number and the silhouette, alone, in the park
  // (the ground stencil is in the plan; here a bench faces it)

  /* ------------------------------------------------ no critique: a corner for Big Ray */
  {
    const x = -26.7;
    const z = -53.2;
    paste(k, 'memorial', -25.53, 1.75, z, 'w', 1.3, 1.95);
    const cr = rng(51);
    for (let i = 0; i < 22; i++) {
      const cx = x + cr.range(0, 0.9);
      const cz = z + cr.range(-1.3, 1.3);
      const hgt = cr.range(0.14, 0.3);
      p.geometry(CYL6, mtx(cx, CURB_H + hgt / 2, cz, 0, 0.06, hgt, 0.06), cr.pick([0xf5ecd8, 0xc8342f, 0xf2b62f, 0x6fb3d9]));
      k.b.glow.geometry(SPHERE, mtx(cx, CURB_H + hgt + 0.05, cz, 0, 0.03, 0.06, 0.03), 0xffd27a);
    }
    for (let i = 0; i < 12; i++) p.geometry(SPHERE, mtx(x + cr.range(0.1, 0.8), CURB_H + 0.1, z + cr.range(-1.4, 1.4), 0, 0.1, 0.08, 0.1), cr.pick([0xef5b46, 0xf08bb0, 0xf5ecd8, 0xf2b62f]));
    p.geometry(SPHERE, mtx(x + 0.55, CURB_H + 0.14, z, 0, 0.14, 0.14, 0.14), 0xd8742e);
  }
  // a neighbourhood trophy case by the Playground
  {
    const m = mtx(-45.6, CURB_H, -44.6, -Math.PI / 2);
    k.b.wood.box(0, 0.5, 0, 2.6, 1.0, 0.7, { color: 0x6a4a30, uvScale: 3, matrix: m });
    k.b.wood.box(0, 2.3, 0, 2.7, 0.12, 0.8, { color: 0x6a4a30, uvScale: 3, matrix: m });
    for (const x of [-1.28, 1.28]) k.b.wood.box(x, 1.65, 0, 0.08, 1.3, 0.7, { color: 0x6a4a30, uvScale: 3, matrix: m });
    k.b.wood.box(0, 1.65, -0.32, 2.6, 1.3, 0.04, { color: 0x8a6440, uvScale: 3, matrix: m });
    for (let i = 0; i < 7; i++) {
      const x = -1.05 + i * 0.35;
      const s = [0.8, 1, 0.7, 1.3, 0.75, 1, 0.8][i];
      mt.geometry(CYL6, sub(m, mtx(x, 1.0 + 0.1 * s, 0, 0, 0.07 * s, 0.2 * s, 0.07 * s)), 0x5a4020);
      cone(sub(m, mtx(x, 1.0 + 0.4 * s, 0, 0, 0.13 * s, 0.4 * s, 0.13 * s, Math.PI)), 0xe0b04a);
    }
    k.rects.push({ x0: -46, x1: -45.2, z0: -46, z1: -43.2, h: 2.4 });
  }

  /* ------------------------------------------------ street vendors and things left against walls */
  for (const [x, z, rot, col] of [[-27.2, -6, Math.PI / 2, 0xc8342f], [42.6, 22, 0, 0xf2b62f], [-96.9, -20, Math.PI / 2, 0x1f8a83], [27.2, -20, -Math.PI / 2, 0x6b3fa0], [47.6, -39.0, 0, 0xe8742c], [-60, 39.6, 0, 0x0a4f9e]] as const) {
    // a folding table of caps, scarves and records under an umbrella
    const m = mtx(x, CURB_H, z, rot);
    k.b.wood.box(0, 0.78, 0, 1.8, 0.06, 0.8, { color: 0xb48a5e, uvScale: 3, matrix: m });
    for (const sx of [-0.8, 0.8]) for (const sz of [-0.3, 0.3]) mt.box(sx, 0.39, sz, 0.04, 0.78, 0.04, { color: 0x3a3836, matrix: m });
    for (let i = 0; i < 12; i++) p.box(-0.72 + (i % 6) * 0.29, 0.86, -0.2 + Math.floor(i / 6) * 0.36, 0.22, 0.1, 0.26, { color: r.pick(fest), matrix: m });
    mt.geometry(CYL6, sub(m, mtx(-0.7, 1.3, 0, 0, 0.03, 2.6, 0.03)), 0x8a8680);
    k.b.awning.geometry(CONE, sub(m, mtx(-0.3, 2.6, 0, 0, 1.5, 0.5, 1.5)), col);
    k.circles.push({ x, z, r: 0.7 });
  }
  // delivery bikes at the kerb
  for (const [x, z, rot] of [[-26.6, 10, 0.3], [27, 6, -0.2], [-43.2, 24.2, 1.4], [8, 25.4, 1.6], [63, -25, 1.5], [-97, 28, 0.2]] as const) {
    const m = mtx(x, CURB_H, z, rot, 1, 1, 1, 0, 0.12);
    for (const dz of [-0.52, 0.52]) mt.geometry(new THREE.TorusGeometry(0.33, 0.035, 6, 16), sub(m, mtx(0, 0.35, dz, Math.PI / 2)), 0x1c1b1a);
    mt.box(0, 0.6, 0, 0.05, 0.05, 1.0, { color: 0x2f7d4f, matrix: m });
    mt.box(0, 0.8, -0.25, 0.04, 0.5, 0.04, { color: 0x2f7d4f, matrix: m });
    mt.box(0, 1.0, 0.5, 0.5, 0.04, 0.04, { color: 0x1c1b1a, matrix: m });
    p.box(0, 1.0, -0.55, 0.46, 0.4, 0.44, { color: 0x1f8a83, matrix: m });
  }
  // a saxophone case, open, with coins: music outside Chilo's
  p.box(3.6, CURB_H + 0.06, 13.8, 0.9, 0.1, 0.36, { color: 0x1c1b1a, matrix: mtx(0, 0, 0) });
  p.box(3.6, CURB_H + 0.12, 13.8, 0.8, 0.02, 0.28, { color: 0x7a2a3a });

}

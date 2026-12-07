/**
 * KROC GYM, the combat-sports headquarters of Sports City (Exhibit 02, The UFC Monopoly).
 *
 * Fighters train at floor level: the octagon in the middle of the hall, a boxing ring, heavy bags, speed bags, the
 * roster wall of fighter cards. Above them, on steel legs, a glass office looks down on all of it: labor below,
 * control above. The parts that move (the outer cage that rises around the octagon, the event-night screen, the
 * money that travels up to the office, the cards that turn over) live in `Ufc`.
 * Images and labels only: no statistic or claim about any real promotion. The author's writing explains.
 */
import * as THREE from 'three';
import { mtx } from './geo';
import { CONE, CYL, SPHERE, atlasQuad, sub, type CityKit } from './city';
import { CURB_H, type CityPlan } from './layout';
import { Art } from './power';
import { plainSign } from './powerArt';
import type { UVRect } from './atlas';
import * as U from './ufcArt';

const TAU = Math.PI * 2;
const OCT = new THREE.CylinderGeometry(1, 1, 1, 8);
const GOLD = 0xc9a45a;

/** Where everything stands in the hall. Kroc Gym is 32 × 24 m, centred on (62, −53.5). */
export const GYM = {
  cage: { x: 62, z: -53, r: 4.1, deck: 0.55, fence: 1.9 },
  outer: { r: 7.7, h: 5.4 },
  ring: { x: 72.4, z: -59.6, s: 5.6, deck: 0.9 },
  office: { x0: 55, x1: 69, z0: -65, z1: -60.6, floor: 5.2, h: 3.1 },
  cards: { x: 77.42, z0: -55.2, step: 1.6, y: 2.05, w: 1.25, h: 1.75 },
  screen: { y: 7.2, w: 3.4, h: 1.9 },
};

/** the floor plan of the octagon (vertices, flats facing the axes) */
const octPts = (r: number) => Array.from({ length: 8 }, (_, i) => [Math.cos(Math.PI / 8 + (i * TAU) / 8) * r, Math.sin(Math.PI / 8 + (i * TAU) / 8) * r] as [number, number]);

/** A person built from rounded boxes, for the office and the ring corners: standing or seated, facing +z. */
function person(gb: CityKit['b']['paint'], m: THREE.Matrix4, o: { suit: number; skin: number; seated?: boolean; shirt?: number }) {
  const y0 = o.seated ? 0.45 : 0.9;
  if (o.seated) {
    for (const s of [-0.11, 0.11]) {
      gb.box(s, 0.47, 0.22, 0.15, 0.14, 0.46, { color: o.suit, matrix: m });
      gb.box(s, 0.24, 0.44, 0.13, 0.48, 0.13, { color: o.suit, matrix: m });
    }
  } else for (const s of [-0.11, 0.11]) gb.box(s, 0.45, 0, 0.15, 0.9, 0.16, { color: o.suit, matrix: m });
  gb.box(0, y0 + 0.33, 0, 0.44, 0.66, 0.26, { color: o.suit, matrix: m });
  gb.box(0, y0 + 0.5, 0.135, 0.12, 0.3, 0.01, { color: o.shirt ?? 0xf2efe6, matrix: m });
  for (const s of [-0.27, 0.27]) gb.box(s, y0 + 0.36, 0.02, 0.11, 0.58, 0.13, { color: o.suit, matrix: m });
  gb.geometry(SPHERE, sub(m, mtx(0, y0 + 0.82, 0, 0, 0.13, 0.15, 0.13)), o.skin);
}

export interface UfcStatic {
  art: Art;
  cardUV: { front: UVRect; back: UVRect }[];
  labelUV: UVRect[];
  chainlink: THREE.Material;
}

/** Everything in the hall that stands still. Called from buildKroc, after the room itself. */
export function buildUfcStatic(k: CityKit, plan: CityPlan): UfcStatic {
  const art = new Art(k.quality, 2048);
  const g = plan.kroc;
  const x0 = g.x - g.w / 2 + 0.5;
  const z0 = g.z - g.d / 2 + 0.5;
  const y = CURB_H + 0.02;
  const P = k.b.paint;
  const M = k.b.metal;

  /* ---------------- the octagon ---------------- */
  {
    const c = GYM.cage;
    P.geometry(OCT, mtx(c.x, y + c.deck / 2, c.z, Math.PI / 8, c.r + 0.25, c.deck, c.r + 0.25), 0x14161c);
    // the canvas: one painted octagon over the deck
    const uv = art.add('oct-mat', 512, 512, U.octagonMat);
    const pts = octPts(c.r);
    const top = y + c.deck + 0.01;
    const V = (px: number, pz: number) => new THREE.Vector3(c.x + px, top, c.z + pz);
    const UV = (px: number, pz: number): [number, number] => [uv.u0 + ((px + c.r) / (2 * c.r)) * (uv.u1 - uv.u0), uv.v1 - ((pz + c.r) / (2 * c.r)) * (uv.v1 - uv.v0)];
    for (let i = 0; i < 8; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[(i + 1) % 8];
      art.plain.quad(V(0, 0), V(bx, bz), V(ax, az), V(0, 0), [UV(0, 0), UV(bx, bz), UV(ax, az), UV(0, 0)], 0xffffff);
    }
    // padded posts and a top rail, chain-link between them
    for (let i = 0; i < 8; i++) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[(i + 1) % 8];
      M.geometry(CYL, mtx(c.x + ax, y + c.deck + c.fence / 2, c.z + az, 0, 0.1, c.fence, 0.1), 0x1c1b1a);
      P.geometry(CYL, mtx(c.x + ax, y + c.deck + 1.0, c.z + az, 0, 0.16, 1.2, 0.16), 0x14161c);
      const len = Math.hypot(bx - ax, bz - az);
      const ry = Math.atan2(bz - az, bx - ax);
      const mm = mtx(c.x + (ax + bx) / 2, y + c.deck + c.fence / 2, c.z + (az + bz) / 2, -ry);
      const Vq = (px: number, py: number) => new THREE.Vector3(px, py, 0);
      k.b.chainlink.quad(Vq(-len / 2, -c.fence / 2), Vq(len / 2, -c.fence / 2), Vq(len / 2, c.fence / 2), Vq(-len / 2, c.fence / 2), [[0, 0], [len, 0], [len, c.fence], [0, c.fence]], 0x6a6c70, 0, mm);
      M.box(0, c.fence / 2, 0, len, 0.08, 0.08, { color: 0x1c1b1a, matrix: mm });
      P.box(0, -c.fence / 2 + 0.12, 0, len, 0.24, 0.12, { color: i % 2 ? 0x1c1d22 : 0x8a1f1c, matrix: mm });
    }
    // a door in the fence and steps up to it, on the side facing the street door
    P.box(c.x, y + 0.14, c.z + c.r + 0.55, 1.2, 0.28, 0.5, { color: 0x2a2826 });
    k.rects.push({ x0: c.x - c.r - 0.3, x1: c.x + c.r + 0.3, z0: c.z - c.r - 0.3, z1: c.z + c.r + 0.3, h: c.deck + c.fence });
  }

  /* ---------------- the boxing ring ---------------- */
  {
    const r = GYM.ring;
    const h = r.s / 2;
    P.box(r.x, y + r.deck / 2, r.z, r.s, r.deck, r.s, { color: 0x2a2826 });
    P.box(r.x, y + r.deck + 0.02, r.z, r.s - 0.2, 0.04, r.s - 0.2, { color: 0x2f5d8a });
    P.box(r.x, y + r.deck + 0.045, r.z, r.s - 1.2, 0.01, r.s - 1.2, { color: 0x3a6da0 });
    const apron = art.add('ring-apron', 512, 96, U.ringApron);
    for (const [ry, dx, dz] of [[0, 0, h + 0.01], [Math.PI, 0, -h - 0.01], [Math.PI / 2, h + 0.01, 0], [-Math.PI / 2, -h - 0.01, 0]] as const) atlasQuad(art.plain, mtx(r.x + dx, y + r.deck / 2, r.z + dz, ry), r.s, r.deck * 0.9, apron);
    const corners: [number, number, number][] = [[-1, -1, 0xc8342f], [1, -1, 0xf2efe6], [1, 1, 0x1f5fa8], [-1, 1, 0xf2efe6]];
    for (const [sx, sz, col] of corners) {
      M.geometry(CYL, mtx(r.x + sx * (h - 0.25), y + r.deck + 0.75, r.z + sz * (h - 0.25), 0, 0.07, 1.5, 0.07), 0x9a9a96);
      P.box(r.x + sx * (h - 0.32), y + r.deck + 0.8, r.z + sz * (h - 0.32), 0.26, 1.2, 0.26, { color: col });
    }
    // three ropes on each side
    for (const ry of [0.45, 0.85, 1.25])
      for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]] as const) {
        const cx = r.x + ((ax + bx) / 2) * (h - 0.25);
        const cz = r.z + ((az + bz) / 2) * (h - 0.25);
        const along = ax === bx ? 'z' : 'x';
        M.geometry(CYL, mtx(cx, y + r.deck + ry, cz, 0, 0.035, r.s - 0.5, 0.035, along === 'z' ? Math.PI / 2 : 0, along === 'x' ? Math.PI / 2 : 0), ry === 0.85 ? 0xc8342f : 0xf2efe6);
      }
    // corner stools and a bucket, steps
    for (const [sx, sz] of [[-1, -1], [1, 1]] as const) {
      const sxp = r.x + sx * (h + 0.5);
      const szp = r.z + sz * (h - 0.6);
      M.geometry(CYL, mtx(sxp, y + 0.3, szp, 0, 0.22, 0.04, 0.22), 0x1c1b1a);
      for (let i = 0; i < 3; i++) M.box(sxp + Math.cos(i * 2.1) * 0.16, y + 0.15, szp + Math.sin(i * 2.1) * 0.16, 0.03, 0.3, 0.03, { color: 0x1c1b1a });
      P.geometry(CYL, mtx(sxp, y + 0.18, szp + sz * 0.5, 0, 0.16, 0.36, 0.16), 0xe9e1d0);
    }
    for (let i = 0; i < 3; i++) M.box(r.x - h - 0.3 - i * 0.3, y + 0.15 + i * 0.25, r.z + 1.6, 0.3, 0.06, 0.9, { color: 0x3a3836 });
    k.rects.push({ x0: r.x - h - 0.4, x1: r.x + h + 0.4, z0: r.z - h - 0.4, z1: r.z + h + 0.4, h: r.deck + 1.4 });
  }

  /* ---------------- heavy bags in a row, speed bags on the north wall ---------------- */
  {
    const bz = -55.1;
    M.box(72.6, y + 3.4, bz, 6.8, 0.18, 0.18, { color: 0x1c1b1a });
    for (const x of [69.4, 75.8]) M.box(x, y + 1.7, bz, 0.14, 3.4, 0.14, { color: 0x1c1b1a });
    [0xc8342f, 0x14161c, 0x2f5d8a, 0x14161c].forEach((col, i) => {
      const x = 70.2 + i * 1.6;
      M.box(x, y + 3.0, bz, 0.03, 0.7, 0.03, { color: 0x9a9a96 });
      P.geometry(CYL, mtx(x, y + 1.75, bz, 0, 0.32, 1.4, 0.32), col);
      P.geometry(CYL, mtx(x, y + 2.48, bz, 0, 0.33, 0.06, 0.33), 0x2a2826);
      P.geometry(CYL, mtx(x, y + 1.02, bz, 0, 0.33, 0.06, 0.33), 0x2a2826);
      k.circles.push({ x, z: bz, r: 0.4 });
    });
    for (let i = 0; i < 3; i++) {
      const sx = x0 + 1.4 + i * 1.3;
      const sm = mtx(sx, y, z0 + 0.1);
      k.b.wood.box(0, 1.95, 0.35, 1.0, 0.08, 0.7, { color: 0x6a4a30, matrix: sm });
      M.box(0, 1.85, 0.35, 0.04, 0.16, 0.04, { color: 0x9a9a96, matrix: sm });
      P.geometry(SPHERE, sub(sm, mtx(0, 1.62, 0.35, 0, 0.11, 0.17, 0.11)), 0xc8342f);
      M.box(0, 1.2, 0.04, 0.08, 2.0, 0.08, { color: 0x1c1b1a, matrix: sm });
    }
    // gloves on hooks, tape, a timer board
    for (let i = 0; i < 6; i++) P.geometry(SPHERE, mtx(x0 + 5.6 + i * 0.36, y + 1.5 - (i % 2) * 0.08, z0 + 0.12, 0, 0.13, 0.16, 0.1), [0xc8342f, 0x1f5fa8, 0x14161c][i % 3]);
    art.quad(mtx(x0 + 7.2, y + 2.6, z0 + 0.04), 1.2, 0.5, art.add('round-timer', 256, 108, plainSign('ROUND 3 · 2:47', '#14161c', '#ff3d4a')), true);
  }

  /* ---------------- the office: on steel legs over the north end of the hall ---------------- */
  {
    const o = GYM.office;
    const fy = y + o.floor;
    const cx = (o.x0 + o.x1) / 2;
    const cz = (o.z0 + o.z1) / 2;
    const W = o.x1 - o.x0;
    const D = o.z1 - o.z0;
    // the slab and the roof, edged in gold
    k.b.concrete.box(cx, fy - 0.16, cz, W, 0.32, D, { color: 0x3a3836 });
    k.b.concrete.box(cx, fy + o.h + 0.12, cz, W + 0.2, 0.24, D + 0.2, { color: 0x2a2826 });
    for (const yy of [fy - 0.02, fy + o.h]) M.box(cx, yy, o.z1 + 0.02, W, 0.07, 0.07, { color: GOLD });
    // steel legs and cross-bracing
    for (const x of [o.x0 + 0.3, cx, o.x1 - 0.3]) {
      M.box(x, y + o.floor / 2 - 0.16, o.z1 - 0.3, 0.32, o.floor - 0.3, 0.32, { color: 0x1c1b1a });
      k.circles.push({ x, z: o.z1 - 0.3, r: 0.35 });
    }
    for (const [a, b] of [[o.x0 + 0.3, cx], [cx, o.x1 - 0.3]] as const) {
      const L = Math.hypot(b - a, o.floor - 0.6);
      M.box(0, 0, 0, L, 0.08, 0.08, { color: 0x1c1b1a, matrix: mtx((a + b) / 2, y + o.floor / 2, o.z1 - 0.3, 0, 1, 1, 1, 0, Math.atan2(o.floor - 0.6, b - a)) });
    }
    // solid ends; a lit back wall; the glass front is drawn by Ufc
    for (const x of [o.x0 + 0.08, o.x1 - 0.08]) k.b.wood.box(x, fy + o.h / 2, cz, 0.16, o.h, D, { color: 0x3a2416, uvScale: 1 });
    const wall = art.add('office-wall', 768, 192, U.officeWall);
    atlasQuad(art.lit, mtx(cx, fy + o.h / 2, o.z0 + 0.06), W - 0.4, o.h - 0.1, wall);
    k.b.wood.box(cx, fy + 0.01, cz, W - 0.3, 0.02, D - 0.2, { color: 0x5a3a24, uvScale: 1 });
    k.b.glow.box(cx, fy + o.h - 0.06, cz, W - 1, 0.04, 0.3, { color: 0xffe2b0 });
    // the sign on the fascia, facing the hall
    atlasQuad(art.lit, mtx(cx, fy + o.h + 0.12, o.z1 + 0.13), 7.2, 0.46, art.add('office-sign', 640, 48, U.officeSign));
    // a desk, two chairs, a screen, a man behind the desk and one at the glass
    k.b.wood.box(cx, fy + 0.38, o.z0 + 1.9, 2.8, 0.06, 1.0, { color: 0x24160c, uvScale: 1 });
    k.b.wood.box(cx, fy + 0.19, o.z0 + 1.9, 2.6, 0.38, 0.9, { color: 0x3a2416, uvScale: 1 });
    P.box(cx - 0.7, fy + 0.62, o.z0 + 1.6, 0.7, 0.42, 0.04, { color: 0x14161c });
    k.b.glow.box(cx - 0.7, fy + 0.62, o.z0 + 1.625, 0.64, 0.36, 0.01, { color: 0x6fb3d9 });
    P.box(cx, fy + 0.5, o.z0 + 1.15, 0.6, 1.0, 0.6, { color: 0x14161c });
    person(P, mtx(cx, fy + 0.02, o.z0 + 1.15, 0), { suit: 0x1b2233, skin: 0xc99a76, seated: true });
    person(P, mtx(o.x0 + 3.2, fy + 0.02, o.z1 - 0.7, 0.15), { suit: 0x2a2f3a, skin: 0x8a5a3c });
    person(P, mtx(o.x1 - 3.6, fy + 0.02, o.z1 - 0.9, -0.3), { suit: 0x14161c, skin: 0xe0b48e, shirt: 0x6d1f3a });
    // a leather sofa and a drinks cabinet
    P.box(o.x1 - 1.6, fy + 0.3, o.z0 + 0.8, 2.2, 0.6, 0.8, { color: 0x4a1a16 });
    k.b.wood.box(o.x0 + 1.4, fy + 0.6, o.z0 + 0.5, 1.6, 1.2, 0.5, { color: 0x24160c, uvScale: 1 });
    // the stair up from the hall, and a landing
    const sx = o.x0 - 1.3;
    const steps = 14;
    const run = 5.8 / steps;
    const rise = o.floor / steps;
    for (let i = 0; i < steps; i++) M.box(sx, y + rise * (i + 0.5), o.z1 + 5.8 - run * (i + 0.5), 1.3, 0.06, run + 0.04, { color: 0x3a3836 });
    for (const s of [-0.68, 0.68]) {
      const L = Math.hypot(5.8, o.floor);
      M.box(0, 0, 0, 0.08, 0.3, L, { color: 0x1c1b1a, matrix: mtx(sx + s, y + o.floor / 2, o.z1 + 2.9, 0, 1, 1, 1, Math.atan2(o.floor, 5.8)) });
      M.box(0, 0, 0, 0.05, 0.05, L, { color: 0x9a9a96, matrix: mtx(sx + s, y + o.floor / 2 + 1.0, o.z1 + 2.9, 0, 1, 1, 1, Math.atan2(o.floor, 5.8)) });
    }
    M.box(sx + 0.65, fy - 0.1, o.z1 - 0.7, 2.6, 0.2, 1.6, { color: 0x3a3836 });
    M.box(sx, y + o.floor / 2, o.z1 - 1.3, 0.2, o.floor, 0.2, { color: 0x1c1b1a });
    k.rects.push({ x0: sx - 0.7, x1: sx + 0.7, z0: o.z1 - 1.5, z1: o.z1 + 5.8, h: o.floor });
  }

  /* ---------------- the roster wall ---------------- */
  const cardUV: UfcStatic['cardUV'] = [];
  {
    const c = GYM.cards;
    const zc = c.z0 + (c.step * (U.CARDS.length - 1)) / 2;
    atlasQuad(art.lit, mtx(c.x + 0.05, y + 2.4, zc, -Math.PI / 2), c.step * U.CARDS.length + 0.6, 3.6, art.add('roster-wall', 900, 316, U.rosterWall));
    for (let i = 0; i < U.CARDS.length; i++) {
      cardUV.push({ front: art.add(`card-front-${i}`, 240, 336, U.cardFront(i)), back: art.add(`card-back-${i}`, 240, 336, U.cardBack(i)) });
      // a small spot over each card
      M.geometry(CONE, mtx(c.x - 0.25, y + 3.55, c.z0 + i * c.step, 0, 0.12, 0.18, 0.12, 0, Math.PI * 0.75), 0x1c1b1a);
    }
  }

  /* ---------------- fight posters on the west wall (over the mirrors) and outside ---------------- */
  for (let i = 0; i < 8; i++) {
    const uv = art.add(`fight-poster-${i % U.FIGHT_POSTER_COUNT}`, 240, 360, U.fightPoster(i % U.FIGHT_POSTER_COUNT));
    atlasQuad(art.plain, mtx(x0 + 0.06, y + 4.6, g.z + 9 - i * 2.6, Math.PI / 2), 1.6, 2.4, uv);
  }
  {
    // on the street front, beside the door
    const zf = g.z + g.d / 2 + 0.04;
    for (let i = 0; i < 3; i++) atlasQuad(art.plain, mtx(g.door.x - 9.6 + i * 1.5, y + 1.55, zf), 1.3, 1.95, art.add(`fight-poster-${(i + 1) % U.FIGHT_POSTER_COUNT}`, 240, 360, U.fightPoster((i + 1) % U.FIGHT_POSTER_COUNT)));
  }

  const labelUV = U.SYSTEM.map((w) => art.add(`sys-${w}`, 320, 96, U.systemLabel(w)));
  for (const m of art.meshes()) k.extra.push(m);
  return { art, cardUV, labelUV, chainlink: k.mats.chainlink as THREE.Material };
}

/* ===================================================================================== the moving parts */
const uvPlane = (w: number, h: number, uv: UVRect) => {
  const g = new THREE.PlaneGeometry(w, h);
  const a = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) a.setXY(i, uv.u0 + a.getX(i) * (uv.u1 - uv.u0), uv.v0 + a.getY(i) * (uv.v1 - uv.v0));
  return g;
};
const ease = (a: number, b: number, dt: number, k: number, reduce: boolean) => (reduce ? b : a + (b - a) * (1 - Math.exp(-dt * k)));

/** a fighter in a stance, for the octagon: primitives, so it can bob and turn */
function fighter(skin: number, shorts: number) {
  const g = new THREE.Group();
  const m = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  const sk = m(skin);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number], r: [number, number, number] = [0, 0, 0]) => {
    const x = new THREE.Mesh(geo, mat);
    x.position.set(...p);
    x.rotation.set(...r);
    x.castShadow = true;
    g.add(x);
  };
  const limb = new THREE.CapsuleGeometry(0.075, 0.38, 4, 8);
  add(limb, sk, [-0.15, 0.42, 0.06], [0.25, 0, 0.12]);
  add(limb, sk, [0.15, 0.42, -0.08], [-0.2, 0, -0.12]);
  add(new THREE.BoxGeometry(0.42, 0.24, 0.26), m(shorts), [0, 0.76, 0]);
  add(new THREE.CapsuleGeometry(0.17, 0.32, 4, 10), sk, [0, 1.1, 0.02], [0.18, 0, 0]);
  add(new THREE.SphereGeometry(0.12, 12, 10), sk, [0, 1.5, 0.1]);
  const arm = new THREE.CapsuleGeometry(0.06, 0.26, 4, 8);
  for (const s of [-1, 1]) {
    add(arm, sk, [s * 0.24, 1.2, 0.14], [-0.9, 0, s * 0.2]);
    add(new THREE.SphereGeometry(0.1, 10, 8), m(shorts), [s * 0.16, 1.4, 0.32]);
  }
  return g;
}

export class Ufc {
  group = new THREE.Group();
  private outer = new THREE.Group();
  private sysOn = 0;
  private sysWant = 0;
  private screen: { c: CanvasRenderingContext2D; tex: THREE.CanvasTexture; w: number; h: number };
  private step: number | null = null;
  private drawn = -1;
  private coins: THREE.InstancedMesh;
  private fighters: THREE.Group[] = [];
  private cards: { pivot: THREE.Group; want: number; now: number }[] = [];
  private officeGlow: THREE.MeshBasicMaterial;
  private officeWant = 0;
  private officeNow = 0;
  constructor(st: UfcStatic) {
    const y = CURB_H + 0.02;
    const c = GYM.cage;

    /* the outer cage: the institutions around the fighter, hidden until asked for */
    {
      const n = U.SYSTEM.length;
      const R = GYM.outer.r;
      const H = GYM.outer.h;
      const post = new THREE.MeshStandardMaterial({ color: 0x8a1f1c, roughness: 0.5, metalness: 0.4 });
      const fence = (st.chainlink as THREE.MeshStandardMaterial).clone();
      fence.color = new THREE.Color(0xd9b25a);
      const lab = new THREE.MeshBasicMaterial({ map: st.art.atlas.texture, color: 0xe6e6e6 });
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU;
        const a1 = ((i + 1) / n) * TAU;
        const ax = Math.cos(a0) * R;
        const az = Math.sin(a0) * R;
        const bx = Math.cos(a1) * R;
        const bz = Math.sin(a1) * R;
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, H, 0.22), post);
        p.position.set(ax, H / 2, az);
        this.outer.add(p);
        const len = Math.hypot(bx - ax, bz - az);
        const fg = new THREE.PlaneGeometry(len, H - 1.2);
        const uv = fg.attributes.uv as THREE.BufferAttribute;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * len, uv.getY(k) * (H - 1.2));
        const f = new THREE.Mesh(fg, fence);
        f.position.set((ax + bx) / 2, (H - 1.2) / 2 + 0.6, (az + bz) / 2);
        f.rotation.y = -Math.atan2(bz - az, bx - ax);
        this.outer.add(f);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.14), post);
        rail.position.copy(f.position).setY(H);
        rail.rotation.y = f.rotation.y;
        this.outer.add(rail);
        // the label, on the rail, readable from inside and out
        for (const side of [0, Math.PI]) {
          const l = new THREE.Mesh(uvPlane(Math.min(2.6, len * 0.8), 0.78, st.labelUV[i]), lab);
          const nx = Math.cos((a0 + a1) / 2) * (side ? -0.04 : 0.04);
          const nz = Math.sin((a0 + a1) / 2) * (side ? -0.04 : 0.04);
          l.position.copy(f.position).setY(H - 0.55);
          l.position.x += nx;
          l.position.z += nz;
          l.rotation.y = f.rotation.y + side;
          this.outer.add(l);
        }
      }
      this.outer.position.set(c.x, y - H - 0.2, c.z);
      this.outer.visible = false;
      this.group.add(this.outer);
    }

    /* the screen hung over the octagon: four faces, one canvas */
    {
      const cv = document.createElement('canvas');
      cv.width = 768;
      cv.height = 432;
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.screen = { c: cv.getContext('2d')!, tex, w: 768, h: 432 };
      const s = GYM.screen;
      const box = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.2, s.h + 0.2, s.w + 0.2), new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.5 }));
      box.add(shell);
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      for (let i = 0; i < 4; i++) {
        const f = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), mat);
        f.rotation.y = (i * Math.PI) / 2;
        f.position.set(Math.sin((i * Math.PI) / 2) * (s.w / 2 + 0.11), 0, Math.cos((i * Math.PI) / 2) * (s.w / 2 + 0.11));
        box.add(f);
      }
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 4), new THREE.MeshBasicMaterial({ color: 0x1c1b1a }));
        cable.position.set((dx * s.w) / 2.4, s.h / 2 + 1.1, (dz * s.w) / 2.4);
        box.add(cable);
      }
      box.position.set(c.x, y + s.y, c.z);
      this.group.add(box);
    }

    /* the money: coins that travel from the street door, through the cage, up to the office (and, at the end, back down) */
    {
      const coin = new THREE.CylinderGeometry(0.12, 0.12, 0.03, 14);
      coin.rotateX(Math.PI / 2);
      this.coins = new THREE.InstancedMesh(coin, new THREE.MeshStandardMaterial({ color: 0xe2b85a, metalness: 1, roughness: 0.3, emissive: 0x3a2a08 }), 64);
      this.coins.frustumCulled = false;
      this.coins.visible = false;
      this.group.add(this.coins);
    }

    /* two fighters in the octagon */
    {
      const a = fighter(0x8a5a3c, 0xc8342f);
      const b = fighter(0xe0b48e, 0x1f5fa8);
      a.position.set(c.x - 0.9, y + c.deck, c.z + 0.3);
      b.position.set(c.x + 0.9, y + c.deck, c.z - 0.3);
      a.rotation.y = Math.PI / 2 - 0.3;
      b.rotation.y = -Math.PI / 2 - 0.3;
      this.fighters.push(a, b);
      this.group.add(a, b);
    }

    /* the cards: each turns over to show its back */
    {
      const cc = GYM.cards;
      const mat = new THREE.MeshStandardMaterial({ map: st.art.atlas.texture, color: 0xb4b4b4, roughness: 0.55, metalness: 0.1 });
      st.cardUV.forEach((uv, i) => {
        const pivot = new THREE.Group();
        const front = new THREE.Mesh(uvPlane(cc.w, cc.h, uv.front), mat);
        const back = new THREE.Mesh(uvPlane(cc.w, cc.h, uv.back), mat);
        front.rotation.y = -Math.PI / 2;
        back.rotation.y = Math.PI / 2;
        front.position.x = -0.006;
        back.position.x = 0.006;
        pivot.add(front, back);
        pivot.position.set(cc.x - 0.12, y + cc.y, cc.z0 + i * cc.step);
        this.cards.push({ pivot, want: 0, now: 0 });
        this.group.add(pivot);
      });
    }

    /* the office glass: thin and warm, so the figures inside read from the floor */
    {
      const o = GYM.office;
      const gm = new THREE.MeshStandardMaterial({ color: 0xd8e4e8, transparent: true, opacity: 0.16, roughness: 0.04, metalness: 0.5, depthWrite: false, envMapIntensity: 1.2 });
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(o.x1 - o.x0 - 0.3, o.h), gm);
      glass.position.set((o.x0 + o.x1) / 2, y + o.floor + o.h / 2, o.z1);
      this.group.add(glass);
      // mullions
      for (let i = 1; i < 7; i++) {
        const mu = new THREE.Mesh(new THREE.BoxGeometry(0.06, o.h, 0.06), new THREE.MeshStandardMaterial({ color: GOLD, metalness: 1, roughness: 0.3 }));
        mu.position.set(o.x0 + ((o.x1 - o.x0) * i) / 7, y + o.floor + o.h / 2, o.z1 + 0.02);
        this.group.add(mu);
      }
      // a warm glow inside that rises when the office is looked at
      this.officeGlow = new THREE.MeshBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0.03, depthWrite: false, blending: THREE.AdditiveBlending });
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(o.x1 - o.x0 - 0.4, o.h - 0.2), this.officeGlow);
      gl.position.set((o.x0 + o.x1) / 2, y + o.floor + o.h / 2, o.z1 - 0.05);
      this.group.add(gl);
    }
    this.paint(0);
  }

  /** SEE THE SYSTEM: the second cage rises round the first */
  system(on: boolean) {
    this.sysWant = on ? 1 : 0;
    if (on) this.outer.visible = true;
  }
  /** follow the money: null for the fight-night card, 0–5 for each step of the route */
  money(step: number | null) {
    this.step = step;
    this.drawn = -1;
    this.coins.visible = step !== null && step >= 1;
  }
  /** turn one card (or all, with -1) */
  flip(i: number, back: boolean) {
    this.cards.forEach((c, n) => {
      if (i < 0 || n === i) c.want = back ? 1 : 0;
    });
  }
  get flipped() {
    return this.cards.map((c) => c.want > 0.5);
  }
  office(on: boolean) {
    this.officeWant = on ? 1 : 0;
  }
  reset() {
    this.system(false);
    this.money(null);
    this.flip(-1, false);
    this.office(false);
  }
  private paint(t: number) {
    const s = this.screen;
    U.jumbotron(s.c, s.w, s.h, this.step, t);
    s.tex.needsUpdate = true;
  }
  private tmp = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  update(dt: number, t: number, reduce: boolean) {
    // the outer cage rises from the floor
    this.sysOn = ease(this.sysOn, this.sysWant, dt, 2.2, reduce);
    const H = GYM.outer.h;
    this.outer.position.y = CURB_H + 0.02 - (H + 0.2) * (1 - this.sysOn);
    if (this.sysWant === 0 && this.sysOn < 0.01) this.outer.visible = false;
    // the screen: redraw while the money moves, else only when it changes
    if (this.step !== null) {
      if (!reduce || this.drawn !== this.step) {
        this.paint(reduce ? 0 : t);
        this.drawn = this.step;
      }
    } else if (this.drawn !== -2) {
      this.paint(t);
      this.drawn = -2;
    }
    // coins along the route
    if (this.coins.visible && this.step !== null) {
      const c = GYM.cage;
      const o = GYM.office;
      const y = CURB_H;
      const path: [number, number, number][] = [
        [c.x, y + 1.0, -42],
        [c.x, y + 1.2, c.z + c.r + 0.6],
        [c.x, y + 3.2, c.z],
        [c.x, y + o.floor + 1.5, o.z1 + 0.4],
      ];
      const back: [number, number, number][] = [
        [c.x + 2, y + o.floor + 1.2, o.z1 + 0.4],
        [c.x + 1.6, y + 1.6, c.z - 1],
      ];
      const reach = this.step >= 4 ? 1 : this.step >= 1 ? 0.34 : 0;
      const at = (pts: [number, number, number][], u: number, out: THREE.Vector3) => {
        const n = pts.length - 1;
        const f = Math.min(n - 1e-4, u * n);
        const i = Math.floor(f);
        const k = f - i;
        out.set(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * k);
      };
      const v = new THREE.Vector3();
      let n = 0;
      for (let i = 0; i < 40; i++) {
        const u = ((reduce ? 0 : t * 0.12) + i / 40) % 1;
        if (u > reach) continue;
        at(path, u, v);
        this.q.setFromEuler(new THREE.Euler(0, t * 2 + i, 0));
        this.tmp.compose(v, this.q, new THREE.Vector3(1, 1, 1));
        this.coins.setMatrixAt(n++, this.tmp);
      }
      if (this.step >= 5)
        for (let i = 0; i < 12; i++) {
          const u = ((reduce ? 0 : t * 0.12) + i / 12) % 1;
          at(back, u, v);
          this.q.setFromEuler(new THREE.Euler(0, t * 2 + i, 0));
          this.tmp.compose(v, this.q, new THREE.Vector3(1, 1, 1));
          this.coins.setMatrixAt(n++, this.tmp);
        }
      this.coins.count = n;
      this.coins.instanceMatrix.needsUpdate = true;
    }
    // the fighters circle and bob
    if (!reduce)
      this.fighters.forEach((f, i) => {
        const a = t * 0.5 + i * Math.PI;
        const c = GYM.cage;
        f.position.x = c.x + Math.cos(a) * 1.0;
        f.position.z = c.z + Math.sin(a) * 1.0;
        f.position.y = CURB_H + 0.02 + c.deck + Math.abs(Math.sin(t * 4 + i)) * 0.04;
        f.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a));
      });
    // cards turn over (sliding out from the wall to clear it)
    for (const c of this.cards) {
      c.now = ease(c.now, c.want, dt, 3.2, reduce);
      c.pivot.rotation.y = c.now * Math.PI;
      c.pivot.position.x = GYM.cards.x - 0.12 - Math.sin(c.now * Math.PI) * 0.7;
    }
    this.officeNow = ease(this.officeNow, this.officeWant, dt, 2.5, reduce);
    this.officeGlow.opacity = 0.03 + this.officeNow * 0.09 + (reduce ? 0 : Math.sin(t * 1.4) * 0.01);
  }
}

/**
 * THE SPORTS OLIGARCHY, citywide: the architecture of who sits above whom.
 *
 * Street level belongs to athletes and fans: courts, murals, food, crowds. Above them, all over the city, the
 * other city: lit lounges on the tallest roofs, an owner's suite over the field, an executive lift that climbs
 * higher than any public stair, a private entrance bigger than the players' one, reserved parking behind barriers,
 * a sponsor's billboard bolted over an older athlete mural, a championship ring whose shadow is a dollar sign,
 * and an unmarked door into The Clubhouse. Images and labels only: no claims, no statistics.
 * (The hand murals are wall paintings: see POWER_MURALS and HERO_SPEC.)
 */
import * as THREE from 'three';
import { mtx } from './geo';
import { CYL as CYLG, atlasQuad, sub, type CityKit } from './city';
import { CURB_H, buildingHeight, type Building, type CityPlan } from './layout';
import { Art } from './power';
import { plainSign } from './powerArt';
import { FONT } from './draw';
import { CLUB } from './power';

const GOLD = 0xc9a45a;

type GB = CityKit['b']['paint'];
/** a standing figure in a suit, at the rail, facing +z of `m` */
function suit(gb: GB, m: THREE.Matrix4, col: number, skin: number) {
  for (const s of [-0.11, 0.11]) gb.box(s, 0.45, 0, 0.15, 0.9, 0.16, { color: col, matrix: m });
  gb.box(0, 1.23, 0, 0.44, 0.66, 0.26, { color: col, matrix: m });
  for (const s of [-0.27, 0.27]) gb.box(s, 1.26, 0.02, 0.11, 0.58, 0.13, { color: col, matrix: m });
  gb.box(0, 1.72, 0, 0.24, 0.28, 0.24, { color: skin, matrix: m });
}

/** A lit glass lounge on a tower roof, at the edge that looks down on a public place. */
function skyLounge(k: CityKit, art: Art, b: Building, toward: 'n' | 's' | 'e' | 'w', label: string) {
  const H = CURB_H + buildingHeight(b);
  const fw = b.facing === 'e' || b.facing === 'w' ? b.d : b.w; // footprint along x
  const fd = b.facing === 'e' || b.facing === 'w' ? b.w : b.d;
  const along = toward === 'e' || toward === 'w';
  const lw = along ? 4.4 : Math.min(7, fw - 1.4); // size along x
  const ld = along ? Math.min(7, fd - 1.4) : 4.4; // size along z
  const ox = toward === 'e' ? fw / 2 - lw / 2 - 0.4 : toward === 'w' ? -fw / 2 + lw / 2 + 0.4 : 0;
  const oz = toward === 's' ? fd / 2 - ld / 2 - 0.4 : toward === 'n' ? -fd / 2 + ld / 2 + 0.4 : 0;
  const cx = b.x + ox;
  const cz = b.z + oz;
  const h = 3.2;
  k.b.concrete.box(cx, H + 0.15, cz, lw + 0.6, 0.3, ld + 0.6, { color: 0x2a2826 });
  k.b.concrete.box(cx, H + h + 0.3, cz, lw + 1.2, 0.22, ld + 1.2, { color: 0x1c1b1a });
  // warm glass all round, gold mullions
  k.b.glow.box(cx, H + 0.3 + h / 2, cz, lw, h, ld, { color: 0xf3c98a });
  const n = 5;
  for (let i = 0; i <= n; i++) {
    for (const [px, pz, sx, sz] of [
      [cx - lw / 2 + (lw * i) / n, cz + ld / 2 + 0.02, 0.07, 0.07],
      [cx - lw / 2 + (lw * i) / n, cz - ld / 2 - 0.02, 0.07, 0.07],
      [cx + lw / 2 + 0.02, cz - ld / 2 + (ld * i) / n, 0.07, 0.07],
      [cx - lw / 2 - 0.02, cz - ld / 2 + (ld * i) / n, 0.07, 0.07],
    ])
      k.b.metal.box(px, H + 0.3 + h / 2, pz, sx, h, sz, { color: GOLD });
  }
  for (const yy of [H + 0.3, H + 0.3 + h]) k.b.metal.box(cx, yy, cz, lw + 0.14, 0.08, ld + 0.14, { color: GOLD });
  // a terrace with a glass rail on the side that overlooks the street, people at the rail
  const dir = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[toward];
  const tx = cx + dir[0] * (lw / 2 + 0.9);
  const tz = cz + dir[1] * (ld / 2 + 0.9);
  const tw = along ? 1.8 : lw;
  const td = along ? ld : 1.8;
  k.b.wood.box(tx, H + 0.32, tz, tw, 0.04, td, { color: 0x6a4a30, uvScale: 1 });
  k.b.glass.box(tx + dir[0] * 0.88, H + 0.85, tz + dir[1] * 0.88, along ? 0.04 : tw, 1.0, along ? td : 0.04, { color: 0x9fb8c2 });
  k.b.metal.box(tx + dir[0] * 0.88, H + 1.36, tz + dir[1] * 0.88, along ? 0.06 : tw, 0.05, along ? td : 0.06, { color: GOLD });
  const face = Math.atan2(dir[0], dir[1]);
  for (let i = 0; i < 3; i++) {
    const s = (i - 1) * (along ? td : tw) * 0.28;
    suit(k.b.paint, mtx(tx + (along ? 0 : s) + dir[0] * 0.3, H + 0.34, tz + (along ? s : 0) + dir[1] * 0.3, face), [0x1b2233, 0x14161c, 0x2a2f3a][i], [0xc99a76, 0x8a5a3c, 0xe0b48e][i]);
  }
  // the small sign on the parapet, facing the street below
  atlasQuad(art.lit, mtx(cx + dir[0] * (lw / 2 + 0.03), H + 0.3 + h + 0.32, cz + dir[1] * (ld / 2 + 0.03), face), 3.2, 0.42, art.add(`lounge-${b.id}`, 512, 68, plainSign(label, '#14161c', '#f4dc94')));
}

export interface OligarchyStatic {
  art: Art;
  ring: { x: number; z: number };
  lift: { x: number; z: number; y0: number; y1: number };
}

export function buildOligarchy(k: CityKit, plan: CityPlan): OligarchyStatic {
  const art = new Art(k.quality, 1024);
  const byId = (id: string) => plan.buildings.find((b) => b.id === id);

  /* ---- lounges on the tallest roofs, over the court and over Chilo's ---- */
  const court = byId('w-w-1');
  if (court) skyLounge(k, art, court, 'e', 'PRIVATE · MEMBERS ONLY');
  const chilos = byId('c-n-4');
  if (chilos) skyLounge(k, art, chilos, 's', 'EXECUTIVE LOUNGE');
  const social = byId('s-e-0');
  if (social) skyLounge(k, art, social, 'w', 'PRIVATE · MEMBERS ONLY');

  /* ---- a sponsor's billboard bolted over the Iverson mural, one corner peeling ---- */
  {
    const b = byId('n-s-0');
    if (b) {
      const x = b.x - b.w / 2 - 0.34;
      const z = b.z + 1.4;
      const m = mtx(x, CURB_H + 9.4, z, -Math.PI / 2);
      k.b.metal.box(0, 0, -0.12, 6.4, 3.4, 0.12, { color: 0x1c1b1a, matrix: m });
      for (const s of [-2.6, 2.6]) for (const yy of [-1.2, 1.2]) k.b.metal.box(s, yy, -0.24, 0.12, 0.12, 0.36, { color: 0x34322f, matrix: m });
      atlasQuad(art.plain, sub(m, mtx(0, 0, -0.05)), 6.2, 3.2, art.add('sponsor-board', 620, 320, sponsorBoard));
    }
  }

  /* ---- the soccer ground: an executive lift beside the owners' entrance, higher than any public stair ---- */
  const s = plan.stadium;
  const fz = s.z + s.pd / 2 + 2 + 7 + 0.8;
  const lift = { x: 84.7, z: fz + 0.8, y0: CURB_H, y1: CURB_H + 19.5 };
  {
    const { x, z, y1 } = lift;
    for (const [dx, dz] of [[-0.62, -0.62], [0.62, -0.62], [0.62, 0.62], [-0.62, 0.62]]) k.b.metal.box(x + dx, (CURB_H + y1) / 2, z + dz, 0.1, y1 - CURB_H, 0.1, { color: GOLD });
    for (let yy = CURB_H + 3; yy < y1; yy += 3) k.b.metal.box(x, yy, z, 1.34, 0.06, 1.34, { color: GOLD });
    // a hospitality box at the top, bridged into the stand
    k.b.concrete.box(x - 1.4, y1 + 0.1, z - 0.6, 4.6, 0.25, 3.0, { color: 0x1c1b1a });
    k.b.glow.box(x - 1.4, y1 + 1.4, z - 0.6, 4.4, 2.4, 2.8, { color: 0xf3c98a });
    k.b.concrete.box(x - 1.4, y1 + 2.7, z - 0.6, 4.8, 0.2, 3.2, { color: 0x1c1b1a });
    for (let i = 0; i <= 4; i++) k.b.metal.box(x - 3.6 + i * 1.1, y1 + 1.4, z + 0.82, 0.07, 2.4, 0.07, { color: GOLD });
    atlasQuad(art.lit, mtx(x - 1.4, y1 + 3.05, z + 0.92), 3.6, 0.46, art.add('hospitality', 512, 66, plainSign('HOSPITALITY · LEVEL 7', '#14161c', '#f4dc94')));
    atlasQuad(art.lit, mtx(x, CURB_H + 2.6, z + 0.7), 1.2, 0.34, art.add('exec-lift', 320, 90, plainSign('EXECUTIVE LIFT', '#14161c', '#f4dc94', FONT.mono)));
    k.rects.push({ x0: x - 0.7, x1: x + 0.7, z0: z - 0.7, z1: z + 0.7, h: y1 });
  }

  /* ---- the football ground: the owner's suite over the north stand, and the owners' own door below it ---- */
  {
    const f = plan.football;
    const nz = f.z - (f.pd / 2 + 1.5 + 5 + 0.4) - 0.42; // the north street face
    const x0 = f.x - 6.5;
    const x1 = f.x + 6.5;
    const y0 = CURB_H + 9.8;
    const h = 3.4;
    const zs = nz + 0.3; // street side of the suite
    const zf = nz + 4.6; // field side, over the top rows
    const cx = f.x;
    const cz = (zs + zf) / 2;
    k.b.concrete.box(cx, y0 - 0.15, cz, x1 - x0 + 0.4, 0.3, zf - zs + 0.4, { color: 0x1c1b1a });
    k.b.concrete.box(cx, y0 + h + 0.12, cz, x1 - x0 + 0.8, 0.24, zf - zs + 0.8, { color: 0x14161c });
    k.b.glow.box(cx, y0 + h / 2, cz, x1 - x0, h, zf - zs, { color: 0xf3c98a });
    for (let i = 0; i <= 8; i++) for (const z of [zs - 0.02, zf + 0.02]) k.b.metal.box(x0 + ((x1 - x0) * i) / 8, y0 + h / 2, z, 0.08, h, 0.08, { color: GOLD });
    for (const yy of [y0, y0 + h]) for (const z of [zs - 0.03, zf + 0.03]) k.b.metal.box(cx, yy, z, x1 - x0 + 0.1, 0.1, 0.1, { color: GOLD });
    for (let i = 0; i < 4; i++) suit(k.b.paint, mtx(x0 + 2 + i * 3, y0 + 0.02, zf + 0.35, 0), [0x1b2233, 0x14161c, 0x2a2f3a, 0x1b2233][i], [0xc99a76, 0x8a5a3c, 0xe0b48e, 0xa0704c][i]);
    const sign = art.add('owner-suite', 640, 72, plainSign('OWNER’S SUITE', '#14161c', '#f4dc94'));
    atlasQuad(art.lit, mtx(cx, y0 + h + 0.55, zf + 0.42, 0), 5.2, 0.6, sign);
    atlasQuad(art.lit, mtx(cx, y0 + h + 0.55, zs - 0.42, Math.PI), 5.2, 0.6, sign);
    // the owners' entrance: taller and wider than the field gate on the west side
    const ez = nz - 0.35;
    k.b.metal.box(cx, CURB_H + 3.2, ez, 9.2, 6.4, 0.5, { color: GOLD });
    k.b.glow.box(cx, CURB_H + 2.9, ez - 0.27, 7.6, 5.6, 0.04, { color: 0x6a4a22 });
    for (const dx of [-1.9, 0, 1.9]) k.b.metal.box(cx + dx, CURB_H + 2.9, ez - 0.32, 0.06, 5.6, 0.06, { color: GOLD });
    k.b.metal.box(cx, CURB_H + 6.6, ez - 1.8, 11, 0.26, 3.6, { color: 0x1c1b1a });
    k.b.glow.box(cx, CURB_H + 6.46, ez - 1.8, 10.2, 0.03, 3.0, { color: 0xfff0c8 });
    atlasQuad(art.lit, mtx(cx, CURB_H + 7.1, ez - 3.62, Math.PI), 6.4, 0.7, art.add('owners-door', 720, 80, plainSign('OWNERS’ ENTRANCE', '#1c1b1a', '#f4dc94')));
    k.b.paint.box(cx, CURB_H + 0.012, ez - 2.4, 2.6, 0.02, 4.4, { color: 0x8a1c22 });
    for (const dx of [-5.2, 5.2]) k.b.metal.geometry(CYLG, mtx(cx + dx, CURB_H + 3.3, ez - 3.4, 0, 0.1, 6.6, 0.1), GOLD);
    // reserved bays, a barrier arm and bollards: the public goes round
    for (const dx of [-8.4, 8.4]) {
      k.b.metal.box(cx + dx, CURB_H + 1.0, ez - 4.4, 0.08, 2.0, 0.08, { color: 0x1c1b1a });
      atlasQuad(art.plain, mtx(cx + dx, CURB_H + 1.85, ez - 4.44, Math.PI), 1.0, 0.5, art.add('reserved', 256, 128, plainSign('RESERVED · OWNERS', '#f4dc94', '#14161c')));
    }
    k.b.paint.box(cx - 3.4, CURB_H + 0.95, ez - 4.6, 4.6, 0.12, 0.12, { color: 0xc8342f });
    for (let i = 0; i < 4; i++) k.b.paint.box(cx - 5.2 + i * 1.2, CURB_H + 0.951, ez - 4.6, 0.5, 0.125, 0.125, { color: 0xf2efe6 });
    k.b.metal.box(cx - 5.9, CURB_H + 0.5, ez - 4.6, 0.4, 1.0, 0.4, { color: 0x1c1b1a });
    for (let i = 0; i < 6; i++) {
      const bx = cx - 2.5 + i * 1.0 + (i > 2 ? 1.0 : 0);
      k.b.metal.geometry(CYLG, mtx(bx, CURB_H + 0.45, ez - 4.9, 0, 0.12, 0.9, 0.12), 0x34322f);
      k.circles.push({ x: bx, z: ez - 4.9, r: 0.2 });
    }
    k.circles.push({ x: cx - 5.9, z: ez - 4.6, r: 0.3 }, { x: cx - 5.2, z: ez - 3.4, r: 0.2 }, { x: cx + 5.2, z: ez - 3.4, r: 0.2 });
  }

  /* ---- The Clubhouse: an unmarked door in the side street ---- */
  {
    const dz = CLUB.z0 + 3.2;
    k.b.paint.box(CLUB.x1 + 0.06, CURB_H + 1.2, dz, 0.08, 2.4, 1.1, { color: 0x14161c });
    k.b.metal.box(CLUB.x1 + 0.12, CURB_H + 1.2, dz + 0.38, 0.04, 0.12, 0.04, { color: GOLD });
    k.b.metal.box(CLUB.x1 + 0.3, CURB_H + 2.56, dz, 0.5, 0.06, 1.3, { color: 0x1c1b1a });
  }

  // the ring stands on Iverson Lane, by the court
  const ring = { x: -60.6, z: -22.4 };
  k.b.concrete.box(ring.x, CURB_H + 0.45, ring.z, 2.4, 0.9, 2.4, { color: 0xd9d2c4, uvScale: 2 });
  k.b.metal.box(ring.x, CURB_H + 0.92, ring.z, 2.5, 0.06, 2.5, { color: GOLD });
  k.circles.push({ x: ring.x, z: ring.z, r: 1.5 });

  for (const m of art.meshes()) k.extra.push(m);
  return { art, ring, lift };
}

/** The sponsor's board: an invented energy drink, OFFICIAL PARTNER, peeling at one corner to show paint beneath. */
function sponsorBoard(c: CanvasRenderingContext2D, w: number, h: number) {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0b1430');
  g.addColorStop(1, '#1f5fa8');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#ffd060';
  c.beginPath();
  c.moveTo(w * 0.12, h * 0.18);
  c.lineTo(w * 0.24, h * 0.18);
  c.lineTo(w * 0.18, h * 0.46);
  c.lineTo(w * 0.27, h * 0.46);
  c.lineTo(w * 0.1, h * 0.84);
  c.lineTo(w * 0.15, h * 0.54);
  c.lineTo(w * 0.07, h * 0.54);
  c.closePath();
  c.fill();
  c.font = FONT.display(h * 0.3);
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillStyle = '#f5ecd8';
  c.fillText('VOLTA', w * 0.32, h * 0.36);
  c.font = FONT.mono(h * 0.08);
  c.fillStyle = '#ffd060';
  c.fillText('OFFICIAL PARTNER OF THE GAME', w * 0.32, h * 0.6);
  // the peeled corner: older paint underneath (a hand-painted court and a ball), and the curl of the paper
  c.save();
  c.beginPath();
  c.moveTo(w, h * 0.52);
  c.lineTo(w, h);
  c.lineTo(w * 0.7, h);
  c.closePath();
  c.clip();
  c.fillStyle = '#e8742c';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#c8342f';
  c.beginPath();
  c.arc(w * 0.9, h * 0.86, h * 0.12, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#1b1714';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(w * 0.9, h * 0.86, h * 0.12, 0, Math.PI * 2);
  c.moveTo(w * 0.9 - h * 0.12, h * 0.86);
  c.lineTo(w * 0.9 + h * 0.12, h * 0.86);
  c.stroke();
  c.restore();
  c.fillStyle = '#dcd6c8';
  c.beginPath();
  c.moveTo(w, h * 0.52);
  c.quadraticCurveTo(w * 0.86, h * 0.7, w * 0.7, h);
  c.lineTo(w * 0.8, h * 0.8);
  c.closePath();
  c.fill();
}

/* ===================================================================================== the moving parts */
export class Oligarchy {
  group = new THREE.Group();
  private cab: THREE.Mesh;
  private st: OligarchyStatic;
  private ringM: THREE.Group;
  constructor(st: OligarchyStatic) {
    this.st = st;
    // the lift shaft: thin glass, and a lit cab that rides it
    const { x, z, y0, y1 } = st.lift;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.3, y1 - y0, 1.3), new THREE.MeshStandardMaterial({ color: 0xd8e4e8, transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.5, depthWrite: false }));
    glass.position.set(x, (y0 + y1) / 2, z);
    this.cab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 1.1), new THREE.MeshBasicMaterial({ color: 0xf3c98a }));
    this.cab.position.set(x, y0 + 1.1, z);
    this.group.add(glass, this.cab);

    // a championship ring on its plinth; its shadow on the pavement is a dollar sign
    const r = st.ring;
    this.ringM = new THREE.Group();
    const gold = new THREE.MeshStandardMaterial({ color: 0xe2b85a, metalness: 1, roughness: 0.22, envMapIntensity: 1.5 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.2, 18, 40), gold);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.5, 0.42, 8), gold);
    crown.position.y = 1.02;
    const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 8), new THREE.MeshStandardMaterial({ color: 0xc8342f, roughness: 0.1, metalness: 0.2, emissive: 0x3a0808 }));
    stone.position.y = 1.26;
    for (const o of [band, crown, stone]) {
      o.castShadow = false;
      this.ringM.add(o);
    }
    this.ringM.position.set(r.x, CURB_H + 2.15, r.z);
    this.group.add(this.ringM);
    const dc = document.createElement('canvas');
    dc.width = 256;
    dc.height = 768;
    const c = dc.getContext('2d')!;
    c.filter = 'blur(4px)';
    c.fillStyle = '#000';
    c.font = FONT.display(520, 800);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.save();
    c.translate(128, 430);
    c.scale(0.95, 1.4);
    c.fillText('$', 0, 0);
    c.restore();
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 7.6),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(dc), color: 0x0b0a14, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    );
    sh.rotation.x = -Math.PI / 2;
    const away = Math.atan2(84, -60);
    sh.rotation.z = away + Math.PI;
    sh.position.set(r.x + Math.sin(away) * 4.6, CURB_H + 0.03, r.z + Math.cos(away) * 4.6);
    this.group.add(sh);
  }
  update(dt: number, t: number, reduce: boolean) {
    const { y0, y1 } = this.st.lift;
    // up and down, with a pause at the top
    const u = reduce ? 1 : Math.min(1, Math.max(0, Math.sin(t * 0.18) * 0.7 + 0.5));
    this.cab.position.y = y0 + 1.1 + (y1 - y0 - 1.1) * u;
    if (!reduce) this.ringM.rotation.y += dt * 0.3;
  }
}

/**
 * Humanity Park: the same brick, benches and lamps as the rest of the city, with less information.
 * At its centre an athlete statue wears six cover lines, one from each earlier case file; finishing a file takes its line off.
 * Removing them (Exhibit 07) reveals words that were never scored.
 */
import * as THREE from 'three';
import { P } from './palette';
import { mtx } from './geo';
import type { CityKit } from './city';
import { M } from './textures';
import { CURB_H } from './layout';
import { PARK_OVERLAYS, PARK_WORDS, paintOverlay, paintWord } from './art';
import { CanvasAtlas } from './atlas';

// sprint pose joints in a 180 × 270 frame (same figure as the 2D illustrations)
const J = {
  head: [123, 34],
  neck: [111, 62],
  hip: [90, 140],
  armB: [[103, 72], [79, 101], [67, 128]],
  armF: [[117, 70], [137, 98], [159, 84]],
  legB: [[89, 139], [73, 194], [39, 225], [27, 234]],
  legF: [[97, 137], [134, 162], [124, 213], [144, 219]],
};

export class Sculpture {
  group = new THREE.Group();
  overlays: THREE.Mesh[] = [];
  words: THREE.Mesh[] = [];
  private revealed = 0;
  private shown: number[] = [];
  private wordScale: number[] = [];
  constructor(k: CityKit, at: { x: number; z: number }) {
    const plinthY = CURB_H + 1.2;
    k.b.stucco.box(at.x, CURB_H + 0.6, at.z, 3.2, 1.2, 3.2, { color: P.stone, uvScale: M.stucco, ao: 2 });
    k.b.stucco.box(at.x, CURB_H + 0.08, at.z, 4.4, 0.16, 4.4, { color: 0xb9ae9b, uvScale: M.stucco });
    k.lines.box(at.x, CURB_H + 0.6, at.z, 3.2, 1.2, 3.2);
    k.circles.push({ x: at.x, z: at.z, r: 2.3 });
    // bronze figure from cylinders between joints
    const bronze = new THREE.MeshLambertMaterial({ color: 0x6f7c66 });
    const s = 3.6 / 270;
    const P3 = (p: number[], dz = 0) => new THREE.Vector3((p[0] - 90) * s, plinthY + (270 - p[1]) * s, dz);
    const limb = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
      const len = a.distanceTo(b);
      const g = new THREE.CylinderGeometry(r, r, len + r, 10);
      const m = new THREE.Mesh(g, bronze);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      m.castShadow = true;
      return m;
    };
    const fig = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(16 * s, 14, 10), bronze);
    head.position.copy(P3(J.head));
    head.castShadow = true;
    fig.add(head, limb(P3(J.neck), P3(J.hip), 15 * s));
    const chain = (pts: number[][], r: number, dz: number) => {
      for (let i = 0; i < pts.length - 1; i++) fig.add(limb(P3(pts[i], dz), P3(pts[i + 1], dz), r));
    };
    chain(J.armB, 6.5 * s, -0.22);
    chain(J.armF, 6.5 * s, 0.22);
    chain(J.legB, 9.5 * s, -0.16);
    chain(J.legF, 9.5 * s, 0.16);
    fig.position.set(at.x, 0, at.z);
    fig.rotation.y = -Math.PI / 4;
    this.group.add(fig);

    // the six cover lines, each on a thin stand, ringing the figure
    const atlas = new CanvasAtlas(1024, '#25282a');
    const om = new THREE.MeshBasicMaterial({ map: atlas.texture, toneMapped: false, side: THREE.DoubleSide });
    PARK_OVERLAYS.forEach((label, i) => {
      const uv = atlas.add(label, 320, 80, paintOverlay(label));
      const g = new THREE.PlaneGeometry(2.4, 0.6);
      const a = g.getAttribute('uv') as THREE.BufferAttribute;
      for (let v = 0; v < a.count; v++) a.setXY(v, a.getX(v) ? uv.u1 : uv.u0, a.getY(v) ? uv.v1 : uv.v0);
      const m = new THREE.Mesh(g, om);
      const ang = (i / PARK_OVERLAYS.length) * Math.PI * 2;
      m.position.set(at.x + Math.cos(ang) * 2.4, plinthY + 1.0 + (i % 3) * 0.9, at.z + Math.sin(ang) * 2.4);
      m.rotation.y = -ang + Math.PI / 2;
      m.userData.base = m.position.y;
      this.overlays.push(m);
      this.group.add(m);
      this.shown.push(1);
    });
    // the words, carved on low stones in a wider ring; hidden until the overlays are gone
    const wordAtlas = new CanvasAtlas(1024, '#e7dfcf');
    const wm = new THREE.MeshLambertMaterial({ map: wordAtlas.texture });
    PARK_WORDS.forEach((w, i) => {
      const uv = wordAtlas.add(w, 384, 96, paintWord(w));
      const ang = (i / PARK_WORDS.length) * Math.PI * 2 + 0.3;
      const g = new THREE.BoxGeometry(2.6, 0.55, 0.5);
      const a = g.getAttribute('uv') as THREE.BufferAttribute;
      // map the +z face (indices 16..19) to the word; other faces to a plain corner of the atlas
      for (let v = 0; v < a.count; v++) {
        if (v >= 16 && v < 20) a.setXY(v, a.getX(v) ? uv.u1 : uv.u0, a.getY(v) ? uv.v1 : uv.v0);
        else a.setXY(v, 0.999, 0.001);
      }
      const m = new THREE.Mesh(g, wm);
      m.position.set(at.x + Math.cos(ang) * 6.2, CURB_H + 0.28, at.z + Math.sin(ang) * 6.2);
      m.rotation.y = Math.PI / 2 - ang;
      m.scale.setScalar(0.001);
      m.castShadow = true;
      this.words.push(m);
      this.group.add(m);
      this.wordScale.push(0);
    });
  }

  setRevealed(n: number) {
    this.revealed = Math.max(0, Math.min(PARK_OVERLAYS.length, n));
  }

  update(dt: number, t: number, reduce: boolean) {
    const allGone = this.revealed >= PARK_OVERLAYS.length;
    this.overlays.forEach((m, i) => {
      const target = i < this.revealed ? 0 : 1;
      this.shown[i] += (target - this.shown[i]) * (reduce ? 1 : Math.min(1, dt * 3));
      const v = this.shown[i];
      m.visible = v > 0.02;
      m.scale.setScalar(Math.max(0.001, v));
      m.position.y = m.userData.base + (reduce ? 0 : Math.sin(t * 1.3 + i) * 0.08) + (1 - v) * 1.5;
    });
    this.words.forEach((m, i) => {
      const target = allGone ? 1 : 0;
      this.wordScale[i] += (target - this.wordScale[i]) * (reduce ? 1 : Math.min(1, dt * (2 - i * 0.15)));
      m.scale.setScalar(Math.max(0.001, this.wordScale[i]));
      m.visible = this.wordScale[i] > 0.01;
    });
  }
}

/** Low brick borders around the park with openings for the paths. */
export function parkBorder(k: CityKit, park: { x0: number; x1: number; z0: number; z1: number }, center: { x: number; z: number }) {
  const h = 0.55;
  const t = 0.45;
  const gap = 6;
  const seg = (x0: number, z0: number, x1: number, z1: number) => {
    const w = Math.abs(x1 - x0) || t;
    const d = Math.abs(z1 - z0) || t;
    const m = mtx((x0 + x1) / 2, CURB_H, (z0 + z1) / 2);
    k.b.brick.box(0, h / 2, 0, w, h, d, { color: P.brickDark, uvScale: M.brick, matrix: m });
    k.b.paint.box(0, h + 0.05, 0, w + 0.1, 0.1, d + 0.1, { color: P.stone, matrix: m });
    k.lines.box(0, h / 2, 0, w, h, d, m, { verticals: false });
    k.rects.push({ x0: (x0 + x1) / 2 - w / 2, x1: (x0 + x1) / 2 + w / 2, z0: (z0 + z1) / 2 - d / 2, z1: (z0 + z1) / 2 + d / 2, h });
  };
  const { x0, x1, z0, z1 } = park;
  for (const z of [z0, z1]) {
    seg(x0, z, center.x - gap / 2, z);
    seg(center.x + gap / 2, z, x1, z);
  }
  for (const x of [x0, x1]) {
    seg(x, z0, x, center.z - gap / 2);
    seg(x, center.z + gap / 2, x, z1);
  }
}

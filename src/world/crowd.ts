/**
 * The neighbourhood: people who watch, talk, wait, sit, film and cheer. Instanced by pose and by
 * what they wear, so a couple of hundred people cost a couple of dozen draw calls. They shuffle in
 * place, and step out of the way when the car comes near. Anonymous and faceless, like the murals.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CURB_H, type CrowdSpot } from './layout';
import { rng } from './rng';

export type CrowdPose = 'stand' | 'crossed' | 'talk' | 'phone' | 'cheer' | 'sit' | 'lean' | 'point';
type V = [number, number, number];
export const SKIN_TONES = [0x4f3326, 0x6b4331, 0x7f5238, 0x96633f, 0xb07c55, 0xc99a73, 0xddb793, 0xe9cbaa];
export const HAIR_TONES = [0x17130f, 0x17130f, 0x241a14, 0x3b271a, 0x5d4028, 0x8c6a3f, 0x9a9690, 0xb5482e];

function limb(a: V, b: V, r: number, r2 = r): THREE.BufferGeometry {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const d = B.clone().sub(A);
  const len = d.length();
  const g = new THREE.CapsuleGeometry(r, len, 3, 8);
  if (r2 !== r) {
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const t = THREE.MathUtils.clamp(p.getY(i) / len + 0.5, 0, 1);
      const k = 1 + (r2 / r - 1) * t;
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
  }
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(...A.add(B).multiplyScalar(0.5).toArray());
  return g;
}
const ball = (c: V, r: number, sy = 1) => {
  const g = new THREE.SphereGeometry(r, 12, 9);
  g.scale(1, sy, 1);
  g.translate(...c);
  return g;
};
const box = (c: V, w: number, h: number, d: number) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(...c);
  return g;
};
/** shoulders to hips as a tapered, slightly flattened trunk */
function trunk(y0: number, y1: number, w0: number, w1: number, z = 0, lean = 0) {
  const g = new THREE.CylinderGeometry(w1, w0, y1 - y0, 10, 2);
  g.scale(1, 1, 0.62);
  g.translate(0, (y0 + y1) / 2, z);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + (p.getY(i) - y0) * lean);
  g.computeVertexNormals();
  return g;
}
const clean = (gs: THREE.BufferGeometry[]) =>
  mergeGeometries(
    gs.map((g) => {
      const n = g.index ? g.toNonIndexed() : g;
      n.deleteAttribute('uv');
      return n;
    }),
  )!;

export interface Parts {
  skin: THREE.BufferGeometry;
  top: THREE.BufferGeometry;
  legs: THREE.BufferGeometry;
  hair: THREE.BufferGeometry;
}

/** Upper body for a pose; `legs: false` leaves them to the walker's own swinging legs. */
export function bodyParts(pose: CrowdPose, legs = true): Parts {
  const sit = pose === 'sit';
  const hip = sit ? 0.5 : 0.9;
  const sh = hip + 0.52;
  const lean = pose === 'lean' ? -0.16 : sit ? 0.06 : 0.02;
  const zs = 0.52 * lean;
  const sx = 0.215;
  // elbows and wrists for the right (+x) and left arm
  const arms: Record<CrowdPose, [V, V, V, V]> = {
    stand: [[0.29, hip + 0.25, 0.0], [0.28, hip - 0.0, 0.08], [-0.29, hip + 0.25, 0.0], [-0.28, hip - 0.0, 0.08]],
    crossed: [[0.3, hip + 0.28, 0.06], [-0.08, hip + 0.34, 0.22], [-0.3, hip + 0.28, 0.06], [0.1, hip + 0.3, 0.2]],
    talk: [[0.31, hip + 0.28, 0.08], [0.34, hip + 0.48, 0.28], [-0.3, hip + 0.25, 0.0], [-0.2, hip + 0.1, 0.22]],
    phone: [[0.28, hip + 0.28, 0.1], [0.12, hip + 0.44, 0.32], [-0.28, hip + 0.28, 0.1], [-0.1, hip + 0.42, 0.3]],
    cheer: [[0.36, sh + 0.2, 0.02], [0.3, sh + 0.46, 0.06], [-0.36, sh + 0.2, 0.02], [-0.3, sh + 0.46, 0.06]],
    sit: [[0.28, hip + 0.28, 0.1], [0.17, hip + 0.1, 0.36], [-0.28, hip + 0.28, 0.1], [-0.17, hip + 0.1, 0.36]],
    lean: [[0.3, hip + 0.25, -0.1], [0.2, hip + 0.06, 0.04], [-0.3, hip + 0.25, -0.1], [-0.2, hip + 0.06, 0.04]],
    point: [[0.26, sh - 0.02, 0.24], [0.24, sh + 0.05, 0.5], [-0.29, hip + 0.25, 0.0], [-0.26, hip, 0.1]],
  };
  const [eR, wR, eL, wL] = arms[pose];
  const sR: V = [sx, sh - 0.05, zs];
  const sL: V = [-sx, sh - 0.05, zs];
  const mid = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const headY = sh + 0.25;
  const headZ = zs + (pose === 'phone' ? 0.06 : 0.02);
  const skin = clean([
    ball([0, headY, headZ], 0.118, 1.16),
    limb([0, sh - 0.02, zs], [0, headY - 0.1, headZ - 0.01], 0.055),
    limb(mid(sR, eR, 0.55), eR, 0.048, 0.042),
    limb(eR, wR, 0.042, 0.032),
    ball(wR, 0.048),
    limb(mid(sL, eL, 0.55), eL, 0.048, 0.042),
    limb(eL, wL, 0.042, 0.032),
    ball(wL, 0.048),
  ]);
  const top = clean([trunk(hip - 0.04, sh, 0.19, 0.235, 0, lean), ball([0, sh - 0.01, zs], 0.2, 0.34), limb(sR, mid(sR, eR, 0.62), 0.072, 0.06), limb(sL, mid(sL, eL, 0.62), 0.072, 0.06), ...(pose === 'phone' ? [box([0.02, hip + 0.47, 0.35], 0.07, 0.13, 0.012)] : [])]);
  const lg: THREE.BufferGeometry[] = [trunk(hip - 0.13, hip + 0.03, 0.185, 0.19)];
  if (legs) {
    if (sit)
      for (const s of [-1, 1]) lg.push(limb([s * 0.1, hip - 0.03, 0], [s * 0.12, hip - 0.02, 0.4], 0.09, 0.07), limb([s * 0.12, hip - 0.02, 0.4], [s * 0.12, 0.08, 0.42], 0.065, 0.05), box([s * 0.12, 0.045, 0.49], 0.1, 0.09, 0.26));
    else {
      const f = pose === 'lean' ? 0.2 : 0.03;
      for (const s of [-1, 1]) lg.push(limb([s * 0.1, hip - 0.06, 0], [s * 0.115, 0.47, f * 0.6], 0.09, 0.068), limb([s * 0.115, 0.47, f * 0.6], [s * 0.12, 0.08, f], 0.066, 0.05), box([s * 0.125, 0.045, f + 0.06], 0.1, 0.09, 0.26));
    }
  }
  const cap = new THREE.SphereGeometry(0.128, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
  cap.scale(1, 1.14, 1.02);
  cap.rotateX(-0.5);
  return { skin, top, legs: clean(lg), hair: clean([cap.translate(0, headY + 0.012, headZ - 0.012)]) };
}

interface Person {
  s: CrowdSpot;
  pose: CrowdPose;
  i: number;
  ph: number;
  scale: number;
  ox: number;
  oz: number;
  awake: boolean;
}

export class Crowd {
  group = new THREE.Group();
  private people: Person[] = [];
  private meshes = new Map<CrowdPose, THREE.InstancedMesh[]>();
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private p = new THREE.Vector3();
  private sc = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);

  constructor(spots: CrowdSpot[], limit: number, shadows: boolean) {
    const r = rng(2026);
    const tops = [0xc8342f, 0xf2b62f, 0x0a4f9e, 0x1f8a83, 0x6b3fa0, 0xf5ecd8, 0x1f2f57, 0xe8742c, 0x2f7d4f, 0xef5b46, 0x2a2622, 0xa9b1b5, 0xf08bb0, 0x6fb3d9];
    const pants = [0x23262e, 0x2f3a55, 0x3f4a5f, 0x4a4038, 0x1c1b1d, 0x6b5a47, 0x8a8a86, 0x2c3f5c];
    const by = new Map<CrowdPose, Person[]>();
    spots.slice(0, limit).forEach((s, i) => {
      const person: Person = { s, pose: s.pose, i: 0, ph: i * 1.31, scale: (s.kid ? 0.66 : 1) * r.range(0.94, 1.07), ox: 0, oz: 0, awake: false };
      const list = by.get(s.pose) ?? [];
      person.i = list.length;
      list.push(person);
      by.set(s.pose, list);
      this.people.push(person);
    });
    const col = new THREE.Color();
    for (const [pose, list] of by) {
      const parts = bodyParts(pose);
      const mk = (g: THREE.BufferGeometry, rough: number) => {
        const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: rough, envMapIntensity: 0.25 }), list.length);
        im.castShadow = shadows;
        im.receiveShadow = shadows;
        im.frustumCulled = false;
        this.group.add(im);
        return im;
      };
      const ms = [mk(parts.skin, 0.75), mk(parts.top, 0.9), mk(parts.legs, 0.95), mk(parts.hair, 0.95)];
      this.meshes.set(pose, ms);
      list.forEach((p, i) => {
        ms[0].setColorAt(i, col.setHex(r.pick(SKIN_TONES)));
        ms[1].setColorAt(i, col.setHex(p.s.color ?? r.pick(tops)));
        ms[2].setColorAt(i, col.setHex(r.pick(pants)));
        ms[3].setColorAt(i, col.setHex(p.s.old ? 0xb8b4ac : r.pick(HAIR_TONES)));
        this.place(p, 0, 0);
      });
    }
    this.flag();
  }

  private place(p: Person, bob: number, turn: number) {
    this.q.setFromAxisAngle(this.up, p.s.rot + turn);
    this.p.set(p.s.x + p.ox, CURB_H + (p.s.y ?? 0) + bob, p.s.z + p.oz);
    this.sc.setScalar(p.scale);
    this.m.compose(this.p, this.q, this.sc);
    for (const im of this.meshes.get(p.pose)!) im.setMatrixAt(p.i, this.m);
  }
  private flag() {
    for (const ms of this.meshes.values()) for (const im of ms) im.instanceMatrix.needsUpdate = true;
  }

  update(t: number, dt: number, car: { x: number; z: number }, reduce: boolean) {
    for (const p of this.people) {
      // make room for the car, then drift back
      const dx = p.s.x + p.ox - car.x;
      const dz = p.s.z + p.oz - car.z;
      const d = Math.hypot(dx, dz) || 1;
      if (p.pose !== 'sit' && d < 3.4) {
        const k = ((3.4 - d) * 5 * dt) / d;
        p.ox += dx * k;
        p.oz += dz * k;
      } else {
        p.ox *= 1 - Math.min(1, dt * 0.8);
        p.oz *= 1 - Math.min(1, dt * 0.8);
      }
      const bob = reduce ? 0 : p.pose === 'cheer' ? Math.abs(Math.sin(t * 4.2 + p.ph)) * 0.2 : p.pose === 'talk' ? Math.sin(t * 2.2 + p.ph) * 0.012 : 0;
      const turn = reduce || p.pose === 'sit' ? 0 : Math.sin(t * 0.6 + p.ph * 2) * 0.16;
      this.place(p, bob, turn);
    }
    this.flag();
  }
}

/**
 * Anonymous inhabitants in motion: varied people, coloured clothes, no faces. Simple loops: shooters at hoops, walkers on sidewalks, a jogger, café sitters.
 */
import * as THREE from 'three';
import type { Npc } from './layout';
import { CURB_H } from './layout';
import { bodyParts, HAIR_TONES, SKIN_TONES } from './crowd';

/** Upper body, two arms-in-pose and two legs that swing: the same body as the crowd, in motion. */
function figure(color: number, seated: boolean, seed: number) {
  const g = new THREE.Group();
  const parts = bodyParts(seated ? 'sit' : 'stand', seated);
  const pants = [0x23262e, 0x2f3a55, 0x3f4a5f, 0x4a4038, 0x1c1b1d][seed % 5];
  const skin = SKIN_TONES[(seed * 5 + 2) % SKIN_TONES.length];
  const merged = mergeColored([
    [parts.skin, skin],
    [parts.top, color],
    [parts.legs, pants],
    [parts.hair, HAIR_TONES[(seed * 3) % HAIR_TONES.length]],
  ]);
  const body = new THREE.Mesh(merged, new THREE.MeshLambertMaterial({ vertexColors: true }));
  body.castShadow = true;
  g.add(body);
  const legMat = new THREE.MeshLambertMaterial({ color: pants });
  const legGeo = new THREE.CapsuleGeometry(0.082, 0.62, 3, 8);
  legGeo.translate(0, -0.4, 0);
  const shoe = new THREE.BoxGeometry(0.1, 0.09, 0.26);
  shoe.translate(0, -0.79, 0.06);
  const mk = (x: number) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    const sh = new THREE.Mesh(shoe, new THREE.MeshLambertMaterial({ color: 0xf0ebe0 }));
    leg.add(sh);
    leg.position.set(x, 0.84, 0);
    leg.castShadow = true;
    return leg;
  };
  const legL = mk(-0.1);
  const legR = mk(0.1);
  if (!seated) g.add(legL, legR);
  return { g, legL, legR, armL: body, armR: body };
}

function mergeColored(parts: [THREE.BufferGeometry, number][]) {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color();
  for (const [g0, hex] of parts) {
    const g = g0.index ? g0 : g0;
    const base = pos.length / 3;
    const p = g.getAttribute('position');
    const n = g.getAttribute('normal');
    c.setHex(hex);
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(c.r, c.g, c.b);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) idx.push(base + i);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setIndex(idx);
  return out;
}

interface Live {
  npc: Npc;
  parts: ReturnType<typeof figure>;
  t: number;
  seg: number;
  ball?: THREE.Mesh;
  hoop?: THREE.Vector3;
  prop?: THREE.Object3D;
}

const DARK = new THREE.MeshLambertMaterial({ color: 0x2a2826 });
function bike(color: number) {
  const g = new THREE.Group();
  const wheel = new THREE.TorusGeometry(0.34, 0.04, 6, 18);
  for (const z of [-0.55, 0.55]) {
    const w = new THREE.Mesh(wheel, DARK);
    w.rotation.y = Math.PI / 2;
    w.position.set(0, 0.36, z);
    g.add(w);
  }
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.1), new THREE.MeshLambertMaterial({ color }));
  frame.position.set(0, 0.62, 0);
  g.add(frame);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.45), new THREE.MeshLambertMaterial({ color: 0xc8423a }));
  box.position.set(0, 1.0, -0.62);
  g.add(box);
  return g;
}
function barbell() {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.0, 8), new THREE.MeshLambertMaterial({ color: 0xb8b4ac }));
  bar.rotation.z = Math.PI / 2;
  g.add(bar);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18), new THREE.MeshLambertMaterial({ color: s > 0 ? 0xc8423a : 0x2f5d8a }));
    p.rotation.z = Math.PI / 2;
    p.position.x = s * 0.78;
    g.add(p);
  }
  return g;
}

export class People {
  group = new THREE.Group();
  private live: Live[] = [];
  constructor(npcs: Npc[], count: number, ballMat: THREE.Material, hoops: THREE.Vector3[]) {
    npcs.slice(0, count).forEach((n, i) => {
      const parts = figure(n.color, n.kind === 'sitter' || n.kind === 'cyclist', i);
      parts.g.position.set(n.x, n.kind === 'cyclist' ? 0 : CURB_H, n.z);
      parts.g.rotation.y = n.rot;
      this.group.add(parts.g);
      const l: Live = { npc: n, parts, t: i * 1.7, seg: 0 };
      if (n.kind === 'shooter') {
        l.ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), ballMat);
        l.ball.castShadow = true;
        this.group.add(l.ball);
        const me = new THREE.Vector3(n.x, 0, n.z);
        l.hoop = hoops.reduce((a, b) => (b.distanceTo(me) < a.distanceTo(me) ? b : a), hoops[0] ?? me);
        // face the hoop
        parts.g.rotation.y = Math.atan2(l.hoop.x - n.x, l.hoop.z - n.z);
      }
      if (n.kind === 'cyclist') {
        const b = bike(n.color);
        parts.g.add(b);
        parts.g.children[0].position.set(0, 0.5, -0.1);
        l.prop = b;
      } else if (n.kind === 'lifter') {
        l.prop = barbell();
        l.prop.position.set(0, 1.5, 0.15);
        parts.g.add(l.prop);
      } else if (n.kind === 'skater') {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.85), new THREE.MeshLambertMaterial({ color: 0xe0a92e }));
        board.position.y = 0.06;
        parts.g.add(board);
        parts.g.children[0].position.y = 0.08;
      }
      this.live.push(l);
    });
  }

  update(dt: number, reduce: boolean) {
    for (const l of this.live) {
      l.t += dt;
      const { g, legL, legR } = l.parts;
      const n = l.npc;
      if (n.kind === 'lifter') {
        // a slow press: the bar rises over the head and comes back down
        const c = (l.t % 3.6) / 3.6;
        const u = c < 0.4 ? c / 0.4 : c < 0.6 ? 1 : 1 - (c - 0.6) / 0.4;
        if (l.prop) l.prop.position.y = 1.45 + (reduce ? 0 : u * 0.75);
        continue;
      }
      if ((n.kind === 'walker' || n.kind === 'jogger' || n.kind === 'supporter' || n.kind === 'cyclist' || n.kind === 'skater') && n.path && n.path.length > 1) {
        const speed = n.kind === 'cyclist' ? 5.5 : n.kind === 'skater' ? 3.4 : n.kind === 'jogger' ? 2.6 : 1.2;
        const a = n.path[l.seg % n.path.length];
        const b = n.path[(l.seg + 1) % n.path.length];
        const dx = b[0] - g.position.x;
        const dz = b[1] - g.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.3) {
          l.seg = n.path.length === 2 ? l.seg + 1 : (l.seg + 1) % n.path.length;
          if (n.path.length === 2) l.seg %= 2;
        } else {
          g.position.x += (dx / d) * speed * dt;
          g.position.z += (dz / d) * speed * dt;
          g.rotation.y = Math.atan2(dx, dz);
        }
        void a;
        const sw = reduce ? 0 : Math.sin(l.t * (n.kind === 'jogger' ? 9 : 6)) * (n.kind === 'jogger' ? 0.7 : 0.45);
        legL.rotation.x = sw;
        legR.rotation.x = -sw;
        if (n.kind === 'cyclist' || n.kind === 'skater') {
          g.position.y = n.kind === 'cyclist' ? 0 : CURB_H;
          legL.rotation.x = legR.rotation.x = 0;
        } else g.position.y = CURB_H + (reduce ? 0 : Math.abs(Math.sin(l.t * 6)) * 0.05);
      } else if (n.kind === 'shooter' && l.ball && l.hoop) {
        // dribble, rise, shoot: a 3.2 s loop
        const c = l.t % 3.2;
        const hand = new THREE.Vector3(0.35, 1.2, 0.35).applyEuler(g.rotation).add(g.position);
        if (c < 1.6) {
          const b = Math.abs(Math.sin(c * Math.PI * 2.5));
          l.ball.position.set(hand.x, CURB_H + 0.2 + b * 0.9, hand.z);
          g.position.y = CURB_H;
        } else if (c < 2.0) {
          const u = (c - 1.6) / 0.4;
          g.position.y = CURB_H + Math.sin(u * Math.PI) * 0.35;
          l.ball.position.set(hand.x, g.position.y + 2.0 * u + 0.6, hand.z);
        } else {
          const u = Math.min(1, (c - 2.0) / 1.0);
          const start = new THREE.Vector3(hand.x, CURB_H + 2.6, hand.z);
          const end = l.hoop.clone();
          end.y = 3.2 + CURB_H;
          l.ball.position.lerpVectors(start, end, u);
          l.ball.position.y += Math.sin(u * Math.PI) * 2.2;
          if (u >= 1) l.ball.position.y = end.y - (c - 3.0) * 6;
          g.position.y = CURB_H;
        }
      } else if (n.kind === 'watcher' && !reduce) {
        g.rotation.z = Math.sin(l.t * 1.1) * 0.03;
      }
    }
  }
}

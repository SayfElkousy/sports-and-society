/**
 * The exhibits' working parts: everything a visitor can operate. Each one is a small group of live meshes with a
 * few plain methods; the interface calls the methods and the city responds. None of them carries explanation.
 */
import * as THREE from 'three';
import { CURB_H, type CityPlan } from './layout';
import { FONT, drawAthlete, text } from './draw';
import { bodyParts, SKIN_TONES } from './crowd';
import { rng } from './rng';

type C = CanvasRenderingContext2D;
type V3 = [number, number, number];
const tex = (w: number, h: number, draw: (c: C, w: number, h: number) => void, aniso = 8) => {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
};
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.7, envMapIntensity: 0.5, ...o });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], cast = true) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(...p);
  o.castShadow = cast;
  o.receiveShadow = true;
  return o;
};
const ease = (a: number, b: number, dt: number, k = 4, reduce = false) => (reduce ? b : a + (b - a) * Math.min(1, dt * k));

/* ------------------------------------------------------------------ three gateways: 2026, 2030, 2034 */
class Gateways {
  group = new THREE.Group();
  readonly at: V3[] = [
    [91.4, 3.2, 43.9],
    [86.0, 3.2, 43.9],
    [80.6, 3.2, 43.9],
  ];
  private lamps: THREE.MeshStandardMaterial[] = [];
  private on: number | null = null;
  constructor() {
    const cols = [0xc8342f, 0xe0a92e, 0x1f6b52];
    ['2026', '2030', '2034'].forEach((y, i) => {
      const g = new THREE.Group();
      const m = std({ color: cols[i], roughness: 0.4, metalness: 0.1, emissive: cols[i], emissiveIntensity: 0.08 });
      this.lamps.push(m);
      const H = 4.6 + i * 0.7;
      for (const dx of [-1.75, 1.75]) g.add(mesh(new THREE.BoxGeometry(0.5, H, 1.2), m, [dx, H / 2, 0]));
      g.add(mesh(new THREE.BoxGeometry(4.0, 0.5, 1.2), m, [0, H, 0]));
      const t = tex(512, 220, (c, w, h) => {
        c.fillStyle = '#14161c';
        c.fillRect(0, 0, w, h);
        text(c, y, w / 2, h / 2 + 8, FONT.display(h * 0.98), '#f6f0e2');
      });
      for (const s of [1, -1]) {
        const p = mesh(new THREE.PlaneGeometry(3.0, 1.28), new THREE.MeshBasicMaterial({ map: t }), [0, H - 0.98, 0.62 * s], false);
        p.rotation.y = s > 0 ? 0 : Math.PI;
        g.add(p);
      }
      g.add(mesh(new THREE.BoxGeometry(3.1, 1.36, 1.1), std({ color: 0x14161c }), [0, H - 0.98, 0]));
      g.position.set(this.at[i][0], CURB_H, this.at[i][2]);
      this.group.add(g);
    });
  }
  light(i: number | null) {
    this.on = i;
  }
  update(dt: number, t: number, reduce: boolean) {
    this.lamps.forEach((m, i) => {
      const want = this.on === null ? 0.1 : this.on === i ? 0.85 + (reduce ? 0 : Math.sin(t * 2.4) * 0.12) : 0.0;
      m.emissiveIntensity = ease(m.emissiveIntensity, want, dt, 5, reduce);
    });
  }
}

/* ------------------------------------------------------------------ the calendar: MORE GAMES. SAME BODY. */
export const COMPETITIONS = [
  { id: 'league', name: 'League', color: 0x2f5d8a, days: [5, 12, 19, 26, 33] },
  { id: 'cup', name: 'Domestic cup', color: 0xe0a92e, days: [2, 16, 30] },
  { id: 'continental', name: 'Continental competition', color: 0x6a3d7a, days: [9, 23, 8, 22] },
  { id: 'international', name: 'International matches', color: 0xc8342f, days: [13, 17, 20, 14] },
  { id: 'club', name: 'Expanded club competition', color: 0x1f8a83, days: [28, 31, 34, 25] },
  { id: 'qualifiers', name: 'Qualifiers', color: 0xe8742c, days: [3, 6, 10] },
] as const;
export const LOADS = ['MATCHES', 'TRAVEL', 'TRAINING', 'MEDIA', 'REST', 'RECOVERY'] as const;

class Calendar {
  group = new THREE.Group();
  readonly at: V3 = [43.7, 7.2, 77];
  private cells: { m: THREE.MeshStandardMaterial; o: THREE.Mesh; want: THREE.Color; z: number }[] = [];
  private bars: { o: THREE.Mesh; want: number; now: number }[] = [];
  private body!: THREE.MeshStandardMaterial;
  private load = 0;
  constructor() {
    const W = 11.4;
    const H = 8.2;
    this.group.add(mesh(new THREE.BoxGeometry(W + 0.5, H + 0.5, 0.35), std({ color: 0x1c1b1a, metalness: 0.4, roughness: 0.5 }), [0, 0, -0.2]));
    const head = tex(1024, 130, (c, w, h) => {
      c.fillStyle = '#f6f0e2';
      c.fillRect(0, 0, w, h);
      text(c, 'MORE GAMES. SAME BODY.', w / 2, h / 2 + 5, FONT.display(h * 0.86), '#14161c', 'center', w - 40);
    });
    this.group.add(mesh(new THREE.PlaneGeometry(W, 1.35), std({ map: head, emissive: 0xffffff, emissiveMap: head, emissiveIntensity: 0.15 }), [0, H / 2 - 0.7, 0.0], false));
    const cw = 7.6 / 7;
    const ch = 6.2 / 5;
    for (let i = 0; i < 35; i++) {
      const m = std({ color: 0xe9e2d2, roughness: 0.6 });
      const o = mesh(new THREE.BoxGeometry(cw - 0.12, ch - 0.12, 0.2), m, [-W / 2 + 0.5 + cw / 2 + (i % 7) * cw, H / 2 - 1.75 - ch / 2 - Math.floor(i / 7) * ch, 0.05]);
      this.group.add(o);
      this.cells.push({ m, o, want: new THREE.Color(0xe9e2d2), z: 0.05 });
    }
    LOADS.forEach((l, i) => {
      const x = W / 2 - 2.9 + i * 0.5;
      const m = std({ color: i < 4 ? 0xc8342f : 0x2f9a6a, emissive: i < 4 ? 0xc8342f : 0x2f9a6a, emissiveIntensity: 0.25 });
      const g = new THREE.BoxGeometry(0.34, 1, 0.24);
      g.translate(0, 0.5, 0);
      const o = mesh(g, m, [x, -H / 2 + 1.0, 0.08]);
      this.group.add(o);
      this.bars.push({ o, want: i < 4 ? 0.5 : 4.6, now: i < 4 ? 0.5 : 4.6 });
      const t = tex(48, 200, (c, w, h) => {
        c.fillStyle = '#1c1b1a';
        c.fillRect(0, 0, w, h);
        c.translate(w / 2, h / 2);
        c.rotate(-Math.PI / 2);
        text(c, l, 0, 2, FONT.display(38), '#f6f0e2', 'center', h - 8);
      });
      this.group.add(mesh(new THREE.PlaneGeometry(0.36, 0.86), new THREE.MeshBasicMaterial({ map: t }), [x, -H / 2 + 0.5, 0.02], false));
    });
    const note = tex(400, 40, (c, w, h) => {
      c.fillStyle = '#1c1b1a';
      c.fillRect(0, 0, w, h);
      text(c, 'ILLUSTRATIVE', w / 2, h / 2 + 1, FONT.mono(24), '#cfc7b6');
    });
    this.group.add(mesh(new THREE.PlaneGeometry(2.4, 0.24), new THREE.MeshBasicMaterial({ map: note }), [-W / 2 + 1.7, -H / 2 + 0.16, 0.02], false));
    // the athlete beside it, the height of the wall
    const sil = tex(512, 1024, (c, w, h) => drawAthlete(c, w / 2, h - 30, h * 0.92, 'celebrate', '#ffffff'));
    this.body = std({ map: sil, transparent: true, alphaTest: 0.4, color: 0x2f9a6a, emissive: 0x2f9a6a, emissiveMap: sil, emissiveIntensity: 0.25 });
    this.group.add(mesh(new THREE.PlaneGeometry(4.2, 8.4), this.body, [W / 2 + 2.6, -0.1, -0.1], false));
    this.group.position.set(...this.at);
    this.group.rotation.y = -Math.PI / 2;
    this.set(['league']);
  }
  set(ids: readonly string[]) {
    const on = COMPETITIONS.filter((c) => ids.includes(c.id));
    this.cells.forEach((c) => {
      c.want.setHex(0xe9e2d2);
      c.z = 0.05;
    });
    for (const c of on)
      for (const d of c.days) {
        this.cells[d].want.setHex(c.color);
        this.cells[d].z = 0.2;
      }
    this.load = on.length / COMPETITIONS.length;
    this.bars.forEach((b, i) => (b.want = i < 4 ? 0.35 + this.load * (4.6 - i * 0.35) : Math.max(0.25, 4.9 - this.load * (i === 4 ? 4.6 : 4.3))));
  }
  update(dt: number, t: number, reduce: boolean) {
    for (const c of this.cells) {
      c.m.color.lerp(c.want, reduce ? 1 : Math.min(1, dt * 6));
      c.o.position.z = ease(c.o.position.z, c.z, dt, 6, reduce);
    }
    for (const b of this.bars) {
      b.now = ease(b.now, b.want, dt, 4, reduce);
      b.o.scale.y = b.now;
    }
    const col = new THREE.Color(0x2f9a6a).lerp(new THREE.Color(0xc8342f), this.load);
    this.body.color.lerp(col, reduce ? 1 : Math.min(1, dt * 3));
    this.body.emissive.copy(this.body.color);
    this.body.emissiveIntensity = 0.2 + (reduce ? 0 : Math.sin(t * (1.5 + this.load * 4)) * 0.06);
  }
}

/* ------------------------------------------------------------------ the supplement counter */
export const PRODUCTS = [
  { id: 'mass', name: 'MASS+', tag: 'GET HUGE', color: '#c8342f' },
  { id: 'shred', name: 'SHRED', tag: 'SUMMER READY', color: '#1c1b1a' },
  { id: 'pump', name: 'PUMP', tag: 'FEEL IT', color: '#6a3d7a' },
  { id: 'max', name: 'MAX', tag: 'NO LIMITS', color: '#e8742c' },
  { id: 'extreme', name: 'EXTREME', tag: '2X STRONGER', color: '#1f2f57' },
  { id: 'power', name: 'POWER', tag: 'CODE: POWER20', color: '#e0a92e' },
  { id: 'recover', name: 'RECOVER', tag: 'AS SEEN ON', color: '#1f8a83' },
] as const;
export const LABEL_BACK = ['INGREDIENTS?', 'EVIDENCE?', 'SIDE EFFECTS?', 'THIRD-PARTY TESTING?', 'SPONSORSHIP?'] as const;


/* ------------------------------------------------------------------ beneath the court */
export const CARE_LAYERS = [
  { id: 'training', name: 'Training', color: 0xe0a92e },
  { id: 'recovery', name: 'Recovery', color: 0x2f9a6a },
  { id: 'strength', name: 'Strength', color: 0xc8342f },
  { id: 'biomechanics', name: 'Biomechanics', color: 0x6fb3d9 },
  { id: 'medical', name: 'Medical support', color: 0xf5ecd8 },
  { id: 'research', name: 'Research', color: 0x9a6fd0 },
  { id: 'facilities', name: 'Facilities', color: 0xe8742c },
] as const;

class CourtBelow {
  group = new THREE.Group();
  readonly at: V3 = [-72, CURB_H + 0.03, -4];
  private R = 5.2;
  private petals: THREE.Group[] = [];
  private floor: THREE.MeshBasicMaterial;
  private knee = new THREE.Group();
  private acl: THREE.MeshStandardMaterial;
  private rings: { m: THREE.MeshBasicMaterial; want: number }[] = [];
  private open = 0;
  private want = 0;
  constructor() {
    const R = this.R;
    const t = tex(1024, 1024, (c, w, h) => {
      const g = c.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w / 2);
      g.addColorStop(0, '#3f8fb0');
      g.addColorStop(0.3, '#16486a');
      g.addColorStop(0.75, '#0a1c33');
      g.addColorStop(1, '#050d1a');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(140,220,255,0.28)';
      for (let i = 1; i < 12; i++) {
        c.lineWidth = i % 3 ? 1.5 : 4;
        c.beginPath();
        c.arc(w / 2, h / 2, (w / 2) * (i / 12), 0, 7);
        c.stroke();
      }
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        c.lineWidth = i % 4 ? 1 : 3;
        c.beginPath();
        c.moveTo(w / 2 + Math.cos(a) * w * 0.14, h / 2 + Math.sin(a) * w * 0.14);
        c.lineTo(w / 2 + Math.cos(a) * w * 0.5, h / 2 + Math.sin(a) * w * 0.5);
        c.stroke();
      }
    });
    this.floor = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0 });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 72), this.floor);
    disc.rotation.x = -Math.PI / 2;
    this.group.add(disc);
    // ten panels of painted court that draw back to the rim
    const n = 12;
    for (let i = 0; i < n; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.y = (i / n) * Math.PI * 2;
      const half = Math.PI / n;
      const sh = new THREE.Shape();
      sh.moveTo(0, 0);
      for (let k = 0; k <= 6; k++) {
        const a = -half + (k / 6) * half * 2;
        sh.lineTo(Math.sin(a) * R, Math.cos(a) * R);
      }
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      // hinge at the rim
      geo.translate(0, 0, R);
      const p = mesh(geo, std({ color: i % 2 ? 0x8a4f9e : 0xe0a92e, roughness: 0.6 }));
      const g = new THREE.Group();
      g.position.z = -R;
      g.add(p);
      pivot.add(g);
      pivot.visible = false;
      this.petals.push(pivot);
      this.group.add(pivot);
    }
    const rim = mesh(new THREE.TorusGeometry(R, 0.09, 8, 80), std({ color: 0xd9d6cc, metalness: 0.6, roughness: 0.3 }));
    rim.rotation.x = Math.PI / 2;
    rim.name = 'rim';
    rim.visible = false;
    this.group.add(rim);

    /* a stylised right knee, seen from the front, about seven metres tall */
    const bone = std({ color: 0xf3ead6, roughness: 0.5, emissive: 0x6f8fa0, emissiveIntensity: 0.12 });
    const cart = std({ color: 0x8fd0e6, roughness: 0.25, emissive: 0x2f6f8a, emissiveIntensity: 0.25 });
    const lig = std({ color: 0xd9cfae, roughness: 0.6 });
    this.acl = std({ color: 0xff4a3a, emissive: 0xff2a1a, emissiveIntensity: 0.9, roughness: 0.4 });
    const K = this.knee;
    const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 28);
    const femur = mesh(lathe([[0.01, 7.2], [0.5, 7.2], [0.46, 6.2], [0.48, 5.2], [0.62, 4.5], [0.98, 4.0], [1.12, 3.7], [0.9, 3.5], [0.01, 3.5]]), bone);
    femur.scale.set(1.18, 1, 0.9);
    const tibia = mesh(lathe([[0.01, 2.85], [1.1, 2.85], [1.16, 2.65], [0.94, 2.3], [0.62, 1.7], [0.5, 1.0], [0.46, 0.1], [0.5, 0], [0.01, 0]]), bone);
    tibia.scale.set(1.2, 1, 0.9);
    K.add(femur, tibia);
    for (const s of [-1, 1]) {
      const con = mesh(new THREE.SphereGeometry(0.72, 24, 18), bone, [s * 0.62, 3.55, 0.05]);
      con.scale.set(0.92, 0.95, 1.16);
      const capg = mesh(new THREE.SphereGeometry(0.735, 24, 18, 0, 7, Math.PI * 0.55, Math.PI * 0.45), cart, [s * 0.62, 3.55, 0.05]);
      capg.scale.set(0.93, 0.96, 1.17);
      const men = mesh(new THREE.TorusGeometry(0.46, 0.14, 10, 28), cart, [s * 0.62, 2.95, 0]);
      men.rotation.x = Math.PI / 2;
      K.add(con, capg, men);
    }
    const fib = mesh(new THREE.CylinderGeometry(0.17, 0.16, 2.1, 12), bone, [1.5, 1.1, -0.28]);
    const fibh = mesh(new THREE.SphereGeometry(0.28, 14, 10), bone, [1.46, 2.16, -0.28]);
    const pat = mesh(new THREE.SphereGeometry(0.5, 20, 14), bone, [0, 4.3, 1.28]);
    pat.scale.set(1, 1.15, 0.5);
    K.add(fib, fibh, pat);
    const tube = (pts: V3[], r: number, m: THREE.Material) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 24, r, 10), m);
    K.add(
      tube([[0.26, 4.0, -0.62], [0.12, 3.5, 0.0], [-0.14, 2.95, 0.55]], 0.15, this.acl),
      tube([[-0.24, 3.9, 0.3], [-0.06, 3.4, -0.2], [0.1, 2.8, -0.74]], 0.12, lig),
      tube([[-1.24, 4.0, 0], [-1.34, 3.1, 0.04], [-1.14, 2.1, 0.1]], 0.11, lig),
      tube([[1.24, 4.0, 0], [1.42, 3.1, -0.1], [1.46, 2.3, -0.26]], 0.11, lig),
      tube([[0, 6.2, 0.7], [0, 5.2, 1.1], [0, 4.75, 1.3]], 0.2, lig),
      tube([[0, 3.95, 1.36], [0, 3.1, 1.2], [0, 2.2, 0.86]], 0.16, lig),
    );
    K.scale.setScalar(0.62);
    K.visible = false;
    this.group.add(K);
    CARE_LAYERS.forEach((l, i) => {
      const m = new THREE.MeshBasicMaterial({ color: l.color, transparent: true, opacity: 0 });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75 + i * 0.46, 0.07, 8, 80), m);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.16;
      ring.visible = false;
      this.group.add(ring);
      this.rings.push({ m, want: 0 });
      m.userData.ring = ring;
    });
    this.group.position.set(...this.at);
  }
  get aclAt(): V3 {
    return [this.at[0], this.at[1] + 2.15, this.at[2] + 0.1];
  }
  layerAt(i: number): V3 {
    const a = -1.1 + i * 0.75;
    const R = 1.75 + i * 0.46;
    return [this.at[0] + Math.sin(a) * R, this.at[1] + 0.3, this.at[2] + Math.cos(a) * R];
  }
  set(open: boolean) {
    this.want = open ? 1 : 0;
    if (!open) this.layers(0);
  }
  layers(n: number) {
    this.rings.forEach((r, i) => (r.want = i < n ? 1 : 0));
  }
  update(dt: number, t: number, reduce: boolean) {
    if (this.open === this.want && this.want === 0 && !this.knee.visible) return;
    this.open = ease(this.open, this.want, dt, 2.2, reduce);
    if (Math.abs(this.open - this.want) < 0.004) this.open = this.want;
    const o = this.open;
    const live = o > 0.002;
    for (const p of this.petals) {
      p.visible = live;
      p.children[0].scale.set(1, 1, Math.max(0.02, 1 - o));
    }
    this.group.getObjectByName('rim')!.visible = live;
    this.floor.opacity = Math.min(1, o * 3);
    this.knee.visible = o > 0.25;
    const u = THREE.MathUtils.clamp((o - 0.25) / 0.7, 0, 1);
    this.knee.scale.set(0.62, 0.62 * Math.max(0.01, u), 0.62);
    if (!reduce) this.knee.rotation.y = Math.sin(t * 0.4) * 0.5;
    this.acl.emissiveIntensity = 0.8 + (reduce ? 0 : Math.sin(t * 3) * 0.35);
    for (const r of this.rings) {
      r.m.opacity = ease(r.m.opacity, r.want * u, dt, 5, reduce);
      (r.m.userData.ring as THREE.Mesh).visible = r.m.opacity > 0.02;
    }
  }
}

/* ------------------------------------------------------------------ the football field */
export { EVENTS, type EventId } from './powerArt';
import { EVENTS, type EventId } from './powerArt';

/** What the field holds during each event. */
type FieldState = { cover: number; stage: number; damage: number; dirt: number; towers: number; wc: number };
const STATE: Record<EventId, FieldState> = {
  game: { cover: 0, stage: 0, damage: 0.05, dirt: 0, towers: 0, wc: 0 },
  concert: { cover: 1, stage: 1, damage: 0.4, dirt: 0, towers: 1, wc: 0 },
  trucks: { cover: 0, stage: 0, damage: 0.75, dirt: 1, towers: 0, wc: 0 },
  // natural grass laid over the whole floor for the tournament, then lifted again
  worldcup: { cover: 0, stage: 0, damage: 0, dirt: 0, towers: 0, wc: 1 },
  game2: { cover: 0, stage: 0, damage: 0.5, dirt: 0, towers: 0, wc: 0 },
};

class Field {
  group = new THREE.Group();
  private cover: THREE.Mesh;
  private stage = new THREE.Group();
  private prep = new THREE.Group();
  private players = new THREE.Group();
  private crowd = new THREE.Group();
  private damage: THREE.MeshStandardMaterial;
  private beams: THREE.MeshBasicMaterial[] = [];
  private dirt: THREE.Mesh;
  private monsters = new THREE.Group();
  private trucksOn: THREE.Group[] = [];
  private wheels: THREE.Mesh[] = [];
  private ramps = new THREE.Group();
  private towers = new THREE.Group();
  private f: CityPlan['football'];
  private want: FieldState = { ...STATE.game };
  private now: FieldState = { ...STATE.game };
  private wcGrass!: THREE.Mesh;
  private wcPlay = new THREE.Group();
  private ev: EventId = 'game';
  constructor(f: CityPlan['football'], high: boolean) {
    this.f = f;
    const W = f.pw;
    const D = f.pd;
    const r = rng(77);
    const S = high ? 2048 : 1024;
    const H = Math.round((S * D) / W);
    const surface = tex(
      S,
      H,
      (c, w, h) => {
        // natural grass on the west half: mottled, mown both ways, never quite even
        c.fillStyle = '#4f7a35';
        c.fillRect(0, 0, w / 2, h);
        for (let i = 0; i < 5; i++) {
          c.fillStyle = i % 2 ? 'rgba(120,160,70,0.28)' : 'rgba(30,60,20,0.16)';
          c.fillRect((w / 10) * i, 0, w / 10, h);
        }
        for (let i = 0; i < 5200; i++) {
          c.fillStyle = r.pick(['rgba(40,70,25,0.35)', 'rgba(150,175,80,0.3)', 'rgba(110,120,60,0.25)', 'rgba(70,100,40,0.35)']);
          c.fillRect(r.range(0, w / 2), r.range(0, h), r.range(1, 4), r.range(3, 10));
        }
        for (let i = 0; i < 22; i++) {
          const x = r.range(w * 0.04, w * 0.48);
          const y = h / 2 + r.range(-h * 0.3, h * 0.3);
          const g = c.createRadialGradient(x, y, 2, x, y, r.range(14, 46));
          g.addColorStop(0, 'rgba(120,96,58,0.5)');
          g.addColorStop(1, 'rgba(120,96,58,0)');
          c.fillStyle = g;
          c.fillRect(x - 50, y - 50, 100, 100);
        }
        // synthetic turf on the east half: one colour, straight seams, black crumb
        c.fillStyle = '#1f7f45';
        c.fillRect(w / 2, 0, w / 2, h);
        for (let i = 0; i < 5; i++) {
          c.fillStyle = i % 2 ? '#238a4c' : '#1b7540';
          c.fillRect(w / 2 + (w / 10) * i, 0, w / 10, h);
        }
        c.fillStyle = 'rgba(10,20,14,0.4)';
        for (let i = 0; i < 2600; i++) c.fillRect(r.range(w / 2, w), r.range(0, h), 2, 2);
        c.strokeStyle = 'rgba(8,30,18,0.55)';
        c.lineWidth = 2;
        for (let i = 1; i < 12; i++) {
          c.beginPath();
          c.moveTo(w / 2, (h * i) / 12);
          c.lineTo(w, (h * i) / 12);
          c.stroke();
        }
        // end zones
        for (const [x, label, bg] of [[0, 'NORTHLINE', '#12234f'], [w * 0.92, 'BANK FIELD', '#12234f']] as const) {
          c.fillStyle = bg;
          c.fillRect(x, 0, w * 0.08, h);
          c.save();
          c.translate(x + w * 0.04, h / 2);
          c.rotate(x ? Math.PI / 2 : -Math.PI / 2);
          text(c, label, 0, 4, FONT.display(w * 0.062), '#f6f0e2', 'center', h * 0.86);
          c.restore();
        }
        // lines and numbers
        c.strokeStyle = '#f5f5ef';
        c.lineWidth = S / 340;
        c.strokeRect(S / 300, S / 300, w - S / 150, h - S / 150);
        for (let i = 0; i <= 20; i++) {
          const x = w * 0.08 + (w * 0.84 * i) / 20;
          c.lineWidth = i % 2 ? S / 900 : S / 420;
          c.beginPath();
          c.moveTo(x, 0);
          c.lineTo(x, h);
          c.stroke();
          if (i % 4 === 2) {
            const num = String([10, 30, 50, 30, 10][(i - 2) / 4]);
            text(c, num, x, h * 0.86, FONT.display(w * 0.032), '#f5f5ef');
            c.save();
            c.translate(x, h * 0.14);
            c.rotate(Math.PI);
            text(c, num, 0, 0, FONT.display(w * 0.032), '#f5f5ef');
            c.restore();
          }
        }
        for (let i = 1; i < 100; i++) {
          const x = w * 0.08 + (w * 0.84 * i) / 100;
          c.fillStyle = '#f5f5ef';
          for (const y of [0.02, 0.37, 0.6, 0.95]) c.fillRect(x, h * y, S / 1000, h * 0.03);
        }
        c.fillStyle = 'rgba(255,255,255,0.92)';
        c.beginPath();
        c.arc(w / 2, h / 2, h * 0.12, 0, 7);
        c.fill();
        text(c, 'N', w / 2, h / 2 + 4, FONT.display(h * 0.2), '#c8342f');
      },
      16,
    );
    const ground = mesh(new THREE.PlaneGeometry(W, D), std({ map: surface, roughness: 0.95 }), [f.x, CURB_H + 0.02, f.z], false);
    ground.rotation.x = -Math.PI / 2;
    const apron = mesh(new THREE.PlaneGeometry(W + 2.8, D + 2.8), std({ color: 0x2f5f3c, roughness: 1 }), [f.x, CURB_H + 0.01, f.z], false);
    apron.rotation.x = -Math.PI / 2;
    this.group.add(apron, ground);

    const dmg = tex(1024, Math.round((1024 * D) / W), (c, w, h) => {
      const q = rng(31);
      // where the stage stood, the truck lanes, the crowd
      for (let i = 0; i < 260; i++) {
        const x = q.chance(0.5) ? w * q.range(0.56, 0.9) : w * q.range(0.06, 0.9);
        const y = h * q.range(0.06, 0.94);
        const R = q.range(8, 36);
        const g = c.createRadialGradient(x, y, 1, x, y, R);
        g.addColorStop(0, `rgba(${q.int(90, 120)},${q.int(70, 88)},48,${q.range(0.4, 0.85)})`);
        g.addColorStop(1, 'rgba(100,80,50,0)');
        c.fillStyle = g;
        c.fillRect(x - R, y - R, R * 2, R * 2);
      }
      c.strokeStyle = 'rgba(84,66,44,0.75)';
      c.lineWidth = 13;
      for (const y of [0.4, 0.46, 0.56, 0.62]) {
        c.beginPath();
        c.moveTo(0, h * y);
        c.bezierCurveTo(w * 0.3, h * (y + 0.05), w * 0.5, h * (y - 0.08), w * 0.78, h * y);
        c.stroke();
      }
      c.fillStyle = 'rgba(170,160,90,0.5)';
      c.fillRect(w * 0.62, h * 0.18, w * 0.26, h * 0.64);
      c.strokeStyle = 'rgba(20,14,10,0.6)';
      c.lineWidth = 3;
      for (let i = 0; i < 5; i++) c.strokeRect(w * (0.64 + i * 0.045), h * 0.2, w * 0.045, h * 0.6);
    });
    this.damage = std({ map: dmg, transparent: true, opacity: 0, roughness: 1 });
    const d = mesh(new THREE.PlaneGeometry(W, D), this.damage, [f.x, CURB_H + 0.035, f.z], false);
    d.rotation.x = -Math.PI / 2;
    this.group.add(d);

    const tiles = tex(1024, 560, (c, w, h) => {
      c.fillStyle = '#c9c6bd';
      c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 40)
        for (let y = 0; y < h; y += 40) {
          c.fillStyle = (x + y) % 80 ? '#bdb9af' : '#d2cfc6';
          c.fillRect(x + 1, y + 1, 38, 38);
          c.fillStyle = 'rgba(0,0,0,0.12)';
          for (let k = 0; k < 4; k++) c.fillRect(x + 6 + k * 8, y + 18, 4, 4);
        }
    });
    const cg = new THREE.BoxGeometry(W - 1.6, 0.1, D - 1.2);
    cg.translate((W - 1.6) / 2, 0, 0);
    this.cover = mesh(cg, std({ map: tiles, roughness: 0.8 }), [f.x - (W - 1.6) / 2, CURB_H + 0.08, f.z]);
    this.group.add(this.cover);

    // the stage at the east end
    const black = std({ color: 0x17181a, roughness: 0.5, metalness: 0.2 });
    const st = this.stage;
    st.add(mesh(new THREE.BoxGeometry(6.5, 1.3, 11), black, [0, 0.65, 0]), mesh(new THREE.BoxGeometry(7, 0.3, 12), black, [0, 6.6, 0]));
    for (const x of [-3, 3]) for (const z of [-5.6, 5.6]) st.add(mesh(new THREE.BoxGeometry(0.4, 6.6, 0.4), black, [x, 3.3, z]));
    const vt = tex(512, 220, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#ff3d6e');
      g.addColorStop(0.5, '#6a3d9a');
      g.addColorStop(1, '#1f8ad0');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 18; i++) {
        c.fillStyle = `rgba(255,255,255,${0.1 + (i % 4) * 0.07})`;
        c.fillRect(i * 30, h - ((i * 47) % 160) - 20, 18, 220);
      }
      text(c, 'LIVE', w / 2, h / 2, FONT.display(150), '#ffffff');
    });
    const vid = mesh(new THREE.PlaneGeometry(10.4, 4.4), new THREE.MeshBasicMaterial({ map: vt }), [2.2, 3.9, 0], false);
    vid.rotation.y = -Math.PI / 2;
    st.add(vid);
    for (const z of [-7, 7]) for (let i = 0; i < 5; i++) st.add(mesh(new THREE.BoxGeometry(1.2, 0.7, 1.4), black, [-2 + i * 0.12, 2.4 + i * 0.75, z]));
    for (let i = 0; i < 7; i++) {
      const m = new THREE.MeshBasicMaterial({ color: [0xff3d6e, 0x6fb3ff, 0xffd060, 0xb98aff][i % 4], transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 13, 18, 1, true), m);
      cone.geometry.translate(0, -6.5, 0);
      cone.position.set(-2.6, 6.6, -5 + i * 1.66);
      cone.rotation.z = -1.05;
      st.add(cone);
      this.beams.push(m);
    }
    st.position.set(f.x + W / 2 - 4, CURB_H, f.z);
    this.group.add(st);
    // field prep: sod rolls, a roller, buckets
    const sod = std({ color: 0x5b7f3a, roughness: 1 });
    for (let i = 0; i < 14; i++) {
      const o = mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.1, 14), sod, [f.x + 4 + (i % 7) * 1.0, CURB_H + 0.32 + Math.floor(i / 7) * 0.58, f.z - 5.4]);
      o.rotation.z = Math.PI / 2;
      this.prep.add(o);
    }
    const roller = mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.8, 20), std({ color: 0x8a8f90, metalness: 0.6 }), [f.x - 3, CURB_H + 0.7, f.z + 3]);
    roller.rotation.x = Math.PI / 2;
    this.prep.add(roller, mesh(new THREE.BoxGeometry(1.8, 0.9, 1.3), std({ color: 0xe0a92e }), [f.x - 4.6, CURB_H + 1.1, f.z + 3]));
    for (let i = 0; i < 9; i++) this.prep.add(mesh(new THREE.BoxGeometry(1.1, 0.05, 0.9), std({ color: 0x6b9142, roughness: 1 }), [f.x + 3 + (i % 3) * 1.2, CURB_H + 0.05, f.z + 0.4 + Math.floor(i / 3) * 1.0]));
    this.group.add(this.prep);
    // two teams at the line
    {
      const spots: [number, number, number, boolean][] = [];
      for (let i = 0; i < 7; i++) spots.push([-0.6, -3 + i, Math.PI / 2, true], [0.7, -3 + i, -Math.PI / 2, false]);
      spots.push([-3, 0, Math.PI / 2, true], [-4.6, 1.2, Math.PI / 2, true], [-1, 5.6, Math.PI / 2, true], [4, -2, -Math.PI / 2, false], [4.4, 2.4, -Math.PI / 2, false], [1, 5.4, -Math.PI / 2, false]);
      const parts = bodyParts('crossed');
      const mk = (g: THREE.BufferGeometry) => new THREE.InstancedMesh(g, std({}), spots.length);
      const a = mk(parts.top);
      const b = mk(parts.legs);
      const s = mk(parts.skin);
      const helm = new THREE.SphereGeometry(0.17, 14, 10);
      helm.translate(0, 1.68, 0.02);
      const hm = mk(helm);
      const c = new THREE.Color();
      const m = new THREE.Matrix4();
      spots.forEach(([x, z, rot, home], i) => {
        m.makeRotationY(rot).multiply(new THREE.Matrix4().makeRotationX(i < 14 ? 0.3 : 0.08));
        m.scale(new THREE.Vector3(1.2, 1.05, 1.2));
        m.setPosition(f.x + x - 2, CURB_H + 0.03, f.z + z);
        for (const im of [a, b, s, hm]) im.setMatrixAt(i, m);
        a.setColorAt(i, c.setHex(home ? 0x1b2f5c : 0xf2efe8));
        b.setColorAt(i, c.setHex(home ? 0xd9d4c8 : 0xc8342f));
        s.setColorAt(i, c.setHex(SKIN_TONES[i % SKIN_TONES.length]));
        hm.setColorAt(i, c.setHex(home ? 0x1b2f5c : 0xc8342f));
      });
      for (const im of [a, b, s, hm]) {
        im.castShadow = true;
        im.frustumCulled = false;
        this.players.add(im);
      }
      this.group.add(this.players);
    }
    // the concert crowd on the floor covering
    {
      const n = high ? 420 : 160;
      const body = new THREE.CylinderGeometry(0.16, 0.2, 1.1, 6);
      body.translate(0, 0.65, 0);
      const head = new THREE.SphereGeometry(0.13, 7, 6);
      head.translate(0, 1.38, 0);
      const bi = new THREE.InstancedMesh(body, std({}), n);
      const hi = new THREE.InstancedMesh(head, std({}), n);
      const m = new THREE.Matrix4();
      const c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        m.makeTranslation(f.x + r.range(-W / 2 + 1.6, W / 2 - 8.6), CURB_H + 0.12, f.z + r.range(-D / 2 + 1, D / 2 - 1));
        bi.setMatrixAt(i, m);
        hi.setMatrixAt(i, m);
        bi.setColorAt(i, c.setHex(r.pick([0x17181a, 0x2a2826, 0x3f3a55, 0x6a2a4a, 0x1f2f57, 0x8a3a2a, 0xd9d4c8])));
        hi.setColorAt(i, c.setHex(r.pick(SKIN_TONES)));
      }
      bi.frustumCulled = hi.frustumCulled = false;
      this.crowd.add(bi, hi);
      this.group.add(this.crowd);
    }
    // monster-truck night: a dirt floor, two ramps, crushed cars, two trucks
    {
      const dt = tex(1024, Math.round((1024 * D) / W), (c, w, h) => {
        const q = rng(55);
        c.fillStyle = '#6b4a2e';
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < 1600; i++) {
          c.fillStyle = q.pick(['rgba(40,26,14,0.35)', 'rgba(150,110,70,0.3)', 'rgba(90,60,36,0.4)']);
          c.beginPath();
          c.arc(q.range(0, w), q.range(0, h), q.range(1, 9), 0, 7);
          c.fill();
        }
        c.strokeStyle = 'rgba(30,20,12,0.45)';
        c.lineWidth = 16;
        for (const k of [0.3, 0.36, 0.64, 0.7]) {
          c.beginPath();
          c.ellipse(w / 2, h / 2, w * k * 0.62, h * k, 0, 0, 7);
          c.stroke();
        }
      });
      const dg = new THREE.BoxGeometry(W + 1, 0.5, D + 1);
      dg.translate(0, 0.25, 0);
      this.dirt = mesh(dg, std({ map: dt, roughness: 1 }), [f.x, CURB_H, f.z]);
      this.dirt.castShadow = false;
      this.group.add(this.dirt);
      const ramp = (x: number, flip: number) => {
        const g = new THREE.BoxGeometry(3.4, 0.25, 3.2);
        const m = mesh(g, std({ color: 0x5a3e26, roughness: 1 }), [f.x + x, CURB_H + 0.9, f.z]);
        m.rotation.z = flip * 0.38;
        this.ramps.add(m);
      };
      ramp(-4.4, 1);
      ramp(4.4, -1);
      for (let i = 0; i < 4; i++) {
        const car = mesh(new THREE.BoxGeometry(1.8, 0.55, 3.9), std({ color: [0xc8342f, 0x2f5d8a, 0xe0a92e, 0x8a8f90][i], roughness: 0.6, metalness: 0.3 }), [f.x - 1.4 + (i % 2) * 2.0, CURB_H + 0.75 + Math.floor(i / 2) * 0.55, f.z - 0.2 + (i % 2) * 0.3]);
        car.rotation.y = 0.2 * (i % 2 ? 1 : -1);
        this.ramps.add(car);
      }
      this.group.add(this.ramps);
      for (let n = 0; n < 2; n++) {
        const tr = new THREE.Group();
        const body = std({ color: n ? 0x2fbf6a : 0xf2b62f, roughness: 0.35, metalness: 0.3 });
        tr.add(mesh(new THREE.BoxGeometry(3.4, 0.9, 1.9), body, [0, 1.9, 0]), mesh(new THREE.BoxGeometry(1.5, 0.8, 1.7), body, [-0.3, 2.7, 0]), mesh(new THREE.BoxGeometry(0.06, 0.6, 1.5), std({ color: 0x1c2228, roughness: 0.1 }), [0.47, 2.72, 0]));
        tr.add(mesh(new THREE.BoxGeometry(3.0, 0.25, 0.3), black, [0, 1.35, 0.7]), mesh(new THREE.BoxGeometry(3.0, 0.25, 0.3), black, [0, 1.35, -0.7]));
        for (const wx of [-1.2, 1.2])
          for (const wz of [-1.25, 1.25]) {
            const w = mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.7, 16), std({ color: 0x141414, roughness: 0.95 }), [wx, 0.85, wz]);
            w.rotation.x = Math.PI / 2;
            tr.add(w);
            this.wheels.push(w);
          }
        this.monsters.add(tr);
        this.trucksOn.push(tr);
      }
      this.group.add(this.monsters);
      // concert light towers at the four corners of the floor
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const t = new THREE.Group();
          for (const dx of [-0.3, 0.3]) for (const dz of [-0.3, 0.3]) t.add(mesh(new THREE.BoxGeometry(0.08, 9, 0.08), std({ color: 0x9a9a96, metalness: 0.7 }), [dx, 4.5, dz]));
          for (let y = 0.6; y < 9; y += 0.9) t.add(mesh(new THREE.BoxGeometry(0.66, 0.05, 0.66), std({ color: 0x9a9a96, metalness: 0.7 }), [0, y, 0]));
          t.add(mesh(new THREE.BoxGeometry(1.6, 0.5, 0.6), black, [0, 9.1, 0]));
          for (let i = 0; i < 4; i++) t.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), new THREE.MeshBasicMaterial({ color: 0xfff2cc }), [-0.6 + i * 0.4, 9.1, 0.32]));
          t.position.set(f.x + sx * (W / 2 - 6), CURB_H, f.z + sz * (D / 2 - 0.8));
          this.towers.add(t);
        }
      this.group.add(this.towers);
    }
    // the World Cup: a grass pitch rolled out over everything, two goals, two teams
    {
      const r2 = rng(91);
      const gt = tex(S, H, (c, w, h) => {
        c.fillStyle = '#3f7a2c';
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < 12; i++) {
          c.fillStyle = i % 2 ? 'rgba(140,190,80,0.22)' : 'rgba(20,50,10,0.12)';
          c.fillRect((w / 12) * i, 0, w / 12, h);
        }
        for (let i = 0; i < 3800; i++) {
          c.fillStyle = r2.pick(['rgba(40,80,25,0.3)', 'rgba(150,190,90,0.22)', 'rgba(70,110,40,0.3)']);
          c.fillRect(r2.range(0, w), r2.range(0, h), r2.range(1, 3), r2.range(3, 8));
        }
        // the seams of the rolled turf
        c.strokeStyle = 'rgba(20,40,10,0.35)';
        c.lineWidth = 2;
        for (let i = 1; i < 16; i++) {
          c.beginPath();
          c.moveTo(0, (h * i) / 16);
          c.lineTo(w, (h * i) / 16);
          c.stroke();
        }
        // soccer markings
        const L = S / 300;
        c.strokeStyle = '#f5f5ef';
        c.lineWidth = L;
        c.strokeRect(w * 0.03, h * 0.04, w * 0.94, h * 0.92);
        c.beginPath();
        c.moveTo(w / 2, h * 0.04);
        c.lineTo(w / 2, h * 0.96);
        c.stroke();
        c.beginPath();
        c.arc(w / 2, h / 2, h * 0.17, 0, Math.PI * 2);
        c.stroke();
        for (const sx of [0, 1]) {
          const x = sx ? w * 0.97 : w * 0.03;
          const d = sx ? -1 : 1;
          c.strokeRect(Math.min(x, x + d * w * 0.15), h * 0.2, w * 0.15, h * 0.6);
          c.strokeRect(Math.min(x, x + d * w * 0.055), h * 0.36, w * 0.055, h * 0.28);
          c.beginPath();
          c.arc(x + d * w * 0.15, h / 2, h * 0.1, sx ? Math.PI * 0.5 : -Math.PI * 0.5, sx ? Math.PI * 1.5 : Math.PI * 0.5, false);
          c.stroke();
        }
        c.fillStyle = '#f5f5ef';
        c.beginPath();
        c.arc(w / 2, h / 2, L * 1.6, 0, Math.PI * 2);
        c.fill();
      }, 16);
      const gg = new THREE.BoxGeometry(W + 0.6, 0.08, D + 0.6);
      gg.translate((W + 0.6) / 2, 0, 0);
      this.wcGrass = mesh(gg, std({ map: gt, roughness: 0.95 }), [f.x - (W + 0.6) / 2, CURB_H + 0.12, f.z]);
      this.wcGrass.castShadow = false;
      this.group.add(this.wcGrass);
      const white = std({ color: 0xf5f5ef, roughness: 0.4 });
      for (const sx of [-1, 1]) {
        const gx = f.x + sx * (W / 2 - 0.4);
        for (const gz of [-1.2, 1.2]) this.wcPlay.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8), white, [gx, CURB_H + 0.72, f.z + gz]));
        const bar = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 8), white, [gx, CURB_H + 1.32, f.z]);
        bar.rotation.x = Math.PI / 2;
        this.wcPlay.add(bar);
        const net = mesh(new THREE.BoxGeometry(0.8, 1.2, 2.4), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false }), [gx + sx * 0.42, CURB_H + 0.72, f.z], false);
        this.wcPlay.add(net);
      }
      // two teams in their shape
      const parts = bodyParts('crossed');
      const spots: [number, number, boolean][] = [];
      const shape = [[-12, 0], [-8, -4], [-8, -1.4], [-8, 1.4], [-8, 4], [-4.5, -3], [-4.5, 0], [-4.5, 3], [-1.6, -3.4], [-1.6, 0], [-1.6, 3.4]];
      for (const [x, z] of shape) spots.push([x, z, true], [-x * 0.94 + 0.3, -z * 0.92, false]);
      const mk = (g: THREE.BufferGeometry) => new THREE.InstancedMesh(g, std({}), spots.length);
      const a = mk(parts.top);
      const b = mk(parts.legs);
      const sk = mk(parts.skin);
      const m = new THREE.Matrix4();
      const col = new THREE.Color();
      spots.forEach(([x, z, home], i) => {
        m.makeRotationY(home ? Math.PI / 2 : -Math.PI / 2);
        m.scale(new THREE.Vector3(1.1, 1.05, 1.1));
        m.setPosition(f.x + x, CURB_H + 0.16, f.z + z);
        for (const im of [a, b, sk]) im.setMatrixAt(i, m);
        a.setColorAt(i, col.setHex(home ? 0xf2b62f : 0xf2efe8));
        b.setColorAt(i, col.setHex(home ? 0x1f5fa8 : 0x14161c));
        sk.setColorAt(i, col.setHex(SKIN_TONES[(i * 3) % SKIN_TONES.length]));
      });
      for (const im of [a, b, sk]) {
        im.castShadow = true;
        im.frustumCulled = false;
        this.wcPlay.add(im);
      }
      const ball = mesh(new THREE.SphereGeometry(0.16, 12, 10), white, [f.x + 0.4, CURB_H + 0.3, f.z + 0.2]);
      this.wcPlay.add(ball);
      this.group.add(this.wcPlay);
    }
    this.setEvent('game');
    this.now = { ...this.want };
  }
  get event() {
    return this.ev;
  }
  setEvent(e: EventId) {
    this.ev = e;
    this.want = { ...STATE[e] };
    this.players.visible = e === 'game' || e === 'game2';
    this.prep.visible = false;
    this.crowd.visible = e === 'concert';
    this.monsters.visible = this.ramps.visible = e === 'trucks';
  }
  /** for the old week schedule: day index to event */
  setDay(d: number | null) {
    this.setEvent(EVENTS[Math.min(EVENTS.length - 1, d ?? 0)].id);
  }
  update(dt: number, t: number, reduce: boolean) {
    for (const key of ['cover', 'stage', 'damage', 'dirt', 'towers', 'wc'] as const) this.now[key] = ease(this.now[key], this.want[key], dt, 2.6, reduce);
    this.wcGrass.visible = this.now.wc > 0.01;
    this.wcGrass.scale.x = Math.max(0.001, this.now.wc);
    this.wcPlay.visible = this.now.wc > 0.92;
    this.dirt.visible = this.now.dirt > 0.01;
    this.dirt.scale.y = Math.max(0.01, this.now.dirt);
    this.towers.visible = this.now.towers > 0.01;
    this.towers.scale.y = Math.max(0.01, this.now.towers);
    if (this.monsters.visible) {
      const f = this.f;
      this.trucksOn.forEach((tr, n) => {
        const a = (reduce ? 0.6 : t * 0.45) + n * Math.PI;
        const x = f.x + Math.cos(a) * 9;
        const z = f.z + Math.sin(a) * 4.6;
        // a jump over each ramp
        const jump = reduce ? 0 : Math.max(0, Math.sin(a * 2)) ** 6 * 2.4;
        tr.position.set(x, CURB_H + 0.5 * this.now.dirt + jump, z);
        tr.rotation.y = -a + Math.PI;
        tr.rotation.z = reduce ? 0 : Math.cos(a * 2) * 0.12 * (jump > 0.1 ? 1 : 0);
      });
      if (!reduce) for (const w of this.wheels) w.rotation.y += dt * 6;
    }
    this.cover.scale.x = Math.max(0.001, this.now.cover);
    this.cover.visible = this.now.cover > 0.01;
    this.stage.visible = this.now.stage > 0.01;
    this.stage.scale.y = Math.max(0.01, this.now.stage);
    this.damage.opacity = this.now.damage;
    const show = this.ev === 'concert';
    this.beams.forEach((b, i) => (b.opacity = show ? 0.1 + (reduce ? 0.05 : (Math.sin(t * 1.7 + i * 1.3) + 1) * 0.07) : 0));
    if (show && !reduce) this.crowd.position.y = Math.abs(Math.sin(t * 5)) * 0.05;
  }
}

/* ------------------------------------------------------------------ the rating card */
class RatingCard {
  group = new THREE.Group();
  readonly at: V3 = [19.4, 3.6, -49.4];
  private card = new THREE.Group();
  private want = 0;
  private now = 0;
  constructor() {
    const W = 4.4;
    const H = 6;
    const front = tex(660, 900, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#f2c65a');
      g.addColorStop(0.5, '#fff2c0');
      g.addColorStop(1, '#c48a1e');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,0.25)';
      for (let i = 0; i < 9; i++) {
        c.beginPath();
        c.moveTo(i * 120 - 300, h);
        c.lineTo(i * 120, 0);
        c.lineTo(i * 120 + 50, 0);
        c.lineTo(i * 120 - 250, h);
        c.fill();
      }
      c.lineWidth = 14;
      c.strokeStyle = '#3b2a0e';
      c.strokeRect(16, 16, w - 32, h - 32);
      drawAthlete(c, w * 0.56, h * 0.66, h * 0.5, 'sprint', '#2a1d08');
      text(c, '92', w * 0.2, h * 0.14, FONT.display(h * 0.17), '#2a1d08');
      text(c, 'OVR', w * 0.2, h * 0.235, FONT.mono(h * 0.04), '#2a1d08');
      c.fillStyle = '#2a1d08';
      c.fillRect(40, h * 0.68, w - 80, h * 0.07);
      text(c, 'PLAYER 22', w / 2, h * 0.718, FONT.display(h * 0.062), '#fff2c0');
      [['SPD', 94], ['SHO', 90], ['PAS', 86], ['DRI', 93], ['DEF', 71], ['PHY', 88]].forEach(([a, b], i) => {
        text(c, `${b}`, w * (0.22 + (i % 3) * 0.28), h * (0.815 + Math.floor(i / 3) * 0.085), FONT.display(h * 0.07), '#2a1d08');
        text(c, `${a}`, w * (0.34 + (i % 3) * 0.28), h * (0.815 + Math.floor(i / 3) * 0.085), FONT.mono(h * 0.026), '#5a441a');
      });
    });
    const back = tex(660, 900, (c, w, h) => {
      c.fillStyle = '#f6f0e2';
      c.fillRect(0, 0, w, h);
      c.lineWidth = 6;
      c.strokeStyle = '#2a2622';
      c.strokeRect(16, 16, w - 32, h - 32);
      ['NAME', 'HOME', 'FAMILY', 'FRIENDS', 'SLEEP', 'WORRY', 'JOY', 'PLAY'].forEach((l, i) => {
        text(c, l, w * 0.12, h * (0.1 + i * 0.112), FONT.display(h * 0.07), '#2a2622', 'left');
        c.strokeStyle = '#b9ae9a';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(w * 0.5, h * (0.12 + i * 0.112));
        c.lineTo(w * 0.9, h * (0.12 + i * 0.112));
        c.stroke();
      });
    });
    const edge = std({ color: 0x3b2a0e, metalness: 0.4, roughness: 0.4 });
    this.card.add(mesh(new THREE.BoxGeometry(W + 0.16, H + 0.16, 0.2), edge));
    this.card.add(mesh(new THREE.PlaneGeometry(W, H), std({ map: front, roughness: 0.25, metalness: 0.15, envMapIntensity: 1.1, emissive: 0xffffff, emissiveMap: front, emissiveIntensity: 0.12 }), [0, 0, 0.11], false));
    const b = mesh(new THREE.PlaneGeometry(W, H), std({ map: back, roughness: 0.9 }), [0, 0, -0.11], false);
    b.rotation.y = Math.PI;
    this.card.add(b);
    this.group.add(this.card, mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.5, 28), std({ color: 0x1c1b1a, roughness: 0.4 }), [0, -3.35, 0]), mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.4, 10), edge, [0, -3.0, 0]));
    this.group.position.set(...this.at);
    this.group.rotation.y = 0.5;
  }
  flip(back: boolean) {
    this.want = back ? Math.PI : 0;
  }
  update(dt: number, t: number, reduce: boolean) {
    this.now = ease(this.now, this.want, dt, 3, reduce);
    this.card.rotation.y = this.now + (reduce ? 0 : Math.sin(t * 0.7) * 0.09);
  }
}

export class Installations {
  group = new THREE.Group();
  gates = new Gateways();
  calendar = new Calendar();
  court = new CourtBelow();
  field: Field;
  card = new RatingCard();
  constructor(plan: CityPlan, high: boolean) {
    this.field = new Field(plan.football, high);
    for (const o of [this.gates, this.calendar, this.court, this.field, this.card]) this.group.add(o.group);
  }
  update(dt: number, t: number, reduce: boolean) {
    this.gates.update(dt, t, reduce);
    this.calendar.update(dt, t, reduce);
    this.court.update(dt, t, reduce);
    this.field.update(dt, t, reduce);
    this.card.update(dt, t, reduce);
  }
}

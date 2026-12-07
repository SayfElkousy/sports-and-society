/**
 * The playable city. Owns the renderer, scene, physics, camera and input, and talks to the React
 * interface through a small set of events and commands.
 */
import * as THREE from 'three';
import { buildPlan, CURB_H, type CityPlan, type Exhibit3D } from './layout';
import { addBuilding, addCourts, addGrounds, addHeroes, addItems, addSkyline, addStreets, addWalls, createKit, finalise, type CityKit } from './city';
import { createPost, createRenderer, createScene, skyEnvironment, SUN_OFFSET } from './scene';
import { buildChilos, buildCinema, buildEl, buildKroc, buildSpots, buildStreetLife, type ElLine, type KrocGym, type StreetLife } from './landmarks';
import { Car, Props, StaticWorld, type CarInput, type Body } from './physics';
import { VehicleMesh, BALL_TEX } from './vehicle';
import { PitchPlay } from './stadium';
import { buildBowl, Fans } from './bowl';
import { Installations } from './installations';
import { Sculpture, parkBorder } from './park';
import { People } from './npcs';
import { Crowd } from './crowd';
import { buildPublicArt } from './publicArt';
import { buildCommerce } from './commerce';
import { buildSigns } from './signs';
import { buildPowerStatic, Power } from './power';
import { buildUfcStatic, Ufc } from './ufc';
import { buildOligarchy, Oligarchy } from './oligarchy';
import { loadPhotos } from './photoMurals';
import { aim, TourCam, type Inset, type Shot } from './tourCam';
import { FeedCards } from './feedCards';
import { CityAudio, type SoundZone } from './audio';
import { CanvasAtlas } from './atlas';
import { paintScreen } from './art';
import { P } from './palette';
import type { PlaceId } from '../state/model';

export type Quality = 'low' | 'medium' | 'high';

export interface WorldEvents {
  progress: (p: number, label: string) => void;
  hover: (h: { id: PlaceId; x: number; y: number } | null) => void;
  near: (id: PlaceId | null) => void;
  select: (id: PlaceId) => void;
  action: (a: 'map' | 'escape' | 'help' | 'pro') => void;
  socialStage: (n: number) => void;
  introDone: () => void;
  /** the installation or plaque the car is near (spot content id), or null */
  spot: (spot: string | null) => void;
  /** whether a plaque or station answers when visited or clicked (artworks stay quiet until written about) */
  spotActive?: (spot: string) => boolean;
  openSpot: (spot: string) => void;
}

const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  boost: ['ShiftLeft', 'ShiftRight'],
  brake: ['Space'],
};

const isTyping = (e: Event) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
};

export class World {
  plan: CityPlan = buildPlan();
  renderer!: THREE.WebGLRenderer;
  scene!: THREE.Scene;
  camera = new THREE.PerspectiveCamera(42, 1, 0.5, 1200);
  private sun!: THREE.DirectionalLight;
  private statics!: StaticWorld;
  car = new Car();
  private vehicle!: VehicleMesh;
  private props!: Props;
  private propMeshes: THREE.Object3D[] = [];
  private pitch!: PitchPlay;
  private sculpture!: Sculpture;
  private post!: ReturnType<typeof createPost>;
  private kroc!: KrocGym;
  private el!: ElLine;
  private life!: StreetLife;
  private spotBoxes: THREE.Mesh[] = [];
  private nearSpot: string | null = null;
  private inGym = false;
  private gymWallH: number[] = [];
  private gymLight = new THREE.PointLight(0xfff0d8, 0, 44, 1.1);
  private people!: People;
  private crowd!: Crowd;
  private tickers: THREE.Texture[] = [];
  private audio = new CityAudio();
  private screens!: { atlas: CanvasAtlas; keys: string[]; mesh: THREE.Mesh };
  private pickBoxes: THREE.Mesh[] = [];
  private highlight!: THREE.LineSegments;
  private destMarker!: THREE.Mesh;
  private raycaster = new THREE.Raycaster();
  private ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -CURB_H);

  private keys = new Set<string>();
  private touch = { x: 0, y: 0, boost: false, brake: false };
  private inputEnabled = true;
  private autopilot: { x: number; z: number; stuck: number } | null = null;
  private running = false;
  private disposed = false;
  private last = 0;
  private acc = 0;
  private frame = 0;
  private time = 0;

  // camera rig
  private camYaw = Math.PI;
  private camPitch = 0.235;
  private effPitch = 0.235;
  private camDist = 23;
  private effDist = 22;
  private camTarget = new THREE.Vector3();
  private lookAt = new THREE.Vector3();
  private lastDrag = -10;
  private dragging: { x: number; y: number; moved: boolean; id: number } | null = null;
  private pinch: { d: number } | null = null;
  private mode: 'intro' | 'follow' | 'focus' | 'tour' = 'follow';
  private tour = new TourCam();
  private tourCar: { x: number; z: number; heading: number; yaw: number; pitch: number; dist: number } | null = null;
  private tourBall = false;
  private tourBusy = false;
  private feed!: FeedCards;
  private fans: Fans[] = [];
  /** the exhibits' working parts */
  works!: Installations;
  power!: Power;
  ufc!: Ufc;
  oligarchy!: Oligarchy;
  private listen = new THREE.Vector3();
  private intro = { t: 0, dur: 8 };
  private focus = { from: new THREE.Vector3(), fromT: new THREE.Vector3(), to: new THREE.Vector3(), toT: new THREE.Vector3(), t: 0, dur: 1.2, back: false };
  private shake = 0;

  private hoverId: PlaceId | null = null;
  private lastHoverKey = '';
  private nearId: PlaceId | null = null;
  private socialStage = 0;
  private reduce = false;
  private dprCap = 1;
  private dpr = 1;
  private frameTimes: number[] = [];
  stats = { fps: 0, calls: 0, triangles: 0, dpr: 1 };

  constructor(
    private canvas: HTMLCanvasElement,
    readonly quality: Quality,
    private ev: WorldEvents,
  ) {}

  /* ------------------------------------------------------------------ build */

  async build() {
    const step = async (p: number, label: string) => {
      this.ev.progress(p, label);
      await new Promise((r) => setTimeout(r, 0));
    };
    await step(0.02, 'Loading typefaces');
    await Promise.all(
      ['800 20px "Barlow Condensed"', '600 20px "Barlow Condensed"', '400 20px "Source Serif 4"', 'italic 400 20px "Source Serif 4"', '700 20px "Space Grotesk"', '600 20px "Inter"', '700 20px "Inter"'].map((f) =>
        document.fonts.load(f).catch(() => null),
      ),
    );
    await step(0.05, 'Pasting up the photographs');
    await loadPhotos();
    await step(0.08, 'Starting the renderer');
    this.renderer = createRenderer(this.canvas, this.quality);
    const s = createScene(this.quality);
    this.scene = s.scene;
    this.sun = s.sun;
    if (this.quality !== 'low') this.scene.environment = skyEnvironment(this.renderer);
    this.dprCap = this.quality === 'high' ? 1.4 : this.quality === 'medium' ? 1.25 : 1;
    this.dpr = Math.min(this.dprCap, window.devicePixelRatio || 1);
    if (this.quality === 'low') this.dpr = Math.min(this.dpr, 0.9);

    await step(0.14, 'Painting brick, plaster and signs');
    const k: CityKit = createKit(this.quality);
    const plan = this.plan;

    await step(0.22, 'Laying streets and sidewalks');
    addStreets(k, plan);

    const groups = new Map<string, typeof plan.buildings>();
    for (const b of plan.buildings) {
      const key = b.id.split('-')[0];
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(b);
    }
    const names: Record<string, string> = { c: 'Chilo’s Square', n: 'the Tech Block', ne: 'Kroc Gym and the health district', e: 'the Market', w: 'Iverson Lane', s: 'the Sports Media District', nw: 'the Playground', se: 'the Stadium', sw: 'Activism Plaza', out: 'the skyline' };
    let gi = 0;
    for (const [key, list] of groups) {
      await step(0.26 + (gi++ / groups.size) * 0.42, `Building ${names[key] ?? 'the neighbourhood'}`);
      for (const b of list) addBuilding(k, b);
    }
    await step(0.66, 'Opening Chilo’s, Kroc Gym and the Palace');
    addSkyline(k, plan.skyline);
    buildChilos(k, plan);
    this.kroc = buildKroc(k, plan);
    const ufcStatic = buildUfcStatic(k, plan);
    this.gymWallH = this.kroc.wallRects.map((r) => r.h ?? 11);
    buildCinema(k, plan);
    this.el = buildEl(k, plan);
    await step(0.7, 'Painting courts and hanging fences');
    addCourts(k, plan);
    addGrounds(k, plan);
    addWalls(k, plan);
    addHeroes(k, plan.heroes);
    await step(0.75, 'Placing signals, hydrants, trees and subway stairs');
    addItems(k, plan);
    buildSpots(k, plan);
    buildPublicArt(k, plan);
    buildCommerce(k, plan);
    buildSigns(k, plan);
    const powerStatic = buildPowerStatic(k, plan);
    const oligStatic = buildOligarchy(k, plan);
    await step(0.8, 'Raising the stadium');
    const soccerSeats = buildBowl(k, plan.stadium, 'soccer');
    await step(0.82, 'Raising the football stadium');
    const footballSeats = buildBowl(k, plan.football, 'football');
    parkBorder(k, plan.park, plan.sculpture);
    this.sculpture = new Sculpture(k, plan.sculpture);
    await step(0.85, 'Merging the city');
    const city = finalise(k, this.quality);
    this.life = buildStreetLife(k);
    this.tickers = k.anim.tickers;
    this.scene.add(city, this.sculpture.group, this.kroc.upper, this.el.deck, this.el.train, this.life.group);
    this.post = createPost(this.renderer, this.scene, this.camera, this.quality);
    this.renderer.info.autoReset = false;

    await step(0.88, 'Preparing the car and the ball physics');
    this.statics = new StaticWorld(k.rects, k.circles, k.plinths, plan.ramps);
    // the gym's own light, on only while the roof is off
    this.gymLight.position.set(plan.kroc.x, 8.4, plan.kroc.z);
    this.scene.add(this.gymLight);
    this.addRamps();
    this.vehicle = new VehicleMesh(this.quality !== 'low', this.quality);
    this.scene.add(this.vehicle.root, this.vehicle.shadow);
    this.car.place(plan.spawn.x, plan.spawn.z, plan.spawn.heading, this.statics);
    this.props = new Props(plan, this.statics);
    this.buildPropMeshes();
    const bm = new THREE.MeshLambertMaterial({ map: BALL_TEX.basket() });
    this.pitch = new PitchPlay(plan.stadium, new THREE.MeshLambertMaterial({ map: BALL_TEX.soccer() }));
    this.scene.add(this.pitch.group);
    const hoops = this.hoopRims();
    this.people = new People(plan.npcs, this.quality === 'low' ? 10 : plan.npcs.length, bm, hoops);
    this.scene.add(this.people.group);
    this.crowd = new Crowd(plan.crowd, this.quality === 'low' ? 60 : plan.crowd.length, this.quality === 'high');
    this.scene.add(this.crowd.group);
    const full = this.quality === 'high' ? 1 : this.quality === 'medium' ? 0.6 : 0.16;
    this.fans = [new Fans(soccerSeats, 0.9 * full, 1), new Fans(footballSeats, 0.82 * full, 2)];
    for (const f of this.fans) this.scene.add(f.group);
    this.works = new Installations(plan, this.quality === 'high');
    this.scene.add(this.works.group);
    this.power = new Power(powerStatic, this.quality);
    this.scene.add(this.power.group);
    this.ufc = new Ufc(ufcStatic);
    this.scene.add(this.ufc.group);
    this.oligarchy = new Oligarchy(oligStatic);
    this.scene.add(this.oligarchy.group);
    this.buildScreens();
    this.feed = new FeedCards();
    this.scene.add(this.feed.group);
    this.buildPickers();

    await step(0.95, 'Compiling shaders');
    this.resize();
    this.camTarget.set(this.car.x, this.car.y + 2.2, this.car.z);
    this.camYaw = this.car.heading + Math.PI;
    this.placeFollowCamera(1);
    // upload every painted texture before the first frame, so it neither stalls nor rebinds mid-draw
    this.scene.traverse((o) => {
      const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (mat && !Array.isArray(mat)) for (const t of [mat.map, mat.normalMap, mat.emissiveMap]) if (t) this.renderer.initTexture(t);
    });
    this.renderer.compile(this.scene, this.camera);
    // warm up once without the shadow pass, so every program starts with clean texture bindings
    this.renderer.shadowMap.autoUpdate = false;
    this.post.render();
    this.renderer.shadowMap.autoUpdate = true;
    this.post.render();
    await step(1, 'Ready');
    // a world replaced while it was still building must not go on hearing the keyboard
    if (!this.disposed) this.attach();
  }

  private addRamps() {
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: false });
    for (const r of this.plan.ramps) {
      const shape = new THREE.Shape();
      shape.moveTo(-r.len / 2, 0);
      shape.lineTo(r.len / 2, r.h);
      shape.lineTo(r.len / 2, 0);
      shape.closePath();
      const g = new THREE.ExtrudeGeometry(shape, { depth: r.wid, bevelEnabled: false });
      g.translate(0, 0, -r.wid / 2);
      g.rotateY(-Math.PI / 2);
      const m = new THREE.Mesh(g, mat.clone());
      (m.material as THREE.MeshLambertMaterial).color.setHex(P.mustard);
      m.position.set(r.x, 0.0, r.z);
      m.rotation.y = r.rot;
      m.castShadow = m.receiveShadow = this.quality !== 'low';
      this.scene.add(m);
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0x2a2018, transparent: true, opacity: 0.6 }));
      edges.position.copy(m.position);
      edges.rotation.copy(m.rotation);
      this.scene.add(edges);
      // painted chevrons
      for (let i = 0; i < 3; i++) {
        const c = new THREE.Mesh(new THREE.PlaneGeometry(r.wid * 0.7, 0.25), new THREE.MeshBasicMaterial({ color: P.charcoal }));
        const u = (i + 1) / 4;
        const local = new THREE.Vector3(0, r.h * u + 0.02, -r.len / 2 + r.len * u);
        c.position.copy(local.applyAxisAngle(new THREE.Vector3(0, 1, 0), r.rot)).add(new THREE.Vector3(r.x, 0, r.z));
        c.rotation.set(-Math.PI / 2 + Math.atan2(r.h, r.len), r.rot, 0, 'YXZ');
        this.scene.add(c);
      }
    }
  }

  private buildPropMeshes() {
    const bb = new THREE.MeshLambertMaterial({ map: BALL_TEX.basket() });
    const sb = new THREE.MeshLambertMaterial({ map: BALL_TEX.soccer() });
    const coneMat = new THREE.MeshLambertMaterial({ color: 0xe07a2e });
    const white = new THREE.MeshLambertMaterial({ color: 0xf4efe4 });
    const wood = new THREE.MeshLambertMaterial({ color: 0xb48a5e });
    const board = new THREE.MeshLambertMaterial({ color: P.forest });
    for (const b of this.props.bodies) {
      let o: THREE.Object3D;
      if (b.kind === 'basketball') o = new THREE.Mesh(new THREE.SphereGeometry(b.r, 18, 14), bb);
      else if (b.kind === 'soccer') o = new THREE.Mesh(new THREE.SphereGeometry(b.r, 18, 14), sb);
      else if (b.kind === 'cone') {
        const g = new THREE.Group();
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 14), coneMat);
        c.position.y = 0.4;
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.12, 14), white);
        band.position.y = 0.42;
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.06, 0.6), coneMat);
        foot.position.y = 0.03;
        g.add(c, band, foot);
        o = g;
      } else if (b.kind === 'crate') {
        o = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.95), wood);
        const e = new THREE.LineSegments(new THREE.EdgesGeometry((o as THREE.Mesh).geometry), new THREE.LineBasicMaterial({ color: 0x2a2018 }));
        o.add(e);
      } else {
        // A-frame sandwich board: "COURT OPEN"
        const g = new THREE.Group();
        for (const s of [-1, 1]) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.1, 0.04), board);
          p.position.set(0, 0.55, s * 0.18);
          p.rotation.x = s * 0.18;
          g.add(p);
        }
        o = g;
      }
      o.traverse((x) => ((x as THREE.Mesh).castShadow = this.quality !== 'low'));
      this.propMeshes.push(o);
      this.scene.add(o);
    }
  }

  private syncProps() {
    this.props.bodies.forEach((b: Body, i) => {
      const o = this.propMeshes[i];
      if (b.kind === 'basketball' || b.kind === 'soccer') {
        o.position.set(b.x, b.y + b.r, b.z);
        o.quaternion.copy(b.q);
      } else if (b.kind === 'cone') {
        o.position.set(b.x, b.y, b.z);
        const ang = b.tip * (Math.PI / 2) * 0.92;
        o.rotation.set(Math.cos(b.tipDir) * ang, 0, -Math.sin(b.tipDir) * ang, 'XYZ');
        if (b.tip > 0) o.position.y = b.y + Math.sin(ang) * 0.25;
      } else if (b.kind === 'crate') {
        o.position.set(b.x, b.y + 0.375, b.z);
        o.rotation.y = b.yaw;
      } else {
        o.position.set(b.x, b.y, b.z);
        o.rotation.set(b.wobble * 0.4, b.yaw, 0);
      }
    });
  }

  private hoopRims() {
    const out: THREE.Vector3[] = [];
    for (const c of this.plan.courts) {
      if (c.kind !== 'basketball' && c.kind !== 'half') continue;
      const m = new THREE.Matrix4().makeRotationY(c.rot).setPosition(c.x, 0, c.z);
      out.push(new THREE.Vector3(-c.w / 2 + 1.08, 3.02, 0).applyMatrix4(m));
      if (c.kind === 'basketball') out.push(new THREE.Vector3(c.w / 2 - 1.08, 3.02, 0).applyMatrix4(m));
    }
    return out;
  }

  private buildScreens() {
    const atlas = new CanvasAtlas(1024, '#2a2c2d');
    const gb: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    const keys: string[] = [];
    this.plan.screens.forEach((s, i) => {
      const key = `screen-${i}`;
      keys.push(key);
      const uv = atlas.add(key, 320, Math.round((320 * s.h) / s.w), paintScreen(s.content, false, i));
      const m = new THREE.Matrix4().makeRotationY(s.rot).setPosition(s.x, s.y + CURB_H, s.z);
      const base = gb.length / 3;
      for (const [x, y] of [[-s.w / 2, -s.h / 2], [s.w / 2, -s.h / 2], [s.w / 2, s.h / 2], [-s.w / 2, s.h / 2]]) {
        const v = new THREE.Vector3(x, y, 0.04).applyMatrix4(m);
        gb.push(v.x, v.y, v.z);
      }
      uvs.push(uv.u0, uv.v0, uv.u1, uv.v0, uv.u1, uv.v1, uv.u0, uv.v1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      // a dark bezel with thickness
      const bez = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.25, s.h + 0.25, 0.12), new THREE.MeshLambertMaterial({ color: 0x232220 }));
      bez.applyMatrix4(m);
      this.scene.add(bez);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(gb, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: atlas.texture, toneMapped: false }));
    this.scene.add(mesh);
    this.screens = { atlas, keys, mesh };
  }

  private setSocialStage(n: number) {
    if (n <= this.socialStage) return;
    this.paintSocial(n);
    this.audio.blip(1700, 0.08);
    this.ev.socialStage(n);
  }

  private paintSocial(n: number) {
    const was = this.socialStage;
    this.socialStage = n;
    this.feed.setStage(n);
    this.plan.screens.forEach((s, i) => {
      if (s.stage <= n !== s.stage <= was) this.screens.atlas.redraw(this.screens.keys[i], paintScreen(s.content, s.stage <= n, i));
    });
  }

  private buildPickers() {
    const mat = new THREE.MeshBasicMaterial({ visible: false });
    // only the exhibits answer the mouse; landmarks (n = 0) are just city
    for (const e of this.plan.exhibits) {
      if (!e.n) continue;
      const b = new THREE.Mesh(new THREE.BoxGeometry(e.box.w, e.box.h, e.box.d), mat);
      b.position.set(e.box.x, e.box.h / 2 + CURB_H, e.box.z);
      b.userData.id = e.id;
      this.pickBoxes.push(b);
      this.scene.add(b);
    }
    for (const sp of this.plan.spots) {
      if (!sp.spot || sp.r <= 0 || !this.spotOn(sp.spot)) continue;
      const b = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3, 2.2), mat);
      b.position.set(sp.x, 1.5 + CURB_H, sp.z);
      b.userData.spot = sp.spot;
      this.spotBoxes.push(b);
      this.scene.add(b);
    }
    this.highlight = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: P.mustard, transparent: true, opacity: 0.95, depthTest: false }));
    this.highlight.renderOrder = 10;
    this.highlight.visible = false;
    this.scene.add(this.highlight);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.0, 28), new THREE.MeshBasicMaterial({ color: P.mustard, transparent: true, opacity: 0.9, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    this.destMarker = ring;
    this.scene.add(ring);
  }

  /* ------------------------------------------------------------------ input */

  private onKeyDown = (e: KeyboardEvent) => {
    // Presentation Mode listens for its own keys; the car hears none of them
    if (isTyping(e) || this.mode === 'tour') return;
    if (e.code === 'Escape') return this.ev.action('escape');
    if (!this.running) return;
    if (e.code === 'KeyM') return this.ev.action('map');
    if (e.code === 'KeyP' && this.inputEnabled && this.mode === 'follow') return this.ev.action('pro');
    if (e.code === 'KeyH' || e.code === 'Slash') return this.ev.action('help');
    if (this.mode === 'intro' && (e.code === 'Enter' || e.code === 'Space' || Object.values(KEYS).flat().includes(e.code))) {
      this.skipIntro();
      return;
    }
    if (!this.inputEnabled) return;
    if (e.code === 'KeyE' || e.code === 'Enter') {
      if (this.nearId) this.ev.select(this.nearId);
      else if (this.nearSpot) this.ev.openSpot(this.nearSpot);
      return;
    }
    if (e.code === 'KeyR') return this.respawn();
    if (Object.values(KEYS).flat().includes(e.code)) {
      this.keys.add(e.code);
      this.autopilot = null;
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    }
  };
  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.code);
  private onBlur = () => this.keys.clear();

  private onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch' && this.dragging) {
      // second finger: pinch
      const d = Math.hypot(e.clientX - this.dragging.x, e.clientY - this.dragging.y);
      this.pinch = { d };
      return;
    }
    this.dragging = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
  };
  private onPointerMove = (e: PointerEvent) => {
    if (this.dragging && e.pointerId === this.dragging.id) {
      const dx = e.clientX - this.dragging.x;
      const dy = e.clientY - this.dragging.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) this.dragging.moved = true;
      if (this.dragging.moved && !this.pinch && this.mode === 'tour') this.tour.look(dx * 0.0022, dy * 0.0018);
      else if (this.dragging.moved && !this.pinch) {
        this.camYaw -= dx * 0.006;
        this.camPitch = Math.min(1.3, Math.max(0.12, this.camPitch + dy * 0.004));
        this.lastDrag = this.time;
      }
      this.dragging.x = e.clientX;
      this.dragging.y = e.clientY;
    } else if (this.pinch && e.pointerType === 'touch') {
      // approximate pinch with the moving finger's distance to the first
      const d = Math.hypot(e.clientX - (this.dragging?.x ?? 0), e.clientY - (this.dragging?.y ?? 0));
      this.camDist = Math.min(48, Math.max(10, this.camDist * (this.pinch.d / Math.max(1, d))));
      this.pinch.d = d;
    }
    if (e.pointerType === 'mouse' && !this.dragging?.moved) this.pick(e.clientX, e.clientY);
  };
  private onPointerUp = (e: PointerEvent) => {
    if (this.pinch && e.pointerType === 'touch') {
      this.pinch = null;
      return;
    }
    const d = this.dragging;
    this.dragging = null;
    if (!d || d.moved || !this.running || !this.inputEnabled || this.mode === 'intro') return;
    const id = this.pick(e.clientX, e.clientY);
    if (id) {
      this.ev.select(id);
      return;
    }
    const sp = this.pickSpot(e.clientX, e.clientY);
    if (sp) {
      this.ev.openSpot(sp);
      return;
    }
    // tap / click the street: drive there
    const p = this.groundPoint(e.clientX, e.clientY);
    if (p) {
      this.autopilot = { x: p.x, z: p.z, stuck: 0 };
      this.destMarker.position.set(p.x, this.statics.height(p.x, p.z) + 0.03, p.z);
      this.destMarker.visible = true;
    }
  };
  private onWheel = (e: WheelEvent) => {
    if (!this.running) return;
    e.preventDefault();
    if (this.mode === 'tour') return;
    this.camDist = Math.min(48, Math.max(9, this.camDist * (1 + e.deltaY * 0.0012)));
  };
  private onResize = () => this.resize();
  private onVisibility = () => {
    if (document.hidden) this.keys.clear();
    this.last = performance.now();
  };

  private attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
  }

  dispose() {
    this.disposed = true;
    this.running = false;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.renderer?.dispose();
  }

  private ndc(cx: number, cy: number) {
    const r = this.canvas.getBoundingClientRect();
    return new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  }

  private spotOn(id: string) {
    return this.ev.spotActive ? this.ev.spotActive(id) : true;
  }

  private pick(cx: number, cy: number): PlaceId | null {
    if (!this.running || this.mode !== 'follow') return null;
    this.raycaster.setFromCamera(this.ndc(cx, cy), this.camera);
    const hit = this.raycaster.intersectObjects(this.pickBoxes, false)[0];
    const id = (hit?.object.userData.id as PlaceId) ?? null;
    if (id !== this.hoverId) {
      this.hoverId = id;
      this.canvas.style.cursor = id ? 'pointer' : 'grab';
    }
    return id;
  }

  private pickSpot(cx: number, cy: number): string | null {
    if (!this.running || this.mode !== 'follow') return null;
    this.raycaster.setFromCamera(this.ndc(cx, cy), this.camera);
    const hit = this.raycaster.intersectObjects(this.spotBoxes, false)[0];
    if (!hit || hit.distance > 70) return null;
    return (hit.object.userData.spot as string) ?? null;
  }

  private groundPoint(cx: number, cy: number) {
    this.raycaster.setFromCamera(this.ndc(cx, cy), this.camera);
    const p = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.ground, p) ? p : null;
  }

  /* ------------------------------------------------------------------ commands */

  start(withIntro: boolean, reduce: boolean) {
    this.reduce = reduce;
    this.mode = withIntro && !reduce ? 'intro' : 'follow';
    this.intro.t = 0;
    this.running = true;
    this.last = performance.now();
    if (this.mode === 'follow') this.ev.introDone();
    requestAnimationFrame(this.loop);
  }
  skipIntro() {
    if (this.mode !== 'intro') return;
    this.mode = 'follow';
    this.placeFollowCamera(1);
    this.ev.introDone();
  }
  setInputEnabled(on: boolean) {
    this.inputEnabled = on;
    if (!on) {
      this.keys.clear();
      this.autopilot = null;
      // called before the city has finished building when the site opens on a link (#/exhibit/..., #/map...)
      if (this.destMarker) this.destMarker.visible = false;
    }
  }
  setTouch(t: Partial<{ x: number; y: number; boost: boolean; brake: boolean }>) {
    Object.assign(this.touch, t);
    if (t.x || t.y) this.autopilot = null;
  }
  setReducedMotion(r: boolean) {
    this.reduce = r;
  }
  setSound(on: boolean) {
    this.audio.setEnabled(on);
  }
  setHumanReveal(n: number) {
    this.sculpture?.setRevealed(n);
  }
  zoom(f: number) {
    this.camDist = Math.min(48, Math.max(9, this.camDist * f));
  }
  respawn() {
    const near = this.plan.exhibits.reduce<{ e: Exhibit3D | null; d: number }>(
      (a, e) => {
        const d = Math.hypot(e.stop.x - this.car.x, e.stop.z - this.car.z);
        return d < a.d ? { e, d } : a;
      },
      { e: null, d: Math.hypot(this.plan.spawn.x - this.car.x, this.plan.spawn.z - this.car.z) },
    );
    if (near.e) this.car.place(near.e.stop.x, near.e.stop.z, near.e.stop.heading, this.statics);
    else this.car.place(this.plan.spawn.x, this.plan.spawn.z, this.plan.spawn.heading, this.statics);
    this.props.reset(this.statics);
    this.camYaw = this.car.heading + Math.PI;
    this.autopilot = null;
    this.destMarker.visible = false;
  }
  /** Map / menu travel: put the car in front of an exhibit. */
  travelTo(id: PlaceId) {
    const e = this.plan.exhibits.find((x) => x.id === id);
    if (!e) return;
    this.car.place(e.stop.x, e.stop.z, e.stop.heading, this.statics);
    // frame the exhibit: the camera sits on the far side of the car from the building
    this.camYaw = Math.atan2(e.view.px - e.view.tx, e.view.pz - e.view.tz);
    this.lastDrag = this.time;
    this.camTarget.set(this.car.x, this.car.y + 2.2, this.car.z);
    this.autopilot = null;
    this.destMarker.visible = false;
    if (this.mode !== 'focus') this.placeFollowCamera(1);
  }
  /** Subway / map travel to a landmark (Chilo's, Kroc Gym, the playground...). */
  travelToLandmark(id: string) {
    const l = this.plan.landmarks.find((x) => x.id === id);
    if (!l) return;
    this.car.place(l.stop.x, l.stop.z, l.stop.heading, this.statics);
    this.camYaw = l.stop.heading + Math.PI;
    this.camTarget.set(this.car.x, this.car.y + 2.2, this.car.z);
    this.autopilot = null;
    this.destMarker.visible = false;
    if (this.mode !== 'focus') this.placeFollowCamera(1);
  }
  /** Frame an exhibit with a deliberate camera composition. */
  focusOn(id: PlaceId) {
    const e = this.plan.exhibits.find((x) => x.id === id);
    if (!e) return;
    this.focus.from.copy(this.camera.position);
    this.focus.fromT.copy(this.camTarget);
    this.focus.to.set(e.view.px, e.view.py, e.view.pz);
    this.focus.toT.set(e.view.tx, e.view.ty, e.view.tz);
    this.focus.t = this.reduce ? this.focus.dur : 0;
    this.focus.back = false;
    this.mode = 'focus';
    this.setHighlight(id);
  }
  releaseFocus() {
    if (this.mode !== 'focus') return;
    this.mode = 'follow';
    this.setHighlight(null);
  }
  /* ---- Presentation Mode: the same city, without the car ---- */

  /** Hand the camera to the tour. The car keeps its place and its view. */
  enterTour() {
    if (this.mode === 'tour') return;
    if (this.mode === 'intro') this.skipIntro();
    const c = this.car;
    this.tourCar = { x: c.x, z: c.z, heading: c.heading, yaw: this.camYaw, pitch: this.camPitch, dist: this.camDist };
    this.setInputEnabled(false);
    this.setHighlight(null);
    this.tour.from(this.camera);
    this.tour.inGym = this.inGym;
    this.tourBall = false;
    this.mode = 'tour';
    this.canvas.style.cursor = 'grab';
  }
  private shotPose(s: Shot) {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const v = w < h && s.tall ? { ...s, ...s.tall } : s;
    const p = new THREE.Vector3(...v.p);
    return { p, ...aim(p, new THREE.Vector3(...v.t)), fov: v.fov ?? 47, inGym: s.inGym };
  }
  flyTo(s: Shot, instant: boolean, done?: () => void) {
    if (this.mode !== 'tour') return;
    this.tourBall = false;
    this.tour.fly(this.shotPose(s), { instant, solid: (x, y, z) => this.statics.solidAt(x, y, z), done });
  }
  setTourInset(i: Inset, instant = false) {
    this.tour.setInset(i, instant);
  }
  /** The stadium demonstration: the camera keeps up with the ball. */
  followBall() {
    if (this.mode === 'tour') this.tourBall = true;
  }
  /** Give the camera back to the car, where it was, or at a new place the visitor chose. */
  exitTour(instant: boolean, done?: () => void, drive?: { x: number; z: number; heading: number }) {
    if (this.mode !== 'tour' || this.tourBusy) return;
    const was = this.tourCar!;
    this.tourBall = false;
    if (drive) {
      this.car.place(drive.x, drive.z, drive.heading, this.statics);
      this.camYaw = drive.heading + Math.PI;
    } else {
      this.car.place(was.x, was.z, was.heading, this.statics);
      this.camYaw = was.yaw;
    }
    this.camPitch = was.pitch;
    this.camDist = was.dist;
    this.tour.setInset({ left: 0, right: 0, top: 0, bottom: 0 }, instant);
    // compose the driving camera once, to know where the flight home ends
    const keep = this.camera.position.clone();
    this.camTarget.set(this.car.x, this.car.y + 2.2, this.car.z);
    const roofOff = this.inGym;
    this.inGym = this.carInGym();
    for (let i = 0; i < 10; i++) this.placeFollowCamera(1);
    const end = { p: this.camera.position.clone(), ...aim(this.camera.position, this.lookAt), fov: this.followFov(), inGym: this.inGym };
    this.inGym = roofOff;
    this.camera.position.copy(keep);
    const finish = () => {
      this.tourBusy = false;
      this.mode = 'follow';
      this.camera.clearViewOffset();
      this.camera.fov = this.followFov();
      this.camera.updateProjectionMatrix();
      this.lastDrag = this.time;
      this.camTarget.set(this.car.x, this.car.y + 2.2, this.car.z);
      this.placeFollowCamera(1);
      if (this.nearId) this.setHighlight(this.nearId);
      done?.();
    };
    this.tourBusy = true;
    this.tour.fly(end, { instant, solid: (x, y, z) => this.statics.solidAt(x, y, z), done: finish });
  }
  get runner(): [number, number, number] {
    const p = this.pitch.runPos;
    return [p.x, p.y + 1.6, p.z];
  }
  /** Where a point in the city falls on the screen (for labels pinned to the city). */
  project(p: [number, number, number]) {
    const v = new THREE.Vector3(...p).project(this.camera);
    if (v.z > 1) return null;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
  }
  get touring() {
    return this.mode === 'tour';
  }
  get tourFlying() {
    return this.tour.flying;
  }
  /** The Social Media Block's sequence, run by hand from a presentation (0 clears it). */
  spreadTo(n: number) {
    this.paintSocial(n);
    if (n) this.audio.blip(1700, 0.08);
  }
  get socialAt() {
    return this.socialStage;
  }
  exhibitScreenPos(id: PlaceId) {
    const e = this.plan.exhibits.find((x) => x.id === id);
    if (!e) return null;
    const v = new THREE.Vector3(e.box.x, e.box.h + CURB_H + 1, e.box.z).project(this.camera);
    if (v.z > 1) return null;
    const r = this.canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
  }
  /** How close the car is to each neighbourhood's sound (0..1). */
  private zones() {
    const out: Partial<Record<SoundZone, number>> = {};
    const at = this.mode === 'tour' ? this.listen : this.car;
    for (const z of this.plan.zones) {
      const v = Math.max(0, 1 - Math.hypot(z.x - at.x, z.z - at.z) / (z.r * 1.8));
      out[z.id] = Math.max(out[z.id] ?? 0, v);
    }
    return out;
  }
  /** A text description of what the visitor would hear here (sound captions). */
  ambientLabel(): string | null {
    const z = this.zones();
    const best = (Object.entries(z) as [SoundZone, number][]).sort((a, b) => b[1] - a[1])[0];
    const labels: Record<SoundZone, string> = {
      court: 'basketballs bouncing, sneakers squeaking',
      stadium: 'crowd noise from the stadium',
      gym: 'weight plates clanking, low music',
      chilos: 'conversation and a bass line from Chilo’s',
      tech: 'soft interface beeps',
      park: 'wind in the trees',
      playground: 'balls, voices, a distant cheer',
      social: 'notification chimes',
    };
    if (best && best[1] > 0.25) return labels[best[0]];
    if (this.car.speed() > 2) return 'electric motor hum, city traffic';
    return 'city traffic';
  }

  getPlayer() {
    return { x: this.car.x, z: this.car.z, heading: this.car.heading, yaw: this.camYaw };
  }

  private setHighlight(id: PlaceId | null) {
    const e = id ? this.plan.exhibits.find((x) => x.id === id) : null;
    this.highlight.visible = !!e;
    if (e) {
      this.highlight.position.set(e.box.x, e.box.h / 2 + CURB_H, e.box.z);
      this.highlight.scale.set(e.box.w + 0.6, e.box.h + 0.6, e.box.d + 0.6);
    }
  }

  /* ------------------------------------------------------------------ loop */

  private resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.post?.setSize(w, h, this.dpr);
    this.camera.aspect = w / h;
    this.camera.fov = this.followFov();
    this.camera.updateProjectionMatrix();
  }
  // phones in portrait see more of the city from higher up
  private followFov() {
    return (this.canvas.clientWidth || window.innerWidth) < (this.canvas.clientHeight || window.innerHeight) ? 58 : 47;
  }
  private carInGym() {
    const gi = this.kroc.interior;
    return this.car.x > gi.x0 && this.car.x < gi.x1 && this.car.z > gi.z0 && this.car.z < gi.z1;
  }

  private input(): CarInput {
    const k = (names: string[]) => names.some((n) => this.keys.has(n));
    let throttle = (k(KEYS.up) ? 1 : 0) - (k(KEYS.down) ? 1 : 0);
    let steer = (k(KEYS.right) ? 1 : 0) - (k(KEYS.left) ? 1 : 0);
    let boost = k(KEYS.boost) || this.touch.boost;
    let brake = k(KEYS.brake) || this.touch.brake;
    // touch joystick
    if (this.touch.x || this.touch.y) {
      throttle = -this.touch.y;
      steer = this.touch.x;
    }
    // gamepad
    const pads = navigator.getGamepads?.() ?? [];
    for (const gp of pads) {
      if (!gp) continue;
      const sx = Math.abs(gp.axes[0]) > 0.15 ? gp.axes[0] : 0;
      const rt = gp.buttons[7]?.value ?? 0;
      const lt = gp.buttons[6]?.value ?? 0;
      if (sx || rt || lt) {
        steer = sx;
        throttle = rt - lt;
        this.autopilot = null;
      }
      if (gp.buttons[0]?.pressed && this.inputEnabled) {
        if (this.nearId) this.ev.select(this.nearId);
        else if (this.nearSpot) this.ev.openSpot(this.nearSpot);
      }
      boost = boost || !!gp.buttons[5]?.pressed;
      brake = brake || !!gp.buttons[1]?.pressed;
      const rx = Math.abs(gp.axes[2] ?? 0) > 0.15 ? gp.axes[2] : 0;
      if (rx) {
        this.camYaw -= rx * 0.04;
        this.lastDrag = this.time;
      }
    }
    if (this.autopilot && !throttle && !steer) {
      const a = this.autopilot;
      const dx = a.x - this.car.x;
      const dz = a.z - this.car.z;
      const d = Math.hypot(dx, dz);
      if (d < 2.8) {
        this.autopilot = null;
        this.destMarker.visible = false;
        brake = true;
      } else {
        const want = Math.atan2(dx, dz);
        let diff = want - this.car.heading;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        steer = Math.max(-1, Math.min(1, -diff * 2.2));
        throttle = Math.abs(diff) > 2.2 ? -0.6 : d < 10 ? 0.5 : 0.85;
        if (this.car.speed() < 0.6) a.stuck += 1 / 60;
        else a.stuck = 0;
        if (a.stuck > 3) {
          this.autopilot = null;
          this.destMarker.visible = false;
        }
      }
    }
    if (!this.inputEnabled || this.mode !== 'follow') return { throttle: 0, steer: 0, boost: false, brake: true };
    return { throttle, steer, boost, brake };
  }

  private loop = (now: number) => {
    if (!this.running) return;
    requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.time += dt;
    // fixed-step physics
    this.acc += dt;
    const h = 1 / 120;
    const inp = this.input();
    let impact: ReturnType<Props['step']> = null;
    while (this.acc >= h) {
      this.car.step(h, inp, this.statics);
      const hit = this.props.step(h, this.car, this.statics);
      if (hit && (!impact || hit.strength > impact.strength)) impact = hit;
      this.acc -= h;
    }
    if (impact) this.audio.thud(impact.strength / 6, impact.kind);
    if (this.car.lastImpact > 0.15) {
      this.audio.thud(this.car.lastImpact * 2, 'car');
      this.shake = Math.max(this.shake, this.car.lastImpact * 0.35);
    }
    this.car.lastImpact = 0;
    if (Math.abs(this.car.x) > 140 || Math.abs(this.car.z) > 140 || this.car.y < -5) this.respawn();

    const fwd = this.car.vx * Math.sin(this.car.heading) + this.car.vz * Math.cos(this.car.heading);
    this.vehicle.update(Object.assign(this.car, { reversing: fwd < -0.3 }), inp.brake || (inp.throttle < 0 && fwd > 0.3), this.statics.height(this.car.x, this.car.z));
    this.syncProps();
    this.pitch.update(this.time);
    this.sculpture.update(dt, this.time, this.reduce);
    this.people.update(dt, this.reduce);
    if (!this.reduce) for (const t of this.tickers) t.offset.x = (t.offset.x + dt * 0.035) % 1;
    this.crowd.update(this.time, dt, this.car, this.reduce);
    this.life.update(this.time, dt, this.reduce);
    const touring = this.mode === 'tour';
    if (touring) this.tour.focusPoint(this.listen);
    const under = touring && this.tour.pos.y < 9 ? this.tour.pos : this.car;
    this.el.update(this.time, under.x, under.z);
    this.feed.update(dt, this.time, this.reduce);
    for (const f of this.fans) f.update(this.time, this.reduce);
    this.works.update(dt, this.time, this.reduce);
    this.power.update(dt, this.time, this.reduce);
    this.ufc.update(dt, this.time, this.reduce);
    this.oligarchy.update(dt, this.time, this.reduce);
    // driving into Kroc Gym lifts the roof off (and lets the camera look over the walls)
    const inside = touring ? this.tour.inGym : this.carInGym();
    if (inside !== this.inGym) {
      this.inGym = inside;
      this.kroc.upper.visible = !inside;
      this.kroc.wallRects.forEach((r, i) => (r.h = inside ? 3.2 : this.gymWallH[i]));
    }
    // one interior light, shared: the gym while the roof is off, the Clubhouse while the camera is near it
    const club = !inside && Power.near(this.camera.position);
    if (inside) {
      this.gymLight.position.set(this.plan.kroc.x, 8.4, this.plan.kroc.z);
      this.gymLight.intensity = 62;
      this.gymLight.distance = 44;
    } else if (club) {
      this.gymLight.distance = 19;
      this.gymLight.position.set(74.6, CURB_H + 4.2, 16.2);
      this.gymLight.intensity = 34;
    } else this.gymLight.intensity = 0;
    if (this.destMarker.visible) this.destMarker.scale.setScalar(1 + Math.sin(this.time * 4) * 0.12);

    // proximity
    let near: PlaceId | null = null;
    let best = Infinity;
    for (const e of this.plan.exhibits) {
      if (!e.n) continue;
      const d = Math.hypot(e.stop.x - this.car.x, e.stop.z - this.car.z);
      if (d < e.radius && d < best) {
        best = d;
        near = e.id;
      }
    }
    if (near !== this.nearId) {
      this.nearId = near;
      this.ev.near(near);
      if (this.mode === 'follow') this.setHighlight(near);
    }
    for (const t of this.plan.socialTriggers) if (Math.hypot(t.x - this.car.x, t.z - this.car.z) < t.r) this.setSocialStage(t.stage);
    // installations and plaques
    let ns: string | null = null;
    if (!near) {
      let bd = Infinity;
      for (const sp of this.plan.spots) {
        if (!sp.spot || !this.spotOn(sp.spot)) continue;
        const d = Math.hypot(sp.x - this.car.x, sp.z - this.car.z);
        if (d < sp.r && d < bd) {
          bd = d;
          ns = sp.spot;
        }
      }
    }
    if (ns !== this.nearSpot) {
      this.nearSpot = ns;
      this.ev.spot(ns);
    }

    this.updateCamera(dt);
    // hover label follows the building
    const hp = this.hoverId && this.mode === 'follow' && this.inputEnabled ? this.exhibitScreenPos(this.hoverId) : null;
    const key = hp ? `${this.hoverId}:${Math.round(hp.x / 2)}:${Math.round(hp.y / 2)}` : '';
    if (key !== this.lastHoverKey) {
      this.lastHoverKey = key;
      this.ev.hover(hp && this.hoverId ? { id: this.hoverId, ...hp } : null);
    }

    // the sun's shadow frustum follows the camera target
    this.sun.target.position.set(this.camTarget.x, 0, this.camTarget.z);
    this.sun.position.set(this.camTarget.x + SUN_OFFSET.x * 2, SUN_OFFSET.y * 2, this.camTarget.z + SUN_OFFSET.z * 2);

    this.audio.update(this.car.speed(), inp.boost, this.zones());

    // shadows are redrawn every other frame: the sun does not move, and thirty times a second is enough for what does
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = this.frame++ % 2 === 0;
    this.renderer.info.reset();
    this.post.render();
    this.measure(dt);
  };

  private measure(dt: number) {
    this.frameTimes.push(dt);
    if (this.frameTimes.length >= 90) {
      const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length;
      this.frameTimes.length = 0;
      this.stats.fps = Math.round(1 / avg);
      this.stats.calls = this.renderer.info.render.calls;
      this.stats.triangles = this.renderer.info.render.triangles;
      // adaptive resolution: keep ordinary laptops smooth
      if (avg > 1 / 40 && this.dpr > 0.7) {
        this.dpr = Math.max(0.7, this.dpr - 0.15);
        this.resize();
      } else if (avg < 1 / 58 && this.dpr < Math.min(this.dprCap, window.devicePixelRatio || 1)) {
        this.dpr = Math.min(this.dprCap, this.dpr + 0.1);
        this.resize();
      }
      this.stats.dpr = Math.round(this.dpr * 100) / 100;
    }
  }

  /**
   * The camera's sight line to the car must clear the buildings. Try the visitor's pitch, then a
   * little higher; if tall buildings still block it, pull the camera in (as third-person games do)
   * rather than climbing to a top-down view.
   */
  private clearView(): { pitch: number; dist: number } {
    // inside Kroc Gym the roof is off: look down over the walls into the hall
    if (this.inGym) return { pitch: Math.max(this.camPitch, 0.98), dist: Math.min(this.camDist, 17) };
    // inside a stadium, stay inside it: the camera stops at the edge of the stands
    for (const b of [this.plan.stadium, this.plan.football]) {
      const hx = b.pw / 2 + 3;
      const hz = b.pd / 2 + 3;
      if (Math.abs(this.car.x - b.x) < hx + 8 && Math.abs(this.car.z - b.z) < hz) {
        if (this.car.x < b.x - hx) return { pitch: 0.16, dist: 5.5 };
        const sx = Math.sin(this.camYaw);
        const sz = Math.cos(this.camYaw);
        const room = (p: number, c: number, h: number, d: number) => (Math.abs(d) < 0.05 ? 99 : ((d > 0 ? h : -h) - (p - c)) / d);
        const flat = Math.min(room(this.camTarget.x, b.x, hx, sx), room(this.camTarget.z, b.z, hz, sz));
        const pitch = Math.max(this.camPitch, 0.36);
        return { pitch, dist: THREE.MathUtils.clamp(flat / Math.cos(pitch), 5, Math.min(this.camDist, 17)) };
      }
    }
    const t = this.camTarget;
    const firstHit = (p: number) => {
      const cp = Math.cos(p);
      const dx = Math.sin(this.camYaw) * cp;
      const dy = Math.sin(p);
      const dz = Math.cos(this.camYaw) * cp;
      for (let i = 2; i <= 28; i++) {
        const d = (this.camDist * i) / 28;
        if (this.statics.solidAt(t.x + dx * d, t.y + dy * d, t.z + dz * d)) return d;
      }
      return Infinity;
    };
    let best = { pitch: this.camPitch, dist: 0 };
    for (let p = this.camPitch; p <= Math.min(1.25, this.camPitch + 0.5); p += 0.06) {
      const h = firstHit(p);
      if (h === Infinity) return { pitch: p, dist: this.camDist };
      if (h > best.dist) best = { pitch: p, dist: h };
    }
    return { pitch: best.pitch, dist: Math.max(7, best.dist - 1.5) };
  }

  private placeFollowCamera(alpha: number) {
    const v = this.clearView();
    const k = alpha >= 1 ? 1 : Math.min(1, alpha * 0.6);
    this.effPitch += (v.pitch - this.effPitch) * k;
    // pull in fast, ease back out slowly
    this.effDist += (v.dist - this.effDist) * (v.dist < this.effDist ? Math.min(1, alpha * 1.4) : k * 0.5);
    const cp = Math.cos(this.effPitch);
    const off = new THREE.Vector3(Math.sin(this.camYaw) * cp, Math.sin(this.effPitch), Math.cos(this.camYaw) * cp).multiplyScalar(this.effDist);
    const want = this.camTarget.clone().add(off);
    this.camera.position.lerp(want, alpha);
    // compose like a driving game: the car in the lower third, the street and skyline ahead of it
    const lift = this.inGym ? 0 : 4.4 * (1 - Math.min(1, this.effPitch / 1.1));
    const ahead = this.inGym ? 0 : 6 * (1 - Math.min(1, this.effPitch / 1.1));
    this.lookAt.set(this.camTarget.x - Math.sin(this.camYaw) * ahead, this.camTarget.y + lift, this.camTarget.z - Math.cos(this.camYaw) * ahead);
    this.camera.lookAt(this.lookAt);
  }

  private updateCamera(dt: number) {
    const c = this.car;
    if (this.mode === 'tour') {
      if (this.tourBall) {
        const b = this.pitch.ballPos;
        const s = this.plan.stadium;
        // from the near touchline, low, with the far boards behind the ball; held still if motion is reduced
        const at = this.reduce ? new THREE.Vector3(s.x - 2, 5.4, s.z + 10.4) : new THREE.Vector3(s.x + (b.x - s.x) * 0.72, 3.1, Math.min(b.z + 8.5, s.z + 10.4));
        this.tour.chase(at, this.reduce ? new THREE.Vector3(s.x, 1, s.z - 2) : new THREE.Vector3(b.x, 1.5, b.z - 3), this.reduce ? 40 : 34, this.reduce ? 1 : Math.min(1, dt * 2.6));
      }
      this.tour.update(dt, this.reduce);
      if (this.mode !== 'tour') return;
      this.tour.apply(this.camera, this.canvas.clientWidth || window.innerWidth, this.canvas.clientHeight || window.innerHeight, this.reduce);
      this.tour.focusPoint(this.camTarget);
      return;
    }
    if (this.mode === 'intro') {
      this.intro.t += dt;
      const u = Math.min(1, this.intro.t / this.intro.dur);
      const e = u * u * (3 - 2 * u);
      const end = new THREE.Vector3(c.x, c.y + 2.2, c.z);
      const cp = Math.cos(this.camPitch);
      const endPos = end.clone().add(new THREE.Vector3(Math.sin(this.camYaw) * cp, Math.sin(this.camPitch), Math.cos(this.camYaw) * cp).multiplyScalar(this.camDist));
      // from above the skyline, down over Iverson Lane, and round onto Play Boulevard behind the car
      const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-150, 95, 210), new THREE.Vector3(-35, 62, 150), new THREE.Vector3(-35, 24, 74), new THREE.Vector3(-20, 12, 40), endPos]);
      const look = new THREE.Vector3(0, 12, -10).lerp(end, Math.max(0, (e - 0.5) / 0.5));
      this.camera.position.copy(path.getPoint(e));
      this.camera.lookAt(look);
      this.camTarget.copy(end);
      if (u >= 1) {
        this.mode = 'follow';
        this.ev.introDone();
      }
      return;
    }
    if (this.mode === 'focus') {
      const f = this.focus;
      f.t = Math.min(f.dur, f.t + dt);
      const u = f.t / f.dur;
      const e = 1 - (1 - u) ** 3;
      this.camera.position.lerpVectors(f.from, f.to, e);
      const t = new THREE.Vector3().lerpVectors(f.fromT, f.toT, e);
      this.camera.lookAt(t);
      return;
    }
    // follow: target leads the car a little; yaw drifts behind the car unless the visitor dragged
    const lead = new THREE.Vector3(c.x + c.vx * 0.32, c.y + 2.2, c.z + c.vz * 0.32);
    this.camTarget.lerp(lead, Math.min(1, dt * 5));
    if (this.time - this.lastDrag > 2.5 && c.speed() > 1.5) {
      const want = c.heading + Math.PI;
      let diff = want - this.camYaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.camYaw += diff * Math.min(1, dt * 2.2);
    }
    this.placeFollowCamera(this.reduce ? 1 : Math.min(1, dt * 6));
    if (this.shake > 0.001 && !this.reduce) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= 0.85;
    }
  }
}

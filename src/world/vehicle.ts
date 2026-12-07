/**
 * The visitor's vehicle: a compact electric sport-utility cart, built like a collectible toy.
 * Original design. Body on a suspension group; wheels spin and steer.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { drawBall } from './draw';

/** A stylised eleven-point maple leaf, drawn as a polygon centred on (x, y) with half-height r. */
export function mapleLeaf(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  // points traced from a generic maple-leaf silhouette (unit box, y down), stem included
  const P: [number, number][] = [
    [0, -1], [0.14, -0.72], [0.3, -0.8], [0.24, -0.38], [0.5, -0.62], [0.56, -0.48], [0.82, -0.54], [0.72, -0.3], [0.86, -0.22],
    [0.5, 0.08], [0.58, 0.24], [0.06, 0.18], [0.07, 0.62], [-0.07, 0.62], [-0.06, 0.18], [-0.58, 0.24], [-0.5, 0.08], [-0.86, -0.22],
    [-0.72, -0.3], [-0.82, -0.54], [-0.56, -0.48], [-0.5, -0.62], [-0.24, -0.38], [-0.3, -0.8], [-0.14, -0.72],
  ];
  c.fillStyle = color;
  c.beginPath();
  P.forEach(([px, py], i) => (i ? c.lineTo(x + px * r, y + py * r) : c.moveTo(x + px * r, y + py * r)));
  c.closePath();
  c.fill();
}

/** The Canada livery: red ends and a white middle on each side, with a big leaf on the door. */
function decal() {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 272;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#f7f5f1';
  c.fillRect(0, 0, 512, 272);
  const red = '#d52b1e';
  c.fillStyle = red;
  c.fillRect(0, 0, 118, 272);
  c.fillRect(394, 0, 118, 272);
  mapleLeaf(c, 256, 148, 116, red);
  c.strokeStyle = 'rgba(40,36,32,0.55)';
  c.lineWidth = 5;
  c.strokeRect(3, 3, 506, 266);
  c.fillStyle = '#2a2622';
  c.fillRect(430, 60, 54, 13);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Hood and roof: one large leaf on white. */
function leafTex(bg = '#f4f2ee') {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const c = cv.getContext('2d')!;
  c.fillStyle = bg;
  c.fillRect(0, 0, 256, 256);
  mapleLeaf(c, 128, 138, 104, '#d52b1e');
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function ballTex(kind: 'basket' | 'soccer') {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 128;
  const c = cv.getContext('2d')!;
  c.fillStyle = kind === 'basket' ? '#d9772e' : '#f4efe4';
  c.fillRect(0, 0, 256, 128);
  if (kind === 'basket') {
    c.strokeStyle = '#2a2622';
    c.lineWidth = 4;
    for (const x of [0, 64, 128, 192, 256]) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 128);
      c.stroke();
    }
    c.beginPath();
    c.moveTo(0, 64);
    c.lineTo(256, 64);
    c.stroke();
  } else {
    for (let i = 0; i < 10; i++) drawBall(c, (i % 5) * 56 + 20, i < 5 ? 34 : 96, 14, 'soccer', '#2a2622', '#2a2622');
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const BALL_TEX = { basket: () => ballTex('basket'), soccer: () => ballTex('soccer') };

export class VehicleMesh {
  root = new THREE.Group();
  body = new THREE.Group();
  wheels: THREE.Group[] = [];
  frontPivots: THREE.Group[] = [];
  brake: THREE.MeshBasicMaterial;
  shadow: THREE.Mesh;
  private headGlow: THREE.Mesh;
  private reverse = new THREE.Group();

  constructor(castShadow: boolean, quality: 'low' | 'medium' | 'high' = 'high') {
    const std = quality !== 'low';
    const paint = (c: number, map?: THREE.Texture) =>
      std
        ? new THREE.MeshPhysicalMaterial({ color: c, map: map ?? null, roughness: 0.32, metalness: 0.05, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1.1 })
        : new THREE.MeshLambertMaterial({ color: c, map: map ?? null });
    const plain = (c: number, rough = 0.7, metal = 0) => (std ? new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal }) : new THREE.MeshLambertMaterial({ color: c }));
    const white = paint(0xf4f2ee);
    const red = paint(0xd52b1e);
    const dark = plain(0x2a2826, 0.6);
    // body: one pressed shell in profile with arches cut out, bevelled all round, and a glasshouse on top
    const shell = new THREE.Shape();
    const arch = (cz: number, r: number) => shell.absarc(cz, 0.46, r, Math.PI, 0, true);
    shell.moveTo(-1.5, 0.5);
    shell.lineTo(-1.42, 0.5);
    arch(-0.94, 0.5);
    shell.lineTo(0.42, 0.46);
    arch(0.92, 0.5);
    shell.lineTo(1.44, 0.5);
    shell.quadraticCurveTo(1.56, 0.62, 1.52, 0.84);
    shell.quadraticCurveTo(1.48, 1.04, 1.2, 1.07);
    shell.lineTo(0.52, 1.13);
    shell.lineTo(-1.34, 1.14);
    shell.quadraticCurveTo(-1.54, 1.1, -1.54, 0.86);
    shell.closePath();
    const bg = new THREE.ExtrudeGeometry(shell, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.09, bevelSegments: 5, curveSegments: 18 });
    bg.translate(0, 0, -0.75);
    bg.rotateY(-Math.PI / 2);
    const body = new THREE.Mesh(bg, white);
    const under = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 2.7), dark);
    under.position.y = 0.46;
    const sill = new THREE.Mesh(new RoundedBoxGeometry(1.86, 0.13, 0.86, 3, 0.06), red);
    sill.position.set(0, 0.47, -0.01);
    const flares: THREE.Mesh[] = [];
    for (const [x, z] of [[-0.9, 0.92], [0.9, 0.92], [-0.9, -0.94], [0.9, -0.94]]) {
      const f = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.075, 8, 22, Math.PI), dark);
      f.rotation.y = Math.PI / 2;
      f.position.set(x, 0.46, z);
      flares.push(f);
    }
    // glasshouse: raked screens, red pillars, a white roof with the leaf on it
    const gs = new THREE.Shape();
    gs.moveTo(0.56, 1.1);
    gs.lineTo(0.26, 1.62);
    gs.quadraticCurveTo(0.2, 1.7, 0.08, 1.7);
    gs.lineTo(-0.94, 1.7);
    gs.quadraticCurveTo(-1.06, 1.7, -1.1, 1.6);
    gs.lineTo(-1.26, 1.1);
    gs.closePath();
    const glassMat = std ? new THREE.MeshStandardMaterial({ color: 0x1f2a32, roughness: 0.04, metalness: 0.35, envMapIntensity: 1.8 }) : new THREE.MeshLambertMaterial({ color: 0x415058 });
    const gg0 = new THREE.ExtrudeGeometry(gs, { depth: 1.22, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.05, bevelSegments: 4 });
    gg0.translate(0, 0, -0.61);
    gg0.rotateY(-Math.PI / 2);
    const cabin = new THREE.Mesh(gg0, glassMat);
    const pillars: THREE.Mesh[] = [];
    for (const s of [-1, 1]) {
      const a1 = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.68, 0.1, 2, 0.03), red);
      a1.position.set(s * 0.71, 1.4, 0.43);
      a1.rotation.x = -0.52;
      const b1 = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.6, 0.14, 2, 0.03), red);
      b1.position.set(s * 0.73, 1.41, -0.28);
      const c1 = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.66, 0.2, 2, 0.04), red);
      c1.position.set(s * 0.72, 1.4, -1.12);
      c1.rotation.x = 0.28;
      pillars.push(a1, b1, c1);
    }
    const roof = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.12, 1.42, 4, 0.055), paint(0xffffff));
    roof.position.set(0, 1.76, -0.44);
    const roofLeaf = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.22), std ? new THREE.MeshStandardMaterial({ map: leafTex(), roughness: 0.35 }) : new THREE.MeshLambertMaterial({ map: leafTex() }));
    roofLeaf.rotation.x = -Math.PI / 2;
    roofLeaf.rotation.z = Math.PI;
    roofLeaf.position.set(0, 1.826, -0.44);
    const hood = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.6), std ? new THREE.MeshStandardMaterial({ map: leafTex(), roughness: 0.35, transparent: true }) : new THREE.MeshLambertMaterial({ map: leafTex() }));
    hood.rotation.x = -Math.PI / 2 + 0.1;
    hood.position.set(0, 1.185, 0.86);
    const glassF = new THREE.Group();
    const glassB = new THREE.Group();
    const glassS = new THREE.Group();
    const grille = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.24, 0.06, 2, 0.03), dark);
    grille.position.set(0, 0.8, 1.6);
    for (let i = 0; i < 6; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.03), plain(0xc9ccc8, 0.25, 0.9));
      bar.position.set(-0.4 + i * 0.16, 0.8, 1.64);
      pillars.push(bar);
    }
    const bumperF = new THREE.Mesh(new RoundedBoxGeometry(1.84, 0.22, 0.26, 4, 0.1), dark);
    bumperF.position.set(0, 0.5, 1.58);
    const bumperB = bumperF.clone();
    bumperB.position.z = -1.58;
    const skid = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.12, 0.3, 2, 0.05), red);
    skid.position.set(0, 0.42, 1.62);
    pillars.push(skid);
    // coil springs at each corner
    for (const [x, z] of [[-0.62, 0.92], [0.62, 0.92], [-0.62, -0.94], [0.62, -0.94]])
      for (let i = 0; i < 4; i++) {
        const c = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 12), red);
        c.rotation.x = Math.PI / 2;
        c.position.set(x, 0.5 + i * 0.07, z);
        pillars.push(c);
      }
    // headlights glow; the brake lights brighten when braking
    const lampMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.4, 2.0) });
    this.brake = new THREE.MeshBasicMaterial({ color: 0x9a2a1e });
    const lights: THREE.Mesh[] = [];
    for (const x of [-0.58, 0.58]) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 16), lampMat);
      h.rotation.x = Math.PI / 2;
      h.position.set(x, 0.86, 1.6);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 16), plain(0xc9ccc8, 0.3, 0.8));
      ring.position.set(x, 0.86, 1.62);
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.05), this.brake);
      t.position.set(x, 0.88, -1.62);
      lights.push(h, ring, t);
    }
    // a soft pool of headlight on the road ahead
    const gcv = document.createElement('canvas');
    gcv.width = gcv.height = 64;
    const gg = gcv.getContext('2d')!;
    const gr = gg.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,240,200,0.35)');
    gr.addColorStop(1, 'rgba(255,240,200,0)');
    gg.fillStyle = gr;
    gg.fillRect(0, 0, 64, 64);
    this.headGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gcv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.headGlow.rotation.x = -Math.PI / 2;
    this.headGlow.position.set(0, 0.04, 3.4);
    for (const x of [-0.3, 0.3]) {
      const rv = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4) }));
      rv.position.set(x, 0.88, -1.62);
      this.reverse.add(rv);
    }
    this.reverse.visible = false;
    this.body.add(this.reverse);
    // mirrors
    for (const s of [-1, 1]) {
      const mir = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.08), red);
      mir.position.set(s * 0.95, 1.2, 0.46);
      lights.push(mir);
    }
    // roof rack with a basketball and a soccer ball strapped on
    const rackMat = plain(0x2a2826, 0.4, 0.6);
    const rack = new THREE.Group();
    for (const z of [-0.98, 0.14]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.06), rackMat);
      bar.position.set(0, 1.92, z);
      rack.add(bar);
    }
    for (const x of [-0.7, 0.7]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.2), rackMat);
      rail.position.set(x, 1.95, -0.42);
      rack.add(rail);
    }
    const bb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), new THREE.MeshLambertMaterial({ map: BALL_TEX.basket() }));
    bb.position.set(-0.42, 2.18, -0.9);
    const sb = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 14), new THREE.MeshLambertMaterial({ map: BALL_TEX.soccer() }));
    sb.position.set(0.42, 2.17, -0.9);
    rack.add(bb, sb);
    // spare wheel on the tailgate
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 18), dark);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 0.96, -1.74);
    const spareHub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.26, 12), red);
    spareHub.rotation.x = Math.PI / 2;
    spareHub.position.copy(spare.position);
    // side decals
    const dm = std ? new THREE.MeshStandardMaterial({ map: decal(), transparent: true, roughness: 0.3 }) : new THREE.MeshLambertMaterial({ map: decal(), transparent: true });
    for (const s of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.52), dm);
      d.position.set(s * 0.885, 0.83, -0.01);
      d.rotation.y = (s * Math.PI) / 2;
      this.body.add(d);
    }
    this.body.add(body, under, sill, ...flares, ...pillars, cabin, roof, roofLeaf, glassF, glassB, glassS, hood, grille, bumperF, bumperB, ...lights, rack, spare, spareHub);
    // chunky wheels with red hubs and real tread blocks
    const tire = new THREE.CylinderGeometry(0.42, 0.42, 0.38, 22);
    tire.rotateZ(Math.PI / 2);
    const hub = new THREE.CylinderGeometry(0.22, 0.22, 0.4, 14);
    hub.rotateZ(Math.PI / 2);
    const tireMat = plain(0x1f1d1c, 0.9);
    const hubMat = std ? new THREE.MeshStandardMaterial({ color: 0xd52b1e, roughness: 0.35, metalness: 0.4 }) : new THREE.MeshLambertMaterial({ color: 0xd52b1e });
    const capMat = plain(0xe9e6df, 0.3, 0.8);
    const treadMat = plain(0x2c2a28, 0.95);
    for (const [x, z] of [[-0.9, 0.92], [0.9, 0.92], [-0.9, -0.94], [0.9, -0.94]]) {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.42, z);
      const w = new THREE.Group();
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 8), capMat);
      cap.rotation.z = Math.PI / 2;
      w.add(new THREE.Mesh(tire, tireMat), new THREE.Mesh(hub, hubMat), cap);
      for (let i = 0; i < 10; i++) {
        const t = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 0.1), treadMat);
        const a = (i / 10) * Math.PI * 2;
        t.position.set(0, Math.cos(a) * 0.42, Math.sin(a) * 0.42);
        t.rotation.x = -a;
        w.add(t);
      }
      pivot.add(w);
      this.wheels.push(w);
      if (z > 0) this.frontPivots.push(pivot);
      this.root.add(pivot);
    }
    this.root.add(this.body, this.headGlow);
    this.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && o !== this.headGlow) o.castShadow = castShadow;
    });
    // soft blob shadow, always on (and the only shadow on low quality)
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d')!;
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    grad.addColorStop(0, 'rgba(30,24,18,0.6)');
    grad.addColorStop(1, 'rgba(30,24,18,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.renderOrder = 1;
  }

  update(car: { x: number; y: number; z: number; heading: number; steer: number; wheelSpin: number; pitch: number; roll: number; bounce: number; reversing?: boolean }, braking: boolean, groundY: number) {
    this.root.position.set(car.x, car.y, car.z);
    this.root.rotation.y = car.heading;
    this.body.position.y = car.bounce * 0.5;
    this.body.rotation.set(car.pitch, 0, car.roll);
    for (const w of this.wheels) w.rotation.x = car.wheelSpin;
    // positive steer is a right turn: the front wheels point toward the car's right (local -x)
    for (const p of this.frontPivots) p.rotation.y = -car.steer;
    if (braking) this.brake.color.setRGB(3.4, 0.35, 0.2);
    else this.brake.color.setRGB(0.5, 0.07, 0.04);
    this.reverse.visible = car.reversing === true;
    this.headGlow.position.y = groundY - car.y + 0.05;
    this.shadow.position.set(car.x, groundY + 0.02, car.z);
    this.shadow.rotation.z = car.heading;
    const lift = Math.max(0, car.y - groundY);
    const s = 1 / (1 + lift * 0.35);
    this.shadow.scale.set(s, s, 1);
    (this.shadow.material as THREE.MeshBasicMaterial).opacity = s;
  }
}

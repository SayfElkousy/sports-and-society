/**
 * The Presentation Mode camera: flies between authored compositions through the same city.
 * Flights rise over the roofs, look where they are going, then settle into the shot. With reduced
 * motion the caller cuts instead (under a short fade), and nothing drifts.
 */
import * as THREE from 'three';

export interface Shot {
  /** camera position, and the point it looks at */
  p: [number, number, number];
  t: [number, number, number];
  /** vertical field of view when the clear part of the screen is wide (about 3:2) */
  fov?: number;
  /** lifts Kroc Gym's roof off, as driving in does */
  inGym?: boolean;
  /** inside a building on purpose (The Clubhouse): the camera may stand within its walls */
  indoor?: boolean;
  /** a closer or higher composition for tall phone screens */
  tall?: { p: [number, number, number]; t: [number, number, number]; fov?: number };
}

/** The part of the screen covered by panels, in CSS pixels, so the shot composes in what is left. */
export interface Inset {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const smooth = (a: number, b: number, u: number) => {
  const x = Math.min(1, Math.max(0, (u - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const turn = (a: number, b: number, k: number) => {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * k;
};
export const aim = (p: THREE.Vector3, t: THREE.Vector3) => ({ yaw: Math.atan2(t.x - p.x, t.z - p.z), pitch: Math.atan2(t.y - p.y, Math.hypot(t.x - p.x, t.z - p.z)) });

const FREE_ASPECT = 1.5;
/** Widen a shot's field of view when the clear part of the screen is narrower than it was composed for. */
export function fitFov(fov: number, aspect: number) {
  if (aspect >= FREE_ASPECT) return fov;
  const half = Math.tan((fov * Math.PI) / 360) * Math.min(1.7, FREE_ASPECT / Math.max(0.2, aspect));
  return Math.min(76, (Math.atan(half) * 360) / Math.PI);
}

export function flightSeconds(distance: number) {
  return distance < 0.5 ? 0.5 : Math.min(4.6, 1.5 + distance / 52);
}

/** The rise a flight needs so the straight sweep over the city clears everything solid. */
export function clearRise(from: THREE.Vector3, to: THREE.Vector3, solid: (x: number, y: number, z: number) => boolean) {
  const d = Math.hypot(to.x - from.x, to.z - from.z);
  if (d < 14) return Math.min(3, d * 0.12);
  // the lowest rise that clears everything; if a shot sits close under a wall, the one that clears most
  let best = { rise: 96, hits: Infinity };
  for (let rise = Math.min(46, 6 + d * 0.22); rise < 96; rise += 7) {
    const at = arc(from, to, rise);
    let hits = 0;
    for (let i = 3; i <= 45; i++) {
      const v = at(i / 48);
      if (solid(v.x, v.y, v.z)) hits++;
    }
    if (hits < best.hits) best = { rise, hits };
    if (!hits) break;
  }
  return best.rise;
}

export function arc(a: THREE.Vector3, b: THREE.Vector3, rise: number) {
  const hi = Math.max(a.y, b.y) + rise;
  const c1 = new THREE.Vector3(a.x + (b.x - a.x) * 0.04, hi * 1.12, a.z + (b.z - a.z) * 0.04);
  const c2 = new THREE.Vector3(b.x + (a.x - b.x) * 0.04, hi * 1.12, b.z + (a.z - b.z) * 0.04);
  const curve = new THREE.CubicBezierCurve3(a.clone(), c1, c2, b.clone());
  return (u: number) => curve.getPoint(u);
}

export class TourCam {
  pos = new THREE.Vector3();
  yaw = 0;
  pitch = 0;
  fov = 47;
  /** the visitor can drag to look around a little inside a shot */
  lookYaw = 0;
  lookPitch = 0;
  inGym = false;
  private inset: Inset = { left: 0, right: 0, top: 0, bottom: 0 };
  private wantInset: Inset = { left: 0, right: 0, top: 0, bottom: 0 };
  private flight: { path: (u: number) => THREE.Vector3; t: number; dur: number; yaw0: number; pitch0: number; yawT: number; yaw1: number; pitch1: number; fov0: number; fov1: number; far: boolean; gym: boolean; done?: () => void } | null = null;
  private base = { yaw: 0, pitch: 0 };
  private time = 0;

  from(camera: THREE.PerspectiveCamera) {
    this.pos.copy(camera.position);
    const d = camera.getWorldDirection(new THREE.Vector3());
    this.yaw = this.base.yaw = Math.atan2(d.x, d.z);
    this.pitch = this.base.pitch = Math.asin(THREE.MathUtils.clamp(d.y, -1, 1));
    this.fov = camera.fov;
    this.lookYaw = this.lookPitch = 0;
    this.flight = null;
  }

  setInset(i: Inset, instant = false) {
    this.wantInset = { ...i };
    if (instant) this.inset = { ...i };
  }

  get flying() {
    return !!this.flight;
  }

  fly(to: { p: THREE.Vector3; yaw: number; pitch: number; fov: number; inGym?: boolean }, o: { instant: boolean; solid: (x: number, y: number, z: number) => boolean; done?: () => void }) {
    // an interrupted flight never calls back: its destination was not reached
    this.flight = null;
    this.yaw += this.lookYaw;
    this.pitch += this.lookPitch;
    this.lookYaw = this.lookPitch = 0;
    if (o.instant) {
      this.pos.copy(to.p);
      this.yaw = this.base.yaw = to.yaw;
      this.pitch = this.base.pitch = to.pitch;
      this.fov = to.fov;
      this.inGym = !!to.inGym;
      o.done?.();
      return;
    }
    const d = this.pos.distanceTo(to.p);
    const flat = Math.hypot(to.p.x - this.pos.x, to.p.z - this.pos.z);
    this.flight = {
      path: arc(this.pos, to.p, clearRise(this.pos, to.p, o.solid)),
      t: 0,
      dur: flightSeconds(d),
      yaw0: this.yaw,
      pitch0: this.pitch,
      yawT: flat > 1 ? Math.atan2(to.p.x - this.pos.x, to.p.z - this.pos.z) : to.yaw,
      yaw1: to.yaw,
      pitch1: to.pitch,
      fov0: this.fov,
      fov1: to.fov,
      // only a real journey looks where it is going; a short move just turns to its subject
      far: flat > 64,
      gym: !!to.inGym,
      done: o.done,
    };
  }

  /** Follow a moving point (the stadium's ball) instead of holding a shot. */
  chase(pos: THREE.Vector3, target: THREE.Vector3, fov: number, k: number) {
    this.flight = null;
    this.pos.lerp(pos, k);
    const a = aim(this.pos, target);
    this.yaw = turn(this.yaw, a.yaw, Math.min(1, k * 1.6));
    this.pitch += (a.pitch - this.pitch) * Math.min(1, k * 1.6);
    this.base.yaw = this.yaw;
    this.base.pitch = this.pitch;
    this.fov += (fov - this.fov) * k;
  }

  look(dx: number, dy: number) {
    if (this.flight) return;
    this.lookYaw = THREE.MathUtils.clamp(this.lookYaw + dx, -0.55, 0.55);
    this.lookPitch = THREE.MathUtils.clamp(this.lookPitch + dy, -0.25, 0.3);
  }

  update(dt: number, reduce: boolean) {
    this.time += dt;
    const k = reduce ? 1 : Math.min(1, dt * 4.5);
    for (const s of ['left', 'right', 'top', 'bottom'] as const) this.inset[s] += (this.wantInset[s] - this.inset[s]) * k;
    const f = this.flight;
    if (!f) return;
    f.t = Math.min(f.dur, f.t + dt);
    const u = f.t / f.dur;
    const e = u * u * u * (u * (u * 6 - 15) + 10);
    this.pos.copy(f.path(e));
    if (f.far) {
      const a = turn(f.yaw0, f.yawT, smooth(0, 0.42, u));
      this.yaw = turn(a, f.yaw1, smooth(0.5, 1, u));
      const p = f.pitch0 + (-0.34 - f.pitch0) * smooth(0, 0.4, u);
      this.pitch = p + (f.pitch1 - p) * smooth(0.5, 1, u);
    } else {
      this.yaw = turn(f.yaw0, f.yaw1, e);
      this.pitch = f.pitch0 + (f.pitch1 - f.pitch0) * e;
    }
    this.fov = f.fov0 + (f.fov1 - f.fov0) * e;
    // the gym's roof comes off only as the camera drops in, and goes back once it has left
    this.inGym = f.gym ? u > 0.35 : this.inGym && u < 0.3;
    if (u >= 1) {
      this.flight = null;
      this.base.yaw = this.yaw;
      this.base.pitch = this.pitch;
      this.inGym = f.gym;
      f.done?.();
    }
  }

  apply(camera: THREE.PerspectiveCamera, w: number, h: number, reduce: boolean) {
    camera.position.copy(this.pos);
    // a slow breath keeps a held shot alive, unless motion is reduced
    const sway = this.flight || reduce ? 0 : 1;
    const yaw = this.yaw + this.lookYaw + Math.sin(this.time * 0.22) * 0.006 * sway;
    const pitch = this.pitch + this.lookPitch + Math.sin(this.time * 0.17 + 1) * 0.003 * sway;
    const cp = Math.cos(pitch);
    camera.lookAt(this.pos.x + Math.sin(yaw) * cp, this.pos.y + Math.sin(pitch), this.pos.z + Math.cos(yaw) * cp);
    const i = this.inset;
    const fw = Math.max(120, w - i.left - i.right);
    const fh = Math.max(120, h - i.top - i.bottom);
    // the fov belongs to the clear part of the screen; the full frame sees proportionally more
    const half = Math.tan((fitFov(this.fov, fw / fh) * Math.PI) / 360) * (h / fh);
    camera.aspect = w / h;
    camera.fov = Math.min(88, (Math.atan(half) * 360) / Math.PI);
    camera.setViewOffset(w, h, (i.right - i.left) / 2, (i.bottom - i.top) / 2, w, h);
  }

  /** a point in front of the camera, for shadows and sound */
  focusPoint(out: THREE.Vector3) {
    const cp = Math.cos(this.pitch);
    const reach = this.pitch < -0.05 ? Math.min(60, this.pos.y / Math.max(0.12, Math.sin(-this.pitch))) : 24;
    return out.set(this.pos.x + Math.sin(this.yaw) * cp * reach, 0, this.pos.z + Math.cos(this.yaw) * cp * reach);
  }
}

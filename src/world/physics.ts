/**
 * Arcade physics, written for feel rather than realism: a car that grips, slides a little, climbs
 * kerbs and ramps and leaves them in the air; balls that roll and pop; cones that tip; crates that
 * shove; signs that wobble. Static colliders live in a spatial grid.
 */
import * as THREE from 'three';
import type { Circle, Rect } from './city';
import type { CityPlan, DynProp, Ramp } from './layout';
import { CURB_H } from './layout';

export const GRAVITY = 24;
const _axis = new THREE.Vector3();
const _dq = new THREE.Quaternion();

export class StaticWorld {
  private cell = 8;
  private grid = new Map<string, { rects: Rect[]; circles: Circle[] }>();
  constructor(
    rects: Rect[],
    circles: Circle[],
    private plinths: Rect[],
    private ramps: Ramp[],
  ) {
    for (const r of rects) this.each(r.x0, r.z0, r.x1, r.z1, (c) => c.rects.push(r));
    for (const c of circles) this.each(c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r, (cell) => cell.circles.push(c));
  }
  private key(i: number, j: number) {
    return `${i},${j}`;
  }
  private each(x0: number, z0: number, x1: number, z1: number, f: (c: { rects: Rect[]; circles: Circle[] }) => void) {
    const i0 = Math.floor(x0 / this.cell);
    const i1 = Math.floor(x1 / this.cell);
    const j0 = Math.floor(z0 / this.cell);
    const j1 = Math.floor(z1 / this.cell);
    if ((i1 - i0) * (j1 - j0) > 4000) {
      // huge boundary rects: register on the edge cells only
      for (let i = i0; i <= i1; i++) for (const j of [j0, j1]) f(this.cellAt(i, j));
      for (let j = j0; j <= j1; j++) for (const i of [i0, i1]) f(this.cellAt(i, j));
      return;
    }
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) f(this.cellAt(i, j));
  }
  private cellAt(i: number, j: number) {
    const k = this.key(i, j);
    let c = this.grid.get(k);
    if (!c) {
      c = { rects: [], circles: [] };
      this.grid.set(k, c);
    }
    return c;
  }
  near(x: number, z: number) {
    return this.grid.get(this.key(Math.floor(x / this.cell), Math.floor(z / this.cell)));
  }

  /** Is this point inside a building volume? (camera occlusion) */
  solidAt(x: number, y: number, z: number) {
    const c = this.grid.get(this.key(Math.floor(x / this.cell), Math.floor(z / this.cell)));
    if (!c) return false;
    for (const r of c.rects) if (r.h !== undefined && r.h > 4 && y < r.h + 1.2 && x > r.x0 - 0.5 && x < r.x1 + 0.5 && z > r.z0 - 0.5 && z < r.z1 + 0.5) return true;
    return false;
  }

  /** Push a circle out of everything static. Returns the collision normal (or null). */
  resolve(p: { x: number; z: number }, r: number, y = 0): { nx: number; nz: number; depth: number } | null {
    const seen = new Set<object>();
    let hit: { nx: number; nz: number; depth: number } | null = null;
    for (const dx of [-1, 0, 1])
      for (const dz of [-1, 0, 1]) {
        const c = this.grid.get(this.key(Math.floor((p.x + dx * r) / this.cell), Math.floor((p.z + dz * r) / this.cell)));
        if (!c) continue;
        for (const rc of c.rects) {
          if (seen.has(rc)) continue;
          seen.add(rc);
          if (rc.h !== undefined && y > rc.h + 0.2) continue;
          const cx = Math.max(rc.x0, Math.min(p.x, rc.x1));
          const cz = Math.max(rc.z0, Math.min(p.z, rc.z1));
          let nx = p.x - cx;
          let nz = p.z - cz;
          let d = Math.hypot(nx, nz);
          if (d === 0) {
            // centre inside the rect: push out along the shortest axis
            const l = p.x - rc.x0;
            const rr = rc.x1 - p.x;
            const t = p.z - rc.z0;
            const b = rc.z1 - p.z;
            const m = Math.min(l, rr, t, b);
            if (m === l) [nx, nz, d] = [-1, 0, -l];
            else if (m === rr) [nx, nz, d] = [1, 0, -rr];
            else if (m === t) [nx, nz, d] = [0, -1, -t];
            else [nx, nz, d] = [0, 1, -b];
            p.x += nx * (r - d);
            p.z += nz * (r - d);
            hit = { nx, nz, depth: r - d };
            continue;
          }
          if (d < r) {
            nx /= d;
            nz /= d;
            p.x += nx * (r - d);
            p.z += nz * (r - d);
            hit = { nx, nz, depth: r - d };
          }
        }
        for (const ci of c.circles) {
          if (seen.has(ci)) continue;
          seen.add(ci);
          const nx = p.x - ci.x;
          const nz = p.z - ci.z;
          const d = Math.hypot(nx, nz);
          const min = r + ci.r;
          if (d < min && d > 1e-6) {
            p.x += (nx / d) * (min - d);
            p.z += (nz / d) * (min - d);
            hit = { nx: nx / d, nz: nz / d, depth: min - d };
          }
        }
      }
    return hit;
  }

  /** Ground height: road 0, sidewalks and plazas CURB_H, plus ramps. */
  height(x: number, z: number) {
    let h = 0;
    for (const p of this.plinths) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) {
      h = CURB_H;
      break;
    }
    for (const r of this.ramps) {
      const dx = x - r.x;
      const dz = z - r.z;
      const c = Math.cos(r.rot);
      const s = Math.sin(r.rot);
      // ramp local: u along its length (rising), v across
      const u = dx * s + dz * c + r.len / 2;
      const v = dx * c - dz * s;
      if (u >= 0 && u <= r.len && Math.abs(v) <= r.wid / 2) h = Math.max(h, (r.h * u) / r.len);
    }
    return h;
  }
}

/* ------------------------------------------------------------------------------------------ */

export interface CarInput {
  throttle: number; // -1..1
  steer: number; // -1..1 (left negative)
  boost: boolean;
  brake: boolean;
}

export class Car {
  x = 0;
  z = 0;
  y = 0;
  vy = 0;
  heading = 0;
  vx = 0;
  vz = 0;
  steer = 0;
  grounded = true;
  wheelSpin = 0;
  /** visual suspension */
  pitch = 0;
  roll = 0;
  bounce = 0;
  bounceV = 0;
  lastImpact = 0;
  private climb = 0;
  readonly radius = 1.2;

  speed() {
    return Math.hypot(this.vx, this.vz);
  }
  forwardSpeed() {
    return this.vx * Math.sin(this.heading) + this.vz * Math.cos(this.heading);
  }

  place(x: number, z: number, heading: number, world: StaticWorld) {
    this.x = x;
    this.z = z;
    this.heading = heading;
    this.vx = this.vz = this.vy = 0;
    this.y = world.height(x, z);
    this.grounded = true;
  }

  step(dt: number, inp: CarInput, world: StaticWorld) {
    const sh = Math.sin(this.heading);
    const ch = Math.cos(this.heading);
    let vF = this.vx * sh + this.vz * ch;
    let vL = this.vx * ch - this.vz * sh;
    const maxF = inp.boost ? 19 : 12.5;
    const acc = inp.boost ? 22 : 13;
    const prevVF = vF;

    // steering eases in and is gentler at speed
    const steerTarget = inp.steer * (0.62 - Math.min(0.32, Math.abs(vF) * 0.016));
    this.steer += (steerTarget - this.steer) * Math.min(1, dt * 7);

    if (this.grounded) {
      if (inp.throttle > 0.05) {
        if (vF < -0.4) vF += 30 * dt * inp.throttle;
        else if (vF < maxF) vF = Math.min(maxF, vF + acc * inp.throttle * dt);
      } else if (inp.throttle < -0.05) {
        if (vF > 0.4) vF -= 28 * dt * -inp.throttle;
        else if (vF > -6) vF = Math.max(-6, vF - 10 * -inp.throttle * dt);
      } else {
        const roll = (1.6 + 0.02 * vF * vF) * dt;
        vF = Math.abs(vF) <= roll ? 0 : vF - Math.sign(vF) * roll;
      }
      if (vF > maxF) vF -= (vF - maxF) * dt * 2; // after a boost ends
      if (inp.brake) vF = Math.abs(vF) < 32 * dt ? 0 : vF - Math.sign(vF) * 32 * dt;
      // grip: lateral slip decays; a handbrake or boost lets the rear step out a little
      const grip = inp.brake && Math.abs(vF) > 6 ? 2.2 : inp.boost ? 6 : 9.5;
      vL *= Math.exp(-grip * dt);
      // heading increases anticlockwise seen from above (toward +x from +z), so steering right
      // (positive input) must decrease it: right is the driver's right in every direction
      const yaw = -(vF / 1.75) * Math.tan(this.steer);
      this.heading += yaw * dt;
      this.roll += (yaw * vF * 0.004 - this.roll) * Math.min(1, dt * 8);
    } else {
      vF *= 1 - 0.1 * dt;
      this.roll *= 1 - dt * 2;
    }
    const nh = this.heading;
    const s2 = Math.sin(nh);
    const c2 = Math.cos(nh);
    this.vx = s2 * vF + c2 * vL;
    this.vz = c2 * vF - s2 * vL;
    this.x += this.vx * dt;
    this.z += this.vz * dt;

    // pitch from longitudinal acceleration
    const a = (vF - prevVF) / Math.max(dt, 1e-4);
    this.pitch += (-a * 0.006 - this.pitch) * Math.min(1, dt * 6);

    // vertical
    const g = world.height(this.x, this.z);
    if (this.grounded) {
      const rate = (g - this.y) / Math.max(dt, 1e-4);
      if (g < this.y - 0.08 && this.climb > 1.2) {
        // leaving the top of a ramp: launch
        this.grounded = false;
        this.vy = this.climb * 0.95;
      } else {
        this.y += (g - this.y) * Math.min(1, dt * (g > this.y ? 30 : 18));
        this.climb = Math.max(0, rate);
      }
    }
    if (!this.grounded) {
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= g) {
        this.y = g;
        this.bounceV = Math.min(6, -this.vy) * 0.6;
        this.lastImpact = Math.min(1, -this.vy / 8);
        this.vy = 0;
        this.grounded = true;
        this.climb = 0;
      }
    }

    // collisions with the static city
    const p = { x: this.x, z: this.z };
    const hit = world.resolve(p, this.radius, this.y);
    if (hit) {
      this.x = p.x;
      this.z = p.z;
      const vn = this.vx * hit.nx + this.vz * hit.nz;
      if (vn < 0) {
        this.vx -= (1 + 0.25) * vn * hit.nx;
        this.vz -= (1 + 0.25) * vn * hit.nz;
        this.vx *= 0.82;
        this.vz *= 0.82;
        this.lastImpact = Math.max(this.lastImpact, Math.min(1, -vn / 10));
      }
    }

    // suspension spring (visual)
    this.bounceV += (-this.bounce * 120 - this.bounceV * 10) * dt;
    this.bounce += this.bounceV * dt;
    this.wheelSpin += (vF / 0.38) * dt;
  }
}

/* ------------------------------------------------------------------------------------------ */

export interface Body {
  kind: DynProp['kind'];
  x: number;
  z: number;
  y: number;
  vx: number;
  vz: number;
  vy: number;
  r: number;
  mass: number;
  yaw: number;
  /** rolling orientation (balls) */
  q: THREE.Quaternion;
  tip: number; // 0 upright → 1 fallen (cones)
  tipDir: number;
  wobble: number;
  wobbleV: number;
  home: { x: number; z: number };
}

export class Props {
  bodies: Body[];
  constructor(plan: CityPlan, world: StaticWorld) {
    this.bodies = plan.props.map((p) => {
      const spec = { basketball: [0.42, 0.6], soccer: [0.4, 0.5], cone: [0.32, 0.4], crate: [0.55, 3], sign: [0.45, 1.2] }[p.kind];
      return {
        kind: p.kind,
        x: p.x,
        z: p.z,
        y: world.height(p.x, p.z),
        vx: 0,
        vz: 0,
        vy: 0,
        r: spec[0],
        mass: spec[1],
        yaw: Math.random() * 6,
        q: new THREE.Quaternion(),
        tip: 0,
        tipDir: 0,
        wobble: 0,
        wobbleV: 0,
        home: { x: p.x, z: p.z },
      };
    });
  }

  /** returns the strongest impact this step (for sound) */
  step(dt: number, car: Car, world: StaticWorld): { kind: Body['kind']; strength: number } | null {
    let loudest: { kind: Body['kind']; strength: number } | null = null;
    for (const b of this.bodies) {
      // car contact
      const dx = b.x - car.x;
      const dz = b.z - car.z;
      const d = Math.hypot(dx, dz);
      const min = b.r + car.radius;
      if (d < min && d > 1e-4 && Math.abs(car.y - b.y) < 1.6) {
        const nx = dx / d;
        const nz = dz / d;
        b.x += nx * (min - d);
        b.z += nz * (min - d);
        const rel = (car.vx - b.vx) * nx + (car.vz - b.vz) * nz;
        if (rel > 0) {
          const k = (2 * 6) / (6 + b.mass); // the car is much heavier
          b.vx += nx * rel * k + car.vx * 0.15;
          b.vz += nz * rel * k + car.vz * 0.15;
          if (b.kind === 'basketball' || b.kind === 'soccer') b.vy = Math.min(9, 2.5 + rel * 0.55);
          if (b.kind === 'cone' && rel > 1.5) {
            b.tip = Math.max(b.tip, 0.01);
            b.tipDir = Math.atan2(nx, nz);
          }
          if (b.kind === 'sign') b.wobbleV += rel * 1.6;
          // a heavy crate slows the car a touch
          if (b.kind === 'crate') {
            car.vx *= 0.92;
            car.vz *= 0.92;
          }
          if (!loudest || rel > loudest.strength) loudest = { kind: b.kind, strength: rel };
        }
      }
      // integrate
      const ground = world.height(b.x, b.z);
      const rolling = b.kind === 'basketball' || b.kind === 'soccer';
      if (rolling) {
        b.vy -= GRAVITY * dt;
        b.y += b.vy * dt;
        if (b.y <= ground) {
          b.y = ground;
          if (b.vy < -1.5) {
            b.vy = -b.vy * 0.62;
            if (!loudest || -b.vy > (loudest?.strength ?? 0)) loudest = { kind: b.kind, strength: Math.abs(b.vy) * 0.5 };
          } else b.vy = 0;
        }
      } else b.y = ground;
      const fr = b.kind === 'crate' ? 4 : b.kind === 'sign' ? 3 : b.kind === 'cone' ? (b.tip > 0.5 ? 2.4 : 3) : b.y > ground + 0.01 ? 0.1 : 0.45;
      b.vx *= Math.exp(-fr * dt);
      b.vz *= Math.exp(-fr * dt);
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      const p = { x: b.x, z: b.z };
      const hit = world.resolve(p, b.r, b.y);
      if (hit) {
        b.x = p.x;
        b.z = p.z;
        const vn = b.vx * hit.nx + b.vz * hit.nz;
        if (vn < 0) {
          b.vx -= 1.6 * vn * hit.nx;
          b.vz -= 1.6 * vn * hit.nz;
        }
      }
      // rolling rotation: axis perpendicular to motion, on the ground plane
      const sp = Math.hypot(b.vx, b.vz);
      if (rolling && sp > 0.01) {
        const ang = (sp * dt) / b.r;
        _axis.set(b.vz / sp, 0, -b.vx / sp);
        _dq.setFromAxisAngle(_axis, ang);
        b.q.premultiply(_dq);
      }
      if (b.kind === 'crate') b.yaw += (b.vx * 0.3 - b.vz * 0.2) * dt;
      if (b.tip > 0 && b.tip < 1) b.tip = Math.min(1, b.tip + dt * 4);
      if (b.kind === 'sign') {
        b.wobbleV += (-b.wobble * 40 - b.wobbleV * 3) * dt;
        b.wobble += b.wobbleV * dt;
        b.wobble = Math.max(-1.1, Math.min(1.1, b.wobble));
      }
    }
    // prop-prop separation (few dozen bodies)
    const B = this.bodies;
    for (let i = 0; i < B.length; i++)
      for (let j = i + 1; j < B.length; j++) {
        const a = B[i];
        const c = B[j];
        const dx = c.x - a.x;
        const dz = c.z - a.z;
        const d = Math.hypot(dx, dz);
        const min = a.r + c.r;
        if (d < min && d > 1e-4) {
          const nx = dx / d;
          const nz = dz / d;
          const push = (min - d) / 2;
          a.x -= nx * push;
          a.z -= nz * push;
          c.x += nx * push;
          c.z += nz * push;
          const rel = (a.vx - c.vx) * nx + (a.vz - c.vz) * nz;
          if (rel > 0) {
            const ta = (2 * c.mass) / (a.mass + c.mass);
            const tc = (2 * a.mass) / (a.mass + c.mass);
            a.vx -= rel * nx * ta * 0.8;
            a.vz -= rel * nz * ta * 0.8;
            c.vx += rel * nx * tc * 0.8;
            c.vz += rel * nz * tc * 0.8;
          }
        }
      }
    return loudest;
  }

  /** Put everything back where it started. */
  reset(world: StaticWorld) {
    for (const b of this.bodies) {
      Object.assign(b, { x: b.home.x, z: b.home.z, vx: 0, vz: 0, vy: 0, tip: 0, wobble: 0, wobbleV: 0 });
      b.q.identity();
      b.y = world.height(b.x, b.z);
    }
  }
}

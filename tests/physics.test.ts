import { describe, expect, it } from 'vitest';
import { Car, Props, StaticWorld } from '../src/world/physics';
import { buildPlan, CURB_H } from '../src/world/layout';

const plan = buildPlan();
const ramp = { x: 0, z: 20, len: 5, wid: 3, h: 1, rot: 0 };
const world = new StaticWorld([{ x0: -5, x1: 5, z0: 40, z1: 50, h: 10 }], [], [{ x0: 100, x1: 110, z0: 0, z1: 10 }], [ramp]);
const drive = (car: Car, secs: number, input = { throttle: 1, steer: 0, boost: false, brake: false }) => {
  for (let i = 0; i < secs * 120; i++) car.step(1 / 120, input, world);
};

describe('car physics', () => {
  it('accelerates forward along its heading and tops out', () => {
    const car = new Car();
    car.place(0, -30, 0, world);
    drive(car, 3);
    expect(car.z).toBeGreaterThan(-30 + 10);
    expect(car.speed()).toBeLessThanOrEqual(13);
    expect(Math.abs(car.x)).toBeLessThan(0.01);
  });
  // Seen from above with north (-z) at the top of the screen and east (+x) on the right, the
  // driver's right-hand side for heading h is (-cos h, sin h). D / Right arrow must turn toward it
  // and A / Left arrow away from it, in every direction of travel.
  for (const [name, h] of [['south', 0], ['east', Math.PI / 2], ['north', Math.PI], ['west', -Math.PI / 2]] as const) {
    for (const [key, steer] of [['D / Right', 1], ['A / Left', -1]] as const) {
      it(`steers: ${key} turns ${steer > 0 ? 'right' : 'left'} while driving ${name}`, () => {
        const car = new Car();
        car.place(-60, -60, h, world);
        drive(car, 1.2, { throttle: 1, steer, boost: false, brake: false });
        const right = { x: -Math.cos(h), z: Math.sin(h) };
        const side = (car.x + 60) * right.x + (car.z + 60) * right.z;
        expect(Math.sign(side)).toBe(steer);
        expect(Math.abs(side)).toBeGreaterThan(1);
      });
    }
  }
  it('cannot drive through a building', () => {
    const car = new Car();
    car.place(0, 26, 0, world);
    drive(car, 6);
    expect(car.z).toBeLessThan(40 - car.radius + 0.05);
  });
  it('leaves the top of a ramp in the air and lands again', () => {
    const car = new Car();
    car.place(0, 5, 0, world);
    let airborne = false;
    for (let i = 0; i < 4 * 120; i++) {
      car.step(1 / 120, { throttle: 1, steer: 0, boost: true, brake: false }, world);
      if (!car.grounded) airborne = true;
      if (car.z > 32) break;
    }
    expect(airborne).toBe(true);
    drive(car, 1, { throttle: 0, steer: 0, boost: false, brake: true });
    expect(car.grounded).toBe(true);
  });
  it('steps up onto sidewalks', () => {
    expect(world.height(105, 5)).toBeCloseTo(CURB_H);
    expect(world.height(90, 5)).toBe(0);
  });
});

describe('props', () => {
  it('a ball the car hits flies off and keeps rolling', () => {
    const w = new StaticWorld([], [], [], []);
    const props = new Props({ ...plan, props: [{ kind: 'basketball', x: 0, z: 5 }] }, w);
    const car = new Car();
    car.place(0, 0, 0, w);
    for (let i = 0; i < 120; i++) {
      car.step(1 / 120, { throttle: 1, steer: 0, boost: false, brake: false }, w);
      props.step(1 / 120, car, w);
    }
    const b = props.bodies[0];
    expect(b.z).toBeGreaterThan(6);
    expect(Math.hypot(b.vx, b.vz)).toBeGreaterThan(0.5);
  });
  it('reset puts every prop back home', () => {
    const w = new StaticWorld([], [], [], []);
    const props = new Props(plan, w);
    props.bodies[0].x += 20;
    props.reset(w);
    expect(props.bodies[0].x).toBe(plan.props[0].x);
  });
});

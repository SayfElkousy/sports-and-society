import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BOUNDS, buildPlan, footprint, buildingHeight } from '../src/world/layout';
import { EXHIBIT_TOTAL, nearestStop, PLACES, STOPS, visitedCount } from '../src/content/stops';
import { DESIGN } from '../src/content/presentation';
import { DEFAULTS, PLACE_IDS } from '../src/state/model';
import { aim, arc, clearRise, fitFov, flightSeconds, TourCam } from '../src/world/tourCam';

const plan = buildPlan();
const solid = (x: number, y: number, z: number, m = 0) =>
  plan.buildings.some((b) => {
    const f = footprint(b);
    return y < buildingHeight(b) && x > f.x0 - m && x < f.x1 + m && z > f.z0 - m && z < f.z1 + m;
  });

describe('presentation mode: the stops', () => {
  it('covers every exhibit once, in order', () => {
    expect(STOPS.map((s) => s.id)).toEqual(['global-game', 'build-body', 'surface', 'clubhouse', 'attention']);
    expect(STOPS.map((s) => s.n)).toEqual(STOPS.map((_, i) => i + 1));
    expect(EXHIBIT_TOTAL).toBe(5);
    // every place keeps its spot in the city; only exhibits are numbered
    expect(plan.exhibits.map((e) => e.id).sort()).toEqual([...PLACE_IDS].sort());
    expect(plan.exhibits.filter((e) => e.n).map((e) => e.n).sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it('no camera stands inside a building', () => {
    for (const s of PLACES)
      for (const shot of [s.shot, ...(DESIGN[s.id] ? [DESIGN[s.id]!.title, DESIGN[s.id]!.sources, ...Object.values(DESIGN[s.id]!.steps).map((d) => d.shot)] : [])])
        for (const v of [shot, shot.tall].filter(Boolean)) if (!shot.inGym && !shot.indoor) expect(solid(v!.p[0], v!.p[1], v!.p[2]), `${s.id} ${v!.p}`).toBe(false);
  });
  it('every place puts the car on open ground inside the city', () => {
    for (const s of PLACES) {
      expect(solid(s.drive.x, 1, s.drive.z, 1), s.id).toBe(false);
      expect(s.drive.x > BOUNDS.x0 && s.drive.x < BOUNDS.x1 && s.drive.z > BOUNDS.z0 && s.drive.z < BOUNDS.z1, s.id).toBe(true);
    }
  });
  it('every exhibit step has a camera', () => {
    for (const s of STOPS) for (const st of s.exhibit!.steps) expect(DESIGN[s.id]?.steps[st.id], `${s.id} ${st.id}`).toBeTruthy();
  });
  it('opens at the stop the car is nearest, and counts visits once', () => {
    expect(nearestStop(plan.spawn.x, plan.spawn.z)).toBe('spectacle');
    expect(nearestStop(62, -36)).toBe('build-body');
    const s = structuredClone(DEFAULTS);
    expect(visitedCount(s)).toBe(0);
    s.entered.surface = true;
    expect(visitedCount(s)).toBe(1);
  });
  it('both stadiums sit clear of every building', () => {
    for (const b of [plan.stadium, plan.football])
      for (const q of plan.buildings) {
        const f = footprint(q);
        const hit = f.x0 < b.x + b.w / 2 && f.x1 > b.x - b.w / 2 && f.z0 < b.z + b.d / 2 && f.z1 > b.z - b.d / 2;
        expect(hit, q.id).toBe(false);
      }
  });
});

describe('the tour camera', () => {
  const shot = (p: [number, number, number], t: [number, number, number]) => ({ p: new THREE.Vector3(...p), ...aim(new THREE.Vector3(...p), new THREE.Vector3(...t)), fov: 46 });
  it('arrives exactly, then calls back once', () => {
    const c = new TourCam();
    c.pos.set(0, 5, 0);
    let done = 0;
    const to = shot([80, 6, -40], [90, 8, -50]);
    c.fly(to, { instant: false, solid: () => false, done: () => done++ });
    for (let i = 0; i < 400; i++) c.update(1 / 60, false);
    expect(done).toBe(1);
    expect(c.pos.distanceTo(to.p)).toBeLessThan(1e-6);
    expect(Math.sin(c.yaw - to.yaw)).toBeCloseTo(0, 6);
    expect(c.pitch).toBeCloseTo(to.pitch, 6);
  });
  it('an interrupted flight does not report arriving', () => {
    const c = new TourCam();
    let first = 0;
    c.fly(shot([60, 6, 0], [0, 6, 0]), { instant: false, solid: () => false, done: () => first++ });
    c.update(0.5, false);
    c.fly(shot([0, 6, 60], [0, 6, 0]), { instant: false, solid: () => false });
    for (let i = 0; i < 400; i++) c.update(1 / 60, false);
    expect(first).toBe(0);
  });
  it('a cut is immediate', () => {
    const c = new TourCam();
    c.fly(shot([60, 6, 0], [0, 6, 0]), { instant: true, solid: () => false });
    expect(c.flying).toBe(false);
    expect(c.pos.x).toBe(60);
  });
  it('flights between every pair of stops clear the roofs and take under five seconds', () => {
    for (const a of STOPS)
      for (const b of STOPS) {
        if (a === b) continue;
        const p = new THREE.Vector3(...a.shot.p);
        const q = new THREE.Vector3(...b.shot.p);
        const rise = clearRise(p, q, solid);
        const at = arc(p, q, rise);
        for (let i = 3; i <= 45; i++) {
          const v = at(i / 48);
          expect(solid(v.x, v.y, v.z), `${a.id}→${b.id} at ${i}/48`).toBe(false);
        }
        expect(flightSeconds(p.distanceTo(q))).toBeLessThan(5);
      }
  });
  it('widens the lens for narrow screens, within reason', () => {
    expect(fitFov(46, 1.8)).toBe(46);
    expect(fitFov(46, 0.6)).toBeGreaterThan(46);
    expect(fitFov(60, 0.2)).toBeLessThanOrEqual(76);
  });
});

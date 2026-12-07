import { describe, expect, it } from 'vitest';
import { BOUNDS, buildPlan, footprint, ROAD_HALF, STREET_X, STREET_Z } from '../src/world/layout';
import { HERO_SPEC } from '../src/world/heroes';
import { MURALS } from '../src/world/murals';
import { PHOTO_MURAL_KEYS, PHOTO_NAMES, photoNeeds } from '../src/world/photoMurals';
import { POWER_MURALS } from '../src/world/powerArt';
import { COURT_ART, GROUND_ART } from '../src/world/courtArt';
import { PLACE_IDS } from '../src/state/model';

const plan = buildPlan();
const inside = (x: number, z: number, f: { x0: number; x1: number; z0: number; z1: number }, m = 0) => x > f.x0 - m && x < f.x1 + m && z > f.z0 - m && z < f.z1 + m;

describe('city plan', () => {
  it('places every exhibit, each with a building or landmark', () => {
    expect(plan.exhibits.map((e) => e.id).sort()).toEqual([...PLACE_IDS].sort());
  });
  it('buildings do not overlap each other', () => {
    const fp = plan.buildings.map((b) => ({ id: b.id, ...footprint(b) }));
    const bad: string[] = [];
    for (let i = 0; i < fp.length; i++)
      for (let j = i + 1; j < fp.length; j++) {
        const a = fp[i];
        const b = fp[j];
        if (a.x0 < b.x1 - 0.3 && a.x1 > b.x0 + 0.3 && a.z0 < b.z1 - 0.3 && a.z1 > b.z0 + 0.3) bad.push(`${a.id}×${b.id}`);
      }
    expect(bad).toEqual([]);
  });
  it('exhibit stops, the spawn and every court are clear of buildings and inside the world', () => {
    const fp = plan.buildings.filter((b) => !b.backdrop).map(footprint);
    const pts = [...plan.exhibits.map((e) => ({ x: e.stop.x, z: e.stop.z, id: e.id })), { ...plan.spawn, id: 'spawn' }];
    for (const p of pts) {
      expect(fp.some((f) => inside(p.x, p.z, f, 1)), p.id).toBe(false);
      expect(p.x > BOUNDS.x0 && p.x < BOUNDS.x1 && p.z > BOUNDS.z0 && p.z < BOUNDS.z1).toBe(true);
    }
    for (const c of plan.courts) {
      const ew = Math.abs(Math.sin(c.rot)) > 0.5;
      const r = { x0: c.x - (ew ? c.d : c.w) / 2, x1: c.x + (ew ? c.d : c.w) / 2, z0: c.z - (ew ? c.w : c.d) / 2, z1: c.z + (ew ? c.w : c.d) / 2 };
      const hit = plan.buildings.filter((b) => !b.backdrop).find((b) => {
        const f = footprint(b);
        return f.x0 < r.x1 && f.x1 > r.x0 && f.z0 < r.z1 && f.z1 > r.z0;
      });
      expect(hit?.id, `${c.kind}@${c.x},${c.z}`).toBeUndefined();
    }
  });
  it('dynamic props start outside buildings', () => {
    const fp = plan.buildings.map(footprint);
    const bad = plan.props.filter((p) => fp.some((f) => inside(p.x, p.z, f)));
    expect(bad).toEqual([]);
  });
});

import { ARTWORK_BY_ID } from '../src/content/artworks';

describe('artworks and landmarks', () => {
  it('every placed spot has content, and sits inside the world', () => {
    for (const s of plan.spots) {
      if (s.spot && s.spot !== 'subway') expect(ARTWORK_BY_ID[s.spot], s.key).toBeDefined();
      expect(s.x > BOUNDS.x0 - 4 && s.x < BOUNDS.x1 + 4 && s.z > BOUNDS.z0 - 4 && s.z < BOUNDS.z1 + 4, s.key).toBe(true);
    }
  });
  it('landmark stops are clear of buildings', () => {
    const fp = plan.buildings.filter((b) => !b.backdrop).map(footprint);
    for (const l of plan.landmarks) expect(fp.some((f) => inside(l.stop.x, l.stop.z, f, 0.5)), l.id).toBe(false);
  });
  it('Chilo’s and Kroc Gym exist, and Kroc Gym has a door you can drive through', () => {
    expect(plan.buildings.some((b) => b.landmark === 'chilos')).toBe(true);
    const kroc = plan.buildings.find((b) => b.landmark === 'kroc')!;
    expect(kroc).toBeDefined();
    expect(plan.kroc.door.w).toBeGreaterThan(4);
  });
  it('the city is dense and tall: most buildings have four or more floors, some ten or more', () => {
    const real = plan.buildings.filter((b) => !b.backdrop && !b.landmark);
    expect(real.filter((b) => b.floors >= 4).length / real.length).toBeGreaterThan(0.8);
    expect(real.some((b) => b.floors >= 10)).toBe(true);
    expect(plan.skyline.length).toBeGreaterThan(60);
  });
});

describe('public art', () => {
  it('every hero mural found its wall, has a painter, and is big enough to see from a block away', () => {
    for (const h of HERO_SPEC) expect(plan.heroes.some((x) => x.key === h.key), h.key).toBe(true);
    for (const h of plan.heroes) {
      if (h.key.startsWith('power-')) expect(POWER_MURALS[h.key], h.key).toBeDefined();
      else if (!h.key.startsWith('wall-')) expect(MURALS[h.key], h.key).toBeDefined();
      expect(h.w, h.key).toBeGreaterThan(4.9);
      expect(h.h, h.key).toBeGreaterThan(2);
    }
  });
  it('paints far more walls than before', () => {
    expect(buildPlan().heroes.length).toBeGreaterThan(40);
  });
  it('gives every hero wall a photograph that exists', () => {
    for (const h of buildPlan().heroes) if (!h.key.startsWith('wall-') && !h.key.startsWith('power-')) expect(PHOTO_MURAL_KEYS, h.key).toContain(h.key);
    for (const key of PHOTO_MURAL_KEYS) for (const n of photoNeeds(key)) expect(PHOTO_NAMES, `${key} needs ${n}`).toContain(n);
  });

  it('every painted court and ground patch has a painter', () => {
    for (const c of plan.courts) if (c.art) expect(COURT_ART[c.art], c.art).toBeDefined();
    for (const g of plan.grounds) expect(GROUND_ART[g.art], g.art).toBeDefined();
  });
  it('nobody in the crowd stands inside a building or in the road', () => {
    const road = (x: number, z: number) => STREET_X.some((s) => Math.abs(s - x) < ROAD_HALF) || STREET_Z.some((s) => Math.abs(s - z) < ROAD_HALF);
    for (const p of plan.crowd) {
      const b = plan.buildings.find((q) => {
        const f = footprint(q);
        return p.x > f.x0 && p.x < f.x1 && p.z > f.z0 && p.z < f.z1;
      });
      expect(b?.id, `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBeUndefined();
      expect(road(p.x, p.z), `road ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(false);
    }
  });
});

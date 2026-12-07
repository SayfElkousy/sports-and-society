import { describe, expect, it } from 'vitest';
import { createStorage, DEFAULTS, PLACE_IDS, migrate, STORAGE_KEY } from '../src/state/model';
import { hrefFor, parseHash } from '../src/router';
import { PARK_OVERLAYS } from '../src/world/art';

describe('state and storage', () => {
  it('keeps everything the author typed through every version', () => {
    const v3 = { v: 3, statement: { c_thesis: 'mine', meta_name: 'me' }, self: { carries: 'this' }, reflections: { 'team-doctor': 'a thought' }, entered: { 'team-doctor': true }, prefs: { motion: 'reduce' } };
    const m = migrate(v3);
    expect(m.v).toBe(4);
    expect(m.statement).toEqual({ c_thesis: 'mine', meta_name: 'me' });
    expect(m.self).toEqual({ carries: 'this' });
    expect(m.reflections['team-doctor']).toBe('a thought');
    expect(m.prefs.motion).toBe('reduce');
    expect(Object.keys(m.entered).sort()).toEqual([...PLACE_IDS].sort());
  });
  it('v1 and v2 saves keep author fields', () => {
    expect(migrate({ v: 1, statement: { meta_name: 'x', other: 'y' } }).statement).toEqual({ meta_name: 'x' });
    expect(migrate({ v: 2, statement: { c_question: 'q' }, self: { a: 'b' } }).statement).toEqual({ c_question: 'q' });
  });
  it('survives bad data', () => {
    for (const bad of [null, 3, 'x', [], { v: 4, entered: 'no', prefs: { motion: 'sideways', quality: 9 } }]) {
      const m = migrate(bad);
      expect(m.v).toBe(4);
      expect(m.prefs.motion).toBe('system');
      expect(m.prefs.quality).toBe('auto');
    }
  });
  it('round-trips through storage', () => {
    const mem = new Map<string, string>();
    const st = createStorage({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) } as unknown as Storage);
    const s = structuredClone(DEFAULTS);
    s.entered.surface = true;
    expect(st.save(s)).toBe(true);
    expect(mem.has(STORAGE_KEY)).toBe(true);
    expect(st.load().entered.surface).toBe(true);
  });
});

describe('links', () => {
  it('opens exhibits by name and number, and older links land somewhere sensible', () => {
    expect(parseHash('#/exhibit/surface')).toEqual({ name: 'exhibit', id: 'surface' });
    expect(parseHash('#/exhibit/2')).toEqual({ name: 'exhibit', id: 'build-body' });
    expect(parseHash('#/exhibit/ufc')).toEqual({ name: 'exhibit', id: 'build-body' });
    expect(parseHash('#/exhibit/golf')).toEqual({ name: 'exhibit', id: 'clubhouse' });
    expect(parseHash('#/exhibit/9')).toEqual({ name: 'city' });
    expect(parseHash('#/place/who-protects')).toEqual({ name: 'exhibit', id: 'who-protects' });
    expect(hrefFor({ name: 'exhibit', id: 'surface' })).toBe('#/exhibit/football');
    expect(hrefFor({ name: 'exhibit', id: 'person' })).toBe('#/place/person');
    expect(parseHash('#/exhibit/energy-partner')).toEqual({ name: 'exhibit', id: 'global-game' });
    expect(parseHash('#/research')).toEqual({ name: 'doc', page: 'sources' });
    expect(parseHash('#/nonsense')).toEqual({ name: 'city' });
  });
});

it('the statue carries six layers', () => expect(PARK_OVERLAYS.length).toBe(6));

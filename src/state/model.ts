export const PLACE_IDS = ['spectacle', 'global-game', 'build-body', 'who-protects', 'surface', 'clubhouse', 'attention', 'ratings', 'person'] as const;
export type PlaceId = (typeof PLACE_IDS)[number];

export const SCHEMA_VERSION = 4;
export const STORAGE_KEY = 'behind-the-rating';

/** The single shared state model, saved locally in the visitor's browser. No account, no server. */
export interface VisitState {
  v: number;
  /** exhibits visited, by car or in Presentation Mode */
  entered: Record<PlaceId, boolean>;
  /** exhibits whose interaction has been used */
  tried: Record<PlaceId, boolean>;
  reflections: Record<string, string>;
  statement: Record<string, string>;
  self: Record<string, string>;
  prefs: { motion: 'system' | 'reduce' | 'full'; sound: boolean; captions: boolean; quality: 'auto' | 'low' | 'medium' | 'high'; seenIntro: boolean };
}

const flags = <T,>(v: T) => Object.fromEntries(PLACE_IDS.map((id) => [id, structuredClone(v)])) as Record<PlaceId, T>;

export const DEFAULTS: VisitState = {
  v: SCHEMA_VERSION,
  entered: flags(false),
  tried: flags(false),
  reflections: {},
  statement: {},
  self: {},
  prefs: { motion: 'system', sound: false, captions: true, quality: 'auto', seenIntro: false },
};

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Deep-merge saved data over defaults so a partial or older save never crashes the app. */
function mergeDefaults<T>(base: T, saved: unknown): T {
  if (Array.isArray(base)) return (Array.isArray(saved) ? saved : base) as T;
  if (!isObj(base) || !isObj(saved)) {
    return (saved !== undefined && saved !== null && typeof saved === typeof base) || (base === null && saved !== undefined)
      ? (saved as T)
      : base;
  }
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const key of Object.keys(base as Record<string, unknown>)) {
    if (key in saved) out[key] = mergeDefaults((base as Record<string, unknown>)[key], saved[key]);
  }
  // Free-form maps (statement, self, reflections) keep keys the defaults don't list.
  return out as T;
}

/** Statement fields that belong to the author and survive any schema change. */
const AUTHOR_FIELDS = ['meta_name', 'meta_course', 'course1', 'course2'];

/**
 * Versioned migrations. Never silently drop the author's own writing.
 * v1 (the 2026-11-21 roster-night game) → v2 (the seven rating exhibits) → v3 (the seven case files, 2026-11-27):
 * each redesign replaced the exhibits themselves, so only the author's fields, self-assessment and preferences carry over.
 * Text the author typed into the statement, self-assessment or a reflection is kept through every version.
 */
export function migrate(raw: unknown): VisitState {
  if (!isObj(raw)) return structuredClone(DEFAULTS);
  let data: Record<string, unknown> = { ...raw };
  if (data.v === undefined && isObj(data.projectStatement)) data.statement = data.projectStatement;
  if (data.v === undefined || data.v === 1) {
    const st = isObj(data.statement) ? data.statement : {};
    const keep = Object.fromEntries(AUTHOR_FIELDS.filter((k) => typeof st[k] === 'string').map((k) => [k, st[k]]));
    const prefs = isObj(data.prefs) ? { motion: data.prefs.motion } : undefined;
    data = { v: 2, statement: keep, self: isObj(data.self) ? data.self : {}, ...(prefs ? { prefs } : {}) };
  }
  if (data.v === 2) {
    data = { v: 3, statement: isObj(data.statement) ? data.statement : {}, self: isObj(data.self) ? data.self : {}, ...(isObj(data.prefs) ? { prefs: data.prefs } : {}) };
  }
  if (data.v === 3) {
    // v4 (2026-11-30): the exhibits were rebuilt around the author's own writing. Everything typed into the site is kept.
    data = { v: 4, statement: isObj(data.statement) ? data.statement : {}, self: isObj(data.self) ? data.self : {}, reflections: isObj(data.reflections) ? data.reflections : {}, ...(isObj(data.prefs) ? { prefs: data.prefs } : {}) };
  }
  const merged = mergeDefaults(structuredClone(DEFAULTS), data);
  for (const key of ['statement', 'self', 'reflections'] as const) {
    const src = data[key];
    if (isObj(src)) for (const [k, v] of Object.entries(src)) if (typeof v === 'string') (merged[key] as Record<string, string>)[k] = v;
  }
  if (!['system', 'reduce', 'full'].includes(merged.prefs.motion)) merged.prefs.motion = 'system';
  if (!['auto', 'low', 'medium', 'high'].includes(merged.prefs.quality)) merged.prefs.quality = 'auto';
  merged.v = SCHEMA_VERSION;
  return merged;
}

export interface Storage {
  available: boolean;
  load(): VisitState;
  save(s: VisitState): boolean;
  clear(): void;
}

export function createStorage(backend: globalThis.Storage | null = safeLocalStorage()): Storage {
  return {
    available: backend !== null,
    load() {
      if (!backend) return structuredClone(DEFAULTS);
      try {
        const raw = backend.getItem(STORAGE_KEY);
        return raw ? migrate(JSON.parse(raw)) : structuredClone(DEFAULTS);
      } catch {
        return structuredClone(DEFAULTS);
      }
    },
    save(s) {
      if (!backend) return false;
      try {
        backend.setItem(STORAGE_KEY, JSON.stringify(s));
        return true;
      } catch {
        return false;
      }
    },
    clear() {
      try {
        backend?.removeItem(STORAGE_KEY);
      } catch {
        /* storage unavailable: nothing to clear */
      }
    },
  };
}

function safeLocalStorage(): globalThis.Storage | null {
  try {
    const ls = window.localStorage;
    const probe = '__btr_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    return null;
  }
}

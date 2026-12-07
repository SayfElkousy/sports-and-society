import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createStorage, DEFAULTS, type PlaceId, type VisitState } from './model';

interface Store {
  state: VisitState;
  update: (fn: (s: VisitState) => VisitState) => void;
  tried: (id: PlaceId) => void;
  /** one shared record of visits for Explore Mode and Presentation Mode */
  visit: (id: PlaceId) => void;
  setReflection: (id: string, text: string) => void;
  storageOk: boolean;
  resetVisit: () => void;
  eraseAll: () => void;
  reducedMotion: boolean;
}

const Ctx = createContext<Store | null>(null);

function useSystemReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(query).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const on = () => setReduce(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return reduce;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const storage = useRef(createStorage()).current;
  const [state, setState] = useState<VisitState>(() => storage.load());
  const [storageOk, setStorageOk] = useState(storage.available);
  const systemReduce = useSystemReducedMotion();

  // Save on every change (the state is a few KB), so a refresh right after a choice never loses it.
  useEffect(() => {
    setStorageOk(storage.save(state));
  }, [state, storage]);

  const update = useCallback((fn: (s: VisitState) => VisitState) => setState((s) => fn(s)), []);
  const tried = useCallback((id: PlaceId) => setState((s) => (s.tried[id] ? s : { ...s, tried: { ...s.tried, [id]: true } })), []);
  const visit = useCallback((id: PlaceId) => setState((s) => (s.entered[id] ? s : { ...s, entered: { ...s.entered, [id]: true } })), []);
  const setReflection = useCallback(
    (id: string, text: string) => setState((s) => ({ ...s, reflections: { ...s.reflections, [id]: text } })),
    [],
  );
  const resetVisit = useCallback(() => {
    // Keeps the author's project statement and self-assessment; clears exhibit progress and reflections.
    setState((s) => ({ ...structuredClone(DEFAULTS), statement: s.statement, self: s.self, prefs: s.prefs }));
  }, []);
  const eraseAll = useCallback(() => {
    storage.clear();
    setState(structuredClone(DEFAULTS));
  }, [storage]);

  const reducedMotion = state.prefs.motion === 'reduce' || (state.prefs.motion === 'system' && systemReduce);
  useEffect(() => {
    document.documentElement.dataset.motion = reducedMotion ? 'reduce' : 'full';
  }, [reducedMotion]);

  const value = useMemo(
    () => ({ state, update, tried, visit, setReflection, storageOk, resetVisit, eraseAll, reducedMotion }),
    [state, update, tried, visit, setReflection, storageOk, resetVisit, eraseAll, reducedMotion],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside provider');
  return s;
}

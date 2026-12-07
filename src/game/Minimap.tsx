import { useEffect, useRef, useState } from 'react';
import type { CityPlan } from '../world/layout';
import type { PlaceId } from '../state/model';
import { drawCityMap, exhibitAt, MAP_BOUNDS, type MapView } from './mapDraw';
import { LANDMARK_PLACES, nameOf, STOPS, subtitleOf, titleOf } from '../content/stops';
import { LINES } from '../content/syllabus';

type PlayerFn = () => { x: number; z: number; heading: number } | null;

/** Small live map, bottom right. Click a numbered marker to travel there. */
export function Minimap({ plan, player, entered, onPick }: { plan: CityPlan; player: PlayerFn; entered: Record<PlaceId, boolean>; onPick: (id: PlaceId) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const view = useRef<MapView>({ scale: 0.8, cx: 0, cz: 0, w: 200, h: 186 });
  useEffect(() => {
    const cv = ref.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const v = view.current;
    cv.width = v.w * dpr;
    cv.height = v.h * dpr;
    const c = cv.getContext('2d')!;
    let raf = 0;
    let last = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 100) return; // 10 fps is plenty for a map
      last = t;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawCityMap(c, plan, v, { entered, player: player(), detail: false });
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [plan, player, entered]);
  return (
    <div className="minimap sketch-border">
      <canvas
        ref={ref}
        style={{ width: view.current.w, height: view.current.h }}
        aria-hidden="true"
        onClick={(e) => {
          const r = (e.target as HTMLCanvasElement).getBoundingClientRect();
          const id = exhibitAt(plan, view.current, e.clientX - r.left, e.clientY - r.top);
          if (id) onPick(id);
        }}
      />
      <p className="minimap__n">N ↑</p>
    </div>
  );
}

/** Full illustrated map with a keyboard-accessible exhibit list. Also the no-WebGL fallback. */
export function CityMap({ plan, player, entered, onPick, onClose, fallback, onLandmark }: { plan: CityPlan; player: PlayerFn; entered: Record<PlaceId, boolean>; onPick: (id: PlaceId) => void; onClose?: () => void; fallback?: boolean; onLandmark?: (id: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<PlaceId | null>(null);
  const view = useRef<MapView>({ scale: 2.4, cx: 0, cz: 0, w: 560, h: 520 });
  useEffect(() => {
    const cv = ref.current!;
    const el = wrap.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const c = cv.getContext('2d')!;
    const paint = () => {
      const w = el.clientWidth;
      const h = Math.min(el.clientWidth * 0.93, window.innerHeight * 0.68);
      const scale = Math.min(w / (MAP_BOUNDS.x1 - MAP_BOUNDS.x0), h / (MAP_BOUNDS.z1 - MAP_BOUNDS.z0));
      view.current = { scale, cx: 0, cz: 0, w, h };
      cv.width = w * dpr;
      cv.height = h * dpr;
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawCityMap(c, plan, view.current, { entered, hover, labels: true, player: player(), detail: true });
    };
    paint();
    window.addEventListener('resize', paint);
    return () => window.removeEventListener('resize', paint);
  }, [plan, entered, hover, player]);
  return (
    <div className={`citymap ${fallback ? 'citymap--fallback' : ''}`}>
      <div className="citymap__head">
        <div>
          <p className="ui-eyebrow">{fallback ? 'Sports and Society · map edition' : 'Sports City'}</p>
          <h2 className="citymap__h" id="citymap-h">
            {fallback ? 'The Oligarchy in Sports' : 'City map'}
          </h2>
          {fallback && <p className="citymap__dek">Your browser could not start the 3D city, so here is the same city as an illustrated map. Every exhibit, document and source is the same.</p>}
        </div>
        {onClose && (
          <button type="button" className="ui-btn" onClick={onClose}>
            Close map <kbd>M</kbd>
          </button>
        )}
      </div>
      <div className="citymap__body">
        <div ref={wrap} className="citymap__canvas sketch-border">
          <canvas
            ref={ref}
            aria-hidden="true"
            onMouseMove={(e) => {
              const r = (e.target as HTMLCanvasElement).getBoundingClientRect();
              setHover(exhibitAt(plan, view.current, e.clientX - r.left, e.clientY - r.top));
            }}
            onClick={(e) => {
              const r = (e.target as HTMLCanvasElement).getBoundingClientRect();
              const id = exhibitAt(plan, view.current, e.clientX - r.left, e.clientY - r.top);
              if (id) onPick(id);
            }}
            style={{ cursor: hover ? 'pointer' : 'default' }}
          />
        </div>
        <ol className="citymap__list" aria-labelledby="citymap-h">
          {STOPS.map((e) => (
            <li key={e.id}>
              <button type="button" className={`maprow ${hover === e.id ? 'is-hover' : ''}`} onClick={() => onPick(e.id)} onMouseEnter={() => setHover(e.id)} onMouseLeave={() => setHover(null)}>
                <span className={`maprow__n ${entered[e.id] ? 'is-done' : ''}`}>{e.n}</span>
                <span className="maprow__t">
                  <strong>{titleOf(e.id)}</strong>
                  <span>{subtitleOf(e.id)}</span>
                </span>
                <span className="maprow__go" aria-hidden="true">
                  {fallback ? 'Open' : 'Go'} →
                </span>
              </button>
            </li>
          ))}
          {!fallback && (
            <li className="citymap__landmarks">
              <p className="ui-eyebrow">Around the city</p>
              <div className="citymap__lm">
                {LANDMARK_PLACES.map((id) => (
                  <button key={id} type="button" className="ui-btn ui-btn--sm" onClick={() => onPick(id)}>
                    {nameOf(id)}
                  </button>
                ))}
              </div>
            </li>
          )}
          {onLandmark && (
            <li className="citymap__landmarks">
              <p className="ui-eyebrow">Landmarks · ride the subway</p>
              <div className="citymap__lm">
                {plan.landmarks.map((l) => (
                  <button key={l.id} type="button" className="ui-btn ui-btn--sm" onClick={() => onLandmark(l.id)}>
                    {l.name}
                  </button>
                ))}
              </div>
              <ul className="citymap__lines">
                {LINES.map((L) => (
                  <li key={L.id}>
                    <span className="spot__bullet spot__bullet--sm" style={{ background: L.color }}>
                      {L.name[0]}
                    </span>{' '}
                    <strong>{L.name}</strong> <span className="muted">{L.about}</span>
                  </li>
                ))}
              </ul>
            </li>
          )}
          <li className="citymap__docs">
            <a href="#/guide">Museum guide</a> · <a href="#/sources">Sources</a> · <a href="#/statement">Project statement</a> · <a href="#/about">About</a>
          </li>
        </ol>
      </div>
    </div>
  );
}

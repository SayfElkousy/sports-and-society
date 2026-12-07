import { useEffect, useRef } from 'react';
import type { World } from '../../world/World';

export interface Pin {
  id: string;
  label: string;
  /** a fixed point in the city, or one that moves */
  at: [number, number, number] | (() => [number, number, number]);
  tone?: 'dark' | 'light';
}

/** Labels pinned to points in the 3D city. They follow the camera; they never cover the panel. */
export function Pins({ world, pins }: { world: World; pins: Pin[] }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const place = () => {
      raf = requestAnimationFrame(place);
      const els = box.current?.children;
      if (!els) return;
      pins.forEach((p, i) => {
        const el = els[i] as HTMLElement | undefined;
        if (!el) return;
        const s = world.project(typeof p.at === 'function' ? p.at() : p.at);
        el.style.visibility = s && !world.tourFlying ? 'visible' : 'hidden';
        if (s) el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(s.y)}px)`;
      });
    };
    place();
    return () => cancelAnimationFrame(raf);
  }, [world, pins]);
  return (
    <div className="pres-pins" ref={box} aria-hidden="true">
      {pins.map((p) => (
        <div key={p.id} className={`pres-pin ${p.tone === 'light' ? 'pres-pin--light' : ''}`} style={{ visibility: 'hidden' }}>
          <i />
          <span>{p.label}</span>
        </div>
      ))}
    </div>
  );
}

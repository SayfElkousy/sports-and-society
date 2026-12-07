import { useEffect, useRef, type ReactNode } from 'react';
import { exhibitAt, nameOf, showSources, stopById, titleOf } from '../content/stops';
import type { PlaceId } from '../state/model';
import { Question, Sources, Text } from './present/Writing';
/** A paper panel over the city for exhibit rooms and documents. */
export function Sheet({ children, onClose, label, wide, className = '' }: { children: ReactNode; onClose: () => void; label: string; wide?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo(0, 0);
  }, [label]);
  return (
    <div className={`sheet-wrap ${wide ? 'sheet-wrap--wide' : ''}`}>
      <button type="button" className="sheet-scrim" aria-label="Back to the city" onClick={onClose} tabIndex={-1} />
      <section className={`sheet ${className}`} role="dialog" aria-modal="false" aria-label={label} ref={ref}>
        <div className="sheet__bar">
          <p className="sheet__crumb">Sports City · {label}</p>
          <button type="button" className="ui-btn ui-btn--sm" onClick={onClose}>
            Back to the city <kbd>Esc</kbd>
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

/** The map edition (no WebGL): the same exhibit steps, without the city. */
export function ExhibitRoom({ id, onClose }: { id: PlaceId; onClose: () => void }) {
  const ex = exhibitAt(id);
  return (
    <Sheet onClose={onClose} label={titleOf(id)}>
      <article className="doc">
        <p className="ui-eyebrow">{ex ? `Exhibit ${String(stopById(id).n).padStart(2, '0')} · ${ex.venue}` : nameOf(id)}</p>
        <h1>{titleOf(id)}</h1>
        <Question id={id} className="doc__q" />
        {ex &&
          ex.steps.map((st) => (
            <section key={st.id}>
              <h2>{st.heading}</h2>
              <Text value={st.text} placeholder={st.draft ?? ''} />
            </section>
          ))}
        {ex && showSources(ex) && (
          <section>
            <h2>Sources</h2>
            <Sources id={id} />
          </section>
        )}
      </article>
    </Sheet>
  );
}

export function PauseMenu({ onClose, onPresent, sound, setSound, motion, setMotion, captions, setCaptions, quality, setQuality, onReset, stats }: {
  onClose: () => void;
  onPresent: () => void;
  sound: boolean;
  setSound: (v: boolean) => void;
  motion: 'system' | 'reduce' | 'full';
  setMotion: (v: 'system' | 'reduce' | 'full') => void;
  captions: boolean;
  setCaptions: (v: boolean) => void;
  quality: 'auto' | 'low' | 'medium' | 'high';
  setQuality: (v: 'auto' | 'low' | 'medium' | 'high') => void;
  onReset: () => void;
  stats: { fps: number; calls: number; triangles: number; dpr: number } | null;
}) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <div className="pause" role="dialog" aria-modal="true" aria-labelledby="pause-h">
      <div className="pause__card sketch-border">
        <div className="pause__head">
          <h2 id="pause-h">Paused</h2>
          <button ref={first} type="button" className="ui-btn ui-btn--primary" onClick={onClose}>
            Resume <kbd>Esc</kbd>
          </button>
        </div>
        <div className="pause__grid">
          <section>
            <h3 className="ui-eyebrow">Sports and Society: The Oligarchy in Sports</h3>
            <p className="ui-small">Drive around Sports City yourself, or let Presentation Mode take you through the four exhibits.</p>
            <p>
              <button type="button" className="ui-btn ui-btn--primary" onClick={onPresent}>
                Presentation Mode
              </button>
            </p>
          </section>
          <section>
            <h3 className="ui-eyebrow">Settings</h3>
            <label className="ui-check">
              <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Sound
            </label>
            <label className="ui-check">
              <input type="checkbox" checked={captions} onChange={(e) => setCaptions(e.target.checked)} /> Sound captions
            </label>
            <label className="ui-field">
              Motion
              <select value={motion} onChange={(e) => setMotion(e.target.value as typeof motion)}>
                <option value="system">Follow my system</option>
                <option value="reduce">Reduce motion</option>
                <option value="full">Full motion</option>
              </select>
            </label>
            <label className="ui-field">
              Graphics
              <select value={quality} onChange={(e) => setQuality(e.target.value as typeof quality)}>
                <option value="auto">Automatic</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
            <p className="ui-small">Changing graphics rebuilds the city (a few seconds).</p>
            <button type="button" className="ui-btn ui-btn--sm" onClick={onReset}>
              Reset exhibit progress…
            </button>
            {stats && (
              <p className="ui-small tabular">
                {stats.fps} fps · {stats.calls} draw calls · {Math.round(stats.triangles / 1000)}k triangles · render scale {stats.dpr}
              </p>
            )}
          </section>
          <section>
            <h3 className="ui-eyebrow">Controls</h3>
            <Controls />
          </section>
        </div>
      </div>
    </div>
  );
}

/** Every control that works, and only those (each one tested). One list for the Controls panel and the menu. */
export function Controls({ touch = false }: { touch?: boolean }) {
  return (
    <div className="ctl">
      <section>
        <h3>Drive</h3>
        <dl>
          <div><dt><kbd>W</kbd> / <kbd>↑</kbd></dt><dd>Accelerate</dd></div>
          <div><dt><kbd>S</kbd> / <kbd>↓</kbd></dt><dd>Brake, then reverse</dd></div>
          <div><dt><kbd>A</kbd> / <kbd>←</kbd></dt><dd>Steer left</dd></div>
          <div><dt><kbd>D</kbd> / <kbd>→</kbd></dt><dd>Steer right</dd></div>
          <div><dt><kbd>Shift</kbd></dt><dd>Boost</dd></div>
          <div><dt><kbd>Space</kbd></dt><dd>Brake</dd></div>
          {touch && <div><dt>Joystick · Boost · Brake</dt><dd>The same, on a touch screen</dd></div>}
        </dl>
      </section>
      <section>
        <h3>Camera</h3>
        <dl>
          <div><dt>Drag</dt><dd>Turn the camera</dd></div>
          <div><dt>Mouse wheel</dt><dd>Zoom in and out</dd></div>
        </dl>
      </section>
      <section>
        <h3>Interact</h3>
        <dl>
          <div><dt><kbd>E</kbd> / <kbd>Enter</kbd></dt><dd>Enter the exhibit you are next to</dd></div>
          <div><dt>Click an exhibit building</dt><dd>Enter it</dd></div>
          <div><dt>Click the street</dt><dd>The car drives there by itself</dd></div>
        </dl>
      </section>
      <section>
        <h3>Other</h3>
        <dl>
          <div><dt><kbd>P</kbd></dt><dd>Presentation Mode</dd></div>
          <div><dt><kbd>M</kbd></dt><dd>City map</dd></div>
          <div><dt><kbd>R</kbd></dt><dd>Reset the car to the nearest exhibit</dd></div>
          <div><dt><kbd>H</kbd> / <kbd>?</kbd></dt><dd>These controls</dd></div>
          <div><dt><kbd>Esc</kbd></dt><dd>Close, or open the menu and settings</dd></div>
        </dl>
      </section>
      <section>
        <h3>In an exhibit or Presentation Mode</h3>
        <dl>
          <div><dt><kbd>→</kbd> / <kbd>Space</kbd></dt><dd>Next</dd></div>
          <div><dt><kbd>←</kbd></dt><dd>Back</dd></div>
          <div><dt><kbd>Esc</kbd></dt><dd>Exit</dd></div>
        </dl>
      </section>
    </div>
  );
}

/** The Controls panel (the ? button, or H). */
export function ControlsPanel({ onClose, touch }: { onClose: () => void; touch: boolean }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <div className="pause" role="dialog" aria-modal="true" aria-labelledby="ctl-h">
      <div className="pause__card sketch-border ctl-card">
        <div className="pause__head">
          <h2 id="ctl-h">Controls</h2>
          <button ref={first} type="button" className="ui-btn ui-btn--primary" onClick={onClose}>
            Close <kbd>Esc</kbd>
          </button>
        </div>
        <Controls touch={touch} />
      </div>
    </div>
  );
}

import { useEffect, useRef } from 'react';
import { OPENING, PROJECT } from '../content/exhibits';
import { Text } from './present/Writing';
import { written } from '../content/placeholders';

/** The first thing anyone sees: the project's title and author, then one way in. Loading tracks real initialisation. */
export function Loading({ p, label, ready, onEnter }: { p: number; label: string; ready: boolean; onEnter: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ready) btn.current?.focus();
  }, [ready]);
  const pct = Math.round(p * 100);
  return (
    <div className="opening" role="dialog" aria-modal="true" aria-labelledby="opening-h">
      <div className="opening__in">
        <h1 id="opening-h" className="opening__h">
          <span>{PROJECT.title}</span>
          <span>{PROJECT.subtitle}</span>
        </h1>
        <p className="opening__by">By {PROJECT.author}</p>
        {written(OPENING.introduction) && <Text value={OPENING.introduction} placeholder="" className="opening__dek" />}
        {ready ? (
          <button ref={btn} type="button" className="opening__enter" onClick={onEnter}>
            Enter Sports City <span aria-hidden="true">→</span>
          </button>
        ) : (
          <div className="opening__load">
            <div className="opening__bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Loading Sports City">
              <span style={{ width: `${pct}%` }} />
            </div>
            <p className="opening__status" aria-live="polite">
              <span className="tabular">{pct}%</span> · {label}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

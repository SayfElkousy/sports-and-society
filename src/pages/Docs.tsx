/** The one document page: every source, by exhibit, and the credits for the photographs. */
import { useEffect, useRef } from 'react';
import { ASSET_CREDITS } from '../content/credits';
import { nameOf, showSources, STOPS, titleOf } from '../content/stops';
import { Sources } from '../game/present/Writing';

export function SourcesPage() {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => h.current?.focus({ preventScroll: true }), []);
  return (
    <main className="doc doc--wide" id="main">
      <header className="doc__head">
        <p className="eyebrow">Sports and Society: The Oligarchy in Sports</p>
        <h1 ref={h} tabIndex={-1}>
          Sources
        </h1>
      </header>
      <section aria-labelledby="ex-h">
        <h2 id="ex-h">By exhibit</h2>
        {STOPS.filter((s) => showSources(s.exhibit!)).map((s) => (
          <div key={s.id}>
            <h3>
              {String(s.n).padStart(2, '0')} · {titleOf(s.id)} <small>({nameOf(s.id)})</small>
            </h3>
            <Sources id={s.id} />
          </div>
        ))}
      </section>
      <section aria-labelledby="credits-h">
        <h2 id="credits-h">Image credits</h2>
        <dl className="credits">
          {ASSET_CREDITS.map((c) => (
            <div key={c.item}>
              <dt>{c.item}</dt>
              <dd>{c.credit}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}

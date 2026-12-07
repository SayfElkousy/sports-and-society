/** Artworks and subway stops found by car. Artwork text is the author's: see content/artworks.ts. */
import { ARTWORK_BY_ID } from '../content/artworks';
import { LINES } from '../content/syllabus';
import { Text } from './present/Writing';

export function SpotPrompt({ id, onOpen }: { id: string; onOpen: () => void }) {
  const a = ARTWORK_BY_ID[id];
  if (!a && id !== 'subway') return null;
  return (
    <div className="prompt prompt--spot sketch-border" role="status">
      <span className="prompt__t">
        <strong>{a ? a.artworkTitle : 'Subway'}</strong>
        <span>{a ? a.athleteName || a.symbolism : 'Ride to another part of the city'}</span>
      </span>
      <button type="button" className="ui-btn ui-btn--primary ui-btn--sm" onClick={onOpen}>
        {a ? 'Look' : 'Map'} <kbd>E</kbd>
      </button>
    </div>
  );
}

export function SpotPanel({ id, onTravel }: { id: string; onTravel?: (landmark: string) => void }) {
  if (id === 'subway') return <Subway onTravel={onTravel} />;
  const a = ARTWORK_BY_ID[id];
  if (!a) return null;
  return (
    <article className="doc spot">
      <p className="spot__kicker">Artwork</p>
      <h1 className="spot__title">{a.artworkTitle}</h1>
      <dl className="spot__meta">
        {a.athleteName && (
          <div>
            <dt>Athlete</dt>
            <dd>{a.athleteName}</dd>
          </div>
        )}
        <div>
          <dt>Drawn here</dt>
          <dd>{a.symbolism}</dd>
        </div>
      </dl>
      <Text value={a.userExplanation} placeholder="[USER WILL ADD EXPLANATION HERE]" />
      <Text value={a.source} placeholder="[USER WILL ADD SOURCES]" />
    </article>
  );
}

function Subway({ onTravel }: { onTravel?: (l: string) => void }) {
  const stops = [
    ['Chilo’s Square', 'chilos'],
    ['Tech Block', 'tech'],
    ['Kroc Gym', 'kroc'],
    ['The Playground', 'playground'],
    ['Soccer Stadium', 'stadium'],
    ['Football Stadium', 'football'],
    ['Activism Plaza', 'activism'],
  ];
  return (
    <div className="subway doc">
      <h1>Subway</h1>
      <ul className="subway__lines">
        {LINES.map((l) => (
          <li key={l.id}>
            <span className="spot__bullet" style={{ background: l.color }}>
              {l.name[0]}
            </span>
            <strong>{l.name}</strong>
          </li>
        ))}
      </ul>
      <div className="subway__stops">
        {stops.map(([n, id]) => (
          <button key={id} type="button" className="ui-btn ui-btn--sm" onClick={() => onTravel?.(id)}>
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

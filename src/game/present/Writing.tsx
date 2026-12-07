/** Shows the author's writing exactly as typed. A blank field is simply left out. */
import type { Source } from '../../content/exhibits';
import { paragraphs, sourceLine, written } from '../../content/placeholders';
import { exhibitAt, type StopId } from '../../content/stops';

export function Text({ value, className }: { value: string | undefined; className?: string }) {
  if (!written(value)) return null;
  return (
    <div className={`prose ${className ?? ''}`}>
      {paragraphs(value).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

/** The exhibit's central question, if the author wrote one. */
export function Question({ id, className }: { id: StopId; className?: string }) {
  const q = exhibitAt(id)?.centralQuestion;
  if (!written(q)) return null;
  return <p className={className}>{q}</p>;
}

/** a link's site, for a short label (the full address stays in the link and its tooltip) */
const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/** The sources exactly as supplied: whatever fields are filled, the link as typed, and the author's own note. */
export function Sources({ id }: { id: StopId }) {
  const e = exhibitAt(id);
  if (!e) return null;
  const list = e.sources as Source[];
  if (!list.length) return null;
  return (
    <ol className="src-list">
      {list.map((s, n) => {
        const line = sourceLine(s);
        return (
          <li key={n}>
            {line && <p className="src-line">{line}</p>}
            {written(s.url) && (
              <a className="src-url" href={s.url} target="_blank" rel="noreferrer noopener" title={s.url}>
                {host(s.url)} <span aria-hidden="true">↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
            {written(s.userNote) && <p className="src-note">{s.userNote}</p>}
          </li>
        );
      })}
    </ol>
  );
}

/** The sources behind one step, named under its text: "Source: Sports Illustrated ↗". */
export function Cites({ id, cites }: { id: StopId; cites?: number[] }) {
  const e = exhibitAt(id);
  const list = (cites ?? []).map((n) => e?.sources[n - 1]).filter((x): x is Source => !!x);
  if (!list.length) return null;
  return (
    <p className="pres-cite">
      <span>{list.length > 1 ? 'Sources' : 'Source'}:</span>{' '}
      {list.map((s, n) => (
        <span key={n}>
          {n > 0 && ' · '}
          {written(s.url) ? (
            <a href={s.url} target="_blank" rel="noreferrer noopener" title={sourceLine(s)}>
              {written(s.author) ? `${s.author.split(',')[0]}, ${s.publisher}` : s.publisher} <span aria-hidden="true">↗</span>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            s.publisher
          )}
        </span>
      ))}
    </p>
  );
}

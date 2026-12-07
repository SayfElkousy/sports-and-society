/**
 * Shows the author's writing exactly as typed. It never fills a gap or rewrites a word.
 * A blank field is left out; draft labels such as [USER EXPLANATION] appear only while drafting (see placeholders.ts).
 */
import type { Source } from '../../content/exhibits';
import { DRAFTS, paragraphs, sourceLine, written } from '../../content/placeholders';
import { exhibitAt, type StopId } from '../../content/stops';

export function Placeholder({ children }: { children: string }) {
  if (!DRAFTS) return null;
  return <p className="ph">{children}</p>;
}

export function Text({ value, placeholder, className }: { value: string | undefined; placeholder: string; className?: string }) {
  if (!written(value)) return <Placeholder>{placeholder}</Placeholder>;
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
  if (!list.length) return <Placeholder>{e.sourcesDraft ?? '[USER SOURCES]'}</Placeholder>;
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

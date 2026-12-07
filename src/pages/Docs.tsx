/** Document pages. The text is the author's (content/exhibits.ts); the site supplies only structure. */
import { useEffect, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { exhibitHref } from '../router';
import { PAGES, SOURCES } from '../content/exhibits';
import { ASSET_CREDITS } from '../content/credits';
import { SYLLABUS } from '../content/syllabus';
import { nameOf, showSources, STOPS, titleOf } from '../content/stops';
import { DRAFTS, written } from '../content/placeholders';
import { Placeholder, Sources, Text } from '../game/present/Writing';

const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

function DocHeader({ title, sub, eyebrow = 'Sports and Society: The Oligarchy in Sports' }: { title: string; sub?: string; eyebrow?: string }) {
  const h = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    h.current?.focus({ preventScroll: true });
  }, []);
  return (
    <header className="doc__head">
      <p className="eyebrow">{eyebrow}</p>
      <h1 ref={h} tabIndex={-1}>
        {title}
      </h1>
      {sub && <p className="doc__sub no-print">{sub}</p>}
    </header>
  );
}

function Page({ page }: { page: 'guide' | 'statement' | 'about' }) {
  return (
    <>
      <DocHeader title={PAGES[page].heading} />
      <Text value={PAGES[page].body} placeholder={`[USER WILL ADD ${PAGES[page].heading.toUpperCase()}]`} />
    </>
  );
}

export function StatementPage() {
  const { state, update } = useStore();
  // anything typed into earlier versions of this page is still here
  const kept = Object.entries(state.statement).filter(([, v]) => written(v));
  const draft = state.statement.draft ?? '';
  return (
    <main className="doc" id="main">
      <Page page="statement" />
      <section className="doc__section no-print">
        <label htmlFor="st-draft" className="field__label">
          Drafting space
        </label>
        <p className="field__hint">Saved only in this browser. Paste the finished text into content/exhibits.ts (PAGES.statement).</p>
        <textarea id="st-draft" rows={12} value={draft} onChange={(e) => update((s) => ({ ...s, statement: { ...s.statement, draft: e.target.value } }))} />
        <p className="small tabular doc__count">{words(draft)} words</p>
      </section>
      {kept.filter(([k]) => k !== 'draft').length > 0 && (
        <section className="doc__section">
          <h2>Saved from earlier versions</h2>
          {kept
            .filter(([k]) => k !== 'draft')
            .map(([k, v]) => (
              <p key={k} className="prewrap">
                {v}
              </p>
            ))}
        </section>
      )}
    </main>
  );
}

export function SelfAssessmentPage() {
  const { state, update } = useStore();
  const text = state.self.text ?? '';
  const kept = Object.entries(state.self).filter(([k, v]) => k !== 'text' && written(v));
  return (
    <main className="doc" id="main">
      <DocHeader title="Self-assessment" />
      {!written(text) && <Placeholder>[USER WILL ADD SELF-ASSESSMENT]</Placeholder>}
      <section className="doc__section no-print">
        <label htmlFor="sa-text" className="field__label">
          Your text
        </label>
        <p className="field__hint">Saved only in this browser.</p>
        <textarea id="sa-text" rows={14} value={text} onChange={(e) => update((s) => ({ ...s, self: { ...s.self, text: e.target.value } }))} />
        <p className="small tabular doc__count">{words(text)} words</p>
      </section>
      <p className="print-only prewrap">{text}</p>
      {kept.map(([k, v]) => (
        <p key={k} className="prewrap">
          {v}
        </p>
      ))}
    </main>
  );
}

export function SourcesPage() {
  return (
    <main className="doc doc--wide" id="main">
      <DocHeader title="Sources" />
      {(SOURCES.length > 0 || DRAFTS) && (
        <section aria-labelledby="bib-h">
          <h2 id="bib-h">Bibliography</h2>
          {SOURCES.length ? (
            <ul className="bibliography">
              {SOURCES.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          ) : (
            <Placeholder>[USER WILL ADD SOURCES]</Placeholder>
          )}
        </section>
      )}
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
      <section aria-labelledby="syl-h">
        <h2 id="syl-h">Course reading list</h2>
        <p className="small">From the syllabus. Titles only; a reading listed here is not a claim that an exhibit uses it.</p>
        <ul className="bibliography">
          {SYLLABUS.flatMap((u) => u.readings.filter((r) => r.kind !== 'visit').map((r) => ({ r, u }))).map(({ r, u }) => (
            <li key={r.id}>
              {r.who}
              {r.year ? `. ${r.year}` : ''}. “{r.title}.” <span className="small">{u.title}</span>{' '}
              {r.url && (
                <a href={r.url} target="_blank" rel="noreferrer">
                  {r.url.replace(/^https?:\/\//, '').slice(0, 70)}
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="credits-h">
        <h2 id="credits-h">Asset credits</h2>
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

export function AboutPage() {
  const { state, resetVisit, eraseAll, update, storageOk } = useStore();
  const [confirm, setConfirm] = useState<null | 'reset' | 'erase'>(null);
  const [done, setDone] = useState('');
  return (
    <main className="doc doc--wide" id="main">
      <Page page="about" />
      <div className="about-grid">
        <section aria-labelledby="privacy-h">
          <h2 id="privacy-h">Your data</h2>
          <p>
            No account, no server, no analytics. Exhibit progress, reflections, the statement and self-assessment are saved only in this browser
            {storageOk ? '.' : ' — but this browser is blocking storage, so nothing will be kept after you close the page.'}
          </p>
          <div className="field field--inline">
            <label htmlFor="motion-pref" className="field__label">
              Motion
            </label>
            <select
              id="motion-pref"
              value={state.prefs.motion}
              onChange={(e) => update((s) => ({ ...s, prefs: { ...s.prefs, motion: e.target.value as typeof s.prefs.motion } }))}
            >
              <option value="system">Follow my system setting</option>
              <option value="reduce">Reduce motion</option>
              <option value="full">Full motion</option>
            </select>
          </div>
          <div className="btn-row">
            <button type="button" className="btn btn--outline" onClick={() => setConfirm('reset')}>
              Reset exhibition progress
            </button>
            <button type="button" className="btn btn--outline btn--danger" onClick={() => setConfirm('erase')}>
              Erase everything saved
            </button>
          </div>
          {confirm && (
            <div className="confirm" role="alertdialog" aria-labelledby="confirm-h">
              <p id="confirm-h">
                {confirm === 'reset'
                  ? 'Clear exhibit progress and reflections? Your project statement and self-assessment are kept.'
                  : 'Erase everything, including the project statement and self-assessment? This cannot be undone.'}
              </p>
              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn--forest"
                  autoFocus
                  onClick={() => {
                    if (confirm === 'reset') resetVisit();
                    else eraseAll();
                    setDone(confirm === 'reset' ? 'Exhibition progress cleared.' : 'Everything erased.');
                    setConfirm(null);
                  }}
                >
                  {confirm === 'reset' ? 'Yes, reset progress' : 'Yes, erase everything'}
                </button>
                <button type="button" className="btn btn--outline" onClick={() => setConfirm(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
          <p className="small" role="status">
            {done}
          </p>
        </section>
      </div>
    </main>
  );
}

export function GuidePage() {
  return (
    <main className="doc doc--wide guide" id="main">
      <Page page="guide" />
      <ol>
        {STOPS.map((s) => (
          <li key={s.id}>
            <a href={exhibitHref(s.id)}>{titleOf(s.id)}</a> <span className="small">{nameOf(s.id)}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}

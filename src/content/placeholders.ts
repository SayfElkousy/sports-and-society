/**
 * Blank writing, and the list of everything still blank. Pure functions only: scripts/writing.mjs and the tests use them too.
 *
 * Draft labels such as [USER EXPLANATION] are shown only while drafting (the dev server, or ?drafts in the address).
 * The published site never shows a placeholder: a blank field is simply left out.
 */
const env = (import.meta as { env?: { DEV?: boolean } }).env;
export const DRAFTS = !!env?.DEV || (typeof location !== 'undefined' && /[?&]drafts\b/.test(location.search));

export const SURFACE_TOPICS: { id: string; name: string }[] = [
  { id: 'playerConcerns', name: 'Player concerns' },
  { id: 'maintenance', name: 'Maintenance' },
  { id: 'multipurposeUse', name: 'Multipurpose use' },
  { id: 'injuryResearch', name: 'Injury research' },
  { id: 'weather', name: 'Weather' },
  { id: 'cost', name: 'Cost' },
  { id: 'durability', name: 'Durability' },
];

export const written = (s: string | undefined | null): s is string => !!s && s.trim().length > 0;
export const paragraphs = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

/** A source as the author typed it: only the fields that are filled, in a fixed order. */
export function sourceLine(s: { title: string; author: string; publisher: string; date: string; url: string }) {
  return [s.author, s.title, s.publisher, s.date].filter(written).join('. ');
}

interface StepLike {
  heading: string;
  text: string;
  draft?: string;
}
interface ExhibitLike {
  id: string;
  enabled: boolean;
  exhibitTitle: string;
  venue: string;
  steps: StepLike[];
  sources: { title: string; author: string; publisher: string; date: string; url: string; userNote: string }[];
  sourcesDraft?: string;
}

interface Content {
  EXHIBITS: ExhibitLike[];
  SURFACES: Record<string, { grass: string; turf: string }>;
  CONDITION_CASES: { event: string; date: string; description: string; source: string; analysis: string }[];
  OPENING: { introduction: string };
  PAGES: Record<string, { heading: string; body: string }>;
  SOURCES: string[];
  ARTWORKS: { id: string; artworkTitle: string; userExplanation: string; source: string }[];
}

/** Everything still blank, grouped the way the author will work through it. */
export function remaining(c: Content): { where: string; items: string[] }[] {
  const out: { where: string; items: string[] }[] = [];
  for (const w of c.EXHIBITS) {
    if (!w.enabled) continue;
    const items: string[] = [];
    const done = w.steps.filter((p) => written(p.text));
    // steps the city tells on its own have no draft label; the ones waiting for writing do
    const blank = w.steps.filter((p) => !written(p.text) && written(p.draft));
    if (done.length) items.push(`written: ${done.length} step${done.length === 1 ? '' : 's'} (revisions, if any)`);
    for (const p of blank) items.push(`step “${p.heading}” ${p.draft}`);
    const n = w.sources.length;
    items.push(n ? `sources: ${n} supplied${w.sources.every((s) => !written(s.title) && !written(s.author)) ? ', as links only (title, author, publisher, date and note are optional)' : ''}; add any missing citations` : `sources: none yet${w.sourcesDraft ? ` ${w.sourcesDraft}` : ''}`);
    if (w.id === 'football') {
      const cells = SURFACE_TOPICS.flatMap((t) => [c.SURFACES[t.id].grass, c.SURFACES[t.id].turf]).filter((x) => !written(x)).length;
      if (cells) items.push(`grass / turf comparison (${cells} of ${SURFACE_TOPICS.length * 2} cells, optional; blank cells are not shown)`);
      c.CONDITION_CASES.forEach((x, i) => {
        const miss = (['event', 'date', 'description', 'source', 'analysis'] as const).filter((k) => !written(x[k]));
        if (miss.length) items.push(`playing-conditions case ${i + 1}: ${miss.join(', ')}`);
      });
    }
    out.push({ where: `${w.venue} — ${w.exhibitTitle}`, items });
  }
  const art = c.ARTWORKS.filter((a) => !written(a.userExplanation) || !written(a.source));
  if (art.length) out.push({ where: 'Artworks (src/content/artworks.ts, optional; blank ones show only the artwork’s name)', items: art.map((a) => `${a.artworkTitle}: ${[!written(a.userExplanation) && 'explanation', !written(a.source) && 'source'].filter(Boolean).join(', ')}`) });
  const pages: string[] = [];
  for (const [k, p] of Object.entries(c.PAGES)) if (!written(p.body)) pages.push(k);
  if (!c.SOURCES.length) pages.push('bibliography');
  if (pages.length) out.push({ where: 'Pages (optional; blank pages are hidden from the published site)', items: pages });
  return out;
}

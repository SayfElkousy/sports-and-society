import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CONDITION_CASES, EXHIBITS, FIGURES, OPENING, PAGES, PROJECT, SOURCES, SURFACES, type ExhibitKey } from '../src/content/exhibits';
import { LANDMARKS } from '../src/content/landmarks';
import { ARTWORKS } from '../src/content/artworks';
import { paragraphs, remaining, SURFACE_TOPICS, written } from '../src/content/placeholders';
import { PLACE_IDS } from '../src/state/model';
import { EXHIBIT_PLACES, LANDMARK_PLACES, PLACES, STOPS, isExhibit } from '../src/content/stops';
import { slidesFor } from '../src/game/present/Presentation';

const all = { EXHIBITS, SURFACES, CONDITION_CASES, OPENING, PAGES, SOURCES, ARTWORKS };
const ex = (id: ExhibitKey) => EXHIBITS.find((e) => e.id === id)!;
const text = (id: ExhibitKey) => ex(id).steps.map((p) => p.text).filter(Boolean).join('\n\n');

describe('exhibits and landmarks are separate', () => {
  it('five exhibits, in the author’s order, all in Presentation Mode', () => {
    expect(EXHIBITS.filter((e) => e.enabled).map((e) => e.id)).toEqual(['soccer', 'ufc', 'football', 'golf', 'media']);
    expect(STOPS.map((s) => s.id)).toEqual(['global-game', 'build-body', 'surface', 'clubhouse', 'attention']);
    expect(STOPS.map((s) => s.n)).toEqual([1, 2, 3, 4, 5]);
    expect(EXHIBITS.map((e) => e.venue)).toEqual(['Soccer Stadium', 'Kroc Gym', 'Football Stadium', 'The Clubhouse', 'Sports Media District']);
  });
  it('every place in the city is exactly one of the two', () => {
    for (const id of PLACE_IDS) expect(EXHIBIT_PLACES.includes(id) !== LANDMARK_PLACES.includes(id), id).toBe(true);
    expect(LANDMARKS.map((l) => l.place).sort()).toEqual([...LANDMARK_PLACES].sort());
    expect(PLACES).toHaveLength(PLACE_IDS.length);
  });
  it('landmarks carry no academic text, sources or reflection questions', () => {
    for (const l of LANDMARKS) expect(Object.keys(l).sort()).toEqual(['kind', 'name', 'place']);
    for (const id of LANDMARK_PLACES) {
      expect(isExhibit(id)).toBe(false);
      expect(PLACES.find((p) => p.id === id)!.n).toBe(0);
    }
  });
  it('the project is titled and signed as the author wants', () => {
    expect([PROJECT.title, PROJECT.subtitle, PROJECT.author]).toEqual(['Sports and Society:', 'The Oligarchy in Sports', 'Sayf Elkousy']);
    expect(PROJECT.question).toBe('Who controls the games we love?');
  });
});

describe('the essays the author supplied', () => {
  it('are kept word for word, one paragraph per step', () => {
    expect(text('football')).toContain('So what’s stopping the NFL stadiums from making the transition?');
    expect(text('soccer').startsWith('In September 2026, Manchester City was found guilty of 115 charges')).toBe(true);
    expect(text('golf').endsWith('while legitimizing leagues such as the PGA during lucrative deals.')).toBe(true);
    expect(text('football')).toContain('But when a poll released by the NFL Players Association shows that “92% of roughly 1,700 polled players say they want grass over turf.”');
    for (const id of ['soccer', 'football', 'golf'] as const) for (const p of ex(id).steps.filter((x) => x.text)) expect(paragraphs(p.text), `${id}: ${p.heading}`).toHaveLength(1);
    expect(ex('soccer').steps.filter((x) => x.text)).toHaveLength(3);
    expect(ex('football').steps.filter((x) => x.text)).toHaveLength(4);
    expect(ex('golf').steps.filter((x) => x.text)).toHaveLength(3);
  });
  it('follow the story the author laid out for each exhibit', () => {
    expect(ex('soccer').steps.map((p) => p.heading)).toEqual(['The club', 'The money', 'Accountability', 'Power beyond football']);
    expect(ex('ufc').steps.map((p) => p.heading)).toEqual(['The fight', 'The second cage', 'Fighter labor', 'Market power', 'Oligarchy']);
    expect(ex('football').steps.map((p) => p.heading)).toEqual(['The field', 'Grass vs turf', 'The stadium as business', 'Control of the venue', 'Oligarchy']);
    expect(ex('golf').steps.map((p) => p.heading)).toEqual(['Golf and power', 'Politics', 'PGA / PIF network', 'Elite networks']);
  });
  it('keep the sources exactly as supplied, and add none', () => {
    expect(ex('soccer').sources.map((s) => s.url)).toEqual([
      'https://www.forbes.com/teams/manchester-city/',
      'https://www.premierleague.com/en/news/4727779/premier-league-statement-manchester-city-fc',
      'https://www.si.com/soccer/man-city-charges-premier-league-multi-year-investigation-explained',
    ]);
    expect(ex('golf').sources.map((s) => s.url)).toEqual(['https://sports.yahoo.com/articles/trump-dont-watch-wnba-players-005549260.html']);
    expect(ex('football').sources).toEqual([]);
    expect(ex('ufc').sources).toEqual([]);
    // the author's own sources are bare links; the commissioned Stephen A. Smith report carries full references
    for (const e of EXHIBITS.filter((x) => x.id !== 'media')) for (const s of e.sources) expect(s.title + s.author + s.publisher + s.date + s.userNote).toBe('');
    expect(ex('media').sources.every((s) => s.title && s.publisher && s.date)).toBe(true);
  });
  it('every number the city paints still appears in the essays (so a revision is not left behind on a wall)', () => {
    const digits = (s: string) => s.replace(/[$%BM,]/g, '');
    const F = FIGURES;
    for (const v of [F.soccer.charges, String(F.soccer.trophies), F.soccer.valuationFrom, F.soccer.valuationTo, F.soccer.valuationFromYear, F.soccer.valuationToYear, F.soccer.revenueFrom, F.soccer.revenueTo, F.soccer.transferSpending]) expect(text('soccer').replace(/,/g, ''), v).toContain(digits(v));
    expect(text('football')).toContain(F.football.playersForGrass);
    expect(text('football')).toContain(F.football.playersPolled);
    expect(text('golf')).toContain(F.golf.golfDays);
  });
});

describe('blank writing', () => {
  it('the UFC exhibit carries the author’s UFC Pay section, with the last step still waiting for writing', () => {
    const u = ex('ufc');
    expect(text('ufc')).toContain('tripled its valuation from $4 billion to $12 billion in seven years');
    expect(text('ufc')).toContain('18.6%');
    expect(text('ufc')).toContain('approximately 90% of the revenue from professional MMA bouts');
    expect(u.steps.filter((s) => s.text).map((s) => s.id)).toEqual(['fight', 'cage', 'labor', 'market']);
    expect(u.steps.at(-1)!.draft).toBe('[USER EXPLANATION]');
    expect(u.sources).toEqual([]);
    expect(u.sourcesDraft).toBe('[USER SOURCES]');
  });
  it('one presentation: the tour is an opening, the four exhibits in order, and a final screen', () => {
    const tour = slidesFor({ kind: 'tour' });
    expect(tour[0].kind).toBe('intro');
    expect(tour.at(-1)!.kind).toBe('final');
    expect(tour.filter((s) => s.kind === 'title').map((s) => ('place' in s ? s.place : ''))).toEqual(['global-game', 'build-body', 'surface', 'clubhouse', 'attention']);
    // entering an exhibit from the street gives exactly the same slides as that exhibit in the tour
    for (const p of EXHIBIT_PLACES) expect(slidesFor({ kind: 'exhibit', place: p })).toEqual(tour.filter((s) => 'place' in s && s.place === p));
    expect(slidesFor({ kind: 'exhibit', place: 'global-game' }).map((s) => s.kind)).toEqual(['title', 'step', 'step', 'step', 'step', 'sources']);
  });
  it('lists everything still blank, and nothing that is written', () => {
    const blank = remaining(all);
    const ufc = blank.find((g) => g.where.startsWith('Kroc Gym'))!;
    expect(ufc.items.some((i) => i.includes('Oligarchy'))).toBe(true);
    expect(ufc.items.some((i) => i.includes('Market power'))).toBe(false);
    expect(blank.find((g) => g.where.startsWith('Soccer'))!.items[0]).toMatch(/^written: 3 steps/);
    expect(written('  ')).toBe(false);
    expect(paragraphs('a\n\nb\nc')).toEqual(['a', 'b c']);
    expect(Object.keys(SURFACES).sort()).toEqual(SURFACE_TOPICS.map((t) => t.id).sort());
  });
  it('no drafted prose, quotations or citations are left in the site’s source', () => {
    const files: string[] = [];
    const walk = (d: string) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : /\.(ts|tsx)$/.test(f) && files.push(join(d, f))));
    walk('src');
    const bad: string[] = [];
    for (const f of files) {
      const s = readFileSync(f, 'utf8');
      if (/archive\//.test(s)) bad.push(`${f}: imports the archive`);
      if (f.includes('syllabus')) continue;
      for (const w of ['Nassar', 'Herzfeld', 'Hoberman', 'sportswashing.', 'Kopytoff', 'Rubiales', 'McLaren', 'Boykoff', 'Cohen', 'Guttmann', 'Esmonde', 'Zuffa', 'TKO Group']) if (s.includes(w)) bad.push(`${f}: ${w}`);
    }
    expect(bad).toEqual([]);
  });
});

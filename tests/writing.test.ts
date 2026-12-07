import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { EXHIBITS, FIGURES, PROJECT, type ExhibitKey } from '../src/content/exhibits';
import { LANDMARKS } from '../src/content/landmarks';
import { paragraphs, sourceLine } from '../src/content/placeholders';
import { PLACE_IDS } from '../src/state/model';
import { EXHIBIT_PLACES, LANDMARK_PLACES, PLACES, STOPS, isExhibit } from '../src/content/stops';
import { slidesFor } from '../src/game/present/Presentation';

const ex = (id: ExhibitKey) => EXHIBITS.find((e) => e.id === id)!;
const text = (id: ExhibitKey) => ex(id).steps.map((p) => p.text).filter(Boolean).join(' ');
const srcFiles = () => {
  const files: string[] = [];
  const walk = (d: string) => readdirSync(d).forEach((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : /\.(ts|tsx|css|html)$/.test(f) && files.push(join(d, f))));
  walk('src');
  return files;
};

describe('the project', () => {
  it('is titled and signed as the author wants', () => {
    expect([PROJECT.title, PROJECT.subtitle, PROJECT.author]).toEqual(['Sports and Society:', 'The Oligarchy in Sports', 'Sayf Elkousy']);
    expect(PROJECT.question).toBe('Who controls the games we love?');
    expect(readFileSync('index.html', 'utf8')).toContain('<title>Sports and Society: The Oligarchy in Sports</title>');
  });
  it('has five exhibits in the author’s order, each asking one oligarchy question', () => {
    expect(EXHIBITS.map((e) => e.exhibitTitle)).toEqual(['The Gulf States Buying Sports', 'The UFC Monopoly', 'The NFL Owners', 'Golf Romance: The Trump Family and the Saudi Royals', 'The Sports Megaphone']);
    expect(STOPS.map((s) => s.id)).toEqual(['global-game', 'build-body', 'surface', 'clubhouse', 'attention']);
    expect(EXHIBITS.map((e) => e.centralQuestion)).toEqual([
      'Who can buy control of sport?',
      'What happens when one organization controls the platform?',
      'Who controls the physical space of sport?',
      'What happens when sports, business, and political elites share the same networks?',
      'Who controls the conversation?',
    ]);
  });
  it('keeps every other place as a landmark with no text', () => {
    for (const id of PLACE_IDS) expect(EXHIBIT_PLACES.includes(id) !== LANDMARK_PLACES.includes(id), id).toBe(true);
    for (const l of LANDMARKS) expect(Object.keys(l).sort()).toEqual(['kind', 'name', 'place']);
    for (const id of LANDMARK_PLACES) expect(isExhibit(id) || PLACES.find((p) => p.id === id)!.n !== 0).toBe(false);
  });
});

describe('nothing unfinished is public', () => {
  it('no placeholder or development text anywhere in the site’s source', () => {
    const bad: string[] = [];
    for (const f of [...srcFiles(), 'index.html']) {
      const s = readFileSync(f, 'utf8');
      for (const w of [/USER WILL/i, /\[USER/i, /USER INPUT/i, /ADD CONTENT/i, /ADD TEXT/i, /\bTODO\b/, /COMING SOON/i, /WRITE HERE/i, /ADD SOURCE/i, /ADD ANALYSIS/i, /REQUIRES USER/i, /Professional Mode/, /Behind the Rating/]) if (w.test(s)) bad.push(`${f}: ${w}`);
    }
    expect(bad).toEqual([]);
  });
  it('every step a visitor sees has the author’s text (or the microphone diagram)', () => {
    for (const e of EXHIBITS) for (const s of e.steps) expect(s.text.trim().length > 0 || !!s.chain?.length, `${e.id} ${s.id}`).toBe(true);
  });
});

describe('the author’s writing', () => {
  it('is kept word for word', () => {
    expect(text('soccer').startsWith('In September 2026, Manchester City was found guilty of 115 charges')).toBe(true);
    expect(text('golf').endsWith('When golf fans step onto the Doral golf course, their perception of the sport will become conflated with the elements of the golf course that the president can manipulate for his personal agenda.')).toBe(true);
    expect(text('soccer')).toContain('paid no attention to any violations relating to how the funds are being raised.');
    expect(text('soccer').endsWith('becomes the top story relating to the country’s prime minister.')).toBe(true);
    expect(ex('soccer').steps.map((s) => s.heading)).toEqual(['The money', 'Accountability', 'Power beyond football', 'Sportswashing']);
    expect(text('football')).toContain('So what’s stopping the NFL stadiums from making the transition?');
    // the one punctuation fix: an incomplete sentence ("But when a poll ... shows that") completed by removing "when"
    expect(text('football')).toContain('But a poll released by the NFL Players Association shows that “92% of roughly 1,700 polled players say they want grass over turf.”');
    expect(text('ufc')).toBe(
      [
        'Mixed martial arts has seen its fan base grow significantly over the past decade.',
        'At the helm of this wave of popularity is the UFC, which tripled its valuation from $4 billion to $12 billion in seven years.',
        'But as the sport’s revenue has grown, the UFC’s compensation of fighters remains a major point of criticism from both fans and fighters. One study reported that the UFC paid just 18.6% of its total revenue to fighters, by far the lowest of any major sports league. To put that into perspective, players receive 54.2% of total revenue in the NBA, 46.9% in the NFL, and 33.1% in the English Premier League.',
        'And those findings don’t even factor in that fighters see roughly half of their paychecks go to expenses like taxes, managers, and training camps.',
        'The reason the UFC can get away with this is its dominance of mixed martial arts. A 2025 lawsuit alleged that the UFC controlled approximately 90% of the revenue from professional MMA bouts.',
        'And by acquiring competitors such as the World Fighting Alliance, Pride Fighting Championships, and Strikeforce, the UFC has left fighters with no choice but to sign its restrictive contracts.',
        'Because of the insufficient financial support for fighters, many grapple with large amounts of debt in attempting to kickstart their careers. Expenses such as housing, nutrition, training, travel, equipment, and medical bills all mount on the already stressful lives of people in the profession.',
        // the one grammar fix: "which further contribute" -> "contributes" (the announcing is what contributes)
        'Instead of seeing this side of the fighting industry, the UFC’s control over the media allows them to push only their wealthy stars into the limelight to convince fans that the life of a UFC fighter is glamorous. Prior to fights, UFC CEO Dana White often announces that thousands of dollars will be added to the prize for winners which further contributes to the narrative, but fans fail to understand that even a thousand dollar bonus can’t make up for the months of training expenses.',
        'The UFC knows it has a monopoly on combat sports, so it refuses to pay fighters what they are owed.',
      ].join(' '),
    );
    expect(ex('ufc').steps.map((s) => s.heading)).toEqual(['The fight', 'Corporate structure', 'Fighter pay', 'Fighter expenses', 'Market power', 'Contracts and promotional control', 'Fighter debt', 'Selling the image', 'Oligarchy']);
  });
  it('the Sports Megaphone is short: three beats and the microphone', () => {
    expect(ex('media').steps.map((s) => s.heading)).toEqual(['Sports audience', 'Sports → politics', 'Whose voice gets amplified?', 'The microphone']);
    expect(ex('media').steps.at(-1)!.chain).toEqual(['Sports', 'Audience', 'Attention', 'Political access', 'Influence']);
    expect(text('media').split(/\s+/).length).toBeLessThan(90);
  });
  it('every number the city paints still appears in the essays', () => {
    const digits = (s: string) => s.replace(/[$%BM,]/g, '');
    const F = FIGURES;
    for (const v of [F.soccer.charges, String(F.soccer.trophies), F.soccer.valuationFrom, F.soccer.valuationTo, F.soccer.revenueFrom, F.soccer.revenueTo, F.soccer.transferSpending]) expect(text('soccer').replace(/,/g, ''), v).toContain(digits(v));
    expect(text('football')).toContain(F.football.playersForGrass);
    expect(text('golf')).toContain(F.golf.golfDays);
  });
});

describe('sources: exactly the nine supplied, where they belong', () => {
  const urls = (id: ExhibitKey) => ex(id).sources.map((s) => s.url);
  it('soccer, UFC, golf get theirs; football and the Megaphone get none', () => {
    expect(urls('soccer')).toEqual([
      'https://www.si.com/soccer/man-city-charges-premier-league-multi-year-investigation-explained',
      'https://www.premierleague.com/en/news/4727779/premier-league-statement-manchester-city-fc',
      'https://sports.yahoo.com/articles/why-man-city-big-spending-144509011.html',
      'https://www.forbes.com/teams/manchester-city/',
    ]);
    expect(urls('ufc')).toEqual([
      'https://www.pacermonitor.com/public/case/58205970/Cirkunovs_v_Zuffa_LLC_et_al',
      'https://thesportsrush.com/ufc-news-ufc-star-reveals-the-truth-fans-dont-realize-half-of-earnings-go-to-taxes-and-other-deductions/',
      'https://www.mmafighting.com/2024/1/31/24056305/unsealed-docs-ufc-once-commissioned-its-own-fighter-pay-study',
      'https://corporate.wwe.com/f/docs/events-presentations/project-stunner-newco-ir-deck.pdf',
      'https://www.scholarlyreview.org/article/170070-the-rise-controversy-and-economics-of-the-ultimate-fighting-championship',
    ]);
    expect(urls('golf')).toEqual(['https://sports.yahoo.com/articles/trump-dont-watch-wnba-players-005549260.html']);
    expect(urls('football')).toEqual([]);
    expect(urls('media')).toEqual([]);
  });
  it('every link is a clean https URL, and every citation points at a real source', () => {
    for (const e of EXHIBITS) {
      for (const s of e.sources) {
        expect(() => new URL(s.url)).not.toThrow();
        expect(s.url.startsWith('https://') && !/utm_|[\s\]\)]/.test(s.url), s.url).toBe(true);
      }
      for (const st of e.steps) for (const n of st.cites ?? []) expect(e.sources[n - 1], `${e.id} ${st.id} → ${n}`).toBeTruthy();
    }
    expect(sourceLine(ex('soccer').sources[0])).toBe('Gott, Tom. “Man City Charges: The Premier League’s Multi-Year Investigation Explained.” Sports Illustrated, 25 Sept. 2026.');
    expect(sourceLine(ex('golf').sources[0])).toBe('“Trump: Don’t Watch WNBA If Players Won’t Stand for Anthem.” Yahoo! Sports. Accessed 6 Dec. 2026.');
  });
  it('the golf source is cited only for the WNBA passage', () => {
    expect(ex('golf').steps.filter((s) => s.cites?.length).map((s) => s.id)).toEqual(['politics']);
    expect(ex('golf').steps[0].text).toContain('WNBA');
  });
});

describe('one presentation', () => {
  it('opening, five exhibits in order, final screen; entering from the street gives the same steps', () => {
    const tour = slidesFor({ kind: 'tour' });
    expect(tour[0].kind).toBe('intro');
    expect(tour.at(-1)!.kind).toBe('final');
    expect(tour.filter((s) => s.kind === 'title').map((s) => ('place' in s ? s.place : ''))).toEqual(['global-game', 'build-body', 'surface', 'clubhouse', 'attention']);
    for (const p of EXHIBIT_PLACES) expect(slidesFor({ kind: 'exhibit', place: p })).toEqual(tour.filter((s) => 'place' in s && s.place === p));
    // no source screen where there are no sources
    expect(slidesFor({ kind: 'exhibit', place: 'surface' }).some((s) => s.kind === 'sources')).toBe(false);
    expect(slidesFor({ kind: 'exhibit', place: 'attention' }).some((s) => s.kind === 'sources')).toBe(false);
    expect(slidesFor({ kind: 'exhibit', place: 'build-body' }).at(-1)!.kind).toBe('sources');
  });
  it('the site never imports the archive of old drafted text', () => {
    for (const f of srcFiles()) expect(/archive\//.test(readFileSync(f, 'utf8')), f).toBe(false);
  });
});

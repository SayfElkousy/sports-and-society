/**
 * THE EXHIBIT PRESENTATION: the one way any exhibit is shown.
 *
 * Presentation Mode runs it over all four exhibits in a fixed order (an opening card, each exhibit, a final card).
 * Entering an exhibit from the street runs the same thing over that one exhibit. Inside an exhibit everything is
 * identical: a title, then one step at a time (a camera position, one panel of the author's text, whatever the city
 * does), then the sources. The only difference is the last button: Next exhibit, or Return to city.
 * Controls: Back, Next, Exit. Keys: → / Space next, ← back, Esc exit.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { World } from '../../world/World';
import type { Shot } from '../../world/tourCam';
import { PROJECT } from '../../content/exhibits';
import { CITY_FINAL, CITY_WIDE, DESIGN, type StepDesign } from '../../content/presentation';
import { exhibitAt, showSources, stopById, STOPS, type StopId } from '../../content/stops';
import { paragraphs, written } from '../../content/placeholders';
import { useStore } from '../../state/store';
import { Pins, type Pin } from './Pins';
import { Cites, Question, Sources } from './Writing';
import { resetCity, runAction } from './actions';

export type PresentMode = { kind: 'tour' } | { kind: 'exhibit'; place: StopId };

type Slide =
  | { kind: 'intro'; shot: Shot }
  | { kind: 'title'; place: StopId; shot: Shot }
  | { kind: 'step'; place: StopId; id: string; n: number; of: number; heading: string; text: string; cites?: number[]; chain?: string[]; design: StepDesign }
  | { kind: 'sources'; place: StopId; n: number; of: number; shot: Shot }
  | { kind: 'final'; shot: Shot };

/** One exhibit as a sequence: its title, its steps, its sources. */
export function exhibitSlides(place: StopId): Slide[] {
  const e = exhibitAt(place);
  if (!e) return [];
  const d = DESIGN[place];
  const arrive = stopById(place).shot;
  const src = showSources(e);
  // one paragraph per screen: a step written as several paragraphs becomes consecutive screens with the same
  // heading, camera and city action (the wording is never changed)
  const parts = e.steps.flatMap((s) => {
    const ps = paragraphs(s.text);
    // the step's sources are named under its last paragraph
    return (ps.length ? ps : ['']).map((text, k, all) => ({ s, text, cites: k === all.length - 1 ? s.cites : undefined }));
  });
  const of = parts.length + (src ? 1 : 0);
  const out: Slide[] = [{ kind: 'title', place, shot: d?.title ?? arrive }];
  parts.forEach(({ s, text, cites }, i) => out.push({ kind: 'step', place, id: s.id, n: i + 1, of, heading: s.heading, text, cites, chain: s.chain, design: d?.steps[s.id] ?? { shot: arrive, panel: 'right' } }));
  if (src) out.push({ kind: 'sources', place, n: of, of, shot: d?.sources ?? arrive });
  return out;
}
export function slidesFor(mode: PresentMode): Slide[] {
  if (mode.kind === 'exhibit') return exhibitSlides(mode.place);
  return [{ kind: 'intro', shot: CITY_WIDE }, ...STOPS.flatMap((s) => exhibitSlides(s.id)), { kind: 'final', shot: CITY_FINAL }];
}
const shotOf = (s: Slide) => (s.kind === 'step' ? s.design.shot : s.shot);
const placeOf = (s: Slide | undefined) => (s && 'place' in s ? s.place : null);
/** screens that continue the same step share a key: the camera and the city carry on rather than starting again */
const keyOf = (s: Slide, i: number) => (s.kind === 'step' ? `${s.place}:${s.id}` : `${s.kind}:${i}`);
const two = (n: number) => String(n).padStart(2, '0');
const narrow = () => window.innerWidth <= 820;

export function Presentation({ world, mode, blocked, onExit }: { world: World; mode: PresentMode; blocked: boolean; onExit: () => void }) {
  const { visit, reducedMotion: reduce } = useStore();
  const slides = useMemo(() => slidesFor(mode), [mode]);
  const [i, setI] = useState(0);
  const [arrived, setArrived] = useState(false);
  const [fade, setFade] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [pins, setPins] = useState<Pin[]>([]);
  const token = useRef(0);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const slide = slides[i];
  const place = placeOf(slide);
  const ex = place ? exhibitAt(place) : undefined;
  const tour = mode.kind === 'tour';

  /* ---------------- the camera: a flight, or a cut for reduced motion ---------------- */
  const frame = useCallback(
    (shot: Shot, then?: () => void) => {
      const me = ++token.current;
      const ok = () => me === token.current && then?.();
      if (!reduce) return world.flyTo(shot, false, ok);
      setFade(true);
      window.setTimeout(() => {
        if (me === token.current) {
          world.flyTo(shot, true);
          ok();
        }
        setFade(false);
      }, 230);
    },
    [world, reduce],
  );

  useEffect(() => {
    world.enterTour();
    return () => resetCity(world);
  }, [world]);

  /* ---------------- each step: the camera, the city, the visit ---------------- */
  const cur = useRef<{ key: string; undo: () => void } | null>(null);
  useEffect(() => {
    if (leaving || !slide) return;
    const key = keyOf(slide, i);
    if (cur.current?.key === key) return;
    cur.current?.undo();
    setArrived(false);
    setPins([]);
    frame(shotOf(slide), () => {
      setArrived(true);
      if (slide.kind === 'step' && slide.design.pins) setPins(slide.design.pins.map((p, n) => ({ id: `p${n}`, label: p.label, at: p.at })));
    });
    if (slide.kind === 'title') visit(slide.place);
    cur.current = { key, undo: slide.kind === 'step' ? runAction(world, slide.design.action, reduce) : () => undefined };
    // a step sets itself up once, when it is reached
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, leaving]);
  useEffect(() => () => cur.current?.undo(), []);

  useEffect(() => {
    if (arrived) nextBtn.current?.focus({ preventScroll: true });
  }, [arrived, i]);

  /* ---------------- the panel takes one side; the camera composes in the rest ---------------- */
  const side = slide?.kind === 'step' ? slide.design.panel : slide?.kind === 'sources' ? 'right' : null;
  useLayoutEffect(() => {
    const set = () => {
      if (leaving) return;
      const h = window.innerHeight;
      if (narrow()) world.setTourInset({ left: 0, right: 0, top: 52, bottom: side ? h * 0.46 : 150 });
      else {
        const pw = Math.min(460, window.innerWidth * 0.4) + 24;
        world.setTourInset({ left: side === 'left' ? pw : 0, right: side === 'right' ? pw : 0, top: 56, bottom: slide?.kind === 'title' ? 200 : 92 });
      }
    };
    set();
    window.addEventListener('resize', set);
    return () => window.removeEventListener('resize', set);
  }, [world, side, slide?.kind, leaving]);

  /* ---------------- moving ---------------- */
  const leave = useCallback(() => {
    token.current++;
    cur.current?.undo();
    cur.current = null;
    setLeaving(true);
    setPins([]);
    resetCity(world);
    if (!reduce) return world.exitTour(false, onExit);
    setFade(true);
    window.setTimeout(() => world.exitTour(true, onExit), 230);
  }, [world, reduce, onExit]);
  const lastOfExhibit = !!place && placeOf(slides[i + 1]) !== place;
  const next = useCallback(() => {
    if (i >= slides.length - 1) return leave();
    setI(i + 1);
  }, [i, slides.length, leave]);
  const back = useCallback(() => setI((n) => Math.max(0, n - 1)), []);
  const firstOf = (p: StopId) => slides.findIndex((s) => placeOf(s) === p && s.kind === 'step');
  const nextLabel =
    slide?.kind === 'intro'
      ? 'Begin'
      : slide?.kind === 'title'
        ? 'Begin exhibit'
        : slide?.kind === 'final'
          ? 'Return to Sports City'
          : lastOfExhibit
            ? tour
              ? slides[i + 1]?.kind === 'final'
                ? 'Finish presentation'
                : 'Next exhibit'
              : 'Return to city'
            : 'Next';

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (blocked || leaving || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable)) return;
      const onButton = !!t?.closest?.('button, a');
      if (e.key === 'ArrowRight' || (e.key === ' ' && !onButton)) next();
      else if (e.key === 'ArrowLeft') back();
      else if (e.key === 'Escape') leave();
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [blocked, leaving, next, back, leave]);

  if (!slide) return null;
  const exN = place ? STOPS.findIndex((s) => s.id === place) + 1 || stopById(place).n : 0;
  const where = !place ? (slide.kind === 'final' ? 'Final reflection' : 'Presentation Mode') : tour ? `Exhibit ${exN} of ${STOPS.length} · ${ex?.venue}` : `Exhibit ${two(stopById(place).n)} · ${ex?.venue}`;
  // the title cards wait for the camera; a step's text appears with its move
  const showCard = slide.kind === 'step' || slide.kind === 'sources' || arrived;

  return (
    <div className={`pres ${leaving ? 'is-leaving' : ''}`}>
      <div className={`pres-fade ${fade ? 'is-on' : ''}`} aria-hidden="true" />
      <p className="sr-only" aria-live="polite">
        {leaving ? 'Returning to the city.' : `${where}. ${slide.kind === 'step' ? `${slide.n} of ${slide.of}: ${slide.heading}` : slide.kind === 'title' ? ex?.exhibitTitle : ''}`}
      </p>

      <header className="pres-top">
        <p className="pres-where">{where}</p>
        <button type="button" className="pres-exit" onClick={leave}>
          Exit
        </button>
      </header>

      <Pins world={world} pins={pins} />

      {!leaving && showCard && (
        <>
          {slide.kind === 'intro' && (
            <section className="pres-card pres-card--center" aria-labelledby="pres-h">
              <h1 id="pres-h" className="pres-proj">
                <span>{PROJECT.title}</span>
                <span>{PROJECT.subtitle}</span>
              </h1>
              <p className="pres-by">By {PROJECT.author}</p>
              <p className="pres-meta">{STOPS.length} Exhibits</p>
              <p className="pres-lead">{PROJECT.tagline}</p>
            </section>
          )}
          {slide.kind === 'title' && (
            <section className="pres-card pres-card--title" aria-labelledby="pres-h" key={slide.place}>
              <p className="pres-kicker">Exhibit {two(stopById(slide.place).n)}</p>
              <h1 id="pres-h" className="pres-title">
                {ex?.exhibitTitle}
              </h1>
              <p className="pres-venue">{ex?.venue}</p>
              <Question id={slide.place} className="pres-q" />
            </section>
          )}
          {(slide.kind === 'step' || slide.kind === 'sources') && (
            <section className={`pres-card pres-card--panel is-${side}`} aria-labelledby="pres-h" key={i}>
              <p className="pres-count tabular">
                {slide.n} / {slide.of}
              </p>
              <h2 id="pres-h" className="pres-h">
                {slide.kind === 'step' ? slide.heading : 'Sources'}
              </h2>
              {slide.kind === 'step' ? (
                <>
                  {written(slide.text) && (
                    <div className="pres-text">
                      {paragraphs(slide.text).map((p, n) => (
                        <p key={n}>{p}</p>
                      ))}
                    </div>
                  )}
                  {slide.chain && (
                    <ol className="pres-chain" aria-label={slide.chain.join(', then ')}>
                      {slide.chain.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ol>
                  )}
                  <Cites id={slide.place} cites={slide.cites} />
                </>
              ) : (
                <Sources id={slide.place} />
              )}
              {lastOfExhibit && (
                <button type="button" className="pres-link" onClick={() => setI(tour ? firstOf(slide.place) : 0)}>
                  {tour ? '← Review exhibit' : 'Replay exhibit'}
                </button>
              )}
            </section>
          )}
          {slide.kind === 'final' && (
            <section className="pres-card pres-card--center" aria-labelledby="pres-h">
              <h1 id="pres-h" className="pres-proj">
                <span>{PROJECT.title}</span>
                <span>{PROJECT.subtitle}</span>
              </h1>
              <p className="pres-by">By {PROJECT.author}</p>
              <p className="pres-final-q">{PROJECT.question}</p>
            </section>
          )}
        </>
      )}

      {!leaving && (
        <nav className="pres-bar" aria-label="Presentation">
          <button type="button" className="pres-btn pres-btn--back" onClick={back} disabled={i === 0}>
            ← Back
          </button>
          <button ref={nextBtn} type="button" className="pres-btn pres-btn--next" onClick={next}>
            {nextLabel} →
          </button>
        </nav>
      )}
    </div>
  );
}

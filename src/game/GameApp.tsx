import { useCallback, useEffect, useRef, useState } from 'react';
import { World, type Quality } from '../world/World';
import { buildPlan } from '../world/layout';
import { useRoute, go } from '../router';
import { useStore } from '../state/store';
import { PLACE_IDS, type PlaceId } from '../state/model';
import { Loading } from './Loading';
import { Hud, Prompt, HoverLabel, FirstTime } from './Hud';
import { Minimap, CityMap } from './Minimap';
import { ControlsPanel, ExhibitRoom, PauseMenu, Sheet } from './Panels';
import { TouchControls } from './Touch';
import { SpotPanel, SpotPrompt } from './Spots';
import { ARTWORK_BY_ID } from '../content/artworks';
import { Presentation, type PresentMode } from './present/Presentation';
import { isExhibit, nameOf, stopById, STOPS, titleOf, type StopId } from '../content/stops';
import { written } from '../content/placeholders';
import { AboutPage, GuidePage, SelfAssessmentPage, SourcesPage, StatementPage } from '../pages/Docs';

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function autoQuality(): Quality {
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;
  const cores = navigator.hardwareConcurrency ?? 4;
  if (coarse || small) return 'low';
  return cores >= 8 ? 'high' : 'medium';
}

/** an artwork plaque stays quiet until the author has written about the artwork */
const quietSpot = (id: string) => id !== 'subway' && !written(ARTWORK_BY_ID[id]?.userExplanation);

const DOC_TITLES = { sources: 'Sources', about: 'About the project', statement: 'Project statement', 'self-assessment': 'Self-assessment', guide: 'Museum guide' } as const;

export default function GameApp() {
  const route = useRoute();
  const { state, update, resetVisit, reducedMotion } = useStore();
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const plan = useRef(buildPlan()).current;
  const [phase, setPhase] = useState<'loading' | 'gate' | 'play' | 'fallback'>(() => (webglAvailable() ? 'loading' : 'fallback'));
  const [progress, setProgress] = useState({ p: 0, label: 'Preparing' });
  const [hover, setHover] = useState<{ id: PlaceId; x: number; y: number } | null>(null);
  const [near, setNear] = useState<PlaceId | null>(null);
  const [nearSpot, setNearSpot] = useState<string | null>(null);
  const [spot, setSpot] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const helpRef = useRef(help);
  helpRef.current = help;
  const [introDone, setIntroDone] = useState(false);
  const [hint, setHint] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [caption, setCaption] = useState<string | null>(null);
  const [stats, setStats] = useState<World['stats'] | null>(null);
  /** Presentation Mode (the tour) or one exhibit entered from the street; null while driving */
  const [pres, setPres] = useState<PresentMode | null>(null);
  const presRef = useRef(pres);
  presRef.current = pres;
  const deepLink = useRef(route.name !== 'city');
  const coarse = useRef(typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches).current;
  const quality: Quality = state.prefs.quality === 'auto' ? autoQuality() : state.prefs.quality;
  const setPref = useCallback(<K extends keyof typeof state.prefs>(k: K, v: (typeof state.prefs)[K]) => update((s) => ({ ...s, prefs: { ...s.prefs, [k]: v } })), [update]);

  const routeRef = useRef(route);
  routeRef.current = route;
  const spotRef = useRef(spot);
  spotRef.current = spot;
  const menuRef = useRef(menu);
  menuRef.current = menu;

  /* ---------------- build the world once ---------------- */
  useEffect(() => {
    if (phase === 'fallback' || !canvas.current) return;
    const w = new World(canvas.current, quality, {
      progress: (p, label) => setProgress({ p, label }),
      // only the four exhibits answer to the mouse and to E; every other place is just city
      hover: (h) => setHover(h && isExhibit(h.id) ? h : null),
      near: (id) => setNear(id && isExhibit(id) ? id : null),
      select: (id) => {
        if (isExhibit(id)) enterExhibit(id);
      },
      action: (a) => {
        if (a === 'map') {
          if (routeRef.current.name === 'map') go({ name: 'city' });
          else if (routeRef.current.name === 'city') go({ name: 'map' });
        } else if (a === 'escape') escape();
        else if (a === 'pro') openPresentation();
        else if (a === 'help') setHelp((h) => !h);
        else setMenu(true);
      },
      socialStage: (n) => {
        setToast(`Sports Media District · ${['', 'Comments', 'Comments', 'Statistics', 'Comparisons', 'Advertisements', 'Advertisements'][n]}`);
      },
      introDone: () => setIntroDone(true),
      // artworks speak for themselves; a plaque opens only once the author has written about it
      spotActive: (id) => !quietSpot(id),
      spot: (id) => setNearSpot(id && quietSpot(id) ? null : id),
      openSpot: (id) => {
        if (id === 'subway') {
          go({ name: 'map' });
          return;
        }
        if (!quietSpot(id)) setSpot(id);
      },
    });
    world.current = w;
    Object.assign(window, { __world: w });
    w.build()
      .then(() => setPhase('gate'))
      .catch((err) => {
        console.error(err);
        setPhase('fallback');
      });
    return () => {
      w.dispose();
      world.current = null;
    };
    // the world is rebuilt only when the graphics quality changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quality]);

  const overlay = route.name !== 'city' || menu || help || !!spot || pres !== null;
  useEffect(() => world.current?.setInputEnabled(!overlay), [overlay]);
  useEffect(() => world.current?.setReducedMotion(reducedMotion), [reducedMotion, phase]);
  useEffect(() => {
    if (phase === 'play') world.current?.setSound(state.prefs.sound);
  }, [state.prefs.sound, phase]);

  /* ---------------- Presentation Mode, and entering one exhibit: the same presentation ---------------- */
  const start = useCallback((m: PresentMode) => {
    const w = world.current;
    if (!w || presRef.current) return;
    setMenu(false);
    setSpot(null);
    setHint(false);
    w.releaseFocus();
    setPres(m);
  }, []);
  const openPresentation = useCallback(() => start({ kind: 'tour' }), [start]);
  const enterExhibit = useCallback((id: StopId) => start({ kind: 'exhibit', place: id }), [start]);
  // route → camera and car
  useEffect(() => {
    const w = world.current;
    if (!w || phase !== 'play') return;
    if (presRef.current) {
      if (route.name === 'exhibit' || route.name === 'map') go({ name: 'city' });
      return;
    }
    if (route.name === 'exhibit') {
      const id = route.id;
      go({ name: 'city' });
      if (isExhibit(id)) enterExhibit(id);
      else w.travelTo(id);
    } else w.releaseFocus();
  }, [route, phase, enterExhibit]);

  // toasts and hints fade
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5200);
    return () => clearTimeout(t);
  }, [toast]);
  // the first-time prompt stays until the visitor starts driving (then a few seconds more), or 25 s at most
  const startedDriving = useCallback(() => {
    window.setTimeout(() => setHint(false), 3500);
  }, []);
  useEffect(() => {
    if (!introDone || !hint) return;
    const t = setTimeout(() => setHint(false), 25000);
    const drive = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    const on = (e: KeyboardEvent) => {
      if (drive.includes(e.code)) {
        startedDriving();
        window.removeEventListener('keydown', on);
      }
    };
    window.addEventListener('keydown', on);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', on);
    };
  }, [introDone, hint, startedDriving]);
  useEffect(() => {
    if (phase !== 'play') return;
    const i = setInterval(() => {
      const w = world.current;
      if (!w) return;
      setStats({ ...w.stats });
      setCaption(state.prefs.sound && state.prefs.captions ? w.ambientLabel() : null);
    }, 1000);
    return () => clearInterval(i);
  }, [phase, state.prefs.sound, state.prefs.captions]);

  const closePresentation = useCallback(() => {
    setPres(null);
    canvas.current?.focus();
  }, []);
  const openSpot = (id: string) => {
    setSpot(id);
  };

  const escape = useCallback(() => {
    if (helpRef.current) {
      setHelp(false);
      return;
    }
    if (spotRef.current) {
      setSpot(null);
      return;
    }
    if (routeRef.current.name !== 'city') {
      go({ name: 'city' });
      return;
    }
    setMenu((m) => !m);
  }, []);

  // Escape also works while typing in a reflection or the statement
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const field = ['TEXTAREA', 'INPUT', 'SELECT'].includes((e.target as HTMLElement).tagName);
      // the tour handles its own Escape, except while a document is open over it
      if (presRef.current ? routeRef.current.name === 'doc' : field) escape();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [escape]);

  const enter = () => {
    const w = world.current;
    if (!w) return;
    setPhase('play');
    w.start(!deepLink.current, reducedMotion);
    w.setSound(state.prefs.sound);
    if (!state.prefs.seenIntro) setPref('seenIntro', true);
    canvas.current?.focus();
  };

  /** the city map's subway: put the car in front of a place; the visitor goes in themselves */
  const travel = (id: PlaceId) => {
    setMenu(false);
    if (route.name !== 'city') go({ name: 'city' });
    world.current?.travelTo(id);
  };

  const travelLandmark = (id: string) => {
    setMenu(false);
    setSpot(null);
    if (route.name !== 'city') go({ name: 'city' });
    world.current?.travelToLandmark(id);
  };

  const entered = Object.fromEntries(PLACE_IDS.map((id) => [id, state.entered[id]])) as Record<PlaceId, boolean>;
  const player = useCallback(() => world.current?.getPlayer() ?? null, []);

  /* ---------------- fallback: the same city as an illustrated map ---------------- */
  if (phase === 'fallback') {
    return (
      <div className="game game--fallback">
        {route.name === 'exhibit' ? (
          <ExhibitRoom id={route.id} onClose={() => go({ name: 'city' })} />
        ) : route.name === 'doc' ? (
          <Sheet onClose={() => go({ name: 'city' })} label={DOC_TITLES[route.page]}>
            <Doc page={route.page} />
          </Sheet>
        ) : null}
        <main id="main" className="fallback">
          <CityMap plan={plan} player={() => null} entered={entered} onPick={(id) => go({ name: 'exhibit', id })} fallback />
        </main>
      </div>
    );
  }

  return (
    <div className={`game ${overlay ? 'has-overlay' : ''} ${route.name === 'exhibit' ? 'has-room' : ''}`}>
      <canvas ref={canvas} className="game__canvas" tabIndex={0} aria-label="Sports City, a drivable 3D city. Drive with W A S D or the arrow keys. Press M for a map and a list of exhibits, or Escape for the menu." />

      {phase !== 'play' && (
        <Loading
          p={progress.p}
          label={progress.label}
          ready={phase === 'gate'}
          onEnter={() => enter()}
        />
      )}

      {phase === 'play' && (
        <>
          {!introDone && (
            <button type="button" className="ui-btn skip-intro" onClick={() => world.current?.skipIntro()}>
              Skip intro <kbd>Enter</kbd>
            </button>
          )}
          {pres && world.current && <Presentation key={pres.kind === 'tour' ? 'tour' : pres.place} world={world.current} mode={pres} blocked={route.name === 'doc' || menu} onExit={closePresentation} />}
          {introDone && !pres && (
            <>
              <Hud onPresent={openPresentation} onHelp={() => setHelp(true)} onMenu={() => setMenu(true)} />
              {!overlay && <Minimap plan={plan} player={player} entered={entered} onPick={() => go({ name: 'map' })} />}
              {!overlay && near && <Prompt id={near} onOpen={() => enterExhibit(near)} />}
              {!overlay && !near && nearSpot && <SpotPrompt id={nearSpot} onOpen={() => (nearSpot === 'subway' ? go({ name: 'map' }) : openSpot(nearSpot))} />}
              {!overlay && hover && <HoverLabel {...hover} />}
              {!overlay && <FirstTime show={hint} onPresent={openPresentation} touch={coarse} count={STOPS.length} />}
              {coarse && !overlay && (
                <TouchControls
                  near={near ?? nearSpot}
                  label={near ? 'Enter' : nearSpot === 'subway' ? 'Map' : 'Read'}
                  onMove={(x, y) => {
                    world.current?.setTouch({ x, y });
                    if (x || y) startedDriving();
                  }}
                  onButton={(b, on) => world.current?.setTouch({ [b]: on })}
                  onInteract={() => {
                    if (near) enterExhibit(near);
                    else if (nearSpot) {
                      if (nearSpot === 'subway') go({ name: 'map' });
                      else openSpot(nearSpot);
                    }
                  }}
                />
              )}
              {toast && (
                <p className="toast sketch-border" role="status">
                  {toast}
                </p>
              )}
              {caption && (
                <p className="caption" aria-live="off">
                  [{caption}]
                </p>
              )}
            </>
          )}

          {spot && route.name === 'city' && (
            <Sheet onClose={() => setSpot(null)} label={ARTWORK_BY_ID[spot]?.artworkTitle ?? 'Subway'}>
              <SpotPanel id={spot} onTravel={travelLandmark} />
            </Sheet>
          )}
          {route.name === 'doc' && (
            <Sheet onClose={() => go({ name: 'city' })} label={DOC_TITLES[route.page]}>
              <Doc page={route.page} />
            </Sheet>
          )}
          {route.name === 'map' && !pres && (
            <Sheet onClose={() => go({ name: 'city' })} label="City map">
              <CityMap plan={plan} player={player} entered={entered} onPick={travel} onClose={() => go({ name: 'city' })} onLandmark={travelLandmark} />
            </Sheet>
          )}
          {help && <ControlsPanel touch={coarse} onClose={() => setHelp(false)} />}
          {menu && (
            <PauseMenu
              onClose={() => setMenu(false)}
              onPresent={openPresentation}
              sound={state.prefs.sound}
              setSound={(v) => setPref('sound', v)}
              captions={state.prefs.captions}
              setCaptions={(v) => setPref('captions', v)}
              motion={state.prefs.motion}
              setMotion={(v) => setPref('motion', v)}
              quality={state.prefs.quality}
              setQuality={(v) => {
                setPref('quality', v);
                // the city is rebuilt for the new quality on a fresh page
                setTimeout(() => window.location.reload(), 120);
              }}
              onReset={() => {
                if (window.confirm('Clear exhibit progress and reflections? Your statement and self-assessment are kept.')) resetVisit();
              }}
              stats={stats}
            />
          )}
          <p className="sr-only" aria-live="polite">
            {pres ? '' : near ? `Near Exhibit ${stopById(near).n}, ${nameOf(near)}: ${titleOf(near)}. Press E to enter.` : nearSpot && ARTWORK_BY_ID[nearSpot] ? `Near ${ARTWORK_BY_ID[nearSpot].artworkTitle}. Press E to look.` : ''}
          </p>
        </>
      )}
    </div>
  );
}

function Doc({ page }: { page: keyof typeof DOC_TITLES }) {
  switch (page) {
    case 'sources':
      return <SourcesPage />;
    case 'about':
      return <AboutPage />;
    case 'statement':
      return <StatementPage />;
    case 'self-assessment':
      return <SelfAssessmentPage />;
    default:
      return <GuidePage />;
  }
}

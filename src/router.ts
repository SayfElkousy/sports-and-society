import { useEffect, useState } from 'react';
import { PLACE_IDS, type PlaceId } from './state/model';
import { EXHIBITS } from './content/exhibits';

const LIVE = EXHIBITS.filter((e) => e.enabled);

/** Documents open as paper overlays over the city. */
export type DocPage = 'sources' | 'about' | 'statement' | 'self-assessment' | 'guide';

export type Route =
  | { name: 'city' }
  | { name: 'map' }
  | { name: 'doc'; page: DocPage }
  | { name: 'exhibit'; id: PlaceId };

const DOCS: DocPage[] = ['sources', 'about', 'statement', 'self-assessment', 'guide'];

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').replace(/\/$/, '');
  if (path === '') return { name: 'city' };
  const [head, tail] = path.split('/');
  if (head === 'place' && tail && (PLACE_IDS as readonly string[]).includes(tail)) return { name: 'exhibit', id: tail as PlaceId };
  if (head === 'exhibit' && tail) {
    const ex = LIVE.find((e) => e.id === tail);
    if (ex) return { name: 'exhibit', id: ex.place };
    if ((PLACE_IDS as readonly string[]).includes(tail)) return { name: 'exhibit', id: tail as PlaceId };
    // links from earlier versions land on the closest exhibit, or on the map
    const old: Record<string, PlaceId> = { 'energy-partner': 'global-game', scoreboard: 'global-game', 'se-acabo': 'person', human: 'person', 'passed-along': 'attention', 'stat-sheet': 'attention', 'quantified-body': 'ratings', 'team-doctor': 'ratings' };
    if (old[tail]) return { name: 'exhibit', id: old[tail] };
    const n = Number(tail);
    if (Number.isInteger(n) && n >= 1 && n <= LIVE.length) return { name: 'exhibit', id: LIVE[n - 1].place };
  }
  if (!tail && (DOCS as string[]).includes(head)) return { name: 'doc', page: head as DocPage };
  // links from earlier versions of the project
  if (head === 'research') return { name: 'doc', page: 'sources' };
  if (head === 'argument') return { name: 'doc', page: 'guide' };
  if (head === 'map' || head === 'exhibits' || head === 'exhibition') return { name: 'map' };
  return { name: 'city' };
}

export function hrefFor(r: Route): string {
  switch (r.name) {
    case 'city':
      return '#/';
    case 'map':
      return '#/map';
    case 'doc':
      return `#/${r.page}`;
    case 'exhibit': {
      const ex = LIVE.find((e) => e.place === r.id);
      return ex ? `#/exhibit/${ex.id}` : `#/place/${r.id}`;
    }
  }
}

export const exhibitHref = (id: PlaceId) => hrefFor({ name: 'exhibit', id });

export function go(r: Route) {
  const h = hrefFor(r);
  if (window.location.hash !== h) window.location.hash = h;
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

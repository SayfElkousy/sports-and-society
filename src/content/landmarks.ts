/**
 * LANDMARKS — every place in Sports City that is not (yet) an exhibit.
 *
 * They are part of the world: courts, screens, murals, parks and their interactions. They carry no academic text,
 * no sources and no reflection questions, and they are not in Presentation Mode. To turn one into an exhibit, add an
 * entry for its `place` to EXHIBITS in exhibits.ts and remove it here.
 */
import type { PlaceId } from '../state/model';

export interface Landmark {
  place: PlaceId;
  /** the name on the street */
  name: string;
  /** what kind of place it is, in a word or two */
  kind: string;
}

export const LANDMARKS: Landmark[] = [
  { place: 'spectacle', name: 'Chilo’s', kind: 'Restaurant and square' },
  { place: 'who-protects', name: 'Title IX Court', kind: 'Basketball court' },
  { place: 'ratings', name: 'Tech Block', kind: 'Trackers and stores' },
  { place: 'person', name: 'Humanity Park', kind: 'Park' },
];

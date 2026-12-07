/**
 * EXHIBIT 05 — one constructed, ILLUSTRATIVE passage of play between two anonymous teams.
 * Pitch coordinates are metres on a 105 × 68 pitch. The light team attacks toward x = 105.
 * y grows downward in the drawing, so the light team's right flank is near y = 68.
 * Each track is a list of [time (s), x, y] keyframes; positions between keys are eased.
 */

export type Key = [number, number, number];

export interface Track {
  id: string;
  team: 'light' | 'dark' | 'ball';
  number?: number;
  keys: Key[];
}

export const DURATION = 13;

export const TRACKS: Track[] = [
  { id: 'p8', team: 'light', number: 8, keys: [[0, 56, 28], [3, 46, 27], [4.5, 52, 32], [8.5, 68, 56], [13, 69, 57]] },
  { id: 'p4', team: 'light', number: 4, keys: [[0, 40, 36], [3, 45, 30], [7, 58, 33], [13, 60, 33]] },
  { id: 'p10', team: 'light', number: 10, keys: [[0, 50, 44], [4.5, 54, 44], [8, 74, 38], [9.2, 84, 37], [13, 87, 36]] },
  { id: 'p9', team: 'light', number: 9, keys: [[0, 70, 26], [7, 80, 28], [9.9, 93, 31], [10.7, 95, 31], [13, 97, 30]] },
  { id: 'p2', team: 'light', number: 2, keys: [[0, 36, 54], [8, 48, 56], [13, 52, 56]] },
  { id: 'p3', team: 'light', number: 3, keys: [[0, 30, 18], [13, 40, 20]] },
  { id: 'd7', team: 'dark', number: 7, keys: [[0, 56, 20], [2.4, 46, 26], [3, 44, 27], [5, 48, 24], [13, 50, 22]] },
  { id: 'd6', team: 'dark', number: 6, keys: [[0, 62, 42], [2.4, 62, 41], [4, 58, 38], [13, 56, 38]] },
  { id: 'd5', team: 'dark', number: 5, keys: [[0, 64, 30], [3, 58, 30], [4.5, 60, 34], [8.5, 70, 54], [13, 71, 55]] },
  { id: 'd4', team: 'dark', number: 4, keys: [[0, 90, 30], [7, 88, 32], [9.9, 92, 33], [13, 93, 33]] },
  { id: 'd3', team: 'dark', number: 3, keys: [[0, 86, 46], [8, 86, 48], [13, 88, 46]] },
  { id: 'd1', team: 'dark', number: 1, keys: [[0, 102, 34], [10.4, 103, 32], [10.8, 102, 36], [13, 102, 36]] },
  {
    id: 'ball',
    team: 'ball',
    keys: [[0, 62, 41], [2.4, 62, 41], [3, 45, 30], [7, 57.5, 32.5], [8, 74, 38], [9.2, 84, 37], [9.9, 93, 31], [10.7, 105, 33.5], [13, 105, 33.5]],
  },
];

export interface Beat {
  start: number;
  end: number;
  label: string;
  text: string;
}

/** Text alternative for the replay, one line per beat. Read aloud by the live region as the replay plays. */
export const BEATS: Beat[] = [
  { start: 0, end: 3, label: 'Track', text: 'Dark #7 runs into the gap. Light #8 tracks the run and stays goal-side. Light #4 intercepts the pass meant for #7.' },
  { start: 3, end: 4.8, label: 'Call', text: 'Light #8 turns, points to the right channel, and calls #10 forward.' },
  { start: 4.8, end: 8, label: 'Run', text: 'Light #8 sprints wide toward the right touchline. Dark #5 follows. The ball never goes to #8.' },
  { start: 8, end: 9.2, label: 'Space', text: 'Light #4 passes into the gap Dark #5 left behind. Light #10 receives with nobody close.' },
  { start: 9.2, end: 10.7, label: 'Finish', text: '#10 slides the final pass. Light #9 shoots and scores.' },
  { start: 10.7, end: DURATION, label: 'Goal', text: 'Goal. Light #8 is out by the touchline with Dark #5, far from the ball.' },
];

export const CALL_WINDOW: [number, number] = [3.4, 4.8];
export const RUN_WINDOW: [number, number] = [4.5, 8.5];
export const SPACE_WINDOW: [number, number] = [7, 10.2];
export const GOAL_TIME = 10.7;

const ease = (u: number) => u * u * (3 - 2 * u);

export function sample(track: Track, t: number): [number, number] {
  const k = track.keys;
  if (t <= k[0][0]) return [k[0][1], k[0][2]];
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i][0]) {
      const [t0, x0, y0] = k[i - 1];
      const [t1, x1, y1] = k[i];
      const u = t1 === t0 ? 1 : ease((t - t0) / (t1 - t0));
      return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u];
    }
  }
  const last = k[k.length - 1];
  return [last[1], last[2]];
}

export const track = (id: string) => TRACKS.find((tr) => tr.id === id)!;

export function beatAt(t: number): Beat {
  return BEATS.find((b) => t >= b.start && t < b.end) ?? BEATS[BEATS.length - 1];
}

/** Path length of a track between two times, in metres (sampled). */
export function distance(id: string, from: number, to: number, steps = 120): number {
  const tr = track(id);
  let d = 0;
  let [px, py] = sample(tr, from);
  for (let i = 1; i <= steps; i++) {
    const [x, y] = sample(tr, from + ((to - from) * i) / steps);
    d += Math.hypot(x - px, y - py);
    px = x;
    py = y;
  }
  return d;
}

export function gap(a: string, b: string, t: number): number {
  const [ax, ay] = sample(track(a), t);
  const [bx, by] = sample(track(b), t);
  return Math.hypot(ax - bx, ay - by);
}

/** Facts reconstructed from the replay’s own tracking data. */
export function reconstruction() {
  return {
    trackedMetres: Math.round(distance('p8', 0, 3)),
    runMetres: Math.round(distance('p8', RUN_WINDOW[0], RUN_WINDOW[1])),
    followedMetres: Math.round(distance('d5', RUN_WINDOW[0], RUN_WINDOW[1])),
    spaceAtReception: Math.round(gap('d5', 'p10', 8)),
    fromBallAtGoal: Math.round(gap('p8', 'ball', GOAL_TIME)),
    shots: 0,
    finalPasses: 0,
    touches: 0,
  };
}

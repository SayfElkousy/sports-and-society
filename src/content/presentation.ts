/**
 * DESIGN DATA for the exhibit presentation: for each step of each exhibit, where the camera goes, which side of the
 * screen the text sits on (away from what the camera is showing), what is labelled in the city, and what the city does.
 * No words a visitor reads live here except short labels on the city. The writing is in exhibits.ts; the steps are
 * linked to it by `id`.
 */
import type { Shot } from '../world/tourCam';
import type { PlaceId } from '../state/model';

/** Things the city does during a step. They undo themselves when the step ends (see game/present/actions.ts). */
export type CityAction =
  | 'cage-system'
  | 'fight-money'
  | 'fight-cards'
  | 'office'
  | 'field-cycle'
  | 'poster-cover'
  | 'green-putts'
  | 'green-all'
  | 'screens-spread';

export interface StepDesign {
  shot: Shot;
  /** where the text panel sits; the camera's subject should be on the other side */
  panel: 'left' | 'right';
  /** short labels pinned to things in the city */
  pins?: { label: string; at: [number, number, number] }[];
  action?: CityAction;
}

/** The whole city from above: the opening and the final screen. */
export const CITY_WIDE: Shot = { p: [-98, 64, 122], t: [8, 0, -6], fov: 46, tall: { p: [-72, 86, 108], t: [4, 0, -4], fov: 48 } };
export const CITY_FINAL: Shot = { p: [150, 92, 150], t: [10, 0, 0], fov: 44, tall: { p: [120, 120, 130], t: [8, 0, 0], fov: 48 } };

const TW = { x: 50.6, z: 42.2, ry: Math.PI + 0.55 };
const twShot = (front: boolean): Shot => {
  const nx = Math.sin(TW.ry);
  const nz = Math.cos(TW.ry);
  const d = front ? 9.2 : -5.0;
  // portrait screens: further back and higher, so the wall sits above the text
  const dt = front ? 15 : -5.0;
  return {
    p: [TW.x + nx * d, front ? 3.0 : 2.5, TW.z + nz * d],
    t: [TW.x, 3.0, TW.z],
    fov: front ? 46 : 74,
    tall: { p: [TW.x + nx * dt, front ? 6.5 : 2.5, TW.z + nz * dt], t: [TW.x, front ? 1.6 : 3.0, TW.z], fov: front ? 54 : 80 },
  };
};

export const DESIGN: Partial<Record<PlaceId, { title: Shot; sources: Shot; steps: Record<string, StepDesign> }>> = {
  /* ---------------- 01 Soccer Stadium ---------------- */
  'global-game': {
    title: { p: [41, 15, 24], t: [71, 7, 62], fov: 50, tall: { p: [47, 22, 26], t: [70, 6, 60], fov: 50 } },
    sources: { p: [44, 18, 26], t: [71, 7, 62], fov: 52 },
    steps: {
      club: { shot: twShot(true), panel: 'left', pins: [{ label: 'Trophy wall', at: [50.6, 6.2, 42.2] }, { label: 'Supporters', at: [62, 6.6, 46.6] }] },
      money: { shot: twShot(false), panel: 'right' },
      accountability: { shot: { p: [89.6, 2.2, 92.5], t: [89.6, 1.9, 86.8], fov: 54 }, panel: 'left', pins: [{ label: 'Financial room', at: [89.6, 3.6, 86.8] }] },
      power: { shot: { p: [79, 4.6, 100], t: [79, 7.4, 87.2], fov: 68 }, panel: 'left', pins: [{ label: 'Owners’ entrance', at: [79.6, 4.4, 87.4] }] },
    },
  },
  /* ---------------- 02 Kroc Gym ---------------- */
  'build-body': {
    title: { p: [47, 3.4, -26], t: [64, 7.8, -50], fov: 48, tall: { p: [60, 3.4, -24], t: [62, 8, -46], fov: 46 } },
    sources: { p: [49.4, 9.4, -42.6], t: [62, 1.6, -54], fov: 60, inGym: true },
    steps: {
      fight: { shot: { p: [62, 8.6, -43.4], t: [62, 1.2, -54], fov: 56, inGym: true }, panel: 'right', pins: [{ label: 'The octagon', at: [62, 3.0, -53] }] },
      cage: { shot: { p: [49.4, 9.4, -42.6], t: [62, 1.6, -54], fov: 60, inGym: true }, panel: 'right', action: 'cage-system' },
      // the pay: the money's route on the screen over the cage
      labor: { shot: { p: [62, 6.7, -47.4], t: [62, 7.2, -51.2], fov: 54, inGym: true }, panel: 'right', action: 'fight-money' },
      // the monopoly: the roster turns over to show the contracts behind every card
      market: { shot: { p: [70.4, 2.4, -51.2], t: [77.4, 2.2, -51.2], fov: 60, inGym: true }, panel: 'left', action: 'fight-cards' },
      oligarchy: { shot: { p: [55.4, 1.8, -47.2], t: [61, 6.4, -62.6], fov: 60, inGym: true }, panel: 'right', action: 'office', pins: [{ label: 'Executive office', at: [62, 9.0, -62.8] }] },
    },
  },
  /* ---------------- 03 Football Stadium ---------------- */
  surface: {
    title: { p: [30.5, 12, -27], t: [62, 6.5, -8], fov: 50, tall: { p: [34, 17, -28], t: [64, 6, -8], fov: 50 } },
    sources: { p: [70, 25, 13], t: [70, 0, -9.5], fov: 54 },
    steps: {
      field: { shot: { p: [70, 25, 13], t: [70, 0, -9.5], fov: 54, tall: { p: [70, 32, 16], t: [70, 0, -8], fov: 60 } }, panel: 'right' },
      surface: { shot: { p: [58.6, 7.6, -0.4], t: [72, -0.6, -8.6], fov: 60, tall: { p: [58, 13, 4], t: [71, 0, -8], fov: 58 } }, panel: 'right', pins: [{ label: 'Natural grass', at: [63, 0.4, -8] }, { label: 'Synthetic turf', at: [77, 0.4, -8] }] },
      business: { shot: { p: [70, 25, 13], t: [70, 0, -9.5], fov: 54, tall: { p: [70, 32, 16], t: [70, 0, -8], fov: 60 } }, panel: 'right', action: 'field-cycle' },
      venue: { shot: { p: [41.2, 1.9, -16.2], t: [46.6, 1.7, -17.4], fov: 44 }, panel: 'left', action: 'poster-cover' },
      oligarchy: { shot: { p: [70, 9, 0], t: [70, 11, -20], fov: 56 }, panel: 'right', pins: [{ label: 'Owner’s suite', at: [70, 14.6, -18.4] }] },
    },
  },
  /* ---------------- 04 The Clubhouse ---------------- */
  clubhouse: {
    title: { p: [92, 3.4, 38], t: [73, 6.2, 21], fov: 50, tall: { p: [86, 3.6, 40], t: [74, 6, 21], fov: 52 } },
    sources: { p: [72.6, 4.9, 21.7], t: [72.6, 0.2, 14.6], fov: 64, indoor: true },
    steps: {
      golf: { shot: { p: [78.2, 3.2, 17.4], t: [82.2, 0.8, 12.6], fov: 54, indoor: true }, panel: 'left', pins: [{ label: 'The deal table', at: [81.6, 1.8, 12.4] }] },
      politics: { shot: { p: [70.2, 2.9, 19.4], t: [64.2, 2.9, 19.0], fov: 52, indoor: true }, panel: 'right' },
      network: { shot: { p: [72.6, 4.9, 21.7], t: [72.6, 0.2, 14.6], fov: 64, indoor: true }, panel: 'right', action: 'green-putts' },
      elite: { shot: { p: [72.6, 5.0, 21.9], t: [72.6, 0.2, 15.8], fov: 72, indoor: true }, panel: 'right', action: 'green-all' },
    },
  },
  /* ---------------- 05 Social Media Block ---------------- */
  attention: {
    title: { p: [4.8, 5.8, 38.8], t: [-4.8, 10.2, 50], fov: 54, tall: { p: [6, 6, 37], t: [-5, 10.5, 49], fov: 50 } },
    sources: { p: [0, 4.2, 45], t: [0, 6.4, 70], fov: 54 },
    steps: {
      arena: { shot: { p: [0, 4.2, 45], t: [0, 6.4, 70], fov: 54 }, panel: 'right', action: 'screens-spread' },
      stephen: { shot: { p: [2.6, 3.0, 50], t: [-4.6, 6.2, 58], fov: 56 }, panel: 'right', action: 'screens-spread' },
      booth: { shot: { p: [-2.4, 3.0, 50], t: [4.4, 6.2, 60], fov: 56 }, panel: 'left', action: 'screens-spread' },
      speech: { shot: { p: [3.2, 4.0, 44], t: [-6, 11, 48], fov: 58 }, panel: 'right' },
      wealth: { shot: { p: [-2, 3.2, 52], t: [15, 40, 58], fov: 60 }, panel: 'left', pins: [{ label: 'Members only', at: [16.4, 44, 58.2] }] },
      mic: { shot: { p: [-76, 4, -6], t: [-58.5, 12, -2], fov: 56 }, panel: 'left' },
    },
  },
};

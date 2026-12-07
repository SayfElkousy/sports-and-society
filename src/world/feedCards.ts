/**
 * The feed over the mural on the Social Media Block. As the rating spreads (by car or in Presentation
 * Mode), comments, counters and scores are pasted over the painted athlete until the wall is mostly feed.
 * The words are generic feed language; none is about the athlete on the wall.
 */
import * as THREE from 'three';
import { CanvasAtlas } from './atlas';
import { FONT, text } from './draw';
import { rng } from './rng';

/** Four layers, laid on in order: comments, statistics, comparisons, advertisements. */
export const FEED_LAYERS = [
  { id: 'comments', name: 'Comments', stage: 2 },
  { id: 'statistics', name: 'Statistics', stage: 3 },
  { id: 'comparisons', name: 'Comparisons', stage: 4 },
  { id: 'advertisements', name: 'Advertisements', stage: 6 },
] as const;
const CARDS: { t: string; bg: string; fg: string; stage: number; w: number }[] = [
  { t: 'SOURCE?', bg: '#f4efe4', fg: '#14161c', stage: 1, w: 2.4 },
  { t: 'HOT TAKE', bg: '#1f2a44', fg: '#ffffff', stage: 1, w: 2.6 },
  { t: 'LOUDER', bg: '#c8423a', fg: '#ffffff', stage: 2, w: 2.4 },
  { t: 'WHO ASKED', bg: '#f4efe4', fg: '#14161c', stage: 2, w: 2.9 },
  { t: 'NO CONTEXT', bg: '#14161c', fg: '#ff8a6a', stage: 2, w: 3 },
  { t: 'WATCH THIS', bg: '#6a3d7a', fg: '#ffffff', stage: 2, w: 2.8 },
  { t: '84 ▼2', bg: '#14161c', fg: '#ffd060', stage: 3, w: 2.8 },
  { t: '1.2M VIEWS', bg: '#2f5d8a', fg: '#ffffff', stage: 3, w: 3 },
  { t: '9,204 SHARES', bg: '#f4efe4', fg: '#14161c', stage: 3, w: 3.2 },
  { t: '61.4% · +3.1', bg: '#14161c', fg: '#8de0a8', stage: 3, w: 3 },
  { t: 'RANK 14 ▲', bg: '#1f6b52', fg: '#ffffff', stage: 3, w: 2.8 },
  { t: '84 OR 86?', bg: '#e0a92e', fg: '#14161c', stage: 4, w: 3.4 },
  { t: 'TOP 10 LIST', bg: '#c8423a', fg: '#ffffff', stage: 4, w: 3.4 },
  { t: 'THEN vs NOW', bg: '#1f2a44', fg: '#ffd060', stage: 4, w: 3.4 },
  { t: 'TIER: B', bg: '#6a3d7a', fg: '#ffffff', stage: 4, w: 2.8 },
  { t: 'AD · SKIP IN 5', bg: '#ffd060', fg: '#14161c', stage: 5, w: 4.6 },
  { t: 'BET THE NEXT PLAY', bg: '#1f8a3a', fg: '#ffffff', stage: 5, w: 5 },
  { t: 'SPONSORED', bg: '#ffffff', fg: '#14161c', stage: 6, w: 4.2 },
  { t: 'BUY THE SHOE', bg: '#e8742c', fg: '#ffffff', stage: 6, w: 5 },
  { t: '20% OFF · CODE: CLIP', bg: '#c8342f', fg: '#ffffff', stage: 6, w: 5.4 },
];

/** the wall: the east face of Exhibit 06's building, at x = -5.9 */
const WALL = { x: -5.72, z: 48, w: 11.4, y0: 8.2, y1: 18.4 };

export class FeedCards {
  group = new THREE.Group();
  private cards: { m: THREE.Mesh; stage: number; s: number }[] = [];
  private stage = 0;
  constructor() {
    const atlas = new CanvasAtlas(1024, '#14161c');
    const mat = new THREE.MeshBasicMaterial({ map: atlas.texture, toneMapped: false });
    const r = rng(41);
    CARDS.forEach((c, i) => {
      const uv = atlas.add(c.t, 300, 78, (g, w, h) => {
        g.fillStyle = c.bg;
        g.fillRect(0, 0, w, h);
        g.fillStyle = c.fg;
        g.fillRect(0, 0, 7, h);
        text(g, c.t, w / 2 + 4, h / 2 + 3, FONT.display(44), c.fg, 'center', w - 34);
      });
      const geo = new THREE.PlaneGeometry(c.w, c.w * 0.26);
      const a = geo.getAttribute('uv') as THREE.BufferAttribute;
      for (let v = 0; v < a.count; v++) a.setXY(v, a.getX(v) ? uv.u1 : uv.u0, a.getY(v) ? uv.v1 : uv.v0);
      const m = new THREE.Mesh(geo, mat);
      // spread over the wall in a loose grid so late cards cover the middle
      const col = i % 4;
      const row = Math.floor(i / 4);
      const u = (col + 0.5) / 4 + (r.next() - 0.5) * 0.12 + (row % 2 ? 0.06 : -0.06);
      const v = 0.96 - (row / 5) * 0.96 + (r.next() - 0.5) * 0.06;
      const z = WALL.z + WALL.w / 2 - Math.min(0.86, Math.max(0.14, u)) * WALL.w;
      m.position.set(WALL.x + 0.02 * i, WALL.y0 + v * (WALL.y1 - WALL.y0), z);
      m.rotation.set(0, Math.PI / 2, (r.next() - 0.5) * 0.16, 'YXZ');
      m.visible = false;
      this.cards.push({ m, stage: c.stage, s: 0 });
      this.group.add(m);
    });
  }
  setStage(n: number) {
    this.stage = n;
  }
  update(dt: number, _t: number, reduce: boolean) {
    this.cards.forEach((c, i) => {
      const want = c.stage <= this.stage ? 1 : 0;
      c.s += (want - c.s) * (reduce ? 1 : Math.min(1, dt * (3 + (i % 5) * 0.8)));
      c.m.visible = c.s > 0.02;
      c.m.scale.setScalar(Math.max(0.001, c.s));
    });
  }
}

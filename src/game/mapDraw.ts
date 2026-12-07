/**
 * The illustrated city map, drawn from the same plan the 3D world is built from.
 * Used by the minimap, the full map and the no-WebGL fallback.
 */
import { footprint, STREET_X, STREET_Z, ROAD_HALF, EL_X, type CityPlan } from '../world/layout';
import { LINES, type LineId } from '../content/syllabus';
import { CSS } from '../world/palette';
import { sketchLine, sketchCircle, FONT, text } from '../world/draw';
import type { PlaceId } from '../state/model';

export const MAP_BOUNDS = { x0: -120, x1: 120, z0: -112, z1: 112 };

export interface MapView {
  /** world units per pixel inverse: pixels per metre */
  scale: number;
  cx: number;
  cz: number;
  w: number;
  h: number;
}

export const toPx = (v: MapView, x: number, z: number) => ({ x: v.w / 2 + (x - v.cx) * v.scale, y: v.h / 2 + (z - v.cz) * v.scale });
export const toWorld = (v: MapView, px: number, py: number) => ({ x: v.cx + (px - v.w / 2) / v.scale, z: v.cz + (py - v.h / 2) / v.scale });

const DISTRICT_FILL: Record<string, string> = {
  center: '#f3d9b8',
  tech: '#d9dde6',
  health: '#f0d2cd',
  market: '#dfe6cf',
  celebrity: '#ecd3e2',
  stadium: '#d6e4d0',
  social: '#e4dcef',
  park: '#cfe0b9',
  playground: '#cfe5e6',
};

/** Ordered stops for each subway line (station ids), routed along the street grid. */
const LINE_STOPS: Record<LineId, string[]> = {
  play: ['sub-playground', 'sub-chilos', 'sub-park', 'sub-stadium'],
  body: ['sub-tech', 'sub-kroc', 'el-record'],
  power: ['sub-tech', 'sub-park', 'sub-stadium', 'el-record'],
  labor: ['sub-market', 'el-record', 'sub-stadium'],
  media: ['sub-tech', 'sub-chilos'],
};

export function drawCityMap(
  c: CanvasRenderingContext2D,
  plan: CityPlan,
  v: MapView,
  o: { entered: Record<PlaceId, boolean>; hover?: PlaceId | null; labels?: boolean; player?: { x: number; z: number; heading: number } | null; detail?: boolean },
) {
  const { w, h } = v;
  c.fillStyle = '#f4efe3';
  c.fillRect(0, 0, w, h);
  const P = (x: number, z: number) => toPx(v, x, z);
  const s = v.scale;
  // the city beyond the edge, faint
  c.fillStyle = '#e8e0cf';
  for (const t of plan.skyline) {
    const p = P(t.x, t.z);
    c.fillRect(p.x - (t.w * s) / 2, p.y - (t.d * s) / 2, t.w * s, t.d * s);
  }
  // blocks, tinted by neighbourhood
  for (const bl of plan.blocks) {
    const a = P(bl.plinth.x0, bl.plinth.z0);
    c.fillStyle = DISTRICT_FILL[bl.district] ?? '#ece3d1';
    c.beginPath();
    c.roundRect(a.x, a.y, (bl.plinth.x1 - bl.plinth.x0) * s, (bl.plinth.z1 - bl.plinth.z0) * s, Math.max(2, 3 * s));
    c.fill();
  }
  const fillRect = (r: { x0: number; x1: number; z0: number; z1: number }, col: string) => {
    const a = P(r.x0, r.z0);
    c.fillStyle = col;
    c.fillRect(a.x, a.y, (r.x1 - r.x0) * s, (r.z1 - r.z0) * s);
  };
  fillRect(plan.park, '#b9d39c');
  fillRect(plan.plaza, '#e6dccb');
  fillRect(plan.playground, '#a9d2cf');
  // buildings, quietly
  for (const b of plan.buildings) {
    if (b.backdrop && !o.detail) continue;
    const f = footprint(b);
    const p0 = P(f.x0, f.z0);
    c.fillStyle = b.exhibit ? '#e0a92e' : b.landmark ? '#c8423a' : b.backdrop ? 'rgba(120,108,92,0.18)' : 'rgba(120,96,80,0.28)';
    c.fillRect(p0.x, p0.y, (f.x1 - f.x0) * s, (f.z1 - f.z0) * s);
  }
  for (const ct of plan.courts) {
    const ew = Math.abs(Math.sin(ct.rot)) > 0.5;
    const cw = (ew ? ct.d : ct.w) * s;
    const cd = (ew ? ct.w : ct.d) * s;
    const p = P(ct.x, ct.z);
    c.fillStyle = ct.kind === 'pitch' || ct.kind === 'soccer' ? '#7fae6a' : ct.kind === 'handball' ? '#3f6f7d' : '#d88a5e';
    c.fillRect(p.x - cw / 2, p.y - cd / 2, cw, cd);
  }
  const st = plan.stadium;
  const sc = P(st.x, st.z);
  c.strokeStyle = '#a4523f';
  c.lineWidth = Math.max(2, 3.2 * s);
  c.beginPath();
  c.ellipse(sc.x, sc.y, (st.w / 2) * s, (st.d / 2) * s, 0, 0, Math.PI * 2);
  c.stroke();
  // streets: white with a grey kerb line
  for (const pass of [0, 1]) {
    c.fillStyle = pass ? '#ffffff' : '#cfc6b4';
    const pad = pass ? 0 : 0.8;
    for (const x of STREET_X) {
      const a = P(x - ROAD_HALF - pad, MAP_BOUNDS.z0 + 6);
      c.fillRect(a.x, a.y, (ROAD_HALF + pad) * 2 * s, (MAP_BOUNDS.z1 - MAP_BOUNDS.z0 - 12) * s);
    }
    for (const z of STREET_Z) {
      const a = P(MAP_BOUNDS.x0 + 6, z - ROAD_HALF - pad);
      c.fillRect(a.x, a.y, (MAP_BOUNDS.x1 - MAP_BOUNDS.x0 - 12) * s, (ROAD_HALF + pad) * 2 * s);
    }
  }
  // the elevated line over Record Street
  c.strokeStyle = '#3d5a4a';
  c.setLineDash([Math.max(3, 3 * s), Math.max(2, 2 * s)]);
  c.lineWidth = Math.max(1.5, 1.4 * s);
  const e0 = P(EL_X, MAP_BOUNDS.z0 + 6);
  const e1 = P(EL_X, MAP_BOUNDS.z1 - 6);
  c.beginPath();
  c.moveTo(e0.x, e0.y);
  c.lineTo(e1.x, e1.y);
  c.stroke();
  c.setLineDash([]);
  // subway lines: thick coloured strokes along the grid, offset so parallel lines sit side by side
  const station = (id: string) => plan.stations.find((x) => x.id === id);
  LINES.forEach((L, li) => {
    const stops = LINE_STOPS[L.id].map(station).filter(Boolean) as { x: number; z: number }[];
    if (stops.length < 2) return;
    const off = (li - 2) * Math.max(1.6, 1.1 * s);
    c.strokeStyle = L.color;
    c.lineWidth = Math.max(2.5, 1.5 * s);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    stops.forEach((p, i) => {
      const q = P(p.x, p.z);
      if (i === 0) c.moveTo(q.x + off, q.y + off);
      else {
        const prev = P(stops[i - 1].x, stops[i - 1].z);
        c.lineTo(q.x + off, prev.y + off);
        c.lineTo(q.x + off, q.y + off);
      }
    });
    c.stroke();
  });
  for (const stn of plan.stations) {
    const q = P(stn.x, stn.z);
    const r = Math.max(3.5, 1.6 * s);
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#1b1b1b';
    c.lineWidth = Math.max(1.5, 0.6 * s);
    c.beginPath();
    c.arc(q.x, q.y, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    if (o.labels) {
      const right = stn.x < 80;
      text(c, stn.name, q.x + (right ? r + 3 : -r - 3), q.y + r + 7, FONT.sans(Math.max(9, 2.1 * s), 700), '#1b1b1b', right ? 'left' : 'right');
    }
  }
  // street names
  if (o.labels) {
    for (const st2 of plan.streets) {
      c.save();
      if (st2.axis === 'x') {
        const p = P(st2.at, -64);
        c.translate(p.x, p.y);
        c.rotate(-Math.PI / 2);
      } else {
        const p = P(-70, st2.at);
        c.translate(p.x, p.y);
      }
      text(c, st2.name, 0, 1, FONT.sans(Math.max(8, 1.9 * s), 700), 'rgba(58,49,41,0.75)');
      c.restore();
    }
    // neighbourhood names and landmarks
    for (const bl of plan.blocks) {
      const p = P(bl.cx, bl.cz);
      text(c, bl.name.toUpperCase(), p.x, p.y, FONT.display(Math.max(10, 2.6 * s)), 'rgba(42,38,34,0.75)', 'center', (bl.lot.x1 - bl.lot.x0) * s);
    }
    for (const l of plan.landmarks) {
      const p = P(l.x, l.z);
      c.fillStyle = '#c8423a';
      c.beginPath();
      c.moveTo(p.x, p.y - 6);
      c.lineTo(p.x + 5, p.y);
      c.lineTo(p.x, p.y + 6);
      c.lineTo(p.x - 5, p.y);
      c.closePath();
      c.fill();
      text(c, l.name, p.x, p.y + 14, FONT.sans(Math.max(9, 2 * s), 800), '#7a2a20');
    }
  }
  // exhibits
  for (const e of plan.exhibits) {
    const p = P(e.box.x, e.box.z);
    const done = o.entered[e.id];
    if (!e.n) {
      // a landmark: a small diamond, no number
      const r = Math.max(5, 2 * s);
      c.fillStyle = o.hover === e.id ? CSS.mustard : CSS.paper;
      c.strokeStyle = CSS.ink;
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(p.x, p.y - r);
      c.lineTo(p.x + r, p.y);
      c.lineTo(p.x, p.y + r);
      c.lineTo(p.x - r, p.y);
      c.closePath();
      c.fill();
      c.stroke();
      continue;
    }
    const r = Math.max(8, 3.2 * s);
    sketchCircle(c, p.x, p.y, r, { color: CSS.ink, width: 2, fill: done ? CSS.forest : o.hover === e.id ? CSS.mustard : CSS.paper });
    text(c, String(e.n), p.x, p.y + 1, FONT.display(r * 1.2), done ? CSS.paper : CSS.ink);
  }
  // player
  if (o.player) {
    const p = P(o.player.x, o.player.z);
    const hd = o.player.heading;
    const fx = Math.sin(hd);
    const fz = Math.cos(hd);
    const L = Math.max(9, 4 * s);
    c.fillStyle = '#d52b1e';
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(p.x + fx * L, p.y + fz * L);
    c.lineTo(p.x - fx * L * 0.6 + fz * L * 0.55, p.y - fz * L * 0.6 - fx * L * 0.55);
    c.lineTo(p.x - fx * L * 0.6 - fz * L * 0.55, p.y - fz * L * 0.6 + fx * L * 0.55);
    c.closePath();
    c.fill();
    c.stroke();
  }
  // frame
  sketchLine(c, 3, 3, w - 3, 3, { color: CSS.ink, width: 1.5 });
  sketchLine(c, w - 3, 3, w - 3, h - 3, { color: CSS.ink, width: 1.5 });
  sketchLine(c, w - 3, h - 3, 3, h - 3, { color: CSS.ink, width: 1.5 });
  sketchLine(c, 3, h - 3, 3, 3, { color: CSS.ink, width: 1.5 });
}

export function exhibitAt(plan: CityPlan, v: MapView, px: number, py: number): PlaceId | null {
  for (const e of plan.exhibits) {
    const p = toPx(v, e.box.x, e.box.z);
    if (Math.hypot(p.x - px, p.y - py) < Math.max(14, 3.4 * v.scale + 4)) return e.id;
  }
  return null;
}

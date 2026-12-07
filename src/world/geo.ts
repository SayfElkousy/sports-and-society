/**
 * Geometry builders. Static architecture is accumulated per material into a few large merged
 * geometries (one draw call each), with real-world UVs so textures keep a consistent scale,
 * vertex colours for tinting, and a baked ambient-occlusion gradient toward the ground.
 */
import * as THREE from 'three';
import { rng } from './rng';

const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _m3 = new THREE.Matrix3();

export interface BoxOpts {
  color?: number;
  /** metres per texture repeat; 0 = stretch 0..1 per face */
  uvScale?: number;
  /** skip faces: px nx py ny pz nz */
  skip?: Partial<Record<'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz', boolean>>;
  /** darken toward world y=0 up to this height (baked AO). 0 disables. */
  ao?: number;
  matrix?: THREE.Matrix4;
  /** custom UV rect per face (for atlas-mapped faces, e.g. sign fronts) */
  faceUV?: Partial<Record<'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz', { u0: number; v0: number; u1: number; v1: number }>>;
}

export class GeoBuilder {
  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  private c = new THREE.Color();

  get vertexCount() {
    return this.pos.length / 3;
  }

  /** Add a quad from 4 corners (counter-clockwise seen from the front). */
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, uvs: [number, number][], color: number, ao = 0, matrix?: THREE.Matrix4) {
    const base = this.vertexCount;
    const pts = [a, b, c, d].map((p) => (matrix ? p.clone().applyMatrix4(matrix) : p.clone()));
    _n.subVectors(pts[1], pts[0]).cross(_v.subVectors(pts[2], pts[0])).normalize();
    this.c.setHex(color);
    pts.forEach((p, i) => {
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(_n.x, _n.y, _n.z);
      this.uv.push(uvs[i][0], uvs[i][1]);
      const k = ao > 0 ? 0.62 + 0.38 * Math.min(1, Math.max(0, p.y / ao)) : 1;
      this.col.push(this.c.r * k, this.c.g * k, this.c.b * k);
    });
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  /** Axis-aligned (in local space) box centred at (x, y, z). */
  box(x: number, y: number, z: number, w: number, h: number, d: number, o: BoxOpts = {}) {
    const { color = 0xffffff, uvScale = 1, skip = {}, ao = 0, matrix, faceUV = {} } = o;
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    const y0 = y - h / 2;
    const y1 = y + h / 2;
    const z0 = z - d / 2;
    const z1 = z + d / 2;
    const V = (a: number, b: number, c: number) => new THREE.Vector3(a, b, c);
    const s = uvScale > 0 ? 1 / uvScale : 0;
    const uvq = (face: keyof NonNullable<BoxOpts['faceUV']>, u0: number, v0: number, u1: number, v1: number): [number, number][] => {
      const f = faceUV[face];
      if (f) return [[f.u0, f.v0], [f.u1, f.v0], [f.u1, f.v1], [f.u0, f.v1]];
      if (!s) return [[0, 0], [1, 0], [1, 1], [0, 1]];
      return [[u0 * s, v0 * s], [u1 * s, v0 * s], [u1 * s, v1 * s], [u0 * s, v1 * s]];
    };
    // world-ish UVs: use local coordinates plus the box centre so neighbouring boxes line up
    if (!skip.pz) this.quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), uvq('pz', x0, y0, x1, y1), color, ao, matrix);
    if (!skip.nz) this.quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), uvq('nz', -x1, y0, -x0, y1), color, ao, matrix);
    if (!skip.px) this.quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), uvq('px', -z1, y0, -z0, y1), color, ao, matrix);
    if (!skip.nx) this.quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), uvq('nx', z0, y0, z1, y1), color, ao, matrix);
    if (!skip.py) this.quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), uvq('py', x0, -z1, x1, -z0), color, 0, matrix);
    if (!skip.ny) this.quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), uvq('ny', x0, z0, x1, z1), color, 0, matrix);
  }

  /** A horizontal quad (ground decal, court, path) at height y. */
  ground(x0: number, z0: number, x1: number, z1: number, y: number, color: number, uvScale = 1, uvRect?: { u0: number; v0: number; u1: number; v1: number }) {
    const V = (a: number, b: number) => new THREE.Vector3(a, y, b);
    const s = uvScale > 0 ? 1 / uvScale : 1;
    const uvs: [number, number][] = uvRect
      ? [[uvRect.u0, uvRect.v0], [uvRect.u1, uvRect.v0], [uvRect.u1, uvRect.v1], [uvRect.u0, uvRect.v1]]
      : uvScale > 0
        ? [[x0 * s, -z1 * s], [x1 * s, -z1 * s], [x1 * s, -z0 * s], [x0 * s, -z0 * s]]
        : [[0, 0], [1, 0], [1, 1], [0, 1]];
    this.quad(V(x0, z1), V(x1, z1), V(x1, z0), V(x0, z0), uvs, color);
  }

  /** Generic geometry (cylinders, wedges) appended with a transform and colour. */
  geometry(g: THREE.BufferGeometry, matrix: THREE.Matrix4, color: number, ao = 0) {
    const gi = g.index ? g : g;
    const p = gi.getAttribute('position');
    const n = gi.getAttribute('normal');
    const u = gi.getAttribute('uv');
    const base = this.vertexCount;
    _m3.getNormalMatrix(matrix);
    this.c.setHex(color);
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(matrix);
      this.pos.push(_v.x, _v.y, _v.z);
      const k = ao > 0 ? 0.62 + 0.38 * Math.min(1, Math.max(0, _v.y / ao)) : 1;
      this.col.push(this.c.r * k, this.c.g * k, this.c.b * k);
      if (n) {
        _n.fromBufferAttribute(n, i).applyMatrix3(_m3).normalize();
        this.nor.push(_n.x, _n.y, _n.z);
      } else this.nor.push(0, 1, 0);
      if (u) this.uv.push(u.getX(i), u.getY(i));
      else this.uv.push(0, 0);
    }
    if (gi.index) for (let i = 0; i < gi.index.count; i++) this.idx.push(base + gi.index.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/**
 * Architectural linework: edges drawn with slight overshoot and wobble, like pen lines on a model.
 * Accumulated into a single LineSegments object.
 */
export class SketchLines {
  pts: number[] = [];
  private r = rng(1930);
  constructor(private jitter = 0.035, private overshoot = 0.18) {}

  line(a: THREE.Vector3, b: THREE.Vector3, passes = 1) {
    const d = _v.subVectors(b, a);
    const len = d.length();
    if (len < 0.01) return;
    d.normalize();
    for (let p = 0; p < passes; p++) {
      const o1 = this.overshoot * this.r.next() * Math.min(1, len / 2);
      const o2 = this.overshoot * this.r.next() * Math.min(1, len / 2);
      const j = () => (this.r.next() - 0.5) * this.jitter * 2;
      this.pts.push(a.x - d.x * o1 + j(), a.y - d.y * o1 + j(), a.z - d.z * o1 + j());
      this.pts.push(b.x + d.x * o2 + j(), b.y + d.y * o2 + j(), b.z + d.z * o2 + j());
    }
  }

  /** The 12 edges of a box, optionally transformed. Bottom edges are skipped (they sit on the ground). */
  box(x: number, y: number, z: number, w: number, h: number, d: number, matrix?: THREE.Matrix4, opts: { bottom?: boolean; verticals?: boolean } = {}) {
    const { bottom = false, verticals = true } = opts;
    const c = [
      [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1],
      [-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1],
    ].map(([a, b, cc]) => {
      const v = new THREE.Vector3(x + (a * w) / 2, y + (b * h) / 2, z + (cc * d) / 2);
      return matrix ? v.applyMatrix4(matrix) : v;
    });
    const top: [number, number][] = [[4, 5], [5, 6], [6, 7], [7, 4]];
    const bot: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0]];
    const ver: [number, number][] = [[0, 4], [1, 5], [2, 6], [3, 7]];
    for (const [i, k] of top) this.line(c[i], c[k], 2);
    if (bottom) for (const [i, k] of bot) this.line(c[i], c[k]);
    if (verticals) for (const [i, k] of ver) this.line(c[i], c[k]);
  }

  build(color: number, opacity: number) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pts, 3));
    const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    const l = new THREE.LineSegments(g, m);
    l.renderOrder = 2;
    l.frustumCulled = false;
    return l;
  }
}

/** Collects instance transforms + colours for one InstancedMesh. */
export class InstanceSet {
  mats: THREE.Matrix4[] = [];
  cols: THREE.Color[] = [];
  add(m: THREE.Matrix4, color?: number) {
    this.mats.push(m);
    this.cols.push(new THREE.Color(color ?? 0xffffff));
  }
  build(geo: THREE.BufferGeometry, mat: THREE.Material, opts: { castShadow?: boolean; receiveShadow?: boolean } = {}) {
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, this.mats.length));
    mesh.count = this.mats.length;
    this.mats.forEach((m, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, this.cols[i]);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = !!opts.castShadow;
    mesh.receiveShadow = opts.receiveShadow ?? true;
    mesh.computeBoundingSphere();
    return mesh;
  }
}

export const mtx = (x: number, y: number, z: number, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));

/* ------------------------------------------------------------------------------------------ */
/*      spatial chunking: one merged mesh per material per 64 m tile, so the camera and the     */
/*      shadow camera only draw the parts of the city they can see                              */
/* ------------------------------------------------------------------------------------------ */

export const CHUNK = 96;
const chunkKey = (x: number, z: number) => `${Math.floor(x / CHUNK)},${Math.floor(z / CHUNK)}`;

export interface GeoLike {
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, uvs: [number, number][], color: number, ao?: number, matrix?: THREE.Matrix4): void;
  box(x: number, y: number, z: number, w: number, h: number, d: number, o?: BoxOpts): void;
  ground(x0: number, z0: number, x1: number, z1: number, y: number, color: number, uvScale?: number, uvRect?: { u0: number; v0: number; u1: number; v1: number }): void;
  geometry(g: THREE.BufferGeometry, matrix: THREE.Matrix4, color: number, ao?: number): void;
  readonly vertexCount: number;
}

const _c = new THREE.Vector3();
export class ChunkedBuilder implements GeoLike {
  chunks = new Map<string, GeoBuilder>();
  private at(x: number, z: number) {
    const k = chunkKey(x, z);
    let g = this.chunks.get(k);
    if (!g) this.chunks.set(k, (g = new GeoBuilder()));
    return g;
  }
  get vertexCount() {
    let n = 0;
    for (const g of this.chunks.values()) n += g.vertexCount;
    return n;
  }
  quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, uvs: [number, number][], color: number, ao = 0, matrix?: THREE.Matrix4) {
    _c.copy(a).add(c).multiplyScalar(0.5);
    if (matrix) _c.applyMatrix4(matrix);
    this.at(_c.x, _c.z).quad(a, b, c, d, uvs, color, ao, matrix);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, o: BoxOpts = {}) {
    _c.set(x, y, z);
    if (o.matrix) _c.applyMatrix4(o.matrix);
    this.at(_c.x, _c.z).box(x, y, z, w, h, d, o);
  }
  ground(x0: number, z0: number, x1: number, z1: number, y: number, color: number, uvScale = 1, uvRect?: { u0: number; v0: number; u1: number; v1: number }) {
    this.at((x0 + x1) / 2, (z0 + z1) / 2).ground(x0, z0, x1, z1, y, color, uvScale, uvRect);
  }
  geometry(g: THREE.BufferGeometry, matrix: THREE.Matrix4, color: number, ao = 0) {
    _c.setFromMatrixPosition(matrix);
    this.at(_c.x, _c.z).geometry(g, matrix, color, ao);
  }
}

/** Instance sets split by tile, for the same reason. */
export class ChunkedInstances {
  chunks = new Map<string, InstanceSet>();
  get count() {
    let n = 0;
    for (const s of this.chunks.values()) n += s.mats.length;
    return n;
  }
  add(m: THREE.Matrix4, color?: number) {
    _c.setFromMatrixPosition(m);
    const k = chunkKey(_c.x, _c.z);
    let s = this.chunks.get(k);
    if (!s) this.chunks.set(k, (s = new InstanceSet()));
    s.add(m, color);
  }
  build(geo: THREE.BufferGeometry, mat: THREE.Material, opts: { castShadow?: boolean; receiveShadow?: boolean } = {}) {
    const g = new THREE.Group();
    for (const s of this.chunks.values()) g.add(s.build(geo, mat, opts));
    return g;
  }
}

import * as THREE from 'three';

export interface UVRect {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  /** pixel aspect, width / height */
  aspect: number;
}

/**
 * A canvas texture atlas with shelf packing. Signs, murals, posters and screens are drawn into a few
 * atlases so the whole city's signage merges into a handful of draw calls.
 */
export class CanvasAtlas {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly texture: THREE.CanvasTexture;
  private x = 0;
  private y = 0;
  private shelf = 0;
  private readonly pad = 4;
  private regions = new Map<string, { x: number; y: number; w: number; h: number; lw: number; lh: number; draw: (c: CanvasRenderingContext2D, w: number, h: number) => void }>();

  /** `scale` < 1 draws every region at reduced resolution (low quality), keeping the painters' logical sizes. */
  constructor(readonly size: number, background = '#000000', readonly scale = 1) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    this.ctx = this.canvas.getContext('2d')!;
    this.ctx.fillStyle = background;
    this.ctx.fillRect(0, 0, size, size);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.texture.generateMipmaps = true;
  }

  /** Reserve a region and draw into it. Returns UVs for geometry. Same key returns the same region. */
  add(key: string, lw: number, lh: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void): UVRect {
    const existing = this.regions.get(key);
    if (existing) return this.uv(existing);
    const w = Math.ceil(lw * this.scale);
    const h = Math.ceil(lh * this.scale);
    if (this.x + w + this.pad > this.size) {
      this.x = 0;
      this.y += this.shelf + this.pad;
      this.shelf = 0;
    }
    if (this.y + h > this.size) {
      // full: degrade gracefully (a plain patch) rather than failing to build the city
      console.warn(`Atlas ${this.size} full at ${key}`);
      return { u0: 0.5 / this.size, u1: 1.5 / this.size, v0: 1 - 1.5 / this.size, v1: 1 - 0.5 / this.size, aspect: lw / lh };
    }
    const r = { x: this.x, y: this.y, w, h, lw, lh, draw };
    this.x += w + this.pad;
    this.shelf = Math.max(this.shelf, h);
    this.regions.set(key, r);
    this.paint(r);
    return this.uv(r);
  }

  /** Redraw a region (for live screens), then flag the texture for upload. */
  redraw(key: string, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
    const r = this.regions.get(key);
    if (!r) return;
    r.draw = draw;
    this.paint(r);
    this.texture.needsUpdate = true;
  }

  private paint(r: { x: number; y: number; w: number; h: number; lw: number; lh: number; draw: (c: CanvasRenderingContext2D, w: number, h: number) => void }) {
    const c = this.ctx;
    c.save();
    c.beginPath();
    c.rect(r.x, r.y, r.w, r.h);
    c.clip();
    c.translate(r.x, r.y);
    if (this.scale !== 1) c.scale(this.scale, this.scale);
    r.draw(c, r.lw, r.lh);
    c.restore();
  }

  private uv(r: { x: number; y: number; w: number; h: number }): UVRect {
    const s = this.size;
    // half-texel inset avoids bleeding between regions
    return { u0: (r.x + 0.5) / s, u1: (r.x + r.w - 0.5) / s, v0: 1 - (r.y + r.h - 0.5) / s, v1: 1 - (r.y + 0.5) / s, aspect: r.w / r.h };
  }
}

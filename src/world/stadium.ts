/** Animated players replaying an invented passage of play on the soccer pitch. */
import * as THREE from 'three';
import { P } from './palette';
import { CURB_H } from './layout';
import { TRACKS, DURATION, sample, track, RUN_WINDOW } from '../replay/data';
import { bodyParts, SKIN_TONES } from './crowd';

export class PitchPlay {
  group = new THREE.Group();
  private tops: THREE.InstancedMesh;
  private skins: THREE.InstancedMesh;
  private legs: THREE.InstancedMesh;
  private last: { x: number; z: number; rot: number }[] = [];
  private ball: THREE.Mesh;
  private ring: THREE.Mesh;
  private trail: THREE.Line;
  private players = TRACKS.filter((t) => t.team !== 'ball');
  private m = new THREE.Matrix4();
  constructor(
    private s: { x: number; z: number; pw: number; pd: number },
    ballMat: THREE.Material,
  ) {
    const parts = bodyParts('stand');
    const kit = (g: THREE.BufferGeometry) => new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.8 }), this.players.length);
    this.tops = kit(parts.top);
    this.skins = kit(parts.skin);
    this.legs = kit(parts.legs);
    const col = new THREE.Color();
    this.players.forEach((p, i) => {
      this.tops.setColorAt(i, col.setHex(p.id === 'p8' ? P.mustard : p.team === 'light' ? 0xf5f2ea : 0x1f6b52));
      this.skins.setColorAt(i, col.setHex(SKIN_TONES[(i * 3) % SKIN_TONES.length]));
      this.legs.setColorAt(i, col.setHex(p.team === 'light' ? 0x1f2f57 : 0xf5f2ea));
    });
    for (const im of [this.tops, this.skins, this.legs]) {
      im.castShadow = true;
      im.frustumCulled = false;
    }
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), ballMat);
    this.ball.castShadow = true;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.85, 24), new THREE.MeshBasicMaterial({ color: P.mustard, transparent: true, opacity: 0.85 }));
    this.ring.rotation.x = -Math.PI / 2;
    // #8's run, painted on the turf as a dashed line
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const [x, y] = sample(track('p8'), RUN_WINDOW[0] + ((RUN_WINDOW[1] - RUN_WINDOW[0]) * i) / 40);
      pts.push(this.map(x, y, 0.05));
    }
    this.trail = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: P.mustard, dashSize: 0.6, gapSize: 0.4 }));
    this.trail.computeLineDistances();
    this.group.add(this.tops, this.skins, this.legs, this.ball, this.ring, this.trail);
  }
  /** the player whose run off the ball the pitch marks */
  get runPos() {
    return this.ring.position;
  }
  get ballPos() {
    return this.ball.position;
  }
  private map(x: number, y: number, h = 0) {
    return new THREE.Vector3(this.s.x + (x - 52.5) * (this.s.pw / 105), CURB_H + 0.02 + h, this.s.z + (y - 34) * (this.s.pd / 68));
  }
  update(time: number) {
    const t = time % (DURATION + 2);
    this.players.forEach((p, i) => {
      const [x, y] = sample(p, t);
      const v = this.map(x, y);
      const was = this.last[i] ?? { x: v.x, z: v.z, rot: p.team === 'light' ? Math.PI / 2 : -Math.PI / 2 };
      const dx = v.x - was.x;
      const dz = v.z - was.z;
      const moving = Math.hypot(dx, dz) > 0.002;
      if (moving) was.rot += Math.atan2(Math.sin(Math.atan2(dx, dz) - was.rot), Math.cos(Math.atan2(dx, dz) - was.rot)) * 0.2;
      this.last[i] = { x: v.x, z: v.z, rot: was.rot };
      this.m.makeRotationY(was.rot);
      if (moving) this.m.multiply(new THREE.Matrix4().makeRotationX(0.14));
      this.m.setPosition(v.x, v.y + (moving ? Math.abs(Math.sin(time * 9 + i)) * 0.07 : 0), v.z);
      for (const im of [this.tops, this.skins, this.legs]) im.setMatrixAt(i, this.m);
      if (p.id === 'p8') this.ring.position.set(v.x, v.y + 0.03, v.z);
    });
    for (const im of [this.tops, this.skins, this.legs]) im.instanceMatrix.needsUpdate = true;
    const [bx, by] = sample(track('ball'), t);
    const b = this.map(bx, by, 0.28);
    this.ball.position.copy(b);
  }
}

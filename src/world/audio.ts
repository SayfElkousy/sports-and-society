/**
 * Restrained spatial audio, synthesised in the browser (no recordings): an electric motor whine,
 * bumps, ball bounces, a low crowd near the stadium, soft notification ticks on the social block,
 * and wind in the park. Muted until the visitor turns it on; nothing depends on it.
 */
export type SoundZone = 'court' | 'stadium' | 'gym' | 'chilos' | 'tech' | 'park' | 'playground' | 'social';

export class CityAudio {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private motor!: OscillatorNode;
  private motorGain!: GainNode;
  private crowd!: GainNode;
  private wind!: GainNode;
  private murmur!: GainNode;
  private traffic!: GainNode;
  private enabled = false;
  private next: Record<string, number> = {};

  setEnabled(on: boolean) {
    this.enabled = on;
    if (on) this.ensure();
    if (this.ctx) {
      if (on) void this.ctx.resume();
      this.master.gain.setTargetAtTime(on ? 0.6 : 0, this.ctx.currentTime, 0.1);
    }
  }

  private ensure() {
    if (this.ctx) return;
    try {
      const ctx = new AudioContext();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(ctx.destination);
      this.motor = ctx.createOscillator();
      this.motor.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 700;
      this.motorGain = ctx.createGain();
      this.motorGain.gain.value = 0;
      this.motor.connect(lp).connect(this.motorGain).connect(this.master);
      this.motor.start();
      this.crowd = this.noiseBed(ctx, 'bandpass', 420, 0.8);
      this.wind = this.noiseBed(ctx, 'lowpass', 380, 0.3);
      this.murmur = this.noiseBed(ctx, 'bandpass', 650, 2.2);
      this.traffic = this.noiseBed(ctx, 'lowpass', 160, 0.5);
    } catch {
      this.ctx = null;
    }
  }

  private noiseBed(ctx: AudioContext, type: BiquadFilterType, f: number, q: number) {
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      d[i] = last * 3.5;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = type;
    filt.frequency.value = f;
    filt.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(filt).connect(g).connect(this.master);
    src.start();
    return g;
  }

  private every(key: string, min: number, max: number) {
    const t = this.ctx!.currentTime;
    if (t < (this.next[key] ?? 0)) return false;
    this.next[key] = t + min + Math.random() * (max - min);
    return true;
  }

  /** Called every frame with the car's speed and how close it is (0..1) to each neighbourhood. */
  update(speed: number, boost: boolean, z: Partial<Record<SoundZone, number>>) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    this.motor.frequency.setTargetAtTime(60 + speed * 9 + (boost ? 40 : 0), t, 0.08);
    this.motorGain.gain.setTargetAtTime(Math.min(0.06, 0.012 + speed * 0.0035), t, 0.1);
    this.crowd.gain.setTargetAtTime(0.5 * (z.stadium ?? 0) + 0.08 * (z.playground ?? 0), t, 0.3);
    this.wind.gain.setTargetAtTime(0.32 * (z.park ?? 0), t, 0.3);
    this.murmur.gain.setTargetAtTime(0.22 * (z.chilos ?? 0), t, 0.3);
    this.traffic.gain.setTargetAtTime(0.1, t, 0.5);
    const court = Math.max(z.court ?? 0, z.playground ?? 0);
    if (court > 0.05 && this.every('bounce', 0.45, 0.9)) this.thud(0.9 * court + 0.2, 'basketball');
    if (court > 0.2 && this.every('squeak', 1.5, 4)) this.chirp(2400 + Math.random() * 900, 0.05 * court);
    if ((z.gym ?? 0) > 0.05 && this.every('clank', 1.8, 4)) this.clank(0.12 * (z.gym ?? 0));
    if ((z.tech ?? 0) > 0.05 && this.every('ui', 0.8, 2.2)) this.blip(1800 + Math.random() * 500, 0.03 * (z.tech ?? 0));
    if ((z.social ?? 0) > 0.05 && this.every('social', 0.6, 2.2)) this.blip(1400 + Math.random() * 600, 0.04 * (z.social ?? 0));
    if ((z.chilos ?? 0) > 0.1 && this.every('music', 0.42, 0.42)) {
      // a soft walking bass line from the bar
      const notes = [110, 138.6, 164.8, 146.8, 123.5, 155.6, 185, 164.8];
      const i = Math.floor(t / 0.42) % notes.length;
      this.note(notes[i], 0.05 * (z.chilos ?? 0));
    }
  }

  blip(freq: number, vol: number) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.14);
  }

  private chirp(freq: number, vol: number) {
    const t = this.ctx!.currentTime;
    const o = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 1.3, t + 0.06);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.1);
  }

  private clank(vol: number) {
    const t = this.ctx!.currentTime;
    for (const f of [520, 1310, 2210]) {
      const o = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      o.type = 'square';
      o.frequency.value = f;
      g.gain.setValueAtTime(vol / 3, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.4);
    }
  }

  private note(freq: number, vol: number) {
    const t = this.ctx!.currentTime;
    const o = this.ctx!.createOscillator();
    const g = this.ctx!.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.4);
  }

  thud(strength: number, kind: 'car' | 'basketball' | 'soccer' | 'cone' | 'crate' | 'sign') {
    if (!this.ctx || !this.enabled || strength < 0.15) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const f = { car: 70, basketball: 140, soccer: 180, cone: 320, crate: 90, sign: 260 }[kind];
    o.type = kind === 'cone' || kind === 'sign' ? 'triangle' : 'sine';
    o.frequency.setValueAtTime(f * 1.6, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
    g.gain.setValueAtTime(Math.min(0.35, strength * 0.25), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.3);
  }
}

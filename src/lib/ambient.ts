/**
 * Suono d'ambiente del museo, creato direttamente nel browser (nessun file da scaricare):
 * il fruscio leggero di una sala, una nota bassa che respira piano e ogni tanto
 * un rintocco lontano. Se in config.ts c'è AMBIENT_URL, suona invece quel file in loop.
 */
import { AMBIENT_URL } from './config';

const VOLUME = 0.55;
// scala pentatonica in La: i rintocchi non stonano mai fra loro
const CHIMES = [440, 493.88, 554.37, 659.25, 739.99, 880];

export class Ambient {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private audio: HTMLAudioElement | null = null;
  on = false;

  /** Da chiamare dentro un tocco o un clic: i browser non permettono suoni prima. */
  start() {
    if (this.on) return;
    this.on = true;
    if (AMBIENT_URL) {
      this.audio ??= Object.assign(new Audio(AMBIENT_URL), { loop: true, volume: 0.5 });
      void this.audio.play().catch(() => undefined);
      return;
    }
    if (!this.ctx) this.build();
    const ctx = this.ctx!;
    void ctx.resume();
    const g = this.master!.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.linearRampToValueAtTime(VOLUME, ctx.currentTime + 3);
    this.scheduleChime();
  }

  stop() {
    if (!this.on) return;
    this.on = false;
    if (this.audio) {
      this.audio.pause();
      return;
    }
    if (this.timer) clearTimeout(this.timer);
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const g = this.master.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
    setTimeout(() => !this.on && void ctx.suspend(), 900);
  }

  dispose() {
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
    this.audio = null;
  }

  private build() {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.ctx = ctx;
    this.master = master;

    // fruscio della sala: rumore "marrone" filtrato, molto basso
    const len = ctx.sampleRate * 4;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380;
    const ng = ctx.createGain();
    ng.gain.value = 0.09;
    noise.connect(lp).connect(ng).connect(master);
    noise.start();

    // nota bassa che respira: due toni vicini e un respiro lento sul volume
    const pad = ctx.createGain();
    pad.gain.value = 0.035;
    const padLp = ctx.createBiquadFilter();
    padLp.type = 'lowpass';
    padLp.frequency.value = 600;
    pad.connect(padLp).connect(master);
    for (const [f, type] of [
      [110, 'sine'],
      [164.81, 'triangle'],
      [220.6, 'sine'],
    ] as const) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.connect(pad);
      o.start();
    }
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.015;
    lfo.connect(lfoGain).connect(pad.gain);
    lfo.start();

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend();
      else if (this.on) void this.ctx.resume();
    });
  }

  /** Un rintocco lontano ogni 7-16 secondi. */
  private scheduleChime() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (!this.on || !this.ctx || !this.master) return;
      const ctx = this.ctx;
      const t = ctx.currentTime;
      const f = CHIMES[Math.floor(Math.random() * CHIMES.length)];
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.022, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 5);
      g.connect(this.master);
      for (const [mult, vol] of [
        [1, 1],
        [2.01, 0.25],
      ]) {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f * mult;
        const og = ctx.createGain();
        og.gain.value = vol;
        o.connect(og).connect(g);
        o.start(t);
        o.stop(t + 5.1);
      }
      this.scheduleChime();
    }, 7000 + Math.random() * 9000);
  }
}

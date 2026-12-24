import { burst, tone } from '../audio/synth';
import type { StreetEvent } from './street';

/** What is underfoot, or under the wheels. */
export type Under = 'stone' | 'grass' | 'sand' | 'snow' | 'wood';

/** Where sounds go: the game's own effects bus, when there is one and it isn't muted. */
export interface Bus {
  ctx: AudioContext;
  out: AudioNode;
}

/** The street's own sounds, made as all the game's are: a few notes and a puff of noise each. */
export class StreetSound {
  private engine: { stop(): void; set(v: number, go: boolean): void } | null = null;
  private left = false;

  constructor(private readonly bus: () => Bus | null) {}

  play(what: StreetEvent, how = 0, under: Under = 'stone'): void {
    const b = this.bus();
    if (!b) return;
    const { ctx, out } = b;
    const t = ctx.currentTime + 0.005;
    switch (what) {
      case 'step': {
        this.left = !this.left;
        const loud = 0.055 + Math.min(0.05, how * 0.009);
        const lift = this.left ? 1 : 1.09;
        if (under === 'stone')
          burst(ctx, out, t, { f0: 1500 * lift, f1: 700, q: 0.9, gain: loud, dur: 0.045 });
        else if (under === 'wood')
          tone(ctx, out, t, { type: 'triangle', f0: 170 * lift, f1: 120, gain: loud * 2.4, dur: 0.07 });
        else if (under === 'snow')
          burst(ctx, out, t, { colour: 'pink', f0: 2600, f1: 1300, q: 0.7, gain: loud * 1.5, dur: 0.11 });
        else
          burst(ctx, out, t, {
            colour: 'pink',
            f0: under === 'sand' ? 900 : 620 * lift,
            q: 0.6,
            gain: loud * 1.6,
            dur: 0.09,
          });
        break;
      }
      case 'jump':
        tone(ctx, out, t, { type: 'triangle', f0: 260, f1: 520, gain: 0.05, dur: 0.12 });
        break;
      case 'land':
        burst(ctx, out, t, {
          colour: 'brown',
          filter: 'lowpass',
          f0: 500,
          gain: 0.12 + how * 0.02,
          dur: 0.1,
        });
        break;
      case 'hop':
        tone(ctx, out, t, { type: 'triangle', f0: 300, f1: 760, gain: 0.07, dur: 0.24 });
        break;
      case 'door':
        burst(ctx, out, t, { colour: 'brown', filter: 'lowpass', f0: 380, gain: 0.34, dur: 0.1 });
        burst(ctx, out, t + 0.035, { f0: 1900, q: 2, gain: 0.07, dur: 0.03 });
        break;
      case 'knock':
        for (const [k, at] of [0, 0.13].entries())
          burst(ctx, out, t + at, {
            colour: 'brown',
            filter: 'lowpass',
            f0: 900 - k * 120,
            gain: 0.3,
            dur: 0.05,
          });
        break;
      case 'bump':
        burst(ctx, out, t, {
          colour: 'brown',
          filter: 'lowpass',
          f0: 420,
          gain: Math.min(0.42, 0.1 + how * 0.022),
          dur: 0.16,
        });
        tone(ctx, out, t, {
          type: 'triangle',
          f0: 190,
          f1: 120,
          gain: Math.min(0.2, 0.04 + how * 0.012),
          dur: 0.14,
        });
        break;
      case 'horn':
        this.meep(b, t, 1, 0.11);
        break;
      case 'answer':
        // Each car has a voice of its own, and takes a moment to think of it.
        this.meep(b, t + 0.45 + (how % 5) * 0.07, 0.72 + ((how * 0.618) % 1) * 0.6, 0.05);
        break;
      case 'hopped':
        tone(ctx, out, t, { type: 'sine', f0: 560, f1: 980, gain: 0.05, dur: 0.13 });
        break;
      case 'wave':
        for (let k = 0; k < Math.min(3, how); k++)
          tone(ctx, out, t + 0.3 + k * 0.13, {
            type: 'sine',
            f0: 620 + k * 110,
            f1: 780 + k * 110,
            gain: 0.04,
            dur: 0.1,
          });
        break;
      case 'call':
        tone(ctx, out, t, { type: 'sine', f0: 1300, f1: 420, gain: 0.06, dur: 0.38 });
        for (const [d, g] of [
          [0.41, 0.3],
          [0.68, 0.14],
        ] as const)
          burst(ctx, out, t + d, { colour: 'brown', filter: 'lowpass', f0: 420, gain: g, dur: 0.13 });
        break;
      case 'photo':
        burst(ctx, out, t, { f0: 3200, q: 1.5, gain: 0.09, dur: 0.03 });
        burst(ctx, out, t + 0.09, { f0: 2300, q: 1.5, gain: 0.08, dur: 0.04 });
        break;
      case 'down':
      case 'up':
        break;
    }
  }

  private meep(b: Bus, t: number, pitch: number, gain: number): void {
    for (const f of [392, 494])
      tone(b.ctx, b.out, t, {
        type: 'square',
        f0: f * pitch,
        gain: gain * 0.5,
        attack: 0.012,
        dur: 0.26,
        lp: 1900,
      });
  }

  /** The motor of the car they are in: a hum that climbs through its gears; null when there is none. */
  motor(speed: number | null, go: boolean): void {
    if (speed === null) {
      this.engine?.stop();
      this.engine = null;
      return;
    }
    this.engine ??= this.start();
    this.engine?.set(Math.abs(speed), go);
  }

  private start(): { stop(): void; set(v: number, go: boolean): void } | null {
    const b = this.bus();
    if (!b) return null;
    const { ctx, out } = b;
    const low = ctx.createOscillator();
    const high = ctx.createOscillator();
    low.type = 'triangle';
    high.type = 'sawtooth';
    const mix = ctx.createGain();
    mix.gain.value = 0.28;
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    low.connect(soft);
    high.connect(mix).connect(soft);
    soft.connect(gain).connect(out);
    low.start();
    high.start();
    let load = 0;
    return {
      set: (v, go) => {
        const t = ctx.currentTime;
        load += ((go ? 1 : 0) - load) * 0.12;
        // Three gears: up through each, a drop between them.
        const gear = v < 7 ? 0 : v < 15 ? 1 : 2;
        const [from, to] = [
          [0, 7],
          [7, 15],
          [15, 34],
        ][gear]!;
        const rev = Math.min(1, (v - from!) / (to! - from!));
        const f = 46 + gear * 7 + rev * (gear ? 40 : 52);
        low.frequency.setTargetAtTime(f, t, 0.05);
        high.frequency.setTargetAtTime(f * 2.01, t, 0.05);
        soft.frequency.setTargetAtTime(300 + rev * 420 + load * 260, t, 0.08);
        gain.gain.setTargetAtTime(0.05 + 0.05 * load + 0.02 * rev, t, 0.08);
      },
      stop: () => {
        const t = ctx.currentTime;
        gain.gain.setTargetAtTime(0, t, 0.09);
        low.stop(t + 0.6);
        high.stop(t + 0.6);
        setTimeout(() => gain.disconnect(), 900);
      },
    };
  }

  dispose(): void {
    this.motor(null, false);
  }
}

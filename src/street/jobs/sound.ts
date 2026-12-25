import { burst, tone } from '../../audio/synth';
import type { Bus, StreetSound } from '../sound';

/**
 * The jobs' sounds, by name (docs/plans/street-sounds.md): most are the street's own; a few small ones are made here.
 */
export type JobSound =
  | 'start'
  | 'aboard'
  | 'ouch'
  | 'coin'
  | 'throw'
  | 'cheer'
  | 'hurry'
  | 'boing'
  | 'giggle'
  | 'out'
  | 'done'
  | 'away'
  | 'press';

/** `how` is how many, or how far through a run of them. */
export function jobSound(sounds: StreetSound, bus: Bus | null, name: JobSound, how = 0): void {
  switch (name) {
    case 'start':
      return sounds.play('countGo');
    case 'aboard':
      return sounds.play('carShut');
    case 'coin':
      // (One after another they climb a little.)
      return sounds.play('coins', { how: Math.min(1, how / 20), pitch: 1 + 0.03 * Math.min(8, how) });
    case 'cheer':
      return sounds.play('whee');
    case 'hurry':
      for (const after of [0, 1, 2]) sounds.play('countTick', { after });
      return;
    case 'boing':
      return sounds.play('jump', { pitch: 1.25 });
    case 'done':
      return sounds.play('wellDone');
    case 'away':
      return sounds.play('neverMind');
    default:
      return small(bus, name);
  }
}

function small(bus: Bus | null, name: JobSound): void {
  if (!bus) return;
  const { ctx, out } = bus;
  const t = ctx.currentTime + 0.005;
  switch (name) {
    case 'ouch':
      tone(ctx, out, t, { type: 'triangle', f0: 620, f1: 330, gain: 0.07, dur: 0.18 });
      return;
    case 'throw':
      tone(ctx, out, t, { type: 'sine', f0: 420, f1: 1100, gain: 0.06, dur: 0.3 });
      burst(ctx, out, t, { colour: 'pink', f0: 900, f1: 2200, q: 0.8, gain: 0.07, dur: 0.25 });
      return;
    case 'giggle':
      for (const [k, f0] of [880, 988, 880, 1047, 932].entries())
        tone(ctx, out, t + k * 0.075, { type: 'sine', f0, gain: 0.035, dur: 0.07, lp: 4200 });
      return;
    case 'out':
      burst(ctx, out, t, { f0: 4200, f1: 1200, q: 0.6, gain: 0.13, dur: 0.4 });
      tone(ctx, out, t + 0.05, { type: 'sine', f0: 520, f1: 780, gain: 0.05, dur: 0.16 });
      return;
    case 'press':
      tone(ctx, out, t, { type: 'triangle', f0: 560, f1: 640, gain: 0.05, dur: 0.06 });
  }
}

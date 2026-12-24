import { burst, tone } from '../../audio/synth';
import type { Bus } from '../sound';

/**
 * The jobs' sounds, by name: one small function, so that whoever makes the street's sounds can fill it with better
 * ones without looking further (docs/plans/street-jobs.md has the list and what each is for).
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
  | 'hiss'
  | 'out'
  | 'siren'
  | 'done'
  | 'away'
  | 'press';

/** `how` is how many, or how far through a run of them (a coin climbs a little with each). */
export function jobSound(bus: Bus | null, name: JobSound, how = 0): void {
  if (!bus) return;
  const { ctx, out } = bus;
  const t = ctx.currentTime + 0.005;
  const run = (
    notes: readonly number[],
    every: number,
    gain: number,
    dur = 0.16,
    type: OscillatorType = 'triangle',
  ) => notes.forEach((f0, k) => tone(ctx, out, t + k * every, { type, f0, gain, dur, lp: 4200 }));
  switch (name) {
    case 'start':
      return run([523, 659, 784], 0.08, 0.075);
    case 'aboard':
      return run([440, 660], 0.09, 0.07);
    case 'ouch':
      tone(ctx, out, t, { type: 'triangle', f0: 620, f1: 330, gain: 0.07, dur: 0.18 });
      return;
    case 'coin':
      return run([988, 1319], 0.06, 0.05 + 0.01 * Math.min(1, how / 20), 0.14);
    case 'throw':
      tone(ctx, out, t, { type: 'sine', f0: 420, f1: 1100, gain: 0.06, dur: 0.3 });
      burst(ctx, out, t, { colour: 'pink', f0: 900, f1: 2200, q: 0.8, gain: 0.07, dur: 0.25 });
      return;
    case 'cheer':
      return run([659, 784, 988, 784, 988], 0.07, 0.055, 0.12);
    case 'hurry':
      return run([740, 740, 740], 0.16, 0.05, 0.08, 'square');
    case 'boing':
      tone(ctx, out, t, { type: 'triangle', f0: 180, f1: 560, gain: 0.09, dur: 0.22 });
      return;
    case 'giggle':
      return run([880, 988, 880, 1047, 932], 0.075, 0.035, 0.07, 'sine');
    case 'hiss':
      burst(ctx, out, t, { f0: 5200, f1: 3400, q: 0.5, gain: 0.045, dur: 0.16 });
      return;
    case 'out':
      burst(ctx, out, t, { f0: 4200, f1: 1200, q: 0.6, gain: 0.13, dur: 0.4 });
      tone(ctx, out, t + 0.05, { type: 'sine', f0: 520, f1: 780, gain: 0.05, dur: 0.16 });
      return;
    case 'siren':
      // Two toy notes, twice: nee-naw.
      for (let k = 0; k < 4; k++)
        tone(ctx, out, t + k * 0.24, {
          type: 'square',
          f0: k % 2 ? 466 : 622,
          gain: 0.03,
          dur: 0.23,
          lp: 1500,
        });
      return;
    case 'done':
      return run([523, 659, 784, 1047], 0.1, 0.085, 0.24);
    case 'away':
      return run([523, 440, 349], 0.14, 0.06, 0.22);
    case 'press':
      tone(ctx, out, t, { type: 'triangle', f0: 560, f1: 640, gain: 0.05, dur: 0.06 });
  }
}

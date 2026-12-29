import { tone } from '../../audio/synth';

/** Up the scale of five, which has no wrong note in it. */
const SCALE = [0, 2, 4, 7, 9];

/** A cork's pop with a note in it, the `n`th of a row: one more thing has come up out of the High Street. */
export const pop =
  (n: number) =>
  (ctx: BaseAudioContext, out: AudioNode, t: number): number => {
    const note = SCALE[n % SCALE.length]! + 12 * Math.floor(n / SCALE.length);
    const f0 = 392 * 2 ** (note / 12);
    tone(ctx, out, t, { f0: 210, f1: 620, gain: 0.22, dur: 0.07 });
    return tone(ctx, out, t + 0.03, { type: 'triangle', f0, gain: 0.1, dur: 0.28 });
  };

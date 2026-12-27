import type { Bus } from '../sound';

/**
 * Small noises of the dig's own, made on the spot. `gain`: 1 is the player's own. None is louder than a bus's horn, and
 * each has something above 400 Hz to it: below that a phone's speaker has nothing to say.
 */

function ping(
  bus: Bus,
  f: number,
  gain: number,
  long: number,
  shape: OscillatorType,
  after = 0,
  to = f,
): void {
  const { ctx, out } = bus;
  const t = ctx.currentTime + after;
  const [o, g] = [ctx.createOscillator(), ctx.createGain()];
  o.type = shape;
  o.frequency.setValueAtTime(f, t);
  if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + long + 0.02);
}

/** A tooth of the winch goes by: higher the tighter the rope is (0 to 1). */
export function tooth(bus: Bus | null, tight: number, gain = 1): void {
  if (!bus) return;
  ping(bus, 1100 + tight * 800, 0.09 * gain, 0.035, 'square');
  ping(bus, 460 + tight * 200, 0.26 * gain, 0.06, 'triangle');
}

/** Old springs and old wood. */
export function creak(bus: Bus | null, gain = 1): void {
  if (!bus) return;
  const f = 400 + Math.random() * 90;
  for (let k = 0; k < 4; k++) ping(bus, f * (1 + k * 0.09), 0.12 * gain, 0.1, 'sawtooth', k * 0.055, f * (1.1 + k * 0.09)); // prettier-ignore
}

/** Ding ding. */
export function bell(bus: Bus | null, gain = 1): void {
  if (!bus) return;
  for (const after of [0, 0.24])
    for (const [f, g, l] of [
      [1318, 0.072, 1.5],
      [2637, 0.036, 0.9],
      [3560, 0.02, 0.5],
      [5280, 0.012, 0.25],
    ] as const)
      ping(bus, f, g * gain * (after ? 1 : 0.8), l, 'sine', after);
}

/** An umbrella opens. */
export function flap(bus: Bus | null, gain = 1): void {
  if (!bus) return;
  ping(bus, 520, 0.22 * gain, 0.09, 'triangle', 0, 200);
  ping(bus, 620, 0.06 * gain, 0.05, 'square', 0.03, 300);
}

/** A bite. */
export function munch(bus: Bus | null, gain = 1): void {
  if (!bus) return;
  for (const after of [0, 0.13, 0.27]) {
    ping(bus, 420, 0.08 * gain, 0.05, 'square', after, 160);
    ping(bus, 420, 0.14 * gain, 0.07, 'triangle', after + 0.01, 210);
  }
}

/** The bones are in tune, five notes to the octave from the middle of a piano up: a bone struck, `k` from 0. */
const TUNE = [0, 2, 4, 7, 9];
export const pitchOf = (k: number, flat = 0): number =>
  261.6 * 2 ** (Math.floor(k / 5) + (TUNE[((k % 5) + 5) % 5]! - flat) / 12);
export function bone(bus: Bus | null, k: number, gain = 1, after = 0, flat = 0): void {
  if (!bus) return;
  const f = pitchOf(k, flat);
  ping(bus, f, 0.185 * gain, 0.55, 'sine', after);
  ping(bus, f * 3.93, 0.05 * gain, 0.16, 'sine', after);
  ping(bus, f * 9.2, 0.022 * gain, 0.05, 'triangle', after);
}
/** The crust comes off. */
export function crumble(bus: Bus | null, gain = 1): void {
  if (!bus) return;
  ping(bus, 430, 0.2 * gain, 0.07, 'triangle', 0, 170);
  for (let i = 0; i < 3; i++) ping(bus, 500 + Math.random() * 700, 0.025 * gain, 0.03, 'square', 0.02 + i * 0.03, 220); // prettier-ignore
}

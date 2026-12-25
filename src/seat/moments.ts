import { along, placeAt, spotAt, TRACK, TRAIN, type Ride, type Track } from '../sim/park/track';

/**
 * What happens on a coaster as somebody in the front seat meets it: where it is lifted, where it falls away and where
 * the camera by the track goes off. Worked out once from the track itself, so it holds for the ready-made ones and for
 * every one a player draws. Pure.
 */

/** The front car's middle is this far ahead of the train's (m). */
export const LEAD = ((TRAIN.cars - 1) / 2) * TRAIN.gap;

export interface Drop {
  /** Where the front car goes over the edge, and how far down it is from there (m). */
  s: number;
  fall: number;
  /** Where it is on its steepest. */
  steep: number;
}

export interface Moments {
  /** Everything worth a shout, in the order it comes from the station: drops, and going over the top. */
  drops: Drop[];
  over: number[];
  /** Where the photo is taken: the front car well into the biggest drop. */
  photo: number;
}

/** A drop is steeper than this (the share of a metre lost in a metre gone), and at least so far down (m). */
const STEEP = 0.4;
const FALL = 4;

export function momentsOf(track: Track): Moments {
  const { n, s, way, at, piece, plan, first } = track;
  const drops: Drop[] = [];
  const over: number[] = [];
  let from = -1;
  let steep = 0;
  const y = (i: number) => at[i * 3 + 1]!;
  for (let i = 0; i < n; i++) {
    const down = -way[i * 3 + 1]!;
    const kind = plan.pieces[piece[i]!]?.p;
    // (A loop has a way down of its own, and is counted as itself.)
    const falls = down > STEEP && kind !== 'loop' && kind !== 'corkscrew';
    if (falls && from < 0) from = steep = i;
    if (falls && down > -way[steep * 3 + 1]!) steep = i;
    if (from >= 0 && (!falls || i === n - 1)) {
      const fall = y(from) - y(i);
      if (fall >= FALL) drops.push({ s: s[from]!, fall, steep: s[steep]! });
      from = -1;
    }
  }
  plan.pieces.forEach((p, k) => {
    if (p.p === 'loop' || p.p === 'corkscrew') over.push(s[first[k]!]!);
  });
  const big = drops.reduce<Drop | null>((a, b) => (a && a.fall >= b.fall ? a : b), null);
  // (Nothing to fall off, on the tamest of them: wherever it is at its steepest, then.)
  let flat = 0;
  for (let i = 0; i < n; i++) if (way[i * 3 + 1]! < way[flat * 3 + 1]!) flat = i;
  return { drops, over, photo: big ? big.steep : (s[flat] ?? 0) };
}

/** Has the front car gone past `s` on its way from `a` to `b` (metres along, round and round)? */
export function passed(track: Track, a: number, b: number, s: number): boolean {
  const gone = along(track, b - a);
  // (A step back, or a leap: nothing was passed.)
  return gone < track.length / 2 && along(track, s - a) < gone;
}

/** How fast it goes `t` seconds into its round (m/s). */
export function speedAt(track: Track, ride: Ride, t: number): number {
  const d = 0.05;
  const [a, b] = [Math.max(0, t - d), Math.min(ride.seconds, t + d)];
  const gone = placeAt(track, ride, b) - placeAt(track, ride, a);
  return Math.max(0, gone < -track.length / 2 ? gone + track.length : gone) / Math.max(1e-6, b - a);
}

/** What the front car is on. */
export const kindAt = (track: Track, s: number) => track.plan.pieces[spotAt(track, s).piece]?.p ?? 'straight';

/** Metres between two clacks of the chain. */
export const LINK = TRACK.step * 1.7;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Where somebody looks who asked for less movement: always level, never rolling over. The way they face follows the
 * track over the ground, softly, and is kept while the train is on its head; up and down only a little.
 */
export class Level {
  yaw = NaN;
  pitch = 0;

  step(way: readonly number[], up: readonly number[], dt: number): void {
    const flat = Math.hypot(way[0]!, way[2]!);
    const want = up[1]! > 0.3 && flat > 0.3 ? Math.atan2(way[2]!, way[0]!) : this.yaw;
    if (Number.isNaN(this.yaw)) this.yaw = Number.isNaN(want) ? 0 : want;
    const soft = 1 - Math.exp(-dt / 0.45);
    if (!Number.isNaN(want)) this.yaw = wrap(this.yaw + wrap(want - this.yaw) * soft);
    const tip = up[1]! > 0.3 ? clamp(Math.asin(clamp(way[1]!, -1, 1)), -0.32, 0.25) : 0;
    this.pitch += (tip - this.pitch) * soft;
  }
}

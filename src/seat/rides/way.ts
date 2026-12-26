/**
 * How a machine goes through one round, from standing to standing: so far, at such a pace, gathering speed and losing it
 * again; a wait; and on. Everybody on it works out where it is from when it set out (`Together`), so this is all there is
 * to know. Pure.
 */
export type Leg = Readonly<{ to: number; pace: number; ease: number }> | Readonly<{ wait: number }>;

interface Part {
  /** When it begins and how long it takes (s); from where to where. */
  t: number;
  long: number;
  from: number;
  by: number;
  ease: number;
}

export class Way {
  readonly seconds: number;
  private readonly parts: Part[] = [];

  constructor(legs: readonly Leg[]) {
    let [t, at] = [0, 0];
    for (const l of legs) {
      if ('wait' in l) {
        this.parts.push({ t, long: l.wait, from: at, by: 0, ease: 1 });
        t += l.wait;
        continue;
      }
      const by = l.to - at;
      // (Too short to come to its pace: up to half of it quicker, then slower.)
      const ease = Math.min(l.ease, Math.abs(by) / l.pace);
      const long = Math.abs(by) / l.pace + ease;
      this.parts.push({ t, long, from: at, by, ease });
      t += long;
      at = l.to;
    }
    this.seconds = t;
  }

  /** When its so-manieth part begins (s). */
  starts(part: number): number {
    return this.parts[part]!.t;
  }

  /** When it has gone so far for the first time (s). */
  when(far: number): number {
    let [a, b] = [0, this.seconds];
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (this.at(m) < far) a = m;
      else b = m;
    }
    return b;
  }

  /** How far it is `t` seconds after it set out. */
  at(t: number): number {
    const p = this.parts.findLast((q) => t >= q.t) ?? this.parts[0]!;
    const u = Math.min(p.long, Math.max(0, t - p.t));
    if (!p.by) return p.from;
    const { long, ease } = p;
    // (Its speed over its pace is a trapezium; this is what lies under it.)
    const over =
      u < ease
        ? (u * u) / (2 * ease)
        : u < long - ease
          ? u - ease / 2
          : long - ease - (long - u) ** 2 / (2 * ease);
    return p.from + (p.by * over) / (long - ease);
  }
}

/** The sunflower wheel: once round, up again, a while at the very top, and down (turns; a turn is about 28 seconds). */
const ROUND = 0.0358;
export const WHEEL = new Way([
  { to: 1.5, pace: ROUND, ease: 3 },
  { wait: 7 },
  { to: 2, pace: ROUND, ease: 3 },
]);
/** Which part of it is the wait at the top, and when the photo is taken there (s into the round). */
export const WHEEL_TOP = 1;
export const WHEEL_PHOTO = WHEEL.starts(WHEEL_TOP) + 2.4;

/** Seconds in which somebody who has a pot to themselves slides half way round its bench, */
const SLIDES = 5.5;
/**
 * … and when they are half way: over the top, at the foot, at the top once more (for the photo, those who are up there
 * then), and as they come in. The pots after the first, each an eighth of a turn behind it, a little later each time.
 */
const LAST = WHEEL.seconds - SLIDES / 2 - 0.5;
const SLID = [0, 1, 2, 3, 4].map((row) => {
  const late = row / 8;
  const top = row ? Math.min(LAST - SLIDES, WHEEL.when(1.5 + late)) : WHEEL_PHOTO;
  return [WHEEL.when(0.5 + late), WHEEL.when(1 + late), top, LAST];
});
/**
 * Which way they look then (radians, 0: the way the pot rises; a quarter turn on: to the side the photo is taken from):
 * outwards, up the one side of the wheel and down the other. The bench goes all the way round for that.
 */
export function outwardOf(t: number, row = 0): number {
  let a = 0;
  for (const at of SLID[row]!) {
    const u = Math.min(1, Math.max(0, (t - at) / SLIDES + 0.5));
    a += Math.PI * u * u * (3 - 2 * u);
  }
  return a;
}

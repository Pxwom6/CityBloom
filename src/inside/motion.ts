import type { Cue, Mover, Toy } from './maker';

/**
 * How what moves in a room stands at a moment: a turn and a shift for each mover, worked out from which toys are on
 * and for how long. Arithmetic alone, so that a test can ask what a tap changes; `view.ts` hands it to the graphics chip.
 */

/** Three columns and a shift. */
export type Mat = number[];
export const IDENTITY: Mat = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

export function mul(a: Mat, b: Mat): Mat {
  const o = new Array<number>(12);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 3; r++)
      o[c * 3 + r] =
        a[r]! * b[c * 3]! + a[3 + r]! * b[c * 3 + 1]! + a[6 + r]! * b[c * 3 + 2]! + (c === 3 ? a[9 + r]! : 0);
  return o;
}

/** A turn of `a` radians about an axis through `p`. */
export function about(axis: readonly number[], p: readonly number[], a: number): Mat {
  const [x, y, z] = axis as [number, number, number];
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const t = 1 - c;
  const m = [
    t * x * x + c,
    t * x * y + s * z,
    t * x * z - s * y,
    t * x * y - s * z,
    t * y * y + c,
    t * y * z + s * x,
    t * x * z + s * y,
    t * y * z - s * x,
    t * z * z + c,
    0,
    0,
    0,
  ];
  for (let r = 0; r < 3; r++) m[9 + r] = p[r]! - (m[r]! * p[0]! + m[3 + r]! * p[1]! + m[6 + r]! * p[2]!);
  return m;
}
export const shift = (v: readonly number[], k = 1): Mat => [
  1,
  0,
  0,
  0,
  1,
  0,
  0,
  0,
  1,
  v[0]! * k,
  v[1]! * k,
  v[2]! * k,
];
export const grow = (p: readonly number[], k: number, ky = k): Mat => [
  k,
  0,
  0,
  0,
  ky,
  0,
  0,
  0,
  k,
  p[0]! * (1 - k),
  p[1]! * (1 - ky),
  p[2]! * (1 - k),
];

/** What is left of a folded wall: its foot. */
const STUB = 0.12;

/** A toy as it goes: whether it is on, how far it has got (0 to 1), how long it has run, and when it stops by itself. */
export interface Going {
  on: boolean;
  k: number;
  /** Seconds it has been on, all in all: a wheel goes on from where it stopped. */
  ran: number;
  /** Seconds since it was last tapped on; and since it was last tapped at all. */
  since: number;
  tapped: number;
  until: number;
  touched: boolean;
}

/** The toys of a room, and what in them has its turn later than the rest, or while they are off (`Cue`). */
export class Goings {
  readonly toys: Going[];
  readonly cues: { on: boolean; k: number; ran: number; way: number }[];
  time = 0;

  constructor(
    private readonly of: readonly Toy[] = [],
    private readonly turns: readonly Cue[] = [],
  ) {
    this.toys = of.map((t) => ({
      on: t.on,
      k: t.on ? 1 : 0,
      ran: 0,
      since: 0,
      tapped: Infinity,
      until: Infinity,
      touched: false,
    }));
    this.cues = turns.map(() => ({ on: false, k: 0, ran: 0, way: 0 }));
    this.cue(1);
  }

  /** A tap: turned on or off, or set going for a while. */
  press(i: number): boolean {
    const [t, s] = [this.of[i], this.toys[i]];
    if (!t || !s) return false;
    s.touched = true;
    if (t.kind === 'once') {
      s.on = true;
      s.ran = 0;
      s.until = this.time + t.secs;
    } else s.on = !s.on;
    s.since = s.tapped = 0;
    return s.on;
  }

  /** Somebody else has set it on or off, or going, `ago` seconds since: from here on it goes as it does for them. */
  set(i: number, on: boolean, ago = 0): void {
    const [t, s] = [this.of[i], this.toys[i]];
    if (!t || !s || (t.kind === 'once' && !on)) return;
    if (t.kind === 'switch') s.on = !on;
    this.press(i);
    if (t.kind !== 'once' || !(ago > 0)) return;
    // (We come in on the middle of it: it is as far on as it is for whoever was here.)
    s.k = 1;
    s.ran = s.since = s.tapped = ago;
    s.until = this.time + t.secs - ago;
    this.turns.forEach((q, k) => {
      if (q.toy !== i) return;
      const c = this.cues[k]!;
      const from = q.after ?? 0;
      const its = ago >= from && ago < from + (q.lasts ?? Infinity);
      c.on = q.off ? !its : its;
      c.k = c.way = c.on ? 1 : 0;
      c.ran = its && !q.off ? ago - from : 0;
    });
  }

  /** The same toys at the same moment, to go ahead and see what is coming with. */
  twin(): Goings {
    const twin = new Goings(this.of, this.turns);
    twin.time = this.time;
    this.toys.forEach((t, i) => Object.assign(twin.toys[i]!, t));
    this.cues.forEach((c, i) => Object.assign(twin.cues[i]!, c));
    return twin;
  }

  /**
   * The room has been made again with something in it moved: whatever was going there goes on here, at the same moment.
   * `was`: the number each of these toys had there (−1: it is new).
   */
  carry(from: Goings, was: readonly number[]): void {
    this.time = from.time;
    const its = (g: Goings, toy: number) => g.cues.filter((_, k) => g.turns[k]!.toy === toy);
    was.forEach((w, i) => {
      const old = from.toys[w];
      if (!old || !this.toys[i]) return;
      Object.assign(this.toys[i]!, old);
      const cues = its(from, w);
      its(this, i).forEach((c, k) => cues[k] && Object.assign(c, cues[k]));
    });
  }

  /** `dt` seconds on. `now`: whatever is on its way is there at once. */
  step(dt: number, now = false): void {
    this.time += dt;
    for (const s of this.toys) {
      if (this.time > s.until) {
        s.on = false;
        s.until = Infinity;
      }
      s.k += ((s.on ? 1 : 0) - s.k) * (now ? 1 : 1 - Math.exp(-dt * 7));
      s.tapped += dt;
      if (s.on) {
        s.ran += dt;
        s.since += dt;
      }
    }
    this.cue(now ? 1 : 1 - Math.exp(-dt * 11), dt);
  }

  private cue(ease: number, dt = 0): void {
    this.turns.forEach((q, i) => {
      const t = this.toys[q.toy]!;
      const c = this.cues[i]!;
      const from = q.after ?? 0;
      const its = t.on && t.since >= from && t.since < from + (q.lasts ?? Infinity);
      const on = q.off ? !its : its;
      if (on && !c.on) c.ran = 0;
      c.on = on;
      const to = on ? 1 : 0;
      if (q.slow) {
        // (It gets going, and it comes to rest.)
        const by = ease === 1 ? 1 : dt / q.slow;
        c.way += Math.min(by, Math.max(-by, to - c.way));
        c.k = c.way * c.way * (3 - 2 * c.way);
      } else c.k += (to - c.k) * ease;
      // (All the way there, or gone: nobody sees the last hundredth, and it would never come.)
      if (Math.abs(c.k - (on ? 1 : 0)) < 0.012) c.k = on ? 1 : 0;
      if (on) c.ran += dt;
    });
  }

  /** How far the lights are out for whatever isn't of toy `own`: 0 as they were, 1 dark. */
  hush(own = -1): number {
    let left = 1;
    this.of.forEach((t, i) => {
      if (t.hush && i !== own) left *= 1 - t.hush * this.toys[i]!.k;
    });
    return 1 - left;
  }

  /** How far the room leans (radians). */
  roll(): number {
    return this.of.reduce((s, { roll }, i) => {
      const t = this.toys[i]!;
      return s + (roll && t.on && t.since < roll.lasts ? roll.by : 0);
    }, 0);
  }

  /** How far something of toy `toy`, or with a turn of its own, has got; and for how long it has been going. */
  far(toy: number, cue?: number): { k: number; ran: number } | null {
    return cue !== undefined ? this.cues[cue]! : toy >= 0 ? this.toys[toy]! : null;
  }
}

/** The rest of the moment: the clock, the walls, and whether anything may sway. */
export interface Moment {
  hour: number;
  /** How far down each wall is folded: 0 up, 1 down. */
  folds: readonly number[];
  /** How high the walls are. */
  h: number;
  calm: boolean;
  /** What somebody has picked up, by its mover: where that is now. */
  held?: ReadonlyMap<number, Mat>;
}

/** Where every mover stands: `put(number, its matrix, how far its toy has got)`, in their own order. */
export function moves(
  movers: readonly Mover[],
  go: Goings,
  now: Moment,
  put: (i: number, m: Mat, k: number) => void,
): void {
  const { calm, folds } = now;
  const t = calm ? 0 : go.time;
  const done: Mat[] = [];
  movers.forEach((v, i) => {
    const far = go.far(v.toy, v.cue);
    const time = far && v.waits ? (calm ? 0 : far.ran) : t;
    const k = far ? far.k : 1;
    // (A flame goes out with its toy; a sleeping cat breathes whether or not anybody has stroked it.)
    const size = v.waits ? k : 1;
    const m = v.m;
    let own = IDENTITY;
    switch (m.k) {
      case 'spin':
        own = about(m.axis, m.at, time * m.rate * Math.PI * 2);
        break;
      case 'swing':
        own = about(m.axis, m.at, m.by * Math.sin((time / m.every + (m.phase ?? 0)) * Math.PI * 2));
        break;
      case 'bob':
        own = shift(m.way, 0.5 - 0.5 * Math.cos((time / m.every + (m.phase ?? 0)) * Math.PI * 2));
        break;
      case 'ride':
        own = shift(m.way, (((time / m.every + m.phase) % 1) + 1) % 1);
        break;
      case 'flicker': {
        const q = (((t * m.rate + i * 0.37) % 1) + 1) % 1;
        if (m.rise) own = mul(shift([0, m.rise * q, 0]), grow(m.at, Math.sin(q * Math.PI) * size));
        else {
          const f =
            1 + m.by * (Math.sin(t * m.rate * 6.3 + i) * 0.6 + Math.sin(t * m.rate * 15.7 + i * 2) * 0.4);
          own = grow(m.at, (0.92 + 0.08 * f) * size, f * size);
        }
        break;
      }
      case 'hand':
        own = about(m.axis, m.at, (m.of === 'hour' ? now.hour / 12 : now.hour % 1) * Math.PI * 2);
        break;
      case 'open':
        if (m.axis && m.at) own = about(m.axis, m.at, (m.by ?? 1.5) * k);
        else if (m.way) own = shift(m.way, k);
        break;
      case 'show':
        // (A little past its size and back, as anything that pops up.)
        own = grow(m.at, m.flat ? (k > 0.5 ? 1 : 0) : k * (1 + 0.5 * k * (1 - k)));
        break;
      case 'hop': {
        // (Up and down again, a lower one after it, flatter as it lands.)
        const s = calm ? 9 : (go.toys[v.toy]?.tapped ?? 9);
        const [up, flat] =
          s < 0.36
            ? [Math.sin((s / 0.36) * Math.PI), 0]
            : s < 0.46
              ? [0, Math.sin(((s - 0.36) / 0.1) * Math.PI)]
              : s < 0.7
                ? [Math.sin(((s - 0.46) / 0.24) * Math.PI) * 0.4, 0]
                : [0, 0];
        own = mul(
          shift([0, m.up * up, 0]),
          grow(m.at, 1 + flat * 0.09 - up * 0.04, 1 - flat * 0.16 + up * 0.1),
        );
        break;
      }
      case 'wall': {
        const f = folds[m.wall] ?? 0;
        // (What hangs on it, or stands tall before it, sinks and is gone: flattened, it would be a mess.)
        if (m.hung) own = grow([m.hung[0], 0, m.hung[1]], f > 0.97 ? 0 : 1 - f * 0.5, f > 0.97 ? 0 : 1 - f);
        else own = grow([0, 0, 0], 1, 1 - f * (1 - STUB / now.h));
        break;
      }
      case 'still':
        own = now.held?.get(i) ?? IDENTITY;
        break;
    }
    const all = v.on >= 0 ? mul(done[v.on]!, own) : own;
    done.push(all);
    put(i, all, k);
  });
}

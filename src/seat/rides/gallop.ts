/**
 * How the carousel goes (docs/plans/theme-park.md, "The carousel"): by itself it trots round. But everybody on it has a
 * carrot on a stick, and a horse with a carrot before its nose runs, and makes its neck longer and longer; the more of
 * them run, the faster the whole thing turns. Held there a moment too long the carrot is gone, and the horse stands and
 * chews. Two friends face each other: both carrots out at once, and their horses kiss.
 *
 * Pure: every page reckons it by itself from who holds their carrot out, so that much alike on all of them without a word
 * said about it.
 */
const TAU = Math.PI * 2;

export const CAROUSEL = { seconds: 62 } as const;
/** Seconds in which it sets off, slows down, and stands before it is over. */
const SETS_OFF = 5;
const SLOWS = 7;
const RESTS = 0.8;

/** How fast the floor goes round (radians a second) by itself, and with every horse on it running. */
export const PACE = { trot: 0.42, gallop: 1.0 } as const;
/** … and up and down (radians a second of a sine): once in three seconds, or in a second and a half. */
const LEAPS = { trot: 2.1, gallop: 4.2 } as const;
/** Up and down by so much each way (m), as the city's own go. */
export const RISES = 0.32;
/** What one horse at full tilt is of all that. */
const ONE = 0.64;

/** A horse's neck, from 0 (at rest) to 1 (at the carrot). */
export const NECK = {
  /** So far it gets before it takes aim; with another nose that far out, they go for each other. */
  aims: 0.8,
  kiss: 0.6,
  /** It takes aim for so long (s), then snaps. */
  aim: 0.55,
  snap: 0.13,
  /** Back again (1/s). */
  back: 2.4,
} as const;
/** Seconds from the first look at the carrot until it takes aim: another number for every carrot. */
export const CREEPS = [2.0, 4.6] as const;
const CHEWS = 2.6;
export const KISSES = 1.5;
/** It gets faster in so many seconds, slower in so many. */
const RUNS = { up: 3.0, down: 7, chewing: 1.1 } as const;

const smooth = (u: number) => u * u * (3 - 2 * u);
const clamp = (u: number) => Math.min(1, Math.max(0, u));

/** Off gently, and home gently (0 to 1). */
export function goingAt(t: number): number {
  const left = CAROUSEL.seconds - RESTS - t;
  return t <= 0 || left <= 0 ? 0 : smooth(clamp(t / SETS_OFF)) * smooth(clamp(left / SLOWS));
}

/** A number from 0 to 1, always the same for the same three. */
function chance(a: number, b: number, c: number): number {
  let n = Math.imul(a * 7919 + b * 104729 + c * 1299721 + 17, 2654435761) >>> 0;
  n = Math.imul(n ^ (n >>> 15), 2246822519) >>> 0;
  return ((n ^ (n >>> 13)) >>> 0) / 2 ** 32;
}

/** What just happened to a horse. */
export type News = 'aims' | 'crunch' | 'phew' | 'kiss' | 'runs';

export class Mount {
  /** How much it runs, how far out its neck is, and how far its ears lie back (each 0 to 1). */
  run = 0;
  neck = 0;
  ears = 0;
  /** Seconds it still chews, or kisses. */
  chews = 0;
  kisses = 0;
  /** Its carrot has gone, or is forgotten: a new one once they have taken the stick back. */
  spent = false;
  /** Carrots eaten, those that were saved at the last moment, kisses, and metres run. */
  eaten = 0;
  saved = 0;
  kissed = 0;
  ran = 0;
  /** Seconds it has been taking aim. */
  private aim = 0;
  private nth = 0;
  private was = false;

  constructor(
    readonly ride: number,
    readonly seat: number,
  ) {}

  get aims(): boolean {
    return this.aim > 0;
  }

  /**
   * A moment on: `dangles`: there is a carrot before its nose; `goes`: how much the ride goes at all; `other`: the horse
   * it looks at, if that one looks back.
   */
  step(dt: number, dangles: boolean, goes: number, other: Mount | null, news: (n: News) => void): void {
    if (!dangles) this.spent = false;
    if (dangles && !this.was) this.nth++;
    this.was = dangles;
    const runs = this.run;
    if (this.kisses > 0) {
      this.kisses = Math.max(0, this.kisses - dt);
      this.neck += (1 - this.neck) * (1 - Math.exp(-dt * 9));
      this.run = Math.min(1, this.run + dt / RUNS.up);
    } else if (this.chews > 0) {
      this.chews = Math.max(0, this.chews - dt);
      this.neck = Math.max(0.12, this.neck - dt * NECK.back);
      this.run = Math.max(0, this.run - dt / RUNS.chewing);
    } else if (dangles && !this.spent && goes > 0.3) {
      this.run = Math.min(1, this.run + dt / RUNS.up);
      if (this.neck < NECK.aims) {
        const [a, b] = CREEPS;
        this.neck = Math.min(NECK.aims, this.neck + (dt * NECK.aims) / (a + (b - a) * chance(this.ride, this.seat, this.nth))); // prettier-ignore
      } else if (other?.keen) {
        // (It has seen somebody better than a carrot, and waits for them.)
        this.aim = 0;
      } else {
        if (!this.aim) news('aims');
        this.aim += dt;
        if (this.aim > NECK.aim) this.neck = Math.min(1, this.neck + (dt * (1 - NECK.aims)) / NECK.snap);
        if (this.neck >= 1) {
          this.aim = 0;
          this.chews = CHEWS;
          this.spent = true;
          this.eaten++;
          news('crunch');
        }
      }
      if (other && other.neck > NECK.kiss && this.neck > NECK.kiss && other.keen && this.keen)
        for (const m of [this, other]) m.kiss();
      if (this.kisses) news('kiss');
    } else {
      if (this.aim) {
        this.saved++;
        news('phew');
      }
      this.aim = 0;
      this.neck = Math.max(0, this.neck - dt * NECK.back);
      this.run = Math.max(0, this.run - dt / RUNS.down);
    }
    if (runs < 0.6 && this.run >= 0.6) news('runs');
    const back = this.aim ? 1 : 0;
    this.ears += (back - this.ears) * (1 - Math.exp(-dt * 14));
  }
  /** It wants its carrot, just now. */
  private get keen(): boolean {
    return this.was && !this.spent && !this.chews && !this.kisses;
  }
  private kiss(): void {
    this.kisses = KISSES;
    this.kissed++;
    this.aim = 0;
    this.spent = true;
  }
}

/** The whole carousel. */
export class Gallop {
  /** How far round the floor is (radians), and how far on in its ups and downs. */
  round = 0;
  beat = 0;
  /** Seconds of the organ's waltz: it plays as fast as the floor goes. */
  organ = 0;
  /** How much of a gallop it is altogether (0 to 1), and how fast it goes round (radians a second). */
  all = 0;
  goes = 0;
  readonly mounts = new Map<number, Mount>();

  constructor(
    private readonly ride: number,
    /** The seat a horse looks at when both are taken. */
    private readonly facing: (seat: number) => number,
  ) {}

  mount(seat: number): Mount {
    let m = this.mounts.get(seat);
    if (!m) this.mounts.set(seat, (m = new Mount(this.ride, seat)));
    return m;
  }
  /** Another round: they have run nothing yet, and eaten nothing. */
  again(): void {
    this.mounts.clear();
    this.organ = 0;
  }

  /**
   * To `t` seconds into the round. `held`: who holds their carrot out, by the seat (players and the guests before them);
   * only `pulls` of them count for how fast it goes.
   */
  step(
    dt: number,
    t: number,
    held: ReadonlyMap<number, boolean>,
    pulls: (seat: number) => boolean,
    news: (seat: number, n: News) => void,
  ): void {
    for (const seat of this.mounts.keys()) if (!held.has(seat)) this.mounts.delete(seat);
    const goes = goingAt(t);
    // (In small steps: a slow page's horses run like everybody's.)
    for (let left = Math.min(dt, 1); left > 1e-9; left -= 1 / 60) {
      const h = Math.min(1 / 60, left);
      let still = 1;
      for (const [seat, dangles] of held) {
        const m = this.mount(seat);
        const to = this.facing(seat);
        const other = held.has(to) && this.facing(to) === seat ? this.mount(to) : null;
        m.step(h, dangles, goes, other, (n) => news(seat, n));
        if (pulls(seat)) still *= 1 - ONE * smooth(m.run);
      }
      this.all = 1 - still;
      this.goes = goes * (PACE.trot + (PACE.gallop - PACE.trot) * this.all);
      this.round = (this.round + this.goes * h) % TAU;
      this.beat = (this.beat + goes * (LEAPS.trot + (LEAPS.gallop - LEAPS.trot) * this.all) * h) % TAU;
      this.organ += goes * (0.92 + 0.5 * this.all) * h;
      for (const m of this.mounts.values()) m.ran += this.goes * FAR * h * (1 + m.run);
    }
  }
}
/** How far out the outer horses are (m). */
export const FAR = 5.2;

/** A guest holds their carrot out now and then, and knows when to stop; but for once. */
export function guestDangles(ride: number, seat: number, t: number): boolean {
  const every = 8.5;
  const n = Math.floor((t - 6) / every);
  if (n < 0) return false;
  const at = (t - 6) % every;
  return at < (n === 3 ? every : 2.4 + 0.8 * chance(ride, seat, n));
}

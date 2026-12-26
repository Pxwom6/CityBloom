import { H, movesBy, RATE, Replay, type Move, type Rider, type Step } from './replay';

/**
 * How the carousel goes (docs/plans/theme-park.md, "The carousel"): by itself it trots round. But everybody on it has a
 * carrot on a stick, and a horse with a carrot before its nose runs, and makes its neck longer and longer; the more of
 * them run, the faster the whole thing turns. Held there a moment too long the carrot is gone, and the horse stands and
 * chews. Two friends face each other: both carrots out at once, and their horses kiss.
 *
 * Pure, and the same on every page without a word said about it: see `replay.ts`.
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
/**
 * Whether a horse got its carrot is for the page to say on which it is held. It says that the carrot is back at once if it
 * was saved, and a good while later if it was not (`DROPS`): whatever comes sooner than this after the snap (s) saved it.
 */
const SAVED = 0.75;
/** So long the others' horses have it between their teeth before anything is said of it (s): word may be on its way. */
const LATE = 0.45;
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

/** From this height of a run on it is one. */
const RUNNING = 0.6;

/** A horse at a step of it. */
interface Horse {
  run: number;
  neck: number;
  /** Seconds it has been taking aim, it still has its mouth full, and it still kisses. */
  aim: number;
  chews: number;
  kisses: number;
  /** There is a carrot before its nose; that one is gone, saved or forgotten; and how long it takes to reach it (s). */
  held: boolean;
  spent: boolean;
  creep: number;
  eaten: number;
  saved: number;
  kissed: number;
  ran: number;
}
const horse = (): Horse => ({
  ...{ run: 0, neck: 0, aim: 0, chews: 0, kisses: 0, held: false, spent: false, creep: 1 },
  ...{ eaten: 0, saved: 0, kissed: 0, ran: 0 },
});
/** It wants its carrot, just now. */
const keen = (h: Horse) => h.held && !h.spent && !h.chews && !h.kisses;

/** All of it after so many steps. */
interface State {
  n: number;
  round: number;
  beat: number;
  organ: number;
  all: number;
  goes: number;
  horses: (Horse | null)[];
}
const start = (): State => ({
  ...{ n: 0, round: 0, beat: 0, organ: 0, all: 0, goes: 0 },
  horses: Array.from({ length: SEATS }, () => null),
});
const copy = (s: State): State => ({ ...s, horses: s.horses.map((h) => h && { ...h }) });
const SEATS = 12;

/** A horse as it is shown: what it does is `Horse`'s to say; this one moves smoothly. */
export class Mount {
  /** How much it runs, how far out its neck is, and how far its ears lie back (each 0 to 1). */
  run = 0;
  neck = 0;
  ears = 0;
  /** Seconds it still chews, or kisses. */
  chews = 0;
  kisses = 0;
  /** It is about to snap. */
  aims = false;
  /** Its carrot has gone, or is forgotten: a new one once they have taken the stick back. */
  spent = false;
  /** Carrots eaten, those that were saved at the last moment, kisses, and metres run. */
  eaten = 0;
  saved = 0;
  kissed = 0;
  ran = 0;
  /** What has been told of it. (Reckoned again, a thing may not have happened after all; it isn't told twice.) */
  readonly told = { eaten: 0, saved: 0, kissed: 0 };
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
  /** The sums themselves, step by step. */
  readonly sums: Replay<State>;
  /** How far round and on it was a step before the last. */
  private before = { round: 0, beat: 0, organ: 0 };
  /** … and when this round began: it goes on from where it stood. */
  private readonly from = { round: 0, beat: 0 };

  constructor(private readonly ride: number) {
    this.sums = new Replay<State>(SEATS, {
      ...{ start, copy, decides: SAVED },
      step: (s, on, did) => this.step(s, on, did),
    });
  }

  mount(seat: number): Mount {
    let m = this.mounts.get(seat);
    if (!m) this.mounts.set(seat, (m = new Mount()));
    return m;
  }
  /** Another round: they have run nothing yet, and eaten nothing. */
  again(): void {
    Object.assign(this.from, { round: this.round, beat: this.beat });
    this.mounts.clear();
    this.sums.again();
  }

  /**
   * To `t` seconds into the round, with these on it by their seats. `dt`: since the last picture. `mine`: this page's own
   * player, and whether their carrot is out as they see it.
   */
  to(
    t: number,
    riders: ReadonlyMap<number, Rider>,
    dt: number,
    news: (seat: number, n: News) => void = () => {},
    mine: { seat: number; out: boolean } | null = null,
  ): void {
    this.sums.to(t, riders);
    // (Between the last two steps, for screens that don't show sixty pictures a second.)
    const { before } = this;
    const { now } = this.sums;
    const k = now.n ? Math.min(1, Math.max(0, t * RATE - now.n)) : 1;
    const mix = (q: 'round' | 'beat' | 'organ') => before[q] + (now[q] - before[q]) * k;
    this.round = (this.from.round + mix('round')) % TAU;
    this.beat = (this.from.beat + mix('beat')) % TAU;
    this.organ = mix('organ');
    this.all = now.all;
    this.goes = now.goes;
    for (const seat of this.mounts.keys()) if (!riders.has(seat)) this.mounts.delete(seat);
    for (const seat of riders.keys()) {
      const own = mine?.seat === seat ? mine : null;
      this.shows(this.mount(seat), now.horses[seat] ?? horse(), dt, own, (n) => {
        // (Two kiss, and it is one kiss.)
        if (n !== 'kiss' || seat % 2 === 0 || !riders.has(seat ^ 1)) news(seat, n);
      });
    }
  }

  private step(...[s, on, did]: Parameters<Step<State>>): void {
    this.before = { round: s.round, beat: s.beat, organ: s.organ };
    const { n } = s;
    const goes = goingAt(n * H);
    let still = 1;
    for (let seat = 0; seat < SEATS; seat += 2) {
      const pair = [seat, seat + 1].map((q) => {
        const stay = on(q);
        const h = (s.horses[q] = stay ? (stay.from === n || !s.horses[q] ? horse() : s.horses[q]) : null);
        if (h) this.turns(h, stay!.moves, n, q);
        return h && { h, stay: stay!, seat: q };
      });
      const [a, b] = pair;
      const wants = pair.map((o) => !!o && keen(o.h));
      for (const [i, o] of pair.entries()) {
        const what = o && this.moves(o.h, goes, wants[1 - i]!, o.stay.moves, n);
        if (what) did(o.seat, what);
      }
      if (a && b && [a.h, b.h].every((h) => keen(h) && h.neck > NECK.kiss)) {
        for (const { h } of [a, b])
          Object.assign(h, { kisses: KISSES, kissed: h.kissed + 1, aim: 0, spent: true });
        did(seat, 'kiss');
      }
      for (const o of pair) if (o?.stay.player) still *= 1 - ONE * smooth(o.h.run);
    }
    s.all = 1 - still;
    s.goes = goes * (PACE.trot + (PACE.gallop - PACE.trot) * s.all);
    s.round += s.goes * H;
    s.beat += goes * (LEAPS.trot + (LEAPS.gallop - LEAPS.trot) * s.all) * H;
    s.organ += goes * (0.92 + 0.5 * s.all) * H;
    for (const h of s.horses) if (h) h.ran += s.goes * FAR * H * (1 + h.run);
  }

  /** Its carrot goes out, or back. (A new one is a new one, whatever became of the last: nobody has to remember.) */
  private turns(h: Horse, moves: readonly Move[], n: number, seat: number): void {
    for (const m of moves) {
      if (m.tick !== n) continue;
      h.held = m.out;
      h.spent = false;
      if (!m.out) continue;
      const [a, b] = CREEPS;
      Object.assign(h, { neck: 0, aim: 0, chews: 0, kisses: 0 });
      h.creep = a + (b - a) * chance(this.ride, seat, n);
    }
  }

  /** A step on for one horse: `other`: the one it looks at wants its carrot too. */
  private moves(
    h: Horse,
    goes: number,
    other: boolean,
    moves: readonly Move[],
    n: number,
  ): 'crunch' | 'phew' | null {
    // prettier-ignore
    if (h.kisses > 0) {
      h.kisses = Math.max(0, h.kisses - H);
      h.run = Math.min(1, h.run + H / RUNS.up);
    } else if (h.chews > 0) {
      h.chews = Math.max(0, h.chews - H);
      h.neck = 0;
      h.run = Math.max(0, h.run - H / RUNS.chewing);
    } else if (h.held && !h.spent && goes > 0.3) {
      h.run = Math.min(1, h.run + H / RUNS.up);
      if (h.neck < NECK.aims) h.neck = Math.min(NECK.aims, h.neck + (H * NECK.aims) / h.creep);
      // (It has seen somebody better than a carrot, and waits for them.)
      else if (other) h.aim = 0;
      else {
        h.aim += H;
        if (h.aim > NECK.aim) h.neck = Math.min(1, h.neck + (H * (1 - NECK.aims)) / NECK.snap);
        if (h.neck < 1) return null;
        h.aim = 0;
        h.spent = true;
        const next = moves.find((m) => m.tick > n);
        if (next && !next.out && next.said < n * H + SAVED) {
          h.saved++;
          return 'phew';
        }
        h.chews = CHEWS + LATE;
        h.eaten++;
        return 'crunch';
      }
    } else {
      const was = h.aim;
      h.aim = 0;
      h.neck = Math.max(0, h.neck - H * NECK.back);
      h.run = Math.max(0, h.run - H / RUNS.down);
      if (was) {
        h.saved++;
        return 'phew';
      }
    }
    return null;
  }

  /** One of them for the picture. */
  private shows(m: Mount, h: Horse, dt: number, own: { out: boolean } | null, news: (n: News) => void): void {
    const { told } = m;
    const [aimed, ran] = [m.aims, m.run];
    // (Another page's player may have had it back in time: then word of it is here in a moment.)
    const snapped = !own && h.chews > CHEWS;
    // (One's own is back as soon as one has taken it back, though it counts a moment later.)
    const gone = own && !own.out && !h.chews && !h.kisses;
    m.run = h.run;
    m.chews = snapped ? 0 : Math.min(CHEWS, h.chews);
    m.kisses = h.kisses;
    m.aims = !gone && (h.aim > 0 || snapped);
    m.spent = h.spent && !snapped;
    m.eaten = h.eaten - (snapped ? 1 : 0);
    m.saved = h.saved;
    m.kissed = h.kissed;
    m.ran = h.ran;
    const neck = gone ? 0 : m.kisses || snapped ? 1 : m.chews ? 0.12 : h.neck;
    const most = neck > m.neck ? 9 * (1 - m.neck) + 1.6 : NECK.back;
    m.neck = dt ? m.neck + Math.max(-most * dt, Math.min(most * dt, neck - m.neck)) : neck;
    m.ears += ((m.aims ? 1 : 0) - m.ears) * (1 - Math.exp(-dt * 14));
    if (m.aims && !aimed) news('aims');
    if (m.eaten > told.eaten) news('crunch');
    if (own ? aimed && gone : m.saved > told.saved) news('phew');
    if (m.kissed > told.kissed) news('kiss');
    if (ran < RUNNING && m.run >= RUNNING) news('runs');
    for (const k of ['eaten', 'saved', 'kissed'] as const) told[k] = Math.max(told[k], m[k]);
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

/** The same as moves, for the whole of a round. */
export const guestMoves = (ride: number, seat: number): readonly Move[] =>
  movesBy((t) => guestDangles(ride, seat, t), CAROUSEL.seconds);

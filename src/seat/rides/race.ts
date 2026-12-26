import { H, movesBy, Replay, type Move, type Rider, type Stay, type Step } from './replay';

/**
 * How the helter-skelter goes (docs/plans/theme-park.md, "The helter-skelter"): up the stairs one behind the other, where
 * whoever likes bops the one before them with their mat; and then a race down. There are two lines on the chute, and whoever
 * leans in takes the inner one: past the jam, over the soap. Two mats that touch go bump, and the one in front is shoved
 * along; and on whose head the cat sits that was asleep on the chute, it changes heads when they do.
 *
 * Pure, and the same on every page: see `replay.ts`. (Only sums that come out the same in every browser: no sines here.)
 */

/**
 * Seconds of a round; when they go up, when the lamp says ready, and go; when whoever is still out there is hurried, and
 * when everybody hops off the cushions.
 */
export const RACE = { seconds: 37, up: 1, ready: 11, go: 13, late: 29.2, back: 33.3 } as const;
/** So many have a mat; this many always do, players or not. */
export const SEATS = 8;
export const ALWAYS = 4;
/** The chute's length (m; `Chute.long`, a test holds the two to each other). */
export const LONG = 63.39;
/** Rows of two at the start: so far apart (m). */
export const ROWS = 1.02;
/**
 * As the how-manieth of them (from 0) somebody goes up, and sits at the start: the first who gets on is the last of the
 * four who always go, so that there is somebody before them to bop, and to overtake.
 */
export const lineOf = (seat: number): number => (seat < ALWAYS ? ALWAYS - 1 - seat : seat);
/** Who sits in the outer line at the start. */
export const outerAt = (seat: number): boolean => lineOf(seat) % 2 === 0;
export const startOf = (seat: number): number => -0.62 - ROWS * (lineOf(seat) >> 1);

/** Metres a second: by itself, on soap and in jam; what somebody's wake is good for, and what a cat costs. */
export const PACE = { own: 3.85, soap: 5.9, jam: 2.6, wake: 0.35, cat: -0.3, last: 2.2 } as const;
/** How soon they come to it (1/s): as ever, on soap, in jam. */
const TAKES = { own: 1.1, soap: 3, jam: 4 } as const;
/** Across, from line to line (1/s); and they keep to the line they started in for so long (s). */
const ACROSS = 2.5;
const KEEPS = 0.9;
/** A mat is so long (m), and so broad (of the way from line to line). */
export const MAT = { long: 0.95, broad: 0.7 } as const;
/** Not every touch is a bump: how much quicker the one behind is at least (m/s), and how long the two leave off then (s). */
const BUMP = { from: 0.3, rests: 0.8, shove: 0.45 } as const;

/** Bops are to be had on the stairs, from here to there, and so often (s). */
export const BOP = { from: 1.8, till: 9.6, rests: 1.1 } as const;

// ---- what lies on the chute

export interface Patch {
  from: number;
  till: number;
  /** The inner line (0) or the outer (1). */
  line: 0 | 1;
  what: 'soap' | 'jam';
}
export interface Course {
  patches: readonly Patch[];
  /** Where the cat sleeps. */
  cat: { s: number; line: 0 | 1 };
}
const FIRST = 7.4;
const EVERY = 6.35;
/** Every tower has one of these, and it stays as it is: it is worth learning. The line with the soap, and is there jam in the other? */
const PLANS: readonly { soap: string; jam: string; cat: 0 | 1 }[] = [
  { soap: '01101001', jam: '01011101', cat: 1 },
  { soap: '00110101', jam: '01101011', cat: 0 },
  { soap: '01011010', jam: '10110110', cat: 1 },
];
export function courseOf(ride: number): Course {
  const { soap, jam, cat } = PLANS[((ride % PLANS.length) + PLANS.length) % PLANS.length]!;
  const patches: Patch[] = [];
  for (let k = 0; k < soap.length; k++) {
    const line = soap[k] === '1' ? 1 : 0;
    const mid = FIRST + k * EVERY;
    patches.push({ from: mid - 1.6, till: mid + 1.6, line, what: 'soap' });
    if (jam[k] === '1') patches.push({ from: mid - 1.2, till: mid + 1.2, line: line ? 0 : 1, what: 'jam' });
  }
  return { patches, cat: { s: FIRST + 3.5 * EVERY, line: cat } };
}

// ---- where it stands

export interface Mat {
  /** Somebody sits on it. */
  on: boolean;
  /** How far along it is (m from the start; less than nothing in the rows behind it), and how fast. */
  s: number;
  v: number;
  /** Between the inner line (0) and the outer (1); they lean in. */
  line: number;
  leans: boolean;
  /** Seconds since it last touched another; and which way that shoved it (1: ahead, -1: back, 0: aside). */
  bumped: number;
  shoved: number;
  /** What it is on. */
  under: 'soap' | 'jam' | null;
  /** At which step it came to the end (0: not yet), and as the how-manieth. */
  done: number;
  place: number;
  /** On the stairs: seconds since they bopped somebody, and whom; and since somebody bopped them. */
  bops: number;
  aims: number;
  /** Who bopped them last, until they have it back. */
  by: number;
  /** There is still one to come for their last press. */
  owes: boolean;
  gotIt: number;
}
const LONG_AGO = 999;
const mat = (seat: number): Mat => ({
  ...{ on: false, s: startOf(seat), v: 0, line: outerAt(seat) ? 1 : 0, leans: false },
  ...{
    bumped: LONG_AGO,
    shoved: 0,
    under: null,
    done: 0,
    place: 0,
    bops: LONG_AGO,
    aims: -1,
    by: -1,
    owes: false,
    gotIt: LONG_AGO,
  },
});
export interface State {
  n: number;
  mats: Mat[];
  /** On whose head the cat is (-1: it is asleep where it always is), and since when (s). */
  cat: number;
  sits: number;
  /** How many are down; and the step at which the last of them was. */
  down: number;
  over: number;
}
const start = (): State => ({
  ...{ n: 0, mats: Array.from({ length: SEATS }, (_, i) => mat(i)) },
  ...{ cat: -1, sits: LONG_AGO, down: 0, over: 0 },
});
const copy = (s: State): State => ({ ...s, mats: s.mats.map((m) => ({ ...m })) });

const towards = (a: number, b: number, most: number) => a + Math.min(most, Math.max(-most, b - a));

/** What the guest in this seat does: they find the soap more often than not. */
function guestLeans(seat: number, course: Course): readonly Move[] {
  const good = (k: number) => {
    let x = Math.imul(seat * 7 + k * 13 + course.cat.line * 3 + 5, 2654435761);
    x = Math.imul(x ^ (x >>> 15), 2246822519);
    return ((x ^ (x >>> 13)) >>> 0) / 2 ** 32 < 0.66;
  };
  const soaps = course.patches.filter((p) => p.what === 'soap');
  return movesBy((t) => {
    const at = PACE.own * 1.08 * (t - RACE.go) + startOf(seat) + 3.2;
    if (t < RACE.go - 0.5) return false;
    if (t < RACE.go + KEEPS) return !outerAt(seat);
    const k = soaps.findIndex((p) => at < p.till);
    const { line } = soaps[k < 0 ? soaps.length - 1 : k]!;
    return (line === 0) === good(k);
  }, RACE.seconds);
}
/** And on the stairs: one bop each, somewhere on the way. */
const guestBops = (seat: number): readonly Move[] => {
  const at = 3.4 + ((seat * 5) % 7) * 0.8;
  return movesBy((t) => t > at && t < at + 0.3, RACE.seconds);
};

export class Race {
  readonly sums: Replay<State>;
  /** Everybody on it, by their seats: the players, and the guests on what is free of the first four. */
  readonly riders = new Map<number, Rider>();
  private readonly guests: readonly (readonly Move[])[];
  constructor(readonly course: Course) {
    this.guests = Array.from({ length: ALWAYS }, (_, seat) =>
      [...guestBops(seat), ...guestLeans(seat, course)].sort((a, b) => a.tick - b.tick),
    );
    this.sums = new Replay<State>(SEATS, { start, copy, step: (...a) => this.step(...a) });
  }
  again(): void {
    this.sums.again();
  }
  to(t: number, players: ReadonlyMap<number, Rider>): void {
    const { riders, guests } = this;
    riders.clear();
    for (const [seat, r] of players) riders.set(seat, seat < ALWAYS ? { ...r, before: guests[seat]! } : r);
    guests.forEach((moves, seat) => !riders.has(seat) && riders.set(seat, { player: false, moves }));
    this.sums.to(t, riders);
  }
  get now(): Readonly<State> {
    return this.sums.now;
  }
  mat(seat: number): Readonly<Mat> {
    return this.now.mats[seat]!;
  }
  /**
   * Whom somebody bops: the one before them, or behind if there is none; but a friend next to them rather than a guest,
   * and before all others the one who bopped them last.
   * (-1: nobody is near.)
   */
  private aims(seat: number, by: number, on: (seat: number) => Stay | null): number {
    const line = Array.from({ length: SEATS }, (_, i) => i).filter((i) => i === seat || on(i));
    line.sort((a, b) => lineOf(a) - lineOf(b));
    const at = line.indexOf(seat);
    const near = [line[at - 1], line[at + 1]].flatMap((i) => i ?? []);
    const friends = near.filter((i) => on(i)?.player);
    const from = friends.length ? friends : near;
    return from.find((i) => i === by) ?? from[0] ?? -1;
  }
  /** Seconds from "Go!" to the end of the chute; null: they are still on it. */
  time(seat: number): number | null {
    const { done } = this.mat(seat);
    return done ? done * H - RACE.go : null;
  }
  /** As the how-manieth of them somebody is just now. */
  place(seat: number): number {
    const me = this.mat(seat);
    if (me.place) return me.place;
    return 1 + this.now.mats.filter((m, i) => i !== seat && m.on && (m.done || m.s > me.s)).length;
  }
  /** How many there are. */
  get many(): number {
    return this.now.mats.filter((m) => m.on).length;
  }

  private step(...[s, on, did]: Parameters<Step<State>>): void {
    const t = s.n * H;
    const { mats } = s;
    const { patches, cat } = this.course;
    s.sits = Math.min(LONG_AGO, s.sits + H);
    mats.forEach((m, seat) => {
      const stay = on(seat);
      for (const k of ['bumped', 'bops', 'gotIt'] as const) m[k] = Math.min(LONG_AGO, m[k] + H);
      if (!stay) {
        if (m.on && !m.done) m.on = false;
        return;
      }
      if (!m.on && t > RACE.go) {
        // (Whoever drops in on them sits down behind the last.)
        const out = mats.filter((o) => o.on && !o.done).map((o) => o.s);
        m.s = Math.max(0, Math.min(LONG - 6, ...out) - 1.6);
        m.v = PACE.own;
      }
      m.on = true;
      for (const o of stay.moves) {
        if (o.tick !== s.n) continue;
        // (In the cushions that is for a cheer.)
        m.leans = m.owes = o.out;
      }
      // (One bop to a press; and if that comes too soon after the last one, as soon as their arms are back.)
      if (!m.owes || t < BOP.from || t > BOP.till || m.bops < BOP.rests) return;
      const next = this.aims(seat, m.by, on);
      if (next < 0) return;
      m.owes = false;
      m.bops = 0;
      m.aims = next;
      m.by = -1;
      mats[next]!.gotIt = 0;
      mats[next]!.by = seat;
      did(seat, 'bop');
    });
    if (t < RACE.go) return;

    // Down they go, each as if there were nobody else,
    const out = mats.flatMap((m, seat) => (m.on && !m.done ? [seat] : []));
    for (const seat of out) {
      const m = mats[seat]!;
      const p = patches.find((q) => m.s >= q.from && m.s <= q.till && Math.abs(m.line - q.line) < 0.5);
      if (p?.what && p.what !== m.under) did(seat, p.what);
      m.under = p?.what ?? null;
      const wake = out.some((i) => {
        const o = mats[i]!;
        return i !== seat && o.s - m.s > MAT.long && o.s - m.s < 3.4 && Math.abs(o.line - m.line) < 0.4;
      });
      let want: number = m.under ? PACE[m.under] : PACE.own;
      if (!m.under && wake) want += PACE.wake;
      if (s.cat === seat) want += PACE.cat;
      if (t > RACE.late) want += PACE.last;
      m.v += (want - m.v) * TAKES[m.under ?? 'own'] * H;
      m.s += m.v * H;
      const line = t < RACE.go + KEEPS ? (outerAt(seat) ? 1 : 0) : m.leans ? 0 : 1;
      const to = towards(m.line, line, ACROSS * H);
      // … but nobody goes where somebody is:
      const next = out.find((i) => {
        const o = mats[i]!;
        return i !== seat && Math.abs(o.s - m.s) < MAT.long && Math.abs(o.line - to) < MAT.broad && Math.abs(o.line - m.line) >= MAT.broad - 1e-9; // prettier-ignore
      });
      if (next === undefined) m.line = to;
      else if (m.bumped > BUMP.rests * 2 || mats[next]!.bumped > BUMP.rests * 2) {
        const o = mats[next]!;
        m.bumped = o.bumped = 0;
        m.shoved = o.shoved = 0;
        o.v = Math.max(1, o.v - 0.4);
        did(seat, 'nudge');
        this.jumps(s, seat, next, did);
      }
      if (s.cat < 0 && m.s >= cat.s && m.s - m.v * H < cat.s && Math.abs(m.line - cat.line) < 0.55) {
        s.cat = seat;
        s.sits = 0;
        did(seat, 'cat');
      }
    }
    // whoever runs into the one before them shoves them along;
    out.sort((a, b) => mats[b]!.s - mats[a]!.s || a - b);
    out.forEach((seat, i) => {
      const m = mats[seat]!;
      for (const k of out.slice(0, i)) {
        const o = mats[k]!;
        if (o.s - m.s >= MAT.long || Math.abs(o.line - m.line) >= MAT.broad - 1e-9) continue;
        const quicker = m.v - o.v;
        m.s = o.s - MAT.long;
        if (quicker <= 0) continue;
        [m.v, o.v] = [o.v, m.v];
        if (quicker < BUMP.from || (m.bumped < BUMP.rests && o.bumped < BUMP.rests)) continue;
        o.v += BUMP.shove;
        m.bumped = o.bumped = 0;
        [m.shoved, o.shoved] = [-1, 1];
        did(seat, 'bump');
        this.jumps(s, seat, k, did);
      }
    });
    // and into the cushions.
    for (const seat of out) {
      const m = mats[seat]!;
      if (m.s < LONG) continue;
      m.done = s.n;
      m.place = ++s.down;
      did(seat, 'home');
    }
    if (!s.over && s.down && mats.every((m) => !m.on || m.done)) s.over = s.n;
  }

  /** Two who touch: the cat goes from the one's head to the other's. */
  private jumps(s: State, a: number, b: number, did: (seat: number, what: string) => void): void {
    if (s.sits < 0.9 || (s.cat !== a && s.cat !== b)) return;
    s.cat = s.cat === a ? b : a;
    s.sits = 0;
    did(s.cat, 'cat');
  }
}

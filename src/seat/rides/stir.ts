import { H, RATE, Replay, type Rider, type Step } from './replay';

/**
 * How the teacups go (docs/plans/theme-park.md, "The teacups"): the floor turns, and every cup on it by itself, slowly. In
 * the middle of a cup is a wheel, and the more hands there are on it the faster the cup spins, and the more bubbles there
 * are in its tea; until it bubbles over, throws everybody's hands into the air and leaves foam on everybody's head. Then
 * it takes a while to settle, and there is the wheel again.
 *
 * Pure, and the same on every page: see `replay.ts`.
 */
export const TEA = { seconds: 58 } as const;
/** Seconds in which it sets off, slows down, and stands before it is over. */
const SETS_OFF = 4;
const SLOWS = 7;
const RESTS = 0.8;

/** Four to a cup; so many cups may have players in them. */
export const TO_A_CUP = 4;
export const CUPS = 3;
const SEATS = TO_A_CUP * CUPS;
export const cupOf = (seat: number): number => (seat >> 2) % CUPS;

/** Radians a second: the floor, a cup by itself; how much faster than that it bubbles over, and goes meanwhile. */
export const SPIN = { floor: 0.17, cup: 0.3, full: 1.4, most: 1.75 } as const;
/**
 * What a pair of hands does to that (1/s²), and those of a guest, who only helps; and what stirring tea takes (1/s). One
 * pair alone gets it over the rim, whoever else sits there and watches; four don't do it four times as fast.
 */
const PUSH = 0.19;
const HELPS = 0.15;
const MANY = [0, 1, 1.74, 2.41, 3.03] as const;
const DRAG = { idle: 0.1, after: 0.95 } as const;
/** Every new cup of it is a stronger tea: so much harder to stir each time (of the first). */
const STRONGER = 0.16;
/** So long it bubbles over (s), and so long after that it settles. */
export const OVER = 3.4;
export const SETTLES = 3.6;

/** What comes out of a cup as it bubbles over: another thing every time, and all of it from the fourth on. */
export const SURPRISES = ['hats', 'beards', 'ducks', 'all'] as const;
export type Surprise = (typeof SURPRISES)[number];
export const surpriseOf = (times: number): Surprise =>
  SURPRISES[Math.min(SURPRISES.length, Math.max(1, times)) - 1]!;

const smooth = (u: number) => u * u * (3 - 2 * u);
const clamp = (u: number) => Math.min(1, Math.max(0, u));
/** Off gently, and home gently (0 to 1). */
export function stirsAt(t: number): number {
  const left = TEA.seconds - RESTS - t;
  return t <= 0 || left <= 0 ? 0 : smooth(clamp(t / SETS_OFF)) * smooth(clamp(left / SLOWS));
}
/** From here to there the wheel does something. */
const goodAt = (goes: number, t: number) => goes > 0.35 && t < TEA.seconds - RESTS - SLOWS * 0.8;

/** A cup at a step of it. */
export interface Cup {
  /** How much further round than by itself it is (radians), and how much faster it turns (radians a second). */
  round: number;
  spin: number;
  /** Seconds since it last began to bubble over (a great many: it hasn't yet), and how often it has. */
  ago: number;
  times: number;
  /** How hard it is turned just now (pairs of hands), and by whom: a bit for every place in it. */
  hands: number;
  who: number;
}
/** Two or more turn it. */
export const together = (c: Readonly<Cup>): boolean => (c.who & (c.who - 1)) !== 0;
const LONG = 999;
const cup = (): Cup => ({ round: 0, spin: 0, ago: LONG, times: 0, hands: 0, who: 0 });

interface State {
  n: number;
  /** How far round the floor is, and a cup on it by itself (radians). */
  floor: number;
  idle: number;
  cups: Cup[];
  /** Whose hands are on a wheel, by their seat; until it throws them off. */
  on: boolean[];
}
const start = (): State => ({
  ...{ n: 0, floor: 0, idle: 0 },
  cups: Array.from({ length: CUPS }, cup),
  on: Array.from({ length: SEATS }, () => false),
});
const copy = (s: State): State => ({ ...s, cups: s.cups.map((c) => ({ ...c })), on: [...s.on] });

export const bubblesOver = (c: Readonly<Cup>): boolean => c.ago < OVER;
export const settles = (c: Readonly<Cup>): boolean => !bubblesOver(c) && c.ago < OVER + SETTLES;

/** All of the cups with players in them. */
export class Stir {
  /** How far round the floor is and a cup by itself (radians), and how much it goes at all (0 to 1). */
  floor = 0;
  idle = 0;
  goes = 0;
  /** Which cups have just bubbled over; each time is told once. */
  readonly sums = new Replay<State>(SEATS, { start, copy, step: (...a) => this.step(...a) });
  private before = { floor: 0, idle: 0, cups: Array.from({ length: CUPS }, () => 0) };
  /** As far round as everything was when this round began: it goes on from there. */
  private readonly from = { floor: 0, idle: 0, cups: Array.from({ length: CUPS }, () => 0) };
  private mix = 1;
  private readonly told = Array.from({ length: CUPS }, () => 0);

  /** Another round, from where everything stands. */
  again(): void {
    const { from } = this;
    [from.floor, from.idle] = [this.floor, this.idle];
    from.cups = from.cups.map((_, i) => this.round(i));
    this.sums.again();
    this.told.fill(0);
    this.before.cups.fill(0);
    this.before.floor = this.before.idle = 0;
  }

  /** To `t` seconds into the round. `over`: this cup has just begun to bubble over. */
  to(t: number, riders: ReadonlyMap<number, Rider>, over: (cup: number) => void = () => {}): void {
    this.sums.to(t, riders);
    const { now } = this.sums;
    // (Between the last two steps, for screens that don't show sixty pictures a second.)
    this.mix = now.n ? clamp(t * RATE - now.n) : 1;
    this.goes = stirsAt(t);
    this.floor = this.from.floor + this.between(this.before.floor, now.floor);
    this.idle = this.from.idle + this.between(this.before.idle, now.idle);
    now.cups.forEach(({ times }, i) => {
      // (Reckoned again it may not have happened after all, and then a moment later: it isn't told twice.)
      if (times > this.told[i]!) over(i);
      this.told[i] = Math.max(this.told[i]!, times);
    });
  }
  private between(a: number, b: number): number {
    return a + (b - a) * this.mix;
  }

  /** A cup as it is just now. */
  cup(i: number): Readonly<Cup> {
    return this.sums.now.cups[i]!;
  }
  /** How much further round it is than by itself (radians), and how fast it goes round altogether (radians a second). */
  round(i: number): number {
    return this.from.cups[i]! + this.between(this.before.cups[i]!, this.cup(i).round);
  }
  /** How many times round it has been in this round. */
  turns(i: number): number {
    return (this.cup(i).round + this.sums.now.idle) / (Math.PI * 2);
  }
  speed(i: number): number {
    return this.goes * (SPIN.cup + this.cup(i).spin);
  }
  /** How full of bubbles it is (0 to 1). */
  bubbles(i: number): number {
    const c = this.cup(i);
    return bubblesOver(c) ? 1 : clamp(c.spin / SPIN.full);
  }

  private step(...[s, on, did]: Parameters<Step<State>>): void {
    const { n } = s;
    const { before } = this;
    [before.floor, before.idle] = [s.floor, s.idle];
    s.cups.forEach((c, i) => (before.cups[i] = c.round));
    const goes = stirsAt(n * H);
    s.floor += goes * SPIN.floor * H;
    s.idle += goes * SPIN.cup * H;
    s.cups.forEach((c, i) => {
      let players = 0;
      let who = 0;
      for (let k = 0; k < TO_A_CUP; k++) {
        const seat = i * TO_A_CUP + k;
        const stay = on(seat);
        if (stay) players++;
        else s.on[seat] = false;
        // (Hands thrown off the wheel are on it again once they have been put there anew.)
        for (const m of stay?.moves ?? []) if (m.tick === n) s.on[seat] = m.out;
        if (s.on[seat]) who |= 1 << k;
      }
      c.ago = Math.min(LONG, c.ago + H);
      if (bubblesOver(c) || !goodAt(goes, n * H)) who = 0;
      c.who = who;
      const hands = [1, 2, 4, 8].filter((b) => who & b).length;
      // (Whoever else is in it lends a hand as soon as somebody begins.)
      const more = hands && hands + HELPS * (TO_A_CUP - players);
      const [a, b] = [MANY[Math.floor(more)]!, MANY[Math.ceil(more)]!];
      c.hands = a + (b - a) * (more % 1);
      if (bubblesOver(c)) c.spin += (SPIN.most - c.spin) * 2.5 * H;
      else {
        const slows = settles(c) ? DRAG.after * smooth(clamp((c.ago - OVER) / 0.9)) : DRAG.idle;
        c.spin +=
          (settles(c) ? -slows * c.spin : (PUSH / (1 + STRONGER * c.times)) * c.hands - slows * c.spin) * H;
        if (c.spin >= SPIN.full && !settles(c)) {
          c.ago = 0;
          c.times++;
          for (let k = 0; k < TO_A_CUP; k++) s.on[i * TO_A_CUP + k] = false;
          did(i * TO_A_CUP, 'over');
        }
      }
      c.round += goes * c.spin * H;
    });
  }
}

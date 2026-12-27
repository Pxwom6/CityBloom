import { RIDES, type DriveWord, type RideSpot } from '../../relay/street';
import type { Driven, Drove } from './rides/wheels';
import { Own, type Turn } from './turns';

/**
 * Friends in one train (docs/plans/theme-park.md, "Riding together"). Nobody runs it: every page says which seat its
 * player has and when they are ready to go, and works out the rest from what the others say, all of them the same. A
 * train takes whoever is ready within a few seconds of the first and leaves when the last of those is; so nobody can hold
 * it, and one whose line drops is an empty seat. Where it is on its track nobody has to say: they know when it left.
 */

/** What they are doing: in the station and ready at some moment; on the way round; back, and looking at the photo. */
export const WAITS = 0;
export const GONE = 1;
export const BACK = 2;

/** Milliseconds. */
export const TIMES = {
  /** From sitting down till it goes: alone in the city; for a friend to say yes; with one there already. */
  alone: 3200,
  friends: 7500,
  joins: 4500,
  /** Once more round: with nobody beside them, and for the others in the train to say yes too. */
  again: 1500,
  yes: 8000,
  /** After somebody who is on the way round is back, for them to say so. */
  back: 10_000,
  /** Everybody who could come is there; and somebody said "Go!". */
  soon: 1200,
  go: 300,
  /** Whoever is ready so long after the first of them takes the next train. */
  gap: 12_000,
  /** Two trains that left this near each other are one, of which two pages heard at different moments. */
  same: 3000,
  /** A ride there is one of takes nobody on for the last of its way round: they wait till it stands. */
  last: 14_000,
  /** What is said is said once more after this long, in case it was one word too many for the room; and what they wear. */
  twice: 2600,
  /** So long the room's own time is waited for, before the player's clock has to do. */
  clock: 700,
} as const;

/** Somebody else on a coaster, by their last word. */
export interface Rider {
  id: number;
  seat: number;
  at: number;
  state: number;
  hands: boolean;
  /** Since when they are on their way, and when their hands went out and back (`Heard`; ms). */
  since?: number | undefined;
  turns?: readonly Turn[];
  /** How they drive, where that is what the ride is about (`rides/wheels.ts`). */
  drove?: Drove | null;
  /** Their page is out of sight: they sit there till this round is over, and nobody waits for them to go again. */
  away?: boolean;
}
export const riderOf = (id: number, k: RideSpot): Rider => ({
  ...{ id, seat: k[1], at: k[2], state: k[3], hands: k[4] === 1 },
});

/** The way to the others: who is there, what time it is where they meet, and a word to them. */
export interface Aboard {
  /** This player's number (0: the line is down), and how many others are in the city. */
  readonly you: number;
  readonly others: number;
  /** Has the room said what time it is? */
  readonly sure: boolean;
  /** Everybody else on this coaster. */
  riders(coaster: number): readonly Rider[];
  /** The room's clock (ms), and how long a word is on its way there. */
  now(): number;
  readonly way?: number;
  /** The room asked everybody to be brief. */
  readonly slow?: boolean;
  tell(k: RideSpot, look: boolean, d?: DriveWord): void;
}

/** Which of the waiting go together, and when: the first train that takes `me`. */
export function trainOf(
  me: Readonly<{ id: number; at: number }>,
  waiting: readonly Readonly<{ id: number; at: number }>[],
): { leaves: number; ids: number[] } {
  const all = [me, ...waiting].sort((a, b) => a.at - b.at || a.id - b.id);
  let train: Readonly<{ id: number; at: number }>[] = [];
  for (const o of all) {
    if (train.length && o.at > train[0]!.at + TIMES.gap) {
      if (train.includes(me)) break;
      train = [];
    }
    train.push(o);
  }
  return { leaves: train.at(-1)!.at, ids: train.filter((o) => o !== me).map((o) => o.id) };
}

/** The first seat nobody has: beside whoever is at the front, then behind them. */
export function freeSeat(taken: Iterable<number>): number {
  const has = new Set(taken);
  for (let s = 0; s < RIDES.seats; s++) if (!has.has(s)) return s;
  return RIDES.seats - 1;
}

export class Together {
  state: number = WAITS;
  seat = 0;
  /** When this player is ready to go; once gone, when the train left (the room's clock, ms). */
  at = Infinity;
  /** When it left as this page saw it: what the others say moves that by a moment, however often they say it. */
  private left = 0;
  hands = false;
  /** It matters on this ride when they are out: said on the beat (`turns.ts`). */
  beats = false;
  /** They drive it themselves: what each of them does at the wheel, and what there is to say of that. */
  drive: Driven | null = null;
  private readonly own = new Own();
  /** They won't wait any longer. */
  private hurried = false;
  /** Who set out with them. */
  private crew = new Set<number>();
  /** Not before this: they are still on their way into the seat. */
  private floor = 0;
  private began: number | null = null;
  /** Waiting for somebody in particular: who is on the way round, or hasn't said if they will go again. */
  private pending = false;
  private sent: { k: string; at: number; again: boolean } | null = null;
  private here_ = new Set<number>();
  /** Words so far (tests, and the network budget). */
  count = 0;

  constructor(
    readonly coaster: number,
    /** How long once round takes (ms). */
    readonly round: number,
    private readonly line: () => Aboard | null,
    /** Somebody sat down in the train, or is gone from it. */
    private readonly news: (id: number, came: boolean) => void = () => {},
    /** How long till it may go with nobody else about: the way into the seat, and a moment in it (ms). */
    private readonly sit: number = TIMES.alone,
    /** There is one of it (a wheel): it goes with everybody on it, and whoever comes meanwhile gets on as it goes. */
    private readonly one = false,
  ) {}

  private get aboard(): Aboard | null {
    const l = this.line();
    return l?.you && l.others ? l : null;
  }

  /** Everybody else on this coaster now, wherever they are. */
  private get all(): readonly Rider[] {
    return this.aboard?.riders(this.coaster) ?? [];
  }

  now(): number {
    return this.line()?.now() ?? performance.now();
  }

  /** Those in the same train as this player, each in a seat of their own. */
  here(): Rider[] {
    const with_ = this.all.filter((o) => this.shares(o));
    // (Two sat down in one seat at the same moment: whoever has the higher number is shown in the next.)
    const taken = new Set([this.seat]);
    return [...with_]
      .sort((a, b) => a.id - b.id)
      .map((o) => {
        const seat = taken.has(o.seat) ? freeSeat(taken) : o.seat;
        taken.add(seat);
        return seat === o.seat ? o : { ...o, seat };
      });
  }

  private shares(o: Rider): boolean {
    if (this.one) return true;
    const one = Math.abs(o.at - this.at) <= TIMES.same;
    // (In the station. Whose page is a moment behind this one is still on the last few metres.)
    if (this.state !== GONE) return o.state !== GONE || (this.state === BACK && one && this.crew.has(o.id));
    if (o.state === GONE) return one;
    // (Set out with them, and their word of it isn't here yet; or home a moment before this page.)
    return this.crew.has(o.id) && (o.state === BACK || o.at <= this.at + TIMES.same);
  }

  /** How long it has been on its way with somebody else (ms), where there is one for all of them; null: it stands. */
  gone(now: number): number | null {
    const at = this.one ? this.all.filter((o) => o.state === GONE && now < o.at + this.round) : [];
    return at.length ? now - Math.min(...at.map((o) => o.at)) : null;
  }

  /** Milliseconds till it goes, and with whom; or since it went (less than nothing). */
  leavesIn(now: number): number {
    if (this.state !== WAITS) return this.at - now;
    return this.train(now).leaves - now;
  }

  private train(now: number): { leaves: number; ids: number[] } {
    const l = this.aboard;
    const t = l
      ? trainOf(
          { id: l.you, at: this.at },
          this.all.filter((o) => o.state === WAITS),
        )
      : { leaves: this.at, ids: [] };
    return this.began === null ? { leaves: now + this.sit, ids: [] } : t;
  }

  /** Who is waited for: somebody on the way round, or back and not sure yet. */
  waitsFor(now: number): Rider[] {
    if (this.state !== WAITS || !this.pending) return [];
    return this.all.filter((o) => this.comes(o, now));
  }
  private comes(o: Rider, now: number): boolean {
    if (o.away) return false;
    if (o.state === BACK) return true;
    return o.state === GONE && now < o.at + this.round + TIMES.back;
  }

  /** The two clocks at the last moment: the friends', and this page's own. */
  private last: { now: number; own: number } | null = null;

  /**
   * The friends' clock was put right by more than a moment, or there is one only now (somebody came into the city): what
   * this player waits for, or how long they have been out, is as long as it was.
   */
  private rebase(now: number, own: number): void {
    const { last } = this;
    this.last = { now, own };
    const by = last ? now - last.now - (own - last.own) : 0;
    // (With friends beside them it is the friends' own time, whatever that says; but not once the line to them is gone.)
    if (Math.abs(by) < 400 || (this.here_.size && this.aboard)) return;
    this.at += by;
    this.floor += by;
    this.left += by;
    this.since += by;
    if (this.drive) this.drive.left += by;
    if (this.began !== null) this.began += by;
  }

  /** A moment of it, `own` by this page's own clock. True: this moment the train sets out (`ready`: they sit). */
  frame(now: number, ready = true, own = now): boolean {
    this.rebase(now, own);
    const l = this.aboard;
    this.began ??= now;
    if (this.at === Infinity) {
      if (l && !l.sure && now - this.began < TIMES.clock && now >= this.began) return false;
      this.floor = now + this.sit;
      this.seat = freeSeat(this.all.map((o) => o.seat));
      this.at = this.plan(now, true);
    }
    let set = false;
    if (this.state === WAITS) {
      this.settle(now, l);
      const t = this.train(now);
      // (Their word came too late for a train that had just been let go: it rolls so slowly still that they hop on.)
      const late = this.one ? this.round - TIMES.last : TIMES.same;
      const missed = this.all.find((o) => o.state === GONE && now >= o.at && now - o.at < late);
      if (missed ? ready || this.one : ready && now >= t.leaves) {
        this.state = GONE;
        this.at = this.left = missed?.at ?? t.leaves;
        this.crew = new Set(missed ? [missed.id] : t.ids);
        this.own.fresh();
        this.drive?.again();
        // (Whoever looked at their photo as the others set out sat there all the while, and was carried along: so the others
        // have it, and so has this page.)
        this.since = this.been ? this.at : now;
        set = true;
      }
    } else if (this.state === GONE)
      // (Heard at different moments, it left when the first of them says it did.)
      for (const o of this.all)
        if (o.state === GONE && this.shares(o))
          this.at = Math.min(this.at, Math.max(o.at, this.left - TIMES.same));
    // (Two sat down in one seat at the same moment, and had set out before either heard of it: the one the others show in
    // the next one sits there. Where it matters what each of them does, that is. And so for two who get on as it goes.)
    if (this.beats && this.state === GONE && now - Math.max(this.at, this.since) < TIMES.same && l)
      if (this.all.some((o) => o.seat === this.seat && o.id < l.you && o.state === GONE))
        this.seat = freeSeat(this.all.map((o) => o.seat));
    this.look(now);
    this.say(now, l);
    return set;
  }

  /** When they are ready, by who is there. */
  private plan(now: number, first: boolean): number {
    const all = this.all;
    const gone = all.filter((o) => o.state === GONE && !o.away && now < o.at + this.round);
    this.pending = gone.length > 0 || all.some((o) => o.state === BACK);
    if (gone.length) return Math.max(...gone.map((o) => o.at)) + this.round + TIMES.back;
    if (this.pending) return now + TIMES.yes;
    if (!first) return now + TIMES.again;
    return now + (all.length ? TIMES.joins : this.aboard ? TIMES.friends : this.sit);
  }

  /** Nobody is left to wait for: then soon. And nobody sits in anybody's lap. */
  private settle(now: number, l: Aboard | null): void {
    const { all } = this;
    if (l && all.some((o) => o.seat === this.seat && o.id < l.you && o.state !== GONE))
      this.seat = freeSeat(all.map((o) => o.seat));
    if (this.hurried) return;
    const more = this.pending
      ? all.some((o) => this.comes(o, now))
      : !!l && l.others > all.filter((o) => o.state === WAITS).length;
    if (!more) {
      this.pending = false;
      this.at = Math.min(this.at, Math.max(this.floor, now + TIMES.soon));
    }
  }

  /** "Go!": they won't wait for anybody who isn't in it. */
  go(now: number): void {
    if (this.state !== WAITS) return;
    this.hurried = true;
    this.at = Math.min(this.at, Math.max(this.floor, now + TIMES.go));
  }

  /** Back in the station. */
  back(): void {
    this.state = BACK;
    this.been = true;
    this.hands = false;
    this.drive?.again();
  }

  /** Once more round. */
  again(now: number): void {
    this.state = WAITS;
    this.hurried = false;
    this.crew.clear();
    this.floor = now + TIMES.again;
    this.at = this.plan(now, false);
  }

  private look(now: number): void {
    const here = this.here();
    const is = new Set(here.map((o) => o.id));
    // (Whoever is beside them out there is one of them till the end, however late the one page or the other is home.)
    if (this.state === GONE) for (const id of is) this.crew.add(id);
    for (const o of here) {
      if (this.here_.has(o.id)) continue;
      this.news(o.id, true);
      // (They have heard nothing of how it went till now.)
      if (now - this.at > TIMES.same) this.briefs(now, o.seat, here);
    }
    for (const id of this.here_) if (!is.has(id)) this.news(id, false);
    if (is.size && !this.here_.size) this.own.fresh();
    this.here_ = is;
  }

  /** Somebody is told all that was driven so far (`seat`: the car they have; null: they only look on). */
  private briefs(now: number, seat: number | null, here: readonly Rider[]): void {
    const you = this.aboard?.you;
    if (!this.drive || this.state !== GONE || !you) return;
    this.drive.tells(now, seat, here, here.filter((o) => o.id < you && !o.away).length);
  }

  private since = 0;
  /** They have been round before, and haven't left their seat since. */
  private been = false;
  /** Since when this player is on it, and what the others reckon they did with their hands (ms); undefined: nobody does. */
  get told(): { since: number; turns: readonly Turn[] } | undefined {
    if (!this.here_.size) return undefined;
    return { since: this.since, turns: this.own.turns(this.hands, this.there, this.at) };
  }
  /** Their hands came back by themselves: the others hear of it so much later (ms). */
  later(ms: number): void {
    this.hands = false;
    this.own.later(this.there, ms);
  }
  /** What time it will be there as a word said now arrives (ms). */
  private get there(): number {
    return this.now() + (this.line()?.way ?? 0);
  }

  /** Somebody new is in the city, or the line is: said again. */
  fresh(): void {
    this.sent = null;
    this.briefs(this.now(), null, this.here());
  }

  /** What the others need to know, once it has changed; and once more a moment later. */
  private say(now: number, l: Aboard | null): void {
    if (!l) return void (this.sent = null);
    // (Whose hands are up is for whoever sits there with them, and for nobody else.)
    const want = this.hands && this.here_.size > 0 && !this.drive;
    const may = !this.sent || now - this.sent.at >= 120;
    const beats = this.beats && this.state === GONE;
    const hands = (beats ? this.own.says(want, now + (l.way ?? 0), this.at, may) : want) ? 1 : 0;
    const k: RideSpot = [this.coaster, this.seat, Math.round(this.at), this.state, hands];
    const is = k.join();
    const { sent } = this;
    const d = this.state === GONE ? this.drive?.word(now, l.others, this.here_.size, l.slow) : null;
    if (!d) {
      if (sent?.k === is && (sent.again || now - sent.at < TIMES.twice)) return;
      // (A thumb that drums on the button.)
      if (sent && sent.k !== is && now - sent.at < 120) return;
    }
    this.sent = { k: is, at: now, again: sent?.k === is };
    this.count++;
    l.tell(k, !sent, d ?? undefined);
  }
}

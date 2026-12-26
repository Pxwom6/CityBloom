import { DRIVES, type DriveWord, type RideSpot } from '../../../relay/street';
import { DMath } from '../../sim/dmath';

/**
 * Which way everybody pushes on the dodgems (docs/plans/theme-park.md, "The dodgems"): one letter for every tenth of a
 * second of the round, numbered from its start. That is all anybody says, and all a page needs to know to have every car
 * where all the others have it (`bump.ts`). Pure.
 */

/** Tenths of a second one drives in a round. */
export const BEATS = 750;

/** Seconds: till the power comes on, how long it stays on, till the hen has sat down, the photo, and all of it. */
export const DODGE = {
  go: 3,
  drives: BEATS / 10,
  bell: 3 + BEATS / 10,
  nest: 82,
  photo: 83.2,
  seconds: 88,
} as const;

/** Ways to push there are, evenly round; and what it is besides. */
export const WAYS = 31;
/** The thumb is off the glass: it rolls on by itself. */
export const OFF = 0;
/** Added to it: a hand on the hats. */
export const HOLDS = 32;
/** Nobody was at the wheel (their page was put away); and nobody has said yet. */
export const NOBODY = 64;
export const UNKNOWN = 255;

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_.';
const AT = new Map([...LETTERS].map((c, i) => [c, i]));

/** Every way as a step of one metre (x, z), in the ride's own metres. */
export const WAY: readonly (readonly [number, number])[] = Array.from({ length: WAYS }, (_, i) => {
  const a = (i * 2 * Math.PI) / WAYS;
  return [DMath.cos(a), DMath.sin(a)] as const;
});

/** What a push towards `a` (radians, from x to z) is said as; null: no thumb. */
export function pushed(a: number | null, holds: boolean): number {
  const k = a === null ? OFF : (((Math.round((a * WAYS) / (2 * Math.PI)) % WAYS) + WAYS) % WAYS) + 1;
  return k + (holds ? HOLDS : 0);
}

/** So long a thumb is thought to stay as it was, with no word of it (tenths): then nobody is at the wheel. */
export const STAYS = 20;

/** One player's round, as far as this page knows it. */
export class Wheel {
  protected readonly said = new Uint8Array(BEATS).fill(UNKNOWN);
  /** Which tenths were heard, one after another; how many that are, for whoever goes by it; and the first since then. */
  private readonly order: number[] = [];
  get version(): number {
    return this.order.length;
  }
  since(version: number): number {
    let first = BEATS;
    for (let i = version; i < this.order.length; i++) first = Math.min(first, this.order[i]!);
    return first;
  }
  /** Nothing is known from this tenth on. */
  till = 0;

  /** What they do in this tenth, as far as anybody knows; -1: nobody drives. */
  at(beat: number): number {
    const { said } = this;
    for (let b = beat; b >= 0 && b > beat - STAYS; b--) {
      const v = said[b]!;
      // (A hand on the hats isn't taken for granted.)
      if (v < NOBODY) return b === beat ? v : v & 31;
    }
    return -1;
  }

  /** What they are known to have done; -1: nobody knows, or nobody drove. */
  known(beat: number): number {
    const v = this.said[beat] ?? UNKNOWN;
    return v < NOBODY ? v : -1;
  }
  /** What was said first stands, whatever is said of it later. */
  protected put(beat: number, v: number): void {
    if (beat < 0 || beat >= BEATS || this.said[beat] !== UNKNOWN) return;
    this.said[beat] = v;
    this.till = Math.max(this.till, beat + 1);
    this.order.push(beat);
  }
}

/** One that is written from letters. */
class ReadWheel extends Wheel {
  read([from, letters]: Readonly<DriveWord>): void {
    for (let i = 0; i < letters.length; i++) {
      const v = AT.get(letters[i]!);
      if (v !== undefined) this.put(from + i, v);
    }
  }
}

/** What has been heard of somebody in one round: when that left (the friends' clock, ms), and which car they have. */
export interface Drove {
  left: number;
  seat: number;
  wheel: Wheel;
  /** Whoever drove before, as they told it, by the seats those had. */
  past: ReadonlyMap<number, Wheel>;
}

/** Two rounds of one ride never set out as near each other as this (ms). */
const ROUNDS = 20_000;
/** Whoever sat down in somebody's lap has found another car by then (tenths). */
const SETTLES = 35;

/** Another player's words of how they drive. */
export class HeardDrive {
  /** The round they drove last: whoever has got off in the middle of it has still driven till then. */
  now: Drove | null = null;
  private ride = 0;
  private left = 0;
  private off = false;
  private first = 0;

  hear(k: Readonly<RideSpot> | undefined, d: Readonly<DriveWord> | undefined): void {
    if (!k) return void (this.off = true);
    // (Another ride, or another round of this one. What was heard of the last one stays as it is for whoever still draws it.)
    if (k[0] !== this.ride || k[3] === 0 || Math.abs(k[2] - this.left) > ROUNDS) this.now = null;
    this.ride = k[0];
    this.left = k[2];
    if (!d || k[3] === 0) return;
    const had = this.now;
    // (They got off, and on again in another car.)
    const other = had && had.seat !== k[1] && (this.off || had.wheel.till - this.first > SETTLES);
    this.off = false;
    if (!had || other) {
      this.now = { left: k[2], seat: k[1], wheel: new ReadWheel(), past: had?.past ?? new Map() };
      this.first = d[0];
    }
    const on = this.now!;
    [on.left, on.seat] = [k[2], k[1]];
    if (d[2] === undefined) return (on.wheel as ReadWheel).read(d);
    const past = on.past as Map<number, ReadWheel>;
    let w = past.get(d[2]);
    if (!w) past.set(d[2], (w = new ReadWheel()));
    w.read(d);
  }
}

/**
 * What was pushed in a car, by all who have had it in this round: whoever is known to have pushed; or else whoever is
 * thought to push still; -1: nobody.
 */
export function pushedBy(wheels: readonly Wheel[], beat: number): number {
  let [known, thought] = [-1, -1];
  for (const w of wheels) {
    known = Math.max(known, w.known(beat));
    thought = Math.max(thought, w.at(beat));
  }
  return known >= 0 ? known : thought;
}

/** With every word goes what was pushed in the last so many tenths; and a word at least this often (ms). */
const BACK = 25;
const SURE = 900;
/** Six words a second at the most, and fewer the more there are who hear them (ms, and so much more for each);
 * for those who only look on; and in a room that is short of words. */
const OFTEN = { least: 160, each: 30, looks: 450, slow: 1000 };
/** All of a round is more than one word may hold (`DRIVES.most`): the next part of it goes so long after the last (ms). */
const PARTS = 160;
/** A tenth missed by no more than so many is one a slow picture had no time for. */
const SLOW = 5;

/** The player's own. */
export class OwnWheel extends Wheel {
  private sent = { at: -Infinity, till: 0, last: -1 };
  /** The others are to have all of it from that tenth on: at these times (ms). */
  private whole: { at: number; from: number }[] = [];
  private over = false;
  /** Words so far (tests, and the network budget). */
  count = 0;

  /** They push like this now, in this tenth. */
  push(beat: number, v: number): void {
    const last = Math.min(beat, BEATS - 1);
    const from = this.till;
    for (let b = from; b <= last; b++) this.put(b, last - from > SLOW && b < last ? NOBODY : v);
  }

  /** Somebody has come who knows nothing of it yet, or it is over: they are told all of it, at these times. */
  tellAll(...at: number[]): void {
    this.whole.push(...at.map((at) => ({ at, from: 0 })));
  }

  /** What to say now, if anything. `others` hear it, and `here` of them drive; `slow`: the room asked to be brief. */
  word(now: number, others: number, here: number, slow = false): DriveWord | null {
    const { sent, till, said } = this;
    if (!till) return null;
    // (The bell has rung: whatever anybody missed on the way they have now.)
    if (till === BEATS && !this.over) {
      this.over = true;
      this.whole = [];
      this.tellAll(now + ENDS.first, now + ENDS.again);
    }
    const all = this.whole.find((o) => now >= o.at);
    const last = said[till - 1]!;
    if (!all) {
      const every = slow ? OFTEN.slow : Math.max(here ? OFTEN.least : OFTEN.looks, OFTEN.each * (others + 1));
      if (till === sent.till || now - sent.at < (last === sent.last ? SURE : every)) return null;
    } else this.whole.splice(this.whole.indexOf(all), 1);
    let from = all ? all.from : Math.max(0, Math.min(sent.till, till - BACK));
    // (Whoever has only just come has driven none of what was before.)
    while (from < till - 1 && said[from] === NOBODY) from++;
    // (As much of it as goes into one word, and the rest in the next.)
    const to = Math.min(till, from + DRIVES.most);
    if (to < till) this.whole.push({ at: now + PARTS, from: to });
    this.sent = to < till ? { ...sent, at: now } : { at: now, till, last };
    this.count++;
    return [from, Array.from(said.subarray(from, to), (v) => LETTERS[Math.min(v, NOBODY)]).join('')];
  }
}
/** After the bell all of it is said once more, and again, in case that was one word too many for the room (ms). */
const ENDS = { first: 60, again: 1300 };

/** Milliseconds till all of it is told to somebody new: by the player themselves, and for those who have got off since. */
const TELLS = { own: 250, past: 500, next: 700 } as const;

/** A round as one page has it: who has had each car, and what its own player tells the others of it. */
export class Driven {
  own = new OwnWheel();
  /** When it left (the friends' clock, ms). */
  left = NaN;
  /** Whoever has had each car, by its seat. */
  readonly cars = new Map<number, Wheel[]>();
  private readonly seats = new Map<Wheel, number>();
  /** Seats whose drivers have gone, to tell somebody of, from which tenth on, and when. */
  private owes: { at: number; seat: number; from: number }[] = [];

  /** Another round of it. */
  again(): void {
    this.own = new OwnWheel();
    this.left = NaN;
    this.cars.clear();
    this.seats.clear();
    this.owes = [];
  }

  /** Everybody on it now, in the round that left then; `mine`: the player's own seat (below 0: they only look on). */
  take(all: readonly { drove?: Drove | null | undefined }[], left: number, mine = -1): Drivers {
    if (Math.abs(left - this.left) > ROUNDS) this.again();
    this.left = left;
    let changed = false;
    const put = (w: Wheel, seat: number) => {
      if (this.seats.get(w) === seat) return;
      this.seats.set(w, seat);
      changed = true;
    };
    for (const { drove } of all) {
      if (!drove || Math.abs(drove.left - left) > ROUNDS) continue;
      put(drove.wheel, drove.seat);
      for (const [seat, w] of drove.past) put(w, seat);
    }
    if (mine >= 0) put(this.own, mine);
    if (changed) {
      this.cars.clear();
      for (const [w, seat] of this.seats) this.cars.set(seat, [...(this.cars.get(seat) ?? []), w]);
    }
    return this.cars;
  }

  /**
   * Somebody has come who has heard none of it: into this seat, or (null) only into the city. `here`: the others who are
   * on it; `nth`: how many of those speak before this one.
   */
  tells(
    now: number,
    seat: number | null,
    here: readonly { drove?: Drove | null | undefined }[],
    nth: number,
  ): void {
    this.own.tellAll(now + TELLS.own);
    // (Two of them tell what those did who have got off: one may be out of sight by then.)
    if (nth > 1) return;
    const on = new Set<Wheel | undefined>([this.own, ...here.map((o) => o.drove?.wheel)]);
    let at = now + TELLS.past + nth * TELLS.next;
    for (const [car, all] of this.cars)
      if (car === seat || all.some((w) => !on.has(w)))
        this.owes.push({ at: (at += 120), seat: car, from: 0 });
  }

  /** What to say now, if anything. */
  word(now: number, others: number, here: number, slow = false): DriveWord | null {
    const own = this.own.word(now, others, here, slow);
    if (own) return own;
    const i = this.owes.findIndex((o) => now >= o.at);
    if (i < 0) return null;
    const { seat, from: next } = this.owes.splice(i, 1)[0]!;
    const all = (this.cars.get(seat) ?? []).filter((w) => w !== this.own);
    const till = Math.max(0, ...all.map((w) => w.till));
    const letters = Array.from({ length: till }, (_, b) => Math.max(...all.map((w) => w.known(b))));
    const from = letters.findIndex((v, b) => b >= next && v >= 0);
    if (from < 0) return null;
    const to = from + DRIVES.most;
    if (to < till) this.owes.push({ at: now + PARTS, seat, from: to });
    return [
      from,
      letters
        .slice(from, to)
        .map((v) => LETTERS[v < 0 ? NOBODY : v])
        .join(''),
      seat,
    ];
  }
}
export type Drivers = ReadonlyMap<number, readonly Wheel[]>;

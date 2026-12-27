import type { RideSpot } from '../../relay/street';

/**
 * When somebody's hands went out, or back, for a ride where that decides something (docs/plans/theme-park.md, "The same on
 * every page"). Nothing more is said for it than before: whether they are out is in every word of theirs, and the room puts
 * the time on it. The sender knows that time only nearly; so a turn counts from the next beat of the ride, and is only said
 * where it comes to the room well inside of one: then both times lie in the same beat, on every page.
 */

/** A beat of the ride (ms), and when in it something said is to be with the room. The rest is how far out that may be. */
export const BEAT = 400;
export const SAID = { from: 100, till: 230 } as const;
/** What they held out was taken: the others hear so much later that the hand is empty (ms; `Own.later`). */
export const DROPS = 1200;

/** Hands out, or back; by the friends' clock, as the room heard of it (ms). */
export interface Turn {
  at: number;
  out: boolean;
}

/** From which beat on it counts. */
export const beatOf = (at: number, left: number): number => Math.floor((at - left) / BEAT) + 1;

/** The first moment from `now` on when it may be said. */
export function sayable(now: number, left: number): number {
  const into = (((now - left) % BEAT) + BEAT) % BEAT;
  if (into < SAID.from) return now + SAID.from - into;
  return into <= SAID.till ? now : now + BEAT - into + SAID.from;
}

/** What this page has said of its own player, and is about to: the others know no more than that, so it goes by it too. */
export class Own {
  private log: Turn[] = [];
  private out = false;
  /** They are to hear that the hands are back before anything else, and not before this. */
  private owes = false;
  private not = -Infinity;

  /** What to say now. `may`: a word can go out this moment. */
  says(want: boolean, now: number, left: number, may: boolean): boolean {
    const next = this.owes ? false : want;
    if (may && next !== this.out && now >= this.not && sayable(now, left) === now) {
      this.out = next;
      this.owes = false;
      this.log.push({ at: now, out: next });
    }
    return this.out;
  }

  /** The hands came back by themselves, for what happened just now: not said for so long (ms), or it would look like the cause. */
  later(now: number, ms: number): void {
    this.owes = this.out;
    this.not = now + ms;
  }

  turns(want: boolean, now: number, left: number): readonly Turn[] {
    const at = sayable(Math.max(now, this.not), left);
    const more: Turn[] = [];
    if (this.owes) more.push({ at, out: false });
    if (want && (this.owes || !this.out)) more.push({ at: this.owes ? sayable(at + SAID.till, left) : at, out: true }); // prettier-ignore
    if (!want && !this.owes && this.out) more.push({ at, out: false });
    return more.length ? [...this.log, ...more] : this.log;
  }

  /** Somebody new to say it to, who has heard nothing yet. */
  fresh(): void {
    this.log = [];
    this.out = this.owes = false;
    this.not = -Infinity;
  }
}

/** At most so many of anybody's are kept: a round is over long before. */
const MOST = 48;
/** Nobody's word was so long on its way (ms): then their clock was put right, or stood still, or they make it up. */
const HELD_UP = 3000;
/** Two clocks go apart by less than this (ms in every ms): a fifth of a second in a quarter of an hour. */
const DRIFT = 2e-4;

/** What has been heard of one friend. */
export class Heard {
  private log: { clock: number; stamp: number; out: boolean }[] = [];
  private on: { clock: number; stamp: number } | null = null;
  private ride = 0;
  private out = false;
  private last = -Infinity;
  /** The room's clock less theirs, by the quickest of their words: it has been wrong by the least. */
  private off = Infinity;
  /** Nobody has seen their page go on since their last word: a clock like theirs stands still while the device sleeps. */
  private slept = true;

  /** Their page is out of sight: whatever they held out stays out, and nothing more is known till they are back. */
  away(): void {
    this.slept = true;
  }

  /** `clock`: the time on their word by their own page; `stamp`: by the room, as it passed it on (ms). */
  hear(k: Readonly<RideSpot> | undefined, clock: number, stamp: number | undefined): void {
    // (They have only just sat down.)
    if (k?.[0] !== this.ride) this.slept = true;
    if (!k || k[0] !== this.ride || k[3] === 0) {
      this.log = [];
      this.on = null;
      this.out = false;
    }
    this.ride = k?.[0] ?? 0;
    if (!k || stamp === undefined) return;
    // (Another page of theirs, with another clock; or the same one, after their device slept: this word is far later by it than
    // any was before, and so will be all that come after it.)
    const later = stamp - clock - this.off;
    if (clock < this.last || later > (this.slept ? BEAT : HELD_UP)) this.off = Infinity;
    // (Clocks drift, as in `Track`: the quickest word counts for a little less all the time. By the time and not by the word,
    // for there are few of them here; and not while they are out there, or what they did would be reckoned again.)
    else if (!this.on) this.off += DRIFT * (clock - this.last);
    this.slept = false;
    this.last = clock;
    this.off = Math.min(this.off, stamp - clock);
    if (k[3] === 0) return;
    this.on ??= { clock, stamp };
    const out = k[4] === 1;
    if (out === this.out) return;
    this.out = out;
    this.log.push({ clock, stamp, out });
    if (this.log.length > MOST) this.log.shift();
  }

  /** What a seat wants to know of them besides the word itself (`Rider`). */
  get all(): { since: number | undefined; turns: readonly Turn[] } {
    return { since: this.since, turns: this.turns };
  }
  /** Since when they are on their way, and what they did (by the friends' clock, ms). */
  get since(): number | undefined {
    return this.on ? this.time(this.on) : undefined;
  }
  get turns(): readonly Turn[] {
    return this.log.map((o) => ({ at: this.time(o), out: o.out }));
  }
  private time({ clock, stamp }: { clock: number; stamp: number }): number {
    return Math.min(stamp, Math.max(stamp - HELD_UP, clock + this.off));
  }
}

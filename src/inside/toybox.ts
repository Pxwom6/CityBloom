import { ROOM_TOYS, type RoomToys } from '../../relay/street';
import type { Toy } from './maker';

/** A number for a thing in a room by its name and where it stands: the same on every page, whatever else is in there. */
export function toyNumber(t: Pick<Toy, 'name' | 'box'>): number {
  const { min, max } = t.box;
  const mid = [0, 1, 2].map((k) => Math.round((min[k]! + max[k]!) * 5));
  let h = 0x811c9dc5;
  for (const c of `${t.name}@${mid.join()}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193);
  return ((h >>> 16) ^ h) & 0xffff;
}

/** Each thing's number; two that would have the same (two bells on one spot) are told apart by their order. */
export function toyNumbers(toys: readonly Pick<Toy, 'name' | 'box'>[]): number[] {
  const taken = new Set<number>();
  return toys.map((t) => {
    let n = toyNumber(t);
    while (taken.has(n)) n = (n + 1) & 0xffff;
    taken.add(n);
    return n;
  });
}

/**
 * Under this number it is said how long a thing that stops by itself has been going, in tenths of a second: for whoever has
 * only just come in, or hears of it late. (No thing in the room has it, so a page that doesn't know of it passes it over.)
 */
const sinceNumber = (t: Pick<Toy, 'name' | 'box'>): number => toyNumber({ name: `${t.name}~`, box: t.box });
/** Heard of within so long (ms), a thing has as good as just started. */
const LATE = 160;
/** Two pages that have a thing begin so close together (s) leave it at that. */
const SLIP = 0.2;

/** How long what was touched is said again with every word (ms), for a word that was lost. */
const AGAIN = 4000;

/** What a word of somebody else's comes to: this thing is on now, or off, and has been for `ago` seconds. */
export interface Heard {
  i: number;
  on: boolean;
  ago: number;
}

interface Had {
  /** How often it has been touched, by anybody. */
  n: number;
  on: boolean;
  /** When, by this page's clock. */
  at: number;
}

/**
 * What the friends in a room have set going, each page's own copy. There is no referee: a thing's word is how often it has
 * been touched and whether it is on, the higher count holds, and of two with the same count the one that is on. So it
 * makes no difference in which order words come, or twice, and two who press at once have pressed once.
 */
export class Toybox {
  private readonly had = new Map<number, Had>();
  private readonly number: readonly number[];
  /** What its time is told under (-1: a thing in here has that number, so it isn't told). */
  private readonly since: readonly number[];

  constructor(private readonly toys: readonly Pick<Toy, 'name' | 'box' | 'kind' | 'secs'>[]) {
    this.number = toyNumbers(toys);
    const taken = new Set(this.number);
    this.since = toys.map((t) => {
      const n = t.kind === 'once' ? sinceNumber(t) : -1;
      if (n < 0 || taken.has(n)) return -1;
      taken.add(n);
      return n;
    });
  }

  /** The same things in a room something was moved in (`was`: each one's number in `from`, −1: new): nothing is forgotten. */
  carry(from: Toybox, was: readonly number[]): void {
    was.forEach((w, i) => {
      const h = from.had.get(w);
      if (h) this.had.set(i, h);
    });
  }

  /** This player has touched one, and it is on now, or off. */
  touched(i: number, on: boolean, now: number): void {
    const n = Math.min(ROOM_TOYS.touches, (this.had.get(i)?.n ?? 0) + 1);
    this.had.set(i, { n, on, at: now });
  }

  /** What to tell the others: what was touched a moment ago, or (somebody has just come in) all of it. */
  say(now: number, all: boolean): RoomToys | null {
    const list = [...this.had]
      .filter(([, h]) => all || now - h.at < AGAIN)
      .sort((a, b) => b[1].at - a[1].at)
      .slice(0, ROOM_TOYS.most);
    if (!list.length) return null;
    const out = list.map(([i, h]) => [this.number[i]!, h.n, this.going(i, h, now) ? 1 : 0]);
    for (const [i, h] of list)
      if (this.since[i]! >= 0 && out.length < ROOM_TOYS.most && now - h.at > LATE && this.going(i, h, now))
        out.push([this.since[i]!, Math.round((now - h.at) / 100), 1]);
    return out.flat();
  }

  /** (What goes for a while and stops by itself is told of as going only while it is.) */
  private going(i: number, h: Had, now: number): boolean {
    const t = this.toys[i]!;
    return h.on && (t.kind !== 'once' || now - h.at < t.secs * 1000);
  }

  /**
   * Somebody else's word: which of the things here are to be set on or off for it, and how long ago that was (s). The one
   * they touched last comes last (`say` begins with it).
   */
  hear(y: RoomToys, now: number): Heard[] {
    const out: Heard[] = [];
    for (let k = y.length - 3; k >= 0; k -= 3) {
      // (Not in here: their room is furnished a little otherwise.)
      const i = this.number.indexOf(y[k]!);
      if (i < 0) continue;
      const [n, on] = [y[k + 1]!, y[k + 2] === 1];
      const mine = this.had.get(i);
      const { kind, secs } = this.toys[i]!;
      const once = kind === 'once';
      const ago = once && on ? this.ago(i, y) : 0;
      // (Two who press at once have pressed once; where that wasn't quite the same moment, the first of them began it.)
      const before = once && on && n === mine?.n && ago - (now - mine.at) / 1000 > SLIP;
      if (!before && (n < (mine?.n ?? 0) || (n === mine?.n && (once || on === mine.on || !on)))) continue;
      this.had.set(i, { n, on, at: now - ago * 1000 });
      // (Over already when we came in: that it was touched is all there is to know.)
      if ((on && ago < secs) || !once) out.push({ i, on, ago });
    }
    return out;
  }

  /** How long a thing that stops by itself has been going, by this word (s; 0 if it doesn't say). */
  private ago(i: number, y: RoomToys): number {
    if (this.since[i]! < 0) return 0;
    for (let k = 0; k + 2 < y.length; k += 3) if (y[k] === this.since[i]) return y[k + 1]! / 10;
    return 0;
  }
}

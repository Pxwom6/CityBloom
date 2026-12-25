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

/** How long what was touched is said again with every word (ms), for a word that was lost. */
const AGAIN = 4000;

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

  constructor(private readonly toys: readonly Pick<Toy, 'name' | 'box' | 'kind' | 'secs'>[]) {
    this.number = toyNumbers(toys);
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
    return list.flatMap(([i, h]) => [this.number[i]!, h.n, this.going(i, h, now) ? 1 : 0]);
  }

  /** (What goes for a while and stops by itself is told of as going only while it is.) */
  private going(i: number, h: Had, now: number): boolean {
    const t = this.toys[i]!;
    return h.on && (t.kind !== 'once' || now - h.at < t.secs * 1000);
  }

  /** Somebody else's word: which of the things here are to be set on or off for it. */
  hear(y: RoomToys, now: number): { i: number; on: boolean }[] {
    const out: { i: number; on: boolean }[] = [];
    for (let k = 0; k + 2 < y.length; k += 3) {
      // (Not in here: their room is furnished a little otherwise.)
      const i = this.number.indexOf(y[k]!);
      if (i < 0) continue;
      const [n, on] = [y[k + 1]!, y[k + 2] === 1];
      const mine = this.had.get(i);
      const once = this.toys[i]!.kind === 'once';
      if (n < (mine?.n ?? 0) || (n === mine?.n && (once || on === mine.on || !on))) continue;
      this.had.set(i, { n, on, at: now });
      // (Over already when we came in: that it was touched is all there is to know.)
      if (on || !once) out.push({ i, on });
    }
    return out;
  }
}

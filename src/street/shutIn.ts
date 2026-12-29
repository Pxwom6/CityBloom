import { Around, clearSpot } from './body';
import type { Place, Standing } from './place';

/**
 * Is somebody on foot shut in by what stands round them? Nobody walks into such a place, but it can go up round them:
 * the house on whose building site they stand, a friend's ride, a pen of the zoo. Told by walking: from where they are
 * to every place they could get to, a few hundred steps a frame, until one of them is out of it or there are no more.
 */

/** Something somebody may stand in. */
export interface Holder {
  standing: Standing;
  /** One is out of it so far from where one was (m); else beyond its box. (A park's hedge is as long as the park.) */
  far?: number;
}

/** A step of the search (m), half as wide as a gap must be, and the highest step taken without a jump (`WALK.step`). */
const STEP = 0.4;
const GAP = 0.24;
const UP = 0.5;
/** Steps looked at in a frame; and after so many it is no place to be shut in at all. */
const AT_ONCE = 700;
const MOST = 40_000;
/** How far they may be set down from where they were (m), and how clear of everything. */
const AWAY = 60;
const CLEAR = 0.5;
/** They aren't set down on the site of anything, but for what is longer than this (m): a coaster goes round half a park. */
const LONG = 36;

const WAYS = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
  const a = (k * Math.PI) / 4;
  return [Math.round(Math.cos(a)), Math.round(Math.sin(a))] as const;
});

export interface Spot3 {
  x: number;
  y: number;
  z: number;
}

/** One such search. */
export class ShutIn {
  /** Where they could get to, all of it shut in: no use setting them down there. */
  private readonly shut = new Set<number>();
  private todo: Spot3[] = [];
  private from: Spot3;
  /** (The steps are counted from here: counted from the city's corner, one lay on the edge between two as often as not.) */
  private readonly first: Spot3;
  private seen = 0;
  private readonly around = new Around();
  /** True: they can walk away. False: they can't. */
  private free: boolean | null = null;

  constructor(
    private readonly place: Place,
    private readonly holders: readonly Holder[],
    at: Spot3,
  ) {
    this.from = this.first = { x: at.x, y: at.y, z: at.z };
    this.todo.push(this.from);
    this.shut.add(this.key(at.x, at.z));
  }

  /** On with it: null, not known yet; else whether they can get away. */
  look(most = AT_ONCE): boolean | null {
    for (let k = 0; k < most && this.free === null; k++) {
      const at = this.todo.pop();
      if (!at) this.free = false;
      else if (this.out(at.x, at.z) || ++this.seen > MOST) this.free = true;
      else this.on(at);
    }
    return this.free;
  }

  /** The nearest place to be set down at, from where they can walk away. (Only once `look` has said they can't.) */
  beside(): Spot3 | null {
    const { x, y, z } = this.from;
    for (let r = STEP; r < AWAY; r += STEP) {
      const n = Math.ceil((Math.PI * 2 * r) / STEP);
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
        if (this.shut.has(this.key(px, pz)) || this.taken(px, pz)) continue;
        const spot = clearSpot(this.place, px, pz, y + 1.5, CLEAR, 0);
        if (spot && this.away(spot)) return spot;
      }
    }
    return null;
  }

  private taken(x: number, z: number): boolean {
    return this.holders.some(({ standing: s, far }) => {
      return !far && Math.max(s.x1 - s.x0, s.z1 - s.z0) < LONG && s.reaches(x, z, CLEAR);
    });
  }

  /** The same question of another place. */
  private away(at: Spot3): boolean {
    this.from = at;
    this.todo = [at];
    this.free = null;
    this.seen = 0;
    this.shut.add(this.key(at.x, at.z));
    return !!this.look(Infinity);
  }

  private key(x: number, z: number): number {
    const { first } = this;
    return Math.round((x - first.x) / STEP) * 65_536 + Math.round((z - first.z) / STEP);
  }

  private out(x: number, z: number): boolean {
    const gone = Math.hypot(x - this.from.x, z - this.from.z);
    return this.holders.every((h) => gone >= (h.far ?? Infinity) || !h.standing.reaches(x, z, 0));
  }

  private on(at: Spot3): void {
    const { around, place, shut, from } = this;
    around.gather(place, at.x, at.z, STEP * 1.5 + GAP, at.y + UP, at.y + 1.5);
    // (The way they have gone so far comes off the pile first: over open ground they are soon away.)
    const [ox, oz] = [at.x - from.x, at.z - from.z];
    const ways = [...WAYS].sort((a, b) => a[0] * ox + a[1] * oz - (b[0] * ox + b[1] * oz));
    for (const [dx, dz] of ways) {
      const [x, z] = [at.x + dx * STEP, at.z + dz * STEP];
      const key = this.key(x, z);
      if (shut.has(key)) continue;
      if (around.clearance(x, z, GAP) < GAP || around.between(at.x, at.z, x, z)) continue;
      const y = place.floor(x, z, at.y + UP);
      if (y === null) continue;
      shut.add(key);
      this.todo.push({ x, y, z });
    }
  }
}

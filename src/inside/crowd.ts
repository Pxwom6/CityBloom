import { blocked, floorUnder, offTheEdge, spotKey, WALKER, type RoomGround } from './ground';
import { personKey } from '../client/peopleWho';
import { mealtimeAt, placeAll, spotsOf, type Guest, type InRoom } from './who';

/**
 * The people of a room as its hours go by. Nobody appears or vanishes: whoever comes home comes in by the door,
 * whoever goes to work goes out by it, and at bedtime they walk round the furniture to their beds.
 */

const CELL = 0.15;
/** Metres a second: they are at home, and in no hurry. */
const PACE = 1.35;
/** How near they must come to a chair or a bed to be in it: past one other chair, at a table in a corner. */
const NEAR = 1.75;
const BESIDE = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** The way from one spot to another, round the furniture: the floor's squares, breadth first. Null: there is none. */
export function wayTo(
  g: Pick<RoomGround, 'walls' | 'solids' | 'steps'>,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  /** How wide whoever goes there is (m). */
  r = WALKER.r - 0.07,
  /** How near it they must come (m). */
  near = NEAR,
): [number, number, number][] | null {
  type Square = [i: number, j: number, y: number];
  /** How far a square is from a spot (squared), a step up or down counting half. */
  const off = ([i, j, y]: Square, to: readonly [number, number, number]) =>
    (i * CELL - to[0]) ** 2 + (j * CELL - to[2]) ** 2 + (y - to[1]) ** 2 * 0.5;
  // Where they get up from: the free squares about it, the nearest first.
  const starts: Square[] = [];
  const [i0, j0] = [Math.round(from[0] / CELL), Math.round(from[2] / CELL)];
  for (let i = i0 - 9; i <= i0 + 9; i++)
    for (let j = j0 - 9; j <= j0 + 9; j++) {
      const h = floorUnder(g, i * CELL, j * CELL, Math.max(0, from[1] - 0.2));
      if (!blocked(g, i * CELL, j * CELL, h, r)) starts.push([i, j, h]);
    }
  starts.sort((a, b) => off(a, from) - off(b, from));
  // From there over the floor, to the square nearest where they are going that there is a way to. (The very nearest
  // may be a gap between a bed and the wall; and so may the first they get up to: then from the next that isn't.)
  const seen = new Set<number>();
  const way: [number, number, number][] = [];
  for (const start of starts) {
    if (seen.has(spotKey(...start))) continue;
    seen.add(spotKey(...start));
    const cells: Square[] = [start];
    const back = [-1];
    let [found, least] = [0, off(start, to)];
    for (let n = 0; n < cells.length; n++) {
      const [i, j, y] = cells[n]!;
      for (const [di, dj] of BESIDE) {
        const [x, z] = [(i + di) * CELL, (j + dj) * CELL];
        const h = floorUnder(g, x, z, y);
        const k = spotKey(i + di, j + dj, h);
        if (seen.has(k) || blocked(g, x, z, h, r)) continue;
        seen.add(k);
        const next: Square = [i + di, j + dj, h];
        const d = off(next, to);
        if (d < least) [found, least] = [cells.length, d];
        cells.push(next);
        back.push(n);
      }
    }
    if (least > near * near) continue;
    for (let n = found; n >= 0; n = back[n]!)
      way.push([cells[n]![0] * CELL, cells[n]![2], cells[n]![1] * CELL]);
    break;
  }
  if (!way.length) return null;
  way.reverse();
  // Corners cut: each point is the middle of its neighbours, so nobody walks in steps like a rook.
  const out = way.map((q, n): [number, number, number] => {
    const [lo, hi] = [way[Math.max(0, n - 3)]!, way[Math.min(way.length - 1, n + 3)]!];
    const [x, z] = [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2];
    // (Not on a stair, which is gone up tread by tread, nor a corner with a chair in it.)
    if (lo[1] !== q[1] || hi[1] !== q[1]) {
      const [x, z] = offTheEdge(g, ...q);
      return blocked(g, x, z, q[1], r) ? q : [x, q[1], z];
    }
    return blocked(g, x, z, q[1], 0.1) ? q : [x, q[1], z];
  });
  const level = (n: number) => out[n - 1]?.[1] === out[n]![1] && out[n]![1] === out[n + 1]?.[1];
  return out.filter((_, n) => n % 2 === 0 || !level(n));
}

interface One {
  now: InRoom;
  /** On the way: the points left, and where they will be (null: gone). */
  way: [number, number, number][];
  then: InRoom | null;
  /** Seconds they have stood where they are, if they are on a round. */
  stood?: number;
}

/** How long whoever is on their round stands in one place (s). */
const ROUND = 6;

export class Crowd {
  private all: One[] = [];
  /** Where a round goes by: worked out once, for whoever is first on one. */
  private round: ReturnType<typeof spotsOf> | null = null;

  constructor(
    private readonly ground: RoomGround,
    cast: readonly InRoom[],
    /** Less motion: people are simply where they are next. */
    private readonly calm = false,
  ) {
    this.all = cast.map((c) => ({ now: { ...c, at: [...c.at] }, way: [], then: null }));
  }

  get shown(): InRoom[] {
    return this.all.map((o) => o.now);
  }

  /** Another hour: who is in now. Whoever does what they did stays where they are. */
  update(guests: readonly Guest[], before: number, hour: number, roll: number): void {
    const left = new Map(this.all.filter((o) => o.then || !o.way.length).map((o) => [o.now.key, o]));
    const moved: Guest[] = [];
    const taken = new Set<string>();
    const spot = (p: { at: readonly number[] }) => p.at.map((v) => v.toFixed(2)).join();
    const meal = mealtimeAt(before) !== mealtimeAt(hour);
    for (const g of guests) {
      const o = left.get(personKey(g.person.id));
      const same =
        o &&
        o.now.guest.as === g.as &&
        !!o.now.guest.asleep === !!g.asleep &&
        !(g.as === 'home' && meal && !g.asleep);
      if (!same) {
        moved.push(g);
        continue;
      }
      left.delete(o.now.key);
      o.now.guest = g;
      if (o.then) o.then.guest = g;
      taken.add(spot(o.then ?? o.now));
    }
    const free = { ...this.ground, places: this.ground.places.filter((p) => !taken.has(spot(p))) };
    for (const next of placeAll(free, moved, hour, roll)) {
      const o = left.get(next.key);
      if (o) {
        left.delete(next.key);
        this.send(o, next);
        continue;
      }
      const { x, z } = this.ground.door;
      const fresh: One = {
        now: { ...next, at: [x * 0.98, 0, z * 0.98], face: 180, pose: 'stand' },
        way: [],
        then: next,
      };
      this.all.push(fresh);
      this.send(fresh, next);
    }
    // Those who are off: out by the door.
    for (const o of left.values()) this.send(o, null);
  }

  private send(o: One, to: InRoom | null): void {
    const { door, start } = this.ground;
    const end: [number, number, number] = to ? [to.at[0], to.at[1], to.at[2]] : [start.x, 0, start.z];
    const way = this.calm ? null : wayTo(this.ground, o.now.at, end);
    if (!way) {
      // (No way round, or no walking: there they are.)
      if (to) Object.assign(o, { now: { ...to, at: [...to.at] }, way: [], then: null });
      else this.all = this.all.filter((x) => x !== o);
      return;
    }
    if (!to) way.push([door.x, 0, door.z]);
    o.way = way;
    o.then = to;
    o.now.pose = 'stand';
  }

  /** A night guard, or whoever is mopping: a while in one place, then on to the next. */
  private goRound(o: One, dt: number): void {
    const { guest } = o.now;
    if (guest.as !== 'night' || guest.asleep || this.calm) return;
    o.stood = (o.stood ?? 0) + dt;
    if (o.stood < ROUND) return;
    o.stood = 0;
    this.round ??= spotsOf(this.ground, o.now.key.length + 11);
    const next = this.round.next(this.shown);
    if (next) this.send(o, { ...o.now, at: next.at, face: next.face, pose: 'stand', walk: 0 });
  }

  /** `dt` seconds on. */
  step(dt: number): void {
    const gone = new Set<One>();
    for (const o of this.all) {
      if (!o.way.length) {
        this.goRound(o, dt);
        continue;
      }
      let go = PACE * dt;
      const { now } = o;
      while (go > 0 && o.way.length) {
        const [x, y, z] = o.way[0]!;
        const [dx, dz] = [x - now.at[0], z - now.at[2]];
        const d = Math.hypot(dx, dz);
        if (d <= go) {
          now.at = [x, y, z];
          o.way.shift();
          go -= d;
          now.phase = (now.phase ?? 0) + d;
          continue;
        }
        now.at = [
          now.at[0] + (dx / d) * go,
          now.at[1] + (y - now.at[1]) * (go / d),
          now.at[2] + (dz / d) * go,
        ];
        const to = (Math.atan2(-dx, -dz) * 180) / Math.PI;
        now.face += Math.max(-12, Math.min(12, turn(now.face, to)));
        now.phase = (now.phase ?? 0) + go;
        now.pose = 'walk';
        now.walk = 1;
        go = 0;
      }
      if (o.way.length) continue;
      if (o.then) Object.assign(now, o.then, { at: [...o.then.at], walk: 0 });
      else gone.add(o);
      o.then = null;
    }
    if (gone.size) this.all = this.all.filter((o) => !gone.has(o));
  }
}

const turn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

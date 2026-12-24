import { blocked, floorUnder, WALKER, type RoomGround } from './ground';
import { personKey } from '../client/peopleWho';
import { mealtimeAt, placeAll, type Guest, type InRoom } from './who';

/**
 * The people of a room as its hours go by. Nobody appears or vanishes: whoever comes home comes in by the door,
 * whoever goes to work goes out by it, and at bedtime they walk round the furniture to their beds.
 */

const CELL = 0.15;
/** Metres a second: they are at home, and in no hurry. */
const PACE = 1.35;

/** The way from one spot to another, round the furniture: the floor's squares, breadth first. Null: there is none. */
export function wayTo(
  g: Pick<RoomGround, 'walls' | 'solids' | 'steps'>,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
): [number, number, number][] | null {
  const r = WALKER.r - 0.07;
  /** The free square nearest a spot: next to a chair, for somebody on it. */
  const near = ([x, y, z]: readonly [number, number, number]): [number, number, number] | null => {
    let best: [number, number, number] | null = null;
    let least = Infinity;
    const [i0, j0] = [Math.round(x / CELL), Math.round(z / CELL)];
    for (let i = -9; i <= 9; i++)
      for (let j = -9; j <= 9; j++) {
        const [a, b] = [(i0 + i) * CELL, (j0 + j) * CELL];
        const h = floorUnder(g, a, b, Math.max(0, y - 0.2));
        const d = (a - x) ** 2 + (b - z) ** 2 + (h - y) ** 2 * 0.5;
        if (d < least && !blocked(g, a, b, h, r)) [best, least] = [[i0 + i, j0 + j, h], d];
      }
    return best;
  };
  const [a, b] = [near(from), near(to)];
  if (!a || !b) return null;
  const key = (i: number, j: number, h: number) =>
    ((i + 200) * 1000 + j + 200) * 8 + Math.min(7, Math.round(h / 0.9));
  const back = new Map<number, number>();
  const cells: [number, number, number][] = [a];
  back.set(key(...a), -1);
  let found = -1;
  for (let n = 0; n < cells.length && found < 0; n++) {
    const [i, j, y] = cells[n]!;
    if (i === b[0] && j === b[1] && Math.abs(y - b[2]) < 0.5) {
      found = n;
      break;
    }
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const [x, z] = [(i + di) * CELL, (j + dj) * CELL];
      const h = floorUnder(g, x, z, y);
      const k = key(i + di, j + dj, h);
      if (back.has(k) || blocked(g, x, z, h, r)) continue;
      back.set(k, n);
      cells.push([i + di, j + dj, h]);
    }
  }
  if (found < 0) return null;
  const way: [number, number, number][] = [];
  for (let n = found; n >= 0; n = back.get(key(...cells[n]!))!) {
    const [i, j, h] = cells[n]!;
    way.push([i * CELL, h, j * CELL]);
  }
  way.reverse();
  // Corners cut: each point is the middle of its neighbours, so nobody walks in steps like a rook.
  const out = way.map((q, n) => {
    const [lo, hi] = [way[Math.max(0, n - 3)]!, way[Math.min(way.length - 1, n + 3)]!];
    return [(lo[0] + hi[0]) / 2, q[1], (lo[2] + hi[2]) / 2] as [number, number, number];
  });
  return out.filter((_, n) => n % 2 === 0 || n === out.length - 1);
}

interface One {
  now: InRoom;
  /** On the way: the points left, and where they will be (null: gone). */
  way: [number, number, number][];
  then: InRoom | null;
}

export class Crowd {
  private all: One[] = [];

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

  /** `dt` seconds on. */
  step(dt: number): void {
    const gone = new Set<One>();
    for (const o of this.all) {
      if (!o.way.length) continue;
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

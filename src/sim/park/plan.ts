import {
  PARK,
  PARK_GATE,
  PARK_THING,
  type CoasterLookId,
  type ParkInfo,
  type ParkKind,
} from '../../data/park';
import { DMath } from '../dmath';
import type { ORect, Vec2 } from '../geom';
import { readyRing, type Coaster, type Ring } from './ring';

/**
 * How a theme park is laid out (docs/plans/theme-park.md): plain sums over its field, its paths and what stands in it,
 * so the city and the page that is placing something say the same.
 *
 * A park has a frame of its own: `u` metres along its road, from the middle of the gate, and `v` metres back from the
 * road. Everything in it stands square to that, on squares of 4 m; the field is made of squares of 16 m.
 */

/** The field's window: this many 16 m squares along the road (half to each side) and back from it. */
export const LAND = 32;
export const LAND_SIZE = LAND * LAND;
export const LAND_M = 16;
/** The same window in the 4 m squares of paths and sites. */
export const FINE = LAND * 4;
export const FINE_SIZE = FINE * FINE;
export const FINE_M = 4;

/** The square `i` along (−16 to 15) and `j` back (0 to 31), or −1 beyond the window. */
export const landKey = (i: number, j: number): number =>
  i < -LAND / 2 || i >= LAND / 2 || j < 0 || j >= LAND ? -1 : i + LAND / 2 + j * LAND;
export const landAt = (k: number): [i: number, j: number] => [(k % LAND) - LAND / 2, Math.floor(k / LAND)];
export const fineKey = (a: number, b: number): number =>
  a < -FINE / 2 || a >= FINE / 2 || b < 0 || b >= FINE ? -1 : a + FINE / 2 + b * FINE;
export const fineAt = (k: number): [a: number, b: number] => [(k % FINE) - FINE / 2, Math.floor(k / FINE)];
/** The 16 m square a 4 m one is part of. */
export const landOf = (k: number): number => {
  const [a, b] = fineAt(k);
  return landKey(Math.floor(a / 4), Math.floor(b / 4));
};
export const fineOf = (u: number, v: number): number =>
  fineKey(Math.floor(u / FINE_M), Math.floor(v / FINE_M));
export const middleOf = (k: number): Vec2 => {
  const [a, b] = fineAt(k);
  return { x: (a + 0.5) * FINE_M, z: (b + 0.5) * FINE_M };
};

/** Where a park is: the middle of its gate at the road's edge, and the way its road runs there. */
export interface ParkFrame {
  x: number;
  z: number;
  angle: number;
}
export function toWorld(f: ParkFrame, u: number, v: number): Vec2 {
  const [c, s] = [DMath.cos(f.angle), DMath.sin(f.angle)];
  return { x: f.x + u * c - v * s, z: f.z + u * s + v * c };
}
/** `x` is `u`, `z` is `v`. */
export function toPark(f: ParkFrame, x: number, z: number): Vec2 {
  const [c, s] = [DMath.cos(f.angle), DMath.sin(f.angle)];
  const [dx, dz] = [x - f.x, z - f.z];
  return { x: dx * c + dz * s, z: dz * c - dx * s };
}

export type Turn = 0 | 1 | 2 | 3;

/** Something in the park: its gate, a ride, a stall, a bench, a coaster. */
export interface ParkThing {
  id: number;
  kind: ParkKind | 'gate' | 'coaster';
  /** The middle of its site, in the park's own metres, and how many quarter turns it is turned by. */
  u: number;
  v: number;
  turn: Turn;
  /** How high its ground is, and what it cost, and when it was put up. */
  y: number;
  cost: number;
  born: number;
  /** The gate: where the park is, what a ticket costs, whether it is open, and its name by number. */
  at?: ParkFrame;
  price?: number;
  open?: boolean;
  name?: number;
  /** A coaster: its ring and everything that follows from it, its colours, its name by number, and how often it was changed. */
  ring?: Ring;
  look?: CoasterLookId;
  called?: [number, number];
  rev?: number;
  w?: number;
  d?: number;
  fun?: number;
  upkeep?: number;
  /** Tenths of a point. */
  score?: number;
}

/** What a park is made of, in the sim's state and in the page's copy alike. */
export interface ParkLayout {
  things: ReadonlyMap<number, ParkThing>;
  /** A byte a square: 1 where it is the park's. */
  land: Uint8Array;
  paths: Uint8Array;
}

export function gateOf(p: Pick<ParkLayout, 'things'> | null | undefined): ParkThing | null {
  if (p) for (const t of p.things.values()) if (t.kind === 'gate') return t;
  return null;
}
export const frameOf = (p: Pick<ParkLayout, 'things'> | null | undefined): ParkFrame | null =>
  gateOf(p)?.at ?? null;

export const infoOf = (t: Pick<ParkThing, 'kind'>): ParkInfo | null => PARK_THING.get(t.kind) ?? null;
export const nameOf = (t: Pick<ParkThing, 'kind'>): string =>
  t.kind === 'coaster' ? 'Coaster' : t.kind === 'gate' ? 'Park gate' : infoOf(t)!.name;

/** A thing's site, its front to the south, before it is turned. */
export function siteOf(t: Pick<ParkThing, 'kind' | 'w' | 'd'>): [w: number, d: number] {
  if (t.kind === 'gate') return [PARK_GATE.w, PARK_GATE.d];
  if (t.kind === 'coaster') return [t.w ?? 40, t.d ?? 40];
  const i = infoOf(t)!;
  return [i.w, i.d];
}
const topOf = (t: Pick<ParkThing, 'kind'>): number =>
  t.kind === 'gate' ? PARK_GATE.top : (infoOf(t)?.top ?? 0);

export type Placed = Pick<ParkThing, 'kind' | 'u' | 'v' | 'turn' | 'w' | 'd'>;

/** Its site in the park's metres, turned. */
export function boxOf(t: Placed): { u0: number; u1: number; v0: number; v1: number } {
  const [w, d] = siteOf(t);
  const [hu, hv] = t.turn % 2 ? [d / 2, w / 2] : [w / 2, d / 2];
  return { u0: t.u - hu, u1: t.u + hu, v0: t.v - hv, v1: t.v + hv };
}
/** A point of a thing's own (its front to −z) in the park's metres. */
export function spin(t: Pick<ParkThing, 'u' | 'v' | 'turn'>, x: number, z: number): Vec2 {
  const [a, b] = t.turn === 0 ? [x, z] : t.turn === 1 ? [-z, x] : t.turn === 2 ? [-x, -z] : [z, -x];
  return { x: t.u + a, z: t.v + b };
}
/** Its site in the world. */
export function rectOf(f: ParkFrame, t: Placed): ORect {
  const [w, d] = siteOf(t);
  const at = toWorld(f, t.u, t.v);
  return { ...at, hw: w / 2, hd: d / 2, angle: f.angle + (t.turn * Math.PI) / 2 };
}
/** The nearest place on the grid for a thing with its middle about here. */
export function snapTo(t: Pick<ParkThing, 'kind' | 'turn' | 'w' | 'd'>, u: number, v: number): Vec2 {
  const [w, d] = siteOf(t);
  const [hu, hv] = t.turn % 2 ? [d / 2, w / 2] : [w / 2, d / 2];
  return {
    x: Math.round((u - hu) / FINE_M) * FINE_M + hu,
    z: Math.round((v - hv) / FINE_M) * FINE_M + hv,
  };
}
/** The 4 m squares of a box. */
export function squaresOf(b: { u0: number; u1: number; v0: number; v1: number }): number[] {
  const out: number[] = [];
  for (let j = Math.round(b.v0 / FINE_M); j < Math.round(b.v1 / FINE_M); j++)
    for (let i = Math.round(b.u0 / FINE_M); i < Math.round(b.u1 / FINE_M); i++) out.push(fineKey(i, j));
  return out;
}

// ---------------------------------------------------------------- coasters

const laid = new WeakMap<Ring, Coaster>();
/** A ring's track and all that is known of it, worked out once. */
export function coasterOf(ring: Ring): Coaster {
  let c = laid.get(ring);
  if (!c) laid.set(ring, (c = readyRing(ring)));
  return c;
}

/** How a coaster passes over the park's squares: the lowest and highest its cars and people are over each (m). */
export type Passage = ReadonlyMap<number, [low: number, high: number]>;
const passages = new WeakMap<Ring, { key: string; over: Passage }>();
/** How wide a train is with its people's elbows, and the station with its steps (m from the rails). */
const WIDE = 1.6;
const STATION = 5.2;

export function passageOf(t: Pick<ParkThing, 'u' | 'v' | 'turn' | 'ring'>): Passage {
  const ring = t.ring!;
  const key = `${t.u},${t.v},${t.turn}`;
  const had = passages.get(ring);
  if (had?.key === key) return had.over;
  const { track } = coasterOf(ring);
  const over = new Map<number, [number, number]>();
  for (let i = 0; i < track.n; i++) {
    const p = spin(t, track.at[i * 3]!, track.at[i * 3 + 2]!);
    const y = track.at[i * 3 + 1]!;
    const wide = track.plan.pieces[track.piece[i]!]?.p === 'station' ? STATION : WIDE;
    for (let b = Math.floor((p.z - wide) / FINE_M); b * FINE_M < p.z + wide; b++)
      for (let a = Math.floor((p.x - wide) / FINE_M); a * FINE_M < p.x + wide; a++) {
        const k = fineKey(a, b);
        const was = over.get(k);
        if (!was) over.set(k, [y, y]);
        else [was[0], was[1]] = [Math.min(was[0], y), Math.max(was[1], y)];
      }
  }
  passages.set(ring, { key, over });
  return over;
}

/** A tree reaches this high into a coaster (m); one that goes over higher may have a wood under it. */
const TREES = 9;

/** The 4 m squares no tree may be drawn in: paths, rides, and wherever a coaster comes by low, with its elbows. */
export function treeless(park: ParkLayout): Set<number> {
  const out = new Set<number>();
  park.paths.forEach((on, k) => on && out.add(k));
  for (const t of park.things.values()) {
    if (t.kind === 'coaster') {
      for (const [k, [low]] of passageOf(t)) {
        if (low > TREES) continue;
        const [a, b] = fineAt(k);
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.add(fineKey(a + i, b + j));
      }
      continue;
    }
    const [w, d] = siteOf(t);
    const [hw, hd] = t.turn % 2 ? [d / 2, w / 2] : [w / 2, d / 2];
    for (let b = Math.floor((t.v - hd) / FINE_M); b * FINE_M < t.v + hd; b++)
      for (let a = Math.floor((t.u - hw) / FINE_M); a * FINE_M < t.u + hw; a++) out.add(fineKey(a, b));
  }
  out.delete(-1);
  return out;
}

/** The least room a coaster of this ring takes, about its middle: whole squares, an even number of them. */
export function siteOfRing(ring: Ring): { w: number; d: number } {
  const { track } = coasterOf(ring);
  const far = (axis: 0 | 2) => {
    let most = 0;
    for (let i = 0; i < track.n; i++) most = Math.max(most, Math.abs(track.at[i * 3 + axis]!));
    return Math.ceil((most + WIDE) / FINE_M) * FINE_M * 2;
  };
  return { w: far(0), d: far(2) };
}

/** What a ring costs to build, costs a month and is worth to the park. */
export function billOf(ring: Ring): { cost: number; upkeep: number; fun: number; score: number } {
  const { track, thrill } = coasterOf(ring);
  const { base, metre, high, over, upkeep, fun, point } = PARK.coaster;
  let up = 0;
  let n = 0;
  for (let i = 0; i < track.n; i++) {
    up += Math.max(0, track.at[i * 3 + 1]!);
    n++;
  }
  const loops = track.plan.pieces.filter((p) => p.p === 'loop' || p.p === 'corkscrew').length;
  const cost =
    Math.round((base + track.length * (metre + (high * up) / Math.max(1, n)) + loops * over) / 500) * 500;
  const score = Math.round(thrill.score * 10);
  return {
    cost,
    upkeep: Math.round(cost * upkeep),
    fun: Math.round(fun + (point * score) / 10),
    score,
  };
}

// ---------------------------------------------------------------- where things may stand

/** What stands on each 4 m square, by id (coasters aside: people walk under those). */
export function standing(p: ParkLayout, but = -1): Map<number, ParkThing> {
  const out = new Map<number, ParkThing>();
  for (const t of p.things.values())
    if (t.id !== but && t.kind !== 'coaster') for (const k of squaresOf(boxOf(t))) out.set(k, t);
  return out;
}

const HEAD = 2.6;
/** Is there room under a coaster here for something so high? */
const under = (way: Passage, k: number, top: number) => {
  const w = way.get(k);
  return !w || w[0] - 0.6 >= top;
};

/** The squares in front of the gate, inside: nothing may stand in the way of the way in. */
const wayIn = (k: number): boolean => {
  const [a, b] = fineAt(k);
  return b >= 1 && b < 3 && a >= -2 && a < 2;
};

/** Why something can't stand there, in plain words, or null where it can. */
export function whyNot(p: ParkLayout, t: Placed & Pick<ParkThing, 'ring'>, but = -1): string | null {
  const others = standing(p, but);
  const coasters = [...p.things.values()].filter((o) => o.kind === 'coaster' && o.id !== but);
  const mine = (k: number) => k >= 0 && p.land[landOf(k)] === 1;
  if (t.kind === 'coaster') {
    const way = passageOf(t as ParkThing);
    let blocked: string | null = null;
    for (const [k, [low, high]] of way) {
      if (!mine(k)) return 'It goes out over the fence: move it, or make the park bigger';
      const o = others.get(k);
      if (o && low - 0.6 < topOf(o)) blocked ??= `It would run into the ${nameOf(o).toLowerCase()}`;
      if (wayIn(k) && low < HEAD + 2) blocked ??= 'Leave the way in free';
      for (const c of coasters) {
        const w = passageOf(c).get(k);
        if (w && low < w[1] + 3.2 && w[0] < high + 3.2) blocked ??= 'It would run into the other coaster';
      }
    }
    return blocked;
  }
  for (const k of squaresOf(boxOf(t))) {
    if (!mine(k)) return 'Inside the fence, please: move it, or make the park bigger';
    const o = others.get(k);
    if (o) return `The ${nameOf(o).toLowerCase()} is there already`;
    if (wayIn(k)) return 'Leave the way in free';
    for (const c of coasters) if (!under(passageOf(c), k, topOf(t))) return 'The coaster comes past here';
  }
  return null;
}

/** May a path be laid on this square? Under a coaster it may, where that is high enough to walk below. */
export function pathFits(p: ParkLayout, k: number, others = standing(p)): boolean {
  if (k < 0 || p.land[landOf(k)] !== 1 || others.has(k)) return false;
  for (const c of p.things.values()) if (c.kind === 'coaster' && !under(passageOf(c), k, HEAD)) return false;
  return true;
}

// ---------------------------------------------------------------- the ways through it

const AROUND = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [1, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
] as const;

/** Every square of path that can be walked to from the gate (a gap of a stride is no gap). */
export function reachedPaths(p: Pick<ParkLayout, 'paths'>): Uint8Array {
  const out = new Uint8Array(FINE_SIZE);
  const line: number[] = [];
  const take = (a: number, b: number) => {
    const k = fineKey(a, b);
    if (k < 0 || out[k] || !p.paths[k]) return;
    out[k] = 1;
    line.push(k);
  };
  for (let b = 0; b < 3; b++) for (let a = -3; a < 3; a++) take(a, b);
  for (let n = 0; n < line.length; n++) {
    const [a, b] = fineAt(line[n]!);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) take(a + i, b + j);
  }
  return out;
}

/** The squares people get on from: round its site, or beside a coaster's station; the best first. */
export function doors(t: Placed & Pick<ParkThing, 'ring'>): number[] {
  if (t.kind === 'coaster') {
    const { track } = coasterOf(t.ring!);
    const first = track.plan.pieces.findIndex((q) => q.p === 'station');
    const i = Math.floor(((track.first[first] ?? 0) + (track.first[first + 1] ?? 0)) / 2);
    const [x, z] = [track.at[i * 3]!, track.at[i * 3 + 2]!];
    const [wx, wz] = [track.way[i * 3]!, track.way[i * 3 + 2]!];
    return [1, -1].flatMap((side) =>
      [0, 6, -6].map((along) => {
        const q = spin(
          t,
          x + wx * along + wz * side * (STATION + 2),
          z + wz * along - wx * side * (STATION + 2),
        );
        return fineOf(q.x, q.z);
      }),
    );
  }
  const b = boxOf(t);
  const [a0, a1, b0, b1] = [b.u0, b.u1, b.v0, b.v1].map((m) => Math.round(m / FINE_M)) as [
    number,
    number,
    number,
    number,
  ];
  const mid = (lo: number, hi: number) => {
    const at = Array.from({ length: hi - lo }, (_, i) => lo + i);
    const m = (lo + hi - 1) / 2;
    return at.sort((x, y) => Math.abs(x - m) - Math.abs(y - m) || x - y);
  };
  const sides = [
    mid(a0, a1).map((a) => fineKey(a, b0 - 1)),
    mid(b0, b1).map((q) => fineKey(a1, q)),
    mid(a0, a1).map((a) => fineKey(a, b1)),
    mid(b0, b1).map((q) => fineKey(a0 - 1, q)),
  ];
  // Its front first, and then round it.
  return [0, 1, 3, 2].flatMap((n) => sides[(n + t.turn) % 4]!);
}

/** Can its guests find it: is there a path they can walk to by its door, or the gate itself? */
export function isJoined(
  t: Placed & Pick<ParkThing, 'ring'>,
  reached: Uint8Array,
  most: number = PARK.joins - 1,
): boolean {
  for (const k of doors(t)) {
    if (k < 0) continue;
    const [a, b] = fineAt(k);
    if (Math.abs(a + 0.5) <= 2 + most && b <= 1 + most) return true;
    for (let j = -most; j <= most; j++)
      for (let i = -most; i <= most; i++) {
        const q = fineKey(a + i, b + j);
        if (q >= 0 && reached[q]) return true;
      }
  }
  return false;
}

/** As far as a path is laid by itself to something new (squares). */
const WAY = 48;

/**
 * The path that would be laid from a new thing's door to the nearest path there is, by itself: nobody has to learn what
 * an entrance is. Empty where one goes past already, or where there is no way.
 */
export function wayTo(p: ParkLayout, t: ParkThing, reached = reachedPaths(p)): number[] {
  const others = standing(p);
  const free = (k: number) => k >= 0 && (p.paths[k] === 1 || pathFits(p, k, others));
  const from = new Map<number, number>();
  const start = doors(t).filter((k) => free(k));
  let line: number[] = [];
  for (const k of start) {
    if (reached[k]) return [];
    if (from.has(k)) continue;
    from.set(k, -1);
    line.push(k);
  }
  for (let n = 0; n < WAY && line.length; n++) {
    const next: number[] = [];
    for (const k of line) {
      const [a, b] = fineAt(k);
      for (const [i, j] of AROUND.slice(0, 4)) {
        const q = fineKey(a + i, b + j);
        if (q < 0 || from.has(q)) continue;
        const gate = b + j === 0 && a + i >= -2 && a + i < 2;
        if (gate || reached[q]) {
          const out: number[] = [];
          for (let at = k; at >= 0; at = from.get(at)!) if (!p.paths[at]) out.push(at);
          return out.sort((x, y) => x - y);
        }
        if (!free(q)) continue;
        from.set(q, k);
        next.push(q);
      }
    }
    line = next;
  }
  return [];
}

/**
 * The paths as they are once `t` stands where it does (which may be where it stood): gone from under it, one laid to its
 * door, and a way round for whatever could be reached before and can't be now. How many squares are new, whether
 * people can get to it, and what they can't get to any more.
 */
export function pathsWith(
  p: ParkLayout,
  t: ParkThing,
): { paths: Uint8Array; laid: number[]; joined: boolean; cut: number[] } {
  const paths = p.paths.slice();
  const things = new Map(p.things);
  things.set(t.id, t);
  const next: ParkLayout = { things, land: p.land, paths };
  const others = standing(next);
  for (let k = 0; k < FINE_SIZE; k++) if (paths[k] && !pathFits(next, k, others)) paths[k] = 0;
  const laid = new Set<number>();
  const was = reachedPaths(p);
  let now = reachedPaths(next);
  const join = (o: ParkThing): boolean => {
    if (isJoined(o, now)) return true;
    for (const k of wayTo(next, o, now)) {
      paths[k] = 1;
      laid.add(k);
    }
    now = reachedPaths(next);
    return isJoined(o, now);
  };
  const joined = infoOf(t)?.what === 'bit' || join(t);
  const cut: number[] = [];
  for (const o of [...p.things.values()].sort((a, b) => a.id - b.id))
    if (o.id !== t.id && o.kind !== 'gate' && infoOf(o)?.what !== 'bit' && isJoined(o, was) && !join(o))
      cut.push(o.id);
  return { paths, laid: [...laid].filter((k) => !p.paths[k]).sort((a, b) => a - b), joined, cut };
}

/**
 * What a new park has paved: a square inside the gate where everybody stops to look at the map, and a path on from it,
 * far enough in for the first rides and not so far that a coaster has no room at the back.
 */
export function firstPath(land: Uint8Array): number[] {
  const out: number[] = [];
  for (let b = 1; b < 9; b++)
    for (let a = b < 4 ? -4 : -1; a < (b < 4 ? 4 : 1); a++) {
      const k = fineKey(a, b);
      if (land[landOf(k)] === 1) out.push(k);
      else if (a === -1 || a === 0) return out;
    }
  return out;
}

/** The squares under a finger's line, each beside the last. */
export function lineOf(points: readonly Vec2[]): number[] {
  const out = new Set<number>();
  let last: [number, number] | null = null;
  const step = (u: number, v: number) => {
    const [a, b] = [Math.floor(u / FINE_M), Math.floor(v / FINE_M)];
    if (last && a !== last[0] && b !== last[1]) out.add(fineKey(a, last[1]));
    out.add(fineKey(a, b));
    last = [a, b];
  };
  points.forEach((p, i) => {
    const q = points[i - 1];
    const n = q ? Math.ceil(DMath.hypot(p.x - q.x, p.z - q.z)) : 0;
    for (let k = 1; k < n; k++) step(q!.x + ((p.x - q!.x) * k) / n, q!.z + ((p.z - q!.z) * k) / n);
    step(p.x, p.z);
  });
  out.delete(-1);
  return [...out].sort((a, b) => a - b);
}

// ---------------------------------------------------------------- the field

/** The 16 m squares under a brush drawn along a line (the park's metres). */
export function brushOf(points: readonly Vec2[], radius: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < LAND_SIZE; k++) {
    const [i, j] = landAt(k);
    const [u, v] = [(i + 0.5) * LAND_M, (j + 0.5) * LAND_M];
    const near = points.some((p, n) => {
      const q = points[n + 1] ?? p;
      const [dx, dz] = [q.x - p.x, q.z - p.z];
      const len = dx * dx + dz * dz;
      const t = len ? Math.max(0, Math.min(1, ((u - p.x) * dx + (v - p.z) * dz) / len)) : 0;
      return DMath.hypot(u - p.x - dx * t, v - p.z - dz * t) <= radius;
    });
    if (near) out.push(k);
  }
  return out;
}

/** Those squares of a field that hang together with the one behind its gate. */
export function whole(land: Uint8Array): Set<number> {
  const start = [landKey(-1, 0), landKey(0, 0)].filter((k) => land[k]);
  const out = new Set(start);
  for (const k of out) {
    const [i, j] = landAt(k);
    for (const [a, b] of AROUND.slice(0, 4)) {
      const q = landKey(i + a, j + b);
      if (q >= 0 && land[q]) out.add(q);
    }
  }
  return out;
}

/** The fence: every edge of the field with nothing of the park beyond it, but for the gate's own (the park's metres). */
export function fenceOf(land: Uint8Array): [u0: number, v0: number, u1: number, v1: number][] {
  const out: [number, number, number, number][] = [];
  const has = (i: number, j: number) => {
    const k = landKey(i, j);
    return k >= 0 && land[k] === 1;
  };
  for (let k = 0; k < LAND_SIZE; k++) {
    if (!land[k]) continue;
    const [i, j] = landAt(k);
    const [u, v, m] = [i * LAND_M, j * LAND_M, LAND_M];
    if (!has(i, j - 1)) {
      // (The gate stands across the half of each square beside the middle.)
      if (j === 0 && i === -1) out.push([u, v, u + m / 2, v]);
      else if (j === 0 && i === 0) out.push([u + m / 2, v, u + m, v]);
      else out.push([u, v, u + m, v]);
    }
    if (!has(i, j + 1)) out.push([u + m, v + m, u, v + m]);
    if (!has(i - 1, j)) out.push([u, v + m, u, v]);
    if (!has(i + 1, j)) out.push([u + m, v, u + m, v + m]);
  }
  return out;
}

/** Is a point of the world in the park (or within `by` metres of it)? */
export function inPark(p: ParkLayout | null | undefined, x: number, z: number, by = 0): boolean {
  const f = p && frameOf(p);
  if (!f) return false;
  const at = toPark(f, x, z);
  if (!by) return p.land[landKey(Math.floor(at.x / LAND_M), Math.floor(at.z / LAND_M))] === 1;
  const [i0, i1] = [Math.floor((at.x - by) / LAND_M), Math.floor((at.x + by) / LAND_M)];
  const [j0, j1] = [Math.floor((at.z - by) / LAND_M), Math.floor((at.z + by) / LAND_M)];
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      if (p.land[landKey(i, j)] !== 1) continue;
      const du = Math.max(i * LAND_M - at.x, 0, at.x - (i + 1) * LAND_M);
      const dv = Math.max(j * LAND_M - at.z, 0, at.z - (j + 1) * LAND_M);
      if (du * du + dv * dv <= by * by) return true;
    }
  return false;
}

/** Does something with this outline stand in the park? */
export function parkUnder(p: ParkLayout | null | undefined, r: ORect): boolean {
  const f = p && frameOf(p);
  if (!f) return false;
  // (Far away, as nearly everything is.)
  const reach = DMath.hypot(r.hw, r.hd);
  const at = toPark(f, r.x, r.z);
  const half = (LAND * LAND_M) / 2;
  if (at.x < -half - reach || at.x > half + reach || at.z < -reach || at.z > half * 2 + reach) return false;
  const [c, s] = [DMath.cos(r.angle), DMath.sin(r.angle)];
  const [nu, nv] = [Math.max(1, Math.ceil(r.hw / 3)), Math.max(1, Math.ceil(r.hd / 3))];
  for (let j = -nv; j <= nv; j++)
    for (let i = -nu; i <= nu; i++) {
      const [u, v] = [(i / nu) * r.hw, (j / nv) * r.hd];
      if (inPark(p, r.x + u * c - v * s, r.z + u * s + v * c)) return true;
    }
  return false;
}

/** The box round a park's field in the world, with a margin. */
export function parkBox(
  p: ParkLayout,
  by = 0,
): { minX: number; minZ: number; maxX: number; maxZ: number } | null {
  const f = frameOf(p);
  if (!f) return null;
  const out = { minX: Infinity, minZ: Infinity, maxX: -Infinity, maxZ: -Infinity };
  for (let k = 0; k < LAND_SIZE; k++) {
    if (!p.land[k]) continue;
    const [i, j] = landAt(k);
    for (const [a, b] of [
      [i, j],
      [i + 1, j],
      [i, j + 1],
      [i + 1, j + 1],
    ] as const) {
      const w = toWorld(f, a * LAND_M, b * LAND_M);
      out.minX = Math.min(out.minX, w.x - by);
      out.minZ = Math.min(out.minZ, w.z - by);
      out.maxX = Math.max(out.maxX, w.x + by);
      out.maxZ = Math.max(out.maxZ, w.z + by);
    }
  }
  return out.minX < Infinity ? out : null;
}

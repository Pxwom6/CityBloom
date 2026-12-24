import { DMath } from '../dmath';

/**
 * A rollercoaster's track, as pure sums (docs/plans/theme-park.md): pieces that join end to end into a circuit, the line
 * they make through the air, how fast a train goes along it, whether it can be built, and how good it is. Nothing here
 * knows of a city, a clock or a picture, and only `DMath` is used, so every browser gets the same coaster to the last
 * bit. (What a player draws with a thumb is a ring, `ring.ts`; it is laid out in these pieces.)
 *
 * Metres, y up. A heading is how far round from −z (the way to the road) towards +x, so more than none is to the right.
 * Every piece begins and ends level: whatever follows whatever, the join is smooth.
 */

const { sin, cos, atan2, hypot } = DMath;
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;

export type PieceKind =
  'station' | 'lift' | 'straight' | 'curve' | 'banked' | 'hill' | 'loop' | 'corkscrew' | 'brakes';

/** One piece. What a kind doesn't use is left out. */
export interface TrackPiece {
  p: PieceKind;
  /** How far it goes over the ground (m): all but the bends and the loop. */
  l?: number;
  /** How much higher its end is than its start (m; less than none: it drops): lift, straight and bends. */
  up?: number;
  /** A hill's top over its feet (m). */
  h?: number;
  /** How wide: a bend's radius, half a loop's height, the corkscrew's coil (m). */
  r?: number;
  /** A bend: how far round (degrees), to the right more than none. */
  turn?: number;
  /** A banked bend: how far it leans in (degrees); by how tight it is, if left out. */
  lean?: number;
  /** The side a loop comes out on, and a corkscrew rolls to: 1 right, −1 left. */
  side?: 1 | -1;
}

export interface TrackPlan {
  /** Where the station's track begins: over the park's ground, y above its datum; and its heading (degrees). */
  x: number;
  y: number;
  z: number;
  turn: number;
  pieces: readonly TrackPiece[];
}

export const TRACK = {
  /** The most a circuit may have or be: pieces, metres long, metres over its datum. */
  pieces: 80,
  long: 1100,
  tall: 42,
  /** How far apart the line's points are (m), at most. */
  step: 0.5,
  /** A loop comes out this far to the side of where it went in: past itself, and room for elbows. */
  aside: 3.2,
  /** A loop's roundness: tighter at the top than at the foot (0: a circle). */
  tear: 0.42,
  /** How near the end must come to the start to be joined up: metres over the ground, up, and degrees. */
  meets: { away: 0.8, up: 0.5, turn: 2 },
  /** People and arms, as a ball round a point above the rails: how high, and how wide. */
  body: { up: 0.95, r: 1.35 },
  /** The rails' lowest over the ground. */
  clear: 0.55,
  /** Pieces this close along the line are one and the same bit of track, not two that meet. */
  apart: 13,
} as const;

/** What a train does (m, m/s, m/s²). */
export const TRAIN = {
  cars: 5,
  gap: 2.7,
  g: 9.8,
  /** What the wheels cost, and the air at a metre a second. */
  roll: 0.011,
  air: 0.00085,
  /** Out of the station, up the chain, and off the brakes at least this fast. */
  station: 2.6,
  chain: 4.5,
  /** On the level behind the station, and up on top before the first drop. */
  push: 3.2,
  brakes: 3.5,
  /** How hard the station and the brakes slow it. */
  slows: { station: 4, brakes: 12 },
  /** Slower than this on its own and it has stopped. */
  crawl: 1.1,
  /** The fastest it should come into its station. */
  home: 7.5,
} as const;

// ---------------------------------------------------------------- the line

/** From 0 to 1, slowly out and slowly in: `f` of the way speeding up, and as much slowing down. */
function ramp(t: number, f: number): [number, number] {
  const m = 1 / (1 - f);
  if (t < f) return [(m * t * t) / (2 * f), (m * t) / f];
  if (t <= 1 - f) return [m * (t - f / 2), m];
  const u = 1 - t;
  return [1 - (m * u * u) / (2 * f), (m * u) / f];
}

/** How much of a bend's slope, a corkscrew's roll and a loop's step to the side is getting going, at each end. */
const ROUND = { curve: 0.3, roll: 0.3, aside: 0.5 } as const;

/**
 * A way up seen from the side: round out of the level (`r0`), straight, and round into the level again (`r1`), over `l`
 * metres and `u` metres high. Where there is no room for bends as wide as that, both are as wide as there is room for.
 * Gives its length, and by how far along it is: how far over the ground, how high, and which way it points.
 */
function swoop(l: number, u: number, r0: number, r1: number) {
  const most = Math.min((l * l + u * u) / (2 * u), l * 0.9);
  const k = Math.min(1, most / (r0 + r1));
  const [a, b] = [r0 * k, r1 * k];
  const R = a + b;
  // How steep the straight between them is: what makes both ends meet.
  const A = l * l - R * R;
  const B = 2 * (R - u) * l;
  const C = (R - u) * (R - u) - R * R;
  const o = atan2(-B + Math.sqrt(Math.max(0, B * B - 4 * A * C)), 2 * A);
  const [c, s] = [cos(o), sin(o)];
  const [one, two] = [a * o, b * o];
  const mid = Math.max(0, (l - R * s) / c);
  return {
    long: one + mid + two,
    at(q: number): [on: number, up: number, c: number, s: number] {
      if (q < one) {
        const [x, y] = [cos(q / a), sin(q / a)];
        return [a * y, a * (1 - x), x, y];
      }
      if (q <= one + mid) {
        const d = q - one;
        return [a * s + d * c, a * (1 - c) + d * s, c, s];
      }
      const [x, y] = [cos((one + mid + two - q) / b), sin((one + mid + two - q) / b)];
      return [l - b * y, u - b * (1 - x), x, y];
    },
  };
}
/** How round a slope is where it leaves the level at its foot and at its top (m), by its height. */
const FOOT = (u: number) => 2.5 + u * 0.66;
const BRINK = (u: number) => 2.5 + u * 0.24;

/** A hill is all bend: this much of it at each foot, and this much over the top. */
const CREST = { foot: 0.47, top: 0.54 } as const;

/** How far a bend leans in (degrees), if nobody says: the tighter the more. */
export const leanOf = (r: number): number => Math.min(66, Math.max(26, 74 - 1.8 * r));

/** A circuit's line: points in order with the way they go and which way is up for whoever rides over them. */
export interface Track {
  plan: TrackPlan;
  n: number;
  /** Where the rails' middle is: x, y, z of each point. */
  at: Float64Array;
  /** Which way it goes there, and which way is up in the train (unit vectors). */
  way: Float64Array;
  up: Float64Array;
  /** How far along it is (m), and which piece it is of. */
  s: Float64Array;
  piece: Uint8Array;
  /** The first point of each piece, and one past the last. */
  first: number[];
  length: number;
  /** What is missing between its end and its start: metres to go, metres up, and degrees. */
  gap: { away: number; up: number; turn: number };
  closed: boolean;
  /** Where the next piece would begin. */
  end: { x: number; y: number; z: number; turn: number };
}

const num = (v: number | undefined, or: number) => (v === undefined || !Number.isFinite(v) ? or : v);

/** How far a piece goes over the ground (m), and how long a train's way over it is, near enough. */
export function reachOf(p: TrackPiece): number {
  if (p.p === 'curve' || p.p === 'banked') return Math.abs(num(p.turn, 90)) * RAD * num(p.r, 12);
  if (p.p === 'loop') return num(p.r, 6) * TRACK.tear * Math.PI;
  return num(p.l, 12);
}

/** How far a piece leans, in radians, to the right more than none. */
const lean = (p: TrackPiece): number =>
  p.p === 'banked' ? num(p.lean, leanOf(num(p.r, 12))) * RAD * (num(p.turn, 90) < 0 ? -1 : 1) : 0;
/** It begins to lean this far before a bend, and has done with it as far behind (m). */
const LEANS = 5;

/**
 * The line a plan makes. It never fails: whatever it is given comes out as a line, and `checkTrack` says what is wrong
 * with it. A circuit whose end comes near enough to its start is eased shut, a hair at every point.
 */
export function layTrack(plan: TrackPlan): Track {
  const at: number[] = [];
  const way: number[] = [];
  const ups: number[] = [];
  const of: number[] = [];
  const first: number[] = [];
  const pieces = plan.pieces.slice(0, TRACK.pieces);
  let [x, y, z, a] = [plan.x, plan.y, plan.z, plan.turn * RAD];

  /** A point by its place and where it is heading, and up as near to `u` as square to that allows. */
  const point = (k: number, p: readonly number[], t: readonly number[], u: readonly number[]) => {
    const l = Math.sqrt(t[0]! * t[0]! + t[1]! * t[1]! + t[2]! * t[2]!) || 1;
    const [tx, ty, tz] = [t[0]! / l, t[1]! / l, t[2]! / l];
    const d = u[0]! * tx + u[1]! * ty + u[2]! * tz;
    const [ux, uy, uz] = [u[0]! - d * tx, u[1]! - d * ty, u[2]! - d * tz];
    const m = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1;
    at.push(p[0]!, p[1]!, p[2]!);
    way.push(tx, ty, tz);
    ups.push(ux / m, uy / m, uz / m);
    of.push(k);
  };

  pieces.forEach((p, k) => {
    first.push(of.length);
    const [fx, fz] = [sin(a), -cos(a)];
    const [rx, rz] = [cos(a), sin(a)];
    const from = k ? 1 : 0;
    const steps = (metres: number) => Math.max(metres < 2 ? 1 : 4, Math.ceil(metres / TRACK.step));
    if (p.p === 'curve' || p.p === 'banked') {
      const r = Math.max(2, num(p.r, 12));
      const turn = num(p.turn, 90);
      const [side, over, up] = [turn < 0 ? -1 : 1, turn * RAD, num(p.up, 0)];
      const l = Math.abs(over) * r;
      const n = steps(hypot(l, up));
      const [cx, cz] = [x + rx * side * r, z + rz * side * r];
      for (let i = from; i <= n; i++) {
        const t = i / n;
        const h = a + over * t;
        const [dx, dz, qx, qz] = [sin(h), -cos(h), cos(h), sin(h)];
        const [rise, slope] = ramp(t, ROUND.curve);
        point(
          k,
          [cx - qx * side * r, y + up * rise, cz - qz * side * r],
          [dx * l, up * slope, dz * l],
          [0, 1, 0],
        );
      }
      [x, y, z, a] = [cx - cos(a + over) * side * r, y + up, cz - sin(a + over) * side * r, a + over];
      return;
    }
    if (p.p === 'loop') {
      const r = Math.max(2, num(p.r, 6));
      const [e, side] = [TRACK.tear, p.side === -1 ? -1 : 1];
      // (It goes along fastest at the foot, where the loop is widest.)
      const n = steps(TAU * r * (1 + e));
      for (let i = from; i <= n; i++) {
        const t = i / n;
        const o = TAU * t;
        const [c, s] = [cos(o), sin(o)];
        const on = r * (s + e * (o / 2 + (s * c) / 2));
        const [off, drift] = ramp(t, ROUND.aside);
        const w = side * TRACK.aside;
        point(
          k,
          [x + fx * on + rx * w * off, y + r * (1 - c + (e * s * s) / 2), z + fz * on + rz * w * off],
          [
            fx * r * (c + e * c * c) + (rx * w * drift) / TAU,
            r * (s + e * s * c),
            fz * r * (c + e * c * c) + (rz * w * drift) / TAU,
          ],
          [-s * fx, c, -s * fz],
        );
      }
      const on = r * e * Math.PI;
      const w = side * TRACK.aside;
      [x, z] = [x + fx * on + rx * w, z + fz * on + rz * w];
      return;
    }
    const l = Math.max(0.01, num(p.l, 12));
    if (p.p === 'corkscrew') {
      const [r, side] = [Math.max(1, num(p.r, 2.8)), p.side === -1 ? -1 : 1];
      const n = steps(hypot(l, TAU * r));
      for (let i = from; i <= n; i++) {
        const t = i / n;
        const [part, turns] = ramp(t, ROUND.roll);
        const o = TAU * part;
        const [c, s] = [cos(o), sin(o)];
        const spin = r * TAU * turns;
        point(
          k,
          [x + fx * l * t + rx * side * r * s, y + r * (1 - c), z + fz * l * t + rz * side * r * s],
          [fx * l + rx * side * c * spin, s * spin, fz * l + rz * side * c * spin],
          [-s * side * rx, c, -s * side * rz],
        );
      }
      [x, z] = [x + fx * l, z + fz * l];
      return;
    }
    const up = p.p === 'lift' || p.p === 'straight' ? num(p.up, 0) : 0;
    const h = p.p === 'hill' ? num(p.h, 4) : 0;
    // Up from its lower end; a hill is up and down again, all of it round.
    const u = Math.abs(up) > 0.02 ? Math.abs(up) : h > 0.02 ? h : 0;
    const half = up ? l : l / 2;
    const most = (half * half + u * u) / (2 * u || 1);
    const way = !u
      ? null
      : up
        ? swoop(l, u, FOOT(u), BRINK(u))
        : swoop(half, u, most * CREST.foot, most * CREST.top);
    const long = !way ? l : up ? way.long : way.long * 2;
    const n = steps(long);
    for (let i = from; i <= n; i++) {
      const q = (long * i) / n;
      let [on, rise, c, s] = [q, 0, 1, 0];
      if (way) {
        const turned = up ? up < 0 : q > way.long;
        const a = way.at(turned ? long - q : q);
        [on, rise, c, s] = turned ? [l - a[0], a[1], a[2], -a[3]] : a;
        if (up < 0) rise -= u;
      }
      point(k, [x + fx * on, y + rise, z + fz * on], [fx * c, s, fz * c], [0, 1, 0]);
    }
    [x, y, z] = [x + fx * l, y + up, z + fz * l];
  });
  first.push(of.length);

  const n = of.length;
  const turn = ((((a / RAD - plan.turn) % 360) + 540) % 360) - 180;
  const gap = { away: hypot(plan.x - x, plan.z - z), up: plan.y - y, turn: -turn };
  const { meets } = TRACK;
  const closed =
    n > 0 && gap.away <= meets.away && Math.abs(gap.up) <= meets.up && Math.abs(turn) <= meets.turn;
  const track: Track = {
    plan,
    n,
    at: Float64Array.from(at),
    way: Float64Array.from(way),
    up: Float64Array.from(ups),
    s: new Float64Array(n),
    piece: Uint8Array.from(of),
    first,
    length: 0,
    gap,
    closed,
    end: { x, y, z, turn: a / RAD },
  };
  const P = track.at;
  if (closed)
    for (let i = 1; i < n; i++) {
      const k = i / (n - 1);
      P[i * 3]! += (plan.x - x) * k;
      P[i * 3 + 1]! += (plan.y - y) * k;
      P[i * 3 + 2]! += (plan.z - z) * k;
    }
  for (let i = 1; i < n; i++)
    track.s[i] =
      track.s[i - 1]! +
      Math.sqrt(
        (P[i * 3]! - P[i * 3 - 3]!) * (P[i * 3]! - P[i * 3 - 3]!) +
          (P[i * 3 + 1]! - P[i * 3 - 2]!) * (P[i * 3 + 1]! - P[i * 3 - 2]!) +
          (P[i * 3 + 2]! - P[i * 3 - 1]!) * (P[i * 3 + 2]! - P[i * 3 - 1]!),
      );
  track.length = n ? track.s[n - 1]! : 0;
  leanIn(track, pieces);
  return track;
}

/**
 * Turns the train into its bends: the lean each piece asks for, eased over a few metres to each side of where it changes
 * (an average of an average, so that it begins and ends softly), and up turned by that about the way it goes.
 */
function leanIn(track: Track, pieces: readonly TrackPiece[]): void {
  const { n, s, up, way, closed } = track;
  if (n < 3 || !pieces.some((p) => p.p === 'banked')) return;
  let roll = Float64Array.from(track.piece, (k) => lean(pieces[k]!));
  // (Points are as good as evenly apart: so many to each side.)
  const m = closed ? n - 1 : n;
  const w = Math.max(1, Math.round((LEANS / 2 / Math.max(1e-6, s[n - 1]!)) * (n - 1)));
  const at = (i: number) => (closed ? ((i % m) + m) % m : Math.min(n - 1, Math.max(0, i)));
  for (let pass = 0; pass < 2; pass++) {
    const next = new Float64Array(n);
    for (let i = 0; i < m; i++) {
      let sum = 0;
      for (let d = -w; d <= w; d++) sum += roll[at(i + d)]!;
      next[i] = sum / (2 * w + 1);
    }
    if (closed) next[n - 1] = next[0]!;
    roll = next;
  }
  for (let i = 0; i < n; i++) {
    if (!roll[i]) continue;
    const [c, q] = [cos(roll[i]!), sin(roll[i]!)];
    const [tx, ty, tz] = [way[i * 3]!, way[i * 3 + 1]!, way[i * 3 + 2]!];
    const [ux, uy, uz] = [up[i * 3]!, up[i * 3 + 1]!, up[i * 3 + 2]!];
    up[i * 3] = ux * c + (ty * uz - tz * uy) * q;
    up[i * 3 + 1] = uy * c + (tz * ux - tx * uz) * q;
    up[i * 3 + 2] = uz * c + (tx * uy - ty * ux) * q;
  }
}

/** Somewhere along a track: its place, its way and its up. */
export interface Spot {
  at: [number, number, number];
  way: [number, number, number];
  up: [number, number, number];
  piece: number;
}

/** The point before `s` metres along, by halves. */
function before(track: Track, s: number): number {
  let [lo, hi] = [0, track.n - 1];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (track.s[mid]! <= s) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** A place along the track brought on to it: round again on a circuit, no further than its ends on a loose piece. */
export const along = (track: Track, s: number): number =>
  track.closed && track.length > 0
    ? ((s % track.length) + track.length) % track.length
    : Math.min(track.length, Math.max(0, s));

export function spotAt(track: Track, s: number): Spot {
  const q = along(track, s);
  const i = before(track, q);
  const j = Math.min(track.n - 1, i + 1);
  const d = track.s[j]! - track.s[i]!;
  const k = d > 0 ? Math.min(1, Math.max(0, (q - track.s[i]!) / d)) : 0;
  const mix = (a: Float64Array, one: boolean): [number, number, number] => {
    const v = [0, 1, 2].map((c) => a[i * 3 + c]! + (a[j * 3 + c]! - a[i * 3 + c]!) * k) as [
      number,
      number,
      number,
    ];
    if (!one) return v;
    const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  return {
    at: mix(track.at, false),
    way: mix(track.way, true),
    up: mix(track.up, true),
    piece: track.piece[i] ?? 0,
  };
}

// ---------------------------------------------------------------- the ride

/** A train's round, point by point, from the middle of the station to the middle of the station. */
export interface Ride {
  /** The point it sets out from, and the points of its round in order from there. */
  from: number;
  /** By the track's own points: how fast its middle passes (m/s; 0 where it never came), and when (s). */
  speed: Float64Array;
  time: Float64Array;
  /** What riders feel there, in weights: down into the seat (less than none: lifted out of it), and to the right. */
  down: Float64Array;
  aside: Float64Array;
  /** How long a round takes (s), its top speed, and how fast it came into the station. */
  seconds: number;
  top: number;
  home: number;
  /** Where it stopped, if it did: the point, and how much too high the way ahead is (m). */
  stops: { at: number; high: number } | null;
}

/** Height of a train's middle: its cars', each where it is on the track. */
function heights(track: Track): Float64Array {
  const { n, s, at } = track;
  const out = new Float64Array(n);
  for (let c = 0; c < TRAIN.cars; c++) {
    const off = (c - (TRAIN.cars - 1) / 2) * TRAIN.gap;
    let j = 0;
    for (let i = 0; i < n; i++) {
      const q = along(track, s[i]! + off);
      // (Going round, the place starts again from the beginning once.)
      if (s[j]! > q) j = 0;
      while (j < n - 2 && s[j + 1]! < q) j++;
      const d = s[j + 1]! - s[j]!;
      const k = d > 0 ? Math.min(1, Math.max(0, (q - s[j]!) / d)) : 0;
      out[i]! += (at[j * 3 + 1]! + (at[j * 3 + 4]! - at[j * 3 + 1]!) * k) / TRAIN.cars;
    }
  }
  return out;
}

/** Sends a train round: as far as the track goes, or as far as it gets. */
export function rideTrack(track: Track): Ride {
  const { n, s, closed } = track;
  const kinds = track.plan.pieces.map((p) => p.p);
  const kind = (i: number) => kinds[track.piece[i]!];
  const ride: Ride = {
    from: 0,
    speed: new Float64Array(n),
    time: new Float64Array(n),
    down: new Float64Array(n).fill(1),
    aside: new Float64Array(n),
    seconds: 0,
    top: 0,
    home: 0,
    stops: null,
  };
  if (n < 3) return ride;
  const high = heights(track);
  // It waits in the middle of the station.
  const st = kinds.indexOf('station');
  if (st >= 0) ride.from = (track.first[st]! + track.first[st + 1]! - 1) >> 1;
  let v2: number = TRAIN.station * TRAIN.station;
  let t = 0;
  let i = ride.from;
  ride.speed[i] = TRAIN.station;
  let left = false;
  /**
   * As high as the station, or as the chain takes it: along the level from there small wheels push it on, to the first
   * way up or down.
   */
  let pushed = -1e9;
  for (let count = closed ? n - 1 : n - 1 - ride.from; count > 0; count--) {
    // (A circuit's last point is its first.)
    let j = i + 1;
    if (j >= n) {
      ride.speed[0] = ride.speed[i]!;
      ride.time[0] = t;
      [i, j] = [0, 1];
    }
    const ds = s[j]! - s[i]!;
    const was = Math.sqrt(v2);
    v2 -= 2 * TRAIN.g * (high[j]! - high[i]!) + 2 * ds * (TRAIN.roll * TRAIN.g + TRAIN.air * v2);
    const k = kind(j);
    if (k !== 'station') left = true;
    if (k === 'lift' || k === 'station') pushed = track.at[track.first[track.piece[j]! + 1]! * 3 - 2]! + 0.3;
    if (k === 'lift') v2 = Math.max(v2, TRAIN.chain * TRAIN.chain);
    else if (k !== 'station' && k !== 'brakes' && high[j]! < pushed && high[j]! > high[i]! - 0.002)
      v2 = Math.max(v2, TRAIN.push * TRAIN.push);
    else if (k === 'station' || k === 'brakes') {
      const least = k === 'station' ? TRAIN.station : TRAIN.brakes;
      if (k === 'station' && left && !ride.home) ride.home = was;
      if (v2 > least * least) v2 = Math.max(least * least, v2 - 2 * TRAIN.slows[k] * ds);
      else v2 = least * least;
    } else if (v2 < TRAIN.crawl * TRAIN.crawl) {
      // How much higher the way ahead is than it can get to, as far as somebody takes it on.
      let top = high[j]!;
      for (let q = j; q < n - 1 && !['lift', 'brakes', 'station'].includes(kind(q)!); q++)
        top = Math.max(top, high[q]!);
      ride.stops = { at: j, high: Math.max(0.5, top - high[j]! + 0.5) };
      break;
    }
    if (k !== 'lift' && k !== 'station' && (high[j]! >= pushed || high[j]! <= high[i]! - 0.002))
      pushed = -1e9;
    const v = Math.sqrt(v2);
    t += (2 * ds) / (was + v);
    ride.speed[j] = v;
    ride.time[j] = t;
    ride.top = Math.max(ride.top, v);
    i = j;
  }
  ride.seconds = t;
  // Home again at the point it set out from, which is where the clock starts.
  ride.time[ride.from] = 0;
  if (closed && !ride.stops) ride.speed[n - 1] = ride.speed[0]!;
  feel(track, ride);
  return ride;
}

/** What it feels like: the push of each bend and dip, and gravity, as the seat gives them. */
function feel(track: Track, ride: Ride): void {
  const { n, s, way, up, closed } = track;
  const span = 3;
  for (let i = 0; i < n; i++) {
    const v = ride.speed[i]!;
    if (!v) continue;
    let [a, b] = [i - span, i + span];
    let round = 0;
    if (closed) {
      if (a < 0) [a, round] = [a + n - 1, track.length];
      if (b > n - 1) [b, round] = [b - n + 1, track.length];
    } else [a, b] = [Math.max(0, a), Math.min(n - 1, b)];
    const ds = s[b]! - s[a]! + round || 1;
    const push = (v * v) / ds / TRAIN.g;
    const f = [0, 1, 2].map((c) => (way[b * 3 + c]! - way[a * 3 + c]!) * push + (c === 1 ? 1 : 0));
    const [ux, uy, uz] = [up[i * 3]!, up[i * 3 + 1]!, up[i * 3 + 2]!];
    const [tx, ty, tz] = [way[i * 3]!, way[i * 3 + 1]!, way[i * 3 + 2]!];
    // Right of the rider: the way crossed with up.
    const [rx, ry, rz] = [ty * uz - tz * uy, tz * ux - tx * uz, tx * uy - ty * ux];
    ride.down[i] = f[0]! * ux + f[1]! * uy + f[2]! * uz;
    ride.aside[i] = f[0]! * rx + f[1]! * ry + f[2]! * rz;
  }
}

/** Where a train is `t` seconds after it set out (m along), going round and round; its wait in the station is not in it. */
export function placeAt(track: Track, ride: Ride, t: number): number {
  if (!ride.seconds || !track.n) return track.s[ride.from] ?? 0;
  const { n } = track;
  const loops = track.closed && !ride.stops;
  const q = loops
    ? ((t % ride.seconds) + ride.seconds) % ride.seconds
    : Math.min(ride.seconds, Math.max(0, t));
  // By halves over the round, from where it set out.
  const at = (k: number) => {
    const i = ride.from + k;
    return i < n ? i : i - n + 1;
  };
  let [lo, hi] = [0, loops ? n - 1 : (ride.stops?.at ?? n - 1) - ride.from];
  if (hi < 0) hi += n - 1;
  const time = (k: number) => (loops && k === n - 1 ? ride.seconds : ride.time[at(k)]!);
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (time(mid) <= q) lo = mid;
    else hi = mid;
  }
  const [a, b] = [time(lo), time(hi)];
  const k = b > a ? Math.min(1, Math.max(0, (q - a) / (b - a))) : 0;
  const from = track.s[at(lo)]!;
  let to = track.s[at(hi)]!;
  if (to < from) to += track.length;
  return along(track, from + (to - from) * k);
}

// ---------------------------------------------------------------- can it be built?

/** Where it is to stand. Everything may be left out: a flat, empty field without an end. */
export interface TrackSite {
  /** The ground's height over the plan's datum. */
  ground?: (x: number, z: number) => number;
  /** Is this in the park? */
  inside?: (x: number, z: number) => boolean;
  /** What stands there already: boxes over the ground, and what each is called. */
  things?: readonly { x0: number; x1: number; z0: number; z1: number; top: number; name: string }[];
}

export type ProblemKind =
  | 'station'
  | 'lift'
  | 'open'
  | 'low'
  | 'hill'
  | 'self'
  | 'thing'
  | 'outside'
  | 'slow'
  | 'fast'
  | 'tall'
  | 'long';

export interface TrackProblem {
  kind: ProblemKind;
  /** Which piece, and the point of the line: where to look. */
  piece: number;
  at: number;
  /** By how much (m, or km/h for `fast`): a whole number, 1 at least. */
  by: number;
  /** What it runs into, when that has a name. */
  thing?: string;
}

/** Metres for people: a whole number, never none. */
const whole = (v: number): number => Math.max(1, Math.ceil(v - 0.05));

/** What is wrong, in the words the player reads: what it is, and what to do about it. */
export function sayProblem(p: TrackProblem): string {
  const m = `${p.by} m`;
  switch (p.kind) {
    case 'station':
      return 'It needs a station, so that people can get on.';
    case 'lift':
      return 'It needs a chain lift to pull the train up. After that it rolls by itself.';
    case 'open':
      return `The track doesn’t meet itself yet: ${m} to go. “Finish it for me” takes it home.`;
    case 'low':
      return `The track dips into the ground here. Lift it by ${m}.`;
    case 'hill':
      return `There’s a hill in the way. Go round it, or ${m} higher.`;
    case 'self':
      return `The track bumps into itself here. Move one of them ${m} away.`;
    case 'thing':
      return `The ${p.thing ?? 'ride'} is in the way here. Go round it, or over it.`;
    case 'outside':
      return 'This bit is outside your park. Bring it in, or make the park bigger.';
    case 'slow':
      return `The train won’t make it over this. Make it ${m} lower, or the first hill higher.`;
    case 'fast':
      return `It comes home at ${p.by} km/h! Put brakes before the station.`;
    case 'tall':
      return `That’s ${m} too tall. Even the birds are nervous.`;
    case 'long':
      return `That’s ${m} too long. Take a bend out.`;
  }
}

/** Points near one another, by squares of the ground. */
class Squares {
  private of = new Map<number, number[]>();
  constructor(private size: number) {}
  private key(x: number, z: number): number {
    return Math.floor(x / this.size) * 65536 + Math.floor(z / this.size);
  }
  add(x: number, z: number, i: number): void {
    const k = this.key(x, z);
    const l = this.of.get(k);
    if (l) l.push(i);
    else this.of.set(k, [i]);
  }
  near(x: number, z: number, each: (i: number) => void): void {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const l = this.of.get(this.key(x + a * this.size, z + b * this.size));
        if (l) for (const i of l) each(i);
      }
  }
}

/** Two bits of track close by one another: the points, and how far apart their middles are (m). */
export interface Pass {
  a: number;
  b: number;
  away: number;
}

/**
 * Where a track passes itself within `reach` metres: for each stretch that does, its nearest point. Sorted along the
 * track; a pass is found from both of its sides and told once, from the later one.
 */
export function passes(track: Track, reach: number): Pass[] {
  const { n, at, up, s, closed } = track;
  const B = TRACK.body.up;
  const mid = (i: number, c: number) => at[i * 3 + c]! + up[i * 3 + c]! * B;
  const grid = new Squares(Math.max(reach, 4));
  const out: Pass[] = [];
  let run: Pass | null = null;
  // Every other point is near enough: a metre apart on a ball of nearly three.
  for (let i = 0; i < n; i += 2) {
    const [x, y, z] = [mid(i, 0), mid(i, 1), mid(i, 2)];
    let best: Pass | null = null;
    grid.near(x, z, (j) => {
      let d = s[i]! - s[j]!;
      if (closed) d = Math.min(d, track.length - d);
      if (d < TRACK.apart) return;
      const [dx, dy, dz] = [x - mid(j, 0), y - mid(j, 1), z - mid(j, 2)];
      const away = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (away < reach && (!best || away < best.away)) best = { a: i, b: j, away };
    });
    const found = best as Pass | null;
    // One stretch beside another is one pass: until it parts, or comes by somewhere else.
    if (found && run && Math.abs(found.b - run.b) < 24) {
      if (found.away < run.away) run = Object.assign(run, found);
    } else if (found) out.push((run = found));
    else run = null;
    grid.add(x, z, i);
  }
  return out;
}

/** Everything that keeps a track from being built and opened, the first thing to put right first. */
export function checkTrack(
  track: Track,
  ride: Ride = rideTrack(track),
  site: TrackSite = {},
): TrackProblem[] {
  const { n, at, up, plan } = track;
  const out: TrackProblem[] = [];
  const say = (kind: ProblemKind, i: number, by: number, thing?: string) =>
    out.push({ kind, piece: track.piece[i] ?? 0, at: i, by: whole(by), ...(thing ? { thing } : {}) });
  const kinds = plan.pieces.map((p) => p.p);
  if (!kinds.includes('station')) say('station', 0, 1);
  if (!kinds.includes('lift')) say('lift', 0, 1);
  if (!track.closed) say('open', Math.max(0, n - 1), Math.max(track.gap.away, Math.abs(track.gap.up)));

  // The worst of each kind in each piece, so one wrong hill is one thing to mend.
  const worst = new Map<string, { i: number; by: number; thing?: string }>();
  const note = (kind: ProblemKind, i: number, by: number, thing?: string) => {
    const k = `${kind}:${track.piece[i]!}:${thing ?? ''}`;
    const w = worst.get(k);
    if (!w || by > w.by) worst.set(k, { i, by, thing });
  };
  const { body, clear } = TRACK;
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!];
    const [cx, cy, cz] = [
      x + up[i * 3]! * body.up,
      y + up[i * 3 + 1]! * body.up,
      z + up[i * 3 + 2]! * body.up,
    ];
    const ground = site.ground?.(x, z) ?? 0;
    // The rails, and whoever hangs from them.
    const short = Math.max(ground + clear - y, ground + body.r * 0.8 - cy);
    if (short > 0.005) note(ground > 1 && y > clear - 0.005 ? 'hill' : 'low', i, short);
    if (y > TRACK.tall) note('tall', i, y - TRACK.tall);
    if (site.inside && !site.inside(x, z)) note('outside', i, 1);
    for (const t of site.things ?? []) {
      const dx = Math.max(t.x0 - cx, 0, cx - t.x1);
      const dz = Math.max(t.z0 - cz, 0, cz - t.z1);
      const dy = Math.max(0, cy - t.top);
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < body.r) note('thing', i, body.r - d, t.name);
    }
  }
  for (const p of passes(track, body.r * 2)) note('self', p.a, body.r * 2 - p.away);
  for (const [k, w] of [...worst].sort((a, b) => a[1].i - b[1].i))
    say(k.slice(0, k.indexOf(':')) as ProblemKind, w.i, w.by, w.thing);

  if (track.length > TRACK.long) say('long', n - 1, track.length - TRACK.long);
  // (Without a lift it goes nowhere, and says so already.)
  if (ride.stops && kinds.includes('lift')) say('slow', ride.stops.at, ride.stops.high);
  if (track.closed && ride.home > TRAIN.home) say('fast', 0, ride.home * 3.6);
  return out;
}

// ---------------------------------------------------------------- how good is it?

/** What a coaster is worth to whoever rides it, each out of what it can bring, and all together out of ten. */
export interface Thrill {
  /** 0 to 10, to one place. */
  score: number;
  parts: {
    drops: number;
    speed: number;
    air: number;
    turns: number;
    over: number;
    close: number;
    long: number;
  };
  /** How wobbly it leaves people, 0 to 10: small children and grandmothers mind. */
  wobble: number;
  /** For the card: its biggest drop (m), its top speed (km/h), seconds off the seat, times upside down, near misses. */
  facts: {
    drop: number;
    speed: number;
    air: number;
    over: number;
    close: number;
    seconds: number;
    length: number;
  };
}

/** The most each thing can bring. */
export const THRILLS = {
  drops: 2.8,
  speed: 1.6,
  air: 1.3,
  turns: 1.1,
  over: 1.9,
  close: 0.9,
  long: 0.9,
} as const;

const share = (v: number, full: number): number => Math.min(1, Math.max(0, v / full));
const tenth = (v: number): number => Math.round(v * 10) / 10;

export function thrillOf(track: Track, ride: Ride): Thrill {
  const { n, at, s, piece, plan, way } = track;
  const kinds = plan.pieces.map((p) => p.p);
  // Drops: every way down of more than two metres that the train takes by itself.
  let [big, all, top, falling] = [0, 0, -1e9, false];
  let low = 0;
  const land = () => {
    const d = top - low;
    if (falling && d > 2) {
      big = Math.max(big, d);
      all += d;
    }
  };
  let [air, wobble, turned] = [0, 0, 0];
  const step = (i: number, j: number) => {
    const y = at[j * 3 + 1]!;
    if (y < at[i * 3 + 1]! - 1e-6) {
      if (!falling) [top, falling] = [at[i * 3 + 1]!, true];
      low = y;
    } else if (falling && y > low + 0.05) {
      land();
      [falling, top] = [false, y];
    }
    const v = ride.speed[j]!;
    if (!v || ride.stops?.at === j) return;
    const dt = (s[j]! - s[i]!) / v;
    const k = kinds[piece[j]!]!;
    if (ride.down[j]! < 0.3) air += dt;
    // Round and round: how far the way turns over the ground, at a speed that is felt.
    if ((k === 'curve' || k === 'banked') && v > 6) {
      const c = way[i * 3]! * way[j * 3 + 2]! - way[i * 3 + 2]! * way[j * 3]!;
      const d = way[i * 3]! * way[j * 3]! + way[i * 3 + 2]! * way[j * 3 + 2]!;
      turned += Math.abs(atan2(c, d));
    }
    const sideways = Math.abs(ride.aside[j]!);
    wobble += dt * (Math.max(0, sideways - 0.45) * 1.7 + Math.max(0, ride.down[j]! - 4.3) * 0.5);
  };
  for (let i = 0; i + 1 < n; i++) step(i, i + 1);
  land();
  const over = plan.pieces.filter(
    (p, k) => (p.p === 'loop' || p.p === 'corkscrew') && ride.speed[track.first[k + 1]! - 1]! > 0,
  ).length;
  // Near misses: past itself, or past the ground head first, close enough to duck and fast enough to squeal.
  const close = passes(track, 5.6).filter(
    (p) =>
      piece[p.a] !== piece[p.b] &&
      Math.max(ride.speed[p.a]!, ride.speed[p.b]!) > 7 &&
      Math.abs(way[p.a * 3 + 1]!) < 0.95,
  ).length;
  const T = THRILLS;
  const parts = {
    drops: T.drops * (0.68 * share(big, 26) + 0.32 * share(all, 75)),
    speed: T.speed * share(ride.top - 5, 18),
    air: T.air * share(air, 3.2),
    turns: T.turns * share(turned, Math.PI * 4),
    over: T.over * Math.sqrt(share(over, 4)),
    close: T.close * share(close, 5),
    long: T.long * share(track.length, 520),
  };
  const sum = Object.values(parts).reduce((a, b) => a + b, 0);
  const done = track.closed && !ride.stops ? 1 : 0;
  return {
    score: tenth(Math.min(10, sum) * done),
    parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, tenth(v)])) as Thrill['parts'],
    wobble: tenth(Math.min(10, wobble * 1.4 + over * 0.7)),
    facts: {
      drop: Math.round(big),
      speed: Math.round(ride.top * 3.6),
      air: tenth(air),
      over,
      close,
      seconds: Math.round(ride.seconds),
      length: Math.round(track.length),
    },
  };
}

/** The word for a score: what the sign at the gate says. */
export function thrillWord(score: number): 'gentle' | 'fun' | 'exciting' | 'wild' {
  return score < 3 ? 'gentle' : score < 5.5 ? 'fun' : score < 7.5 ? 'exciting' : 'wild';
}

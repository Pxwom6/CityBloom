import { DMath } from '../dmath';
import {
  TRAIN,
  checkTrack,
  layTrack,
  rideTrack,
  sayProblem,
  thrillOf,
  TRACK,
  type Ride,
  type Thrill,
  type Track,
  type TrackPiece,
  type TrackPlan,
  type TrackProblem,
  type TrackSite,
} from './track';

/**
 * A rollercoaster as a thumb makes it (docs/plans/theme-park.md): a ring of corners on the ground, and what there is on
 * each of the runs between them: a lift, a drop, a hill, a loop. That is all that is kept of a coaster and all that is
 * sent to a friend, a hundred bytes or two; `layRing` works out the rest: the bends, how long everything is, and the
 * way home. So whatever is dragged where, the circuit closes. `ringFromLine` makes one from a line drawn with a finger.
 */

const { sin, cos, atan2, hypot } = DMath;
const RAD = Math.PI / 180;

/** Something on a run, in the order the train meets it. Heights are over the park's ground, so they add up by themselves. */
export type Thing =
  | { t: 'station' }
  | { t: 'lift'; to: number }
  | { t: 'drop'; to: number }
  | { t: 'hill'; h: number }
  | { t: 'loop'; r: number; side?: -1 }
  | { t: 'corkscrew'; side?: -1 }
  | { t: 'brakes' };

export interface Corner {
  x: number;
  z: number;
  /** How wide its bend would like to be (m), if there is room. */
  r?: number;
  /** The height the bend ends at, where it climbs or dives. */
  to?: number;
}

export interface Ring {
  corners: Corner[];
  /** What is on the way from each corner to the next. */
  runs: Thing[][];
}

export const RING = {
  corners: [3, 14],
  /** Things on one run, and in all. */
  things: [6, 32],
  /** The rails' height in the station, and the least they come down to anywhere (m). */
  base: 1.2,
  /** As far from the park's middle as a corner may be (m), and what corners snap to. */
  far: 300,
  snap: 0.5,
  /** Bends: as tight as they get, as wide, and as they are if nobody says. */
  bend: [6.5, 26, 12],
  /** The lowest and highest a top may be set to; the hills and loops there are. */
  tops: [4, 40],
  hill: [2, 22],
  loop: [4, 9],
} as const;

/** The least room a climb, a fall and a hill can do with, by their height: as steep as they get. */
const STEEP = { lift: 1.3, drop: 1.06, hill: 2.3 } as const;

/**
 * How long a hill must be to be taken at a speed (its square, at the foot): long enough that nobody is pressed flat at
 * the bottom or thrown out at the top, a little lifted off the seat being the point of it. (And never so short that the
 * cars would ride over it like a seesaw.)
 */
function hillFor(h: number, v2: number): number {
  const over = Math.max(9, v2 - 2 * TRAIN.g * h);
  const round = Math.max(over / 7.2, v2 / 13, 7.5);
  return 2 * Math.sqrt(Math.max(0, 2 * h * round - h * h));
}

/** Each thing's room along the run (m): the least it can do with, and what it would like. `v2`: its speed, squared. */
function room(t: Thing, up: number, v2: number): [number, number] {
  const u = Math.abs(up);
  switch (t.t) {
    case 'station':
      return [16, 16];
    case 'lift':
      return [Math.max(8, u * STEEP.lift), Math.max(10, u * 1.75)];
    case 'drop':
      return [Math.max(6, u * STEEP.drop), Math.max(8, u * 1.3)];
    case 'hill': {
      const l = Math.max(9, t.h * STEEP.hill, hillFor(t.h, v2));
      return [Math.max(9, t.h * STEEP.hill, l * 0.88), l * 1.12];
    }
    case 'loop':
      return [t.r * TRACK.tear * Math.PI, t.r * TRACK.tear * Math.PI];
    case 'corkscrew':
      return [20, 27];
    case 'brakes':
      return [8, 14];
  }
}
/** A breath of level track before and after a loop and a corkscrew. */
const BREATH = 1.5;

export type RingProblem = { kind: 'room' | 'sharp'; run?: number; corner?: number; by: number };

export interface Laid {
  plan: TrackPlan;
  /** Which corner or run (and which thing on it) each piece is of; a run's level bits are of no thing. */
  of: ({ corner: number } | { run: number; thing?: number })[];
  /** What the ring itself has no room for: the corner to move, or the run to clear. */
  problems: RingProblem[];
}

const cm = (v: number) => Math.round(v * 100) / 100;
const wrap = (deg: number) => (((((deg % 360) + 540) % 360) + 360) % 360) - 180;

/** A thing on its run, as it is laid: how much it climbs, how fast the train meets it, and the room it takes. */
interface Placed {
  t: Thing;
  run: number;
  /** Which of the run's things it is; −1 for the way down to the station, which nobody has to ask for. */
  i: number;
  up: number;
  room: [number, number];
}
const isWild = (t: Thing) => t.t === 'loop' || t.t === 'corkscrew';

/** A ring laid out in pieces, whatever it is like: what doesn't fit is said, not thrown. */
export function layRing(ring: Ring): Laid {
  const { corners } = ring;
  const n = corners.length;
  const problems: RingProblem[] = [];
  const all: Placed[][] = ring.runs.map((r, run) => r.map((t, i) => ({ t, run, i, up: 0, room: [0, 0] })));
  /** The station's run, and what comes before it on that run: the last things of the round. */
  const at = Math.max(
    0,
    all.findIndex((r) => r.some((q) => q.t.t === 'station')),
  );
  const st = Math.max(
    0,
    all[at]!.findIndex((q) => q.t.t === 'station'),
  );
  const out = all[at]!.splice(st);
  const home = all[at]!;
  /** The round, from the station: a run's things, then the corner after it. */
  const legsRound = [
    { run: at, things: out, corner: (at + 1) % n },
    ...Array.from({ length: n - 1 }, (_, k) => {
      const run = (at + k + 1) % n;
      return { run, things: all[run]!, corner: (run + 1) % n };
    }),
    { run: at, things: home, corner: -1 },
  ];

  // How high everything is; and if it doesn't come down to the station by itself, a way down before the brakes.
  const climbs = corners.map(() => 0);
  let y: number = RING.base;
  for (const leg of legsRound) {
    for (const q of leg.things) if (q.t.t === 'lift' || q.t.t === 'drop') [q.up, y] = [q.t.to - y, q.t.to];
    const to = corners[leg.corner]?.to;
    if (to !== undefined) [climbs[leg.corner], y] = [to - y, to];
  }
  if (Math.abs(y - RING.base) > 0.01) {
    const late = [home, legsRound[n - 1]!.things];
    const into = late.find((r) => r.some((q) => q.t.t === 'brakes')) ?? home;
    const brakes = into.findIndex((q) => q.t.t === 'brakes');
    const run = into === home ? at : legsRound[n - 1]!.run;
    into.splice(brakes < 0 ? into.length : brakes, 0, {
      t: { t: 'drop', to: RING.base },
      run,
      i: -1,
      up: RING.base - y,
      room: [0, 0],
    });
  }

  // The way each run goes: a loop comes out to one side, so its run sets off a little to the other.
  const legs = corners.map((a, k) => {
    const b = corners[(k + 1) % n]!;
    const aside = ring.runs[k]!.reduce((s, t) => (t.t === 'loop' ? s + (t.side ?? 1) * TRACK.aside : s), 0);
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const far = hypot(dx, dz);
    const on = Math.sqrt(Math.max(1, far * far - aside * aside));
    return { turn: atan2(dx, -dz) / RAD - atan2(aside, on) / RAD, on };
  });
  const turns = legs.map((l, k) => wrap(l.turn - legs[(k + n - 1) % n]!.turn));

  // About how fast the train is everywhere: hills are as long, and bends lean as far, as that asks for.
  const speeds = corners.map(() => 0);
  const G = TRAIN.g;
  y = RING.base;
  // (A train is long: over the top its middle never gets quite as high as the rails.)
  let head = y + 0.4;
  const v2 = () => Math.max(9, 2 * G * (head - y));
  const roll = (l: number) => {
    head = Math.max(y + 0.4, head - l * (TRAIN.roll + (TRAIN.air * v2()) / G));
  };
  legsRound.forEach((leg, k) => {
    // (The station's run is gone along in two halves.)
    let left = k && k < n ? legs[leg.run]!.on : legs[leg.run]!.on / 2;
    for (const q of leg.things) {
      q.room = room(q.t, q.up, v2());
      const l = q.t.t === 'loop' ? Math.PI * 2 * q.t.r : q.room[0] * 1.25;
      left -= l;
      y += q.up;
      if (q.t.t === 'lift') head = Math.max(head, y);
      else if (q.t.t === 'brakes') head = Math.min(head, y + 1.6);
      else if (q.t.t !== 'station') roll(l);
    }
    roll(Math.max(0, left));
    if (leg.corner >= 0) {
      speeds[leg.corner] = v2();
      y += climbs[leg.corner]!;
    }
  });
  const wild = (r: readonly Placed[]) => r.filter((q) => isWild(q.t)).length;
  const onRun = (k: number): Placed[] => (k === at ? [...home, ...out] : all[k]!);
  const needs = corners.map((_, k) => {
    const r = onRun(k);
    return r.reduce((s, q) => s + q.room[0], 0) + wild(r) * 2 * BREATH;
  });

  // Bends as wide as they would like to be, and tighter where the runs on either side have no room for that.
  const bends = corners.map((c) => Math.min(RING.bend[1], Math.max(RING.bend[0], c.r ?? RING.bend[2])));
  /** How much of the runs on both sides a corner's bend takes. */
  const bite = (k: number) => {
    const half = (Math.abs(turns[k]!) * RAD) / 2;
    return (bends[k]! * sin(half)) / Math.max(1e-3, cos(half));
  };
  for (let pass = 0; pass < 4; pass++)
    for (let k = 0; k < n; k++) {
      const next = (k + 1) % n;
      const both = bite(k) + bite(next);
      const over = both + needs[k]! - legs[k]!.on;
      if (over <= 0.01) continue;
      const keep = Math.max(0, both - over) / Math.max(1e-6, both);
      for (const c of [k, next]) bends[c] = Math.max(RING.bend[0], bends[c]! * keep);
    }

  /** By run: how much of what it would like each thing gets, and the level bit before, between and after them. */
  const share = corners.map((_, k) => {
    const free = legs[k]!.on - bite(k) - bite((k + 1) % n);
    if (free < needs[k]! - 0.02) problems.push({ kind: 'room', run: k, by: Math.ceil(needs[k]! - free) });
    const r = onRun(k);
    const want = r.reduce((s, q) => s + q.room[1] - q.room[0], 0);
    const spare = Math.max(0, free - needs[k]!);
    const part = want > 0 ? Math.min(1, spare / want) : 0;
    // (No level bit after the brakes: a train that has just been slowed would have to creep along it.)
    const bits = r.filter((q) => q.t.t !== 'brakes').length + 1;
    return { part, flat: Math.max(0, spare - want * part) / bits };
  });
  const long = (q: Placed) => q.room[0] + (q.room[1] - q.room[0]) * share[q.run]!.part;

  const pieces: TrackPiece[] = [];
  const of: Laid['of'] = [];
  const level = (run: number, l: number) => {
    if (l < 0.02) return;
    const last = pieces[pieces.length - 1];
    if (last?.p === 'straight' && !last.up) last.l = cm(last.l! + l);
    else {
      pieces.push({ p: 'straight', l: cm(l) });
      of.push({ run });
    }
  };
  const lay = (q: Placed) => {
    const { t } = q;
    const l = cm(long(q));
    if (isWild(t)) level(q.run, BREATH);
    if (t.t === 'station' || t.t === 'brakes') pieces.push({ p: t.t, l });
    else if (t.t === 'lift') pieces.push({ p: 'lift', l, up: cm(q.up) });
    else if (t.t === 'drop') pieces.push({ p: 'straight', l, up: cm(q.up) });
    else if (t.t === 'hill') pieces.push({ p: 'hill', l, h: t.h });
    else if (t.t === 'loop') pieces.push({ p: 'loop', r: t.r, side: t.side ?? 1 });
    else pieces.push({ p: 'corkscrew', l, r: 2.8, side: t.side ?? 1 });
    of.push(q.i < 0 ? { run: q.run } : { run: q.run, thing: q.i });
    if (isWild(t)) level(q.run, BREATH);
  };
  legsRound.forEach((leg, k) => {
    const { flat } = share[leg.run]!;
    // (The station begins the round: the level bit in front of it is the round's last.)
    const braked = (i: number) => leg.things[i]?.t.t === 'brakes';
    for (const [i, q] of leg.things.entries()) {
      if ((k || i) && !braked(i - 1)) level(leg.run, flat);
      lay(q);
    }
    if ((k || leg.things.length) && !braked(leg.things.length - 1)) level(leg.run, flat);
    const c = leg.corner;
    if (c < 0) return;
    const turn = turns[c]!;
    if (Math.abs(turn) > 158)
      problems.push({ kind: 'sharp', corner: c, by: Math.ceil(Math.abs(turn) - 158) });
    if (Math.abs(turn) < 0.02) return;
    const r = cm(bends[c]!);
    // It leans as far as the train is quick; where it only creeps, it lies flat.
    const push = speeds[c]! / (G * r);
    const lean = Math.min(68, Math.round(atan2(push, 1) / RAD));
    pieces.push({
      p: push > 0.36 ? 'banked' : 'curve',
      r,
      turn: Math.round(turn * 1000) / 1000,
      ...(climbs[c] ? { up: cm(climbs[c]!) } : {}),
      ...(push > 0.36 ? { lean } : {}),
    });
    of.push({ corner: c });
  });

  // Where the station's track begins: along its run from its corner, past all that comes before it.
  const { flat } = share[at]!;
  let [on, side] = [bite(at) + flat, 0];
  for (const q of home) {
    on += (q.t.t === 'brakes' ? 0 : flat) + long(q) + (isWild(q.t) ? 2 * BREATH : 0);
    if (q.t.t === 'loop') side += (q.t.side ?? 1) * TRACK.aside;
  }
  const a = legs[at]!.turn * RAD;
  const p = corners[at]!;
  return {
    plan: {
      x: p.x + sin(a) * on + cos(a) * side,
      y: RING.base,
      z: p.z - cos(a) * on + sin(a) * side,
      turn: legs[at]!.turn,
      pieces,
    },
    of,
    problems,
  };
}

/** What a ring has no room for, in the words the player reads. */
export function sayRing(p: RingProblem): string {
  return p.kind === 'sharp'
    ? 'This corner is too sharp for a train. Drag it out a bit.'
    : `There isn’t room for all this here: ${p.by} m more, or one thing less.`;
}

/** Everything there is to know of a ring at once: what a page shows while it is dragged, and what the city checks. */
export interface Coaster extends Laid {
  track: Track;
  ride: Ride;
  wrong: TrackProblem[];
  thrill: Thrill;
  /** What to tell the player first: null when it can open. */
  say: string | null;
}

export function readyRing(ring: Ring, site: TrackSite = {}, laid: Laid = layRing(ring)): Coaster {
  const track = layTrack(laid.plan);
  const ride = rideTrack(track);
  const wrong = checkTrack(track, ride, site);
  // (A ring that has no room can't close either: say the thing that can be mended.)
  const say = laid.problems[0] ? sayRing(laid.problems[0]) : wrong[0] ? sayProblem(wrong[0]) : null;
  return { ...laid, track, ride, wrong, thrill: thrillOf(track, ride), say };
}

// ---------------------------------------------------------------- from anybody

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const into = (
  v: unknown,
  [lo, hi]: readonly [number, number, ...number[]] | readonly number[],
  step: number,
  or: number,
) => {
  const q = num(v) ? v : or;
  return Math.round(Math.round(Math.min(hi!, Math.max(lo!, q)) / step) * step * 100) / 100;
};

/** A ring from anything (a save, a code, a friend's page): every value in range, or null when it is no ring at all. */
export function readRing(data: unknown): Ring | null {
  if (!data || typeof data !== 'object') return null;
  const { corners, runs } = data as { corners?: unknown; runs?: unknown };
  if (!Array.isArray(corners) || !Array.isArray(runs)) return null;
  if (corners.length < RING.corners[0] || corners.length > RING.corners[1] || runs.length !== corners.length)
    return null;
  const out: Ring = { corners: [], runs: [] };
  for (const c of corners as unknown[]) {
    const q = (c && typeof c === 'object' ? c : {}) as Record<string, unknown>;
    if (!num(q.x) || !num(q.z)) return null;
    const far = [-RING.far, RING.far] as const;
    out.corners.push({
      x: into(q.x, far, RING.snap, 0),
      z: into(q.z, far, RING.snap, 0),
      ...(q.r === undefined ? {} : { r: into(q.r, RING.bend, 0.5, RING.bend[2]) }),
      ...(q.to === undefined ? {} : { to: into(q.to, [RING.base, RING.tops[1]], 0.1, RING.base) }),
    });
  }
  let [all, stations] = [0, 0];
  for (const r of runs as unknown[]) {
    const things: Thing[] = [];
    for (const v of Array.isArray(r) ? (r as unknown[]).slice(0, RING.things[0]) : []) {
      if (!v || typeof v !== 'object' || all >= RING.things[1]) continue;
      const q = v as Record<string, unknown>;
      const side = q.side === -1 ? { side: -1 as const } : {};
      let t: Thing | null = null;
      if (q.t === 'station') t = stations++ ? null : { t: 'station' };
      else if (q.t === 'lift') t = { t: 'lift', to: into(q.to, RING.tops, 0.1, 12) };
      else if (q.t === 'drop') t = { t: 'drop', to: into(q.to, [RING.base, RING.tops[1]], 0.1, RING.base) };
      else if (q.t === 'hill') t = { t: 'hill', h: into(q.h, RING.hill, 0.1, 5) };
      else if (q.t === 'loop') t = { t: 'loop', r: into(q.r, RING.loop, 0.1, 6), ...side };
      else if (q.t === 'corkscrew') t = { t: 'corkscrew', ...side };
      else if (q.t === 'brakes') t = { t: 'brakes' };
      if (!t) continue;
      things.push(t);
      all++;
    }
    out.runs.push(things);
  }
  return out;
}

// ---------------------------------------------------------------- from a finger

export type P2 = readonly [x: number, z: number];
export type Mood = 'gentle' | 'classic' | 'wild';

/** The straight kept for the station where the finger set out: so much of the line to each side of there (m). */
const HOME = 21;

/**
 * The corners of a line drawn round to where it began: few, far enough apart, none too sharp, and the last run (from
 * the last corner to the first) straight past where the finger set out, for the station. `loose`: how far from the line
 * a run may stray (m). Null: too small for a train.
 */
export function cornersOf(line: readonly P2[], loose = 5): Corner[] | null {
  // Points a couple of metres apart, and the way back to the first.
  const pts: P2[] = [];
  for (const p of line) {
    const q = pts[pts.length - 1];
    if (!q || hypot(p[0] - q[0], p[1] - q[1]) >= 2) pts.push(p);
  }
  while (
    pts.length > 3 &&
    hypot(pts[0]![0] - pts[pts.length - 1]![0], pts[0]![1] - pts[pts.length - 1]![1]) < 6
  )
    pts.pop();
  if (pts.length < 6) return null;
  // Set out from where the station ends, and stop where it begins.
  const far = (a: P2, b: P2) => hypot(a[0] - b[0], a[1] - b[1]);
  const m = pts.length;
  const all = pts.reduce((l, p, i) => l + far(p, pts[(i + 1) % m]!), 0);
  if (all < 95) return null;
  const home = Math.min(HOME, all * 0.19);
  // (A finger may well set out from a corner: the station goes to the straightest bit near there.)
  const each = Math.max(1, Math.round((home * m) / all));
  let [best, begin] = [-1, 0];
  for (let q = -2 * each; q <= 2 * each; q++) {
    const at = (i: number) => pts[(((q + i) % m) + m) % m]!;
    let l = 0;
    for (let i = -each; i < each; i++) l += far(at(i), at(i + 1));
    const straight = far(at(-each), at(each)) / l - (Math.abs(q) / each) * 0.03;
    if (straight > best) [best, begin] = [straight, ((q % m) + m) % m];
  }
  pts.push(...pts.splice(0, begin));
  let [a, b] = [0, pts.length - 1];
  for (let l = 0; a < b && l < home; a++) l += far(pts[a]!, pts[a + 1]!);
  for (let l = far(pts[0]!, pts[b]!); b > a && l < home; b--) l += far(pts[b]!, pts[b - 1]!);
  const ring = pts.slice(a, b + 1);
  if (ring.length < 4) return null;
  // The furthest from there halves it; then whatever is far from the way between its neighbours is a corner.
  let mid = 1;
  ring.forEach((p, i) => {
    const d = (q: P2) => far(q, ring[0]!) + far(q, ring[ring.length - 1]!);
    if (i && i < ring.length - 1 && d(p) > d(ring[mid]!)) mid = i;
  });
  const split = (a: number, b: number, by: number): number[] => {
    const [p, q] = [ring[a]!, ring[b]!];
    const [dx, dz] = [q[0] - p[0], q[1] - p[1]];
    const l = hypot(dx, dz);
    let [most, at] = [by, 0];
    for (let i = a + 1; i < b; i++) {
      const [x, z] = [ring[i]![0] - p[0], ring[i]![1] - p[1]];
      const k = l > 0 ? Math.min(1, Math.max(0, (x * dx + z * dz) / (l * l))) : 0;
      const off = hypot(x - dx * k, z - dz * k);
      if (off > most) [most, at] = [off, i];
    }
    return at ? [...split(a, at, by), at, ...split(at, b, by)] : [];
  };
  const snap = (v: number) => Math.round(v / RING.snap) * RING.snap;
  for (let by = loose; by < 32; by *= 1.25) {
    const end = ring.length - 1;
    let c = [0, ...split(0, mid, by), mid, ...split(mid, end, by), end].map((i): P2 => [
      ring[i]![0],
      ring[i]![1],
    ]);
    // A hairpin is two corners, side by side; one that hardly turns is none; two close together are one.
    const turnAt = (i: number) => {
      const [p, q, r] = [c[(i + c.length - 1) % c.length]!, c[i]!, c[(i + 1) % c.length]!];
      return wrap((atan2(r[0] - q[0], q[1] - r[1]) - atan2(q[0] - p[0], p[1] - q[1])) / RAD);
    };
    c = c.flatMap((q, i): P2[] => {
      const turn = turnAt(i);
      if (Math.abs(turn) < 118) return [q];
      const p = c[(i + c.length - 1) % c.length]!;
      const a = atan2(q[0] - p[0], p[1] - q[1]) + (turn * RAD) / 2;
      const w = 8 * (turn < 0 ? 1 : -1);
      // Across the way it points: the side it comes from first.
      return [
        [q[0] + sin(a) * w, q[1] - cos(a) * w],
        [q[0] - sin(a) * w, q[1] + cos(a) * w],
      ];
    });
    for (let i = 0; c.length > 3 && i < c.length;) {
      const next = c[i + 1];
      if (next && far(next, c[i]!) < 15) c.splice(i, 2, [(next[0] + c[i]![0]) / 2, (next[1] + c[i]![1]) / 2]);
      else if (Math.abs(turnAt(i)) < 12) c.splice(i, 1);
      else i++;
    }
    if (c.length < 3) return null;
    if (c.length <= 11) return c.map(([x, z]) => ({ x: snap(x), z: snap(z) }));
  }
  return null;
}

/** What can be tapped on to a run: five things, and `smooth`, which takes them off again. */
export type Trick = 'hill' | 'drop' | 'loop' | 'corkscrew' | 'brakes' | 'smooth';
export const TRICKS: readonly Trick[] = ['hill', 'drop', 'loop', 'corkscrew', 'brakes', 'smooth'];

const SIZES: Record<Exclude<Trick, 'smooth'>, readonly Thing[]> = {
  hill: [17, 14, 11.5, 9.5, 8, 6.5, 5, 4, 3, 2.4].map((h) => ({ t: 'hill', h })),
  drop: [{ t: 'drop', to: 1.5 }],
  loop: [8, 7, 6, 5, 4.4].map((r) => ({ t: 'loop', r })),
  corkscrew: [{ t: 'corkscrew' }, { t: 'corkscrew', side: -1 }],
  brakes: [{ t: 'brakes' }],
};

/**
 * The same coaster with something more on one of its runs, as large as goes there and still gets the train home: nobody
 * is asked for metres. Null where nothing of the kind fits, with the reason; `smooth` leaves only what it can't do without.
 */
export function withTrick(
  ring: Ring,
  run: number,
  trick: Trick,
  site: TrackSite = {},
): { ring: Ring; coaster: Coaster } | { ring: null; say: string } {
  const old = ring.runs[run];
  if (!old) return { ring: null, say: 'Tap a stretch of the track first.' };
  const other = (things: Thing[]): Ring => ({
    ...ring,
    runs: ring.runs.map((r, k) => (k === run ? things : r)),
  });
  if (trick === 'smooth') {
    const less = old.filter((t) => t.t !== 'hill' && !isWild(t));
    if (less.length === old.length) return { ring: null, say: 'It’s as smooth as can be here.' };
    const smooth = other(less);
    const coaster = readyRing(smooth, site);
    return coaster.say ? { ring: null, say: coaster.say } : { ring: smooth, coaster };
  }
  if (old.length >= RING.things[0] || ring.runs.reduce((n, r) => n + r.length, 0) >= RING.things[1])
    return { ring: null, say: 'That’s enough for one stretch! Try another.' };
  if (trick === 'brakes' && old.some((t) => t.t === 'brakes'))
    return { ring: null, say: 'There are brakes here already.' };
  let best: { ring: Ring; coaster: Coaster; worth: number } | null = null;
  let why: string | null = null;
  // Beside what is there; and where that takes all the room, in place of the hills.
  const bare = old.filter((t) => t.t !== 'hill');
  for (const base of bare.length < old.length ? [old, bare] : [old]) {
    // Before the brakes and the station it comes home to, or in front of what is there already.
    const home = base.findIndex((t) => t.t === 'brakes' || t.t === 'station');
    const last = home > 0 ? home : base.length;
    for (const at of last && base[0]!.t !== 'station' ? [last, 0] : [last]) {
      let found = 0;
      for (const thing of SIZES[trick]) {
        const next = other([...base.slice(0, at), thing, ...base.slice(at)]);
        const coaster = readyRing(next, site);
        if (coaster.say) {
          why = coaster.say;
          continue;
        }
        const piece = coaster.of.findIndex((o) => 'thing' in o && o.run === run && o.thing === at);
        if (trick === 'drop' && (coaster.plan.pieces[piece]?.up ?? 0) > -2) {
          why = 'It’s down low here already.';
          continue;
        }
        const { score, wobble } = coaster.thrill;
        const worth = score - wobble * 0.12;
        if (!best || worth > best.worth) best = { ring: next, coaster, worth };
        // (The largest that goes, or the one below it.)
        if (++found > 1) break;
      }
    }
    if (best) break;
  }
  if (best) return { ring: best.ring, coaster: best.coaster };
  return { ring: null, say: why ?? 'There isn’t room for that here.' };
}

/** What each mood wants: how high the first hill may be, how good is good enough, and what may be on the way. */
const MOODS: Record<Mood, { top: readonly number[]; best: number; wild: boolean; bend: number }> = {
  gentle: { top: [8, 10, 7, 6], best: 2.8, wild: false, bend: 11 },
  classic: { top: [22, 18, 15, 12, 9], best: 10, wild: false, bend: 13 },
  wild: { top: [30, 26, 22, 18, 14, 11], best: 10, wild: true, bend: 13 },
};

type FromLine = { ring: Ring; coaster: Coaster } | { ring: null; say: string };

/**
 * A line that fails and is no wider than this (m) is made larger, step by step; one under the other is only a dab.
 * One that works as it is, only tamely for its mood, no more than `most` times as large.
 */
const SMALL = { under: 110, over: 14, by: [1.25, 1.6, 2, 2.5], most: 1.6 } as const;
/** What a coaster must score to stop at, once a line has to be made larger. */
const WORTH_IT: Record<Mood, number> = { gentle: 0, classic: 3.5, wild: 5 };

/**
 * A coaster from a line drawn with a finger. The first line anybody draws is small, and too small for a train: rather
 * than ask for it again, it is made larger about its middle until one can go round it (`grown`: how many times as large,
 * 1 as it was drawn). Null with the reason when there is none.
 */
export function ringFromLine(
  line: readonly P2[],
  mood: Mood = 'classic',
  site: TrackSite = {},
): FromLine & { grown: number } {
  const as = lineAsDrawn(line, mood, site);
  // (One that a train gets round, but no more than that, is worth a look a little larger: on a small ring there is no
  // room for what makes a wild one wild, and all of them came out alike.)
  if (as.ring && as.coaster.thrill.score >= WORTH_IT[mood]) return { ...as, grown: 1 };
  const [xs, zs] = [line.map((p) => p[0]), line.map((p) => p[1])];
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const wide = Math.max(x1 - x0, z1 - z0);
  if (!(wide > SMALL.over && wide < SMALL.under)) return { ...as, grown: 1 };
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  let best: { ring: Ring; coaster: Coaster; grown: number } | null = as.ring ? { ...as, grown: 1 } : null;
  for (const k of SMALL.by) {
    if (as.ring && k > SMALL.most) break;
    const c = lineAsDrawn(
      line.map((p): P2 => [x + (p[0] - x) * k, z + (p[1] - z) * k]),
      mood,
      site,
    );
    // (Never much larger for next to nothing: it is their drawing.)
    if (!c.ring || (best && c.coaster.thrill.score <= best.coaster.thrill.score + (as.ring ? 0.6 : 0)))
      continue;
    best = { ...c, grown: k };
    if (c.coaster.thrill.score >= WORTH_IT[mood]) break;
  }
  return best ?? { ...as, grown: 1 };
}

/**
 * The line as large as it is, its hills and tricks chosen for it: every way of dressing it that can be built is tried,
 * and the best kept. (A hundred rounds or so: some tens of milliseconds, for a worker.)
 */
function lineAsDrawn(line: readonly P2[], mood: Mood, site: TrackSite): FromLine {
  const want = MOODS[mood];
  type Made = { ring: Ring; coaster: Coaster };
  let best: (Made & { worth: number }) | null = null;
  let why: string | null = null;
  let drawn = false;
  // Close to the line, and more freely: long runs make better hills, and a thumb is no ruler.
  for (const loose of [5, 8, 12, 16]) {
    const corners = cornersOf(line, loose);
    if (!corners) continue;
    drawn = true;
    const n = corners.length;
    for (const c of corners) c.r = want.bend;
    // Room on each run once its bends are taken off.
    const bare = layRing({ corners, runs: corners.map(() => []) });
    const free = corners.map(() => 0);
    bare.of.forEach((o, i) => {
      if ('run' in o) free[o.run]! += bare.plan.pieces[i]!.l ?? 0;
    });
    // The station where the finger set out, if a train fits there; or on the longest run.
    const homes = corners.map((_, k) => k).filter((k) => free[k]! >= 16.5);
    homes.sort((a, b) => (b === n - 1 ? 1 : 0) - (a === n - 1 ? 1 : 0) || free[b]! - free[a]! || a - b);
    let bumps = false;
    /** Every way of dressing it from here, with the drop put off so many runs; true when one can be built. */
    const dressed = (home: number, hold: number): boolean => {
      let found = false;
      // (The highest first: once some work, the next lower one is worth a look, and no more.)
      for (const top of want.top) {
        const enough = found;
        for (const lively of [1, 0.8, 0.6, 0.4])
          for (const tricks of want.wild ? [3, 2, 1, 0] : [0]) {
            const ring: Ring = {
              corners: corners.map((c) => ({ ...c })),
              runs: dress(free, home, top, lively, tricks, hold),
            };
            // (Most have no room for it all, which is quickly seen.)
            const laid = layRing(ring);
            if (laid.problems[0]) continue;
            const coaster = readyRing(ring, site, laid);
            if (coaster.say) {
              why ??= coaster.say;
              bumps ||= coaster.wrong.some((w) => w.kind === 'self');
              continue;
            }
            const { score, wobble, facts } = coaster.thrill;
            // A gentle one is as good as it is near to gentle, and doesn't wobble; a wild one stands on its head.
            const good =
              mood === 'gentle'
                ? 10 - Math.abs(want.best - score) - wobble
                : score - wobble * 0.12 + (want.wild && facts.over ? 1 : 0);
            const worth = good - loose * 0.05;
            found = true;
            if (!best || worth > best.worth) best = { ring, coaster, worth };
          }
        if (enough) break;
      }
      return found;
    };
    // Up on high for longer only when it would run into itself.
    for (let hold = 0; hold < Math.min(6, n - 2) && (!hold || bumps); hold++)
      if (homes.slice(0, 2).some((home) => dressed(home, hold))) break;
  }
  best = best as (Made & { worth: number }) | null;
  if (best) {
    // Wide, easy bends wherever there is nothing to make room for: as round as it was drawn.
    const easy = eased(best.ring);
    const coaster = readyRing(easy, site);
    const { score, wobble } = best.coaster.thrill;
    if (!coaster.say && coaster.thrill.score > score - 0.15 && coaster.thrill.wobble < wobble + 0.5)
      return { ring: easy, coaster };
    return { ring: best.ring, coaster: best.coaster };
  }
  if (!drawn) return { ring: null, say: 'Draw a bigger ring: about as big as a football pitch is wide.' };
  return { ring: null, say: why ?? 'It’s a bit tight for a train. Draw it bigger, with one long side.' };
}

/** The same ring with its bends as wide as the empty runs beside them let them be. */
function eased(ring: Ring): Ring {
  const { corners, runs } = ring;
  const n = corners.length;
  const way = (k: number) => {
    const [a, b] = [corners[k]!, corners[(k + 1) % n]!];
    return { turn: atan2(b.x - a.x, a.z - b.z) / RAD, l: hypot(b.x - a.x, b.z - a.z) };
  };
  return {
    runs,
    corners: corners.map((c, k) => {
      const [a, b] = [way((k + n - 1) % n), way(k)];
      const half = (Math.abs(wrap(b.turn - a.turn)) * RAD) / 2;
      const wide = (t: number) => (t * cos(half)) / Math.max(0.05, sin(half));
      // Half of an empty run is this bend's to take; of one with things on it, only what it has.
      const had = c.r ?? RING.bend[2];
      const room = [
        runs[(k + n - 1) % n]!.length ? had : wide(a.l * 0.48),
        runs[k]!.length ? had : wide(b.l * 0.48),
      ];
      const r = Math.min(RING.bend[1], Math.max(had, Math.min(...room)));
      return { ...c, r: Math.round(r * 2) / 2 };
    }),
  };
}

/**
 * Things for every run: up as soon as there is room, down in one go, and then as much fun as there is speed for. `hold`:
 * runs it stays up there for before it drops, which is how a line that crosses itself gets over itself.
 */
export function dress(
  free: readonly number[],
  home: number,
  top: number,
  lively: number,
  tricks: number,
  hold = 0,
): Thing[][] {
  const n = free.length;
  const runs: Thing[][] = free.map(() => []);
  const left = [...free];
  const take = (k: number, m: number) => (left[k] = left[k]! - m);
  runs[home]!.push({ t: 'station' });
  take(home, 16);
  // Brakes where it comes home: on the station's own run if they fit, or on the one before.
  const last = (home + n - 1) % n;
  if (left[home]! >= 9) {
    runs[home]!.unshift({ t: 'brakes' });
    take(home, 8.5);
  } else if (free[last]! >= 10) {
    runs[last]!.push({ t: 'brakes' });
    take(last, 8.5);
  }
  let level: number = RING.base;
  let [up, down] = [false, false];
  let energy = top;
  let used = 0;
  let held = 0;
  for (let i = 0; i < n; i++) {
    const k = (home + i) % n;
    const at = () =>
      i === n - 1 && runs[k]!.some((t) => t.t === 'brakes') ? runs[k]!.length - 1 : runs[k]!.length;
    const put = (t: Thing) => void runs[k]!.splice(at(), 0, t);
    if (!up) {
      // As much of the way up as this run has room for.
      const can = Math.min(top, level + left[k]! / (STEEP.lift + 0.02));
      if (can - level >= 3) {
        put({ t: 'lift', to: Math.round(can * 10) / 10 });
        take(k, Math.max(8, (can - level) * (STEEP.lift + 0.02)));
        level = Math.round(can * 10) / 10;
      }
      up = level > top - 3;
      if (up) energy = level;
      if (!up || left[k]! < level * 0.5) continue;
    }
    if (!down && held < hold) {
      held++;
      continue;
    }
    if (!down) {
      const drop = Math.min(level - RING.base - 0.3, left[k]! / (STEEP.drop + 0.02));
      if (drop < 3) continue;
      level = Math.round((level - drop) * 10) / 10;
      put({ t: 'drop', to: level });
      take(k, Math.max(6, drop * (STEEP.drop + 0.02)));
      down = level < 4 || drop > top * 0.6;
      if (left[k]! < 10) continue;
    }
    energy -= 1.1 + free[k]! * 0.035;
    if (level > RING.base + 2.5 && left[k]! > (level - RING.base) * (STEEP.drop + 0.02)) {
      put({ t: 'drop', to: RING.base + 0.3 });
      take(k, Math.max(6, (level - RING.base) * (STEEP.drop + 0.02)));
      level = RING.base + 0.3;
    }
    const high = energy - level;
    const r = Math.min(RING.loop[1], Math.max(RING.loop[0], Math.round(high * 3.5) / 10));
    if (used < tricks && high > 12 && left[k]! > r * 1.1 + 5) {
      put({ t: 'loop', r, ...(used % 2 ? { side: -1 as const } : {}) });
      take(k, r * 1.1 + 4);
      used++;
    } else if (used < tricks && high > 8.5 && left[k]! > 24) {
      put({ t: 'corkscrew', ...(k % 2 ? { side: -1 as const } : {}) });
      take(k, 23);
      used++;
    }
    // Hills in what is left: as high as the train still has it in it, one after another.
    for (let hills = 0; hills < 3; hills++) {
      let h = (energy - level) * 0.72 * lively;
      const v2 = 2.25 * TRAIN.g * (energy - level);
      const long = () => room({ t: 'hill', h }, 0, v2)[0] * 1.03;
      while (h >= 2.2 && long() > left[k]!) h -= 0.6;
      if (h < 2.2) break;
      take(k, long());
      put({ t: 'hill', h: Math.round(h * 10) / 10 });
      energy -= h * 0.12;
    }
  }
  return runs;
}

/**
 * How a line's ferries go (City Life, feature 4), without a pixel of it: from pier to pier along the way the
 * sim found, gathering way and easing into each, a lane each way so two that meet pass abreast, and lying a
 * while at every pier. Where a boat is follows from the clock alone, so every page of a room sees the same.
 *
 * A ferry is the same at both ends: it leaves a pier the way it came, and never has to turn round there.
 */
import { VEHICLE_SPEED_SCALE } from '../data/civic';
import { FERRY } from '../data/waterLife';
import { Curve, type Vec2 } from '../sim/geom';
import type { RoadTintPiece } from './roadTint';

/** Metres a tick at full speed, and ticks spent at a pier. */
export const FERRY_PACE = FERRY.speed * VEHICLE_SPEED_SCALE;
export const FERRY_LIES = 28;
/** How far to the side of the way each lane keeps, and the least two boats can pass with. */
const LANE = 5.4;
const LEAST = 3.3;
/** The lanes part and join over this much of the way from the piers at the ends of the line (m). */
const PART = 55;
/** A boat's heading is the line between two points of the way this far ahead of and behind its middle (m). */
const REACH = 7;
const STEP = 6;

export interface FerryPose {
  x: number;
  z: number;
  /** The way it lies: 0 along +x, towards −z as it grows. */
  heading: number;
  /** 0 at a pier to 1 at full speed; the leg it is on, metres along it, and which way it is going. */
  speed: number;
  leg: number;
  d: number;
  dir: 1 | -1;
}

/** Ticks from rest to rest `m` metres on. */
export function hopTicks(m: number): number {
  return m > 0 ? (m + 2 * Math.min(FERRY.ramp, m / 2)) / FERRY_PACE : 0;
}

/** Metres covered `t` ticks into such a hop, and the speed then as a share of the full. */
export function hop(m: number, t: number): { d: number; speed: number } {
  const v = FERRY_PACE;
  const ramp = Math.min(FERRY.ramp, m / 2);
  const up = (2 * ramp) / v;
  const all = hopTicks(m);
  if (t <= 0) return { d: 0, speed: 0 };
  if (t >= all) return { d: m, speed: 0 };
  if (t < up) return { d: (v * t * t) / (2 * up), speed: t / up };
  if (t > all - up) return { d: m - (v * (all - t) ** 2) / (2 * up), speed: (all - t) / up };
  return { d: ramp + (t - up) * v, speed: 1 };
}

/** The way between two piers: its points, and the lane kept to either side of it. */
interface Leg {
  xs: number[];
  zs: number[];
  at: number[];
  length: number;
  /** The lanes' distance from the middle, every `STEP` metres. */
  lane: Float32Array;
}

const smooth = (t: number) => {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
};

export class FerryRun {
  readonly legs: Leg[] = [];
  /** Ticks there and back. */
  readonly period: number;
  /** Boats drawn: as many as the line runs, but one where two could not pass. */
  readonly boats: number;
  private a = { x: 0, z: 0 };
  private b = { x: 0, z: 0 };

  /** `depth(x, z)` is the ground's height: the lanes keep to water with room for a hull. */
  constructor(
    path: readonly Vec2[],
    stopDist: readonly number[],
    boats: number,
    depth: (x: number, z: number) => number,
  ) {
    let leg: Leg = { xs: [], zs: [], at: [], length: 0, lane: new Float32Array(0) };
    let gone = 0;
    let stop = 1;
    path.forEach((p, i) => {
      const q = path[i - 1];
      if (q) gone += Math.hypot(p.x - q.x, p.z - q.z);
      const n = leg.xs.length;
      leg.at.push(n ? leg.at[n - 1]! + Math.hypot(p.x - leg.xs[n - 1]!, p.z - leg.zs[n - 1]!) : 0);
      leg.xs.push(p.x);
      leg.zs.push(p.z);
      if (stop < stopDist.length && gone >= stopDist[stop]! - 0.5 && leg.xs.length > 1) {
        this.legs.push(leg);
        leg = { xs: [p.x], zs: [p.z], at: [0], length: 0, lane: new Float32Array(0) };
        stop++;
      }
    });
    let narrow = false;
    const ends = this.legs.length - 1;
    this.legs.forEach((l, k) => {
      l.length = l.at[l.at.length - 1]!;
      const n = Math.max(1, Math.ceil(l.length / STEP));
      const room = new Float32Array(n + 1);
      for (let i = 0; i <= n; i++) {
        const d = (l.length * i) / n;
        this.on(l, d, this.a);
        this.on(l, d + 1, this.b);
        const hx = this.b.x - this.a.x;
        const hz = this.b.z - this.a.z;
        const h = Math.hypot(hx, hz) || 1;
        let o = LANE;
        for (; o > 0; o -= 0.6)
          if (
            [o + 3.2, -o - 3.2, o, -o].every(
              (s) => depth(this.a.x - (hz / h) * s, this.a.z + (hx / h) * s) <= -0.9,
            )
          )
            break;
        // In a tight bend the lanes close up: the boat on the outside would have to race round it.
        this.on(l, d + 8, this.b);
        const ax = this.b.x - this.a.x;
        const az = this.b.z - this.a.z;
        this.on(l, d - 8, this.b);
        const bx = this.a.x - this.b.x;
        const bz = this.a.z - this.b.z;
        const bend = Math.abs(Math.atan2(bx * az - bz * ax, ax * bx + az * bz)) / 8;
        room[i] = Math.max(0, Math.min(o, 0.3 / Math.max(1e-6, bend)));
        // (By the piers there is only ever one boat at a time at an end of the line.)
        const near = Math.min(k === 0 ? d : Infinity, k === ends ? l.length - d : Infinity);
        if (room[i]! < LEAST && near > PART / 2) narrow = true;
      }
      // Eased along the way, never wider than there is room for.
      const least = room.map((_, i) => Math.min(...room.slice(Math.max(0, i - 3), i + 4)));
      l.lane = least.map((_, i) => {
        const some = least.slice(Math.max(0, i - 3), i + 4);
        return some.reduce((s, v) => s + v, 0) / some.length;
      });
    });
    // At a pier called at on the way a boat leaves by the lane it came in by: both sides of it are as wide.
    for (let k = 1; k < this.legs.length; k++) {
      const came = this.legs[k - 1]!.lane;
      const goes = this.legs[k]!.lane;
      const both = Math.min(came[came.length - 1]!, goes[0]!);
      for (let i = 0; i < came.length; i++) {
        const w = smooth((i * STEP) / 36);
        const j = came.length - 1 - i;
        came[j] = both + (came[j]! - both) * w;
      }
      for (let i = 0; i < goes.length; i++) goes[i] = both + (goes[i]! - both) * smooth((i * STEP) / 36);
    }
    this.boats = narrow ? Math.min(1, boats) : boats;
    this.period = 2 * this.legs.reduce((t, l) => t + FERRY_LIES + hopTicks(l.length), 0);
  }

  /** The point `d` metres along a leg's middle, straight on past either end. */
  private on(l: Leg, d: number, out: { x: number; z: number }): void {
    let lo = 0;
    let hi = l.xs.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (l.at[mid]! <= d) lo = mid;
      else hi = mid;
    }
    const span = l.at[hi]! - l.at[lo]! || 1;
    const t = (d - l.at[lo]!) / span;
    out.x = l.xs[lo]! + (l.xs[hi]! - l.xs[lo]!) * t;
    out.z = l.zs[lo]! + (l.zs[hi]! - l.zs[lo]!) * t;
  }

  /**
   * A point in one of a leg's two lanes. Which side the boats going out keep to changes from leg to leg: they
   * leave a pier they called at by the side they came to it on, so no two lanes ever cross.
   */
  lane(leg: number, d: number, dir: 1 | -1, out: { x: number; z: number }): void {
    const l = this.legs[leg]!;
    // (Its direction is taken over a boat's length, not from one short piece of the way to the next: the
    // lane would jump sideways at every joint. By a pier it is the pier's own, whichever leg it is on.)
    const by = Math.max(1, Math.min(8, d, l.length - d));
    this.on(l, d + by, out);
    let hx = out.x;
    let hz = out.z;
    this.on(l, d - by, out);
    hx -= out.x;
    hz -= out.z;
    this.on(l, d, out);
    const x = out.x;
    const z = out.z;
    const h = Math.hypot(hx, hz) || 1;
    const f = Math.max(0, Math.min(l.lane.length - 1, (d / l.length) * (l.lane.length - 1)));
    const i = Math.min(l.lane.length - 2, Math.floor(f));
    let off = l.lane.length > 1 ? l.lane[i]! + (l.lane[i + 1]! - l.lane[i]!) * (f - i) : 0;
    // The lanes join at the two ends of the line, where the one boat there takes the middle.
    if (leg === 0) off *= smooth(d / PART);
    if (leg === this.legs.length - 1) off *= smooth((l.length - d) / PART);
    const s = off * dir * (leg % 2 ? -1 : 1);
    out.x = x - (hz / h) * s;
    out.z = z + (hx / h) * s;
  }

  /**
   * The next moment, from a tick on, when as many boats as ever do lie at a pier each: where a storm keeps them.
   */
  inPort(from: number): number {
    const o: FerryPose = { x: 0, z: 0, heading: 0, speed: 0, leg: 0, d: 0, dir: 1 };
    let best = from;
    let most = -1;
    for (let t = from; t < from + this.period; t += 2) {
      const piers = new Set<number>();
      for (let k = 0; k < this.boats; k++) {
        // (And for the while it takes the line's clock to stop.)
        this.at(k, t + EASE * 1.5, o);
        const stays = !o.speed;
        this.at(k, t, o);
        if (stays && !o.speed) piers.add(o.d > 0 ? o.leg + 1 : o.leg);
      }
      if (piers.size <= most) continue;
      most = piers.size;
      best = t;
      if (most === this.boats) break;
    }
    return best;
  }

  /** Where boat `k` is at a tick of the display clock, `ahead` metres further on towards the next pier. */
  at(k: number, tick: number, out: FerryPose, ahead = 0): void {
    const n = this.legs.length;
    const T = this.period;
    let t = (((tick + (k * T) / this.boats) % T) + T) % T;
    out.leg = 0;
    out.d = 0;
    out.dir = 1;
    out.speed = 0;
    for (let i = 0; i < 2 * n; i++) {
      const dir = i < n ? 1 : -1;
      const leg = i < n ? i : 2 * n - 1 - i;
      const L = this.legs[leg]!.length;
      out.leg = leg;
      out.dir = dir;
      if (t < FERRY_LIES) {
        out.d = dir > 0 ? 0 : L;
        out.speed = 0;
        break;
      }
      t -= FERRY_LIES;
      const all = hopTicks(L);
      if (t < all) {
        const h = hop(L, t);
        out.d = dir > 0 ? h.d : L - h.d;
        out.speed = h.speed;
        break;
      }
      t -= all;
    }
    if (ahead) out.d = Math.max(0, Math.min(this.legs[out.leg]!.length, out.d + out.dir * ahead));
    const reach = Math.max(1, Math.min(REACH, out.d, this.legs[out.leg]!.length - out.d));
    this.lane(out.leg, out.d + reach, out.dir, this.a);
    this.lane(out.leg, out.d - reach, out.dir, this.b);
    out.x = (this.a.x + this.b.x) / 2;
    out.z = (this.a.z + this.b.z) / 2;
    out.heading = Math.atan2(-(this.a.z - this.b.z), this.a.x - this.b.x);
  }
}

/** A container ship under way: its middle, the way its bow points (as `FerryPose.heading`) and how it moves, metres a tick. */
export interface Ship {
  x: number;
  z: number;
  heading: number;
  vx: number;
  vz: number;
}

/** Half a ship's length and beam, half a ferry's length, and how far ahead both look (ticks). */
const SHIP_LONG = 60;
const SHIP_WIDE = 9;
const FERRY_LONG = 14;
const AHEAD = 36;
/** Late, a line's boats run this much quicker until they are on time again; easing on and off takes some ticks. */
const HURRY = 1.35;
const EASE = 7;
/** In a storm a boat with no pier to lie at drops anchor this far off one, the next behind it this much further (m). */
const ANCHOR = 85;
const ASTERN = 42;

/**
 * Sail gives way to steam: a line whose boat would meet a container ship waits for it, all its boats together
 * so that those going out and coming back still pass where there is room, and makes the time up after.
 */
export class GiveWay {
  /** Ticks the line is behind its clock. */
  lag = 0;
  /** How fast its clock runs now: 1 as it should, 0 stopped. */
  rate = 1;
  private readonly o: FerryPose = { x: 0, z: 0, heading: 0, speed: 0, leg: 0, d: 0, dir: 1 };

  /** A storm (City Life): when they are all in, by their own clock. */
  private port: number | null = null;
  /**
   * With more boats than piers some are out on the water then: they go on to lie off the pier they were bound
   * for, so many metres further than the line's clock has them (each as it should be, and as it is).
   */
  private off: number[] | null = null;
  private readonly ahead: number[] = [];

  /** Where boat `k` is, and how fast it goes as a share of the full. */
  at(run: FerryRun, k: number, tick: number, out: FerryPose): void {
    run.at(k, tick - this.lag, out, this.ahead[k] ?? 0);
    out.speed *= Math.max(0, Math.min(1, this.rate + (this.going[k] ?? 0)));
  }
  private readonly going: number[] = [];

  /** Where each boat still out when the others are in is to lie: metres on from there. */
  private anchorages(run: FerryRun, port: number): number[] {
    const out: { k: number; lane: string; left: number }[] = [];
    for (let k = 0; k < run.boats; k++) {
      run.at(k, port, this.o);
      const { speed, leg, d, dir } = this.o;
      if (speed) out.push({ k, lane: `${leg}:${dir}`, left: dir > 0 ? run.legs[leg]!.length - d : d });
    }
    const on = new Array<number>(run.boats).fill(0);
    const queue = new Map<string, number>();
    for (const b of out.sort((p, q) => p.left - q.left)) {
      const lies = Math.min(b.left, queue.get(b.lane) ?? ANCHOR);
      on[b.k] = b.left - lies;
      queue.set(b.lane, lies + ASTERN);
    }
    return on;
  }

  /** The boats that lie off a pier go in to it, and when it is over wait there for the line's clock to come by. */
  private swing(run: FerryRun, dt: number, held: boolean): void {
    for (let k = 0; k < run.boats; k++) {
      const was = this.ahead[k] ?? 0;
      const want = held ? (this.off?.[k] ?? 0) : 0;
      const far = Math.abs(want - was);
      // (Waiting for the clock it goes back from it as fast as the clock comes on: it lies still.)
      const pace = FERRY_PACE * (want > was ? Math.max(0, 1 - this.rate) : this.rate);
      const by = Math.min(far, dt * Math.min(pace, far / 14 + 0.02));
      this.ahead[k] = far < 0.05 ? want : was + Math.sign(want - was) * by;
      if (dt > 0) this.going[k] = (this.ahead[k]! - was) / dt / FERRY_PACE;
    }
  }

  /** Are the boats lying in port until a storm has passed? */
  get lying(): boolean {
    return this.port !== null && this.rate < 0.5;
  }

  /**
   * On by `dt` ticks to `tick`; the boats are then where `run.at(k, tick - lag)` has them. In a storm (`stay`)
   * they go on to the next pier and lie there until it is over.
   */
  step(run: FerryRun, tick: number, dt: number, ships: readonly Ship[], stay = false): void {
    // (A jump in the clock: the city was fast-forwarded, or loaded.)
    if (dt < 0 || dt > 60) {
      this.lag = 0;
      this.rate = stay ? 0 : 1;
      this.port = this.off = null;
      this.ahead.length = this.going.length = 0;
      // (Fast-forwarded into a storm: they are in already.)
      if (stay) {
        this.port = run.inPort(tick) - run.period;
        this.lag = tick - this.port;
        this.off = this.anchorages(run, this.port);
        this.ahead.push(...this.off);
      }
      return;
    }
    if (!stay && this.port !== null) {
      // Off again, no later than one time round behind.
      this.port = null;
      this.lag %= run.period;
    } else if (stay && this.port === null) {
      this.port = run.inPort(tick - this.lag);
      this.off = this.anchorages(run, this.port);
    }
    const held = this.port !== null && tick - this.lag >= this.port;
    const want = held || this.meets(run, tick - this.lag, ships) ? 0 : this.lag > 0 && !stay ? HURRY : 1;
    this.rate += (want - this.rate) * (1 - Math.exp(-dt / EASE));
    this.lag = Math.max(0, this.lag + dt * (1 - this.rate));
    if (held || this.off) this.swing(run, dt, held);
    if (!stay && this.off && !this.ahead.some((m) => m)) this.off = null;
  }

  private meets(run: FerryRun, clock: number, ships: readonly Ship[]): boolean {
    if (!ships.length) return false;
    const { o } = this;
    for (const s of ships) {
      if (Math.hypot(s.vx, s.vz) < 0.05) continue;
      for (let k = 0; k < run.boats; k++) {
        run.at(k, clock, o);
        // In its way already (it was there before the ship turned): on, and out of it.
        if (!o.speed || inTheWay(s, o.x, o.z)) continue;
        for (let t = 4; t <= AHEAD; t += 4) {
          run.at(k, clock + t, o);
          if (inTheWay(s, o.x, o.z)) return true;
        }
      }
    }
    return false;
  }
}

/** Is a point where a ship is, or will be in the next while? */
function inTheWay(s: Ship, x: number, z: number): boolean {
  const v = Math.hypot(s.vx, s.vz);
  const [ux, uz] = [s.vx / v, s.vz / v];
  const [dx, dz] = [x - s.x, z - s.z];
  const on = dx * ux + dz * uz;
  const off = Math.abs(dx * uz - dz * ux);
  // (Swinging round to its berth it takes up more room than going straight.)
  const turn = Math.abs(Math.sin(s.heading - Math.atan2(-uz, ux))) * SHIP_LONG;
  return (
    on > -SHIP_LONG - FERRY_LONG &&
    on < SHIP_LONG + FERRY_LONG + v * AHEAD &&
    off < SHIP_WIDE + FERRY_LONG + 6 + turn
  );
}

/** A line's way over the water in dashes, as maps draw a ferry's, for the route tint of the line picked out. */
export function ferryDashes(path: readonly Vec2[]): RoadTintPiece[] {
  const out: RoadTintPiece[] = [];
  const mid = (a: Vec2, b: Vec2): Vec2 => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
  for (let i = 1; i + 1 < path.length; i++) {
    if (i % 3 === 0) continue;
    const curve = new Curve(mid(path[i - 1]!, path[i]!), path[i]!, mid(path[i]!, path[i + 1]!));
    out.push({ curve, v: [1, 1], half: 1.6, deck: () => 0 });
  }
  return out;
}

/**
 * How far a gangway runs level before it slopes from a deck at height `y` down to `to`, `long` metres out
 * (m): far enough that its planks come out over the bank (`ground`, by metres out) and not through it.
 */
export function levelFor(ground: (d: number) => number, y: number, to: number, long: number): number {
  const steepest = Math.max(0, long - 4);
  for (let flat = 0; flat < steepest; flat++) {
    let clear = true;
    for (let d = flat; d < long && clear; d += 0.5)
      clear = ground(d) < y + ((to - y) * (d - flat)) / (long - flat) - 0.05;
    if (clear) return flat;
  }
  return steepest;
}

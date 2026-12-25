import { wrap } from './body';
import { ToyCar, type CarSize, type Pedals } from './car';
import type { Place } from './place';

/**
 * How a tram goes (metres, seconds): heavy, even, and only ever where its rails do. It has two pedals and no wheel. It
 * rolls on for ever, takes a long time to stop, and slows itself for a bend, leaning a little and singing.
 */
export const TRAMWAY = {
  top: 17,
  back: 4,
  pull: 3.6,
  brake: 6.2,
  coast: 0.28,
  /** How hard a bend may push its passengers sideways (m/s a second). */
  bend: 2.4,
  /** How hard it slows itself for one (m/s a second). */
  ease: 3.4,
  /** A joint in the rails every so many metres: two clicks, one for each bogie. */
  joint: 12,
  bogie: 5,
  /** It stands no nearer than this to what is in front. */
  gap: 2.2,
};

export interface Spot {
  x: number;
  y: number;
  z: number;
}

/** A line of rails: a place for every metre along it, round and round or from end to end. */
export interface Rails {
  long: number;
  round: boolean;
  at(s: number, out: Spot): void;
}

/** Rails through some places (x, y, z after another), measured. */
export class Track implements Rails {
  readonly long: number;
  private readonly far: number[] = [0];

  constructor(
    private readonly pts: readonly number[],
    readonly round: boolean,
  ) {
    const n = pts.length / 3;
    for (let i = 1; i < n + (round ? 1 : 0); i++) {
      const [a, b] = [(i - 1) * 3, (i % n) * 3];
      const [dx, dz] = [pts[b]! - pts[a]!, pts[b + 2]! - pts[a + 2]!];
      this.far.push(this.far[i - 1]! + Math.sqrt(dx * dx + dz * dz));
    }
    this.long = this.far[this.far.length - 1]!;
  }

  at(s: number, out: Spot): void {
    const { far, pts, long } = this;
    const n = pts.length / 3;
    if (this.round) s -= Math.floor(s / long) * long;
    let [lo, hi] = [0, far.length - 1];
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (far[mid]! <= s) lo = mid;
      else hi = mid;
    }
    // (Past an end it goes straight on.)
    const t = (s - far[lo]!) / (far[hi]! - far[lo]! || 1);
    const [a, b] = [lo * 3, (hi % n) * 3];
    out.x = pts[a]! + (pts[b]! - pts[a]!) * t;
    out.y = pts[a + 1]! + (pts[b + 1]! - pts[a + 1]!) * t;
    out.z = pts[a + 2]! + (pts[b + 2]! - pts[a + 2]!) * t;
  }

  /** How far along it is nearest to a place, of where `ok` says. */
  nearest(x: number, z: number, ok?: (s: number) => boolean): { s: number; d: number } {
    let [s, best] = [0, Infinity];
    const p = { x: 0, y: 0, z: 0 };
    for (let k = 0; k < this.long; k += 1.5) {
      this.at(k, p);
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < best && (!ok || ok(k))) [best, s] = [d, k];
    }
    return { s, d: Math.sqrt(best) };
  }
}

const A: Spot = { x: 0, y: 0, z: 0 };
const B: Spot = { x: 0, y: 0, z: 0 };
const C: Spot = { x: 0, y: 0, z: 0 };

/** How sharply the rails turn at `s` (radians a metre), over a bogie's length to each side: right is more than nothing. */
export function bendAt(rails: Rails, s: number, span = 4): number {
  rails.at(s - span, A);
  rails.at(s, B);
  rails.at(s + span, C);
  const [p, q] = [Math.atan2(B.z - A.z, B.x - A.x), Math.atan2(C.z - B.z, C.x - B.x)];
  return wrap(q - p) / span;
}

/** As fast as it may go at `s`, seeing what bends come: each is reached at the pace it can be taken at. */
export function paceAt(rails: Rails, s: number, v: number, dir: 1 | -1 = 1): number {
  const T = TRAMWAY;
  let pace = dir > 0 ? T.top : T.back;
  const look = (v * v) / (2 * T.ease) + 12;
  for (let d = 0; d <= look; d += 3) {
    const bend = Math.abs(bendAt(rails, s + d * dir));
    if (bend < 0.004) continue;
    const there = Math.sqrt(T.bend / bend);
    pace = Math.min(pace, Math.sqrt(there * there + 2 * T.ease * d));
  }
  return pace;
}

/** Its speed after `dt` seconds (backwards: less than nothing), with `room` metres clear in front of its nose. */
export function tramSpeed(
  v: number,
  ask: Pick<Pedals, 'go' | 'brake'>,
  dt: number,
  pace: number,
  room = Infinity,
): number {
  const T = TRAMWAY;
  if (ask.brake > 0.05 && ask.go <= 0.05) {
    if (v > 0) v = Math.max(0, v - T.brake * ask.brake * dt);
    else v = Math.max(-T.back * ask.brake, v - T.pull * 0.6 * dt);
  } else if (ask.go > 0.05) {
    if (v < 0) v = Math.min(0, v + T.brake * dt);
    else if (v < pace * ask.go) v = Math.min(pace * ask.go, v + T.pull * (1.1 - 0.7 * (v / T.top)) * dt);
  } else v -= Math.sign(v) * Math.min(Math.abs(v), T.coast * dt);
  // Too fast for the bend that is coming, or for what stands ahead: it brakes by itself.
  if (v > pace) v = Math.max(pace, v - T.brake * dt);
  const stop = Math.sqrt(2 * T.brake * 0.8 * Math.max(0, room - T.gap));
  if (v > stop) v = Math.max(stop, v - T.brake * 2.4 * dt);
  return v;
}

/** One of a tram's cars: where it stands, by its own two ends on the rails. */
export interface TramCar extends Spot {
  heading: number;
  pitch: number;
}

/** Middle to middle of its three cars from the first one back, and half of each. */
export const TRAM_CARS = [
  { back: 0, half: 4.5 },
  { back: 8.9, half: 4 },
  { back: 17.8, half: 4.5 },
] as const;

/** One car, its two bogies at A and B. */
function between(c: TramCar, half: number): void {
  const [dx, dz] = [A.x - B.x, A.z - B.z];
  const flat = Math.sqrt(dx * dx + dz * dz);
  c.x = (A.x + B.x) / 2;
  c.y = (A.y + B.y) / 2;
  c.z = (A.z + B.z) / 2;
  c.heading = Math.atan2(dz, dx);
  c.pitch = Math.atan2(A.y - B.y, Math.max(flat, half));
}

/** A tram the player drives: a car to whoever asks (its first), and the two behind it. */
export class ToyTram extends ToyCar {
  override readonly steers = false;
  rails: Rails | null = null;
  /** Where the middle of its first car is along them. */
  s = 0;
  /** Clear metres in front of its nose, and behind its tail (whoever knows the traffic says). */
  room = { ahead: Infinity, behind: Infinity };
  readonly cars: TramCar[] = TRAM_CARS.map(() => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0 }));
  /** Joints it has gone over (a click each), and how hard the wheels sing in a bend (0 to 1). */
  clicks = 0;
  song = 0;
  private sway = 0;

  constructor(size: CarSize) {
    super(size);
    // (Until it has rails it stands in a line.)
    this.cars.forEach((c, k) => (c.x = -TRAM_CARS[k]!.back));
  }

  override get stands(): readonly TramCar[] {
    return this.cars;
  }

  /** On to some rails, so far along them. */
  set(rails: Rails, s: number, v = 0): void {
    Object.assign(this, { rails, s, v, lean: 0, dip: 0, wheel: 0 });
    this.sway = 0;
    this.stand();
  }

  /** Somebody else's, whose rails nobody told us of: its cars follow the first one along `way` (m behind its middle). */
  follow(way: (m: number, out: Spot) => void): void {
    this.cars.forEach((c, k) => {
      const { back, half } = TRAM_CARS[k]!;
      way(back - half * 0.62, A);
      way(back + half * 0.62, B);
      between(c, half);
    });
  }

  override put(place: Place, x: number, z: number, up: number, heading: number, v = 0): void {
    if (!this.rails) super.put(place, x, z, up, heading, v);
  }

  override step(place: Place, ask: Pedals, dt: number): void {
    void place;
    this.bumped = 0;
    this.rough = false;
    const { rails } = this;
    if (!rails) {
      this.v = 0;
      return;
    }
    const n = Math.max(1, Math.ceil(dt * 60 - 1e-6));
    const pace = paceAt(rails, this.s, Math.abs(this.v), this.v < 0 ? -1 : 1);
    for (let k = 0; k < n; k++) this.onward(rails, ask, dt / n, pace);
    this.stand();
  }

  private onward(rails: Rails, ask: Pedals, dt: number, pace: number): void {
    const T = TRAMWAY;
    const was = this.v;
    const { ahead, behind } = this.room;
    const front = TRAM_CARS[0].half;
    const tail = TRAM_CARS[2].back + TRAM_CARS[2].half;
    // (At the end of the line there are buffers.)
    const on = rails.round ? ahead : Math.min(ahead, rails.long - this.s - front + T.gap);
    const off = rails.round ? behind : Math.min(behind, this.s - tail + T.gap);
    this.v = tramSpeed(this.v, ask, dt, pace, on);
    if (this.v < 0 && off < T.gap + 0.3) this.v = 0;
    const gone = this.v * dt;
    const joints = (s: number) => Math.floor((s + T.bogie) / T.joint) + Math.floor((s - T.bogie) / T.joint);
    this.clicks += Math.abs(joints(this.s + gone) - joints(this.s));
    this.s += gone;
    this.room.ahead -= gone;
    this.room.behind += gone;
    if (rails.round) this.s -= Math.floor(this.s / rails.long) * rails.long;
    const push = bendAt(rails, this.s) * this.v * this.v;
    this.song +=
      (Math.min(1, Math.max(0, (Math.abs(push) - 0.7) / 1.4)) - this.song) * (1 - Math.exp(-dt / 0.25));
    // Its body swings on its springs, and swings back.
    this.sway += ((push / T.bend) * 0.05 * 42 - this.lean * 42 - this.sway * 3.4) * dt;
    this.lean += this.sway * dt;
    this.dip +=
      (Math.max(-1, Math.min(1, (was - this.v) / dt / 7)) * 0.016 - this.dip) * (1 - Math.exp(-dt / 0.3));
  }

  /** Its cars, each between two places on the rails. */
  private stand(): void {
    const { rails } = this;
    if (!rails) return;
    this.cars.forEach((c, k) => {
      const { back, half } = TRAM_CARS[k]!;
      rails.at(this.s - back + half * 0.62, A);
      rails.at(this.s - back - half * 0.62, B);
      between(c, half);
    });
    const first = this.cars[0]!;
    this.x = first.x;
    this.y = first.y;
    this.z = first.z;
    this.heading = first.heading;
    this.pitch = first.pitch;
    this.roll = 0;
  }
}

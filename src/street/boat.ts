import { MAP_SIZE } from '../data/world';
import { swell } from '../render/waterProps';
import { slide, TURNS, wrap } from './body';
import { ToyCar, type CarSize, type Pedals } from './car';
import type { Place } from './place';

/**
 * How boats go (metres, seconds). A boat isn't held to the way it points as a car is: it has a way on, turns under it,
 * and slides out of the bend; let go and it runs on, slower and slower. Where there is too little water it won't go.
 */
export interface Afloat {
  top: number;
  back: number;
  /** The push of the motor, or of a stroke at its hardest (m/s a second). */
  push: number;
  /** How soon it stops going sideways (s): a keel, or none to speak of. */
  drift: number;
  /** How fast it turns at the most (radians a second), and how soon it does (s). */
  turn: number;
  heave: number;
  /** What it loses of its way by itself, a share a second. */
  drag: number;
  /** Seconds a stroke takes; none: it has a motor. */
  stroke?: number;
}

export const MOTOR: Afloat = { top: 15, back: 4, push: 7.5, drift: 0.6, turn: 1.25, heave: 0.28, drag: 0.1 };
export const OARS: Afloat = {
  top: 5.2,
  back: 1.8,
  push: 8,
  drift: 0.45,
  turn: 1.3,
  heave: 0.3,
  drag: 0.32,
  stroke: 1.15,
};

/** The share of a stroke the oars are in the water. */
const PULL = 0.48;

/** How hard the oars pull `at` this point of a stroke (0 to 1 round): up, and down again, then nothing as they go back. */
export function pull(at: number): number {
  const t = at - Math.floor(at);
  return t < PULL ? Math.sin((t / PULL) * Math.PI) : 0;
}

/** Where an oar is at a point of a stroke: forward (+) to back (-), and how far its blade is out of the water (radians). */
export function sweep(at: number): { reach: number; lift: number } {
  const t = at - Math.floor(at);
  if (t < PULL) return { reach: 0.62 * Math.cos((t / PULL) * Math.PI), lift: 0 };
  const b = (t - PULL) / (1 - PULL);
  return { reach: -0.62 * Math.cos(b * Math.PI), lift: 0.26 * Math.sin(b * Math.PI) };
}

/** The way on it has: along its nose, and out to its right (m/s). */
export interface Way {
  ahead: number;
  aside: number;
  /** Radians a second. */
  spin: number;
}

/** `dt` seconds of a boat on open water: what it has of speed and turn after them. `at` is its stroke's (0 to 1). */
export function sail(w: Way, b: Afloat, ask: Pedals, dt: number, at = 0): Way {
  const row = b.stroke !== undefined;
  const back = ask.brake > 0.05 && ask.go <= 0.05;
  const want = back ? -ask.brake : ask.go > 0.05 ? ask.go : 0;
  const beat = row ? pull(at) * 2 : 1;
  // Strong from rest and dying away towards its top, which is where the water holds it.
  const top = want < 0 ? b.back : b.top * Math.max(0.35, want);
  const share = Math.max(0, 1 - (w.ahead * Math.sign(want)) / top);
  let ahead = w.ahead + want * b.push * share * beat * dt;
  ahead -= ahead * b.drag * (want ? 0.5 : 1) * dt;
  // (Astern while it still runs ahead: the motor holds it back.)
  if (want < 0 && w.ahead > 0) ahead = Math.max(0, ahead - b.push * 0.5 * -want * dt);
  const aside = w.aside * Math.exp(-dt / b.drift);
  // The motor turns it where it stands; the way it has on turns it more. One oar alone turns a rowing boat.
  const bite = row
    ? Math.min(1, 0.25 + Math.abs(ahead) * 0.12 + (want ? 0.35 : 0.5) * beat * 0.6)
    : Math.min(1, 0.3 * Math.abs(want) + 0.13 * Math.abs(ahead));
  const spin =
    w.spin + (ask.steer * b.turn * bite * (ahead < -0.2 ? -1 : 1) - w.spin) * (1 - Math.exp(-dt / b.heave));
  return { ahead, aside, spin };
}

/** How far a motor boat's nose comes up at a speed (radians): over its own wave at first, then down on to it. */
export const rise = (v: number, top: number): number => {
  const k = Math.max(0, v) / top;
  return 0.17 * Math.exp(-(((k - 0.42) / 0.24) ** 2)) + 0.055 * Math.min(1, k * 1.4);
};

/** Is there water under a boat here, deep enough for it? */
export const afloat = (place: Place, x: number, z: number): boolean =>
  place.deep ? place.deep(x, z) : place.floor(x, z, 0.3) === null;

/** A boat the player drives: a car to whoever asks, but on water. */
export class ToyBoat extends ToyCar {
  override readonly steers = false;
  readonly run: Way = { ahead: 0, aside: 0, spin: 0 };
  /** Seconds on the water (it rides the swell by them) and how far it is into a stroke. */
  time = 0;
  at = 0;
  /** How hard each oar works, for show: 0 to 1, left and right. */
  readonly oars = { left: 0, right: 0 };
  /** As far as it may go: the edges of the map. */
  sea = { x0: 16, z0: 16, x1: MAP_SIZE - 16, z1: MAP_SIZE - 16 };

  constructor(
    size: CarSize,
    readonly boat: Afloat,
  ) {
    super(size);
  }

  override put(place: Place, x: number, z: number, up: number, heading: number, v = 0): void {
    void place;
    void up;
    Object.assign(this, { x, z, heading, v, wheel: 0, dip: 0, lean: 0, y: 0 });
    Object.assign(this.run, { ahead: v, aside: 0, spin: 0 });
    this.ride(1);
  }

  /** Could it float here, all of it? */
  floats(place: Place, x: number, z: number, heading: number): boolean {
    const { sea } = this;
    if (x < sea.x0 || z < sea.z0 || x > sea.x1 || z > sea.z1) return false;
    const [c, s] = [Math.cos(heading), Math.sin(heading)];
    const { half, wide } = this.size;
    for (const [u, v] of [
      [half * 0.95, 0],
      [half * 0.45, wide * 0.8],
      [half * 0.45, -wide * 0.8],
      [0, 0],
      [-half * 0.85, wide * 0.75],
      [-half * 0.85, -wide * 0.75],
    ] as const)
      if (!afloat(place, x + c * u - s * v, z + s * u + c * v)) return false;
    return true;
  }

  override step(place: Place, ask: Pedals, dt: number): void {
    this.bumped = 0;
    this.rough = false;
    const n = Math.max(1, Math.ceil(dt * 60 - 1e-6));
    for (let k = 0; k < n; k++) this.beat(place, ask, dt / n);
  }

  private beat(place: Place, ask: Pedals, dt: number): void {
    const { boat, run: w } = this;
    this.time += dt;
    const steer = Math.max(-1, Math.min(1, ask.steer));
    this.wheel += (steer - this.wheel) * (1 - Math.exp(-dt / 0.1));
    if (boat.stroke) {
      const works = ask.go > 0.05 || ask.brake > 0.05 || Math.abs(steer) > 0.05;
      const back = ask.brake > 0.05 && ask.go <= 0.05;
      // Not mid-stroke: it is finished first.
      if (works || (this.at > 0.02 && this.at < 0.98)) this.at += ((back ? -1 : 1) * dt) / boat.stroke;
      this.at -= Math.floor(this.at);
      const hard = Math.max(ask.go, ask.brake);
      this.oars.left +=
        (Math.min(1, hard + Math.max(0, steer)) - this.oars.left) * (1 - Math.exp(-dt / 0.12));
      this.oars.right +=
        (Math.min(1, hard + Math.max(0, -steer)) - this.oars.right) * (1 - Math.exp(-dt / 0.12));
    }
    const was = w.ahead;
    Object.assign(w, sail(w, boat, { ...ask, steer: this.wheel }, dt, this.at));
    // It turns under the way it has on.
    const turn = w.spin * dt;
    const heading = wrap(this.heading + turn);
    if (this.floats(place, this.x, this.z, heading)) {
      this.heading = heading;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const { ahead, aside } = w;
      w.ahead = ahead * c + aside * s;
      w.aside = aside * c - ahead * s;
    } else w.spin = 0;
    this.drift(place, dt);
    this.v = w.ahead;
    const ease = 1 - Math.exp(-dt / 0.2);
    this.dip += (Math.max(-1, Math.min(1, (was - w.ahead) / dt / 12)) * 0.05 - this.dip) * ease;
    this.ride(ease);
  }

  /** Up and down on the swell, its nose up with speed, over into its turns. */
  private ride(ease: number): void {
    const { boat, run: w } = this;
    const [h, roll, pitch] = swell(this.x, this.z, -this.heading, this.time, 1);
    const nose = boat.stroke
      ? 0.02 * pull(this.at) * Math.max(this.oars.left, this.oars.right)
      : rise(w.ahead, boat.top);
    this.pitch += (pitch + nose - this.pitch) * ease;
    // (It comes up about its stern, which stays as deep as it was.)
    this.y = h + Math.max(0, this.pitch) * this.size.half * 0.85;
    this.roll += (roll + w.spin * Math.max(-1, Math.min(1, w.ahead / 6)) * 0.2 - this.roll) * ease;
  }

  /** On by the way it has, along piers and shores and never on to them. */
  private drift(place: Place, dt: number): void {
    const { run: w, around, to } = this;
    const [c, s] = [Math.cos(this.heading), Math.sin(this.heading)];
    const dx = (c * w.ahead - s * w.aside) * dt;
    const dz = (s * w.ahead + c * w.aside) * dt;
    const far = Math.sqrt(dx * dx + dz * dz);
    if (far < 1e-7) return;
    const { half, wide } = this.size;
    const reach = half - wide;
    around.gather(place, this.x, this.z, half + far + 0.2, this.y + 0.1, this.y + 1.3);
    let { x, z } = this;
    let [nx, nz] = [0, 0];
    let hit = false;
    const ends = [reach, 0, -reach];
    let [mx, mz] = [0, 0];
    for (const u of ends) {
      slide(around, { x: x + c * u, z: z + s * u }, dx, dz, wide, to);
      hit ||= to.hit;
      nx += to.nx;
      nz += to.nz;
      mx += to.x - c * u;
      mz += to.z - s * u;
    }
    const [gx, gz] = [mx / 3 - x, mz / 3 - z];
    // Where there is no water straight on, a little to one side of it there may be.
    const go = Math.atan2(gz, gx);
    const long = Math.sqrt(gx * gx + gz * gz);
    let sent = false;
    for (const off of TURNS) {
      const l = long * Math.cos(off);
      const [px, pz] = [x + Math.cos(go + off) * l, z + Math.sin(go + off) * l];
      if (!this.floats(place, px, pz, this.heading)) continue;
      if (off) {
        // It keeps what way it has along the shore.
        const v = (Math.sqrt(w.ahead * w.ahead + w.aside * w.aside) * Math.cos(off)) ** 1;
        if (v > 1.5 && Math.abs(off) > 0.7) this.bumped = Math.max(this.bumped, v * 0.4);
        this.sent(go + off, v);
      }
      [x, z] = [px, pz];
      sent = true;
      break;
    }
    if (!sent) {
      const v = Math.abs(w.ahead);
      if (v > 1) this.bumped = Math.max(this.bumped, v * 0.6);
      w.ahead *= -0.25;
      w.aside = 0;
    }
    if (hit) {
      const n = Math.sqrt(nx * nx + nz * nz) || 1;
      const [vx, vz] = [c * w.ahead - s * w.aside, s * w.ahead + c * w.aside];
      const into = -(vx * nx + vz * nz) / n;
      if (into > 0) {
        if (into > 1.2) this.bumped = Math.max(this.bumped, into);
        const [ox, oz] = [vx + (nx / n) * into * 1.25, vz + (nz / n) * into * 1.25];
        w.ahead = ox * c + oz * s;
        w.aside = oz * c - ox * s;
      }
      // (Held fast between things: it has no way on, whatever its motor does.)
      if (Math.hypot(x - this.x, z - this.z) < far * 0.1) w.ahead *= 0.9;
    }
    this.x = x;
    this.z = z;
  }

  /** It goes that way now, as fast. */
  private sent(way: number, v: number): void {
    const off = way - this.heading;
    this.run.ahead = v * Math.cos(off);
    this.run.aside = v * Math.sin(off);
  }

  /** The nearest place to step ashore from it, on land or a pier; null out on the water. */
  ashore(place: Place, reach = 3.2): { x: number; y: number; z: number } | null {
    const { half, wide } = this.size;
    let best: { x: number; y: number; z: number } | null = null;
    let near = Infinity;
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const [c, s] = [Math.cos(this.heading), Math.sin(this.heading)];
      for (let out = 0.5; out <= reach; out += 0.45) {
        if (out >= near) break;
        const [u, v] = [Math.cos(a) * (half + out), Math.sin(a) * (wide + out)];
        const [x, z] = [this.x + c * u - s * v, this.z + s * u + c * v];
        // (Up on to a pier as well as on to a beach.)
        const y = place.floor(x, z, 1.9);
        if (y === null || y < -0.3) continue;
        near = out;
        best = { x, y, z };
      }
    }
    return best;
  }
}

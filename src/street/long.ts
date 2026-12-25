import { slide, type Moved } from './body';
import { ToyCar, type CarSize, type Drive } from './car';
import type { Place } from './place';

/**
 * Which way the middle of a long one goes in a turn (radians from its nose): it turns about its back wheels, so its
 * middle swings out and its tail follows round inside, as a bus's does.
 */
export function swing(rate: number, rear: number, v: number): number {
  return Math.abs(v) < 0.3 ? 0 : Math.asin(Math.max(-0.95, Math.min(0.95, (rate * rear) / v)));
}

/** No nearer a wall than this share of its width may any of its rounds come (as `body.ts` has it). */
const SQUEEZE = 0.45;

/** A bus, a fire engine, a dustcart: a car too long to be two rounds, so that no lamp post gets in at its side. */
export class LongCar extends ToyCar {
  override readonly long = true;
  /** Where along it its rounds are (m from its middle). */
  private readonly rounds: number[];
  private readonly was = { x: 0, z: 0, heading: 0 };
  private readonly spots: Moved[];
  /** Walls that end below this are under it (m). */
  low = 0;

  constructor(size: CarSize, feel: Drive) {
    super(size, feel);
    const reach = size.half - size.wide;
    const n = Math.max(2, Math.ceil((reach * 2) / (size.wide * 1.25)) + 1);
    this.rounds = [...Array(n).keys()].map((k) => -reach + (2 * reach * k) / (n - 1));
    this.spots = this.rounds.map(() => ({ x: 0, z: 0, nx: 0, nz: 0, hit: false }));
  }

  override put(place: Place, x: number, z: number, up: number, heading: number, v = 0): void {
    super.put(place, x, z, up, heading, v);
    this.low = this.y + this.feel.step;
    this.remember();
  }

  /**
   * What it can step on to is under it, and so is what its tail still lies over when its wheels have dropped off a
   * deck or a kerb: that is no wall inside it all at once, for it to stick on.
   */
  private lie(place: Place): number {
    const low = this.y + this.feel.step;
    if (low < this.low) {
      const [c, s] = [Math.cos(this.heading), Math.sin(this.heading)];
      let top = low;
      for (const u of this.rounds)
        for (const v of [0, this.size.wide * 0.8, -this.size.wide * 0.8])
          top = Math.max(
            top,
            (place.floor(this.x + c * u - s * v, this.z + s * u + c * v, this.low) ?? low) + 0.005,
          );
      this.low = Math.min(this.low, top);
    } else this.low = low;
    return this.low;
  }

  /**
   * What stands round it, `r` metres about. Up a hill its nose is higher than its middle is, and what is under that,
   * a kerb or the bank beside the road, is no wall either.
   */
  private gather(place: Place, r: number): void {
    const { half } = this.size;
    const { walls } = this.around;
    this.around.gather(place, this.x, this.z, r, this.lie(place), this.y + 1.4);
    const rise = Math.tan(this.pitch);
    if (Math.abs(rise) < 0.02) return;
    const [c, s] = [Math.cos(this.heading), Math.sin(this.heading)];
    const { step } = this.feel;
    const top =
      Math.max(this.y, place.floor(this.x, this.z, this.y + step) ?? 0) + step + Math.abs(rise) * 1.5;
    const under = (x: number, z: number) =>
      rise * Math.max(-half, Math.min(half, (x - this.x) * c + (z - this.z) * s));
    let n = 0;
    for (const w of walls) {
      // (A bank comes in slices, each as high as the upper end of it.)
      const [a, b] = [under(w.ax, w.az), under(w.bx, w.bz)];
      if (w.y1 > top + (w.y1 - w.y0 < 0.51 ? Math.max(a, b) : Math.min(a, b))) walls[n++] = w;
    }
    walls.length = n;
  }

  private remember(): void {
    this.was.x = this.x;
    this.was.z = this.z;
    this.was.heading = this.heading;
  }

  protected override slip(rate: number): number {
    return swing(rate, this.size.axle, this.v);
  }

  /** The tightest any of its rounds is, stood so. */
  private tight(x: number, z: number, heading: number): number {
    const [c, s] = [Math.cos(heading), Math.sin(heading)];
    let d = this.size.wide;
    for (const u of this.rounds) d = Math.min(d, this.around.clearance(x + c * u, z + s * u, d));
    return d;
  }

  /** Working its way round what it is up against, all of it has to have room. */
  protected override shuffle(place: Place, aim: number, dt: number): void {
    const { was } = this;
    super.shuffle(place, aim, dt);
    this.gather(place, this.size.half + 0.6);
    if (this.tight(this.x, this.z, this.heading) < this.tight(was.x, was.z, was.heading) - 1e-4) {
      this.way += was.heading - this.heading;
      Object.assign(this, was);
    } else this.remember();
  }

  protected override go(place: Place, dx: number, dz: number): boolean {
    const { half, wide } = this.size;
    const { rounds, spots, around } = this;
    const far = Math.sqrt(dx * dx + dz * dz);
    this.gather(place, half + far + 0.2);
    let { x, z, heading } = this;
    let [mx, mz] = [dx, dz];
    let [nx, nz] = [0, 0];
    let hit = false;
    let wet = false;
    // Each round slides along what it meets, and the whole is laid as near to where they came as it will go; again,
    // until they agree.
    for (let turn = 0; turn < 4; turn++) {
      const [c, s] = [Math.cos(heading), Math.sin(heading)];
      let met = false;
      let [sx, sz, along, across] = [0, 0, 0, 0];
      rounds.forEach((u, k) => {
        const to = slide(around, { x: x + c * u, z: z + s * u }, mx, mz, wide, spots[k]!);
        met ||= to.hit;
        sx += to.x;
        sz += to.z;
        nx += to.nx;
        nz += to.nz;
      });
      if (!met) {
        x += mx;
        z += mz;
        break;
      }
      hit = true;
      x = sx / rounds.length;
      z = sz / rounds.length;
      rounds.forEach((u, k) => {
        along += u * (spots[k]!.x - x);
        across += u * (spots[k]!.z - z);
      });
      heading = Math.atan2(across, along);
      [mx, mz] = [0, 0];
    }
    if (hit) {
      const n = Math.sqrt(nx * nx + nz * nz) || 1;
      this.wall.x = nx / n;
      this.wall.z = nz / n;
      const into = -(Math.cos(this.way) * nx + Math.sin(this.way) * nz) / n;
      const v = Math.abs(this.v) * Math.max(0, into * Math.sign(this.v));
      if (v > 1.2) this.bumped = Math.max(this.bumped, v);
      this.v *= 1 - Math.min(1, Math.max(0, into * Math.sign(this.v))) * 1.1;
      // Wedged: it stays as it stood.
      const now = this.tight(x, z, heading);
      const { was } = this;
      if (now < wide * SQUEEZE && now < this.tight(was.x, was.z, was.heading)) {
        ({ x, z, heading } = was);
        this.v *= -0.1;
      }
    }
    if (place.floor(x, z, this.y + this.feel.step) === null || this.wet(place, x, z, heading)) {
      if (Math.abs(this.v) > 1.2) this.bumped = Math.max(this.bumped, Math.abs(this.v) * 0.6);
      this.v *= -0.15;
      wet = true;
      this.wall.x = -Math.cos(this.way);
      this.wall.z = -Math.sin(this.way);
      ({ x, z, heading } = this.was);
    }
    this.x = x;
    this.z = z;
    this.way += heading - this.heading;
    this.heading = heading;
    this.remember();
    return hit || wet;
  }
}

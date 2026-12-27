import { chuteY, leanOf, onLot, onMap, SLIDE, WATER, type Lot } from './plot';

/**
 * Somebody on the slide of the mayor's house (docs/plans/mayors-house.md): out of the bedroom window, down the waves, a
 * short way through the air, and into the pond with a splash, or on to the grass with a bounce. The same for the player
 * in the street, and for the small one who is seen from the map.
 */

export interface RideAt {
  x: number;
  y: number;
  z: number;
  /** As the street has it: (cos, sin) of it is (x, z). */
  heading: number;
  speed: number;
}

/** Seconds: getting ready, down, through the air, and until they are on their feet. */
const T = { ready: 0.45, down: 1.5, fly: 0.42, sits: 0.85 };
/** So far beyond its end they land (m). */
const FAR = { pond: 2.2, grass: 1.5 };

export class Ride {
  private t = 0;
  private landed = false;
  /** How high the lot's grass lies there. */
  private readonly lot: Lot;
  private readonly pond: boolean;
  private readonly lean: number;
  /** Down, and on to the water or the grass: heard and seen once. */
  onLand: () => void = () => undefined;

  constructor(lot: Lot, home: { did: readonly string[]; straight: number }) {
    this.lot = lot;
    this.pond = home.did.includes('pond');
    this.lean = leanOf(home.straight);
  }

  /** Do they come down in water? */
  get wet(): boolean {
    return this.pond;
  }
  /** Where they come down. */
  get end(): RideAt {
    return this.at(SLIDE.x + SLIDE.out + (this.pond ? FAR.pond : FAR.grass), this.pond ? 0.05 : 0, 0);
  }
  get heading(): number {
    return -this.lot.yaw;
  }
  /** How long they have been at it (s). */
  get time(): number {
    return this.t;
  }
  get done(): boolean {
    return this.t >= T.ready + T.down + T.fly + T.sits;
  }
  /** Are they on their behind? (All the way, and a moment after.) */
  get sits(): boolean {
    return !this.done;
  }
  /** (A door is walked through; nobody climbs here.) */
  readonly climbs = false;

  private at(u: number, y: number, speed: number): RideAt {
    const p = onMap(this.lot, u, SLIDE.z);
    return { x: p.x, y: this.lot.y + y, z: p.z, heading: this.heading, speed };
  }

  /** `dt` seconds on. */
  on(dt: number): RideAt {
    this.t += dt;
    const { h, out, x } = SLIDE;
    let t = this.t - T.ready;
    if (t <= T.down) {
      // They let go, and it goes faster and faster.
      const k = Math.max(0, t / T.down);
      const u = k * k * (1.6 - 0.6 * k);
      const y = chuteY(h, u);
      return this.at(x + u * out + y * this.lean, y, 0);
    }
    t -= T.down;
    const far = this.pond ? FAR.pond : FAR.grass;
    const [from, to] = [chuteY(h, 1), this.pond ? 0.05 : 0];
    if (t <= T.fly) {
      const k = t / T.fly;
      return this.at(x + out + far * k, from + (to - from) * k + Math.sin(k * Math.PI) * 0.35, 0);
    }
    if (!this.landed) {
      this.landed = true;
      this.onLand();
    }
    t -= T.fly;
    // In the water they go under a little and come up; on the grass they bounce, twice.
    const up = this.pond
      ? -0.45 * Math.exp(-t * 4.5) * Math.sin(t * 9)
      : Math.abs(Math.sin(Math.min(1, t / 0.6) * Math.PI * 2)) * (t < 0.3 ? 0.3 : 0.1);
    return this.at(x + out + far, to + up, 0);
  }
}

/** How deep the pond is where it is deepest, for somebody who stands in it (m): to the knees. */
const DEEP = 0.42;
/** How far down in the pond somebody stands who is walking there: nothing at its edge, or up in the air over it. */
export function wade(lot: Lot, x: number, y: number, z: number): number {
  if (y - lot.y > WATER.y + 0.4) return 0;
  const p = onLot(lot, x, z);
  const off = Math.hypot((p.x - WATER.x) / WATER.rx, (p.z - WATER.z) / WATER.rz);
  return DEEP * Math.min(1, Math.max(0, (1 - off) * 5));
}

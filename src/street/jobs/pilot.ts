import type { Pedals } from '../car';
import { wrap } from '../body';
import type { Follow } from './cityMap';
import type { Stop } from './types';

/**
 * A plain driver who follows the arrows with a thumb and two pedals, for the tests and the tools: what a careful player
 * does, no more. It looks a little ahead along the line, slows for corners and for what is in front, and stops in the
 * ring; stuck, it backs out with the wheel over.
 */
export class Pilot {
  private stuck = 0;
  private back = 0;
  private way: 1 | -1 = 1;
  private readonly p = { x: 0, y: 0, z: 0, heading: 0 };

  constructor(
    /** As fast as they dare (m/s). */
    readonly top = 17,
  ) {}

  /** `clear` is how far it is to whatever stands ahead (m), or Infinity. */
  drive(
    car: { x: number; z: number; heading: number; v: number },
    follow: Follow,
    to: Stop | null,
    dt: number,
    clear = Infinity,
    /** How far to the left of the line to keep (m): round a queue on the empty side of the road. */
    aside = 0,
  ): Pedals {
    const { p } = this;
    this.stuck = Math.abs(car.v) < 0.5 ? this.stuck + dt : 0;
    if (this.back > 0) {
      this.back -= dt;
      return { go: 0, brake: 1, steer: this.way * 0.8 };
    }
    const left = to ? Math.hypot(to.x - car.x, to.z - car.z) : Infinity;
    if (this.stuck > 2.4 && !(to && left < to.r)) {
      this.stuck = 0;
      this.back = 1.1;
      this.way = this.way === 1 ? -1 : 1;
    }
    const look = 5 + Math.abs(car.v) * 0.55;
    if (!follow.ahead(look, p)) {
      if (to) Object.assign(p, { x: to.x, z: to.z });
      else Object.assign(p, { x: car.x + Math.cos(car.heading), z: car.z + Math.sin(car.heading) });
    }
    else if (aside) {
      p.x += Math.sin(p.heading) * aside;
      p.z -= Math.cos(p.heading) * aside;
    }
    const off = wrap(Math.atan2(p.z - car.z, p.x - car.x) - car.heading);
    // How much the way bends further on says how fast to take it.
    let bend = Math.abs(off);
    const now = p.heading;
    for (const m of [12, 20, 30])
      if (follow.ahead(m, p)) bend = Math.max(bend, Math.abs(wrap(p.heading - now)) * (m > 25 ? 0.7 : 1));
    let want = Math.max(5.5, this.top - bend * 10);
    if (to && left < 45) want = Math.min(want, Math.max(0, (left - to.r * 0.4) * 0.55));
    if (aside) want = Math.min(want, 10);
    if (clear < 30) want = Math.min(want, Math.max(0, (clear - 4.5) * 0.7));
    const steer = Math.max(-1, Math.min(1, off * 1.9));
    if (car.v > want + 1) return { go: 0, brake: Math.min(1, (car.v - want) / 6), steer };
    return { go: car.v < want ? Math.min(1, 0.35 + (want - car.v) / 6) : 0, brake: 0, steer };
  }
}

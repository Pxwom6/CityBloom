import type { Stranger } from '../src/render/roadFlow';
import { ToyCar } from '../src/street/car';
import { CityPlace } from '../src/street/cityPlace';
import { Follow, type CityMap } from '../src/street/jobs/cityMap';
import { Pilot } from '../src/street/jobs/pilot';
import type { Me, Stop } from '../src/street/jobs/types';
import type { StreetTown } from './streetTown';

/** The street's own car in a real town, among its own traffic, at the hands of a plain driver (`Pilot`). */
export const DT = 1 / 30;
const SEDAN = { half: 2.2, wide: 0.88, axle: 1.35 };

export class Driver {
  readonly place: CityPlace;
  readonly car = new ToyCar(SEDAN);
  readonly stranger: Stranger = { x: 0, z: 0, heading: 0, ...SEDAN };
  readonly pilot = new Pilot();
  follow: Follow | null = null;
  to: Stop | null = null;
  private off = 0;

  constructor(
    readonly town: StreetTown,
    readonly map: CityMap,
    at: { x: number; z: number; heading: number },
  ) {
    this.place = new CityPlace(town.city);
    this.place.look(at.x, at.z);
    this.car.put(this.place, at.x, at.z, town.world.ground.h(at.x, at.z) + 3, at.heading);
    town.flow.strangers.push(this.stranger);
  }

  get me(): Me {
    const { x, z, heading, v, bumped, rough } = this.car;
    return { x, z, heading, speed: v, driving: true, bump: bumped, rough };
  }

  /** Seconds they have sat behind somebody, and seconds more they keep to the other side to get past. */
  private held = 0;
  private passing = 0;

  /** How far it is to the tail of whatever is ahead in the way, `left` metres to the left of straight on. */
  clear(left = 0): number {
    const { car } = this;
    const [c, s] = [Math.cos(car.heading), Math.sin(car.heading)];
    let best = Infinity;
    for (const m of this.town.flow.movers) {
      if (m.gone || m.size < 0.6 || Math.abs(m.x - car.x) > 45 || Math.abs(m.z - car.z) > 45) continue;
      const [dx, dz] = [m.x - car.x, m.z - car.z];
      const on = dx * c + dz * s;
      if (on > 0 && Math.abs(dz * c - dx * s + left) < 1.9) best = Math.min(best, on - m.half - SEDAN.half);
    }
    return best;
  }

  /** A thirtieth of a second towards `to`, by the arrows. */
  step(to: Stop | null, follow?: Follow | null): void {
    const { car, map, town } = this;
    if (follow) this.follow = follow;
    else if (to && (to !== this.to || this.off > 1)) {
      const way = map.route(car, to);
      this.follow = way && new Follow(way);
      this.off = 0;
    }
    this.to = to;
    town.step(8 * DT);
    this.place.look(car.x, car.z);
    this.follow?.move(car.x, car.z);
    this.off = this.follow && this.follow.off > 14 ? this.off + DT : 0;
    // Out round a queue, as anybody would, when there is room on the other side.
    const ahead = this.clear();
    this.held = Math.abs(car.v) < 3 && ahead < 9 ? this.held + DT : 0;
    this.passing -= DT;
    const room = this.clear(3.8) > 26;
    if (this.held > 0.8 && room) this.passing = 2.5;
    else if (this.passing > 0 && ahead < 14 && room) this.passing = Math.max(this.passing, 0.6);
    const aside = this.passing > 0 && room ? 3.8 : 0;
    const ask = this.follow
      ? this.pilot.drive(car, this.follow, to, DT, aside ? this.clear(3.8) : ahead, aside)
      : { go: 0, brake: 1, steer: 0 };
    car.step(this.place, ask, DT, (x, z) => town.roads.onRoad(x, z, 0.5));
    Object.assign(this.stranger, { x: car.x, z: car.z, heading: car.heading });
  }

  done(): void {
    this.town.flow.strangers.length = 0;
  }
}

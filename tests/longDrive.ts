import { CityPlace } from '../src/street/cityPlace';
import type { ToyCar } from '../src/street/car';
import { lead, turnedRound } from '../src/street/guide';
import { laneFor } from '../src/street/rescue';
import { along, tour } from '../src/street/tour';
import type { StreetTown } from './streetTown';

/** Five towns, small and large, flat and hilly, with dead ends, rivers and bridges. */
export const TOWNS = [
  'Saves/Ashton.citybloom',
  'Saves/Town20k.citybloom',
  'public/demo.citybloom',
  'Saves/legacy/v34-coast.citybloom',
  'Saves/legacy/v24-river.citybloom',
];
/** Within so far of a spot for so long is a stop (m, s). */
const STOP = { near: 2, after: 5 };

export interface Halt {
  at: string;
  long: number;
  x: number;
  z: number;
  /** Somebody stood in its way. */
  traffic: boolean;
  why: string;
}

/** `minutes` with Go held and nobody steering, in the town's traffic, and every stop on the way. */
export function drives(town: StreetTown, b: ToyCar, seed: number, minutes: number) {
  const { flow, world } = town;
  const place = new CityPlace(town.city);
  const me = { x: 0, z: 0, heading: 0, half: b.size.half, wide: b.size.wide };
  flow.strangers.length = 0;
  flow.strangers.push(me);
  const p = along(tour(world, { seed, length: 200, by: 'lane' }), 20);
  place.look(p.x, p.z);
  b.put(place, p.x, p.z, p.y + 3, p.heading);
  const start = laneFor(world, flow.shape, place, b);
  if (start) b.put(place, start.x, start.z, start.y + 1, start.heading);
  const stops: Halt[] = [];
  const lifts: Halt[] = [];
  let [metres, turns] = [0, 0];
  const spot = { x: b.x, z: b.z, since: 0, waits: 0 };
  const onRoad = (x: number, z: number) => town.roads.onRoad(x, z, 0.4);
  const rate = 30;
  /** Whoever stands by it: in front, or against its side. */
  const by = () => {
    const [c, s] = [Math.cos(b.heading), Math.sin(b.heading)];
    return flow.movers.filter((m) => {
      if (m.gone || Math.abs(m.y - b.y) > 3) return false;
      const [dx, dz] = [m.x - b.x, m.z - b.z];
      const u = Math.max(0, dx * c + dz * s - b.size.half);
      return Math.abs(dx * c + dz * s) < b.size.half + m.half + 4 && u >= 0 && Math.abs(dz * c - dx * s) < 4;
    });
  };
  const halt = (k: number): Halt => ({
    at: `${Math.floor(k / rate / 60)}:${String(Math.floor(k / rate) % 60).padStart(2, '0')}`,
    long: (k - spot.since) / rate,
    x: b.x,
    z: b.z,
    traffic: spot.waits > (k - spot.since) * 0.4,
    why: `h ${b.heading.toFixed(2)} guide ${b.guide?.heading.toFixed(2) ?? '-'} beside ${b.beside} by it ${by().length} rough ${b.rough}`,
  });
  for (let k = 0; k < rate * 60 * minutes; k++) {
    Object.assign(me, { x: b.x, z: b.z, heading: b.heading });
    town.step(8 / rate);
    place.look(b.x, b.z);
    lead(world, flow.shape, b, flow.movers, 8, 1 / rate);
    const was = { x: b.x, z: b.z };
    b.step(place, { go: 1, brake: 0, steer: 0 }, 1 / rate, onRoad);
    if (process.env.TRACE) {
      const [tx, tz, r, from = 0, till = 1e9] = process.env.TRACE.split(',').map(Number) as number[];
      if (k % 10 === 0 && k / rate >= from! && k / rate < till! && Math.hypot(b.x - tx!, b.z - tz!) < r!)
        console.log((k / rate).toFixed(1), b.x.toFixed(1), b.z.toFixed(1), 'h', b.heading.toFixed(2), 'v', b.v.toFixed(1), 'w', b.wheel.toFixed(2), 'g', b.guide ? `${b.guide.heading.toFixed(2)} ${b.guide.top.toFixed(1)} end ${b.guide.ends.toFixed(0)}` : '-', 'by', b.beside, 'q', b.queued.toFixed(1), 'held', b.held.toFixed(1), b.strayed ? 'strayed' : '', 'near', by().map((m) => `${m.kind}${m.x.toFixed(0)},${m.z.toFixed(0)}h${m.heading.toFixed(1)}v${(m.v * 8).toFixed(1)}`).join(' '));
    }
    metres += Math.hypot(b.x - was.x, b.z - was.z);
    if (b.queued > 0 || by().length) spot.waits++;
    if (Math.hypot(b.x - spot.x, b.z - spot.z) > STOP.near) {
      if ((k - spot.since) / rate > STOP.after) stops.push(halt(k));
      Object.assign(spot, { x: b.x, z: b.z, since: k, waits: 0 });
    }
    if (b.ends) {
      const to = turnedRound(world, flow.shape, place, b);
      if (to) {
        turns++;
        b.put(place, to.x, to.z, to.y + 1, to.heading);
      }
      continue;
    }
    if (!b.lost) continue;
    const to = laneFor(world, flow.shape, place, b);
    if (!to) continue;
    lifts.push(halt(k));
    b.put(place, to.x, to.z, to.y + 1, to.heading);
  }
  flow.strangers.length = 0;
  return { metres, stops, lifts, turns };
}

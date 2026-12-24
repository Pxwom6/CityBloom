import type { RoadShape, Join } from '../render/roadShape';
import type { Leg } from '../sim/systems/graph';
import { wrap } from './body';
import { Track, type Spot } from './tram';

/** The rails lie so far over the road's own height as everything on the roads is drawn (m). */
const LIFT = 0.25;
/** Metres between the places a line of rails is laid through. */
const STEP = 1.5;

/**
 * A tram line's rails, as the city's trams run on them (`LoopLines`): one ring, or, where trams change ends, a line of
 * rails from one end to the next, each beginning where the last leaves off, over the crossover behind the tram.
 */
export function railsOf(line: { legs: readonly Leg[]; joins: readonly Join[] }, shape: RoadShape): Track[] {
  const { legs, joins } = line;
  const n = legs.length;
  const ends = joins.flatMap((j, i) => (j.flip ? [i] : []));
  const p: Spot = { x: 0, y: 0, z: 0 };
  const lay = (from: number, count: number, start: Join | null): Track => {
    const pts: number[] = [];
    const put = () => {
      const k = pts.length - 3;
      if (k >= 0 && (pts[k]! - p.x) ** 2 + (pts[k + 2]! - p.z) ** 2 < 0.25) return;
      pts.push(p.x, p.y + LIFT, p.z);
    };
    const over = (j: Join) => {
      const steps = Math.max(1, Math.ceil(j.length / STEP));
      for (let k = 0; k <= steps; k++) {
        shape.joinPoint(j, (j.length * k) / steps, p);
        put();
      }
    };
    if (start) over(start);
    for (let k = 0; k < count; k++) {
      const i = (from + k) % n;
      const last = start && k === count - 1;
      const [leg, into, out] = [legs[i]!, joins[(i - 1 + n) % n]!, joins[i]!];
      const long = Math.abs(leg.s1 - leg.s0);
      const [t0, t1] = [Math.min(long, into.lead), last ? long : long - out.cut];
      const steps = Math.max(1, Math.ceil((t1 - t0) / STEP));
      if (t1 > t0)
        for (let q = 0; q <= steps; q++) {
          shape.legPoint(leg, t0 + ((t1 - t0) * q) / steps, out.offA, p);
          put();
        }
      if (!last) over(out);
    }
    return new Track(pts, !start);
  };
  if (!ends.length) return [lay(0, n, null)];
  return ends.map((e, k) => {
    const next = ends[(k + 1) % ends.length]!;
    return lay((e + 1) % n, ((next - e - 1 + n) % n) + 1, joins[e]!);
  });
}

/** Which of some rails something stands on, pointing the way they run, and how far along. */
export function railsAt(tracks: readonly Track[], x: number, z: number, heading: number) {
  let best: { track: Track; s: number; d: number } | null = null;
  const [a, b]: [Spot, Spot] = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 0 },
  ];
  for (const track of tracks) {
    const { s, d } = track.nearest(x, z, (at) => {
      track.at(at - 1, a);
      track.at(at + 1, b);
      return Math.abs(wrap(Math.atan2(b.z - a.z, b.x - a.x) - heading)) < 1;
    });
    if (!best || d < best.d) best = { track, s, d };
  }
  return best && best.d < 6 ? best : null;
}

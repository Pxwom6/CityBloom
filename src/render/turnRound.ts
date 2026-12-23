import type { ClientWorld } from '../client/world';
import { ROAD_TYPES, isRail } from '../data/roads';
import type { Leg } from '../sim/systems/graph';

/** A leg of a loop, and whether the line calls at the end of it. */
export interface Call {
  leg: Leg;
  stop: boolean;
}

/** The farthest one goes to turn round without doing it in the road (m, there and back). */
const FARTHEST = 900;
/**
 * A tram drives on this far to change ends, short of any junction (m): its own length, the crossover behind it, and
 * the half of the next one standing at the stop.
 */
const RUN_ON = 60;
const CLEAR = 14;
/** A corner costs this much more than its length, so the way round has few of them. */
const CORNER = 15;

/**
 * A line's way round as it is driven. The sim's goes from stop to stop by the shortest road, which at the far end
 * of a line means back the way it came from the very place it stands. No bus does that in the road: from such a stop
 * it drives on, round a block and back past (or straight on with its route, where the block brings it out ahead),
 * round a roundabout, or to the end of a street that goes nowhere. A tram, the same at both ends, only runs on past the stop and comes back from there.
 * Where there is none of these it turns where it stands, as a last resort.
 * Display only: its stops, times and riders are the sim's.
 */
export function turnRound(world: ClientWorld, calls: readonly Call[], tram: boolean): Call[] {
  const { net } = world;
  const segs = world.netState.segments;
  const n = calls.length;
  const legs = calls.map((c) => ({ ...c.leg }));
  const skip = new Set<number>();
  const after = new Map<number, Leg[]>();
  for (let i = 0; i < n; i++) {
    const a = legs[i]!;
    const k = (i + 1) % n;
    const b = legs[k]!;
    if (n < 2 || skip.has(i) || a.seg !== b.seg || Math.abs(a.s1 - b.s0) >= 0.5) continue;
    const fwd = a.s1 >= a.s0;
    if (fwd === b.s1 >= b.s0) continue;
    // (At the end of a street already.)
    const len = net.curve(a.seg).length;
    if (a.s1 < 0.05 || a.s1 > len - 0.05) continue;
    // Does the way on from here lead off the far end of this street, with no call before it?
    const next = legs[(k + 1) % n]!;
    const through = !calls[k]!.stop && (fwd ? b.s1 < 0.05 : b.s1 > len - 0.05) && next.seg !== b.seg;
    const end = net.segmentsAt(fwd ? segs.get(a.seg)!.b : segs.get(a.seg)!.a).length === 1;
    if (tram && (fwd ? len - a.s1 : a.s1) - (end ? 1 : CLEAR) >= RUN_ON) {
      const on = a.s1 + (fwd ? RUN_ON : -RUN_ON);
      after.set(i, [{ seg: a.seg, s0: a.s1, s1: on }]);
      b.s0 = on;
      continue;
    }
    const way = wayBack(world, a.seg, a.s1, fwd, through ? next.seg : null, tram);
    if (!way) continue;
    after.set(i, way.legs);
    if (way.through) skip.add(k);
    else b.s0 = fwd ? len : 0;
  }
  const out: Call[] = [];
  for (let i = 0; i < n; i++) {
    if (!skip.has(i)) out.push({ leg: legs[i]!, stop: calls[i]!.stop });
    for (const leg of after.get(i) ?? []) out.push({ leg, stop: false });
  }
  return out;
}

/**
 * From `s` along street `seg`, the short way round to it from its other end or, where the line goes on from the
 * end behind (`on`: the road it takes there), to that end. Null if there is none near.
 */
function wayBack(
  world: ClientWorld,
  seg: number,
  s: number,
  fwd: boolean,
  on: number | null,
  tram: boolean,
): { legs: Leg[]; through: boolean } | null {
  const { net, netState } = world;
  const from = netState.segments.get(seg)!;
  const len = net.curve(seg).length;
  const ahead = fwd ? from.b : from.a;
  const behind = fwd ? from.a : from.b;
  const first: Leg = { seg, s0: s, s1: fwd ? len : 0 };
  const left = Math.abs(first.s1 - s);
  const may = (id: number, by: number): boolean => {
    const x = netState.segments.get(id)!;
    if (isRail(x.type) || !ROAD_TYPES[x.type].access || (tram && !x.tram)) return false;
    return !x.oneway || (x.oneway === 1 ? x.a : x.b) === by;
  };
  // Outwards from the end ahead, a street at a time and never back along the one just come by.
  interface Step {
    seg: number;
    to: number;
    d: number;
    was: Step | null;
  }
  const legsTo = (at: Step): Leg[] => {
    const legs: Leg[] = [];
    for (let x: Step | null = at; x?.was; x = x.was) {
      const r = netState.segments.get(x.seg)!;
      const l = net.curve(x.seg).length;
      legs.unshift({ seg: x.seg, s0: r.b === x.to ? 0 : l, s1: r.b === x.to ? l : 0 });
    }
    return legs;
  };
  const best = new Map<string, number>();
  const open: Step[] = [{ seg, to: ahead, d: left, was: null }];
  // Somewhere to turn and come back the same way: a street's end, or a roundabout.
  let place: Step | null = null;
  while (open.length) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (open[i]!.d < open[k]!.d) k = i;
    const at = open.splice(k, 1)[0]!;
    if (place && at.d > place.d * 2) break;
    const back = at.was && at.to === ahead && at.seg !== seg;
    if (back || (at.was && on !== null && at.to === behind && at.seg !== on))
      return { legs: [first, ...legsTo(at)], through: !back };
    const here = net.segmentsAt(at.to);
    if (!place && at.d < FARTHEST / 2 && (here.length === 1 || netState.nodes.get(at.to)?.roundabout)) {
      let twoWay = true;
      for (let x: Step | null = at; x?.was; x = x.was) twoWay &&= !netState.segments.get(x.seg)!.oneway;
      if (twoWay) place = at;
    }
    for (const id of here) {
      if (id === at.seg || id === seg || !may(id, at.to)) continue;
      const r = netState.segments.get(id)!;
      const to = r.a === at.to ? r.b : r.a;
      const d = at.d + net.curve(id).length + CORNER;
      const key = `${id}:${to}`;
      if (d > FARTHEST || (best.get(key) ?? Infinity) <= d) continue;
      best.set(key, d);
      open.push({ seg: id, to, d, was: at });
    }
  }
  if (!place) return null;
  const out = legsTo(place);
  const home = [...out].reverse().map((l) => ({ seg: l.seg, s0: l.s1, s1: l.s0 }));
  return { legs: [first, ...out, ...home], through: false };
}

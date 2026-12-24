import type { ClientWorld } from '../client/world';
import { isRail, ROAD_TYPES } from '../data/roads';
import { INNER, OUTER, type RoadShape } from '../render/roadShape';
import { wrap } from './body';
import { DRIVE, type Drive, type ToyCar } from './car';

/** Where the road goes on ahead of a car whose wheel is left alone. */
export interface Guide {
  /** The way to point to come on to its lane and stay there (radians). */
  heading: number;
  /** As fast as what is coming can be taken (m/s). */
  top: number;
}

/** How far off its road, and how far askew of it, a car still counts as driving along it (m, radians). */
const NEAR = { off: 2.2, askew: 0.95 };
/** One that has come off it with nobody steering looks for it from further away. */
const STRAYED = 34;
/** It steers for a place on its lane so far ahead: metres, and seconds of the way it goes. */
const AIM = { least: 5, by: 0.24 };
/** Bends are looked for every so many metres (m), and slowed down for this gently (m/s a second). */
const LOOK = { every: 5, slow: 13 };
/** As slow as it takes the sharpest corner. */
const CORNER = 6.5;
/** On over a junction as good as straight; if there is no such way, the nearest turn, right rather than left. */
const STRAIGHT = 0.6;
const MOST = 2.4;

/** A road and the way along it, from `s` on. */
interface Leg {
  seg: number;
  dir: 1 | -1;
  s: number;
}
interface At {
  x: number;
  z: number;
  /** Which way the lane runs there. */
  way: number;
}

/** The lane ahead of a car, on the lines the traffic keeps to: as far as anybody asks. */
class Ahead {
  private readonly legs: Leg[] = [];

  constructor(
    private readonly world: ClientWorld,
    private readonly shape: RoadShape,
    from: Leg,
    private readonly car: { x: number; z: number },
  ) {
    this.legs.push(from);
  }

  /** The middle of the lane `far` metres on. */
  at(far: number): At {
    const { net } = this.world;
    let k = 0;
    for (; k < 8; k++) {
      const leg = this.legs[k]!;
      const { length } = net.curve(leg.seg);
      const left = leg.dir > 0 ? length - leg.s : leg.s;
      if (far <= left) return this.on(leg, leg.s + leg.dir * far);
      far -= left;
      this.legs[k + 1] ??= this.next(leg);
    }
    const last = this.legs[k]!;
    return this.on(last, last.s);
  }

  private on(leg: Leg, s: number): At {
    const { net, netState } = this.world;
    const curve = net.curve(leg.seg);
    const p = curve.pointAt(s);
    const t = curve.tangentAt(s);
    const sd = netState.segments.get(leg.seg)!;
    // Which of its lanes: the one the car is nearer to.
    const right = (this.car.x - p.x) * -t.z + (this.car.z - p.z) * t.x;
    let lane = 0;
    let least = Infinity;
    for (const line of [INNER, OUTER]) {
      const o = this.shape.offset(leg.seg, line) * (sd.oneway ? 1 : leg.dir);
      if (Math.abs(right - o) < least - 0.01) [lane, least] = [o, Math.abs(right - o)];
    }
    return { x: p.x - t.z * lane, z: p.z + t.x * lane, way: Math.atan2(t.z * leg.dir, t.x * leg.dir) };
  }

  /** The road after this one: as good as straight on, or round the corner; at a dead end, back the way it came. */
  private next(leg: Leg): Leg {
    const { net, netState } = this.world;
    const sd = netState.segments.get(leg.seg)!;
    const { length } = net.curve(leg.seg);
    const end = leg.dir > 0 ? length : 0;
    const t = net.curve(leg.seg).tangentAt(end);
    const out = Math.atan2(t.z * leg.dir, t.x * leg.dir);
    const node = leg.dir > 0 ? sd.b : sd.a;
    let best: Leg = { seg: leg.seg, dir: leg.dir > 0 ? -1 : 1, s: end };
    let least = Infinity;
    for (const id of net.segmentsAt(node)) {
      const to = netState.segments.get(id);
      if (id === leg.seg || !to || !drivable(this.world, id)) continue;
      const dir: 1 | -1 = to.a === node ? 1 : -1;
      const curve = net.curve(id);
      const s = dir > 0 ? 0 : curve.length;
      const u = curve.tangentAt(s);
      const turn = wrap(Math.atan2(u.z * dir, u.x * dir) - out);
      const a = Math.abs(turn);
      const dear =
        (a < STRAIGHT ? a : 1 + a + (turn < 0 ? 0.4 : 0)) + (to.oneway && to.oneway !== dir ? 2 : 0);
      if (a < MOST && dear < least) [best, least] = [{ seg: id, dir, s }, dear];
    }
    return best;
  }
}

const drivable = (world: ClientWorld, id: number): boolean => {
  const s = world.netState.segments.get(id);
  return !!s && !isRail(s.type) && ROAD_TYPES[s.type].lanes > 0;
};

/**
 * The lane ahead of a car with nobody's hand on its wheel: along its road, round its bends, straight over junctions,
 * round where the road ends in another and back where it just ends. Null: it isn't driving along any road, and goes
 * straight on.
 */
export function guideFor(
  world: ClientWorld,
  shape: RoadShape,
  car: { x: number; z: number; heading: number; v: number; feel?: Drive },
  strayed = false,
): Guide | null {
  const { net, netState } = world;
  let best: Leg | null = null;
  let least = Infinity;
  const [c, s] = [Math.cos(car.heading), Math.sin(car.heading)];
  for (const id of net.segHash.queryPoint(car.x, car.z, strayed ? STRAYED : 22)) {
    if (!drivable(world, id)) continue;
    const curve = net.curve(id);
    const at = curve.project(car);
    const width = ROAD_TYPES[netState.segments.get(id)!.type].width / 2;
    if (at.d > (strayed ? STRAYED : width + NEAR.off)) continue;
    const t = curve.tangentAt(at.s);
    const along = c * t.x + s * t.z;
    if (!strayed && Math.abs(along) < Math.cos(NEAR.askew)) continue;
    const cost = at.d + (1 - Math.abs(along)) * 8;
    if (cost < least) [best, least] = [{ seg: id, s: at.s, dir: along < 0 ? -1 : 1 }, cost];
  }
  if (!best) return null;

  const ahead = new Ahead(world, shape, best, car);
  const v = Math.abs(car.v);
  // (Far off its road it makes for the nearest of it, not for somewhere further along.)
  const aim = ahead.at(AIM.least + v * AIM.by);
  const far = Math.hypot(aim.x - car.x, aim.z - car.z);
  const heading = far > 1 ? Math.atan2(aim.z - car.z, aim.x - car.x) : aim.way;

  // As fast as it goes now and can still be slow enough for every bend it would have to brake for.
  // (A bus holds the road less well than a car does, and is longer about slowing down.)
  const { grip, brake } = car.feel ?? DRIVE;
  const gently = LOOK.slow * Math.min(1, brake / DRIVE.brake);
  let top = Infinity;
  let was = ahead.at(0).way;
  const until = (v * v) / (2 * gently) + LOOK.every * 2;
  for (let d = LOOK.every; d < until; d += LOOK.every) {
    const { way } = ahead.at(d);
    const bend = Math.abs(wrap(way - was)) / LOOK.every;
    was = way;
    if (bend < 0.012) continue;
    const slow = Math.max(CORNER, Math.sqrt((grip * 0.55) / bend));
    top = Math.min(top, Math.sqrt(slow * slow + 2 * gently * Math.max(0, d - LOOK.every * 1.4)));
  }
  // Askew of where it should point: round first, then on.
  const off = Math.abs(wrap(heading - car.heading));
  if (off > 0.7) top = Math.min(top, CORNER + 1);
  return { heading, top };
}

/** Once a frame before a car moves: where its road goes on, or, if it came off it by itself, the way back. */
export function lead(world: ClientWorld, shape: RoadShape, car: ToyCar): void {
  if (!car.steers) return;
  const on = guideFor(world, shape, car);
  // (Steered off it by hand it is where somebody wants it, and goes straight on.)
  car.strayed = !on && (car.strayed || (car.led && car.guide !== null));
  car.guide = on ?? (car.strayed ? guideFor(world, shape, car, true) : null);
}

import { FLOOR } from '../client/roadAt';
import type { ClientWorld } from '../client/world';
import { isRail, ROAD_TYPES } from '../data/roads';
import { MAP_SIZE } from '../data/world';
import { INNER, OUTER, type RoadShape } from '../render/roadShape';
import { wrap } from './body';
import { DRIVE, type Drive, type ToyCar } from './car';
import type { CityPlace } from './cityPlace';
import { roomFor } from './rescue';

/** Where the road goes on ahead of a car whose wheel is left alone. */
export interface Guide {
  /** The way to point to come on to its lane and stay there (radians). */
  heading: number;
  /** As fast as what is coming can be taken (m/s). */
  top: number;
  /** The road just ends so far on (m), if that is near. */
  ends: number;
}

/** What else is on the road (`Mover`): where, how long (half), and how fast in metres a tick. */
export interface Ahead {
  x: number;
  y: number;
  z: number;
  heading: number;
  half: number;
  v: number;
  gone: boolean;
}

/** How far off its road, and how far askew of it, a car still counts as driving along it (m, radians). */
const NEAR = { off: 2.2, askew: 0.95 };
/** One that has come off it with nobody steering looks for it from further away. */
const STRAYED = 34;
/** It steers for a place on its lane so far ahead: metres (a long one starts sooner), and seconds of the way it goes. */
const AIM = { least: 5, long: 8, by: 0.24 };
/** Bends are looked for every so many metres (m), and slowed down for this gently (m/s a second). */
const LOOK = { every: 5, slow: 13 };
/** As slow as it takes the sharpest corner. */
const CORNER = 6.5;
/** On over a junction as good as straight; if there is no such way, the nearest turn, right rather than left. */
const STRAIGHT = 0.6;
const MOST = 2.4;

/** Getting nowhere for so long (s), whoever stands nose to nose with it turns off (`Stranger.stuck`). */
export const AFTER_YOU = 1.5;

/** A long one is turned where its road ends: looked for so far on, stopped at so far before it, so slow (m, m/s). */
const END = { look: 45, room: 2.5, slow: 3 };

/** So far a long one leaps, over a queue or whatever it has caught on (m). */
const LEAP = 56;

/** A road that runs off the map is turned round on so far before its end (m). */
const EDGE = 20;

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
  /** The road, and how far along it. */
  seg: number;
  s: number;
}

/** The lane ahead of a car, on the lines the traffic keeps to: as far as anybody asks. */
class Lane {
  private readonly legs: Leg[] = [];

  constructor(
    private readonly world: ClientWorld,
    private readonly shape: RoadShape,
    from: Leg,
    private readonly car: { x: number; z: number; long?: boolean },
    /** So far to the right of it (m). */
    private readonly beside: number,
    /** Between the lanes, as one with blue lights goes. */
    private readonly way: Between | null = null,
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
      const left = Math.max(0, (leg.dir > 0 ? length - leg.s : leg.s) - this.short(leg));
      if (far <= left) return this.on(leg, leg.s + leg.dir * far);
      far -= left;
      this.legs[k + 1] ??= this.next(leg);
    }
    const last = this.legs[k]!;
    return this.on(last, last.s);
  }

  /** How far it is to the end of the road they are on (m). */
  get left(): number {
    const [leg] = this.legs;
    const { length } = this.world.net.curve(leg!.seg);
    return Math.max(0, (leg!.dir > 0 ? length - leg!.s : leg!.s) - this.short(leg!));
  }

  /** How far it is to where the road just ends, looked for up to `far` metres on. */
  end(far: number): number {
    const { net } = this.world;
    let gone = 0;
    for (let k = 0; k < 8 && gone < far; k++) {
      const leg = this.legs[k]!;
      const { length } = net.curve(leg.seg);
      gone += Math.max(0, (leg.dir > 0 ? length - leg.s : leg.s) - this.short(leg));
      this.legs[k + 1] ??= this.next(leg);
      if (this.legs[k + 1]!.seg === leg.seg) return gone;
    }
    return Infinity;
  }

  /** How much of a road's end is as good as gone: where it runs off the map. */
  private short(leg: Leg): number {
    const { net, netState } = this.world;
    const sd = netState.segments.get(leg.seg)!;
    const id = leg.dir > 0 ? sd.b : sd.a;
    const n = netState.nodes.get(id)!;
    const out = Math.min(n.x, n.z, MAP_SIZE - n.x, MAP_SIZE - n.z);
    return out < EDGE && net.segmentsAt(id).length === 1 ? EDGE - out : 0;
  }

  private on(leg: Leg, s: number): At {
    const { net, netState } = this.world;
    const curve = net.curve(leg.seg);
    const p = curve.pointAt(s);
    const t = curve.tangentAt(s);
    const sd = netState.segments.get(leg.seg)!;
    // Which of its lanes: the one the car is nearer to; a long one keeps to the outer, as the city's own do.
    const right = (this.car.x - p.x) * -t.z + (this.car.z - p.z) * t.x;
    let lane = 0;
    let least = Infinity;
    for (const line of this.car.long ? [OUTER] : [INNER, OUTER]) {
      const o = this.shape.offset(leg.seg, line) * (sd.oneway ? 1 : leg.dir);
      if (Math.abs(right - o) < least - 0.01) [lane, least] = [o, Math.abs(right - o)];
    }
    lane += this.beside * leg.dir;
    if (this.way) {
      const many = this.shape.lanes(leg.seg).length > 2;
      if (!many) lane = (this.shape.between(leg.seg) + this.way.shift) * leg.dir;
      else if (!this.way.long) lane = this.shape.between(leg.seg) * leg.dir;
    }
    const way = Math.atan2(t.z * leg.dir, t.x * leg.dir);
    return { x: p.x - t.z * lane, z: p.z + t.x * lane, way, seg: leg.seg, s };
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
    const cut = this.short(leg);
    let best: Leg = { seg: leg.seg, dir: leg.dir > 0 ? -1 : 1, s: end - leg.dir * cut };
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
  return !!s && !isRail(s.type) && ROAD_TYPES[s.type].lanes > 0 && !world.closedToCars().has(id);
};

/** The road a car drives along, or, looked for up to `far` metres off, the nearest that goes about its way. */
function roadBy(
  world: ClientWorld,
  car: { x: number; y?: number; z: number; heading: number },
  far: number,
): Leg | null {
  const { net, netState } = world;
  let best: Leg | null = null;
  let least = Infinity;
  const [c, s] = [Math.cos(car.heading), Math.sin(car.heading)];
  for (const id of net.segHash.queryPoint(car.x, car.z, far || 22)) {
    if (!drivable(world, id)) continue;
    const curve = net.curve(id);
    const at = curve.project(car);
    const width = ROAD_TYPES[netState.segments.get(id)!.type].width / 2;
    if (at.d > (far || width + NEAR.off)) continue;
    const t = curve.tangentAt(at.s);
    const along = c * t.x + s * t.z;
    if (!far && Math.abs(along) < Math.cos(NEAR.askew)) continue;
    // (The flyover over their head, or the street under it, is another road.)
    const other = car.y !== undefined && Math.abs(world.roadHeight(id, at.s, at.x, at.z) - car.y) > FLOOR;
    if (other && !far) continue;
    const cost = at.d + (1 - Math.abs(along)) * 8 + (other ? 30 : 0);
    if (cost < least) [best, least] = [{ seg: id, s: at.s, dir: along < 0 ? -1 : 1 }, cost];
  }
  return best;
}

/**
 * The lane ahead of a car with nobody's hand on its wheel: along its road, round its bends, straight over junctions,
 * round where the road ends in another and back where it just ends. Null: it isn't driving along any road, and goes
 * straight on.
 */
export function guideFor(
  world: ClientWorld,
  shape: RoadShape,
  car: { x: number; y?: number; z: number; heading: number; v: number; feel?: Drive; long?: boolean },
  strayed = false,
  beside = 0,
  between: Between | null = null,
): Guide | null {
  const best = roadBy(world, car, strayed ? STRAYED : 0);
  if (!best) return null;

  const ahead = new Lane(world, shape, best, car, beside, between);
  const v = Math.abs(car.v);
  // (Far off its road it makes for the nearest of it, not for somewhere further along.)
  // (Nor for the way back, where the road ends: a long one is turned there.)
  const ends = car.long ? ahead.end(END.look) : Infinity;
  const aim = ahead.at(Math.min(Math.max(1, ends - 0.5), (car.long ? AIM.long : AIM.least) + v * AIM.by));
  const far = Math.hypot(aim.x - car.x, aim.z - car.z);
  const heading = far > 1 ? Math.atan2(aim.z - car.z, aim.x - car.x) : aim.way;

  // As fast as it goes now and can still be slow enough for every bend it would have to brake for.
  // (A bus holds the road less well than a car does, and is longer about slowing down.)
  const { grip, brake } = car.feel ?? DRIVE;
  const gently = LOOK.slow * Math.min(1, brake / DRIVE.brake);
  let top = Infinity;
  let was = ahead.at(0).way;
  const until = (v * v) / (2 * gently) + LOOK.every * 2;
  // (Looked at from marks on the road, not from so far ahead of the bonnet: a bend that comes nearer by jumps is braked
  // for by jerks.)
  for (let d = ahead.left % LOOK.every; d < until; d += LOOK.every) {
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
  return { heading, top, ends };
}

/** So much room is left behind whoever is in front (m). */
const ROOM = 1.8;
/**
 * One that doesn't move is waited for so long (s): standing there by itself, or the last of a queue. (A queue before a
 * full road may not move for a quarter of a minute: ten seconds with Go held and nothing happening is a game that hangs.)
 */
const WAIT = { one: 3, queue: 9, long: 9, blue: 1 };

/** As fast as it may go and still stop behind whoever is ahead of it in its lane (m/s). */
function behind(car: ToyCar, traffic: readonly Ahead[], ticks: number): number {
  const [c, s] = [Math.cos(car.heading), Math.sin(car.heading)];
  const reach = 9 + (car.v * car.v) / (2 * LOOK.slow);
  let top = Infinity;
  for (const m of traffic) {
    const [dx, dz] = [m.x - car.x, m.z - car.z];
    const along = dx * c + dz * s;
    if (m.gone || along < 0 || along > reach + m.half || Math.abs(dz * c - dx * s) > 1.75) continue;
    const same = Math.cos(m.heading - car.heading);
    if (same < 0.3 || Math.abs(m.y - car.y) > 3) continue;
    const gap = Math.max(0, along - m.half - car.size.half - ROOM);
    top = Math.min(top, Math.sqrt((m.v * ticks * same) ** 2 + 2 * LOOK.slow * gap));
  }
  return top;
}

/** Past those who have pulled aside for blue lights: more to one side of the road's middle for a bus or a tram (m). */
interface Between {
  shift: number;
  long: boolean;
}

/** Is there somebody to go past, so far on? */
function toPass(car: ToyCar, traffic: readonly Ahead[]): Between | null {
  const [c, s] = [Math.cos(car.heading), Math.sin(car.heading)];
  let near = false;
  let [left, right] = [0, 0];
  for (const m of traffic) {
    const [dx, dz] = [m.x - car.x, m.z - car.z];
    const along = dx * c + dz * s;
    const reach = car.size.half + m.half;
    if (m.gone || along < -reach || along > reach + 32 || Math.abs(dz * c - dx * s) > 9) continue;
    const same = Math.cos(m.heading - car.heading);
    if (Math.abs(same) < 0.3 || Math.abs(m.y - car.y) > 3) continue;
    if (same > 0) near = true;
    if (m.half > 3.4) [left, right] = same > 0 ? [left, 0.7] : [0.7, right];
  }
  return near ? { shift: left - right, long: right > 0 } : null;
}

/** Does whoever is ahead stand behind somebody else? */
function inQueue(car: ToyCar, traffic: readonly Ahead[]): boolean {
  const [c, s] = [Math.cos(car.heading), Math.sin(car.heading)];
  let n = 0;
  for (const m of traffic) {
    const [dx, dz] = [m.x - car.x, m.z - car.z];
    const along = dx * c + dz * s;
    if (m.gone || along < 0 || along > 22 || Math.abs(dz * c - dx * s) > 2) continue;
    if (Math.cos(m.heading - car.heading) > 0.3 && Math.abs(m.y - car.y) < 3) n++;
  }
  return n > 1;
}

/**
 * Once a frame before a car moves: where its road goes on, or, if it came off it by itself, the way back; and no
 * faster than whoever drives in front of it (`traffic`, at `ticks` a second), unless they won't move at all.
 */
export function lead(
  world: ClientWorld,
  shape: RoadShape,
  car: ToyCar,
  traffic: readonly Ahead[] = [],
  ticks = 8,
  dt = 1 / 60,
): void {
  if (!car.steers) return;
  const between = car.blue ? toPass(car, traffic) : null;
  const on = guideFor(world, shape, car, false, between ? 0 : car.beside, between);
  // (Steered off it by hand it is where somebody wants it, and goes straight on.)
  car.strayed = !on && (car.strayed || (car.led && car.guide !== null));
  car.guide = on ?? (car.strayed ? guideFor(world, shape, car, true) : null);
  car.ends = false;
  if (car.long && on && car.led) {
    const room = on.ends - car.size.half - END.room;
    const gently = 0.7 * car.feel.brake;
    on.top = Math.min(on.top, Math.max(END.slow * 0.8, Math.sqrt(2 * gently * Math.max(0, room))));
    car.ends = room < 1 && Math.abs(car.v) < END.slow;
  }
  if (!car.guide || car.beside) return;
  const top = behind(car, traffic, ticks);
  car.guide.top = Math.min(car.guide.top, Math.max(top, 0.01));
  car.queued = top < 1 && Math.abs(car.v) < 0.5 ? car.queued + dt : top > 3 ? 0 : car.queued;
  // (With blue lights on they have pulled aside: out and between them, and over them if that won't do.)
  if (car.blue) {
    if (car.queued > WAIT.blue) {
      if (car.tried) car.giveUp();
      else car.goBy();
    }
  }
  // (Nor is there room beside a queue for a long one: over it, then.)
  else if (car.queued > WAIT.long && car.long) car.giveUp();
  else if (car.queued > WAIT.queue || (car.queued > WAIT.one && !inQueue(car, traffic))) car.goBy();
}

/** Where one that has come to the end of its road stands when it is turned round: the lane back, where there is room. */
export function turnedRound(
  world: ClientWorld,
  shape: RoadShape,
  place: CityPlace,
  car: ToyCar,
): { x: number; y: number; z: number; heading: number } | null {
  const road = roadBy(world, car, 0);
  if (!road) return null;
  const back = { ...road, dir: -road.dir as 1 | -1 };
  // The lane across the road from its own, or the ones beside that.
  const mid = world.net.curve(road.seg).pointAt(road.s);
  const over = (k: number) => ({ x: mid.x + (mid.x - car.x) * k, z: mid.z + (mid.z - car.z) * k });
  const lanes = [over(1), over(4), over(0.2)].map((by) => new Lane(world, shape, back, by, 0));
  for (let far = 0; far < 40; far += 4)
    for (const lane of lanes) {
      const p = lane.at(far);
      const y = roomFor(world, place, car, p.x, p.z, p.way);
      if (y !== null) return { x: p.x, y, z: p.z, heading: p.way };
    }
  return null;
}

/** Over what holds a long one, to where its lane has room for all of it again: no more than a leap away, or null. */
export function leapTo(
  world: ClientWorld,
  shape: RoadShape,
  place: CityPlace,
  car: ToyCar,
): { x: number; y: number; z: number; heading: number } | null {
  const road = roadBy(world, car, 0) ?? roadBy(world, car, STRAYED);
  if (!road) return null;
  const lane = new Lane(world, shape, road, car, 0);
  const { half } = car.size;
  const free = half + 3;
  for (let far = half * 2; far < LEAP; far += 3) {
    const p = lane.at(far);
    // (Not on to a junction, where others come across.)
    if (Math.min(p.s, world.net.curve(p.seg).length - p.s) < free) continue;
    const y = roomFor(world, place, car, p.x, p.z, p.way);
    if (y !== null) return { x: p.x, y, z: p.z, heading: p.way };
  }
  return null;
}

/** A free place on the lane of the road nearest to a car that is lost, for it to hop to; null: there is none. */
export function backOnRoad(
  world: ClientWorld,
  shape: RoadShape,
  car: ToyCar,
  traffic: readonly Ahead[] = [],
): { x: number; y: number; z: number; heading: number } | null {
  const road = roadBy(world, car, STRAYED) ?? roadBy(world, car, 160);
  if (!road) return null;
  const lane = new Lane(world, shape, road, car, 0);
  // (Not where it has just come from: past what held it.)
  for (let far = 9; far < 80; far += 6) {
    const p = lane.at(far);
    if (traffic.every((m) => m.gone || Math.hypot(m.x - p.x, m.z - p.z) > m.half + car.size.half + 3))
      return { x: p.x, y: shape.heightOn(p.seg, p.s, p.x, p.z), z: p.z, heading: p.way };
  }
  return null;
}

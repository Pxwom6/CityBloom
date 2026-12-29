import { FLOOR, roadAt } from '../client/roadAt';
import type { ClientWorld } from '../client/world';
import { TRAFFIC } from '../data/balance';
import { VEHICLE_SPEED_SCALE } from '../data/civic';
import { ROAD_TYPES } from '../data/roads';
import { hourOfDay } from '../sim/time';
import type { Curve } from '../sim/geom';
import type { Leg } from '../sim/systems/graph';
import { congestedSeconds } from '../sim/systems/traffic';
import {
  RoadShape,
  armKey,
  type HeightOn,
  type Join,
  type Line,
  type NodeInfo,
  type Point,
} from './roadShape';

/**
 * Everything seen on the roads moves by the rules here (M19, the polish round): cars, buses, trams and
 * service vehicles keep behind what is ahead of them in their lane, wait short of a junction until
 * the way across is clear and there is room to leave it on the far side (so a junction is never
 * blocked), give way to what is already on a roundabout, and stop for a level crossing's barriers.
 * Display only: nothing here feeds back into the sim. It moves by the display clock, so it runs at
 * every speed and stands still when the game is paused.
 */

/** The gap kept between one vehicle's tail and the next one's nose when stopped, metres. */
export const GAP = 2.5;
/** How hard vehicles pull away and brake, metres a tick each tick. */
const PULL = 0.55;
const BRAKE = 0.6;
/** A train closes a crossing this many ticks before its front reaches it: 5 s at 1× speed. */
export const CLOSE_AHEAD_TICKS = 40;
/** Someone held at a junction this many ticks goes before a road that keeps on coming. */
const PATIENCE = 24;
/**
 * A car that has got nowhere for this long (25 s at 1x) turns off: it shrinks away where it stands, as
 * a car does at the end of its trip. Only what holds up the rest goes, so a ring of full streets
 * always comes loose, and nothing ever drives through anything else.
 */
export const GIVE_UP_TICKS = 200;
/** One that waits for the player, who waits for it, has turned off after so many. */
const AFTER_YOU = 10;
/** Ticks a car takes to shrink away, and to appear. */
const FADE_TICKS = 5;
/** Metres before the end of its trip a car starts to shrink. */
const FADE_METRES = 5;
/** Ticks before a vehicle turning back in the road makes the others wait for it. */
const TURN_BACK_WAIT = 12;
/** What a fair's stalls and half a fire engine take of each side of its street (m from the kerb). */
const STALLS = 2.95;
const TWO_PI = Math.PI * 2;

interface Lane {
  n: number;
  list: Entry[];
}
const NONE: Lane = { n: 0, list: [] };

/** A vehicle on the roads: what it is, where along its route it has got to, and where that puts it. */
export class Mover {
  /** Metres driven along the current leg; along the join while on one. */
  t = 0;
  jt = 0;
  leg = 0;
  /** The join it is on, between leg `leg` and the next. */
  join: Join | null = null;
  /** Speed now, metres a tick. */
  v = 0;
  /** Ticks spent stopped behind another vehicle or giving way (M19). */
  waited = 0;
  /** As fast as it goes, metres a tick, and how much faster than its road's traffic. */
  top = Infinity;
  pace = 1;
  /** Round and round (a bus line), with the wait at the end of each leg (0: it drives on), ticks. */
  loop = false;
  joins: Join[] | null = null;
  dwells: number[] | null = null;
  /** How far short of the end of each leg it stops to call there. */
  short: number[] | null = null;
  dwell = 0;
  served = false;
  /** Its wait at this stop has been set to keep the line evenly spread (render/loopLines.ts). */
  spread = false;
  /** Never past here (a service vehicle keeps to what the sim says): leg and metres along it. */
  goalLeg = -1;
  goalT = 0;
  /** Standing at the kerb: others go round it. */
  parked = false;
  /** Waiting to pull out from the kerb. */
  kerb = false;
  /** On its way with blue lights: others pull aside and it passes between them. */
  blue = false;
  /** Metres right of its line it is, and is making for (pulled aside, in to a stop). */
  side = 0;
  want = 0;
  /** Calls at the kerb: how far right of its line it pulls in at its stops. */
  bay = 0;
  gone = false;
  /** 1, less while it appears or shrinks away; `leaving` once it is turning off. */
  size = 1;
  leaving = false;
  /** Ticks it has left on a street closed to it (`CLEARED`), once it is on one. */
  clears = Infinity;
  age = 0;
  x = 0;
  y = 0;
  z = 0;
  heading = 0;
  pitch = 0;

  // Worked out for the leg it is on.
  /** @internal */ curve: Curve | null = null;
  /** @internal */ dir = 1;
  /** @internal */ off = 0;
  /** @internal */ len = 0;
  /** @internal */ base = 0;
  /** Where on the leg the last join put it down, and where the next one takes over. @internal */
  start = 0;
  /** @internal */ end = 0;
  /** @internal */ into: Join | null = null;
  /** @internal */ out: Join | null = null;
  /**
   * The way over the next junction, and the junction: the way out of this leg, or of the next one when
   * this one only runs on into it (a call short of a corner). @internal
   */
  via: Join | null = null;
  /** @internal */ info: NodeInfo | null = null;
  /** Must it have leave to cross the junction ahead, and where on the leg its nose waits for it. @internal */
  asks = false;
  /** @internal */ line_ = Infinity;
  /** @internal */ viaAt = 0;
  /** The same line where the junction would have it, on a road too short for it. @internal */
  far = Infinity;
  /** @internal */ key = -1;
  /** Its lane's list, how far along the leg its tail is clear of the junction behind, and its road's speed. @internal */
  queue: Lane = NONE;
  /** @internal */ tail = 0;
  /** @internal */ road = 0;
  /** @internal */ roadAt = -1;
  /** It hasn't moved since it was last put in its place. @internal */
  still = false;
  /** The junction it has leave to cross, and leave to turn back in the road. @internal */
  go = -1;
  /** @internal */ back = false;
  /** Its place in its lane's list this step. @internal */
  at = -1;

  constructor(
    readonly id: number,
    readonly kind: 'car' | 'bus' | 'tram' | 'service',
    public legs: Leg[],
    readonly line: Line,
    /** Half its length, and half the distance between its axles, metres. */
    readonly half: number,
    readonly axle: number,
  ) {}

  /** The roundabout it is going round, if it is. */
  get ring(): Join | undefined {
    return this.join?.kind === 'ring' ? this.join : undefined;
  }
}

interface Entry {
  m: Mover;
  rear: number;
  front: number;
  /** The vehicle itself, not a tail trailing on another road or a place kept free for it. */
  main: boolean;
}
interface Box {
  used: boolean;
  /** Who is crossing, and by which way: the first `n` of these. */
  n: number;
  who: Mover[];
  way: Join[];
  /** Who was held at the line a step ago, and who is now, and what by. */
  held: Held;
  now: Held;
}
interface Held {
  n: number;
  who: Mover[];
  by: number[];
}
/** Held for traffic crossing; for want of room on the far side; by someone standing in the way. */
const CROSSED = 0;
const FULL = 1;
const BLOCKED = 2;

interface Afoot {
  x: number;
  z: number;
  /** Ticks waiting to cross a road (none while walking). */
  waited: number;
}

/**
 * Does a vehicle swing over (x, z) by way `j`? Turning back in the road, all of a circle; a long one
 * turning a corner, the strip its body takes across the inside of it.
 */
function inSwing(m: Mover, j: Join, x: number, z: number): boolean {
  const { pts } = j;
  const n = pts.length;
  const px = pts[0]!;
  const pz = pts[1]!;
  const qx = pts[n - 2]!;
  const qz = pts[n - 1]!;
  if (j.kind === 'back') return (x - (px + qx) / 2) ** 2 + (z - (pz + qz) / 2) ** 2 < (m.half + 1.5) ** 2;
  // Its ends are still on the straight either side of the turn as its middle goes by the corner.
  const d1 = LONG_REACH / (Math.hypot(pts[2]! - px, pts[3]! - pz) || 1);
  const d2 = LONG_REACH / (Math.hypot(qx - pts[n - 4]!, qz - pts[n - 3]!) || 1);
  const ax = px - (pts[2]! - px) * d1;
  const az = pz - (pts[3]! - pz) * d1;
  const bx = qx + (qx - pts[n - 4]!) * d2 - ax;
  const bz = qz + (qz - pts[n - 3]!) * d2 - az;
  const u = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1)));
  return (x - ax - u * bx) ** 2 + (z - az - u * bz) ** 2 < 1.7 ** 2;
}

/** The way a vehicle is on or has asked for, if it is one it swings wide on (`inSwing`). */
function swing(m: Mover): Join | null {
  const j = m.join ?? (m.out?.kind === 'back' ? m.out : m.via);
  return j && !j.flip && (j.kind === 'back' || (j.kind === 'turn' && m.half > 4.5)) ? j : null;
}

/** Is (x, z) on a vehicle, or within a step of it? */
function within(m: Mover, x: number, z: number): boolean {
  const dx = x - m.x;
  const dz = z - m.z;
  const c = Math.cos(m.heading);
  const s = Math.sin(m.heading);
  return Math.abs(dx * c + dz * s) < m.half + 0.5 && Math.abs(dz * c - dx * s) < 1.65;
}
/**
 * Ticks by which the last car is off a street closed to it: one near the end drives out, the rest turn in at the
 * kerb, one after another. (Left to drive off they were among the stalls and the crowd for up to five hours.)
 */
const CLEARED = 48;
/** Ticks one waits to turn back in the road before people on the pavement stop to let it. */
const TURN_ASK = 8;
/** How far beyond a corner a long vehicle's ends still are as its middle goes by it, metres. */
const LONG_REACH = 2.5;
const noOne = (): Held => ({ n: 0, who: [], by: [] });
/** Half how wide a lane's traffic is, and room beside it, for the ways the player's own car may be in (m). */
const HALF_WIDE = 1.25;
/** Vehicles are put down no nearer than this to the player down in the street. */
const NOT_BY = 14;

/**
 * Somebody on the roads who goes by no rules but their own: the player down in the street (src/street), on foot or at
 * the wheel, and later their friends. Everyone else sees them coming, brakes and waits.
 */
export interface Stranger {
  x: number;
  /** How high: nobody on the street minds who is on the flyover over it. */
  y?: number;
  z: number;
  heading: number;
  half: number;
  wide: number;
  /** It gets nowhere, though it tries to: a car nose to nose with it turns off, so that neither waits for ever. */
  stuck?: boolean;
  /** At the wheel of something with its blue lights on: they pull aside for it as for the city's own. */
  blue?: boolean;
}

/** Is somebody on another road than one so high, over it or under it? */
const floors = (y: number, s: Stranger): boolean => s.y !== undefined && Math.abs(s.y - y) > FLOOR;

export class RoadFlow {
  readonly shape: RoadShape;
  readonly movers: Mover[] = [];
  /** Level crossings with a train near (the rail vehicles' set, Phase 2 review): vehicles wait. */
  closedCrossings: ReadonlySet<number> = new Set();
  /** How far a crossing's barriers are down (0–1; render/crossings.ts). */
  barrierDown: (node: number) => number = () => 0;
  /** Ticks until the next train reaches each crossing, as of this frame (the rail vehicles' map). */
  trainEta: ReadonlyMap<number, number> = new Map();
  /**
   * Streets closed to cars (segment ids), whatever for: none sets out along one or turns into one, a car
   * whose way leads there turns off at the junction before it, and those on one are soon off it (`CLEARED`).
   * Closed with `closeStreets`.
   */
  closedStreets: ReadonlySet<number> = new Set();
  /** Arms of junctions (`armKey`) someone is crossing on foot, or has asked to. */
  readonly feet = new Set<number>();
  /** Everyone out on foot, and those of them out on the road (the walkers' own lists, as of last frame). */
  people: readonly Afoot[] = [];
  readonly afoot: Afoot[] = [];
  /** Those turning back in the road or swinging round a corner, or waiting to: people keep out of their way. */
  readonly turning: Mover[] = [];
  /**
   * Down in the street whoever is near is drawn from close by (`src/street/garagePart.ts`): asked for each bus, tram
   * and service vehicle every frame, and true when the city needn't draw it.
   */
  near: ((m: Mover, kind: string) => boolean) | null = null;
  /** Whoever goes by no rules but their own (the player down in the street); nobody, most of the time. */
  readonly strangers: Stranger[] = [];
  /** Cars that turned off after getting nowhere for too long (tests, probes). */
  gaveUp = 0;
  private lanes = new Map<number, Lane>();
  private usedLanes: Lane[] = [];
  private boxes = new Map<number, Box>();
  private usedBoxes: Box[] = [];
  private speeds = new Map<number, number>();
  private speedKey = '';
  /** Counts up whenever the speeds change. */
  private speedsAt = 0;
  private share = 0.5;
  private lastTick = -1;
  private ground = -1;
  private frameClock = 0;
  private blues = 0;
  private parkedCount = 0;
  private a: Point = { x: 0, y: 0, z: 0 };
  private b: Point = { x: 0, y: 0, z: 0 };

  constructor(
    private world: ClientWorld,
    heightOn: HeightOn,
  ) {
    this.shape = new RoadShape(world, heightOn);
  }

  // Coming and going --------------------------------------------------------------------------------

  /** Put a vehicle on the road, `t` metres along leg `leg` of its route. */
  add(m: Mover, leg = 0, t = 0): void {
    m.leg = leg;
    m.t = t;
    m.join = null;
    m.jt = 0;
    this.settle(m);
    if (m.gone) return;
    this.movers.push(m);
    // Nothing else is put down on top of it before the next step.
    this.enter(m.queue, m, m.base + t - m.half, m.base + t + m.half, false);
    this.place(m);
  }

  remove(m: Mover): void {
    m.gone = true;
    const i = this.movers.indexOf(m);
    if (i >= 0) this.movers.splice(i, 1);
  }

  /** The way from leg `i` of a route into the next, or null at the end of it. */
  joinAfter(m: Mover, i: number): Join | null {
    if (m.joins) return m.joins[(i + m.legs.length) % m.legs.length]!;
    if (i < 0 || i + 1 >= m.legs.length) return null;
    const a = m.legs[i]!;
    const b = m.legs[i + 1]!;
    if (!this.shape.has(a.seg) || !this.shape.has(b.seg)) return null;
    return this.shape.join(a, b, m.line);
  }

  /** Work out what a vehicle needs to know of the leg it is now on. */
  settle(m: Mover): void {
    const l = m.legs[m.leg];
    if (!l || !this.shape.has(l.seg)) {
      m.gone = true;
      return;
    }
    const s = this.shape;
    m.curve = this.world.net.curve(l.seg);
    m.dir = l.s1 >= l.s0 ? 1 : -1;
    m.off = s.offset(l.seg, m.line);
    m.len = Math.abs(l.s1 - l.s0);
    m.base = m.dir > 0 ? l.s0 : m.curve.length - l.s0;
    m.key = s.key(l, m.line);
    m.queue = this.laneAt(m.key);
    m.roadAt = -1;
    m.still = false;
    // The road it was to take next has gone since it set out (split, rebuilt or taken up): its trip ends on this one.
    if (m.kind === 'car' && m.leg + 1 < m.legs.length && !s.has(m.legs[m.leg + 1]!.seg))
      m.legs = m.legs.slice(0, m.leg + 1);
    m.into = m.leg > 0 || m.loop ? this.joinAfter(m, m.leg - 1) : null;
    m.out = this.joinAfter(m, m.leg);
    if (m.kind === 'car' && m.out && this.closedStreets.has(m.out.b.seg)) {
      // Its way is closed: it turns off before the junction.
      const n = m.out.node;
      m.len = Math.max(0, m.len - (n >= 0 ? (s.node(n).stop.get(l.seg) ?? m.out.cut) + m.half : 0));
      m.out = null;
    }
    if (m.kind === 'car' && !m.out && m.leg === m.legs.length - 1)
      // Its trip ends short of the junction ahead, not out among those crossing it.
      m.len = Math.min(m.len, Math.max(m.into?.lead ?? 0, this.lineAt(l) - m.half));
    m.tail = (m.into && m.into.node >= 0 && this.clearOf(m.into)) || 0;
    m.start = Math.min(m.len, m.into?.lead ?? 0);
    m.end = Math.max(m.start, m.len - (m.out?.cut ?? 0));
    m.via = m.out && m.out.node >= 0 ? m.out : null;
    let on = 0;
    if (m.out?.kind === 'through') {
      const next = m.legs[(m.leg + 1) % m.legs.length];
      const j = next && this.shape.has(next.seg) ? this.joinAfter(m, m.leg + 1) : null;
      if (j && j.node >= 0) {
        m.via = j;
        on = Math.abs(next!.s1 - next!.s0);
      }
    }
    m.info = m.via ? s.node(m.via.node) : null;
    if (m.info?.kind === 'none') m.info = null;
    m.asks = !!m.info && m.info.kind !== 'merge';
    // Metres along this leg to the start of that way, and to the line its nose waits at.
    m.viaAt = m.len + on - (m.via?.cut ?? 0);
    const by = m.via?.a.seg ?? l.seg;
    m.line_ = m.asks ? m.len + on - (m.info!.stop.get(by) ?? 0) : Infinity;
    m.far = m.asks ? m.len + on - (m.info!.reach.get(by) ?? 0) : Infinity;
    m.served = m.spread = m.back = false;
    const sd = this.world.netState.segments.get(l.seg)!;
    m.bay = m.kind === 'bus' ? Math.max(0, Math.min(0.8, ROAD_TYPES[sd.type].width / 2 - 1.6 - m.off)) : 0;
  }

  /**
   * How far right of its own line a bus or a fire engine may be on a street closed to cars: clear of the stalls
   * that stand at the kerb of one closed for a fair (City Life), wherever it stops too, and still beside one
   * coming the other way.
   */
  private mostRight(m: Mover): number {
    const seg = m.legs[m.leg]?.seg;
    if (seg === undefined || (m.join && m.join.kind !== 'back') || !this.closedStreets.has(seg))
      return Infinity;
    const type = this.world.netState.segments.get(seg)?.type;
    return type ? ROAD_TYPES[type].width / 2 - STALLS - m.off : Infinity;
  }

  /**
   * Close these streets to cars, and open every other: the one place that says so. `paved`: those of them that are no
   * road any more, and whoever drives there this moment is gone at once (a city that is paused has no time to wait).
   */
  closeStreets(streets: ReadonlySet<number>, paved?: ReadonlySet<number>): void {
    this.closedStreets = streets;
    if (paved?.size)
      for (const m of this.movers)
        if (m.kind === 'car' && !m.join && paved.has(m.legs[m.leg]?.seg ?? -1)) m.gone = true;
    // Whoever is on its way to one hears of it now.
    for (const m of this.movers) if (m.kind === 'car' && !m.join && m.go < 0 && m.t < m.end) this.settle(m);
  }

  /** Follow the roads as they now are. */
  follow(): void {
    if (this.shape.refresh()) this.resettle();
  }

  /** The roads changed: everything on them is where it was, on whatever road is there now. */
  private resettle(): void {
    this.lanes.clear();
    this.usedLanes.length = 0;
    this.boxes.clear();
    this.usedBoxes.length = 0;
    this.speeds.clear();
    this.speedsAt++;
    for (const m of this.movers) {
      if (m.loop) {
        // Buses and trams are put back on their line as it now runs (render/loopLines.ts).
        if (m.legs.some((l) => !this.shape.has(l.seg))) m.gone = true;
        continue;
      }
      // A car on a road just rebuilt or split, or turning into one, is dropped (phase 6 end: reading the gone
      // road's curve threw in the render loop).
      const to = m.leg + (m.kind === 'car' && !m.join ? 0 : 1);
      if (m.legs.some((l, i) => i >= m.leg && i <= to && !this.shape.has(l.seg))) {
        m.gone = true;
        continue;
      }
      // On a junction that is a roundabout now, or one no longer: it turns off where it is. (Put back at the line,
      // a dozen off one roundabout stood in one another there.)
      if (!this.carryOn(m)) m.leaving = true;
      if (m.kind !== 'car' || m.join) continue;
      // So does a car with nowhere left to go along its road. (A truck or an engine at its work stands at the very
      // end of its way, and is there till the sim says that it is done.)
      if (m.t > (m.out ? m.end + 1 : m.len - FADE_METRES)) m.leaving = true;
      // (Just past a junction whose roundabout has its island there now: there's no place for it to be.)
      if (m.into?.kind === 'ring' && m.t < m.start - 1) m.gone = true;
    }
  }

  /**
   * The roads changed: a vehicle's leg and its way over a junction as they are now, itself where it was. False if
   * the junction it is crossing is another sort now, so there is no such place.
   */
  carryOn(m: Mover): boolean {
    const { join: was, served, spread } = m;
    m.go = -1;
    this.settle(m);
    m.served = served;
    m.spread = spread;
    if (!was) return true;
    if (m.out?.kind !== was.kind) return false;
    m.jt = Math.min(m.jt, m.out.length);
    m.join = m.out;
    m.go = m.info ? m.info.id : -1;
    return true;
  }

  // Looking along the road --------------------------------------------------------------------------

  /** Metres a tick on a segment at the current hour (congested). */
  speed(seg: number): number {
    let v = this.speeds.get(seg);
    if (v === undefined) {
      const sd = this.world.netState.segments.get(seg);
      const free = sd ? ROAD_TYPES[sd.type].speed / 3.6 : 10;
      const t0 = 100 / free;
      v = (free * VEHICLE_SPEED_SCALE * t0) / congestedSeconds(t0, this.world.segVC(seg, this.share));
      this.speeds.set(seg, v);
    }
    return v;
  }

  private lane(key: number): Lane {
    return this.lanes.get(key) ?? NONE;
  }

  private laneAt(key: number): Lane {
    let lane = this.lanes.get(key);
    if (!lane) this.lanes.set(key, (lane = { n: 0, list: [] }));
    return lane;
  }

  private enter(lane: Lane, m: Mover, rear: number, front: number, main: boolean): void {
    if (lane.n === 0) this.usedLanes.push(lane);
    let e = lane.list[lane.n];
    if (!e) lane.list.push((e = { m, rear, front, main }));
    else {
      e.m = m;
      e.rear = rear;
      e.front = front;
      e.main = main;
    }
    lane.n++;
  }

  private box(node: number): Box {
    let b = this.boxes.get(node);
    if (!b) this.boxes.set(node, (b = { used: false, n: 0, who: [], way: [], held: noOne(), now: noOne() }));
    if (!b.used) {
      b.used = true;
      this.usedBoxes.push(b);
    }
    return b;
  }

  private occupy(node: number, m: Mover, way: Join): void {
    const b = this.box(node);
    b.who[b.n] = m;
    b.way[b.n++] = way;
  }

  /** Is its nose out over the line at the junction ahead (on a road too short to stand clear of it, too)? */
  private over(m: Mover): boolean {
    return m.t + m.half > m.far + 1;
  }

  /** Metres from the start of a leg, as metres along its lane from the road's end it runs from. */
  private inLane(l: Leg, t: number): number {
    return l.s1 >= l.s0 ? l.s0 + t : this.world.net.curve(l.seg).length - l.s0 + t;
  }

  /** Note where everyone is: who follows whom along each lane, and who is crossing each junction. */
  private gather(): void {
    for (const l of this.usedLanes) l.n = 0;
    this.usedLanes.length = 0;
    for (const b of this.usedBoxes) {
      b.used = false;
      b.n = 0;
      const was = b.held;
      b.held = b.now;
      b.now = was;
      was.n = 0;
    }
    this.usedBoxes.length = 0;
    this.turning.length = 0;
    this.blues = this.parkedCount = 0;
    for (const m of this.movers) {
      if (m.gone) continue;
      m.want = 0;
      if (m.blue && !m.parked) this.blues++;
      if (m.parked || m.kerb || this.between(m)) this.parkedCount++;
      const j = m.join;
      if (j) {
        if (j.node >= 0) this.occupy(j.node, m, j);
        else if (j.kind === 'back') {
          const u = this.inLane(j.a, m.len - j.cut);
          this.enter(this.laneAt(j.from), m, u - m.half, u + m.half, true);
          this.sweep(m, j);
        }
      } else {
        const u = m.base + m.t;
        this.enter(m.queue, m, u - m.half, u + m.half, true);
        // (One whose nose is over the line without leave set out from there: it is in the way all the same.)
        const over = m.asks ? !m.parked && this.over(m) : m.info && m.viaAt - m.t < 16;
        if (m.via && (m.go === m.via.node || over)) this.occupy(m.via.node, m, m.via);
        // Its tail is still in the junction behind it.
        const i = m.into;
        if (i && i.node >= 0 && m.t - m.half < m.tail) this.occupy(i.node, m, i);
        // Or still across the road where it turned back.
        else if (i?.kind === 'back' && m.t - m.half < i.lead) this.sweep(m, i);
        if (
          m.out?.kind === 'back' &&
          (m.back || m.out.flip || (m.waited > TURN_BACK_WAIT && m.t > m.end - m.half))
        )
          this.sweep(m, m.out);
      }
      if (m.half > 4.5) this.trail(m);
      if (this.people.length && (m.join || m.back || (m.via && m.go === m.via.node)) && swing(m))
        this.turning.push(m);
    }
    for (const lane of this.usedLanes) {
      const e = lane.list;
      for (let i = 1; i < lane.n; i++) {
        const x = e[i]!;
        let k = i - 1;
        while (k >= 0 && e[k]!.rear > x.rear) {
          e[k + 1] = e[k]!;
          k--;
        }
        e[k + 1] = x;
      }
      for (let i = 0; i < lane.n; i++) if (e[i]!.main) e[i]!.m.at = i;
    }
    if (this.blues || this.parkedCount || this.strangers.some((s) => s.blue)) this.makeWay();
  }

  private clearOf(j: Join): number | undefined {
    return j.node < 0 ? undefined : this.shape.node(j.node).clear.get(j.b.seg);
  }

  /** The lanes a vehicle turning back in the road takes up while it does. */
  private sweep(m: Mover, j: Join): void {
    const s = j.b.s0;
    const len = this.world.net.curve(j.b.seg).length;
    for (const key of j.sweeps!) {
      const u = key & 2 ? s : len - s;
      // (A tram changing ends takes the road behind it, back to its crossover: whoever follows it waits short of
      // that from when it draws up, or neither could ever move.)
      if (!j.flip) this.enter(this.laneAt(key), m, u - 14, u + m.half + 1, false);
      else if ((key & 2) === (j.from & 2)) this.enter(this.laneAt(key), m, u - j.lead, u, false);
      else if (m.back || m.join || m.into === j || m.waited > TURN_BACK_WAIT)
        // (Those coming the other way let it over once it has stood a while, as they do a bus turning.)
        this.enter(this.laneAt(key), m, u, u + j.lead, false);
    }
  }

  /** A long vehicle reaches back over the roads and junctions behind it (and the nose over the next). */
  private trail(m: Mover): void {
    let left = m.join ? m.half - m.jt : m.half - (m.t - m.start);
    let i = m.leg;
    let j: Join | null = m.join ?? m.into;
    let onLeg = !!m.join;
    for (let guard = 0; left > 0 && guard < 8; guard++) {
      if (onLeg) {
        // Leg i, ending where the join took over.
        const l = m.legs[(i + m.legs.length) % m.legs.length];
        if (!l || !this.shape.has(l.seg)) return;
        const before = i > 0 || m.loop ? this.joinAfter(m, i - 1) : null;
        const end = Math.abs(l.s1 - l.s0) - (j?.cut ?? 0);
        const room = Math.max(0, end - (before?.lead ?? 0));
        const take = Math.min(left, room);
        const u = this.inLane(l, end);
        if (take > 0) this.enter(this.laneAt(this.shape.key(l, m.line)), m, u - take, u, false);
        left -= room;
        j = before;
        onLeg = false;
        if (!j) return;
      } else {
        if (!j) return;
        if (j.node >= 0 && j !== m.join && j !== m.into) this.occupy(j.node, m, j);
        left -= j.length;
        i--;
        onLeg = true;
      }
    }
  }

  /** Is one that has just turned its blue lights off still out between the lanes? */
  private between(m: Mover): boolean {
    return m.kind === 'service' && !m.blue && m.side < -0.3;
  }

  /** Cars pull aside for blue lights, and round what stands at the kerb. */
  private makeWay(): void {
    const { net } = this.world;
    for (const s of this.strangers) {
      const hit = s.blue ? roadAt(this.world, s, 8) : null;
      if (!hit) continue;
      const curve = net.curve(hit.seg);
      const t = curve.tangentAt(hit.s);
      const fwd = Math.cos(s.heading) * t.x + Math.sin(s.heading) * t.z >= 0;
      this.pullOver(hit.seg, fwd, fwd ? hit.s : curve.length - hit.s, s.half, null);
    }
    for (const m of this.movers) {
      const stands = m.parked || m.kerb;
      if (m.gone || m.join || (!m.blue && !stands && !this.between(m))) continue;
      const { seg } = m.legs[m.leg]!;
      const u = m.base + m.t;
      if (!m.blue || stands) {
        // In to the kerb, or back into its lane, once there is nobody beside it there; until then they
        // stay pulled aside.
        const between = m.side < 0.7 && this.besides(m, 1);
        m.want = between ? m.side : stands ? 1.4 : 0;
        const lane = m.queue;
        for (let i = 0; i < lane.n; i++) {
          const e = lane.list[i]!;
          if (e.m === m || e.m.parked || e.front < u - m.half - 14 || e.rear > u + m.half + 1) continue;
          if (between && m.side < -0.3) e.m.want = 1.25;
          else if (stands) e.m.want = -1.1;
        }
        continue;
      }
      if (this.pullOver(seg, (m.key & 2) !== 0, u, m.half, m)) m.want = this.shape.between(seg) - m.off;
    }
  }

  /**
   * Whoever is near blue lights `u` metres along their way of a road, going the same way or coming, goes over to the
   * side. Is there somebody to pass, and room to pass between them?
   */
  private pullOver(seg: number, fwd: boolean, u: number, half: number, but: Mover | null): boolean {
    let near = false;
    let tight = false;
    const len = this.world.net.curve(seg).length;
    const keys = this.shape.lanes(seg);
    const lanes = keys.length;
    const arrows = lanes > 1 && !!this.world.netState.segments.get(seg)?.oneway;
    for (const key of keys) {
      const same = ((key & 2) !== 0) === fwd;
      const at = same ? u : len - u;
      const lane = this.lane(key);
      for (let i = 0; i < lane.n; i++) {
        const e = lane.list[i]!;
        if (e.m === but) continue;
        if (same ? e.front < at - half - 1 || e.rear > at + 45 : Math.abs(e.rear - at) > 45) continue;
        if (e.m.kind !== 'car') {
          // No room to pass between a tram or a bus and the rest: it keeps behind.
          if (same && lanes > 2) tight = true;
          continue;
        }
        if (same) near = true;
        // (On a one-way street those in the left-hand lane go over to the left: the middle lies between the two.)
        e.m.want = key & 1 ? 1.25 : lanes > 2 ? -0.35 : arrows ? -1.25 : 1.25;
      }
    }
    return near && !tight;
  }

  /** Is there room to put a vehicle down `t` metres along a leg, with nothing there or about to be? */
  free(l: Leg, t: number, line: Line, half: number): boolean {
    const u = this.inLane(l, t);
    const lane = this.lane(this.shape.key(l, line));
    for (let i = 0; i < lane.n; i++) {
      const e = lane.list[i]!;
      if (e.front > u - half - GAP - 3 * e.m.v && e.rear < u + half + GAP) return false;
    }
    // Nor on the way out of a junction someone is about to come round.
    const sd = u < 20 ? this.world.netState.segments.get(l.seg) : undefined;
    const box = sd && this.boxes.get(l.s1 >= l.s0 ? sd.a : sd.b);
    const key = this.shape.key(l, line);
    for (let i = 0; box?.used && i < box.n; i++) if (box.way[i]!.to === key) return false;
    // Nor on the tail of one just starting round the junction ahead.
    const len = this.world.net.curve(l.seg).length;
    const ahead = this.boxes.get(this.shape.endNode({ ...l, s1: l.s1 >= l.s0 ? len : 0 }));
    for (let i = 0; ahead?.used && i < ahead.n; i++) {
      const m = ahead.who[i]!;
      const j = ahead.way[i]!;
      if (m.join === j && j.from === key && len - j.cut + m.jt - m.half < u + half + GAP) return false;
    }
    const at = l.s0 + (l.s1 >= l.s0 ? t : -t);
    if (this.strangers.length) {
      const p = this.world.net.curve(l.seg).pointAt(at);
      for (const s of this.strangers)
        if (
          Math.abs(s.x - p.x) < NOT_BY + half &&
          Math.abs(s.z - p.z) < NOT_BY + half &&
          !floors(this.shape.heightOn(l.seg, at, p.x, p.z), s)
        )
          return false;
    }
    // Nor in front of someone crossing the road.
    return !this.crossed(l.seg, at - half, at + half);
  }

  /**
   * How far along its first road a trip sets out: from where it starts, but clear of the junction or
   * bend behind it, which others come round, and behind the line of the one ahead (back along the road
   * if need be: a car set down on the crossing stood there while people walked into it). Null where the
   * road is too short for either.
   */
  setOut(l: Leg, half: number): number | null {
    if (!this.world.netState.segments.has(l.seg)) return null;
    const low = this.pastJunction(l, half);
    const high = this.lineAt(l) - half;
    const t = Math.min(Math.max(0, low), high);
    return t < low || t > Math.abs(l.s1 - l.s0) / 2 ? null : t;
  }

  /** How far along a leg a vehicle is clear of the junction or bend behind it. */
  pastJunction(l: Leg, half: number): number {
    const sd = this.world.netState.segments.get(l.seg);
    if (!sd) return 0;
    const node = l.s1 >= l.s0 ? sd.a : sd.b;
    const ends = this.world.net.segmentsAt(node).length < 2;
    const clear = ends ? half : (this.shape.node(node).clear.get(l.seg) ?? 4) + 3 + half;
    return clear - this.inLane(l, 0);
  }

  /** Metres along a leg to the line of the junction ahead (less than none if it starts beyond it). */
  private lineAt(l: Leg): number {
    const sd = this.world.netState.segments.get(l.seg);
    if (!sd) return 0;
    const fwd = l.s1 >= l.s0;
    const stop = this.shape.node(fwd ? sd.b : sd.a).stop.get(l.seg);
    if (stop === undefined) return Infinity;
    return (fwd ? this.world.net.curve(l.seg).length - l.s0 : l.s0) - stop;
  }

  /** How far along a leg a vehicle can stand with its nose behind the line of the junction ahead. */
  beforeLine(l: Leg, half: number): number {
    return Math.max(0, this.lineAt(l) - half);
  }

  /** Is someone on foot crossing a road between two places along it (metres from its start)? */
  private crossed(seg: number, lo: number, hi: number): boolean {
    if (!this.feet.size) return false;
    const sd = this.world.netState.segments.get(seg);
    if (!sd) return false;
    const len = this.world.net.curve(seg).length;
    for (const atB of [false, true]) {
      if (!this.feet.has(armKey(seg, atB))) continue;
      const foot = this.shape.node(atB ? sd.b : sd.a).foot.get(seg) ?? 0;
      const at = atB ? len - foot : foot;
      if (at > lo - 1.5 && at < hi + 1.5) return true;
    }
    return false;
  }

  /** Is the place `t` metres along a leg by a level crossing (within `r` metres of its rails)? */
  nearCrossing(l: Leg, t: number, r: number): boolean {
    const sd = this.world.netState.segments.get(l.seg);
    if (!sd) return true;
    this.shape.legPoint(l, t, 0, this.a);
    for (const id of [sd.a, sd.b]) {
      const n = this.shape.node(id);
      if (n.kind === 'crossing' && Math.hypot(n.x - this.a.x, n.z - this.a.z) < r) return true;
    }
    return false;
  }

  /** Is anything alongside a vehicle that is about to pull out from the kerb, or coming up to it? */
  private besides(m: Mover, behind: number): boolean {
    const lane = m.queue;
    const u = m.base + m.t;
    for (let i = 0; i < lane.n; i++) {
      const e = lane.list[i]!;
      if (e.m !== m && !e.m.parked && e.front > u - m.half - behind && e.rear < u + m.half + 1) return true;
    }
    return false;
  }

  // Who may go --------------------------------------------------------------------------------------

  /** Where a vehicle is along the way `j` across a junction: its middle, from the start of it. */
  private along(m: Mover, j: Join): number {
    if (m.join === j) return m.jt;
    if (m.via === j) return m.t - m.viaAt;
    if (m.out === j) return m.t - m.end;
    return j.length + (m.t - m.start);
  }

  /** Is there room beyond the junction for all of it, behind those already on their way there? */
  private roomBeyond(m: Mover, j: Join, box: Box): boolean {
    let need = (this.clearOf(j) ?? j.lead) + 2 * m.half + GAP;
    for (let i = 0; i < box.n; i++) {
      const o = box.who[i]!;
      if (o === m || box.way[i]!.to !== j.to) continue;
      // One already off the far side of the join is in the lane there, and counted by its tail.
      if (o.into === box.way[i] && !o.join) continue;
      need += 2 * o.half + GAP;
    }
    const lane = this.lane(j.to);
    const from = this.inLane(j.b, 0);
    for (let i = 0; i < lane.n; i++) {
      const e = lane.list[i]!;
      if (e.m === m || e.front < from || (e.main && this.passes(m, e.m, j.offB))) continue;
      const strict = m.info?.kind === 'crossing';
      // One that is moving off will have made the room by the time it's needed.
      return e.rear - from + (strict ? 0 : e.m.v * 3) >= need;
    }
    return true;
  }

  /** Held at a junction: noted, so that whoever has waited longest goes next. */
  private wait(m: Mover, box: Box, by: number): boolean {
    const h = box.now;
    h.who[h.n] = m;
    h.by[h.n++] = by;
    return false;
  }

  /** Must it let someone go first who has been held longer, on a way that meets its own? */
  private yields(m: Mover, j: Join, box: Box): boolean {
    const h = box.held;
    for (let i = 0; i < h.n; i++) {
      const o = h.who[i]!;
      if (o === m || o.gone || o.go >= 0 || !o.via || o.via.from === j.from) continue;
      if (!o.blue && (o.waited < PATIENCE || o.waited <= m.waited)) continue;
      // One waiting for room is only owed it by those who would take it; one that couldn't go anyway,
      // with someone standing in its way, is owed nothing (they may be waiting for this one).
      if (h.by[i] === BLOCKED) continue;
      if (h.by[i] === FULL ? o.via.to === j.to : this.shape.meets(j, o.via) > -Infinity) return true;
    }
    return false;
  }

  /** May a vehicle cross (or join the ring at) the junction ahead now? */
  private mayEnter(m: Mover, j: Join, info: NodeInfo): boolean {
    if (m.kind === 'car' && this.closedStreets.has(j.b.seg)) {
      // Closed since it set off along this road: it turns off here.
      m.leaving = true;
      return false;
    }
    const box = this.box(info.id);
    if (info.kind === 'crossing') {
      // Not while the barriers are down or on their way, nor without time to be over (there is room on
      // the far side, so it won't be held up on the way) before they start to close.
      if (this.closedCrossings.has(info.id) || this.barrierDown(info.id) >= 0.2) return false;
      const v = Math.min(m.top, this.speed(j.a.seg) * m.pace);
      const far = (info.stop.get(j.a.seg) ?? 0) + (this.clearOf(j) ?? 0) + 2 * m.half;
      const eta = (this.trainEta.get(info.id) ?? Infinity) - this.frameClock;
      if (eta < CLOSE_AHEAD_TICKS + 8 + (1.4 * far) / Math.max(0.1, v)) return false;
    }
    if (this.feet.size) {
      if (this.feet.has(j.armB)) return false;
      // (One whose nose is on the crossing already only blocks it by waiting: they let it by.)
      const past = m.viaAt + j.cut - m.t - m.half < (info.foot.get(j.a.seg) ?? 0) + 0.7;
      if (this.feet.has(j.armA) && !past) return false;
    }
    if (this.people.length && swing(m)) {
      // A long one waits for those walking round the corner it will cut across; soon they wait for it.
      if (m.waited > TURN_ASK) this.turning.push(m);
      for (const p of this.people) if (p.waited === 0 && inSwing(m, j, p.x, p.z)) return false;
    }
    if (!this.roomBeyond(m, j, box)) return this.wait(m, box, FULL);
    if (info.kind === 'ring') {
      for (let i = 0; i < box.n; i++) {
        const o = box.who[i]!;
        const k = box.way[i]!;
        if (o === m || k.kind !== 'ring') continue;
        const pos = this.along(o, k);
        if (k.from === j.from) continue;
        if (pos - o.half > k.leave + 1) continue;
        // How far round the ring it has still to come to reach the way in, and to its own way off.
        const ang = k.a0 - (pos - k.enter) / k.r;
        const d = ((((ang - j.a0) % TWO_PI) + TWO_PI) % TWO_PI) * k.r;
        const round = TWO_PI * k.r;
        if (round - d < o.half + m.half + GAP) return false;
        if (d < 12 + o.half + m.half && k.leave - pos > d - m.half - 4) return false;
      }
      return true;
    }
    for (let i = 0; i < box.n; i++) {
      const k = box.way[i]!;
      const o = box.who[i]!;
      if (o === m || k.from === j.from) continue;
      // Two that both set out from beyond their lines don't wait for each other.
      if (o.go < 0 && !o.join && o.via === k && this.over(m) && m.waited > o.waited) continue;
      // In the way until its tail is past where the two ways meet.
      if (this.along(o, k) - o.half < this.shape.meets(j, k))
        return this.wait(m, box, o.waited > 6 ? BLOCKED : CROSSED);
    }
    // (One that set out from beyond the line is in everyone's way until it has gone.)
    return m.blue || this.over(m) || !this.yields(m, j, box);
  }

  /**
   * Can someone on foot step out across an arm of a junction (`armKey`), `foot` metres from its middle?
   * Not with anything on the crossing, on its way over the junction by this road, or too near to stop.
   */
  clearToCross(arm: number, foot: number): boolean {
    const seg = arm >> 1;
    const sd = this.world.netState.segments.get(seg);
    if (!sd) return false;
    const atB = (arm & 1) === 1;
    const box = this.boxes.get(atB ? sd.b : sd.a);
    for (let i = 0; box?.used && i < box.n; i++) {
      const way = box.way[i]!;
      const m = box.who[i]!;
      // (One still waiting for leave won't get it while they are crossing.)
      if ((way.armA === arm || way.armB === arm) && (m.join || m.go >= 0 || m.via !== way)) return false;
    }
    const len = this.world.net.curve(seg).length;
    const s = atB ? len - foot : foot;
    for (const key of this.shape.lanes(seg)) {
      const fwd = (key & 2) !== 0;
      const u = fwd ? s : len - s;
      const lane = this.lane(key);
      for (let i = 0; i < lane.n; i++) {
        const e = lane.list[i]!;
        // (Where it is now: the lists are from before its last step.)
        const on = e.main && !e.m.join ? e.m.base + e.m.t + e.m.half - e.front : 0;
        if (e.rear + on > u + 1.6) continue;
        if (e.front + on > u - 1.6) return false;
        const v = e.m.v;
        if (e.main && v > 0.2 && e.front + on + (v * v) / (2 * BRAKE) + 3 > u - 2) return false;
      }
    }
    return true;
  }

  /** Is there a vehicle on an arm's crossing where someone on foot would step to (x, z)? */
  inTheWay(arm: number, x: number, z: number): boolean {
    const seg = arm >> 1;
    const sd = this.world.netState.segments.get(seg);
    if (!sd) return false;
    for (const key of this.shape.lanes(seg)) {
      const lane = this.lane(key);
      for (let i = 0; i < lane.n; i++) if (within(lane.list[i]!.m, x, z)) return true;
    }
    const box = this.boxes.get((arm & 1) === 1 ? sd.b : sd.a);
    for (let i = 0; box?.used && i < box.n; i++) if (within(box.who[i]!, x, z)) return true;
    return false;
  }

  /** Would a step from (x, z) to (nx, nz) take someone on foot in under a vehicle turning back or cutting a corner? */
  swingsAt(x: number, z: number, nx: number, nz: number): boolean {
    for (const m of this.turning) {
      const j = swing(m);
      if (j && inSwing(m, j, nx, nz) && !inSwing(m, j, x, z)) return true;
    }
    return false;
  }

  /** Metres its nose may go before it would come to someone crossing the road in front of it. */
  private someoneAhead(m: Mover, look: number): number {
    // The crossings it comes to: those of the junction it is at, and the one on its way out of the last.
    const way = m.join ?? m.via;
    if (
      !(way && (this.feet.has(way.armA) || this.feet.has(way.armB))) &&
      !(!m.join && this.feet.has(armKey(m.legs[m.leg]!.seg, m.dir < 0)))
    )
      return Infinity;
    const c = Math.cos(m.heading);
    const s = Math.sin(m.heading);
    let room = Infinity;
    for (const p of this.afoot) {
      const dx = p.x - m.x;
      const dz = p.z - m.z;
      const along = dx * c + dz * s - m.half;
      if (along > -0.3 && along < look && Math.abs(dz * c - dx * s) < 1.5) room = Math.min(room, along - 1);
    }
    return room;
  }

  /** Does it stand before a stranger who can't get by for it? */
  private noseToNose(m: Mover): boolean {
    for (const s of this.strangers) {
      if (!s.stuck || floors(m.y, s)) continue;
      const [c, q] = [Math.cos(s.heading), Math.sin(s.heading)];
      const [dx, dz] = [m.x - s.x, m.z - s.z];
      const along = dx * c + dz * q;
      if (along > 0 && along < s.half + m.half + 4 && Math.abs(dz * c - dx * q) < s.wide + m.half + 1.5)
        return true;
    }
    return false;
  }

  /** Metres its nose may go along its way before it would come to a stranger. */
  private strangerAhead(m: Mover, look: number): number {
    let room = Infinity;
    for (const s of this.strangers) {
      const far = look + m.half + s.half + 4;
      if (Math.abs(s.x - m.x) > far || Math.abs(s.z - m.z) > far || floors(m.y, s)) continue;
      const c = Math.cos(s.heading);
      const q = Math.sin(s.heading);
      const p = this.a;
      // (From a little behind its nose: one that has come in at its side holds it as well.)
      for (let d = Math.min(room, m.half - 0.6); d < m.half + look; d += 1.2) {
        this.point(m, d, p);
        const dx = p.x - s.x;
        const dz = p.z - s.z;
        if (Math.abs(dx * c + dz * q) > s.half + 0.7 || Math.abs(dz * c - dx * q) > s.wide + HALF_WIDE)
          continue;
        room = Math.min(room, d - m.half - 1.6);
        break;
      }
    }
    return room;
  }

  /** Is the road clear for one to turn back across it here? */
  private mayTurnBack(m: Mover, j: Join): boolean {
    const s = j.b.s0;
    if (this.crossed(j.b.seg, s - m.half - 3, s + m.half + 3)) return false;
    // Its nose and tail swing out over the pavement.
    if (!j.flip) for (const p of this.people) if (inSwing(m, j, p.x, p.z)) return false;
    const len = this.world.net.curve(j.b.seg).length;
    for (const key of j.sweeps!) {
      const at = key & 2 ? s : len - s;
      const half = j.flip ? j.lead / 2 : 5.5;
      const u = !j.flip ? at : (key & 2) === (j.from & 2) ? at - half : at + half;
      const lane = this.lane(key);
      for (let i = 0; i < lane.n; i++) {
        const e = lane.list[i]!;
        if (e.m === m || e.m.parked) continue;
        if (e.front > u - half && e.rear < u + half) return false;
        // One coming on that couldn't pull up in time.
        if (e.main && e.front <= u - half && e.front + (e.m.v * e.m.v) / BRAKE + 2 > u - half) return false;
      }
    }
    return true;
  }

  // Moving ------------------------------------------------------------------------------------------

  /** Metres its nose may go before it would close up on what is ahead of it. */
  private roomAhead(m: Mover, look: number): number {
    let room = Infinity;
    const j = m.join;
    const nose = m.half;
    if (!j) {
      const lane = m.queue;
      const u = m.base + m.t;
      for (let i = m.at + 1; i < lane.n; i++) {
        const e = lane.list[i]!;
        if (e.m === m || (e.main && this.passes(m, e.m))) continue;
        if (e.rear < u - m.half) continue;
        // Already beside one that has stopped at the kerb: it drives on past.
        if (e.rear < u + nose && (e.m.parked || e.m.kerb)) continue;
        room = e.rear - (u + nose) - GAP;
        break;
      }
      // Just out of a place where lanes run together, one still merging may be ahead.
      const i = m.into;
      const box = i && i.node >= 0 && m.t < 20 ? this.boxes.get(i.node) : undefined;
      if (box?.used)
        for (let q = 0; q < box.n; q++) {
          const o = box.who[q]!;
          const k = box.way[q]!;
          if (o === m || o.join !== k || k.to !== m.key || k.kind === 'ring') continue;
          const gap = k.lead - k.length + o.jt - m.t;
          if (gap > 0) room = Math.min(room, gap - o.half - nose - GAP);
        }
      if ((m.via ? m.viaAt : m.end) - m.t > look + nose || !m.out || room < 0) return room;
    }
    const way = j ?? m.via ?? m.out!;
    // From its middle to the start of the join, or to the end of it.
    const pos = j ? m.jt : m.t - (m.via ? m.viaAt : m.end);
    if (way.node >= 0) {
      const box = this.boxes.get(way.node);
      if (box?.used)
        for (let i = 0; i < box.n; i++) {
          const o = box.who[i]!;
          const k = box.way[i]!;
          if (o === m) continue;
          const at = this.along(o, k);
          let gap = Infinity;
          if (k === way || (k.from === way.from && at - o.half < 7)) {
            // Measured from the junction: a turn starts farther back than the way straight on.
            const d = at - k.cut - (pos - way.cut);
            if (d > 0) gap = d;
          } else if (
            way.kind === 'ring' &&
            k.kind === 'ring' &&
            k.to !== way.to &&
            pos > way.enter - 4 &&
            at - o.half < k.leave + 4
          ) {
            const mine = way.a0 - (pos - way.enter) / way.r;
            const theirs = k.a0 - (at - k.enter) / k.r;
            const d = (((mine - theirs) % TWO_PI) + TWO_PI) % TWO_PI;
            // Ahead is further round, within half a turn, and only as far as its own way off.
            if (d < Math.PI && pos + d * way.r - o.half < way.leave) gap = d * way.r;
          } else if (k.to === way.to) {
            // Two lanes running into one: whoever is farther on goes first, the other falls in behind it.
            const mine = way.lead - way.length + pos;
            const theirs = k.lead - k.length + at;
            if (theirs > mine || (theirs === mine && o.id < m.id)) gap = theirs - mine;
          }
          if (gap < Infinity) room = Math.min(room, gap - o.half - nose - GAP);
        }
    }
    // The last one on the road beyond.
    const lane = this.lane(way.to);
    const from = this.inLane(way.b, way.lead);
    const here = from - way.length + pos;
    // (Turning back in the road, what comes along the other side behind it is not ahead of it.)
    const past = way.kind === 'back' ? from - 1 : here;
    for (let i = 0; i < lane.n; i++) {
      const e = lane.list[i]!;
      if (e.m === m || (e.rear + e.front) / 2 < past || (e.main && this.passes(m, e.m, way.offB))) continue;
      room = Math.min(room, e.rear - here - nose - GAP);
      break;
    }
    return room;
  }

  /**
   * Does one go by the other rather than wait behind it? In the same lane, but far enough apart
   * across the road: one stands at the kerb, or has pulled aside for blue lights.
   */
  private passes(m: Mover, o: Mover, off = m.off): boolean {
    // Never one that is already on its way over a junction.
    if ((o.go >= 0 && !o.parked) || o.join) return false;
    return Math.abs(off + m.side - o.off - o.side) >= 2.1;
  }

  private drive(m: Mover, dt: number): void {
    m.age += dt;
    if (m.kind === 'car' && this.closedStreets.size && !m.join && !m.leaving) {
      if (!this.closedStreets.has(m.legs[m.leg]!.seg)) m.clears = Infinity;
      else if (m.clears === Infinity) m.clears = CLEARED * (0.3 + 0.7 * ((m.id * 0.618034) % 1));
      else if ((m.clears -= dt) <= 0) m.leaving = true;
    }
    if (m.leaving) {
      m.size -= dt / FADE_TICKS;
      m.v = 0;
      if (m.size <= 0) m.gone = true;
      return;
    }
    if (m.dwell > 0) {
      m.dwell -= dt;
      m.v = 0;
      m.want = m.bay;
      if (m.dwell > 0) return;
    }
    if (m.parked) {
      m.v = 0;
      return;
    }
    if (m.kind === 'service' && m.side > 0.7 && !m.blue && this.besides(m, m.waited < 20 ? 8 : 0)) {
      // It pulls out from the kerb once those going by have gone.
      m.kerb = true;
      m.waited += dt;
      m.v = 0;
      return;
    }
    m.kerb = false;
    if (m.roadAt !== this.speedsAt) {
      m.roadAt = this.speedsAt;
      m.road = this.speed(m.legs[m.leg]!.seg);
    }
    const road = m.road * m.pace;
    let cap = Math.min(m.top, m.join ? Math.min(m.join.speed, Math.max(road, 0.8)) : road);
    const brakes = (m.v * m.v) / (2 * BRAKE);
    const look = brakes + cap * dt + 6;
    let room = this.roomAhead(m, look + 6);
    if (this.afoot.length && this.feet.size) room = Math.min(room, this.someoneAhead(m, look));
    if (this.strangers.length) {
      const to = this.strangerAhead(m, look);
      if (to < 1 && to <= room && m.waited > AFTER_YOU && this.noseToNose(m)) {
        m.leaving = true;
        return;
      }
      room = Math.min(room, to);
    }
    // What it is held by: itself a cause of the queue, or only standing in it.
    let held = room;
    let leads = false;
    if (!m.join) {
      const left = m.end - m.t;
      // Slow into the bend.
      if (m.out && m.out.speed < cap)
        cap = Math.min(cap, Math.sqrt(m.out.speed ** 2 + 2 * BRAKE * Math.max(0, left)));
      if (m.asks && m.go === m.info!.id && m.waited > 8 && !this.over(m)) {
        // It had leave to go but has been held up short of the line: someone else can go instead.
        m.go = -1;
      } else if (m.asks && m.go !== m.info!.id) {
        const toLine = m.line_ - (m.t + m.half);
        if (toLine < look && room + 0.3 >= toLine) {
          if (this.mayEnter(m, m.via!, m.info!)) {
            m.go = m.info!.id;
            this.occupy(m.go, m, m.via!);
          } else if (Math.max(0, toLine) < room) {
            room = Math.max(0, toLine);
            leads = true;
          }
        }
      } else if (m.out?.kind === 'back' && !m.back) {
        // It waits still straight along the road, its nose no more than started round (a tram changing ends has
        // no round to go: it draws up to the end of its run).
        const line = m.out.flip ? left : left - m.half + 1;
        if (line < look) {
          m.back = this.mayTurnBack(m, m.out);
          if (!m.out.flip && (m.back || m.waited > TURN_ASK)) this.turning.push(m);
        }
        if (!m.back && line < room) {
          room = Math.max(0, line);
          leads = true;
        }
      }
      // The next call.
      const wait = m.dwells?.[m.leg] ?? 0;
      if (wait > 0 && !m.served) {
        const stop = Math.max(m.start, m.len - m.short![m.leg]!) - m.t;
        if (stop < 14) m.want = m.bay;
        if (stop <= 0.02) {
          m.served = true;
          m.dwell = wait;
          // (Leave to turn back from here is asked for when it is ready to go, not held all the while.)
          m.back = false;
          m.v = 0;
          m.waited = 0;
          return;
        }
        if (stop < room) {
          room = stop;
          held = Infinity;
        }
      }
    }
    if (m.goalLeg >= 0) room = Math.min(room, this.toGoal(m));
    room = Math.max(0, room);
    let v = Math.min(cap, m.v + PULL * dt);
    if (room < Infinity) v = Math.min(v, Math.sqrt(2 * BRAKE * room), room / dt);
    // The last hand's breadth isn't worth creeping over.
    if (room < 0.02) v = 0;
    else if (room < 0.4) v = Math.min(room / dt, Math.max(v, 0.12));
    const move = v * dt;
    m.v = v;
    if (move < 0.01 * dt) {
      if (Math.min(held, room) < 0.5 || leads) m.waited += dt;
    } else if (move > 0.1 * dt) m.waited = 0;
    if (m.kind === 'car' && m.waited > GIVE_UP_TICKS && (leads || held < Infinity)) {
      // Whoever holds up a queue turns off; those only standing in it have longer.
      if (leads || m.waited > GIVE_UP_TICKS * 1.5) {
        m.leaving = true;
        this.gaveUp++;
        return;
      }
    }
    // Nor does anything else wait for ever: it goes, and is put back where there is room for it.
    if (m.waited > (m.kind === 'service' ? GIVE_UP_TICKS : GIVE_UP_TICKS * 2) && m.kind !== 'car')
      m.leaving = true;
    if (move > 0) {
      m.still = false;
      this.advanceBy(m, move);
    }
  }

  /** Metres of its route left to where the sim has it. */
  toGoal(m: Mover): number {
    if (m.goalLeg < m.leg) return m.goalLeg < 0 ? 0 : -1;
    const j = m.join;
    let d = -(j ? m.end + Math.min(1, m.jt / (j.length || 1)) * (j.cut + j.lead) : m.t);
    for (let i = m.leg; i < m.goalLeg; i++) d += Math.abs(m.legs[i]!.s1 - m.legs[i]!.s0);
    return d + m.goalT;
  }

  private advanceBy(m: Mover, move: number): void {
    for (let guard = 0; guard < 8; guard++) {
      if (m.join) {
        m.jt += move;
        if (m.jt < m.join.length) return;
        move = m.jt - m.join.length;
        const j = m.join;
        m.join = null;
        m.jt = 0;
        m.leg = m.loop ? (m.leg + 1) % m.legs.length : m.leg + 1;
        if (m.go === j.node) m.go = -1;
        this.settle(m);
        if (m.gone) return;
        m.t = m.start;
      }
      m.t += move;
      const wait = m.dwells?.[m.leg] ?? 0;
      if (wait > 0 && !m.served) {
        // Never past a call it has to make.
        const stop = Math.max(m.start, m.len - m.short![m.leg]!);
        if (m.t > stop) m.t = stop;
        return;
      }
      if (m.t < m.end) return;
      if (!m.out) {
        m.t = Math.min(m.t, m.len);
        if (m.kind === 'car' && m.t >= m.len - 1e-3) m.gone = true;
        return;
      }
      if ((m.out === m.via && m.asks && m.go !== m.info!.id) || (m.out.kind === 'back' && !m.back)) {
        m.t = m.end;
        return;
      }
      move = m.t - m.end;
      m.t = m.end;
      m.join = m.out;
      m.jt = m.out.flip;
    }
  }

  // Where that puts them ----------------------------------------------------------------------------

  /** The point `d` metres ahead of a vehicle's middle along its way (behind it when negative). */
  point(m: Mover, d: number, out: Point): void {
    let i = m.leg;
    let j = m.join;
    let into = m.into;
    let next = m.out;
    let l = m.legs[i]!;
    let len = m.len;
    let pos = j ? m.jt + d : m.t + d;
    for (let guard = 0; guard < 12; guard++) {
      if (j) {
        if (pos >= 0 && pos <= j.length) {
          this.shape.joinPoint(j, pos, out);
          break;
        }
        if (pos < 0) {
          // Back on to leg i.
          into = i > 0 || m.loop ? (i === m.leg ? m.into : this.joinAfter(m, i - 1)) : null;
          l = m.legs[(i + m.legs.length) % m.legs.length]!;
          len = Math.abs(l.s1 - l.s0);
          pos += len - j.cut;
          next = j;
          j = null;
        } else {
          pos += j.lead - j.length;
          into = j;
          i++;
          l = m.legs[i % m.legs.length] ?? j.b;
          len = Math.abs(l.s1 - l.s0);
          next = this.joinAfter(m, i);
          j = null;
        }
        continue;
      }
      if (into && pos < into.lead) {
        pos += into.length - into.lead;
        j = into;
        i--;
        continue;
      }
      // (Not past the end of the leg where a tram changes ends: its nose stands there.)
      if (next && pos > len - next.cut && !(next.flip && pos <= len + 0.5)) {
        pos -= len - next.cut;
        j = next;
        continue;
      }
      if (i === m.leg && m.curve) this.shape.curvePoint(m.curve, l, m.dir, pos, m.off, out);
      else if (this.shape.has(l.seg)) this.shape.legPoint(l, pos, this.shape.offset(l.seg, m.line), out);
      break;
    }
  }

  /** Set a vehicle's place, heading and pitch from where its axles stand on the road. */
  place(m: Mover): void {
    const a = this.a;
    const b = this.b;
    this.point(m, m.axle, a);
    this.point(m, -m.axle, b);
    const dx = a.x - b.x;
    const dz = a.z - b.z;
    const flat = Math.sqrt(dx * dx + dz * dz);
    if (flat > 0.05) {
      m.heading = Math.atan2(dz, dx);
      // Turned back on itself, its axles are nearer together than it is long: level it.
      m.pitch = Math.atan2(a.y - b.y, Math.max(flat, m.axle * 2));
    }
    m.x = (a.x + b.x) / 2;
    m.z = (a.z + b.z) / 2;
    m.y = (a.y + b.y) / 2;
    if (m.side) {
      m.x -= Math.sin(m.heading) * m.side;
      m.z += Math.cos(m.heading) * m.side;
    }
  }

  // The clock ---------------------------------------------------------------------------------------

  /**
   * Move everyone to the display clock's `tick`. Whoever draws vehicles calls this first; only the
   * first call at a tick does anything. Short steps, so vehicles keep their distance and give way
   * even at a low frame rate.
   */
  advance(tick: number): void {
    if (tick === this.lastTick) return;
    const dt = this.lastTick < 0 ? 0 : Math.max(0, Math.min(30, tick - this.lastTick));
    this.lastTick = tick;
    const hour = Math.floor(hourOfDay(tick));
    this.share = TRAFFIC.profile[hour] ?? 0.5;
    const key = `${hour}:${this.world.trafficVersion}`;
    if (key !== this.speedKey) {
      this.speedKey = key;
      this.speeds.clear();
      this.speedsAt++;
    }
    this.follow();
    if (this.ground !== this.world.terrainVersion) {
      // The ground moved under them: even those standing still.
      this.ground = this.world.terrainVersion;
      for (const m of this.movers) m.still = false;
    }
    this.frameClock = 0;
    if (dt > 0) {
      const steps = Math.min(20, Math.ceil(dt / 1.5));
      const d = dt / steps;
      for (let k = 0; k < steps; k++) {
        this.frameClock += d;
        this.gather();
        for (const m of this.movers) if (!m.gone) this.drive(m, d);
        this.drop();
      }
    } else this.drop();
    const ease = 0.22 * dt;
    for (const m of this.movers) {
      const want = this.closedStreets.size && m.kind !== 'car' ? Math.min(m.want, this.mostRight(m)) : m.want;
      if (m.side !== want) {
        m.side += Math.max(-ease, Math.min(ease, want - m.side));
        m.still = false;
      }
      if (m.kind === 'car' && !m.leaving) {
        const last = m.leg === m.legs.length - 1 && !m.join ? m.len - m.t : Infinity;
        m.size = Math.max(0.02, Math.min(1, m.age / FADE_TICKS, last / FADE_METRES));
      }
      if (m.still) continue;
      this.place(m);
      m.still = true;
    }
  }

  private drop(): void {
    let n = 0;
    const list = this.movers;
    for (let i = 0; i < list.length; i++) {
      const m = list[i]!;
      if (!m.gone) list[n++] = m;
    }
    list.length = n;
  }
}

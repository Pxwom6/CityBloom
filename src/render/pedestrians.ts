import { Color, Group, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three';
import type { PersonId } from '../client/peopleWho';
import type { ClientWorld } from '../client/world';
import { TRAFFIC } from '../data/balance';
import { ROAD_TYPES } from '../data/roads';
import { VEHICLE_SPEED_SCALE } from '../data/civic';
import { hourOfDay } from '../sim/time';
import type { TripSample } from '../sim/systems/traffic';
import type { Leg } from '../sim/systems/graph';
import { ModelBuilder } from './assets/builder';
import { toGeometry } from './traffic';
import { footOffset, Footways, type Way } from './footways';
import { uploadInstances } from './geom';
import { RoadFlow } from './roadFlow';
import type { HeightOn } from './roadShape';
import type { Guests } from './festivals';
import { toTheDoor } from './toTheDoor';

/** Walkers only show when the camera is this close (m). */
export const PEDESTRIAN_DISTANCE = 420;
/** Trips short enough to walk (route length, m). */
const WALK_SHOP = 1200;
const WALK_WORK = 900;
const MAX = 240;
/** Walking pace in metres per tick (1.4 m/s on the same time scale as vehicles). */
const PACE = 1.4 * VEHICLE_SPEED_SCALE;
/**
 * They step out across a road smartly, when it is clear; after some ticks at the kerb the traffic stops
 * for them, and if that is no use they think better of it and walk back the way they came.
 */
const CROSS_PACE = 1.7;
const CROSS_ASK = 20;
const CROSS_WAIT = 240;
/** Ticks a walker takes to be indoors once a battle reaches its street. */
const GO_IN = 8;

export const SHIRTS = [
  '#c94c4c',
  '#3f6fb5',
  '#e8c547',
  '#4f9a6a',
  '#e07b39',
  '#8e5bb5',
  '#f2f2ef',
  '#2b2d31',
].map((h) => new Color(h));

export interface Walker {
  id: number;
  trip: TripSample;
  legs: Leg[];
  leg: number;
  t: number;
  /** +1 walks on the right-hand pavement, −1 the left. */
  side: 1 | -1;
  /** Where on this street they turn off at the corner, and the way from there into the next one. */
  end: number;
  way: Way | null;
  /** On that way: the point they are making for (-1 while on the street), and ticks spent waiting to cross. */
  to: number;
  waited: number;
  /** On the way back from where the trip goes; and whether they have turned back once at a road nobody let them over. */
  homeward: boolean;
  turned?: boolean;
  /** Where they are on the pavement's line, and how far to the side of it they keep, so nobody walks inside anybody. */
  px: number;
  pz: number;
  ox: number;
  oz: number;
  /** Which resident it is, if one of the city's (`PedestrianRenderer.who`). */
  who?: PersonId | number;
  /** Walking to a festival or a match (City Life), in this shirt if it matters. */
  guest?: boolean;
  shirt?: Color;
  /** On its way in from a street a battle has emptied: 0 to 1, and gone. */
  indoors?: number;
  pace: number;
  x: number;
  y: number;
  z: number;
  heading: number;
}

/** How far off the pavement's middle one keeps, by their number: within a step of it, each their own way. */
function apart(id: number): { ox: number; oz: number } {
  const turn = id * 2.399963;
  const far = 0.3 * Math.sqrt(((id * 0.618034) % 1) * 0.9 + 0.1);
  return { ox: Math.cos(turn) * far, oz: Math.sin(turn) * far };
}

function reversed(legs: Leg[]): Leg[] {
  return legs
    .slice()
    .reverse()
    .map((l) => ({ seg: l.seg, s0: l.s1, s1: l.s0 }));
}

function routeLength(legs: Leg[]): number {
  return legs.reduce((s, l) => s + Math.abs(l.s1 - l.s0), 0);
}

/** A little person, 1.75 m tall, in two parts: legs and head, and a shirt tinted per instance. */
function figure() {
  const m = new ModelBuilder();
  m.box(-0.12, 0.12, 0, 0.85, -0.17, 0.17, new Color('#3a3f4a'));
  m.box(-0.11, 0.11, 1.47, 1.75, -0.11, 0.11, new Color('#e0b48f'));
  return m.build();
}
function shirt() {
  const m = new ModelBuilder();
  m.box(-0.15, 0.15, 0.85, 1.45, -0.22, 0.22, new Color(1, 1, 1));
  return m.build();
}

/**
 * Pedestrians at close zoom: people walking the short shop and work trips the sim sampled, along
 * the pavement of their route. Like cars they're a visible sample, and clickable.
 */
export class PedestrianRenderer {
  readonly group = new Group();
  /** Share of the full crowd to show (graphics quality). */
  crowd = 1;
  walkers: Walker[] = [];
  /** Streets a battle has emptied (`BattleStreets`): nobody sets out along one, and who is there goes in. */
  closedStreets: ReadonlySet<number> = new Set();
  /** Who else is out: people walking to a festival or a match, or home from it (`FestivalEffects.guests`). */
  guests: Guests | null = null;
  /** Who sets out on a trip (`People.setsOut`): nobody is out twice at once. Null: nobody is left to. */
  who: ((trip: TripSample, driving: boolean) => PersonId | number | null | undefined) | null = null;
  private mesh: InstancedMesh;
  private shirts: InstancedMesh;
  private nextId = 1;
  private lastTick = -1;
  private candidates: TripSample[] = [];
  /** Trips nobody is left at home for: not asked again till somebody may be back. */
  private readonly spent = new Set<TripSample>();
  private spentFor = 0;
  private candKey = '';
  private m = new Matrix4();
  private q = new Quaternion();
  private p = new Vector3();
  private s = new Vector3(1, 1, 1);
  private up = new Vector3(0, 1, 0);
  private phase = 0;
  private at = { x: 0, y: 0, z: 0 };
  /** The traffic they cross in front of, and the way round each junction. */
  readonly flow: RoadFlow;
  private footways: Footways;
  private roads = -1;

  constructor(
    private world: ClientWorld,
    private heightOn: HeightOn,
    flow?: RoadFlow,
  ) {
    this.flow = flow ?? new RoadFlow(world, heightOn);
    this.footways = new Footways(world, this.flow.shape);
    const mat = new MeshLambertMaterial({ vertexColors: true });
    this.mesh = new InstancedMesh(toGeometry(figure()), mat, MAX);
    this.shirts = new InstancedMesh(toGeometry(shirt()), mat, MAX);
    for (let i = 0; i < MAX; i++) this.shirts.setColorAt(i, SHIRTS[i % SHIRTS.length]!);
    for (const m of [this.mesh, this.shirts]) {
      m.count = 0;
      m.frustumCulled = false;
      m.castShadow = true;
      this.group.add(m);
    }
    this.mesh.name = 'pedestrians';
  }

  get count(): number {
    return this.walkers.length;
  }

  /** Metres a walker still has to go. */
  remaining(w: Walker): number {
    let m = -w.t;
    for (let i = w.leg; i < w.legs.length; i++) m += Math.abs(w.legs[i]!.s1 - w.legs[i]!.s0);
    return Math.max(0, m);
  }

  walker(id: number): Walker | undefined {
    return this.walkers.find((w) => w.id === id);
  }

  /** Walker nearest a ground point (within `r` metres), for clicking. */
  walkerAt(x: number, z: number, r = 1.6): Walker | null {
    let best: Walker | null = null;
    let bd = r;
    for (const w of this.walkers) {
      const d = Math.hypot(w.x - x, w.z - z);
      if (d < bd) {
        bd = d;
        best = w;
      }
    }
    return best;
  }

  /** Short trips with an end near the view centre. */
  private refreshCandidates(cx: number, cz: number, r: number): void {
    const key = `${Math.round(cx / 60)}:${Math.round(cz / 60)}:${this.world.trafficVersion}:${this.world.netVersion}`;
    if (key === this.candKey) return;
    this.candKey = key;
    this.spent.clear();
    const r2 = r * r;
    const near = (id: number) => {
      const b = this.world.buildings.get(id);
      return !!b && (b.x - cx) ** 2 + (b.z - cz) ** 2 < r2;
    };
    const some = this.world.trips.filter((t) => {
      if (t.purpose !== 'shop' && t.purpose !== 'work') return false;
      const len = routeLength(t.legs);
      if (len > (t.purpose === 'shop' ? WALK_SHOP : WALK_WORK)) return false;
      if (!t.legs.every((l) => this.world.netState.segments.has(l.seg))) return false;
      return near(t.from) || near(t.to);
    });
    this.candidates = some.map((t) => toTheDoor(this.world, t));
  }

  /** Somebody sets out on one of the trips about; false if nobody did. */
  private spawn(hour: number, cx: number, cz: number, r: number, guest = false): boolean {
    const list = guest ? this.guests!.trips : this.candidates;
    // (Any of them but those there is nobody for: the street fills at once, or not at all, and never a
    // few at a time while the game is paused.)
    let at = Math.floor(Math.random() * list.length);
    for (let k = 0; k < list.length && this.spent.has(list[at]!); k++) at = (at + 1) % list.length;
    const trip = list[at];
    if (!trip || this.spent.has(trip)) return false;
    let back = false;
    if (guest) back = this.guests!.home;
    else if (trip.purpose === 'work')
      back = hour >= 13 || hour < 4 ? Math.random() < 0.85 : Math.random() < 0.15;
    else back = Math.random() < 0.5;
    const legs = back ? reversed(trip.legs) : trip.legs;
    if (this.closedStreets.size && legs.some((l) => this.closedStreets.has(l.seg))) return false;
    // Start somewhere along the route inside the view so the street fills straight away.
    const w: Walker = {
      id: this.nextId++,
      trip,
      legs,
      leg: 0,
      t: 0,
      side: Math.random() < 0.5 ? 1 : -1,
      pace: PACE * (0.8 + Math.random() * 0.4),
      x: 0,
      y: 0,
      z: 0,
      heading: 0,
      end: 0,
      way: null,
      to: -1,
      waited: 0,
      homeward: back,
      px: 0,
      pz: 0,
      ...apart(this.nextId),
    };
    const options: [number, number][] = [];
    for (let i = 0; i < legs.length; i++) {
      const l = legs[i]!;
      const len = Math.abs(l.s1 - l.s0);
      for (let t = 0; t < len; t += 25) {
        const c = this.world.net.curve(l.seg);
        const pt = c.pointAt(Math.max(0, Math.min(c.length, l.s0 + (l.s1 >= l.s0 ? t : -t))));
        if ((pt.x - cx) ** 2 + (pt.z - cz) ** 2 < r * r) options.push([i, t]);
      }
    }
    if (options.length) {
      const [i, t] = options[Math.floor(Math.random() * options.length)]!;
      w.leg = i;
      // (Many people walk the same way to a festival: they don't all set out from the same yard of it.)
      w.t = guest ? t + Math.random() * 24 : t;
    }
    // Not standing in the junction they would have come by.
    const came = w.leg > 0 ? this.footways.round(legs[w.leg - 1]!, legs[w.leg]!, w.side) : null;
    if (came) {
      w.side = came.side;
      w.t = Math.max(w.t, came.lead);
    }
    this.plan(w);
    w.t = Math.min(w.t, w.end);
    this.onStreet(w, legs[w.leg]!);
    if (guest) {
      const { shirts } = this.guests!;
      w.guest = true;
      if (shirts) w.shirt = shirts[Math.floor(Math.random() * shirts.length)];
    }
    // Nor under a bus turning round.
    if (this.flow.swingsAt(Infinity, Infinity, w.px + w.ox, w.pz + w.oz)) return false;
    const who = this.who?.(trip, false);
    if (who === null) {
      this.spent.add(trip);
      return false;
    }
    w.who = who;
    this.walkers.push(w);
    return true;
  }

  /** On to a street: how far along it they go, and which way round the corner at its end. */
  private plan(w: Walker): void {
    const l = w.legs[w.leg]!;
    const next = w.legs[w.leg + 1];
    const len = Math.abs(l.s1 - l.s0);
    w.way = next ? this.footways.round(l, next, w.side) : null;
    w.end = w.way ? Math.max(0, len - w.way.cut) : len;
    w.to = -1;
  }

  /** Walk on for `dt` ticks; false once they have got where they were going. */
  private walk(w: Walker, dt: number): boolean {
    let budget = dt;
    for (let guard = 0; budget > 1e-6 && guard < 12; guard++) {
      if (w.to < 0) {
        const l = w.legs[w.leg]!;
        if (!this.world.netState.segments.has(l.seg)) return false;
        // A level crossing ahead with its barriers down: they wait behind them too.
        const hold = this.barriers(w, l);
        const left = Math.min(w.end, hold) - w.t;
        const need = left / w.pace;
        if (need > budget) {
          const t = w.t;
          w.t += budget * w.pace;
          const { px, pz } = w;
          this.onStreet(w, l);
          if (this.flow.swingsAt(px + w.ox, pz + w.oz, w.px + w.ox, w.pz + w.oz)) {
            // A bus is turning round just there: they let it.
            w.t = t;
            this.onStreet(w, l);
          }
          return true;
        }
        w.t += Math.max(0, left);
        this.onStreet(w, l);
        if (hold < w.end) return true;
        budget -= Math.max(0, need);
        if (!w.legs[w.leg + 1]) return false;
        if (!w.way) {
          w.leg++;
          w.t = 0;
          this.plan(w);
        } else w.to = 0;
        continue;
      }
      const way = w.way!;
      const i = w.to;
      if (i * 2 >= way.pts.length) {
        // Round the corner: on along the next street's pavement.
        w.leg++;
        w.side = way.side;
        w.t = way.lead;
        this.plan(w);
        w.end = Math.max(w.end, w.t);
        const l = w.legs[w.leg]!;
        if (!this.world.netState.segments.has(l.seg)) return false;
        continue;
      }
      const dx = way.pts[i * 2]! - w.px;
      const dz = way.pts[i * 2 + 1]! - w.pz;
      const d = Math.hypot(dx, dz);
      const road = way.over[i]!;
      const fresh = road >= 0 && w.waited >= 0;
      if (fresh) {
        const seg = this.world.netState.segments.get(road >> 1);
        if (!seg) return false;
        w.heading = Math.atan2(dz, dx);
        const foot = this.flow.shape.node(road & 1 ? seg.b : seg.a).foot.get(seg.id) ?? 0;
        if (!this.flow.clearToCross(road, foot)) {
          w.waited += budget;
          // A little patience, then the traffic stops for them.
          if (w.waited > CROSS_ASK) this.flow.feet.add(road);
          if (w.waited >= CROSS_WAIT) this.turnBack(w);
          return true;
        }
        // Off the kerb (marked by a wait below nothing until they are across).
        w.waited = -1;
      }
      const pace = road >= 0 ? w.pace * CROSS_PACE : w.pace;
      if (road >= 0) {
        this.flow.feet.add(road);
        // Something has stopped on the crossing: they wait for it to go rather than walk into it.
        const step = Math.min(d, budget * pace + 0.15) / (d || 1);
        const x = w.px + w.ox;
        const z = w.pz + w.oz;
        if (this.flow.inTheWay(road, x + dx * step, z + dz * step) && !this.flow.inTheWay(road, x, z)) {
          w.heading = Math.atan2(dz, dx);
          this.flow.afoot.push(w);
          return true;
        }
        this.flow.afoot.push(w);
      } else if (this.flow.turning.length) {
        const step = Math.min(d, budget * pace) / (d || 1);
        const x = w.px + w.ox;
        const z = w.pz + w.oz;
        if (this.flow.swingsAt(x, z, x + dx * step, z + dz * step)) return true;
      }
      if (d > budget * pace) {
        w.px += (dx / d) * budget * pace;
        w.pz += (dz / d) * budget * pace;
        w.heading = Math.atan2(dz, dx);
        return true;
      }
      w.px += dx;
      w.pz += dz;
      budget -= d / pace;
      w.waited = 0;
      w.to++;
    }
    return true;
  }

  /** Nobody lets them over: back round the corner as far as they have come, and along the street again. */
  private turnBack(w: Walker): void {
    if (w.turned) {
      // Held up on the way back too: in at the nearest door.
      w.indoors ??= 0;
      return;
    }
    const l = w.legs[w.leg]!;
    const way = w.way!;
    const at = { x: 0, y: 0, z: 0 };
    this.flow.shape.legPoint(l, w.end, footOffset(this.world, l.seg) * w.side, at);
    const pts: number[] = [];
    const over: number[] = [];
    // (They stand at the point before the one they were making for.)
    for (let k = w.to - 1; k >= 0; k--) {
      if (k > 0) pts.push(way.pts[k * 2 - 2]!, way.pts[k * 2 - 1]!);
      else pts.push(at.x, at.z);
      over.push(way.over[k]!);
    }
    const lead = Math.abs(l.s1 - l.s0) - w.end;
    w.way = { cut: 0, lead, side: -w.side as 1 | -1, pts, over };
    w.legs = [{ ...l }, ...reversed(w.legs.slice(0, w.leg + 1))];
    w.leg = w.to = w.waited = 0;
    w.homeward = !w.homeward;
    w.turned = true;
  }

  /** How far along the street they can go before a level crossing's barriers. */
  private barriers(w: Walker, l: Leg): number {
    const closed = this.flow.closedCrossings;
    if (!closed.size) return Infinity;
    const node = this.flow.shape.endNode(l);
    if (!closed.has(node)) return Infinity;
    const stop = Math.abs(l.s1 - l.s0) - (this.flow.shape.node(node).stop.get(l.seg) ?? 0) + 0.6;
    return w.t <= stop + 0.1 ? stop : Infinity;
  }

  private onStreet(w: Walker, l: Leg): void {
    this.flow.shape.legPoint(l, w.t, footOffset(this.world, l.seg) * w.side, this.at);
    w.px = this.at.x;
    w.pz = this.at.z;
    const c = this.world.net.curve(l.seg);
    const dir = l.s1 >= l.s0 ? 1 : -1;
    const tan = c.tangentAt(Math.max(0, Math.min(c.length, l.s0 + dir * w.t)));
    w.heading = Math.atan2(tan.z * dir, tan.x * dir);
  }

  update(displayTick: number, cam: { x: number; z: number; distance: number }): void {
    const dt = this.lastTick < 0 ? 0 : Math.max(0, Math.min(30, displayTick - this.lastTick));
    this.lastTick = displayTick;
    const far = cam.distance > PEDESTRIAN_DISTANCE;
    // (Paused, whoever is on a crossing still is: the traffic mustn't set off as the game goes on.)
    if (dt > 0 || far) {
      this.flow.feet.clear();
      this.flow.afoot.length = 0;
    }
    if (far) {
      this.flow.people = this.walkers = [];
      this.mesh.count = 0;
      this.shirts.count = 0;
      return;
    }
    const r = Math.max(120, cam.distance * 0.9);
    this.refreshCandidates(cam.x, cam.z, r);
    const hour = hourOfDay(displayTick);
    const share = TRAFFIC.profile[Math.floor(hour)] ?? 0.5;
    // People get home, on foot and by car.
    if (this.spent.size && (this.spentFor += dt) > 30) {
      this.spentFor = 0;
      this.spent.clear();
    }
    const target = Math.min(MAX, Math.round(this.candidates.length * 3 * Math.max(0.15, share) * this.crowd));
    // A few a frame, or paused all of them at once: nobody turns up under a pointer in a street that stands still.
    const most = dt > 0 ? 6 : MAX;
    for (let came = 0, tries = 0; this.walkers.length < target && came < most && tries < most * 3; tries++)
      if (this.spawn(hour, cam.x, cam.z, r)) came++;
    const many = this.guests?.trips.length ? Math.round(this.guests.many * this.crowd) : 0;
    if (many) {
      let out = 0;
      for (const w of this.walkers) if (w.guest) out++;
      for (let k = 0; k < 4 && out + k < many && this.walkers.length < MAX; k++)
        this.spawn(hour, cam.x, cam.z, r, true);
    }
    if (this.roads !== this.world.roadsVersion) {
      // The streets changed: everyone starts afresh on the ones there now.
      this.roads = this.world.roadsVersion;
      this.flow.follow();
      for (const w of this.walkers)
        if (w.to < 0 && w.legs.every((l) => this.world.netState.segments.has(l.seg))) this.plan(w);
    }
    const alive: Walker[] = [];
    this.phase += dt;
    let n = 0;
    for (const w of this.walkers) {
      if (!w.legs.every((l) => this.world.netState.segments.has(l.seg)) || !this.walk(w, dt)) continue;
      w.x = w.px + w.ox;
      w.z = w.pz + w.oz;
      const l = w.legs[w.leg]!;
      const seg = this.world.netState.segments.get(l.seg)!;
      if (w.indoors !== undefined || this.closedStreets.has(l.seg)) w.indoors = (w.indoors ?? 0) + dt / GO_IN;
      if ((w.indoors ?? 0) >= 1) continue;
      const rt = ROAD_TYPES[seg.type];
      const crossing = w.to >= 0 && w.way!.over[w.to]! >= 0 && w.waited < 0;
      // Off-screen walkers finish quietly.
      if ((w.x - cam.x) ** 2 + (w.z - cam.z) ** 2 > r * r * 1.6) continue;
      alive.push(w);
      if (n >= MAX) continue;
      const bob = Math.abs(Math.sin((this.phase * 0.9 + w.id) * 1.3)) * 0.06;
      const s = l.s0 + Math.sign(l.s1 - l.s0) * (w.to < 0 ? w.t : Math.abs(l.s1 - l.s0));
      // Up on the pavement, down on the road.
      const up = this.heightOn(l.seg, s, w.x, w.z) + (rt.sidewalk > 0 && !crossing ? 0.34 : 0.2);
      w.y = w.y && dt > 0 ? w.y + Math.max(-0.05 * dt, Math.min(0.05 * dt, up - w.y)) : up;
      if (Math.abs(w.y - up) > 0.3) w.y = up;
      this.p.set(w.x, w.y + bob, w.z);
      this.q.setFromAxisAngle(this.up, -w.heading);
      this.s.setScalar(1 - (w.indoors ?? 0));
      this.m.compose(this.p, this.q, this.s);
      this.mesh.setMatrixAt(n, this.m);
      this.shirts.setMatrixAt(n, this.m);
      this.shirts.setColorAt(n, w.shirt ?? SHIRTS[w.id % SHIRTS.length]!);
      n++;
    }
    this.flow.people = this.walkers = alive;
    for (const m of [this.mesh, this.shirts]) {
      m.count = n;
      uploadInstances(m);
    }
  }
}

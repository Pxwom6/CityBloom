import type { Material } from 'three';
import { burst } from '../audio/synth';
import type { LoopLines } from '../render/loopLines';
import type { Mover } from '../render/roadFlow';
import { Wakes } from '../render/waterProps';
import { nearestBank } from './bank';
import { MOTOR, ToyBoat } from './boat';
import { wrap } from './body';
import { OwnCar } from './cars';
import { Fleet, type Going } from './fleet';
import { recipeOf, VEHICLES, type GarageKind } from './garage';
import type { MakePart, Offer, StreetHost, StreetPart } from './parts';
import { railsAt, railsOf } from './rails';
import { laneFor } from './rescue';
import { ToyTram, TRAMWAY, TRAM_CARS, type Spot, type Track } from './tram';

/**
 * The garage's own part of the street. The city's buses, trams, fire engines, dustcarts and the rest are drawn from
 * close by where the player is; a bus or a tram that stands may be driven off (a tram on its line's rails), and by deep
 * enough water there is a boat.
 */

/** Drawn whole up to so far off (m), plainer up to there, and beyond as the city draws them. */
const NEAR = { close: 48, far: 130 };
/** What the city calls them, and what they are in the garage. */
const CITY: Record<string, GarageKind> = {
  ...{
    police: 'police',
    fire: 'fire',
    ambulance: 'ambulance',
    garbage: 'garbage',
    plough: 'plough',
    bus: 'bus',
  },
};
/** How near a bus or a tram one has to be to get in (m), and how slow it goes (m/s). */
const REACH = { board: 4, slow: 3, boat: 6.5 };
/** Getting nowhere with a pedal down for so long (s) is being stuck: by then it has tried to back out by itself. */
const STUCK = 4;
/** But a long one soon leaps by itself (`PATIENT`): the button is there so long before that (s), or it only flashes by. */
const FIRST = 1.5;
/** Ticks of the city's clock to a second at 1x. */
const TICKS = 8;

/** What is known of a vehicle from the frame before. */
interface Trail {
  x: number;
  z: number;
  heading: number;
  v: number;
  rolled: number;
  steer: number;
}

/** One of a line's, while the player has it. */
interface Lent {
  car: OwnCar;
  back(): void;
  /** A tram's other two cars, for whoever has to stop for them. */
  bodies: { at: Spot & { heading: number; half: number; wide: number }; gone(): void }[];
  tracks: Track[];
}

const A: Spot = { x: 0, y: 0, z: 0 };
const B: Spot = { x: 0, y: 0, z: 0 };

export const garagePart: MakePart = (street) => new GaragePart(street);

export class GaragePart implements StreetPart {
  readonly fleet = new Fleet();
  private readonly wakes = new Wakes();
  private readonly trails = new WeakMap<Mover, Trail>();
  private lent: Lent[] = [];
  private stamp = -1;
  private asleep = true;
  /** Stood about for a picture or a measurement (`stand`). */
  private crowd: [GarageKind, Parameters<Fleet['add']>[1], Going][] = [];
  private time = 0;
  /** Where there is water for a boat, and where they stood when it was looked for. */
  private berth: { x: number; z: number; heading: number; away: number } | null = null;
  private readonly asked = { x: Infinity, z: Infinity };
  private readonly probe: ToyBoat;
  /** The boat that comes next: one with a motor, then one with oars. */
  private static turn = 0;
  /** Where the boat's stern was, the newest first (m apart: `CRUMB`). */
  private crumbs: { x: number; z: number }[] = [];
  private clicks = 0;
  private pulled = 0;

  constructor(private readonly street: StreetHost) {
    const { half, wide } = recipeOf('motorboat').size;
    this.probe = new ToyBoat({ half, wide, axle: half * 0.6 }, MOTOR);
    street.scene.add(this.fleet.group, this.wakes.mesh);
    this.flow.near = (m, kind) => this.dress(m, kind);
  }

  private get flow() {
    return this.street.game.renderer.traffic.flow;
  }

  /** The city is about to draw one of its own: near enough, it is drawn here, as it looks from close by. */
  private dress(m: Mover, kind: string): boolean {
    const { self, game } = this.street;
    const r = game.renderer;
    // The first one asked about since the last picture: a new frame.
    const { frame } = r.renderer.info.render;
    if (frame !== this.stamp) {
      this.stamp = frame;
      this.begin();
    }
    const off = Math.hypot(m.x - self.x, m.z - self.z) - m.half;
    if (off > NEAR.far || (kind !== 'tram' && !CITY[kind])) return false;
    const t = this.trail(m);
    const how: Going = {
      level: off < NEAR.close ? 'near' : 'far',
      rolled: t.rolled,
      steer: t.steer,
      call: m.blue,
      braking: m.v < 0.02 || m.v < t.v - 1e-3,
    };
    t.v = m.v;
    if (kind !== 'tram') this.fleet.add(CITY[kind]!, m, 0.25, how);
    else
      TRAM_CARS.forEach(({ back, half }, k) => {
        const mid = TRAM_CARS[1].back - back;
        this.flow.point(m, mid + half, A);
        this.flow.point(m, mid - half, B);
        const [dx, dz] = [A.x - B.x, A.z - B.z];
        const at = {
          ...{ x: (A.x + B.x) / 2, y: (A.y + B.y) / 2, z: (A.z + B.z) / 2 },
          heading: Math.atan2(dz, dx),
          pitch: Math.atan2(A.y - B.y, Math.max(half, Math.hypot(dx, dz))),
          size: m.size,
        };
        // (Nobody drives from its other end.)
        this.fleet.add(k === 1 ? 'tramMiddle' : 'tram', at, 0.25, {
          ...how,
          steer: 0,
          flip: k === 2,
          empty: k === 2,
        });
      });
    return true;
  }

  private begin(): void {
    const { vehicleLights, calm } = this.street.game.renderer;
    this.asleep = false;
    this.fleet.begin(vehicleLights.night, this.time, calm.soft);
    for (const [kind, at, how] of this.crowd) this.fleet.add(kind, at, 0, how);
  }

  private trail(m: Mover): Trail {
    let t = this.trails.get(m);
    if (!t) this.trails.set(m, (t = { x: m.x, z: m.z, heading: m.heading, v: m.v, rolled: 0, steer: 0 }));
    const gone = (m.x - t.x) * Math.cos(m.heading) + (m.z - t.z) * Math.sin(m.heading);
    if (Math.abs(gone) < 6) t.rolled += gone;
    if (Math.abs(gone) > 0.02) {
      const bend = Math.atan((wrap(m.heading - t.heading) / gone) * m.half * 1.25);
      t.steer += (Math.max(-0.6, Math.min(0.6, bend)) - t.steer) * 0.25;
    }
    t.x = m.x;
    t.z = m.z;
    t.heading = m.heading;
    return t;
  }

  frame(dt: number): void {
    this.time += dt;
    // (The city has none of them, not one: then nobody has asked, and nothing is left standing about.)
    if (this.asleep) this.begin();
    this.asleep = true;
    const { car, game } = this.street;
    for (const l of [...this.lent]) {
      if (!l.car.group.parent) {
        l.back();
        for (const b of l.bodies) b.gone();
        this.lent.splice(this.lent.indexOf(l), 1);
        continue;
      }
      const t = l.car.body;
      if (!(t instanceof ToyTram)) continue;
      l.bodies.forEach((b, k) => Object.assign(b.at, pick(t.cars[k + 1]!)));
      if (l.car === car) this.watch(t, l);
    }
    this.wakes.begin(this.time, game.renderer.vehicleLights.night);
    if (this.ashore) {
      if (car !== this.ashore || Math.abs(car.body.v) > 1) this.ashore = null;
      else if (game.street?.act === 'out') {
        this.ashore = null;
        game.street.controls.press('act');
      }
    }
    const boat = car?.body;
    if (boat instanceof ToyBoat) this.wash(boat, car!.model === 'rowboat');
    else this.crumbs.length = 0;
    this.wakes.end();
  }

  // Trams ------------------------------------------------------------------------------------------

  /** How far it may go before it comes to somebody, forwards and back, and the sound of its wheels. */
  private watch(t: ToyTram, l: Lent): void {
    const front = TRAM_CARS[0].half;
    const tail = TRAM_CARS[2].back + TRAM_CARS[2].half;
    t.room.ahead = t.v >= 0 ? this.clear(t, front, 1, l) : Infinity;
    t.room.behind = t.v <= 0 ? this.clear(t, -tail, -1, l) : Infinity;
    if (t.clicks === this.clicks) return;
    this.clicks = t.clicks;
    const b = this.street.sound();
    if (!b) return;
    const loud = 0.05 + 0.05 * Math.min(1, Math.abs(t.v) / TRAMWAY.top);
    burst(b.ctx, b.out, b.ctx.currentTime + 0.005, { f0: 1900, f1: 900, q: 1.6, gain: loud, dur: 0.035 });
  }

  private clear(t: ToyTram, from: number, dir: 1 | -1, l: Lent): number {
    const { rails } = t;
    if (!rails) return Infinity;
    const look = (t.v * t.v) / (2 * TRAMWAY.brake * 0.8) + 12;
    const own = new Set<unknown>([l.car.stranger, ...l.bodies.map((b) => b.at)]);
    const about = [...this.flow.movers, ...this.street.place.parked].filter(
      (m) => !own.has(m) && Math.hypot(m.x - t.x, m.z - t.z) < look + 34 && !('gone' in m && m.gone),
    );
    if (!about.length) return Infinity;
    for (let d = 0; d < look; d += 1.2) {
      rails.at(t.s + from + d * dir, A);
      for (const m of about) {
        const [c, s] = [Math.cos(m.heading), Math.sin(m.heading)];
        const [x, z] = [A.x - m.x, A.z - m.z];
        const wide = 'wide' in m ? (m as { wide: number }).wide : 1.05;
        if (Math.abs(x * c + z * s) < m.half + 0.3 && Math.abs(z * c - x * s) < wide + 1.1) return d;
      }
    }
    return Infinity;
  }

  /** The end of its line, where whoever drives walks through to the other cab. */
  private changeEnds(t: ToyTram, l: Lent): Offer | null {
    const { rails } = t;
    if (!rails || rails.round || Math.abs(t.v) > 0.6 || l.tracks.length < 2) return null;
    if (rails.long - t.s - TRAM_CARS[0].half > 4) return null;
    const next = l.tracks[(l.tracks.indexOf(rails as Track) + 1) % l.tracks.length]!;
    return {
      ...{ label: 'Turn round', away: 0 },
      go: () => {
        t.set(next, TRAM_CARS[2].back + TRAM_CARS[2].half);
        this.street.say('Off we go, the other way');
      },
    };
  }

  /** The nearest bus or tram that stands, or nearly. */
  private standing(): { m: Mover; kind: 'bus' | 'tram'; away: number; lines: LoopLines } | null {
    const { self, game } = this.street;
    const { transit, railVehicles } = game.renderer;
    let best: ReturnType<GaragePart['standing']> = null;
    for (const [kind, lines] of [
      ['bus', transit.lines],
      ['tram', railVehicles.trams],
    ] as const)
      for (const loop of lines.loops)
        for (const m of loop.movers) {
          if (m.gone || m.size < 0.9 || m.v * TICKS > REACH.slow || m.join?.flip) continue;
          const [x, z] = [self.x - m.x, self.z - m.z];
          if (Math.abs(m.y - self.y) > 2.5 || Math.abs(x) + Math.abs(z) > 30) continue;
          const [c, s] = [Math.cos(m.heading), Math.sin(m.heading)];
          const [u, v] = [
            Math.max(0, Math.abs(x * c + z * s) - m.half),
            Math.max(0, Math.abs(z * c - x * s) - 1.25),
          ];
          const away = Math.hypot(u, v);
          if (away < REACH.board && (!best || away < best.away)) best = { m, kind, away, lines };
        }
    return best;
  }

  private takeOut(m: Mover, kind: 'bus' | 'tram', lines: LoopLines): void {
    const { street } = this;
    if (kind === 'tram') this.flow.point(m, TRAM_CARS[1].back, A);
    else Object.assign(A, { x: m.x, y: m.y, z: m.z });
    const { heading } = m;
    const got = lines.lend(m);
    if (!got) return;
    const car = new OwnCar(kind, VEHICLES[kind].colour);
    const l: Lent = { car, back: got.back, bodies: [], tracks: [] };
    if (car.body instanceof ToyTram) {
      l.tracks = railsOf(got.line, this.flow.shape);
      const on = railsAt(l.tracks, A.x, A.z, heading);
      if (!on) {
        got.back();
        car.dispose();
        return;
      }
      car.body.set(on.track, on.s);
      this.clicks = car.body.clicks;
      l.bodies = [1, 2].map((k) => {
        const { half } = TRAM_CARS[k]!;
        const at = { ...pick((car.body as ToyTram).cars[k]!), half: half + 0.4, wide: 1.25 };
        return { at, gone: street.inTheWay(at) };
      });
    } else car.body.put(street.place, A.x, A.z, A.y + 2, heading);
    this.lent.push(l);
    street.board(car);
  }

  /** Wedged somewhere: up it goes and down again on to its lane, as a hand would put a toy car back. */
  private liftOut(car: OwnCar): void {
    const { street } = this;
    const { x, y, z, heading, size } = car.body;
    const to = laneFor(street.game.world, this.flow.shape, street.place, { x, y, z, heading, size });
    if (!to) {
      street.say('No road near here');
      return;
    }
    car.body.put(street.place, to.x, to.z, to.y + 1, to.heading);
    car.drop = 0;
    street.say('Back on the road');
  }

  // Boats ------------------------------------------------------------------------------------------

  /** Is there room on the water near them for a boat? Looked for again when they have walked on a little. */
  private water(): typeof this.berth {
    const { self, place } = this.street;
    if (Math.hypot(self.x - this.asked.x, self.z - this.asked.z) < 0.8) return this.berth;
    Object.assign(this.asked, { x: self.x, z: self.z });
    this.berth = null;
    if (self.y > 4) return null;
    for (let out = 2.5; out <= REACH.boat; out += 1)
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const [x, z] = [self.x + Math.cos(a) * out, self.z + Math.sin(a) * out];
        if (!place.deep(x, z)) continue;
        // Along the shore, or its nose out to sea.
        for (const heading of [a + Math.PI / 2, a])
          if (this.probe.floats(place, x, z, heading) && this.clearOf(x, z, heading))
            return (this.berth = { x, z, heading, away: out });
      }
    return null;
  }

  /** Not on top of the boat they came in, or a friend's. */
  private clearOf(x: number, z: number, heading: number): boolean {
    const { half, wide } = this.probe.size;
    const [c, s] = [Math.cos(heading), Math.sin(heading)];
    return this.street.place.parked.every((p) => {
      const [pc, ps] = [Math.cos(p.heading), Math.sin(p.heading)];
      return [-1, -0.5, 0, 0.5, 1].every((k) => {
        const [u, v] = [x + c * half * k - p.x, z + s * half * k - p.z];
        return Math.abs(u * pc + v * ps) > p.half + wide || Math.abs(v * pc - u * ps) > p.wide + wide + 0.4;
      });
    });
  }

  private launch(at: { x: number; z: number; heading: number }): void {
    const kind = GaragePart.turn++ % 2 ? 'rowboat' : 'motorboat';
    const car = new OwnCar(kind, VEHICLES[kind].colour);
    car.body.put(this.street.place, at.x, at.z, 0, at.heading);
    this.crumbs.length = 0;
    this.asked.x = Infinity;
    this.street.board(car);
  }

  /** Out on the water there is no hopping out: up comes the boat, and down by the nearest bank, and they are ashore. */
  private toBank(car: OwnCar): void {
    const { street } = this;
    const { place } = street;
    const at = nearestBank(place, this.probe, car.body);
    if (!at) return street.say('No bank near here');
    place.look(at.x, at.z);
    car.body.put(place, at.x, at.z, 0, at.heading);
    this.crumbs.length = 0;
    this.asked.x = Infinity;
    street.sounds.play('call');
    street.say('Back on dry land');
    this.ashore = car;
  }
  /** Brought to the bank, and hopping out as soon as the street has seen that they can. */
  private ashore: OwnCar | null = null;

  /** Foam behind it, and the splash of the oars. */
  private wash(b: ToyBoat, rows: boolean): void {
    const [c, s] = [Math.cos(b.heading), Math.sin(b.heading)];
    const stern = b.size.half * (rows ? 0.7 : 0.9);
    const now = { x: b.x - c * stern, z: b.z - s * stern };
    const last = this.crumbs[0];
    if (!last || Math.hypot(now.x - last.x, now.z - last.z) > CRUMB) {
      this.crumbs.unshift(now);
      if (this.crumbs.length > 50) this.crumbs.pop();
    }
    const list = this.crumbs;
    const long = Math.min((rows ? 6 : 26) * Math.min(1, Math.abs(b.v) / 5), (list.length - 1) * CRUMB);
    if (long > 1)
      this.wakes.add(
        (m, out) => {
          const f = Math.min(list.length - 1.001, m / CRUMB);
          const i = Math.floor(f);
          const p = i ? list[i]! : now;
          const q = list[Math.min(list.length - 1, i + 1)]!;
          out.x = p.x + (q.x - p.x) * (f - i);
          out.z = p.z + (q.z - p.z) * (f - i);
        },
        long,
        rows ? 1 : 2.3,
        Math.min(1, Math.abs(b.v) / (rows ? 9 : 8)),
      );
    if (!rows) return;
    // (The blades go in where a stroke begins.)
    const works = Math.max(b.oars.left, b.oars.right) > 0.2;
    if (works && b.at < this.pulled) {
      const bus = this.street.sound();
      if (bus)
        burst(bus.ctx, bus.out, bus.ctx.currentTime + 0.005, {
          colour: 'pink',
          f0: 900,
          f1: 420,
          q: 0.7,
          gain: 0.09,
          dur: 0.2,
        });
    }
    this.pulled = b.at;
  }

  offer(): Offer | null {
    const { car } = this.street;
    if (car) {
      const l = this.lent.find((o) => o.car === car);
      if (l && car.body instanceof ToyTram) return this.changeEnds(car.body, l);
      if (car.body instanceof ToyBoat)
        return car.lands(this.street.place)
          ? null
          : { label: 'To the bank', away: 0, go: () => this.toBank(car) };
      return car.body.steers &&
        car.body.held > Math.min(STUCK, car.body.feel.lost.after - FIRST) &&
        !this.street.aloft
        ? { label: 'Lift me out', away: 0, go: () => this.liftOut(car) }
        : null;
    }
    const near = this.standing();
    if (near) {
      const { m, kind, away, lines } = near;
      return {
        label: kind === 'bus' ? 'Drive bus' : 'Drive tram',
        away,
        go: () => this.takeOut(m, kind, lines),
      };
    }
    const at = this.water();
    return at && { label: 'Boat', away: at.away, go: () => this.launch(at) };
  }

  /** For tests and pictures: the player at the wheel of one, here (a tram: the city's nearest). */
  bring(kind: GarageKind, at?: { x: number; z: number; heading: number }): boolean {
    const { street } = this;
    const { self, game, place } = street;
    if (VEHICLES[kind].on === 'rails') {
      const lines = game.renderer.railVehicles.trams;
      const all = lines.loops.flatMap((l) => l.movers).filter((m) => !m.gone && !m.join?.flip);
      const far = (m: Mover) => Math.hypot(m.x - self.x, m.z - self.z);
      const m = all.sort((a, b) => far(a) - far(b))[0];
      if (m) this.takeOut(m, 'tram', lines);
      return !!m;
    }
    const { x, z, heading } = at ?? self;
    const car = new OwnCar(kind, recipeOf(kind).paint ?? self.colours.cap);
    place.look(x, z);
    car.body.put(place, x, z, self.y + 3, heading);
    street.board(car);
    return true;
  }

  /** For pictures and measurements: these stand about too, whoever else is there. */
  stand(who: typeof this.crowd): void {
    this.crowd = who;
  }

  dispose(): void {
    this.flow.near = null;
    for (const l of this.lent) {
      l.back();
      for (const b of l.bodies) b.gone();
    }
    this.lent = [];
    this.fleet.dispose();
    this.wakes.mesh.geometry.dispose();
    (this.wakes.mesh.material as Material).dispose();
  }
}

const CRUMB = 0.6;
const pick = ({ x, y, z, heading }: Spot & { heading: number }) => ({ x, y, z, heading });

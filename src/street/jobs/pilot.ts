import type { Mover } from '../../render/roadFlow';
import { DRIVE, type Pedals, type ToyCar } from '../car';
import { wrap } from '../body';
import { Chase } from './chase';
import { Follow, type CityMap } from './cityMap';
import type { Job, Stop } from './types';

/** How far to the left of the line they keep to get round a queue (m). */
const PASS = 3.8;

/**
 * A plain driver who follows the arrows with a thumb and two pedals, for the tests and the tools: what a careful player
 * does, no more. It looks a little ahead along the line, slows for corners and for what is in front, and stops in the
 * ring; behind a queue it goes round if the other side is empty, and stuck, it backs out with the wheel over.
 */
export class Pilot {
  private stuck = 0;
  private back = 0;
  /** The wheel as they back out, and how many times running that has got them nowhere. */
  private way = 0;
  private tries = 0;
  private readonly from = { x: 0, z: 0 };
  private readonly stood = { x: 0, z: 0 };
  /** Seconds they have sat behind somebody, and seconds more they keep to the other side to get past. */
  private held = 0;
  private passing = 0;
  private readonly p = { x: 0, y: 0, z: 0, heading: 0 };

  constructor(
    /** As fast as they dare (m/s). */
    readonly top = 17,
  ) {}

  /** `room(left)` is how far it is to whatever is ahead (m), so far to the left of straight on; or Infinity. */
  drive(
    car: { x: number; z: number; heading: number; v: number },
    follow: Follow,
    to: Stop | null,
    dt: number,
    room: (left: number) => number = () => Infinity,
  ): Pedals {
    let clear = room(0);
    this.held = Math.abs(car.v) < 3 && clear < 9 ? this.held + dt : 0;
    this.passing -= dt;
    const beside = room(PASS);
    if (beside > 26 && this.held > 0.8) this.passing = 2.5;
    else if (beside > 26 && this.passing > 0 && clear < 14) this.passing = Math.max(this.passing, 0.6);
    const aside = this.passing > 0 && beside > 26 ? PASS : 0;
    if (aside) clear = beside;
    const { p } = this;
    // (Going to and fro on the spot is getting nowhere too.)
    this.stuck += dt;
    if (Math.hypot(car.x - this.stood.x, car.z - this.stood.z) > 1.5) {
      this.stood.x = car.x;
      this.stood.z = car.z;
      this.stuck = 0;
    }
    if (this.back > 0) {
      this.back -= dt;
      return { go: 0, brake: 1, steer: this.way };
    }
    const left = to ? Math.hypot(to.x - car.x, to.z - car.z) : Infinity;
    // (Behind somebody, they give them a while.)
    if (this.stuck > (clear < 9 ? 6 : 1.8) && !(to && left < to.r)) {
      // As a three-point turn goes: back with the wheel the other way. That didn't do it: straight back, and further.
      const again = Math.hypot(car.x - this.from.x, car.z - this.from.z) < 6;
      this.tries = again ? this.tries + 1 : 0;
      Object.assign(this.from, { x: car.x, z: car.z });
      const on = follow.ahead(6, p) ? wrap(Math.atan2(p.z - car.z, p.x - car.x) - car.heading) : 1;
      this.way = this.tries % 3 === 0 ? -Math.sign(on) : this.tries % 3 === 1 ? 0 : Math.sign(on);
      this.back = 1.2 + 0.4 * Math.min(4, this.tries);
      this.stuck = 0;
    }
    const look = 5 + Math.abs(car.v) * 0.55;
    if (!follow.ahead(look, p)) {
      if (to) Object.assign(p, { x: to.x, z: to.z });
      else Object.assign(p, { x: car.x + Math.cos(car.heading), z: car.z + Math.sin(car.heading) });
    } else if (aside) {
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

/** What `hands` needs of the street and of its jobs. */
interface Seat {
  readonly car: { body: ToyCar } | null;
  readonly controls: { stick: { x: number; held: boolean }; pedals: { go: boolean; brake: boolean } };
  readonly game: { renderer: { traffic: { flow: { movers: readonly Mover[] } } } };
}
interface Asks {
  readonly job: Job | null;
  readonly follow: Follow | null;
  readonly map: CityMap | null;
}

/** The way over the roads to somebody who is on them (the robber has no arrows of his own). */
export function after(
  map: CityMap,
  from: { x: number; z: number; heading?: number },
  p: { x: number; z: number },
): Follow | null {
  const on = map.on(p.x, p.z, 20);
  const spot = on && { ...map.kerb(on.seg, on.s, 1), x: p.x, z: p.z, r: 1 };
  const way = spot && map.route(from, { ...spot, kind: 'street', id: on.seg, name: '' });
  return way && new Follow(way);
}

/** The pilot at the player's own wheel and buttons, a frame at a time: for the browser tests and the pictures. */
export function hands(s: Seat, jobs: () => Asks | null): (dt: number) => void {
  const pilot = new Pilot();
  let chase: Follow | null = null;
  let ask = 0;
  return (dt) => {
    const { stick, pedals } = s.controls;
    const j = jobs();
    const job = j?.job ?? null;
    const car = s.car?.body;
    if (job instanceof Chase && !job.result && car && j?.map && (ask -= dt) <= 0) {
      ask = 0.4;
      chase = after(j.map, car, job.way.pos);
    } else if (!(job instanceof Chase)) chase = null;
    const to = job?.goals[0] ?? null;
    const way = chase ?? (to && j?.follow);
    if (!car || !way || job?.result) {
      stick.x = 0;
      pedals.go = false;
      // (There, or nothing to do: they stop.)
      pedals.brake = !!car && car.v > 0.5;
      return;
    }
    const over = (left: number) => room(car, s.game.renderer.traffic.flow.movers, left);
    const want = pilot.drive(car, way, chase ? null : to, dt, over);
    stick.held = true;
    // (A thumb's push is gentle in the middle: the wheel wanted, as a push.)
    const w = Math.abs(want.steer);
    const push = DRIVE.dead + (1 - DRIVE.dead) * Math.pow(w, 1 / DRIVE.gentle);
    stick.x = w < 0.02 ? 0 : Math.sign(want.steer) * push;
    pedals.go = want.go > 0.25;
    pedals.brake = want.brake > 0.15;
  };
}

/** How far it is to the tail of whatever drives ahead of a car (m), `left` metres to the left of straight on. */
export function room(car: ToyCar, movers: readonly Mover[], left = 0): number {
  const c = Math.cos(car.heading);
  const s = Math.sin(car.heading);
  let near = Infinity;
  for (const m of movers) {
    const dx = m.x - car.x;
    const dz = m.z - car.z;
    if (m.gone || m.size < 0.6 || Math.abs(dx) > 45 || Math.abs(dz) > 45) continue;
    const ahead = dx * c + dz * s;
    if (ahead > 0 && Math.abs(dz * c - dx * s + left) < 1.9)
      near = Math.min(near, ahead - m.half - car.size.half);
  }
  return near;
}

import { Color, DoubleSide, Group, LatheGeometry, Mesh, MeshLambertMaterial, Vector2 } from 'three';
import {
  DOINGS,
  HANDS,
  ridesWith,
  type AlongSpot,
  type RideSpot,
  type StreetLook,
  type StreetNews,
  type StreetPlace,
} from '../../../relay/street';
import { PLAIN, readLook, type Look } from '../../look/look';
import type { Stranger } from '../../render/roadFlow';
import { GONE } from '../../seat/together';
import { HeardDrive } from '../../seat/rides/wheels';
import { Heard } from '../../seat/turns';
import type { VehicleLights } from '../../render/vehicleLights';
import type { Blobs } from '../blobs';
import { ToyBoat } from '../boat';
import { DRIVE } from '../car';
import { OwnCar } from '../cars';
import { Figure, WAVE } from '../people';
import { isCar, Toy } from '../toys';
import { ToyTram, type Spot } from '../tram';
import { Track, type Pose } from './track';

/** Seconds they take to be gone from sight, or back. */
const FADES = 0.6;

/**
 * A friend down in the street, as this page shows them: their toy person or their car, going the way they went a moment
 * ago (`Track`). Seen from up in the city they grow, as a game piece on a board does, so that one can tell where they are.
 */
export class Friend {
  readonly track = new Track();
  readonly group = new Group();
  /** Where they are shown now; null before anything is known. */
  at: Pose | null = null;
  /** What the traffic sees of them. */
  readonly stranger: Stranger = { x: 0, z: 0, heading: 0, half: 0.4, wide: 0.4 };
  /** The last word heard of them (page clock, ms). */
  heard = -Infinity;
  /** That word itself: a room asks it who is in there with the player (`src/inside/company.ts`). */
  said: { m: StreetPlace; at: number } | null = null;
  /** What they did with their hands on a ride, and when. */
  readonly turns = new Heard();
  /** How they drive a dodgem. */
  readonly dodges = new HeardDrive();
  /** The ride they are on the way round on: there they are when they look again, if their page is out of sight. */
  rode: RideSpot | null = null;
  /** How often they have called the others over; null before their first word. */
  private calls: number | null = null;
  /** What they have done with their hands to something out there, for whoever knows what that is: they take it away. */
  readonly done: number[] = [];
  private did: number | null = null;
  /** Their page isn't in front of them: how much of them is still to be seen (1: all). */
  private there = 1;
  /** How big they are shown (1: as they are). */
  scale = 1;
  car: OwnCar | null = null;
  private figure: Figure;
  private kind = '';
  private gone = 0;
  private wave = -1;
  private time = Math.random() * 9;
  private beeps: number | null = null;
  private waved = false;
  /** The car they ride along in, on show, and which place of it is theirs; and how often they have waved from one. */
  private sits: { car: OwnCar; seat: number } | null = null;
  private waves: number | null = null;
  private tilt = 0;
  private lastY = 0;
  private braking = false;
  /** Where their tram has been, a metre apart, the newest first: the cars behind the first one come that way. */
  private readonly been: (Spot & { heading: number })[] = [];

  constructor(
    readonly id: number,
    /** Their colour in the room: their shirt, their name. */
    readonly shirt: string,
  ) {
    this.figure = new Figure({ shirt });
    this.group.add(this.figure.group);
    this.group.name = 'street-mate';
    this.group.visible = false;
  }

  /** A word of theirs: what is worth a sound comes back. */
  hear(m: Extract<StreetNews, { s: unknown }>, now: number): 'horn' | 'wave' | 'call' | null {
    this.track.hear(m.s, now);
    this.heard = now;
    this.said = { m, at: now };
    if (this.away) this.turns.away();
    else {
      this.turns.hear(m.k, m.s[0], m.at);
      this.dodges.hear(m.k, m.d);
      this.rode = m.k?.[3] === GONE ? m.k : null;
    }
    const calls = m.c ?? 0;
    // (As with the horn: those from before we came are over.)
    const called = this.calls !== null && calls > this.calls;
    this.calls = Math.max(calls, this.calls ?? 0);
    if (m.w) this.wear(m.w);
    if (m.g) {
      const [n, ...parts] = m.g as [number, ...number[]];
      // (What they did before we came is over; and a page that has been loaded again counts from the start.)
      const fresh =
        this.did === null ? 0 : n < this.did ? parts.length : Math.min(n - this.did, parts.length);
      if (fresh) this.done.push(...parts.slice(-fresh));
      this.done.splice(0, this.done.length - HANDS.last * 2);
      this.did = n;
    } else this.did ??= 0;
    const beeps = m.b ?? 0;
    // (The first word's count is of horns sounded before we came.)
    const horn = this.beeps !== null && beeps > this.beeps;
    this.beeps = Math.max(beeps, this.beeps ?? 0);
    const waves = this.track.last?.doing === 'wave';
    // (From a seat they say how often, as from a room.)
    const times = m.a ? (m.h ?? 0) : null;
    const wave = (waves && !this.waved) || (times !== null && this.waves !== null && times > this.waves);
    this.waves = times;
    this.waved = waves;
    if (wave) this.wave = 0;
    if (horn) this.car?.honk();
    return called ? 'call' : horn ? 'horn' : wave ? 'wave' : null;
  }

  private wear({ car, l }: StreetLook): void {
    // (Whatever they say of themselves is a place in this page's own wardrobe, or the plain person.)
    if (this.figure.wear(l ? readLook(l) : PLAIN, this.shirt)) this.car?.seat(this.figure);
    // (A kind this page doesn't know, from a newer one, is a car like any other.)
    const kind = car ? `${isCar(car[0]) ? car[0] : 'hatch'}/${car[1]}` : '';
    if (kind === this.kind) return;
    this.kind = kind;
    this.car?.dispose();
    this.car = null;
    if (car) {
      this.car = new OwnCar(isCar(car[0]) ? car[0] : 'hatch', car[1]);
      this.car.seat(this.figure);
      this.group.add(this.car.group);
      Object.assign(this.stranger, { half: this.car.body.size.half, wide: this.car.body.size.wide });
    } else {
      this.figure.glow(0);
      this.group.add(this.figure.group);
      Object.assign(this.stranger, { half: 0.4, wide: 0.4 });
    }
  }

  /** Whose car they say they are in, or beside at a fire, and what they do there; null: nobody's. */
  get along(): AlongSpot | null {
    return (!this.away && this.said?.m.a) || null;
  }
  /** What they last threw out of it, and to whom (`StreetPlace.o`). */
  get thrown(): readonly number[] {
    return (!this.away && this.said?.m.o) || [];
  }
  /** Whose car they sit in; null: nobody's. */
  get rides(): number | null {
    return ridesWith(this.along);
  }

  /**
   * In that place of a car (a friend's, or the player's own), as part of it: they are where it is, whatever they last
   * said. Null: in none that is here to sit in.
   */
  sitIn(car: OwnCar | null, seat = 0, dt = 0, still = false): void {
    const { sits, figure } = this;
    if (sits && (sits.car !== car || sits.seat !== seat)) {
      sits.car.letGo(figure);
      this.sits = null;
      if (this.car) this.car.seat(figure);
      else this.group.add(figure.group);
    }
    if (!car) return;
    this.time += dt;
    if (this.wave >= 0 && (this.wave += dt) > WAVE) this.wave = -1;
    if (car.hold(seat, figure, this.wave, still ? 0 : this.time)) this.sits = { car, seat };
  }

  /** A frame: `far` is how far the camera is from them if it is up over the city, else null. */
  show(now: number, dt: number, far: number | null, still: boolean, blobs: Blobs | null = null): void {
    const p = this.track.at(now, dt);
    if (!p) return;
    this.at = p;
    this.time += dt;
    // (Behind a door: nothing of them is in the street but their name over it.)
    // (And whoever's page is away goes from sight as a toy does, smaller and smaller.)
    this.there = still ? +!this.away : Math.max(0, Math.min(1, this.there + (this.away ? -dt : dt) / FADES));
    this.group.visible = !this.inside && this.there > 0;
    if (!this.group.visible) return;
    const { car } = this;
    // About as tall as a name on the screen, from any height.
    this.scale = far === null ? 1 : Math.max(1, Math.min(car ? 16 : 26, far / (car ? 62 : 40)));
    Object.assign(this.stranger, { x: p.x, y: p.y, z: p.z, heading: p.heading });
    if (this.wave >= 0 && (this.wave += dt) > WAVE) this.wave = -1;
    this.group.position.set(p.x, p.y, p.z);
    this.group.scale.setScalar(this.scale * this.there * this.there);
    if (car) this.drive(car, p, dt, still);
    else {
      this.gone += Math.abs(p.speed) * dt;
      this.figure.set(0, 0, 0, p.heading, {
        ...{ gone: this.gone, speed: Math.abs(p.speed), air: p.doing === 'jump', wave: this.wave },
        sit: p.doing === 'sit',
        time: this.time,
        still,
      });
    }
    this.lastY = p.y;
    if (blobs) this.shade(blobs);
  }

  /** Drawn somewhere else than where they say they are, or not at all. */
  stand(at: { x: number; z: number } | null): void {
    if (at) Object.assign(this.group.position, at);
    else this.group.visible = false;
  }

  /** The soft patch under them, where the sun throws no shadows. */
  shade(blobs: Blobs): void {
    const { car, at: p } = this;
    if (!p || !this.group.visible || this.scale !== 1 || this.there !== 1) return;
    const { half, wide } = this.stranger;
    const { x, z } = this.group.position;
    if (!car) blobs.add(x, p.y, z, p.heading, 0.5, 0.5, this.tilt);
    else
      for (const s of car.body.stands)
        blobs.add(p.x + s.x, p.y + s.y, p.z + s.z, s.heading, half * 1.1, wide * 1.2, s.pitch);
  }

  /** By lamps after dark, on foot: how much those light them (0: as the night has them). */
  lamplight(on: number): void {
    if (!this.car && !this.sits) this.figure.glow(on);
  }

  /** What they are seen in. */
  get look(): Look {
    return this.figure.look;
  }

  /** Have they gone in somewhere? */
  get inside(): boolean {
    return this.at?.doing === 'inside';
  }

  /** Is their page out of their sight (their phone in a pocket)? */
  get away(): boolean {
    const m = this.said?.m;
    return !!m && DOINGS[m.r ? m.r[8] : m.s[6]] === 'away';
  }

  private drive(car: OwnCar, p: Pose, dt: number, still: boolean): void {
    const b = car.body;
    const turned = Math.atan2(Math.sin(p.heading - b.heading), Math.cos(p.heading - b.heading));
    const rate = dt > 0 && Math.abs(turned) < 0.5 ? turned / dt : 0;
    const ease = 1 - Math.exp(-dt / 0.12);
    const v = Math.abs(p.speed);
    // The wheels point where they must for a turn like that, and the hill is what they climb.
    const most = v < 0.5 ? Infinity : Math.min(v / DRIVE.tight, DRIVE.grip / v);
    b.wheel += (Math.max(-1, Math.min(1, rate / most)) * Math.sign(p.speed || 1) - b.wheel) * ease;
    b.lean += (((rate * p.speed) / DRIVE.grip) * 0.07 - b.lean) * ease;
    if (v > 1 && dt > 0) {
      const up = Math.max(-0.35, Math.min(0.35, Math.atan2(p.y - this.lastY, p.speed * dt)));
      this.tilt += (up - this.tilt) * ease * 0.6;
    }
    this.braking = p.speed < b.v - 0.12 && p.speed > 0.5;
    Object.assign(b, { x: 0, y: 0, z: 0, heading: p.heading, v: p.speed, pitch: this.tilt });
    if (b instanceof ToyBoat) {
      b.oars.left = b.oars.right = Math.min(1, v / 1.2);
      b.at = (b.at + dt * 0.6) % 1;
    } else if (b instanceof ToyTram) this.trail(b, p);
    car.show(dt, still);
  }

  /** The cars behind a tram's first, along the way that one came. */
  private trail(tram: ToyTram, p: Pose): void {
    const { been } = this;
    const off = () => (been.length ? Math.hypot(p.x - been[0]!.x, p.z - been[0]!.z) : 0);
    if (off() > 6) been.length = 0;
    if (!been.length || off() >= 1) been.unshift({ x: p.x, y: p.y, z: p.z, heading: p.heading });
    if (been.length > 26) been.pop();
    const near = off();
    tram.follow((m, out) => {
      // (Ahead of all of them, and behind the oldest: straight on.)
      const k = Math.min(Math.floor(m - near), been.length - 1);
      const from = k < 0 ? p : been[k]!;
      const rest = k < 0 ? m : m - near - k;
      const next = k < 0 ? null : been[k + 1];
      out.x = from.x - p.x + (next ? (next.x - from.x) * rest : -Math.cos(from.heading) * rest);
      out.y = from.y - p.y + (next ? (next.y - from.y) * rest : 0);
      out.z = from.z - p.z + (next ? (next.z - from.z) * rest : -Math.sin(from.heading) * rest);
    });
  }

  /** Their lamps after dark. */
  light(lights: VehicleLights, soft: boolean): void {
    if (!this.car || !this.at || this.inside || this.away || this.scale > 1.5) return;
    const b = this.car.body;
    // (Its own group stands where the car is: for the lamps it is told so.)
    Object.assign(b, { x: this.at.x, y: this.at.y, z: this.at.z });
    this.car.light(lights, this.braking, soft);
    Object.assign(b, { x: 0, y: 0, z: 0 });
  }

  /** How high over their feet a name goes (m). */
  get tall(): number {
    // (Over a tall hat, if they have one; at the wheel, over the roof and what sticks out of it.)
    const hat = Math.min(3, this.figure.crown + 0.28);
    return (this.car ? this.car.tall + 0.55 : Math.max(2.1, hat)) * this.scale;
  }

  dispose(): void {
    this.sits?.car.letGo(this.figure);
    this.group.removeFromParent();
    this.car?.dispose();
    this.figure.dispose();
  }
}

/** Somebody up over the city, as one sees them from the street: a toy balloon in their colour, over what they look at. */
export class Balloon {
  readonly group = new Group();
  private readonly mesh: Mesh;
  private readonly to = { x: 0, y: 0, z: 0 };
  private time = Math.random() * 20;
  private here = false;

  constructor(colour: string) {
    const t = new Toy();
    // An envelope of ten gores, every other one white, and a basket on four ropes.
    const side = [
      [0.4, 2.2],
      [1.5, 3.1],
      [2.75, 4.7],
      [3.3, 6.5],
      [2.9, 8.2],
      [1.7, 9.5],
      [0, 10],
    ].map(([x, y]) => new Vector2(x, y));
    const gore = (Math.PI * 2) / 10;
    for (let k = 0; k < 10; k++)
      t.add(new LatheGeometry(side, 2, k * gore, gore), k % 2 ? new Color('#fff7e8') : new Color(colour));
    t.block([-0.75, 0, -0.75], [0.75, 0.95, 0.75], '#b98a52', 0.12);
    t.block([-0.82, 0.86, -0.82], [0.82, 1.02, 0.82], '#7d5630', 0.06);
    for (const x of [-0.62, 0.62])
      for (const z of [-0.62, 0.62])
        t.block([x - 0.03, 0.9, z - 0.03], [x + 0.03, 2.6, z + 0.03], '#7d5630', 0.01);
    this.mesh = new Mesh(t.build(), new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
    this.group.add(this.mesh);
    this.group.name = 'street-balloon';
  }

  /** Over (x, z), the higher the farther off whoever is in it looks from, and low enough to be seen from the street. */
  show(x: number, z: number, ground: number, far: number, dt: number, still: boolean): void {
    this.time += dt;
    const { to, group } = this;
    Object.assign(to, { x, z, y: ground + Math.max(20, Math.min(42, far * 0.07)) });
    // (A leap across the city isn't flown.)
    const leap = !this.here || Math.hypot(to.x - group.position.x, to.z - group.position.z) > 400;
    const k = leap ? 1 : 1 - Math.exp(-dt / 0.9);
    this.here = true;
    group.position.x += (to.x - group.position.x) * k;
    group.position.y += (to.y - group.position.y) * k;
    group.position.z += (to.z - group.position.z) * k;
    const sway = still ? 0 : 1;
    this.mesh.position.y = Math.sin(this.time * 0.7) * 0.6 * sway;
    this.mesh.rotation.set(Math.sin(this.time * 0.5) * 0.03 * sway, this.time * 0.05 * sway, 0);
    group.scale.setScalar(1.5);
  }

  /** Where their name hangs: under the basket. */
  get name(): number {
    return this.group.position.y - 3.5;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as MeshLambertMaterial).dispose();
  }
}

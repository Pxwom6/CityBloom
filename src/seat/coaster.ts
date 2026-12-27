import { Group, Vector3, type PerspectiveCamera } from 'three';
import type { SeatSounds } from '../audio/seatSounds';
import { coasterName } from '../data/park';
import type { Person } from '../look/person';
import { COASTER_LOOKS } from '../models/park/looks';
import { FRONT, ParkTrain } from '../render/parkTrain';
import { coasterOf, type ParkThing } from '../sim/park/plan';
import { along, placeAt, spotAt, TRAIN, type Ride, type Track } from '../sim/park/track';
import { Crew } from './crew';
import { eyesOf, FOV, outwards, square, viewOf, type Eyes } from './eyes';
import { Hens } from './hens';
import { kindAt, LEAD, Level, LINK, momentsOf, passed, speedAt, type Moments } from './moments';
import type { Aboard, Carrier, Ridden, Sat } from './ridden';
import { acrossOf, rowOf, sitIn } from './sit';

/** Where the photographer hangs on: so far ahead of the front car, up from the rails and to the side (m). */
const PHOTO = { ahead: 2.9, up: 2.4, side: 2.6, fov: 40 };
/** And with somebody in the car beside them: more from the front, on their own side, or one would hide the other. */
const BOTH = { ahead: 3.6, up: 2.5, side: 1.6, fov: 36 };
/** From behind others: over the front of the train, with them in it too. */
const BEHIND = { ahead: 5.5, up: 3.1, side: 2.2, fov: 36 };

const SIDE = new Vector3();

/** A coaster's train with players in its front cars. */
export class TrainCarrier implements Carrier {
  readonly group = new Group();
  readonly train: ParkTrain;
  private readonly crew = new Crew();
  readonly hens: Hens;
  readonly moments: Moments;
  readonly track: Track;
  readonly ride: Ride;
  /** Its middle, metres along the track. */
  s = 0;

  constructor(t: ParkThing) {
    const { track, ride } = coasterOf(t.ring!);
    this.track = track;
    this.ride = ride;
    this.train = new ParkTrain(track, ride, COASTER_LOOKS[t.look ?? 'noodle']!.train, false, 1);
    this.moments = momentsOf(track);
    this.photoAt = this.when(this.moments.photo);
    this.hens = new Hens(this.group, this.photoAt, ride.seconds);
    this.group.add(this.train.group, this.crew.group);
  }
  /** When it comes past there (s; 0: it doesn't); and the camera by the track. */
  when(at: number): number {
    const { track, ride } = this;
    for (let t = 0.1; t < ride.seconds; t += 0.1)
      if (passed(track, placeAt(track, ride, t - 0.1) + LEAD, placeAt(track, ride, t) + LEAD, at)) return t;
    return 0;
  }
  readonly photoAt: number;

  show(a: Aboard): void {
    const { all, t, dt, time, mine = -1, eyes = false, out = false } = a;
    const { track, train } = this;
    this.s = placeAt(track, this.ride, t);
    // (Out on the track a car stays empty once whoever was in it has got off.)
    const rows = Math.max(Crew.rows(all), mine < 0 ? 0 : rowOf(mine) + 1);
    if (out ? rows > train.kept : rows !== train.kept) train.keep(rows);
    train.update(this.s, dt, time);
    this.crew.show(all, track, this.s, dt, time, mine, eyes);
    this.hens.show(a, this.crew);
  }

  /** (One place for all of them, over the first car: in it they sit too close for a name each.) */
  over(_: number, out: Vector3): Vector3 {
    out.set(...spotAt(this.track, along(this.track, this.s + LEAD)).at);
    out.y += 3.3;
    return out;
  }

  dispose(): void {
    this.train.dispose();
    this.crew.dispose();
    this.hens.dispose();
    this.group.removeFromParent();
  }
}

/** The front seat of a coaster, or one behind it with friends. */
export class CoasterRide implements Ridden {
  readonly name: string;
  readonly does = ['Hands up!', 'Hold on'] as const;
  readonly beats = true;
  readonly carrier: TrainCarrier;
  readonly hint?: { text: string; till: number };
  private readonly high: number;
  private readonly level = new Level();
  /** Where across their car they sit (m). */
  private across = 0;
  private links = 0;
  private shook = 0;

  constructor(t: ParkThing) {
    this.name = coasterName(t.called ?? [0, 0]);
    this.carrier = new TrainCarrier(t);
    this.high = FRONT.up[COASTER_LOOKS[t.look ?? 'noodle']!.train];
    const [first] = this.moments.drops;
    if (first) this.hint = { text: 'Hands up when it falls away!', till: this.carrier.when(first.s) };
  }

  private get track(): Track {
    return this.carrier.track;
  }
  private get ride(): Ride {
    return this.carrier.ride;
  }
  get seconds(): number {
    return this.ride.seconds;
  }
  get shouts(): number {
    return this.moments.drops.length;
  }
  get photoAt(): number {
    return this.carrier.photoAt;
  }
  private get moments(): Moments {
    return this.carrier.moments;
  }
  speedAt(t: number): number {
    return speedAt(this.track, this.ride, t);
  }
  gauge(_: number, s: Sat) {
    return [Math.round(s.speed * 3.6), 'km/h'] as const;
  }

  place(a: Aboard): void {
    const seat = a.mine ?? 0;
    const to = acrossOf(
      seat,
      a.all.some((o) => rowOf(o.seat) === rowOf(seat)),
    );
    this.across += (to - this.across) * (a.dt ? 1 - Math.exp(-a.dt * 5) : 1);
    this.carrier.hens.me = null;
    this.carrier.show(a);
  }
  tells(): string | null {
    return this.carrier.hens.tells();
  }

  eyes(s: Sat, e: Eyes, dt: number): void {
    const { track } = this;
    const at = this.carrier.s;
    eyesOf(track, at, rowOf(s.seat), this.across, this.high, e);
    if (s.calm) {
      const p = spotAt(track, along(track, at + LEAD));
      this.level.step(p.way, p.up, dt);
      const { yaw, pitch } = this.level;
      e.look.set(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch));
      e.up.set(0, 1, 0);
      square(e);
    } else if (!s.soft) {
      // The rails under the wheels: more of a tremble the faster it goes.
      this.shook += dt * 34;
      const much = Math.min(1, s.speed / 24) ** 2 * 0.016;
      e.at.y += Math.sin(this.shook * 1.7) * much;
      e.at.x += Math.sin(this.shook * 2.3) * much * 0.7;
    }
    this.carrier.hens.eyes(s, e);
  }
  turned(): number {
    return outwards(this.across);
  }
  view(s: Sat, aspect: number): number {
    return viewOf(aspect, this.across) + (s.calm ? 0 : Math.min(1, s.speed / 24) * FOV.fast);
  }
  towards(seat: number, s: Sat): number {
    if (rowOf(seat) !== rowOf(s.seat)) return 0;
    return s.seat % 2 ? -0.42 : 0.42;
  }

  hear(sounds: SeatSounds, from: number, to: number, s: Sat): void {
    const { track, ride, moments } = this;
    const [a, b] = [placeAt(track, ride, from) + LEAD, placeAt(track, ride, to) + LEAD];
    sounds.speed(s.speed, true);
    const cluck = this.carrier.hens.clucks(from, to, s.seat);
    if (cluck) sounds.play('cluck', cluck);
    const kind = kindAt(track, b);
    if (kind === 'lift') {
      this.links += along(track, b - a);
      if (this.links > LINK) {
        this.links %= LINK;
        sounds.play('clack');
      }
    }
    if (kind === 'brakes' && kindAt(track, a) !== 'brakes') sounds.play('brakes');
    // A little before the edge, so that the shout goes over it with them.
    const early = Math.min(6, s.speed * 0.25);
    for (const d of moments.drops)
      if (passed(track, a + early, b + early, d.s)) {
        sounds.play('cheer', Math.min(1, d.fall / 24));
        if (s.handsUp) sounds.play('mine');
      }
    for (const o of moments.over) if (passed(track, a, b, o)) sounds.play('cheer', 0.8);
  }

  pose(me: Person, s: Sat, brave: boolean): void {
    const at = { row: rowOf(s.seat), across: this.across, up: brave ? 1 : 0, time: s.clock || 1 };
    sitIn(me, this.track, this.carrier.s, at);
    this.carrier.hens.me = me;
  }

  /** From a pole beside the track, back at whoever comes down it. */
  photographer(s: Sat, cam: PerspectiveCamera, look: Vector3, up: Vector3): number {
    const { track, across } = this;
    const row = rowOf(s.seat);
    const from = row ? BEHIND : across ? BOTH : PHOTO;
    const at = along(track, this.carrier.s + LEAD - row * TRAIN.gap);
    const p = spotAt(track, at);
    const q = spotAt(track, at + from.ahead);
    const eye = cam.position.set(...q.at).addScaledVector(up.set(...q.up), from.up);
    SIDE.set(...q.way)
      .cross(up)
      .normalize();
    eye.addScaledVector(SIDE, across < 0 ? -from.side : from.side);
    look
      .set(...p.at)
      .addScaledVector(up.set(...p.up), this.carrier.hens.any ? 1.6 : 1.35)
      .sub(eye)
      .normalize();
    // (Half way between the train's up and everybody's: it leans, but the sky is on top.)
    up.set(p.up[0] * 0.35, 0.65 + p.up[1] * 0.35, p.up[2] * 0.35);
    return from.fov + (this.carrier.hens.any ? 5 : 0);
  }

  caption(s: Sat, brave: boolean): string {
    const all = s.mates.filter((o) => o.hands).length + (brave ? 1 : 0);
    const [speed, unit] = this.gauge(0, s);
    return `${speed} ${unit} · ${this.carrier.hens.has(s.seat) ? 'with a hen' : all > 1 ? `${all} pairs of hands up!` : all ? 'hands up!' : 'holding on'}`;
  }
  words(brave: number): { fact: string; said: string } {
    const long = Math.round(brave);
    const said =
      long >= this.seconds * 0.8
        ? 'Hands up all the way round. A legend!'
        : long >= 2
          ? `Hands up for ${long} seconds. Brave!`
          : 'Next time with your hands up?';
    return {
      fact: `${Math.round(this.ride.top * 3.6)} km/h at its fastest`,
      said: this.carrier.hens.card ?? said,
    };
  }

  dispose(): void {
    this.carrier.dispose();
  }
}

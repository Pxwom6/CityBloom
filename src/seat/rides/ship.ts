import { Group, Matrix4, Vector3, type PerspectiveCamera } from 'three';
import type { SeatSounds } from '../../audio/seatSounds';
import type { Person } from '../../look/person';
import { berthOf, boatShape, helmShape, standShape, type Berth } from '../../models/park/boat';
import { byLamps } from '../../render/parkTrain';
import type { ParkPicture } from '../../render/parkPicture';
import type { ParkThing } from '../../sim/park/plan';
import { SETS_OUT } from '../arrive';
import { People, type Known, type Sitter } from '../crew';
import { square, type Eyes } from '../eyes';
import { brimOf } from '../neighbour';
import { guest, isGuest } from '../guests';
import { rideName } from '../ridable';
import type { Aboard, Carrier, Ridden, Sat } from '../ridden';
import { GLOW, waveWith } from '../sit';
import { Hens } from '../hens';
import { Machine, Toy, ToyPaint } from './machine';
import { goesAt, HIGHS, MOST, photoOf, SWAY, swayAt, weightAt, wideAt } from './sway';

/**
 * The swing ship, sat in (docs/plans/theme-park.md): HMS Quack, to and fro and a bit higher every time. Two friends sit at
 * either end and look at each other the whole way: the one is up as the other is down. Each has a little ship's wheel to
 * hold on to, which steers nothing and spins as they let go.
 */

/** So many seats are never empty: a guest has them until a player comes (both back benches). */
const GUESTS = 6;
/** Seconds in which a ship that swung anyhow hangs still for its riders to get on. */
const COMES = 1.6;
/** The hips over the soles, the eyes over the hips and before them (m). */
const HIPS = 0.74;
const EYE = { y: 0.79, before: 0.17 } as const;
/**
 * How much of what the boat pitches their neck takes back, by the shape of the picture: from up there they see the park and
 * not their own knees, from down there the friend and not only the sky. (`low`: down there in a wide picture, a bit less, or
 * the friend's hat would be out of it.)
 */
const NECK = { wide: 0.42, low: 0.33, tall: 0.5 } as const;
/** A third one, in the next place of the same bench, leans in to be seen; less in a wide hat (m). */
const NEXT = { ahead: 0.4, brim: 0.44, less: 1.6 } as const;
/** The hub of the ship's wheel, from the eye (m), and how far it leans back (radians); how fast it spins let go (1/s). */
const HELM = { y: -0.5, z: -0.88, leans: 0.42, spins: 9 } as const;
/** Their own legs, as they see them (m further ahead than legs are). */
const LEGS = 0.12;
/**
 * The photographer: before the bench, over the next one, as askew as she is. With friends at both ends the photo is two in
 * one, or there would be only backs of heads in it: one's own end as high as it goes, theirs as low.
 */
const PHOTO = { before: 2.05, up: 1.0, look: 0.42, fov: 60 } as const;
/** From so far off with somebody on the outer places, or on the front bench; and so far aside of the tear (m). */
const OFF = { outer: 2.5, front: 3.9, fov: 67, aside: 0.13 } as const;

const M = new Matrix4();
const TURN = new Matrix4();
const V = new Vector3();

interface Pose {
  up: number;
  time: number;
  wave?: number;
  hand?: 1 | -1;
  light: number;
  /** How far round their head is (radians to the left). */
  look: number;
  ahead?: number;
  near?: number;
}

export class ShipCarrier implements Carrier {
  readonly group = new Group();
  readonly open = true;
  private readonly machine: Machine;
  private readonly paint = new ToyPaint();
  private readonly people = new People();
  /** (Each end has its photo as it is up: they are on their heads for both.) */
  readonly hens = new Hens(this.group, Math.min(photoOf(1), photoOf(-1)), SWAY.seconds);
  private readonly boat: Toy;
  /** Which of its turns swings, and how far round everything stood as they came. */
  private readonly swing: number;
  private readonly stood: number[];
  private came = 0;
  /** The first of them sits at the prow: so that they look towards the town. */
  readonly turned: boolean;

  /** How far round it is (radians), and where that has it: from the boat's own metres into the ride's. */
  angle = 0;
  readonly at = new Matrix4();
  /** How light they are at the prow and at the stern (1: they weigh nothing; less than nothing: twice as much). */
  private readonly lights = { [1]: 0, [-1]: 0 };
  private seen = false;
  /** They all look at the photographer. */
  posing = false;

  constructor(
    private readonly t: ParkThing,
    private readonly picture: ParkPicture,
    town: { x: number; z: number } | null = null,
  ) {
    const model = picture.models.get(t)!;
    this.machine = new Machine(model, picture.plain);
    this.boat = new Toy(boatShape, this.paint);
    this.group.add(this.machine.group, this.people.group, this.boat.group);
    this.swing = model.turns!.findIndex((q) => !!q.swing);
    this.stood = [...picture.angles(t.id)];
    this.turned = !!town && town.x < 0;
  }

  light(end: 1 | -1): number {
    return this.lights[end];
  }

  show(a: Aboard): void {
    const { all, t, dt, time, mine = -1, eyes = false } = a;
    this.came = Math.min(1, this.came + dt / COMES);
    const late = (this.stood[this.swing] ?? 0) * (1 - this.came) ** 2 * (1 + 2 * this.came);
    this.angle = swayAt(t) + late;
    const turns = this.machine.model.turns!;
    const angles = turns.map((_, i) => (i === this.swing ? this.angle : (this.stood[i] ?? 0)));
    this.machine.set(angles);
    // (The city's own boat stays until this one is made.)
    this.machine.shows(this.swing, !this.boat.here);
    this.picture.carry(this.t.id, this, angles);
    this.at.makeRotationZ(this.angle).setPosition(...turns[this.swing]!.at);
    for (const end of [1, -1] as const) {
      const { x, y } = berthOf(0, end === 1);
      const to = 1 - weightAt(t, Math.hypot(x, y), Math.atan2(x, -y));
      const k = this.seen ? 1 - Math.exp(-dt * 9) : 1;
      this.lights[end] += (Math.max(-1, Math.min(1, to)) - this.lights[end]) * k;
    }
    this.seen = true;

    this.boat.at(this.at);

    // The park's own guests have what is free of the back benches; whichever end goes up throws its hands in the air.
    const seats = new Set(all.map((o) => o.seat));
    if (mine >= 0) seats.add(mine);
    const sits: Sitter[] = [...all];
    for (let seat = 0; seat < GUESTS; seat++) {
      if (seats.has(seat)) continue;
      const rises = this.angle * this.berth(seat).end;
      sits.push(guest(this.t.id, seat, rises > 0.3 && seat % 4 !== 3));
    }

    const own = eyes && mine >= 0 ? this.berth(mine) : null;
    const put = (o: Sitter, m: Known) => {
      const b = this.berth(o.seat);
      const about = (Math.sin(time * 0.37 + o.id * 2.3) + 0.6 * Math.sin(time * 0.9 + o.id)) * 0.3;
      const beside =
        own && !isGuest(o.id) && own.end === b.end && own.x === b.x ? Math.sign((own.z - b.z) * -b.end) : 0;
      const ahead = beside ? NEXT.ahead - NEXT.less * Math.max(0, brimOf(m.p) - NEXT.brim) : 0;
      const look = this.posing ? 0 : own && !beside ? about * 0.4 : about;
      m.hand = beside < 0 ? 1 : -1;
      this.sits(m.p, o.seat, { up: m.up, time, wave: m.wave, hand: m.hand, light: this.light(b.end), look, ahead, near: beside }); // prettier-ignore
    };
    this.people.show(sits, dt, put, t > SETS_OUT && t < SWAY.seconds - SETS_OUT);
    this.hens.show(a, this.people);
  }

  berth(seat: number): Berth {
    return berthOf(seat, this.turned);
  }
  /** So far before somebody's hips, over them and to their right (m), in the ride's own metres. */
  spot(seat: number, before: number, up: number, right: number, out: Vector3): Vector3 {
    const { end, x, y, z } = this.berth(seat);
    return out.set(x - end * before, y + up, z - end * right).applyMatrix4(this.at);
  }

  sits(p: Person, seat: number, to: Pose): void {
    const { up, time, light, look } = to;
    const { end } = this.berth(seat);
    const [fly, press] = [Math.max(0, light), Math.max(0, -light)];
    for (const [i, leg] of (['legL', 'legR'] as const).entries()) {
      const kick = time ? Math.sin(time * 2.3 + seat * 1.7 + i * 2.6) * 0.07 : 0;
      p.joint(leg, 1.32 + 0.4 * fly - 0.06 * press + kick * fly, 0.08 * fly * (i ? -1 : 1));
    }
    const wag = time ? Math.sin(time * 9 + seat * 2.1) * 0.12 * up : 0;
    const arm = 1.05 + 1.95 * up + 0.3 * fly * (1 - up);
    // (`armL` is on the right of somebody who looks ahead; next to the player it goes straight up.)
    const spread = (side: number) => (side === to.near ? 0.06 : 0.32) * up;
    p.joint('armL', arm + wag, spread(1));
    p.joint('armR', arm - wag, -spread(-1));
    if (to.wave) waveWith(p, to.hand ?? -1, to.wave);
    // (Whoever is up there looks at whoever is down here, and not at their own knees.)
    p.joint('head', this.angle * end * 0.3 + 0.1 * light, 0, look);
    p.lean(0.1 * press);
    p.glow(byLamps.value * GLOW);
    p.moved({ speed: 1, air: false, sit: true, time: time || 1 });
    const b = this.berth(seat);
    TURN.makeRotationY(end > 0 ? Math.PI : 0);
    TURN.setPosition(b.x - end * (to.ahead ?? 0), b.y - HIPS + 0.05 * fly, b.z);
    p.group.matrix.multiplyMatrices(this.at, TURN);
    p.group.matrixWorldNeedsUpdate = true;
  }

  over(seat: number, out: Vector3): Vector3 {
    const { end } = this.berth(seat);
    const { x, y } = berthOf(0, end === 1);
    return out.set(x, y + 1.6, 0).applyMatrix4(this.at);
  }

  dispose(): void {
    this.picture.carry(this.t.id, this, null);
    this.boat.dispose();
    this.hens.dispose();
    this.people.dispose();
    this.machine.dispose();
    this.paint.dispose();
    this.group.removeFromParent();
  }
}

export class ShipRide implements Ridden {
  readonly name: string;
  readonly seconds = SWAY.seconds;
  readonly shouts = HIGHS.length;
  readonly does = ['Hands up!', 'Hold on'] as const;
  readonly beats = true;
  readonly hint = { text: 'A bit higher every time…', till: HIGHS[0]!.t - 2 };
  readonly carrier: ShipCarrier;
  private readonly helm: Toy;
  private readonly stand: Toy;
  private readonly paint = new ToyPaint();
  /** Which end is theirs. */
  private end: 1 | -1 = -1;
  private spin = { at: 0, goes: 0 };
  /** How often they were up there, and how often of that with both hands in the air. */
  private ups = { all: 0, brave: 0 };

  constructor(t: ParkThing, picture: ParkPicture, town: { x: number; z: number } | null) {
    this.name = rideName(t);
    this.carrier = new ShipCarrier(t, picture, town);
    this.helm = new Toy(helmShape, this.paint);
    this.stand = new Toy(standShape, this.paint);
    this.carrier.group.add(this.helm.group, this.stand.group);
  }

  get photoAt(): number {
    return photoOf(this.end) + 0.12;
  }
  speedAt(t: number): number {
    const { x, y } = berthOf(0, false);
    return Math.abs(goesAt(t)) * Math.hypot(x, y);
  }
  gauge(_: number, s: Sat): readonly [number, string] {
    return [this.high(s), 'm up'];
  }
  private high(s: Sat): number {
    return Math.round(this.carrier.spot(s.seat, 0, 0, 0, V).y - 0.9);
  }

  place(a: Aboard): void {
    this.helm.group.visible = this.stand.group.visible = true;
    this.carrier.posing = false;
    this.carrier.hens.me = null;
    this.carrier.show(a);
    this.end = this.carrier.berth(a.mine ?? 0).end;
    const k = 1 - Math.exp(-a.dt * 3);
    this.spin.goes += ((this.free ? HELM.spins : 0) - this.spin.goes) * k;
    this.spin.at += this.spin.goes * a.dt;
  }
  private free = false;
  tells(): string | null {
    return this.carrier.hens.tells();
  }

  eyes(s: Sat, e: Eyes): void {
    const { carrier } = this;
    this.free = s.up > 0.5;
    const bob = s.calm ? 0 : 0.04 * carrier.light(this.end);
    carrier.spot(s.seat, EYE.before, EYE.y + bob, 0, e.at);
    const ahead = -this.end;
    const q = ahead * carrier.angle - 0.05;
    e.look.set(ahead * Math.cos(q), Math.sin(q), 0);
    e.up.set(-ahead * Math.sin(q), Math.cos(q), 0);
    square(e);
    // (Before their hands: see `Hands`.)
    M.makeBasis(e.side, e.up, V.copy(e.look).negate()).setPosition(e.at);
    M.multiply(TURN.makeRotationX(-HELM.leans).setPosition(0, HELM.y, HELM.z));
    this.stand.at(M);
    this.helm.at(M.multiply(TURN.makeRotationZ(this.spin.at + carrier.angle * 0.8)));
    carrier.hens.eyes(s, e);
  }
  /** Their neck takes back some of what the boat pitches. */
  nod(s: Sat, aspect: number): number {
    // (Half of it, for whoever asked for less movement: more, and they would lose sight of their friend.)
    const to = this.end * this.carrier.angle;
    return to * (aspect < 1 || s.calm ? NECK.tall : to < 0 ? NECK.low : NECK.wide);
  }
  turned(): number {
    return 0;
  }
  view(s: Sat, aspect: number): number {
    return (aspect > 1 ? 60 : 80) + (s.calm ? 4 : Math.min(1, s.speed / 9) * 6);
  }
  towards(seat: number, s: Sat): number {
    const [a, b] = [this.carrier.berth(s.seat), this.carrier.berth(seat)];
    // (At the other end they are in sight anyhow.)
    return a.end === b.end && a.x === b.x ? Math.sign((b.z - a.z) * -a.end) * 0.8 : 0;
  }
  feet(legs: Person, s: Sat): void {
    const light = s.calm ? 0 : this.carrier.light(this.end);
    this.carrier.sits(legs, s.seat, { up: 0, time: s.calm ? 0 : s.clock, light, look: 0, ahead: LEGS });
  }

  hear(sounds: SeatSounds, from: number, to: number, s: Sat): void {
    if (to < 1) this.ups = { all: 0, brave: 0 };
    sounds.air(Math.min(1.8, s.speed / 4.5));
    if (to - from > 1) return;
    HIGHS.forEach(({ t, end }, i) => {
      if (from >= t || to < t) return;
      const how = wideAt(t) / MOST;
      sounds.play('creak', how);
      // Whoever is up shouts, the louder the nearer they are.
      sounds.play('cheer', how * (end === this.end ? 1 : 0.35));
      if (end === this.end) {
        this.ups.all++;
        if (s.handsUp) this.ups.brave++;
        if (s.handsUp) sounds.play('mine');
      }
      // (Quack has something to say about it when she goes as high as she can, and doesn't go on about it.)
      if (how >= 1 && i % 3 === 0) sounds.play('quack');
    });
    const cluck = this.carrier.hens.clucks(from, to, s.seat);
    if (cluck) sounds.play('cluck', cluck);
    const stops = SWAY.seconds - 2.2;
    if (from < stops && to >= stops) sounds.play('brakes');
  }

  pose(me: Person, s: Sat, brave: boolean): void {
    const { carrier } = this;
    this.helm.group.visible = this.stand.group.visible = false;
    carrier.posing = true;
    carrier.sits(me, s.seat, { up: brave ? 1 : 0, time: s.clock || 1, light: 0.8, look: 0 });
    carrier.hens.me = me;
  }
  twoInOne(s: Sat): boolean {
    return s.mates.some((o) => this.carrier.berth(o.seat).end !== this.end);
  }
  photographer(s: Sat, cam: PerspectiveCamera, look: Vector3, up: Vector3, nth = 0): number {
    const { carrier } = this;
    const end = nth ? -this.end : this.end;
    // (Whoever sits on the front bench is before the others: from further off, then.)
    const here = [s.seat, ...s.mates.map((o) => o.seat)].filter((q) => carrier.berth(q).end === end);
    const front = here.some((q) => q >= GUESTS);
    const outer = here.some((q) => carrier.berth(q).z);
    const both = this.twoInOne(s);
    const before = front ? OFF.front : outer && both ? OFF.outer : PHOTO.before;
    const aside = both ? (nth ? OFF.aside : -OFF.aside) : 0;
    const mid = end === carrier.berth(0).end ? 0 : 1;
    carrier.spot(mid, before, PHOTO.up, aside, cam.position);
    carrier
      .spot(mid, 0, (front ? 0.1 : PHOTO.look) + (carrier.hens.any ? 0.2 : 0), aside, look)
      .sub(cam.position)
      .normalize();
    up.set(0, 1, 0).transformDirection(carrier.at);
    return (both || front ? OFF.fov : PHOTO.fov) + (carrier.hens.any ? 6 : 0);
  }

  caption(s: Sat, brave: boolean): string {
    const all = s.mates.filter((o) => o.hands).length + (brave ? 1 : 0);
    const hen = this.carrier.hens.has(s.seat);
    const what = hen
      ? 'with a hen'
      : all > 1
        ? `${all} pairs of hands up!`
        : all
          ? 'hands up!'
          : 'at the wheel';
    return `${this.high(s)} m up · ${what}`;
  }
  words(): { fact: string; said: string } {
    const { all, brave } = this.ups;
    const said =
      brave > 1 && brave >= all - 1
        ? 'Hands up every time. Who was steering?'
        : brave
          ? `Hands up ${brave === 1 ? 'once' : `${brave} times`}. Quack saw it.`
          : 'A steady hand at the wheel, captain!';
    return { fact: `${this.top} metres up`, said: this.carrier.hens.card ?? said };
  }
  private get top(): number {
    const { x, y } = berthOf(0, true);
    const at = this.carrier.at.elements[13]!;
    return Math.round(at + Math.hypot(x, y) * -Math.cos(MOST + Math.atan2(x, -y)) - 0.9);
  }

  dispose(): void {
    this.helm.dispose();
    this.stand.dispose();
    this.paint.dispose();
    this.carrier.dispose();
  }
}

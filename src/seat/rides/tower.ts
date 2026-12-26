import { Group, Matrix4, Vector3, type PerspectiveCamera } from 'three';
import type { SeatSounds } from '../../audio/seatSounds';
import type { Person } from '../../look/person';
import { BENCH, gondolaShape, handleShape } from '../../models/park/gondola';
import { byLamps } from '../../render/parkTrain';
import type { ParkPicture } from '../../render/parkPicture';
import type { ParkThing } from '../../sim/park/plan';
import { SETS_OUT } from '../arrive';
import { People, type Known, type Sitter } from '../crew';
import { square, type Eyes } from '../eyes';
import { brimOf } from '../neighbour';
import { rideName } from '../ridable';
import type { Aboard, Carrier, Ridden, Sat } from '../ridden';
import { GLOW, waveWith } from '../sit';
import {
  DROP,
  DROP_DIP,
  DROP_PHOTO,
  DROP_TOP,
  FALL,
  glanceAt,
  lookRound,
  peekAt,
  paceAt,
  RING,
  ringAt,
  weightAt,
} from './drop';
import { Hens } from '../hens';
import { Machine, Toy, ToyPaint } from './machine';

/**
 * The drop tower, sat in (docs/plans/theme-park.md): four abreast on a bench with nothing under their feet, slowly up and
 * once round for a look, a held breath, and down. Their legs fly up as it falls, and everybody's arms.
 */

const TAU = Math.PI * 2;
/** Seconds in which a ring that stood anyhow comes down to where its riders get on. */
const COMES = 1.6;
/** What the city's own ring goes up and down about: a point this far to the side (`Maker.bob`; m). */
const ARC = 400;

/** The eyes (m): how high over the soles, and how far before the hips. */
const EYE = { y: 1.53, before: 0.17 } as const;
/**
 * With somebody beside them: a little further back; and as they look at each other, to the other side, as somebody
 * does who turns to a friend (m; less with one there too). How far round they look then (radians).
 */
const BESIDE = { back: 0.12, aside: 0.26, between: 0.04, wide: 0.62, tall: 0.86 } as const;
/**
 * On the way up: so far round to a friend they look (radians), further back (m) and wider (degrees); and so far that
 * friend leans on the bar (radians). In a picture higher than wide they would be out of it altogether but for that.
 */
const PEEK = {
  wide: { round: 0.12, back: 0, wider: 0, lean: 0 },
  tall: { round: 0.3, back: 0.14, wider: 6, lean: 0.5 },
} as const;
/** Whoever is beside the player sits a little ahead, or they'd be out of sight; less so in a wide hat (m). */
const NEXT = { ahead: 0.27, brim: 0.44, less: 1.6 } as const;
/** How far down they look by themselves: on the way, at the top, and as it falls (radians). */
const DOWN = { way: 0.1, top: 0.3, falls: 0.14 } as const;
/** Their own legs as they see them, a bit further ahead than legs are: they would be out of the picture. */
const LEGS = 0.36;
/** The photographer: before the bench and under it, looking up at all of them. */
const PHOTO = { out: 3.5, aside: 0.8, y: -1.05, look: 0.1, one: 38, all: 50 } as const;
/** Metres between two clacks on the way up. */
const TOOTH = 0.42;

const M = new Matrix4();
const V = new Vector3();

/** Which bench a seat is on, and where across it that is (m to the right of whoever sits there). */
export const benchOf = (seat: number): number => seat >> 2;
export const alongOf = (seat: number): number => BENCH.seats[seat % 4]!;

/** The nearest of these on the same bench: how far to the right they sit (m; less than nothing: to the left); 0: nobody. */
export function besideOf(seat: number, all: Iterable<number>): number {
  let best = 0;
  for (const o of all) {
    if (o === seat || benchOf(o) !== benchOf(seat)) continue;
    const d = alongOf(o) - alongOf(seat);
    if (!best || Math.abs(d) < Math.abs(best) || (Math.abs(d) === Math.abs(best) && d > best)) best = d;
  }
  return best;
}

interface Pose {
  /** How far up their arms are (0 to 1); what they sway by; how long they still wave. */
  up: number;
  time: number;
  wave?: number;
  /** The arm they wave with, or hold on to balloons (1: the one on their right). */
  hand?: 1 | -1;
  /** How light they are: 1 in the fall, less than nothing where the air catches them. */
  light: number;
  /** How far they turn their head (radians to the left). */
  look: number;
  /** How far they lean on the bar (radians). */
  lean?: number;
  /** How far ahead of the bench they are drawn (m); which of their arms the player has before their nose (−1: the left). */
  ahead?: number;
  near?: number;
  /** How much of a look at each other it is just now: that arm comes down, or it would be across their face (0 to 1). */
  glance?: number;
}

export class TowerCarrier implements Carrier {
  readonly group = new Group();
  readonly open = true;
  private readonly machine: Machine;
  private readonly paint = new ToyPaint();
  private readonly people = new People();
  readonly hens = new Hens(this.group, DROP_PHOTO, DROP.seconds);
  private ring: Toy | null = null;
  private benches = 0;
  /** Which of its turns goes up and down, and how far round the others were. */
  private readonly bob: number;
  private readonly stood: number[];
  /** Where the ring was before anybody got on (m over where they do). */
  private readonly from: number;
  private came = 0;
  private spun = 0;
  private readonly town: number;

  /** How high its middle is (m), which way the first bench looks (radians from +x to +z), how light they are. */
  y: number = RING.low;
  faces = 0;
  light = 0;
  private seen = false;
  /** The player's picture is higher than wide. */
  tall = false;
  /** It doesn't turn: the player asked for less movement. */
  steady = false;

  constructor(
    private readonly t: ParkThing,
    private readonly picture: ParkPicture,
    town: { x: number; z: number } | null = null,
  ) {
    const model = picture.models.get(t)!;
    this.machine = new Machine(model, picture.plain);
    this.group.add(this.machine.group, this.people.group);
    this.bob = model.turns!.findIndex((q) => !!q.swing);
    this.stood = [...picture.angles(t.id)];
    this.from = this.high(this.stood[this.bob] ?? 0) - RING.low;
    this.town = town ? Math.atan2(town.z, town.x) : -Math.PI / 2;
  }

  /** The middle of the city's own ring, at this angle of what it hangs on (m); and the other way about. */
  private high(angle: number): number {
    return this.machine.model.turns![this.bob]!.at[1] - ARC * Math.sin(angle);
  }
  private angle(y: number): number {
    return -Math.asin((y - this.machine.model.turns![this.bob]!.at[1]) / ARC);
  }

  show(a: Aboard): void {
    const { all, t, dt, time, mine = -1, eyes = false } = a;
    this.came = Math.min(1, this.came + dt / COMES);
    const late = this.from * (1 - this.came) ** 2 * (1 + 2 * this.came);
    this.y = ringAt(t) + late;
    this.faces = this.town + (this.steady ? 0 : TAU * lookRound(t));
    const light = Math.max(-1, Math.min(1, 1 - weightAt(t)));
    this.light += (light - this.light) * (this.seen ? 1 - Math.exp(-dt * 9) : 1);
    this.seen = true;
    this.spun += dt;

    const turns = this.machine.model.turns!;
    const angles = turns.map((q, i) =>
      i === this.bob ? this.angle(this.y) : (this.stood[i] ?? 0) + (this.spun / 60) * q.rate * TAU,
    );
    this.machine.set(angles);
    this.picture.carry(this.t.id, this, angles);

    const seats = all.map((o) => o.seat);
    if (mine >= 0) seats.push(mine);
    // (The park's own guests make room, a bench at a time.)
    const benches = Math.max(1, ...seats.map((s) => benchOf(s) + 1));
    if (!this.ring || benches > this.benches) {
      this.ring?.dispose();
      this.benches = benches;
      this.ring = new Toy(() => gondolaShape(benches), this.paint);
      this.group.add(this.ring.group);
    }
    // (The city's own ring stays until this one is made.)
    this.machine.shows(this.bob, !this.ring.here);
    this.ring.at(M.makeRotationY(-Math.PI / 2 - this.faces).setPosition(0, this.y, 0));

    const put = (o: Sitter, m: Known) => {
      const next = besideOf(o.seat, seats);
      const about = (Math.sin(time * 0.37 + o.id * 2.3) + 0.6 * Math.sin(time * 0.9 + o.id)) * 0.4;
      const g = this.steady || !next ? 0 : glanceAt(t);
      const look = about * (1 - g) - Math.sign(next) * 1.05 * g;
      const seen = eyes && mine >= 0 && benchOf(mine) === benchOf(o.seat);
      const wide = seen ? Math.max(0, brimOf(m.p) - NEXT.brim) : 0;
      const ahead = seen ? NEXT.ahead - NEXT.less * wide : 0;
      const near = seen ? Math.sign(alongOf(mine) - alongOf(o.seat)) : 0;
      m.hand = near < 0 ? 1 : -1;
      this.sits(m.p, o.seat, {
        up: m.up,
        time,
        wave: m.wave,
        light: this.light,
        look,
        ahead,
        near,
        hand: m.hand,
        glance: g,
        lean: seen ? PEEK[this.tall ? 'tall' : 'wide'].lean * Math.max(0.85, 1 - wide * 2) * peekAt(t) : 0,
      });
    };
    this.people.show(all, dt, put, t > SETS_OUT);
    this.hens.show(a, this.people);
  }

  /** The way somebody in this seat looks (radians from +x to +z). */
  way(seat: number): number {
    return this.faces + (benchOf(seat) * Math.PI) / 2;
  }
  /** So far out from the mast, so far to their right and so high up from the middle of the ring (m). */
  spot(seat: number, far: number, right: number, up: number, out: Vector3): Vector3 {
    const a = this.way(seat);
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return out.set(c * far - s * right, this.y + up, s * far + c * right);
  }

  /** Somebody in their seat. */
  sits(p: Person, seat: number, to: Pose): void {
    const { up, time, light, look } = to;
    const [fly, press] = [Math.max(0, light), Math.max(0, -light)];
    for (const [i, leg] of (['legL', 'legR'] as const).entries()) {
      const sway = time ? Math.sin(time * 2.1 + seat * 1.7 + i * 2.4) * 0.09 : 0;
      p.joint(leg, 0.85 + 0.85 * fly - 0.25 * press + sway * (1 - 0.6 * fly), 0.1 * fly * (i ? -1 : 1));
    }
    const wag = time ? Math.sin(time * 9 + seat * 2.1) * 0.12 * up : 0;
    // (Whoever holds on is lifted off the seat as well, but for their hands.)
    const high = (side: number) => (side === to.near ? up * (1 - (to.glance ?? 0)) : up);
    const arm = (side: number) => 1 + 2 * high(side) + 0.35 * fly * (1 - high(side));
    // (Straight up on the player's side: `armL` is on the right of somebody who looks ahead.)
    const spread = (side: number) => (side === to.near ? 0.06 : 0.3) * high(side);
    p.joint('armL', arm(1) + wag, spread(1));
    p.joint('armR', arm(-1) - wag, -spread(-1));
    if (to.wave) waveWith(p, to.hand ?? -1, to.wave);
    p.joint('head', 0.16 * light + 0.12 * up, 0, look);
    p.lean(to.lean ?? 0);
    p.glow(byLamps.value * GLOW);
    p.moved({ speed: 1, air: false, sit: true, time: time || 1 });
    this.spot(seat, BENCH.out + (to.ahead ?? 0), alongOf(seat), BENCH.feet + 0.05 * light, V);
    p.group.matrix.makeRotationY(-this.way(seat)).setPosition(V);
    p.group.matrixWorldNeedsUpdate = true;
  }

  over(seat: number, out: Vector3): Vector3 {
    return this.spot(seat, 0, 0, 2.6, out);
  }

  dispose(): void {
    this.picture.carry(this.t.id, this, null);
    this.ring?.dispose();
    this.hens.dispose();
    this.people.dispose();
    this.machine.dispose();
    this.paint.dispose();
    this.group.removeFromParent();
  }
}

export class TowerRide implements Ridden {
  readonly name: string;
  readonly seconds = DROP.seconds;
  readonly photoAt = DROP_PHOTO;
  readonly shouts = 1;
  readonly does = ['Hands up!', 'Hold on'] as const;
  readonly beats = true;
  readonly hint = { text: 'Slowly up. A nice look round. And then…', till: DROP_DIP };
  readonly carrier: TowerCarrier;
  /** What they hold on to, as only they see it. */
  private readonly handle: Toy;
  private readonly paint = new ToyPaint();
  /** Seconds into the round. */
  private t = 0;
  /** Is there somebody beside them (0 to 1), how far to the right (m), and is there one on the other side as well? */
  private near = 0;
  private next = 0;
  private between = false;
  private down: number = DOWN.way;
  private teeth = 0;
  /** Seconds their hands were up while it fell. */
  private flew = 0;

  constructor(t: ParkThing, picture: ParkPicture, town: { x: number; z: number } | null) {
    this.name = rideName(t);
    this.carrier = new TowerCarrier(t, picture, town);
    this.handle = new Toy(handleShape, this.paint);
    this.carrier.group.add(this.handle.group);
  }

  speedAt(t: number): number {
    return Math.abs(paceAt(t));
  }
  gauge(_: number, s: Sat): readonly [number, string] {
    // (How high it is on the way up; how fast, once that is all anybody asks.)
    return s.speed > 4 ? [Math.round(s.speed * 3.6), 'km/h'] : [Math.round(this.carrier.y - 0.4), 'm up'];
  }

  place(a: Aboard): void {
    this.handle.group.visible = true;
    this.t = a.t;
    this.carrier.hens.me = null;
    this.carrier.show(a);
    const mine = a.mine ?? 0;
    const seats = a.all.map((o) => o.seat);
    const next = besideOf(mine, seats);
    if (next) this.next = next;
    this.between = !!next && seats.some((o) => benchOf(o) === benchOf(mine) && (alongOf(o) - alongOf(mine)) * next < 0); // prettier-ignore
    const k = a.dt ? 1 - Math.exp(-a.dt * 4) : 1;
    this.near += ((next ? 1 : 0) - this.near) * k;
    const down =
      a.t < DROP_TOP - 2 || a.t > DROP.caught[1]! ? DOWN.way : a.t < DROP_DIP ? DOWN.top : DOWN.falls;
    this.down += (down - this.down) * (a.dt ? 1 - Math.exp(-a.dt * 2.2) : 1);
  }
  tells(): string | null {
    return this.carrier.hens.tells();
  }
  /** How much of a look at each other there is just now (0 to 1), and to which side. */
  private get glance(): number {
    return this.carrier.steady ? 0 : glanceAt(this.t) * this.near;
  }

  /** How much they look to a friend's side on the way up (0 to 1). */
  private get peek(): number {
    return peekAt(this.t) * this.near;
  }
  private get peeks() {
    return PEEK[this.carrier.tall ? 'tall' : 'wide'];
  }

  eyes(s: Sat, e: Eyes, _dt: number, aspect: number): void {
    const { carrier, near, next } = this;
    carrier.steady = s.calm;
    carrier.tall = aspect < 1;
    const side = Math.sign(next);
    const aside = near * (0.1 + (this.between ? BESIDE.between : BESIDE.aside) * this.glance);
    const out = BENCH.out + EYE.before - (BESIDE.back + this.peeks.back * this.peek) * near;
    const bob = s.calm ? 0 : 0.05 * carrier.light;
    carrier.spot(s.seat, out, alongOf(s.seat) - side * aside, BENCH.feet + EYE.y + bob, e.at);
    const a = carrier.way(s.seat);
    const down = s.calm ? DOWN.way : this.down;
    e.look.set(Math.cos(a) * Math.cos(down), -Math.sin(down), Math.sin(a) * Math.cos(down));
    e.up.set(0, 1, 0);
    square(e);
    // (Where their hands are: see `Hands`.)
    this.handle.at(M.makeBasis(e.side, e.up, V.copy(e.look).negate()).setPosition(e.at));
    carrier.hens.eyes(s, e);
  }
  turned(_: Sat, aspect: number): number {
    return Math.sign(this.next) * (this.glance * (aspect > 1 ? BESIDE.wide : BESIDE.tall) + this.peeks.round * this.peek); // prettier-ignore
  }
  /** Held upright, the arm on a friend's side would stand between the two of them. */
  beside(_: Sat, aspect: number): number {
    return aspect < 1 ? Math.sign(this.next) * Math.min(1, 1.6 * Math.max(this.peek, this.glance)) : 0;
  }
  view(s: Sat, aspect: number): number {
    return (
      (aspect > 1 ? 66 : 82) + this.peeks.wider * this.peek + (s.calm ? 0 : Math.min(1, s.speed / 17) * 9)
    );
  }
  towards(seat: number, s: Sat): number {
    if (benchOf(seat) !== benchOf(s.seat)) return 0;
    return Math.sign(alongOf(seat) - alongOf(s.seat)) * 0.7;
  }
  /** Their own legs, over all that. */
  feet(legs: Person, s: Sat): void {
    const light = s.calm ? 0 : this.carrier.light;
    this.carrier.sits(legs, s.seat, { up: 0, time: s.calm ? 0 : s.clock, light, look: 0, ahead: LEGS });
  }

  hear(sounds: SeatSounds, from: number, to: number, s: Sat): void {
    const passed = (t: number) => from < t && to >= t && to - from < 1;
    if (s.speed > 4) sounds.speed(s.speed);
    else sounds.air(Math.min(1, this.carrier.y / RING.high));
    if (to < DROP_TOP) {
      this.teeth += Math.max(0, ringAt(to) - ringAt(from));
      if (this.teeth > TOOTH) {
        this.teeth %= TOOTH;
        sounds.play('clack');
      }
    }
    if (passed(DROP_DIP)) {
      sounds.play('bar');
      sounds.play('gasp', s.mates.length ? 0.6 : 0.2);
    }
    if (passed(DROP.falls)) {
      sounds.play('cheer', 1);
      if (s.handsUp) sounds.play('mine');
    }
    const cluck = this.carrier.hens.clucks(from, to, s.seat);
    if (cluck) sounds.play('cluck', cluck);
    DROP.caught.forEach((t, i) => passed(t) && sounds.play('boing', [1, 0.6, 0.3][i]));
    if (passed(DROP.caught[2]! + 1.2)) sounds.play('brakes');
    if (to < 1) this.flew = 0;
    else if (s.handsUp && to > DROP.falls && to < DROP.caught[1]!) this.flew += to - from;
  }

  pose(me: Person, s: Sat, brave: boolean): void {
    this.handle.group.visible = false;
    this.carrier.sits(me, s.seat, { up: brave ? 1 : 0, time: s.clock || 1, light: 1, look: 0 });
    this.carrier.hens.me = me;
  }
  photographer(s: Sat, cam: PerspectiveCamera, look: Vector3, up: Vector3): number {
    // On whoever is on this bench, from under their feet.
    const on = [s.seat, ...s.mates.map((o) => o.seat)].filter((o) => benchOf(o) === benchOf(s.seat));
    const across = on.map(alongOf);
    const [least, most] = [Math.min(...across), Math.max(...across)];
    const mid = (least + most) / 2;
    const { carrier } = this;
    carrier.spot(s.seat, BENCH.out + PHOTO.out, mid + PHOTO.aside, PHOTO.y, cam.position);
    carrier.spot(s.seat, BENCH.out, mid, PHOTO.look, look).sub(cam.position).normalize();
    up.set(0, 1, 0);
    return PHOTO.one + (PHOTO.all - PHOTO.one) * Math.min(1, (most - least) / 1.98);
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
          : 'holding on';
    return `${Math.round(s.speed * 3.6)} km/h · ${what}`;
  }
  words(): { fact: string; said: string } {
    const all = DROP.caught[1]! - DROP.falls;
    const said =
      this.flew > all * 0.75
        ? 'Hands up all the way down. A legend!'
        : this.flew > 0.4
          ? 'Hands up, a bit of it. Brave!'
          : 'Your tummy will be down in a minute.';
    return { fact: `${Math.round(FALL)} metres straight down`, said: this.carrier.hens.card ?? said };
  }

  dispose(): void {
    this.handle.dispose();
    this.paint.dispose();
    this.carrier.dispose();
  }
}

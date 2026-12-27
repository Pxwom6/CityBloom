import { Group, Matrix4, Vector3, type PerspectiveCamera } from 'three';
import type { SeatSounds } from '../../audio/seatSounds';
import type { Person } from '../../look/person';
import { POT, potShape } from '../../models/park/pot';
import type { Turn } from '../../models/baked';
import { byLamps } from '../../render/parkTrain';
import type { ParkPicture } from '../../render/parkPicture';
import type { ParkThing } from '../../sim/park/plan';
import { People } from '../crew';
import { square, type Eyes } from '../eyes';
import { rideName } from '../ridable';
import type { Aboard, Carrier, Ridden, Sat } from '../ridden';
import { GLOW, rowOf } from '../sit';
import { Machine, Toy, ToyPaint } from './machine';
import { Pendulum } from './pendulum';
import { outwardOf, WHEEL, WHEEL_PHOTO } from './way';

/**
 * The sunflower wheel, sat in (docs/plans/theme-park.md): two to a flower pot, opposite each other, slowly round and a
 * while at the very top. The pot swings when somebody in it leans, and further if they lean in time.
 */

const TAU = Math.PI * 2;
/** Seconds in which a wheel that stood anyhow comes to where its riders get on. */
const COMES = 1.6;
/** Turns from one moment to the next that are no going round any more. */
const LEAP = 0.05;
/** The eyes (m from the bar the pot hangs from): how high, and how far in front of whose head it is. */
const EYE = { y: -0.27, before: 0.17 } as const;
/**
 * With somebody opposite they sit further back (m behind their own head) and look on from a little higher up, or a face an
 * arm's length off is all there would be to see: more so where the picture is narrow. `right`: a little past them
 * (radians); `out`: how much further out than ever their right arm is (m), beside that face. `calm`: so far back sits
 * somebody alone who asked for less movement (m): they don't slide round, and the petals are less of the view from there.
 */
const ACROSS = {
  wide: { behind: 0.1, up: 0.08, right: 0.06, out: 0.36, calm: 0.27 },
  tall: { behind: 0.48, up: 0.3, right: 0.1, out: 0.38, calm: 0.42 },
} as const;
const acrossIn = (aspect: number) => (aspect > 1 ? ACROSS.wide : ACROSS.tall);
/**
 * Two in one pot don't sit along the wheel but nearly across it (radians round from the way the pot rises): one of them
 * would always look into it, at a wall of petals, and both look out past its rims like this.
 */
const ASKEW = -1.4;
/** The photographer: beside the wheel, a little under the bar, looking in at both of them. */
const PHOTO = { y: -0.55, look: -0.48, out: 4.7, fov: 36 } as const;

/** Seconds in which somebody makes room for whoever gets on, or has the pot to themselves again. */
const MOVES = 1.2;

const M = new Matrix4();
const PLACE = new Matrix4();
const V = new Vector3();
const TIP = new Matrix4();

interface Pot {
  toy: Toy;
  hangs: Pendulum;
  /** Where its bar is, and what it carries (the wheel's own metres). */
  bar: Vector3;
  at: Matrix4;
  /** How much whoever sits in it has it to themselves (0 to 1; less than 0: nobody has sat down in it yet). */
  alone: number;
}
/** Where somebody sits in their pot: the way they look (radians from +x to +z), and how far to their left (m). */
interface Place {
  faces: number;
  side: number;
}
const wrap = (a: number) => a - TAU * Math.round(a / TAU);

/** Somebody sits in a pot that is where `pot` says; `look`: how far they turn their head (radians to the left). */
function sitInPot(
  p: Person,
  pot: Matrix4,
  { faces, side }: Place,
  to: { up: number; time: number; wave?: number; look?: number; posing?: boolean },
): void {
  const { up, time } = to;
  p.joint('legL', 1.5);
  p.joint('legR', 1.5);
  const sway = time ? Math.sin(time * 9 + faces) * 0.12 * up : 0;
  const arm = 0.95 + 2.05 * up;
  p.joint('armL', arm + sway, 0.34 * up);
  p.joint('armR', to.wave ? 2.7 : arm - sway, to.wave ? -0.35 + Math.sin(to.wave * 13) * 0.35 : -0.34 * up);
  // (An arm in the air between a face and the camera is all there would be of the face.)
  if (to.posing && to.look) p.joint(to.look < 0 ? 'armL' : 'armR', 0.95 + 0.7 * up);
  // (They look up as they lean, or a wide hat would have their eyes.)
  p.joint('head', 0.3 * up, 0, to.look ?? 0);
  p.lean(0.2 * up);
  p.glow(byLamps.value * GLOW);
  p.moved({ speed: 1, air: false, sit: true, time: time || 1 });
  const [c, z] = [Math.cos(faces), Math.sin(faces)];
  PLACE.makeRotationY(-faces).setPosition(-c * POT.out + z * side, POT.feet, -z * POT.out - c * side);
  M.copy(pot).multiply(PLACE);
  p.group.matrix.copy(M);
  p.group.matrixWorldNeedsUpdate = true;
}

export class WheelCarrier implements Carrier {
  readonly group = new Group();
  private readonly machine: Machine;
  private readonly paint = new ToyPaint();
  private readonly people = new People();
  private readonly pots = new Map<number, Pot>();
  /** The wheel's own turn, and its cabins', each with how far round it was made (radians). */
  private readonly hub: Turn;
  private readonly cabins: { turn: number; at: number }[];
  private readonly far: number;
  /** Which cabin the first pot is in the place of; the others come after it, one by one. */
  private first = -1;
  private from = 0;
  private came = 0;
  private was = 0;
  /** How far round it is (radians). */
  round = 0;
  private readonly free = new Pendulum();
  private angles: number[] = [];

  constructor(
    private readonly t: ParkThing,
    private readonly picture: ParkPicture,
    town: { x: number; z: number } | null = null,
  ) {
    // (Away from the town: that is what there is to have behind one on a photo.)
    this.side = town && town.z > 0 ? -1 : 1;
    const model = picture.models.get(t)!;
    const turns = model.turns!;
    this.machine = new Machine(model, picture.plain);
    this.group.add(this.machine.group, this.people.group);
    const hub = turns.findIndex((q) => !q.level);
    this.hub = turns[hub]!;
    const [hx, hy] = this.hub.at;
    this.cabins = turns.flatMap((q, i) =>
      q.level && q.on === hub + 1 ? [{ turn: i, at: Math.atan2(q.at[1] - hy, q.at[0] - hx) }] : [],
    );
    const one = turns[this.cabins[0]!.turn]!;
    this.far = Math.hypot(one.at[0] - hx, one.at[1] - hy);
    this.round = picture.angles(t.id)[hub] ?? 0;
  }

  /** The way the pot of a row comes round behind the first one's (the wheel turns the right-hand way about +z). */
  private cabinOf(row: number): number {
    const n = this.cabins.length;
    return (((this.first - row) % n) + n) % n;
  }
  /** How far round the wheel is with the first pot at the bottom, `turns` on from there. */
  private aim(cabin: number, turns: number): number {
    return -Math.PI / 2 - this.cabins[cabin]!.at + turns * TAU;
  }

  /** It stands or goes anyhow as somebody gets on: the cabin that comes by first is theirs. */
  private begin(turns: number): void {
    const near = this.cabins.map((_, i) => {
      const d = (this.aim(i, turns) - this.round) / TAU;
      // (There already, but for a hair: not nearly all the way round again.)
      return (d + 1e-6 - Math.floor(d + 1e-6)) * TAU;
    });
    this.first = near.indexOf(Math.min(...near));
    // (Reckoned from less than a cabin before where it is to be.)
    this.from = -near[this.first]!;
    this.came = 0;
  }

  show({ all, t, dt, time, mine = -1, eyes = false }: Aboard): void {
    const turns = WHEEL.at(t);
    // (Friends had it going, or this page fell far behind: from where it is, it comes to where they are.)
    if (this.first < 0 || Math.abs(turns - this.was) > LEAP + dt * 0.1) this.begin(turns);
    this.was = turns;
    this.came = Math.min(1, this.came + dt / COMES);
    const late = this.from * (1 - this.came) ** 2 * (1 + 2 * this.came);
    this.round = this.aim(this.first, turns) + late;

    const rows = new Set(all.map((o) => rowOf(o.seat)));
    if (mine >= 0) rows.add(rowOf(mine));
    // How the bars are hurried along, for what hangs from them.
    const h = 0.2;
    const push = (WHEEL.at(t + h) + WHEEL.at(t - h) - 2 * turns) / (h * h);
    const goes = ((WHEEL.at(t + h) - WHEEL.at(t - h)) / (2 * h)) * TAU;
    const [a, w] = [push * TAU * this.far, goes * goes * this.far];
    this.free.step(dt, 0, a * 0.7);
    const held = t < 0.5 || t > WHEEL.seconds - 2.5;
    this.angles = this.machine.model.turns!.map((q) =>
      q === this.hub ? this.round : q.level ? this.free.out * 0.8 - this.round : 0,
    );
    this.machine.set(this.angles);
    this.picture.carry(this.t.id, this, this.angles);
    for (const [row, pot] of this.pots)
      if (!rows.has(row)) {
        pot.toy.dispose();
        this.pots.delete(row);
      }
    for (const row of rows) {
      const pot = this.pot(row);
      const at = this.round + this.cabins[this.cabinOf(row)]!.at;
      const [c, s] = [Math.cos(at), Math.sin(at)];
      const here = all.filter((o) => rowOf(o.seat) === row);
      const own = mine >= 0 && rowOf(mine) === row;
      const alone = here.length + (own ? 1 : 0) < 2 && !this.steady ? 1 : 0;
      pot.alone =
        pot.alone < 0 ? alone : pot.alone + Math.max(-dt / MOVES, Math.min(dt / MOVES, alone - pot.alone));
      // (Which way of the two the pot can swing somebody leans, however askew they sit.)
      const way = (seat: number) => Math.max(-1, Math.min(1, 6 * Math.cos(this.sits(seat, t).faces)));
      const lean = here.reduce((n, o) => n + (o.hands ? way(o.seat) : 0), own ? way(mine) * this.leans : 0);
      pot.hangs.step(dt, lean, -s * a - c * w, c * a - s * w, held);
      pot.bar.set(this.hub.at[0] + c * this.far, this.hub.at[1] + s * this.far, this.hub.at[2]);
      pot.at.makeRotationZ(pot.hangs.out).setPosition(pot.bar);
      pot.toy.at(pot.at);
    }
    // (The city's own pot stays until the one in its place is made.)
    const taken = (i: number) => [...rows].some((r) => this.cabinOf(r) === i && this.pots.get(r)!.toy.here);
    this.cabins.forEach((c, i) => this.machine.shows(c.turn, !taken(i)));
    this.people.show(all, dt, (o, m) => {
      const { at } = this.pots.get(rowOf(o.seat))!;
      // (Somebody who sits there looks about them; opposite the player, mostly at the player.)
      const about = Math.sin(time * 0.31 + o.id * 2.3) + 0.6 * Math.sin(time * 0.83 + o.id);
      const with_ = mine >= 0 && rowOf(mine) === rowOf(o.seat);
      const place = this.sits(o.seat, t);
      const look = this.posing ? this.cheeks(place) : with_ && eyes ? -0.45 + about * 0.2 : about * 0.5;
      sitInPot(m.p, at, place, { up: m.up, time, wave: m.wave, look, posing: this.posing });
    });
  }
  /** How far the player leans (0 to 1). */
  leans = 0;
  /** Nobody slides round: the player asked for less movement. */
  steady = false;
  /** The photographer's side of the wheel (+z or -z), and do they all look there just now? */
  readonly side: 1 | -1;
  posing = false;
  /** As far round to the camera as a neck goes (radians to the left). */
  cheeks({ faces }: Place): number {
    return Math.max(-1.15, Math.min(1.15, -wrap((this.side * Math.PI) / 2 - faces)));
  }

  /** Two sit opposite each other, a little to the side; one alone goes round the bench, and looks out of the wheel. */
  sits(seat: number, t: number): Place {
    const alone = Math.max(0, this.of(seat)?.alone ?? 0);
    const k = alone * alone * (3 - 2 * alone);
    const row = rowOf(seat);
    // (Along it for the photo, or one of them would have their back to the camera.)
    const across = (seat % 2 ? Math.PI : 0) + (this.posing ? 0 : ASKEW);
    return { faces: across + wrap(this.side * outwardOf(t, row) - across) * k, side: POT.side };
  }

  private pot(row: number): Pot {
    let pot = this.pots.get(row);
    if (!pot) {
      const toy = new Toy(() => potShape(row), this.paint);
      pot = { toy, hangs: new Pendulum(), bar: new Vector3(), at: new Matrix4(), alone: -1 };
      this.pots.set(row, pot);
      this.group.add(toy.group);
    }
    return pot;
  }

  /** The pot somebody with this seat sits in; null: nobody does. */
  of(seat: number): Pot | null {
    return this.pots.get(rowOf(seat)) ?? null;
  }

  over(seat: number, out: Vector3): Vector3 {
    const pot = this.of(seat);
    return pot ? out.copy(pot.bar).add(V.set(0, 1.4, 0)) : out.set(0, 0, 0);
  }

  dispose(): void {
    this.picture.carry(this.t.id, this, null);
    for (const { toy } of this.pots.values()) toy.dispose();
    this.pots.clear();
    this.people.dispose();
    this.machine.dispose();
    this.paint.dispose();
    this.group.removeFromParent();
  }
}

export class WheelRide implements Ridden {
  readonly name: string;
  readonly seconds = WHEEL.seconds;
  readonly photoAt = WHEEL_PHOTO;
  readonly shouts = 0;
  readonly does = ['Rock it!', 'Sit back'] as const;
  readonly hint = { text: 'Lean when the button jumps, and the pot swings', till: 15 };
  readonly carrier: WheelCarrier;
  /** Where the player sits just now. */
  private at: Place = { faces: 0, side: 0 };
  private t = 0;
  /** How much of somebody opposite there is (0 to 1: they have just sat down, or got off). */
  private near = 0;
  /** The furthest it has swung on this round (radians). */
  private most = 0;
  private was = 0;
  private whoop = 0;

  constructor(t: ParkThing, picture: ParkPicture, town: { x: number; z: number } | null) {
    this.name = rideName(t);
    this.carrier = new WheelCarrier(t, picture, town);
  }

  speedAt(t: number): number {
    return Math.abs(WHEEL.at(t + 0.1) - WHEEL.at(t - 0.1)) * 5 * TAU * 6;
  }
  /** How high their eyes are over the ground it stands on (m). */
  private high(s: Sat): number {
    return Math.max(0, (this.carrier.of(s.seat)?.bar.y ?? 0) + EYE.y);
  }
  swing(s: Sat): number {
    return this.carrier.of(s.seat)?.hangs.out ?? 0;
  }
  /** Leaning the way it goes makes it swing further; so does sitting back as it comes the other way. */
  now(s: Sat): boolean {
    const { out, goes } = this.carrier.of(s.seat)!.hangs;
    if (Math.abs(out) + Math.abs(goes) < 0.05) return !s.handsUp && s.clock % 2.4 < 1.2;
    return goes * Math.cos(this.at.faces) < 0 !== s.handsUp;
  }
  gauge(_: number, s: Sat) {
    return [Math.round(this.high(s)), 'm up'] as const;
  }

  place(a: Aboard): void {
    this.carrier.posing = false;
    this.carrier.show(a);
    this.at = this.carrier.sits(a.mine ?? 0, (this.t = a.t));
    const with_ = a.all.some((o) => rowOf(o.seat) === rowOf(a.mine ?? 0)) ? 1 : 0;
    this.near += (with_ - this.near) * (a.dt ? 1 - Math.exp(-a.dt * 4) : 1);
    if (a.out && a.t < 1) this.most = this.whoop = 0;
    this.most = Math.max(this.most, Math.abs(this.carrier.of(a.mine ?? 0)?.hangs.out ?? 0));
  }

  eyes(s: Sat, e: Eyes, _dt: number, aspect: number): void {
    this.carrier.leans = s.up;
    this.carrier.steady = s.calm;
    const pot = this.carrier.of(s.seat)!;
    const { faces, side } = this.at;
    const [c, z] = [Math.cos(faces), Math.sin(faces)];
    // They lean out of it a little as they rock it.
    const to = acrossIn(aspect);
    const sits = this.near * (EYE.before + to.behind) + (s.calm ? (1 - this.near) * to.calm : 0);
    const back = POT.out - EYE.before + sits - s.up * 0.1;
    e.at.set(-c * back + z * side, EYE.y + this.near * to.up, -z * back - c * side).applyMatrix4(pot.at);
    // (Their neck takes most of what the pot swings, more where they are rolled by it; all of it, if they asked for less
    // movement.)
    TIP.makeRotationZ(s.calm ? 0 : pot.hangs.out * (0.35 + 0.15 * Math.abs(c)));
    e.look.set(c, -0.05, z).normalize().transformDirection(TIP);
    e.up.set(0, 1, 0).transformDirection(TIP);
    square(e);
  }
  turned(_: Sat, aspect: number): number {
    return this.near * acrossIn(aspect).right;
  }
  private with(s: Sat): boolean {
    return s.mates.some((o) => rowOf(o.seat) === rowOf(s.seat));
  }
  view(_: Sat, aspect: number): number {
    return (aspect > 1 ? 64 : 82) + this.near * 4;
  }
  past(_: Sat, aspect: number): number {
    return this.near * acrossIn(aspect).out;
  }
  towards(seat: number, s: Sat): number {
    return rowOf(seat) === rowOf(s.seat) ? 0.3 : 0;
  }

  hear(sounds: SeatSounds, from: number, to: number, s: Sat): void {
    const high = Math.min(1, this.high(s) / 14);
    sounds.air(high);
    // (From its very first note.)
    sounds.tune(from || -1e-3, to, 1 - 0.75 * high);
    const { out, goes } = this.carrier.of(s.seat)!.hangs;
    // The bar creaks where the pot turns back.
    const far = Math.abs(out);
    if (Math.sign(goes) !== Math.sign(this.was) && far > 0.05) {
      sounds.play('creak', Math.min(1, far / 0.35));
      // Further than ever: that is worth a shout.
      if (far > Math.max(0.16, this.whoop + 0.05)) {
        this.whoop = far;
        sounds.play(this.with(s) ? 'cheer' : 'mine', 0.2);
      }
    }
    this.was = goes;
  }

  pose(me: Person, s: Sat, brave: boolean): void {
    this.carrier.posing = true;
    const { at } = this.carrier.of(s.seat)!;
    const place = this.carrier.sits(s.seat, this.t);
    const look = this.carrier.cheeks(place);
    sitInPot(me, at, place, { up: brave ? 1 : 0, time: s.clock || 1, look, posing: true });
  }
  photographer(s: Sat, cam: PerspectiveCamera, look: Vector3, up: Vector3): number {
    const { bar } = this.carrier.of(s.seat)!;
    const { side } = this.carrier;
    cam.position.set(bar.x, bar.y + PHOTO.y, bar.z + side * PHOTO.out);
    look.set(0, PHOTO.look - PHOTO.y, -side * PHOTO.out).normalize();
    up.set(0, 1, 0);
    // (Nothing nearer than the pot is in the picture: the rim and the petals before it would be all there is of it.)
    cam.near = PHOTO.out - 1.1;
    return PHOTO.fov;
  }

  caption(s: Sat, brave: boolean): string {
    const up = s.mates.some((o) => o.hands) || brave;
    return `${this.gauge(0, s).join(' ')} · ${up ? 'rocking the pot!' : 'what a view'}`;
  }
  words(): { fact: string; said: string } {
    const deg = Math.round((this.most * 180) / Math.PI);
    const said =
      deg < 5
        ? 'Lean, and the pot swings. Next time!'
        : deg < 16
          ? `You swung it ${deg} degrees. Lean in time with it!`
          : `You swung it ${deg} degrees! The flower has gone quite pale.`;
    return { fact: '14 metres up', said };
  }

  dispose(): void {
    this.carrier.dispose();
  }
}

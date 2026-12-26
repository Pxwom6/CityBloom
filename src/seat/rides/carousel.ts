import { Group, Matrix4, Vector3, type PerspectiveCamera } from 'three';
import type { SeatSounds } from '../../audio/seatSounds';
import type { Person } from '../../look/person';
import {
  bodyShape,
  carrotShape,
  crownShape,
  EARS,
  earsShape,
  HANGS,
  headShape,
  heartsShape,
  JAW,
  jawShape,
  neckShape,
  NOSE,
  REST,
  ROOT,
  stickShape,
  stringShape,
  wholeShape,
} from '../../models/park/galloper';
import { SHIRTS } from '../../models/kit/parkToys';
import type { ParkPicture } from '../../render/parkPicture';
import { byLamps } from '../../render/parkTrain';
import type { ParkThing } from '../../sim/park/plan';
import { People, type Known, type Sitter } from '../crew';
import { square, type Eyes } from '../eyes';
import { guest, isGuest } from '../guests';
import type { Hands } from '../hands';
import { rideName } from '../ridable';
import type { Aboard, Carrier, Ridden, Sat } from '../ridden';
import { GLOW, waveWith } from '../sit';
import { CAROUSEL, FAR, Gallop, guestDangles, KISSES, PACE, RISES, type Mount, type News } from './gallop';
import { Machine, Toy, ToyPaint } from './machine';

/**
 * The carousel, sat on (docs/plans/theme-park.md, "The carousel"): everybody on a horse of their own, with a carrot on a
 * stick to hold before its nose. The two of a pair look at each other: the second one's horse turns round on its pole.
 */

/** The horses, in the order they fill up: the outer ones by eighths of the way round, the inner ones by quarters. */
const PLACES = [
  ['out', 1],
  ['out', 2],
  ['in', 0],
  ['in', 1],
  ['out', 3],
  ['out', 4],
  ['out', 7],
  ['out', 0],
  ['in', 2],
  ['in', 3],
  ['out', 5],
  ['out', 6],
] as const;
/** What they are called, in the same order. */
export const HORSES = [
  'Biscuit',
  'Noodle',
  'Turnip',
  'Gravy',
  'Pickle',
  'Waffles',
  'Dumpling',
  'Custard',
  'Crumpet',
  'Sprout',
  'Pudding',
  'Muffin',
] as const;
/** So many seats have one of the park's own guests until a player comes, and whoever sits opposite a player. */
const GUESTS: readonly number[] = [0, 1, 3, 4, 5, 7];
/** How far out the inner ones are, how high all of them are in the middle of their ups and downs, and the tent (m). */
const INNER = 3.055;
const HIGH = 2;
const TENT = 4.93;
const DECK = 0.67;
/** Its middle is so far before its pole (m), and a rider's hips are here on it: the pole is behind their back. */
const PUT = 0.12;
const HIPS = { x: 0.1, y: 0.46, soles: 0.74 } as const;
const EYE = { x: HIPS.x + 0.17, y: HIPS.y + 0.79 } as const;
/** The middle of its head at rest, and with its nose at the carrot. */
const HEAD = { rest: [REST.x, REST.y], out: [1.17, 0.5] } as const;
/** The tip of the stick, held away and held out; and the hand it is in: a rider's, and one's own as one sees it. */
const TIP = {
  away: [1.38, 1.66, 0.74],
  out: [HEAD.out[0] + NOSE + 0.03, HEAD.out[1] - 0.07 + HANGS, 0],
} as const;
const GRIP = { away: [0.55, 1.11, 0.32], out: [0.6, 0.84, 0.29] } as const;
const MINE = { away: [EYE.x + 0.6, EYE.y - 0.32, 0.34], out: [EYE.x + 0.62, EYE.y - 0.38, 0.22] } as const;
/** The other hand: in its mane. */
const MANE = [EYE.x + 0.5, EYE.y - 0.52, -0.13] as const;
/** Seconds in which it comes to a stop for whoever gets on, and in which a horse turns round on its pole. */
const COMES = 2.2;
const TURNS = 1.8;
/** As it went round by itself in the city (radians a second). */
const WENT = 0.32;
/** How far down they look by themselves (radians), by the shape of the picture: at their horse, with their friend over it. */
const NODS = { wide: -0.25, tall: -0.3 } as const;
const ASIDE = 0.2;
/** Whoever asked for less movement goes up and down by so much of it. */
const CALM = 0.4;
/** The photographer stands before a pair, on the paving: so far out and up (m), and looks at a spot between them. */
const PHOTO = { out: 9.1, y: 3.45, to: 4.1, look: 2.72, fov: 47 } as const;
/**
 * How far round they stand for each pair, and look, as the outer horses are counted. The inner ones are behind the outer
 * ones: from there (`GROUP`: with somebody on them) no pole is before anybody's face.
 */
const PHOTO_AT: readonly (readonly [number, number])[] = [[1.5, 1.5], [1.5, 1.5], [3.5, 3.5], [7.5, 7.5], [5.8, 5.4], [5.5, 5.5]]; // prettier-ignore
const GROUP = [1.8, 1.42] as const;
/** As far round as a neck goes. */
const CRANES = 1.25;

/** The first four stand next to each other: their faces are looked at from near by. */
const FINE = 4;
/** The lamps under the tent are lit by day as well: so bright (1: as after dark). */
const SHADE = 0.5;

const TAU = Math.PI * 2;
const wrap = (a: number) => a - TAU * Math.round(a / TAU);
const smooth = (u: number) => u * u * (3 - 2 * u);
const partner = (seat: number) => seat ^ 1;
const lerp = (a: readonly number[], b: readonly number[], k: number, out: Vector3): Vector3 =>
  out.set(
    a[0]! + (b[0]! - a[0]!) * k,
    a[1]! + (b[1]! - a[1]!) * k,
    (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * k,
  );

/** Where a horse stands on the floor as that is made: how far round and out, whether it is up first, and which way it goes. */
export interface Stand {
  at: number;
  far: number;
  first: 1 | -1;
  x: number;
  z: number;
  /** Which way its nose is (radians about the way up, for something that looks to +x). */
  ahead: number;
  saddle: (typeof SHIRTS)[number];
  mane: 'sign' | 'wood';
}
export const STANDS: readonly Stand[] = PLACES.map(([row, i]) => {
  const at = row === 'out' ? (i * TAU) / 8 : ((i + 0.5) * TAU) / 4;
  const far = row === 'out' ? FAR : INNER;
  return {
    ...{ at, far, first: i % 2 ? -1 : 1, x: -Math.sin(at) * far, z: -Math.cos(at) * far },
    ahead: at + Math.PI,
    saddle: SHIRTS[(i + (row === 'out' ? 0 : 2)) % SHIRTS.length]!,
    mane: i % 2 ? 'sign' : 'wood',
  } as Stand;
});
/** So far a horse turns to look at the other one of its pair (radians), and how far apart their poles are (m). */
const FACES = STANDS.map((s, i) => {
  const o = STANDS[partner(i)]!;
  return wrap(Math.atan2(-(o.z - s.z), o.x - s.x) - s.ahead);
});
const APART = STANDS.map((s, i) => Math.hypot(STANDS[partner(i)]!.x - s.x, STANDS[partner(i)]!.z - s.z));

const M = new Matrix4();
const T = new Matrix4();
const V = new Vector3();
const A = new Vector3();
const B = new Vector3();
const UP = new Vector3(0, 1, 0);

type Parts = Record<'body' | 'neck' | 'head' | 'jaw' | 'ears' | 'stick' | 'string' | 'carrot', Toy>;

/** One horse: a whole one, or in pieces that move, for whoever has a carrot. */
class Nag {
  /** Without its rocking, and with it: from its own metres into the ride's. */
  readonly level = new Matrix4();
  readonly at = new Matrix4();
  /** How far it is turned round on its pole (radians). */
  turned = NaN;
  private parts: Parts | null = null;
  private whole: Toy | null = null;
  private readonly head = new Matrix4();
  /** How much of a carrot there is (0 to 1). */
  private carrot = 1;
  /** How far down the stick is (0 to 1). */
  stick = 0;

  constructor(
    readonly seat: number,
    private readonly group: Group,
    private readonly paint: ToyPaint,
  ) {}

  /** In pieces, or whole. */
  lives(yes: boolean): void {
    const { saddle, mane } = STANDS[this.seat]!;
    if (yes ? this.parts : this.whole) return;
    this.dispose();
    const make = (c: ReturnType<typeof bodyShape>) => {
      const toy = new Toy(c, this.paint, true);
      this.group.add(toy.group);
      return toy;
    };
    if (yes) {
      const [body, neck, head] = [bodyShape, neckShape, headShape].map((f) => make(f(saddle, mane)));
      this.parts = {
        ...{ body: body!, neck: neck!, head: head!, jaw: make(jawShape()), ears: make(earsShape()) },
        ...{ stick: make(stickShape()), string: make(stringShape()), carrot: make(carrotShape()) },
      };
    } else this.whole = make(wholeShape(saddle, mane, this.seat < FINE));
  }

  /** `reach`: where the middle of its head is, in its own metres; `m`: how it feels; `look`: how far round (to the left). */
  pose(reach: Vector3, m: Mount | null, time: number, look: number, own: boolean): void {
    const { at, parts } = this;
    if (!parts || !m) return this.whole?.at(at);
    const { body, neck, head, jaw, ears } = parts;
    body.at(at);
    const [dx, dy] = [reach.x - ROOT.x, reach.y - ROOT.y];
    const long = Math.hypot(dx, dy);
    M.makeRotationZ(Math.atan2(dy, dx)).setPosition(ROOT.x, ROOT.y, 0);
    neck.at(M.scale(V.set(long, 1, 1)).premultiply(at));
    // (Down a little at rest; it looks where it wants to go.)
    const out = m.neck;
    const chews = m.chews > 0;
    const nods = chews ? Math.sin(time * 13) * 0.07 : 0;
    this.head.makeRotationY(look).multiply(T.makeRotationZ(-REST.hangs * (1 - out) + nods));
    this.head.setPosition(reach.x, reach.y, 0).premultiply(at);
    head.at(this.head);
    const opens = m.kisses ? 0.04 : chews ? 0.16 + 0.16 * Math.cos(time * 13) : m.aims ? 0.5 : 0.08 + 0.12 * out; // prettier-ignore
    M.makeRotationZ(-opens).setPosition(JAW.x, JAW.y, 0);
    jaw.at(M.premultiply(this.head));
    const back = 1.35 * m.ears - 0.25 * out * (1 - m.ears);
    M.makeRotationZ(back).setPosition(EARS.x, EARS.y, 0);
    ears.at(M.premultiply(this.head));
    this.holds(parts, m, time, own);
  }

  /** The stick in its rider's hand, and the carrot on it. */
  private holds({ stick, string, carrot }: Parts, m: Mount, time: number, own: boolean): void {
    const k = smooth(this.stick);
    const hand = own ? MINE : GRIP;
    lerp(hand.away, hand.out, k, A);
    lerp(TIP.away, TIP.out, k, B);
    const long = A.distanceTo(B);
    const way = V.subVectors(B, A).divideScalar(long);
    M.makeRotationY(Math.atan2(-way.z, way.x)).multiply(T.makeRotationZ(Math.asin(way.y)));
    M.scale(V.set(long, 1, 1))
      .setPosition(A)
      .premultiply(this.at);
    stick.at(M);
    // It swings a little, and more as they gallop.
    const far = 0.08 + 0.12 * m.run * (1 - k * 0.6);
    M.makeRotationZ(Math.sin(time * 4.4) * far).multiply(T.makeRotationX(Math.sin(time * 3.1) * far));
    M.setPosition(B).premultiply(this.at);
    string.at(M);
    // In its mouth, crosswise, and less of it with every bite.
    const eats = m.chews > 0;
    if (eats) {
      const left = Math.max(0, 1 - Math.floor((2.6 - m.chews) * 3) / 4);
      M.makeRotationX(Math.PI / 2).setPosition(0.5, -0.13, -HANGS * left);
      M.multiply(T.makeScale(1, 1, 1)).premultiply(this.head);
      M.multiply(T.makeScale(left, left, left));
      this.carrot = 0;
      carrot.group.visible = left > 0;
    } else {
      // (A new one, once they have taken the stick back.)
      M.multiply(T.makeTranslation(0, -0.3 * (1 - this.carrot), 0));
      M.multiply(T.makeScale(this.carrot, this.carrot, this.carrot));
      carrot.group.visible = this.carrot > 0;
    }
    carrot.at(M);
  }
  grows(dt: number, m: Mount | null): void {
    if (m && !m.chews && !m.spent) this.carrot = Math.min(1, this.carrot + dt * 4);
    else if (m?.spent && !m.chews && !m.kisses && m.eaten && this.carrot < 1) this.carrot = 0;
  }

  dispose(): void {
    for (const p of Object.values(this.parts ?? {})) p.dispose();
    this.whole?.dispose();
    this.parts = this.whole = null;
  }
}

interface Pose {
  up: number;
  time: number;
  wave?: number;
  /** How far round their head is (radians to the left). */
  look: number;
}

export class CarouselCarrier implements Carrier {
  readonly group = new Group();
  private readonly machine: Machine;
  private readonly paint = new ToyPaint(SHADE);
  private readonly people = new People();
  private readonly crown: Toy;
  private readonly hearts: Toy;
  private readonly nags: Nag[];
  /** The floor's own turn, the horses' ups and downs, and how far round everything stood as they came. */
  private readonly floor: number;
  private readonly bobs: number[];
  private readonly stood: number[];
  private came = 0;
  private was = 0;
  private begun = false;
  readonly gallop: Gallop;
  /** There is a player on one of the first two inner horses. */
  private inner = false;
  private readonly deck = new Matrix4();
  /** What happened since the last picture. */
  news: { seat: number; what: News }[] = [];
  /** The player holds their carrot out; they asked for less movement; and everybody looks at the photographer. */
  mine = false;
  steady = false;
  posing = false;

  constructor(
    private readonly t: ParkThing,
    private readonly picture: ParkPicture,
  ) {
    const model = picture.models.get(t)!;
    const turns = model.turns!;
    this.machine = new Machine(model, picture.plain);
    this.floor = turns.findIndex((q) => !q.swing && !q.on);
    this.bobs = turns.flatMap((q, i) => (q.swing && q.on === this.floor + 1 && q.by === 'power' ? [i] : []));
    for (const i of this.bobs) this.machine.shows(i, false);
    this.stood = [...picture.angles(t.id)];
    this.crown = new Toy(crownShape(TENT, DECK), this.paint);
    this.hearts = new Toy(heartsShape(), this.paint);
    this.hearts.group.visible = false;
    this.group.add(this.machine.group, this.people.group, this.crown.group, this.hearts.group);
    this.nags = STANDS.map((_, seat) => new Nag(seat, this.group, this.paint));
    this.gallop = new Gallop(t.id, partner);
  }

  show({ all, t, dt, time, mine = -1, eyes = false }: Aboard): void {
    const { gallop, nags } = this;
    this.paint.lights();
    this.came = Math.min(1, this.came + dt / COMES);
    if (t < this.was - 0.5) gallop.again();
    this.was = t;
    if (dt) this.news = [];

    // Who is there: players, the guests on what is free of the first horses, and one opposite every player.
    const players = new Set(all.map((o) => o.seat % 12));
    if (mine >= 0) players.add(mine % 12);
    this.inner = players.has(2) || players.has(3);
    const held = new Map<number, boolean>();
    for (const o of all) held.set(o.seat % 12, o.hands);
    if (mine >= 0) held.set(mine % 12, this.mine);
    const sits: Sitter[] = [...all];
    for (let seat = 0; seat < STANDS.length; seat++) {
      if (players.has(seat)) continue;
      const before = players.has(partner(seat));
      if (!before && !GUESTS.includes(seat)) continue;
      const hands = before && guestDangles(this.t.id, seat, t);
      if (before) held.set(seat, hands);
      sits.push(guest(this.t.id, seat, before ? hands : gallop.all > 0.45 && seat % 3 !== 0));
    }
    gallop.step(dt, t, held, (seat) => players.has(seat), (seat, what) => this.news.push({ seat, what })); // prettier-ignore

    const late = this.came - this.came ** 2 / 2;
    const turns = this.machine.model.turns!;
    const round = (this.stood[this.floor] ?? 0) + WENT * COMES * late + gallop.round;
    const rise = Math.sin(gallop.beat) * (this.steady ? CALM : 1);
    const angles = turns.map((q, i) =>
      i === this.floor ? round : this.bobs.includes(i) ? rise * q.swing! : (this.stood[i] ?? 0),
    );
    this.machine.set(angles);
    this.picture.carry(this.t.id, this, angles);
    this.deck.makeRotationY(round).setPosition(turns[this.floor]!.at[0], 0, turns[this.floor]!.at[2]);
    this.crown.at(this.deck);

    this.hearts.group.visible = false;
    for (const nag of nags) {
      const { seat } = nag;
      const m = held.has(seat) ? gallop.mount(seat) : null;
      nag.lives(!!m);
      nag.grows(dt, m);
      const to = m ? FACES[seat]! : 0;
      nag.turned = Number.isNaN(nag.turned) || !this.begun ? to : nag.turned + near(to - nag.turned, dt);
      const s = STANDS[seat]!;
      const up = rise * RISES * s.first;
      nag.level.makeRotationY(s.ahead + nag.turned).setPosition(s.x, HIGH + up, s.z);
      nag.level.multiply(M.makeTranslation(PUT, 0, 0)).premultiply(this.deck);
      // Its nose goes up as it rises, the more it runs.
      const rocks = Math.cos(gallop.beat) * s.first * (gallop.goes ? 0.04 + 0.1 * (m?.run ?? 0.2) : 0);
      nag.at.copy(nag.level).multiply(M.makeRotationZ(this.steady ? rocks * CALM : rocks));

      const out = m ? smooth(m.neck) : 0;
      lerp(HEAD.rest, HEAD.out, out, A);
      if (m?.kisses) {
        // As far as the other one's nose, half way between the two in height.
        const k = smooth(Math.min(1, (KISSES - m.kisses) / 0.3, m.kisses / 0.3));
        const x = APART[seat]! / 2 - PUT - NOSE - 0.02;
        A.x += (x - A.x) * k;
        A.y += (HEAD.out[1] - up - A.y) * k;
        if (seat < partner(seat)) this.loves(seat, m.kisses);
      }
      const look = this.posing ? this.cheese(seat) * 0.65 : 0;
      nag.pose(A.clone(), m, time + seat, look, eyes && seat === mine % 12);
    }
    this.begun = true;

    const put = (o: Sitter, m: Known) => {
      const seat = o.seat % 12;
      if (held.has(seat)) nags[seat]!.stick = m.up;
      const about = Math.sin(time * 0.37 + o.id * 2.3) + 0.6 * Math.sin(time * 0.9 + o.id);
      const look = this.posing ? this.cheese(seat) : about * (held.has(seat) ? 0.12 : 0.4);
      this.sits(m.p, seat, { up: m.up, time, wave: m.wave, look }, held.has(seat) || !isGuest(o.id));
    };
    this.people.show(sits, dt, put);
  }

  /** The hearts over two noses that meet. */
  private loves(seat: number, left: number): void {
    const [s, o] = [STANDS[seat]!, STANDS[partner(seat)]!];
    const u = 1 - left / KISSES;
    const size = smooth(Math.min(1, u * 5, (1 - u) * 4)) * 1.15;
    M.makeRotationY(Math.atan2(-(o.z - s.z), o.x - s.x) + Math.PI / 2 + 0.8 * Math.sin(u * 5));
    M.scale(V.set(size, size, size)).setPosition((s.x + o.x) / 2, HIGH + HEAD.out[1] + 0.12 + u * 0.55, (s.z + o.z) / 2); // prettier-ignore
    this.hearts.group.visible = size > 0.02;
    this.hearts.at(M.premultiply(this.deck));
  }

  nag(seat: number): Nag {
    return this.nags[seat % 12]!;
  }
  /** How far round the photographer is from where a horse looks (radians to the left), as far as a neck goes. */
  cheese(seat: number): number {
    this.photographer(seat, V);
    V.applyMatrix4(M.copy(this.nag(seat).level).invert());
    return Math.max(-CRANES, Math.min(CRANES, -Math.atan2(V.z, V.x)));
  }
  /** Where they stand; or (`sees`) the spot they look at. */
  photographer(seat: number, at: Vector3, sees = false): Vector3 {
    const by = seat % 12 < 4 && this.inner ? GROUP : PHOTO_AT[(seat % 12) >> 1]!;
    const a = (by[sees ? 1 : 0] * TAU) / 8;
    const [far, y] = sees ? [PHOTO.to, PHOTO.look] : [PHOTO.out, PHOTO.y];
    return at.set(-Math.sin(a) * far, y, -Math.cos(a) * far).applyMatrix4(this.deck);
  }

  /** `has`: there is a stick in their hand. */
  sits(p: Person, seat: number, to: Pose, has: boolean): void {
    const { up, time, look } = to;
    const { run } = this.gallop.mounts.get(seat) ?? { run: 0.15 };
    const goes = this.gallop.goes / PACE.gallop;
    for (const [i, leg] of (['legL', 'legR'] as const).entries())
      p.joint(leg, 0.55 + 0.2 * run + (time ? Math.sin(time * 5 + seat + i * 3) * 0.05 * goes : 0), i ? -0.5 : 0.5); // prettier-ignore
    const jogs = time ? Math.sin(this.gallop.beat * 2 + seat) * 0.08 * goes : 0;
    if (has) {
      // The stick in the right hand, out or away; the left one in its mane.
      p.joint('armL', 2.0 - 0.55 * smooth(up) + jogs, 0.12);
      p.joint('armR', 1.05 - jogs, 0.12);
      if (to.wave) waveWith(p, -1, to.wave);
    } else {
      p.joint('armL', 1.05 + 1.95 * up + jogs, 0.05 + 0.3 * up);
      p.joint('armR', 1.05 + 1.95 * up - jogs, -0.05 - 0.3 * up);
    }
    const twist = this.posing ? look * 0.35 : 0;
    p.joint('head', 0.02 + 0.1 * run, 0, look - twist);
    // (Jockeys, all of them.)
    p.lean(this.posing ? 0 : 0.04 + 0.24 * run);
    p.glow(byLamps.value * GLOW);
    p.moved({ speed: 1 + goes * 4, air: false, sit: true, time: time || 1 });
    M.makeRotationY(twist).setPosition(HIPS.x, HIPS.y - HIPS.soles, 0);
    p.group.matrix.multiplyMatrices(this.nag(seat).at, M);
    p.group.matrixWorldNeedsUpdate = true;
  }

  over(seat: number, out: Vector3): Vector3 {
    return out.set(HIPS.x, 1.85, 0).applyMatrix4(this.nag(seat).level);
  }

  dispose(): void {
    this.picture.carry(this.t.id, this, null);
    for (const nag of this.nags) nag.dispose();
    this.crown.dispose();
    this.hearts.dispose();
    this.people.dispose();
    this.machine.dispose();
    this.paint.dispose();
    this.group.removeFromParent();
  }
}
/** So much of the way there in this moment: off gently, and home gently. */
function near(left: number, dt: number): number {
  const most = (Math.PI / TURNS) * dt;
  const k = left * (1 - Math.exp(-dt * 4));
  return Math.max(-most, Math.min(most, k));
}

/** What there is to say of the player's own horse. */
interface Tally {
  ran: number;
  eaten: number;
  saved: number;
  kissed: number;
}

export class CarouselRide implements Ridden {
  readonly name: string;
  readonly seconds = CAROUSEL.seconds;
  readonly photoAt = 31;
  readonly shouts = 0;
  readonly does = ['Carrot!', 'Take it back'] as const;
  readonly icon = 'carrot';
  readonly bare = true;
  readonly carrier: CarouselCarrier;
  private seat = 0;
  private tally: Tally = { ran: 0, eaten: 0, saved: 0, kissed: 0 };
  private line: string | null = null;
  private drop = false;
  private beat = 0;
  private organ = 0;
  private cheered = false;

  constructor(t: ParkThing, picture: ParkPicture) {
    this.name = rideName(t);
    this.carrier = new CarouselCarrier(t, picture);
  }

  get hint() {
    return { text: `${this.horse} loves carrots. Watch those ears!`, till: 13 };
  }
  private get horse(): string {
    return HORSES[this.seat]!;
  }
  private get other(): string {
    return HORSES[partner(this.seat)]!;
  }

  speedAt(): number {
    return this.carrier.gallop.goes * FAR;
  }
  gauge(_: number, s: Sat): readonly [number, string] {
    return [Math.round(s.speed * 3.6), 'km/h'];
  }

  place(a: Aboard): void {
    const { carrier } = this;
    carrier.posing = false;
    this.seat = (a.mine ?? 0) % 12;
    carrier.show(a);
    for (const { seat, what } of carrier.news) {
      if (what === 'kiss' && (seat === this.seat || seat === partner(this.seat))) {
        this.line = `Mwah! ${this.horse} likes ${this.other}.`;
        this.drop = true;
      }
      if (seat !== this.seat) continue;
      if (what === 'crunch') {
        this.line = `Crunch! There goes the carrot.`;
        this.drop = true;
      }
      if (what === 'phew') this.line = 'Phew, that was close!';
    }
    // (While they are on it: a friend's page may be a moment behind, and have it going yet.)
    if (a.out && a.t > 0.5) {
      const { ran, eaten, saved, kissed } = carrier.gallop.mount(this.seat);
      this.tally = { ran, eaten, saved, kissed };
    }
  }
  /** What there is to say just now, once. */
  tells(): string | null {
    const { line } = this;
    this.line = null;
    return line;
  }
  /** The carrot is gone, or forgotten: the stick comes back by itself. */
  drops(): boolean {
    const { drop } = this;
    this.drop = false;
    return drop;
  }

  eyes(s: Sat, e: Eyes): void {
    const { carrier } = this;
    carrier.mine = s.handsUp;
    carrier.steady = s.calm;
    const nag = carrier.nag(s.seat);
    nag.stick = s.up;
    e.at.set(EYE.x, EYE.y, 0).applyMatrix4(nag.level);
    e.look.set(1, 0, 0).transformDirection(nag.level);
    e.up.copy(UP);
    square(e);
  }
  /** Their own two arms: one has the stick, the other is in its mane. */
  holds(s: Sat, hands: Hands): void {
    const { at } = this.carrier.nag(s.seat);
    lerp(MINE.away, MINE.out, smooth(s.up), A);
    // (Out of its metres, nose at +x, into theirs: ahead is -z.)
    const eye = (x: number, y: number, z: number, out: Vector3) => out.set(z, y - EYE.y, EYE.x - x);
    M.makeRotationY(-Math.PI / 2)
      .setPosition(EYE.x, EYE.y, 0)
      .premultiply(at);
    hands.hold(M, eye(MANE[0], MANE[1], MANE[2], B), eye(A.x, A.y, A.z, V));
  }
  nod(_: Sat, aspect: number): number {
    return aspect < 1 ? NODS.tall : NODS.wide;
  }
  /** On an inner horse they look a little outwards: there is only the organ on the other side. */
  turned(s: Sat, aspect: number): number {
    const inner = STANDS[s.seat % 12]!.far === INNER;
    return inner && aspect > 1 ? ASIDE * (s.seat % 2 ? -1 : 1) : 0;
  }
  view(s: Sat, aspect: number): number {
    const { run } = this.carrier.gallop.mounts.get(this.seat) ?? { run: 0 };
    return (aspect > 1 ? 64 : 84) + (s.calm ? 0 : run * 6);
  }
  towards(seat: number, s: Sat): number {
    if (seat % 12 === partner(s.seat % 12)) return 0;
    V.setFromMatrixPosition(this.carrier.nag(seat).level);
    V.applyMatrix4(M.copy(this.carrier.nag(s.seat).level).invert());
    const right = Math.atan2(V.z, V.x);
    return Math.abs(right) < 0.5 ? 0 : Math.max(-1.3, Math.min(1.3, right));
  }
  feet(legs: Person, s: Sat): void {
    this.carrier.sits(legs, s.seat % 12, { up: 0, time: s.calm ? 0 : s.clock, look: 0 }, true);
  }

  hear(sounds: SeatSounds, from: number, to: number, s: Sat): void {
    const { gallop, news } = this.carrier;
    if (to < 1) {
      this.cheered = false;
      this.organ = this.beat = 0;
    }
    sounds.air(gallop.all * 0.7);
    // The organ plays as fast as the floor goes round, and higher.
    const at = gallop.organ;
    if (gallop.goes) sounds.tune(this.organ || -1e-3, at, 0.95, 0.94 + 0.2 * gallop.all);
    this.organ = at;
    const mine = gallop.mounts.get(this.seat);
    const half = Math.floor((gallop.beat / Math.PI) * 2);
    if (half !== this.beat && gallop.goes > 0.1 && to - from < 1) sounds.play('clop', mine?.run ?? 0);
    this.beat = half;
    for (const { seat, what } of news) {
      const near = seat === this.seat ? 1 : seat === partner(this.seat) ? 0.5 : 0;
      if (!near) continue;
      if (what === 'aims') sounds.play('snort', near);
      else if (what === 'crunch') sounds.play('crunch', near);
      else if (what === 'kiss') sounds.play('mwah', 1);
      else if (what === 'runs') sounds.play('whinny', near);
    }
    if (!this.cheered && gallop.all > (s.mates.length ? 0.8 : 0.6)) {
      this.cheered = true;
      sounds.play('cheer', 0.3);
    }
    const stops = CAROUSEL.seconds - 3;
    if (from < stops && to >= stops) sounds.play('brakes');
  }

  pose(me: Person, s: Sat, brave: boolean): void {
    const { carrier } = this;
    carrier.posing = true;
    carrier.nag(s.seat).stick = brave ? 1 : 0;
    carrier.sits(me, this.seat, { up: brave ? 1 : 0, time: s.clock || 1, look: carrier.cheese(this.seat) }, true); // prettier-ignore
  }
  photographer(s: Sat, cam: PerspectiveCamera, look: Vector3, up: Vector3): number {
    const { carrier } = this;
    carrier.photographer(s.seat, cam.position);
    carrier.photographer(s.seat, look, true).sub(cam.position).normalize();
    up.copy(UP);
    return PHOTO.fov;
  }

  caption(s: Sat, brave: boolean): string {
    const wants = brave ? `${this.horse} wants that carrot` : `${this.horse} and ${this.other}`;
    return `${Math.round(s.speed * 3.6)} km/h · ${wants}`;
  }
  words(): { fact: string; said: string } {
    const { ran, eaten, saved, kissed } = this.tally;
    const { horse, other } = this;
    const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
    const said =
      kissed > 1
        ? `And kissed ${other} ${times(kissed)}. Awkward!`
        : eaten > 1
          ? `And had ${eaten} carrots for lunch.`
          : kissed
            ? `And kissed ${other}. Aww!`
            : eaten
              ? 'One carrot was the price.'
              : saved
                ? 'And you still have your carrot. Sneaky!'
                : ran > CAROUSEL.seconds * 3.2
                  ? 'And never got near that carrot.'
                  : 'No carrots, no hurry.';
    return { fact: `${horse} ran ${Math.round(ran)} metres`, said };
  }

  dispose(): void {
    this.carrier.dispose();
  }
}

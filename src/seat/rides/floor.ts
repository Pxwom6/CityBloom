import { Color, Group, Matrix4, Quaternion, Vector3 } from 'three';
import type { Look } from '../../look/look';
import type { Person } from '../../look/person';
import { CAR } from '../../models/park/dodgem';
import type { ParkPicture } from '../../render/parkPicture';
import { byLamps } from '../../render/parkTrain';
import type { ParkThing } from '../../sim/park/plan';
import { People, type Known, type Sitter } from '../crew';
import { guest } from '../guests';
import type { Aboard, Carrier } from '../ridden';
import { GLOW, waveWith } from '../sit';
import { Flights, Springs } from './flights';
import { CARS, Dodge, DODGE, HATS, HEN, SEATS, type Knock, type Seen } from './bump';
import { BOX, ownHat, PIECE, Pieces, piled, STARS, type Hat } from './pieces';
import { OFF } from './wheels';

/**
 * The floor of the dodgems as it is drawn (docs/plans/theme-park.md, "The dodgems"): where `bump.ts` has the cars, with whoever
 * drives them, their piles of hats, and the hen. Everything here is for the eye alone: how a car hops, a pile sways and a hat
 * flies decides nothing.
 */

/** The floor's height, in the ride's own metres (tests/park/dodgemsRide.test.ts holds it to the model's). */
export const DECK = 0.43;
/** From somebody's hips to the soles of their feet; the middle of a head over those. */
const SOLES = 0.74;
const HEAD = 1.51;
/** The hen at the wheel: so large, and so high up. She sets off for her nest at `off` and has sat down at `on` (s). */
const HENS = { big: 2.5, seat: 0.72, off: 79.3, on: DODGE.nest } as const;
/** A pile is squeezed to no more than this over the middle of a head (m): the wires aren't much higher. */
const TALL = 2.45;

/** What the cars of guests are painted, by their seats, and the hen's. */
const PAINT = ['#d9534f', '#2f86c9', '#f2b632', '#3aa876', '#ff9cc0', '#8e5bb5', '#ee8f34', '#5ec3e8', '#fdfaf3'] as const; // prettier-ignore

/**
 * The arrow over their own car: so high over their hats (m); till so long after the start (s), and so long after they have
 * swapped piles: one knows oneself by one's hats, and those are somewhere else now.
 */
const ARROW = { over: 0.35, till: DODGE.go + 6, again: 1.8 } as const;

/** Two paints nobody would take for one another (their red, green and blue together, 0 to 3). */
const APART = 0.42;
const C = [new Color(), new Color()] as const;
const unlike = (a: string, b: string): boolean => {
  const [p, q] = [C[0].set(a).convertLinearToSRGB(), C[1].set(b).convertLinearToSRGB()];
  return Math.abs(p.r - q.r) + Math.abs(p.g - q.g) + Math.abs(p.b - q.b) > APART;
};

const seen = (): Seen => ({
  ...{ x: 0, z: 0, nx: 1, nz: 0, vx: 0, vz: 0 },
  ...{ dazed: false, holds: false, tired: 0, spent: false, does: OFF },
});

/** A car, and how it differs for the eye from where it is. */
interface Drawn {
  is: Seen;
  /** Where it was drawn last, and how far that is from where it should be (m; radians). */
  x: number;
  z: number;
  a: number;
  off: { x: number; z: number; a: number };
  /** Its hop (m, m/s), how it rocks, and how its pile sways. */
  up: number;
  rise: number;
  rocks: Springs;
  sways: Springs;
  at: Matrix4;
  /** The middle of the head in it. */
  head: Matrix4;
}

const M = new Matrix4();
const V = new Vector3();
const Q = new Quaternion();
const K = new Vector3();
const clamp = (u: number) => Math.min(1, Math.max(0, u));
const smooth = (u: number) => clamp(u) ** 2 * (3 - 2 * clamp(u));
const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

/** A bump is one for the eye and the ear once, though it was reckoned again a step sooner or later (steps). */
const ONCE = 14;
/** Back to where a car really is, once a late word has put it somewhere else (1/s). */
const PUTS = 13;

export class DodgemsCarrier implements Carrier {
  readonly group = new Group();
  readonly open = true;
  readonly dodge = new Dodge();
  /** What the player pushes just now (`pushed`); and themselves, who is seen like everybody else. */
  pushes: number = OFF;
  me: Person | null = null;
  wears: { look: Look; shirt: string } | null = null;
  /** They asked for less of it. */
  calm = false;
  /** They look at the floor from the side, where their car is anywhere: the arrow stays. */
  aside = false;
  /** What there was to see since the last picture. */
  news: Knock[] = [];
  private readonly pieces = new Pieces();
  private readonly people = new People();
  private readonly cars: Drawn[] = Array.from({ length: CARS }, () => ({
    ...{ is: seen(), x: NaN, z: 0, a: 0, off: { x: 0, z: 0, a: 0 }, up: 0, rise: 0 },
    ...{ rocks: new Springs(95, 9), sways: new Springs(70, 5), at: new Matrix4(), head: new Matrix4() },
  }));
  private readonly flights = new Flights(HATS, HATS);
  private hats: Hat[] = [];
  private stars: { at: Vector3; v: Vector3; left: number; spin: number }[] = [];
  private nextStar = 0;
  private was = 0;
  /** Up to which step the eye has seen it, and when each two last met. */
  private shown = 0;
  private readonly met = new Map<number, number>();
  /** The angles of the city's own cars, which are away meanwhile. */
  private readonly stood: readonly number[];
  /** Where the hen is, and her matrix. */
  readonly hen = new Matrix4();

  constructor(
    private readonly t: ParkThing,
    private readonly picture: ParkPicture,
  ) {
    this.stood = [...picture.angles(t.id)];
    this.people.group.name = 'people';
    this.pieces.group.name = 'pieces';
    this.group.add(this.pieces.group, this.people.group);
  }

  get bump() {
    return this.dodge.bump;
  }
  car(i: number): Readonly<Drawn> {
    return this.cars[i]!;
  }

  show(a: Aboard): void {
    const { all, t, dt, time, mine = -1, left = NaN, out } = a;
    const { bump } = this;
    if (t < this.was - 0.5) this.again();
    this.was = t;
    this.dodge.play(t, all, left, out ? mine : -1, this.pushes);
    this.happens();

    // (The city's own stay until these are made.)
    if (this.pieces.here) this.picture.carry(this.t.id, this, this.stood);
    this.pieces.group.visible = this.people.group.visible = this.pieces.here;
    this.pieces.lights();
    this.all.clear();
    for (const o of all) this.all.set(o.id, o);
    const who = this.who(all, mine);
    this.dress(who, mine);
    for (let i = 0; i < CARS; i++) this.moves(i, dt);

    if (this.me && mine >= 0) this.sits(this.me, mine % SEATS, time, 0);
    const put = (o: Sitter, m: Known) => this.sits(m.p, o.seat % SEATS, time, m.wave, m);
    const others = who.flatMap((o) => (o && o.seat !== mine ? [o] : []));
    const spare = all.filter((o) => o.seat >= SEATS);
    this.people.show([...others, ...spare.map((o) => ({ ...o, look: bare(o.look) }))], dt, put, t > 0.8);
    this.pieces.put(PIECE.mark, mine < 0 ? null : this.mark(this.cars[mine % SEATS]!, time));
    this.pieces.put(PIECE.arrow, mine < 0 ? null : this.arrow(mine % SEATS, t, dt, time));
    this.henSits(t, time);
    this.pile(bump, dt, time);
    this.sparks(dt);
  }

  private again(): void {
    this.dodge.again();
    this.shown = 0;
    this.met.clear();
    this.points = 0;
    this.flights.again();
    for (const c of this.cars) {
      c.x = NaN;
      c.up = c.rise = 0;
      Object.assign(c.off, { x: 0, z: 0, a: 0 });
    }
  }

  /** Whoever is in each car: a player, or one of the park's guests. The hen's is nobody's. */
  private who(all: readonly Sitter[], mine: number): (Sitter | null)[] {
    return Array.from({ length: SEATS }, (_, seat) => {
      if (seat === mine) return null;
      const o = all.find((q) => q.seat === seat);
      return o ? { ...o, look: bare(o.look) } : { ...this.guest(seat), look: bare(this.guest(seat).look) };
    });
  }
  private readonly guests = new Map<number, Sitter>();
  private guest(seat: number): Sitter {
    let g = this.guests.get(seat);
    if (!g) this.guests.set(seat, (g = guest(this.t.id, seat, false)));
    return g;
  }

  /** Everybody's car in a colour to know it by, and the hat they came in. */
  private dress(who: readonly (Sitter | null)[], mine: number): void {
    const key = who.map((o) => (o ? `${o.id}/${o.shirt}` : '')).join() + mine;
    if (key === this.dressed && this.pieces.here) return this.pieces.dress(this.paints, this.hats.slice(0, CARS)); // prettier-ignore
    this.dressed = key;
    // (A player's is in their own colour, as their name is; and no guest's is one they could be taken for.)
    const worn = Array.from({ length: SEATS }, (_, i) =>
      i === mine ? this.wears : (this.all.get(who[i]?.id ?? NaN) ?? null),
    );
    const theirs = worn.flatMap((w) => (w ? [w.shirt] : []));
    const free = PAINT.slice(0, SEATS).filter((c) => theirs.every((t) => unlike(c, t)));
    const paints = worn.map((w, i) => {
      if (w) return w.shirt;
      const at = free.indexOf(PAINT[i]!);
      return free.splice(Math.max(0, at), 1)[0] ?? PAINT[i]!;
    });
    const hats: Hat[] = worn.map((w, i) => {
      const { look, shirt } = w ?? this.guest(i);
      return ownHat(look, shirt);
    });
    paints.push(PAINT[HEN]);
    hats.push({ id: 'party', c: '#e8432e' });
    this.paints = paints;
    this.hats = [...hats, ...BOX];
    this.pieces.dress(paints, hats);
  }
  private dressed = '';
  private paints: string[] = [];
  /** Everybody's own look, hats and all, by who they are. */
  private readonly all = new Map<number, { look: Look; shirt: string }>();

  /** What has happened since the last picture: the hops, the stars, and (`news`) what there is to hear. */
  private happens(): void {
    const { bump } = this;
    this.news = [];
    for (let k = bump.done.length - 1; k >= 0; k--) {
      const o = bump.done[k]!;
      if (o.tick <= Math.max(0, this.shown - ONCE)) break;
      const pair = Math.min(o.by, o.of) * CARS + Math.max(o.by, o.of);
      if (o.tick - (this.met.get(pair) ?? -Infinity) < ONCE) continue;
      this.met.set(pair, o.tick);
      this.news.push(o);
      const [a, b] = [this.cars[o.by]!, this.cars[o.of]!];
      const [dx, dz] = [b.is.x - a.is.x, b.is.z - a.is.z];
      const long = Math.hypot(dx, dz) || 1;
      const hard = Math.min(1.4, o.hard / 5) * (this.calm ? 0.35 : 1);
      for (const [c, s] of [
        [a, -1],
        [b, 1],
      ] as const) {
        c.rise = Math.max(c.rise, (s > 0 ? 2.1 : 1.2) * hard);
        c.rocks.push((s * dx * hard * 2.4) / long, (s * dz * hard * 2.4) / long);
        c.sways.push((-s * dx * hard * 3) / long, (-s * dz * hard * 3) / long);
      }
      for (let i = 0; i < 4; i++) this.star(o.x, 0.75, o.z, i);
    }
    this.shown = Math.max(this.shown, bump.n);
  }

  /** A car where it is, a little softer than it was reckoned. */
  private moves(i: number, dt: number): void {
    const c = this.cars[i]!;
    const { is, off } = c;
    this.bump.car(i, is);
    const a = Math.atan2(is.nz, is.nx);
    if (Number.isNaN(c.x) || !dt) Object.assign(off, { x: 0, z: 0, a: 0 });
    else {
      // (Further than it can have gone: a late word has put it somewhere else, and there it slides.)
      const [dx, dz, da] = [c.x - off.x + is.vx * dt - is.x, c.z - off.z + is.vz * dt - is.z, wrap(c.a - off.a - a)]; // prettier-ignore
      if (dx * dx + dz * dz > (0.1 + 3 * dt) ** 2) [off.x, off.z] = [off.x + dx, off.z + dz];
      if (Math.abs(da) > 0.25 + 9 * dt) off.a += da;
      const k = Math.exp(-dt * PUTS);
      off.x *= k;
      off.z *= k;
      off.a *= k;
    }
    [c.x, c.z, c.a] = [is.x + off.x, is.z + off.z, a + off.a];
    if (dt) {
      c.rise -= 11 * Math.min(0.05, dt);
      c.up = Math.max(0, c.up + c.rise * Math.min(0.05, dt));
      if (!c.up && c.rise < 0) c.rise = c.rise < -0.8 ? -c.rise * 0.35 : 0;
      c.rocks.on(dt);
      c.sways.on(dt);
    }
    const { rocks } = c;
    // (It leans away from where it was hit, about an axle across that.)
    const lean = Math.hypot(rocks.x, rocks.z) * 0.16;
    if (lean > 1e-4) Q.setFromAxisAngle(V.set(rocks.z, 0, -rocks.x).normalize(), Math.min(0.3, lean));
    else Q.identity();
    c.at.makeRotationY(-c.a);
    c.at.premultiply(M.makeRotationFromQuaternion(Q)).setPosition(c.x, DECK + c.up, c.z);
    this.pieces.put(PIECE.cars + i, c.at);
    M.makeTranslation(CAR.seat.x + 0.02, CAR.seat.y - SOLES + HEAD, 0);
    c.head.multiplyMatrices(c.at, M);
  }

  /** Flat on the floor round their own car, a little larger now and then. */
  private mark(c: Drawn, time: number): Matrix4 {
    const k = 1 + (this.calm ? 0 : Math.sin(time * 4) * 0.025);
    return M.makeRotationY(-c.a)
      .multiply(Y.makeScale(k, 1, k))
      .setPosition(c.x, DECK + 0.02, c.z);
  }

  /** "That's you", over their hats: as they set off, and whenever they have to look for themselves. */
  private arrow(i: number, t: number, dt: number, time: number): Matrix4 | null {
    if (this.news.some((o) => o.what === 'swap' && (o.by === i || o.of === i))) this.points = ARROW.again;
    else this.points = Math.max(0, this.points - dt);
    const wants = t < ARROW.till || ((this.aside || this.points > 0) && t < DODGE.bell) ? 1 : 0;
    this.arrows = dt ? this.arrows + (wants - this.arrows) * (1 - Math.exp(-dt * 9)) : wants;
    if (this.arrows < 0.02) return null;
    const hops = this.calm ? 0 : Math.abs(Math.sin(time * 4.2)) * 0.22;
    this.over(i, V).y += ARROW.over - 0.2 + hops;
    const k = this.arrows * 0.85;
    return M.makeScale(k, k, k).setPosition(V);
  }
  private points = 0;
  private arrows = 0;

  /** Somebody at the wheel. */
  private sits(p: Person, i: number, time: number, wave: number, m?: Known): void {
    const c = this.cars[i]!;
    const { is } = c;
    const t = this.was;
    const about = Math.sin(time * 0.7 + i * 2.3) * 0.25;
    const cheers = t > DODGE.nest && t < DODGE.seconds - 1.5 ? smooth((t - DODGE.nest) * 3) : 0;
    const free = is.does === OFF && t > DODGE.go && t < DODGE.bell && !is.dazed ? 1 : 0;
    p.joint('legL', 1.35, 0, 0.1);
    p.joint('legR', 1.35, 0, -0.1);
    // (Both hands on the wheel, which shakes; up in the air; or one of them on the pile.)
    const shake = is.dazed ? Math.sin(time * 31 + i) * 0.12 : Math.sin(time * 7 + i) * 0.03;
    const airs = Math.max(cheers, free * 0.9);
    const swing = 1.12 + (2.75 - 1.12) * airs + Math.sin(time * 10 + i) * 0.16 * airs;
    p.joint('armL', swing + shake, 0.36 * airs, -0.3 * (1 - airs));
    if (is.holds) p.joint('armR', 2.95 + Math.sin(time * 17) * 0.05, 0.16, 0);
    else p.joint('armR', swing - shake, -0.36 * airs, 0.3 * (1 - airs));
    if (wave && !is.holds) waveWith(p, -1, wave);
    p.joint('head', is.dazed ? 0.12 : -0.04, is.dazed ? Math.sin(time * 14 + i) * 0.2 : 0, about);
    p.lean(is.dazed ? -0.05 : 0.08);
    p.glow(byLamps.value * GLOW);
    p.moved({ speed: Math.hypot(is.vx, is.vz), air: false, sit: true, time: time || 1 });
    p.group.matrix.copy(c.at).multiply(M.makeTranslation(CAR.seat.x, CAR.seat.y - SOLES, 0));
    p.group.matrixWorldNeedsUpdate = true;
    // (Whoever is on their way in or out has no pile on their head yet: it waits over the seat.)
    if (!m?.way) c.head.multiplyMatrices(p.group.matrix, p.inHead(M));
  }

  /** The hen: at the wheel, on her way to the tallest pile, or on top of it. */
  private henSits(t: number, time: number): void {
    const c = this.cars[HEN]!;
    const flies = clamp((t - HENS.off) / (HENS.on - HENS.off));
    const flap = flies > 0 && flies < 1 ? 1 : 0;
    const looks = Math.sin(time * 1.3) * 0.5 + Math.sin(time * 3.1) * 0.2;
    const nods = this.calm ? 0 : Math.max(0, Math.sin(time * 6)) * 0.14;
    M.makeTranslation(-0.12, HENS.seat + 0.1 * c.up, 0).premultiply(c.at);
    this.hen.copy(M);
    c.head.copy(M).multiply(Y.makeTranslation(0.12, 0.65, 0));
    if (flies > 0) {
      const to = this.top(this.bump.tallest(), V).clone();
      const from = K.setFromMatrixPosition(M);
      const u = smooth(flies);
      const at = from.clone().lerp(to, u);
      at.y += Math.sin(u * Math.PI) * 1.1 + flap * Math.sin(time * 26) * 0.05;
      const way = Math.atan2(to.z - from.z, to.x - from.x);
      const sits = this.cars[this.bump.tallest()]!;
      const face = way + wrap(sits.a - way) * smooth((flies - 0.6) / 0.4);
      this.hen.makeRotationY(-face).setPosition(at);
      // (Her hats stay behind on the seat.)
      c.head.copy(c.at).multiply(Y.makeTranslation(-0.1, HENS.seat + 0.65 * (1 - smooth(flies * 4)), 0));
    }
    this.hen.multiply(Y.makeRotationY(flies > 0 ? 0 : looks)).multiply(Y.makeRotationZ(-nods));
    this.hen.multiply(Y.makeScale(HENS.big, HENS.big, HENS.big));
    this.pieces.put(PIECE.hen, this.hen);
    const beats = flap ? Math.sin(time * 34) * 0.9 - 0.6 : this.cars[HEN]!.is.dazed ? Math.sin(time * 30) * 0.4 - 0.4 : 0; // prettier-ignore
    for (const [k, s] of [
      [1, 1],
      [2, -1],
    ] as const) {
      // (About her shoulder.)
      M.makeRotationX(-s * beats).setPosition(0, 0.2, s * 0.11);
      M.multiply(Y.makeTranslation(0, -0.2, -s * 0.11));
      this.pieces.put(PIECE.hen + k, M.premultiply(this.hen));
    }
  }

  /** How high each of a car's hats is over the middle of its driver's head (m), and the top of all of them. */
  private highs(i: number): ReturnType<typeof piled> {
    const { at, top } = piled(this.hats.length ? this.bump.pile(i).map((h) => this.hats[h]!) : []);
    const k = Math.min(1, TALL / top);
    return { at: at.map((h) => h * k), top: top * k };
  }
  /** The top of somebody's pile. */
  top(i: number, out: Vector3): Vector3 {
    return this.onHead(i, this.highs(i).top - 0.02, out);
  }
  /** So high over somebody's head, as their pile sways just now. */
  private onHead(i: number, high: number, out: Vector3): Vector3 {
    const c = this.cars[i]!;
    const bend = Math.min(1, high / 2) ** 1.6 * 0.5;
    out.setFromMatrixPosition(c.head);
    return out.add(K.set(c.sways.x * bend, high, c.sways.z * bend));
  }

  /** Every hat where it belongs, or on its way there. */
  private pile(bump: Dodge['bump'], dt: number, time: number): void {
    if (!this.hats.length) return;
    const calm = this.calm ? 0.3 : 1;
    for (let i = 0; i < CARS; i++) {
      const { at: highs } = this.highs(i);
      const c = this.cars[i]!;
      bump.pile(i).forEach((h, k) => {
        const high = highs[k]!;
        this.onHead(i, high, V);
        const sway = Math.sin(time * 5 + k * 0.9 + i) * 0.02 * k * calm;
        const lean = Math.min(0.5, 0.08 + high * 0.18);
        K.set(c.sways.z * lean + sway, 0, -c.sways.x * lean).multiplyScalar(0.6);
        const by = K.length();
        if (by > 1e-4) Q.setFromAxisAngle(K.normalize(), Math.min(0.6, by));
        else Q.identity();
        // (Each a little askew, as they landed.)
        const turn = -c.a + ((h * 0.77) % 1) * 0.7 - 0.35;
        this.flights.goes(h, i * HATS + k, V, Q, turn, dt);
      });
    }
    this.flights.each((h, m) => this.pieces.put(PIECE.hats + h, m));
  }

  private star(x: number, y: number, z: number, i: number): void {
    const a = i * 1.7 + x * 3 + z;
    this.stars[this.nextStar++ % STARS] = {
      at: new Vector3(x, DECK + y, z),
      v: new Vector3(Math.cos(a) * 1.9, 2.2 + (i % 3) * 0.6, Math.sin(a) * 1.9),
      left: 0.6,
      spin: a,
    };
  }
  private sparks(dt: number): void {
    for (let i = 0; i < STARS; i++) {
      const s = this.stars[i];
      if (!s || (s.left -= dt) <= 0) {
        this.pieces.put(PIECE.stars + i, null);
        continue;
      }
      s.v.y -= 7 * dt;
      s.at.addScaledVector(s.v, dt);
      s.spin += dt * 9;
      const k = Math.min(1, s.left * 4) * 1.15;
      M.makeRotationY(s.spin)
        .multiply(Y.makeRotationZ(s.spin * 0.7))
        .multiply(Y.makeScale(k, k, k));
      this.pieces.put(PIECE.stars + i, M.setPosition(s.at));
    }
  }

  over(seat: number, out: Vector3): Vector3 {
    const i = seat % SEATS;
    out.setFromMatrixPosition(this.cars[i]!.head);
    // (Over their hats.)
    out.y += this.highs(i).top + 0.2;
    return out;
  }
  get triangles(): number {
    return this.pieces.triangles;
  }

  dispose(): void {
    this.picture.carry(this.t.id, this, null);
    this.pieces.dispose();
    this.people.dispose();
    this.group.removeFromParent();
  }
}
const Y = new Matrix4();

const kept = new WeakMap<Look, Look>();
/** Somebody without their hat: it is in the pile. */
export function bare(look: Look): Look {
  let l = kept.get(look);
  if (!l) kept.set(look, (l = { ...look, hat: 0 }));
  return l;
}

import { Matrix4, Vector3, type Group } from 'three';
import {
  BED,
  bedShape,
  blowerShape,
  bobbleShape,
  BOX,
  boxShape,
  CORD,
  cordShape,
  GHOST,
  ghostShape,
  ghostWears,
  LEG,
  legShape,
  oddFoot,
  springShape,
} from '../../models/park/bed';
import type { Spot } from './bedway';
import { BOO, GONE, KINDS, type Kind } from './ghosts';
import { once, Toy, type ToyPaint } from './machine';
import { Quilt, SEATS } from './quilt';

/**
 * The bed of the haunted house as it is just now (docs/plans/theme-park.md, "The haunted house"): it walks, the quilt lies
 * over everybody's legs, and a ghost comes out of the box over it.
 */

const M = new Matrix4();
const M2 = new Matrix4();
const V = new Vector3();
const A = new Vector3();
const B = new Vector3();
const DOWN = new Vector3(0, -1, 0);
const Q = Math.PI / 2;
const clamp = (u: number) => Math.min(1, Math.max(0, u));
const smooth = (u: number) => u * u * (3 - 2 * u);

/** Metres to one step of a slipper, and how far a leg swings for it (radians). */
const STEP = 0.72;
const SWINGS = 0.5;
/** How far a cord comes down when it is pulled (m). */
const PULLED = 0.17;
/** Before whose face the ghost comes to a stop: so far from their eyes (m); and for whoever wants less of that. */
const BEFORE = { near: 0.72, calm: 0.98 } as const;
const FACE = BED.hips + 0.6;

export interface BedNow {
  at: Spot;
  /** How far it has come (m), and how fast it goes (m/s). */
  s: number;
  v: number;
  time: number;
  /** The floor is so far up there (m), and goes up so steeply (radians). */
  up?: number;
  climbs?: number;
  /** So much lower than it stands (m), to get in at the mouth; and lying down (0 to 1). */
  ducks: number;
  sleeps: number;
  /** Which of its four have somebody in them, and how far each cord is pulled (0 to 1). */
  taken: readonly boolean[];
  pulls: readonly number[];
  boo: { place: number; ago: number; kind: Kind } | null;
  /** How far the box is wound up (0 to 1). */
  wound: number;
  /** Something else is awake under there (0 to 1). */
  stirs: number;
  /** Whoever sees it asked for less movement. */
  calm: boolean;
}

export class Bed {
  /** Where it stands, x along the way it goes; that with its waddle; and without. */
  readonly ground = new Matrix4();
  readonly body = new Matrix4();
  readonly even = new Matrix4();
  private readonly frame: Toy;
  private readonly quilt: Quilt;
  private readonly legs: Toy[];
  private readonly foot: Toy;
  private readonly box: Toy;
  private readonly cords: Toy[];
  private readonly bobbles: Toy[];
  private readonly ghost: Toy;
  private readonly wears: Toy[];
  private readonly spring: Toy;
  private readonly blower: Toy;
  private readonly all: Toy[];

  constructor(into: Group, paint: ToyPaint, shines: ToyPaint) {
    this.quilt = new Quilt(paint.lamps);
    this.frame = new Toy(bedShape, paint, true);
    const [leg, cord] = [once(legShape), once(cordShape)];
    this.legs = [0, 1, 2, 3].map(() => new Toy(leg, paint, true));
    this.foot = new Toy(oddFoot, paint, true);
    this.box = new Toy(boxShape, paint);
    this.cords = SEATS.map(() => new Toy(cord, paint));
    this.bobbles = (['poppy', 'aqua', 'lemon', 'lime'] as const).map((c) => new Toy(() => bobbleShape(c), paint, true)); // prettier-ignore
    this.ghost = new Toy(ghostShape, shines, true);
    this.wears = KINDS.map((k) => new Toy(() => ghostWears(k), shines, true));
    this.spring = new Toy(springShape, paint);
    this.blower = new Toy(blowerShape, shines);
    this.ghost.group.name = 'ghost';
    this.box.group.name = 'box';
    this.frame.group.name = 'bed';
    this.all = [this.frame, ...this.legs, this.foot, this.box, ...this.cords, ...this.bobbles, this.ghost, ...this.wears, this.spring, this.blower]; // prettier-ignore
    into.add(this.quilt.mesh, ...this.all.map((t) => t.group));
  }

  /** Is all of it there yet (`making`)? */
  get here(): boolean {
    return this.blower.here;
  }

  shows(yes: boolean): void {
    this.quilt.mesh.visible = yes && this.here;
    for (const t of this.all) t.group.visible = yes;
  }

  place(o: BedNow): void {
    const { at, s, v, time, calm } = o;
    const walks = clamp(v / 0.8);
    const phase = (s / STEP) * Math.PI;
    this.ground.makeRotationY(-at.way).setPosition(at.x, o.up ?? 0, at.z);
    if (o.climbs) this.ground.multiply(M.makeRotationZ(o.climbs));
    // Asleep it lies down, its slippers up before it.
    const low = o.ducks + 0.17 * smooth(o.sleeps);
    const breath = o.sleeps * 0.012 * Math.sin(time * 1.6);
    this.even.copy(this.ground).multiply(M.makeTranslation(0, -low + breath, 0));
    const bounce = calm ? 0 : walks * 0.026 * Math.abs(Math.sin(phase));
    const roll = calm ? 0 : walks * 0.022 * Math.sin(phase);
    const pitch = calm ? 0 : walks * 0.008 * Math.sin(phase * 2);
    this.body.copy(this.even).multiply(M.makeTranslation(0, bounce, 0));
    this.body.multiply(M.makeRotationX(roll)).multiply(M2.makeRotationZ(pitch));
    this.frame.at(this.body);

    this.legs.forEach((leg, i) => {
      const [x, z] = [i < 2 ? LEG.x : -LEG.x, i % 2 ? LEG.z : -LEG.z];
      // (Two and two, across from each other.)
      const p = phase + ((i === 0 || i === 3 ? 0 : 1) + 0.12 * i) * Math.PI;
      const swing = walks * SWINGS * Math.sin(p) * (calm ? 0.7 : 1);
      const lift = walks * 0.07 * Math.max(0, Math.cos(p));
      // (As low as it is, as far forward are its feet.)
      const high = Math.max(0.05, LEG.y - low);
      const lies = Math.acos(Math.min(1, high / LEG.y));
      M.makeRotationZ(swing + lies).setPosition(x, high + lift, z);
      leg.at(M.premultiply(this.ground));
    });

    // Something is under the quilt that isn't anybody's: it goes for a walk now and then.
    const roams = o.stirs * (0.55 + 0.45 * Math.sin(time * 0.31));
    const lumps = roams > 0.05 ? [{ x: 0.5 * Math.sin(time * 0.9), z: 0.62 * Math.sin(time * 0.53 + 1), r: 0.15, high: 0.2 * roams }] : []; // prettier-ignore
    this.quilt.lies(this.body, o.taken, lumps, calm ? 0 : time);
    const wags = calm ? 0 : Math.sin(time * 6) * 0.16 * smooth(clamp(Math.sin(time * 0.7) * 3));
    M.makeRotationY(-Q + 0.12).multiply(M2.makeRotationX(wags));
    this.foot.at(M.setPosition(-0.05, BED.top + 0.0, BED.wide + 0.16).premultiply(this.body));

    // The box shakes before it lets go, and while it is wound up again.
    const { boo } = o;
    const shakes = calm ? 0 : boo && boo.ago < BOO.falls ? 1 : o.wound < 1 && o.wound > 0.86 ? 0.5 : 0;
    M.makeRotationZ(shakes * 0.12 * Math.sin(time * 41)).setPosition(0, BOX.y, 0);
    this.box.at(M.premultiply(this.body));
    SEATS.forEach(([end, side], k) => {
      const down = PULLED * smooth(clamp(o.pulls[k]!));
      const sway = calm ? 0 : 0.03 * Math.sin(time * 1.7 + k * 2) * (1 - clamp(o.pulls[k]!));
      A.set(end * 0.12, BOX.y - BOX.high / 2, side * 0.12);
      B.set(end * CORD.out + sway, CORD.y - down, side * CORD.aside + sway);
      this.bobbles[k]!.at(M.makeTranslation(B.x, B.y, B.z).premultiply(this.body));
      this.between(this.cords[k]!, A, B, DOWN);
    });
    this.lets(boo, time, calm);
  }

  /** A thing a metre long from one place to another, in the bed's own metres. */
  private between(t: Toy, a: Vector3, b: Vector3, along: Vector3, wide = 1): void {
    V.subVectors(b, a);
    const long = V.length();
    M.makeScale(wide, long, wide);
    M2.makeRotationAxis(AXLE.crossVectors(along, V).normalize(), along.angleTo(V));
    t.at(M.premultiply(M2).setPosition(a).premultiply(this.body));
  }

  /** The ghost: out of the box, before somebody's face, and back. */
  private lets(boo: BedNow['boo'], time: number, calm: boolean): void {
    const out = !!boo && boo.ago > BOO.falls && boo.ago < GONE;
    const kind = boo ? KINDS.indexOf(boo.kind) : 0;
    this.ghost.group.visible = this.spring.group.visible = out && this.frame.group.visible;
    this.wears.forEach((t, i) => (t.group.visible = this.ghost.group.visible && i === kind));
    this.blower.group.visible = false;
    if (!out) return;
    const [end, side] = SEATS[boo.place]!;
    const ago = boo.ago - BOO.falls;
    const back = smooth(clamp((ago - BOO.stays) / BOO.goes));
    // On a spring: past it, and back, and there.
    const falls = calm ? smooth(clamp(ago / 0.7)) : 1 - Math.exp(-ago * 7) * Math.cos(ago * 15);
    const far = falls * (1 - back);
    const near = calm ? BEFORE.calm : BEFORE.near;
    A.set(0, BOX.y - 0.12, 0);
    B.set(end * (BED.seat - near), FACE, side * BED.aside);
    B.lerpVectors(A, B, far);
    const bobs = calm ? 0 : 0.012 * Math.sin(time * 9);
    B.y += bobs;
    const size = 0.35 + 0.65 * clamp(far);
    // (It looks at whoever it is there for, its head to one side.)
    M.makeRotationY(end < 0 ? Math.PI : 0).multiply(
      M2.makeRotationX(calm ? 0.05 : 0.12 * Math.sin(time * 4.2)),
    );
    M.multiply(M2.makeScale(size, size, size)).setPosition(B);
    this.ghost.at(M2.copy(M).premultiply(this.body));
    this.wears[kind]!.at(M2);
    if (boo.kind === 'party') {
      // It blows, twice.
      const blows = clamp(Math.sin(clamp((ago - 0.35) / 1.1) * Math.PI * 2 - Q) * 0.5 + 0.5);
      this.blower.group.visible = blows > 0.03 && this.ghost.group.visible;
      M2.makeScale(0.05 + 0.27 * blows, 1, 1).setPosition(0.19, -0.055, 0);
      this.blower.at(M2.premultiply(M).premultiply(this.body));
    }
    B.y += GHOST.top * size;
    this.between(this.spring, B, A, UP);
  }

  /** Somebody's hips in one of its places, in the metres it is drawn in: they look along +x there. */
  sits(place: number, out: Matrix4, even = false): Matrix4 {
    const [end, side] = SEATS[place]!;
    out.makeRotationY(end < 0 ? 0 : Math.PI).setPosition(end * BED.seat, BED.hips, side * BED.aside);
    return out.premultiply(even ? this.even : this.body);
  }
  /** Where the bobble of this place is, in the metres of whoever sits there (from their hips: ahead, up, to their right). */
  bobble(place: number, pull: number, out: Vector3): Vector3 {
    const [end, side] = SEATS[place]!;
    return out.set(BED.seat - CORD.out, CORD.y - PULLED * smooth(clamp(pull)) - BED.hips, -end * side * (CORD.aside - BED.aside)); // prettier-ignore
  }

  dispose(): void {
    this.quilt.dispose();
    for (const t of this.all) t.dispose();
  }
}
const AXLE = new Vector3();
const UP = new Vector3(0, 1, 0);
/** The hand on the outside of the bed, that has the cord: 1 the right one. */
export const pullsWith = (place: number): 1 | -1 => (SEATS[place]![0] * SEATS[place]![1] < 0 ? 1 : -1);

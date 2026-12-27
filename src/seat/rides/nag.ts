import { Matrix4, Vector3, type Group } from 'three';
import { SHIRTS } from '../../models/kit/parkToys';
import {
  bodyShape,
  carrotShape,
  EARS,
  earsShape,
  HANGS,
  headShape,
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
import { FAR, type Mount } from './gallop';
import { Toy, type ToyPaint } from './machine';

/** The carousel's horses (docs/plans/theme-park.md, "The carousel"): where each stands, what it is called, and how it moves. */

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
/** How far out the inner ones are (m). */
export const INNER = 3.055;
/** Its middle is so far before its pole (m), and a rider's hips are here on it: the pole is behind their back. */
export const PUT = 0.12;
export const HIPS = { x: 0.1, y: 0.46, soles: 0.74 } as const;
export const EYE = { x: HIPS.x + 0.17, y: HIPS.y + 0.79 } as const;
/** The middle of its head at rest, and with its nose at the carrot. */
export const HEAD = { rest: [REST.x, REST.y], out: [1.17, 0.5] } as const;
/** The tip of the stick, held away and held out; and the hand it is in: a rider's, and one's own as one sees it. */
const TIP = {
  away: [1.38, 1.66, 0.74],
  out: [HEAD.out[0] + NOSE + 0.03, HEAD.out[1] - 0.07 + HANGS, 0],
} as const;
const GRIP = { away: [0.55, 1.11, 0.32], out: [0.6, 0.84, 0.29] } as const;
export const MINE = {
  away: [EYE.x + 0.6, EYE.y - 0.32, 0.34],
  out: [EYE.x + 0.62, EYE.y - 0.38, 0.22],
} as const;
/** The other hand: in its mane. */
export const MANE = [EYE.x + 0.5, EYE.y - 0.52, -0.13] as const;
/** The first four stand next to each other: their faces are looked at from near by. */
const FINE = 4;
const TAU = Math.PI * 2;
const wrap = (a: number) => a - TAU * Math.round(a / TAU);
export const smooth = (u: number) => u * u * (3 - 2 * u);
export const partner = (seat: number) => seat ^ 1;
export const lerp = (a: readonly number[], b: readonly number[], k: number, out: Vector3): Vector3 =>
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
export const FACES = STANDS.map((s, i) => {
  const o = STANDS[partner(i)]!;
  return wrap(Math.atan2(-(o.z - s.z), o.x - s.x) - s.ahead);
});
export const APART = STANDS.map((s, i) =>
  Math.hypot(STANDS[partner(i)]!.x - s.x, STANDS[partner(i)]!.z - s.z),
);

const M = new Matrix4();
const T = new Matrix4();
const V = new Vector3();
const A = new Vector3();
const B = new Vector3();

type Parts = Record<'body' | 'neck' | 'head' | 'jaw' | 'ears' | 'stick' | 'string' | 'carrot', Toy>;

/** One horse: a whole one, or in pieces that move, for whoever has a carrot. */
export class Nag {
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

  /** Is it there yet (`making`)? */
  get here(): boolean {
    return this.whole?.here ?? !!this.parts?.carrot.here;
  }

  /** In pieces, or whole. */
  lives(yes: boolean): void {
    const { saddle, mane } = STANDS[this.seat]!;
    if (yes ? this.parts : this.whole) return;
    this.dispose();
    const make = (c: () => ReturnType<typeof bodyShape>) => {
      const toy = new Toy(c, this.paint, true);
      this.group.add(toy.group);
      return toy;
    };
    if (yes) {
      const [body, neck, head] = [bodyShape, neckShape, headShape].map((f) => make(() => f(saddle, mane)));
      this.parts = {
        ...{
          body: body!,
          neck: neck!,
          head: head!,
          jaw: make(() => jawShape()),
          ears: make(() => earsShape()),
        },
        ...{ stick: make(stickShape), string: make(stringShape), carrot: make(carrotShape) },
      };
    } else this.whole = make(() => wholeShape(saddle, mane, this.seat < FINE));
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
      M.makeRotationX(Math.PI / 2).setPosition(0.5, -0.13, HANGS * left);
      M.premultiply(this.head);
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
  /** The pieces it is made of, if it is one with a carrot before it. */
  get pieces(): Readonly<Parts> | null {
    return this.parts;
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

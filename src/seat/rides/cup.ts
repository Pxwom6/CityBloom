import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Points,
  PointsMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import {
  cupShape,
  CUP,
  duckShape,
  EYES,
  foamShape,
  NOSE,
  potEye,
  potFace,
  pourShape,
  teaShape,
  WHEEL,
  wheelShape,
} from '../../models/park/teacup';
import type { Coloured } from '../../models/park/train';
import type { Role } from '../../models/roles';
import { Toy, unmade, type ToyPaint } from './machine';
import { CUPS, OVER, SETTLES, TO_A_CUP, type Surprise } from './stir';

/** What there is to see of the teacups from inside one (docs/plans/theme-park.md, "The teacups"): cup, foam and pot. */

export const TAU = Math.PI * 2;
export const smooth = (u: number) => u * u * (3 - 2 * u);
export const clamp = (u: number) => Math.min(1, Math.max(0, u));
export const wrap = (a: number) => a - TAU * Math.round(a / TAU);
const M = new Matrix4();
const V = new Vector3();

/** How high the saucers stand on the floor (m). */
export const FLOOR = 0.57;
/** The wheel goes so much further round than the cup does, the other way; and the tea is stirred by it. */
export const GEAR = 1.5;
const STIRRED = 0.8;

/** One cup, with an inside. */
export class Cup {
  /** Where it is, in the ride's own metres. */
  readonly at = new Matrix4();
  /** How far round its wheel is (radians). */
  wheel = 0;
  private readonly cup: Toy;
  private readonly turner: Toy;
  private readonly tea: Toy;

  constructor(
    into: Group,
    paint: ToyPaint,
    skin: Role,
    /** The city's own, in whose place it is: where it stands on the floor. */
    readonly x: number,
    readonly z: number,
    /** What the other cups are made of already: all of them have the same wheel. */
    had: Map<string, Coloured>,
  ) {
    const same = (what: string, make: () => Coloured) => (): Coloured => {
      const shape = had.get(what) ?? make();
      had.set(what, shape);
      return shape;
    };
    this.cup = new Toy(
      same(skin, () => cupShape(skin)),
      paint,
      true,
    );
    this.turner = new Toy(same('wheel', wheelShape), paint, true);
    this.tea = new Toy(same('tea', teaShape), paint);
    into.add(this.cup.group, this.turner.group, this.tea.group);
    this.cup.group.name = 'cup';
    this.turner.group.name = 'wheel';
    this.tea.group.name = 'tea';
  }

  /** Is it there yet (`making`)? */
  get here(): boolean {
    return this.cup.here;
  }

  /** `turned`: how far round it is; `spun`: how much of that its wheel has done; `full`: of bubbles (0 to 1). */
  place(deck: Matrix4, turned: number, spun: number, full: number): void {
    this.at.makeRotationY(turned).setPosition(this.x, FLOOR, this.z).premultiply(deck);
    this.cup.at(this.at);
    this.wheel = -spun * GEAR;
    this.turner.at(M.makeRotationY(this.wheel).setPosition(0, WHEEL.y, 0).premultiply(this.at));
    this.tea.at(M.makeRotationY(-spun * STIRRED).setPosition(0, CUP.tea + 0.05 * full, 0).premultiply(this.at)); // prettier-ignore
  }

  dispose(): void {
    for (const t of [this.cup, this.turner, this.tea]) t.dispose();
  }
}

/** Blobs of foam on the tea of a cup, and along its rim; those of a hat of it; and what hangs before one's own eyes. */
const ON_TEA = 22;
const ON_RIM = 18;
const HAT = 4;
const BEARD = 7;
const FRINGE = 6;
const BLOBS = CUPS * (ON_TEA + ON_RIM + TO_A_CUP * (HAT + BEARD)) + FRINGE * 2;
/** Rubber ducks that come up in a cup, besides one for everybody's head. */
const DUCKS = 5;
/** Soap bubbles from a cup, and how long they are in the air (s). */
const FLOATS = 30;
const FLIES = 3.4;
/** A foam hat stays on so long (s after it bubbled over), from when it lands. */
export const HATS = { lands: 0.45, till: 9 } as const;

/** A number from 0 to 1, always the same for the same two. */
function chance(a: number, b: number): number {
  let n = Math.imul(a * 7919 + b * 104729 + 17, 2654435761) >>> 0;
  n = Math.imul(n ^ (n >>> 15), 2246822519) >>> 0;
  return ((n ^ (n >>> 13)) >>> 0) / 2 ** 32;
}
/** How much it bubbles over (0 to 1), so long after it began (s). */
export const overAt = (ago: number): number =>
  smooth(clamp(ago / 0.4)) * smooth(clamp((OVER + 1.3 - ago) / 1.5));
/** How much of a hat of foam there is on a head: it lands with a wobble, and goes as a bubble does. */
export function hatAt(ago: number): number {
  const on = clamp((ago - HATS.lands) / 0.25);
  const wobble = 1 + 0.35 * Math.sin((ago - HATS.lands) * 14) * Math.exp(-(ago - HATS.lands) * 4);
  return ago < HATS.lands ? 0 : smooth(on) * wobble * clamp((HATS.till - ago) / 0.35);
}

/** All the foam there is: one mesh, whatever it is made into; and the soap bubbles over it. */
export class Foam {
  private readonly blobs: InstancedMesh;
  private readonly toy: Toy;
  /** (White through and through: what is under it shines up into it.) */
  private readonly white = new MeshLambertMaterial({
    color: '#ffffff',
    emissive: '#aab4c4',
    emissiveIntensity: 0.55,
  });
  private readonly air: Points;
  private readonly duck: Toy;
  private readonly ducks: InstancedMesh;
  private n = 0;
  private flying = 0;
  private swims = 0;

  constructor(
    into: Group,
    paint: ToyPaint,
    private readonly soap = bubblePaint(),
  ) {
    this.blobs = new InstancedMesh(unmade(), this.white, BLOBS);
    this.toy = new Toy(foamShape, paint, true, (g) => (this.blobs.geometry = g));
    this.blobs.frustumCulled = false;
    this.blobs.castShadow = this.blobs.receiveShadow = false;
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(CUPS * FLOATS * 3), 3));
    this.air = new Points(g, soap);
    this.air.frustumCulled = false;
    this.ducks = new InstancedMesh(unmade(), paint.lit, CUPS * (DUCKS + TO_A_CUP) + 1);
    this.duck = new Toy(duckShape, paint, true, (g) => (this.ducks.geometry = g));
    this.ducks.frustumCulled = false;
    this.ducks.name = 'ducks';
    into.add(this.blobs, this.air, this.ducks);
    this.blobs.name = 'foam';
    this.air.name = 'bubbles';
  }

  begin(): void {
    this.n = this.flying = this.swims = 0;
  }
  /** A blob so large (m across) at that spot of `at`. */
  blob(at: Matrix4, x: number, y: number, z: number, size: number, tall = 1): void {
    if (size < 0.012 || this.n >= BLOBS) return;
    M.makeScale(size, size * tall, size)
      .setPosition(x, y, z)
      .premultiply(at);
    this.blobs.setMatrixAt(this.n++, M);
  }

  /** On a cup's tea, as full of bubbles as it is, and over its rim (`ago`: s since it bubbled over). */
  cup(at: Matrix4, full: number, ago: number, spun: number, time: number): void {
    const over = overAt(ago);
    const much = Math.max(full * 0.85, over);
    for (let i = 0; i < ON_TEA; i++) {
      // (The small ones come first, along the edge.)
      const k = smooth(clamp(much * 1.6 - (i / ON_TEA) * 0.75));
      const r = Math.sqrt(1 - (i + 0.5) / ON_TEA) * 1.02;
      const a = i * 2.4 - spun * STIRRED * (0.6 + 0.4 * chance(i, 3));
      const wobble = 1 + 0.08 * Math.sin(time * (3 + chance(i, 1) * 3) + i);
      const size = k * (0.13 + 0.17 * chance(i, 2)) * (1 + 1.25 * over) * wobble;
      this.blob(at, Math.cos(a) * r, CUP.tea + size * 0.2 + over * (0.24 + 0.2 * chance(i, 5)), Math.sin(a) * r, size); // prettier-ignore
    }
    if (over <= 0.01) return;
    for (let i = 0; i < ON_RIM; i++) {
      const [p, q] = [chance(i, 11), chance(i, 12)];
      const a = ((i + 0.4 * p) * TAU) / ON_RIM;
      // Up over the rim, and down the outside.
      const down = clamp((ago - 0.5 - q * 0.6) / 3.2);
      const r = CUP.out + 0.02 + 0.12 * Math.sin(Math.min(1, down * 3) * 1.57) - down * 0.22;
      const size = over * (0.42 + 0.26 * p) * (1 + 0.07 * Math.sin(time * 4 + i * 2));
      this.blob(at, Math.cos(a) * r, CUP.rim + 0.06 + 0.1 * q - down * 0.62, Math.sin(a) * r, size, 1 + 0.4 * down); // prettier-ignore
    }
  }

  /** A duck of so much of its size, that looks `round` (radians) and rolls and tips so far, at that spot of `at`. */
  private swim(at: Matrix4, spot: Vector3, size: number, round: number, roll = 0, tip = 0): void {
    if (size < 0.03 || this.swims >= this.ducks.instanceMatrix.count) return;
    M.makeRotationY(round).multiply(TIP.makeRotationZ(tip)).multiply(TIP.makeRotationX(roll));
    M.multiply(TIP.makeScale(size, size, size))
      .setPosition(spot)
      .premultiply(at);
    this.ducks.setMatrixAt(this.swims++, M);
  }
  /**
   * They come up through the foam of a cup all at once, bob about in it and go under again as it settles. `own`: where in
   * it the player sits (radians), if they do: there they keep a little lower and farther in, out of their eyes.
   */
  flock(at: Matrix4, seed: number, ago: number, spun: number, time: number, own: number | null = null): void {
    for (let i = 0; i < DUCKS; i++) {
      const [p, q] = [chance(i, seed + 51), chance(i, seed + 52)];
      const t = ago - 0.25 - i * 0.16;
      const up = smooth(clamp(t / 0.35)) * smooth(clamp((HATS.till - 1 - ago - p) / 0.8));
      if (up <= 0) continue;
      const a = ((i + 0.3 * p) * TAU) / DUCKS - spun * STIRRED * 0.8;
      const off = own === null ? Math.PI : Math.abs(Math.atan2(Math.sin(a - own), Math.cos(a - own)));
      const near = smooth(clamp((1.25 - off) / 0.6));
      const r = (0.74 + 0.2 * q) * (1 - near) + 0.5 * near;
      const leap = Math.max(0, Math.sin(clamp(t / 0.6) * Math.PI)) * (0.4 - 0.3 * near);
      const y =
        CUP.tea +
        0.02 +
        0.42 * overAt(ago) +
        leap +
        0.03 * Math.sin(time * 4 + i * 2) -
        (1 - up) * 0.4 -
        0.08 * near;
      V.set(Math.cos(a) * r, y, Math.sin(a) * r);
      this.swim(
        at,
        V,
        1.15,
        -a - Math.PI / 2 + 0.4 * Math.sin(time * 1.3 + i),
        0.14 * Math.sin(time * 3.3 + i),
      );
    }
  }
  /** One that lands on somebody's head, whose top is at that spot of theirs, and looks where they look. */
  perch(at: Matrix4, x: number, y: number, ago: number, seed: number, time: number): void {
    const how = hatAt(ago);
    if (!how) return;
    const falls = (1 - clamp((ago - HATS.lands) / 0.25)) * 0.9;
    this.swim(at, V.set(x, y + 0.1 * how + falls, 0), how, 0.5 * Math.sin(time * 1.1 + seed), 0.1 * Math.sin(time * 2.7 + seed)); // prettier-ignore
  }
  /** Their own looks in over the edge of their hat to see how they are: upside down, before their own eyes. */
  peek(eye: Matrix4, ago: number, tall: boolean, time: number): void {
    const how = hatAt(ago) * (0.55 + 0.45 * smooth(clamp(Math.sin(time * 0.9) * 1.6 + 0.5)));
    if (!how) return;
    M.makeRotationY(Math.PI / 2).multiply(TIP.makeRotationZ(-2.2 + 0.08 * Math.sin(time * 3)));
    M.multiply(TIP.makeScale(0.62, 0.62, 0.62));
    M.setPosition(tall ? 0.02 : -0.1, (tall ? 0.72 : 0.6) - 0.16 * how, -0.62).premultiply(eye);
    if (this.swims < this.ducks.instanceMatrix.count) this.ducks.setMatrixAt(this.swims++, M);
  }

  /** Soap bubbles on their way up from a cup. */
  floats(at: Matrix4, seed: number, ago: number): void {
    const { position } = this.air.geometry.attributes;
    for (let i = 0; i < FLOATS; i++) {
      const [p, q, r] = [chance(i, seed + 21), chance(i, seed + 22), chance(i, seed + 23)];
      const t = ago - 0.15 - (i / FLOATS) * (OVER - 0.3);
      if (t < 0 || t > FLIES * (0.6 + 0.4 * r)) continue;
      const a = p * TAU + t * (r - 0.5);
      const far = 0.5 + q * 0.9 + t * (0.25 + 0.4 * p);
      V.set(Math.cos(a) * far, 1.25 + t * (0.55 + 0.5 * q) + 0.06 * Math.sin(t * 5 + i), Math.sin(a) * far);
      V.applyMatrix4(at);
      position!.setXYZ(this.flying++, V.x, V.y, V.z);
    }
  }

  /** A hat of it, on a head whose top is at that spot of theirs (they look along +x). */
  hat(at: Matrix4, x: number, y: number, how: number, seed: number): void {
    const side = (chance(seed, 31) - 0.5) * 0.1;
    for (const [i, [up, wide]] of (
      [
        [0.02, 0.36],
        [0.15, 0.27],
        [0.26, 0.17],
        [0.34, 0.08],
      ] as const
    ).entries())
      this.blob(at, x - 0.02 + (i % 2 ? 0.02 : -0.01), y + up * how, side * i * 0.6, wide * how, 0.86);
  }

  /** A beard of it, down from a chin at that spot of theirs, with a moustache; they look `round` to the left. */
  beard(at: Matrix4, x: number, y: number, round: number, how: number, seed: number): void {
    const [c, s] = [Math.cos(round), -Math.sin(round)];
    for (const [i, [fore, up, side, size, tall]] of BEARDS.entries()) {
      const [u, w] = [fore * c - side * s, fore * s + side * c];
      const long = 1 + 0.25 * chance(seed + i, 61);
      this.blob(at, x + u, y + up * how * (up < 0 ? long : 1), w, size * how, tall);
    }
  }

  /**
   * What hangs before their own eyes (`eye`: x right, y up, −z ahead), and slides off: the edge of a hat, or (`low`) as
   * much of a beard as one sees of one's own.
   */
  fringe(eye: Matrix4, ago: number, tall: boolean, low = false): void {
    const how = hatAt(ago);
    if (!how) return;
    if (low) {
      for (let i = 0; i < FRINGE; i++) {
        const x = ((i + 0.5) / FRINGE - 0.5) * (tall ? 0.3 : 0.46);
        const y = (tall ? -0.36 : -0.275) - x * x * 0.5 + 0.02 * chance(i, 44);
        this.blob(eye, x, y, -0.4, how * (0.1 + 0.05 * chance(i, 45)));
      }
      return;
    }
    const slides = 0.05 * clamp((ago - 1.6) / 4);
    for (let i = 0; i < FRINGE; i++) {
      const x = ((i + 0.5) / FRINGE - 0.5) * (tall ? 0.34 : 0.86) + (chance(i, 41) - 0.5) * 0.04;
      const y = (tall ? 0.345 : 0.238) + 0.03 * chance(i, 42) + slides + x * x * 0.1;
      this.blob(eye, x, y, -0.4, how * (0.085 + 0.05 * chance(i, 43)), 1.1);
    }
  }

  end(): void {
    this.blobs.count = this.n;
    this.blobs.visible = this.n > 0;
    this.blobs.instanceMatrix.needsUpdate = true;
    const { geometry } = this.air;
    geometry.setDrawRange(0, this.flying);
    geometry.attributes.position!.needsUpdate = true;
    this.air.visible = this.flying > 0;
    this.ducks.count = this.swims;
    this.ducks.visible = this.swims > 0;
    this.ducks.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.blobs.removeFromParent();
    this.blobs.dispose();
    this.toy.dispose();
    this.ducks.removeFromParent();
    this.ducks.dispose();
    this.duck.dispose();
    this.white.dispose();
    this.air.removeFromParent();
    this.air.geometry.dispose();
    this.soap.map?.dispose();
    this.soap.dispose();
  }
}

const TIP = new Matrix4();
/** The lumps of a beard: forward from the chin, up, to the right (m), how large, and how much longer than wide. */
const BEARDS = [
  [0.02, 0.07, -0.09, 0.12, 0.7],
  [0.02, 0.07, 0.09, 0.12, 0.7],
  [-0.05, -0.02, -0.12, 0.17, 1],
  [-0.05, -0.02, 0.12, 0.17, 1],
  [0, -0.07, 0, 0.23, 1],
  [0.01, -0.19, 0, 0.17, 1],
  [0.03, -0.28, 0, 0.1, 1.2],
] as const;

/** What a cup has thrown up: hats, beards, ducks, or the lot. */
export const has = (what: Surprise, it: Surprise): boolean => what === it || what === 'all';

/** A soap bubble: hardly there but for its edge and a gleam. */
function bubblePaint(): PointsMaterial {
  const o = { size: 0.3, transparent: true, depthWrite: false };
  // (Tests have no canvas to draw one on.)
  if (typeof document === 'undefined') return new PointsMaterial(o);
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(32, 32, 12, 32, 32, 30);
  for (const [at, colour] of [
    [0, 'rgba(255,255,255,0.05)'],
    [0.62, 'rgba(190,235,255,0.22)'],
    [0.84, 'rgba(255,170,220,0.6)'],
    [0.95, 'rgba(255,255,255,0.95)'],
    [1, 'rgba(255,255,255,0)'],
  ] as const)
    g.addColorStop(at, colour);
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  x.fillStyle = 'rgba(255,255,255,0.95)';
  x.beginPath();
  x.ellipse(22, 20, 6.5, 4, -0.7, 0, TAU);
  x.fill();
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  return new PointsMaterial({ ...o, map });
}

/** The pot in the middle: it looks at whoever makes the most of a mess, and has the last word. */
export class Pot {
  private readonly face: Toy;
  private readonly eyes: Toy[];
  private readonly pours: Toy[];
  /** Where it looks (radians round its own middle from its nose, and up), and how wide its eyes are. */
  private round = 0;
  private up = 0;
  private wide = 1;

  constructor(into: Group, paint: ToyPaint, cups: readonly { x: number; z: number }[]) {
    this.face = new Toy(potFace, paint, true);
    this.eyes = [-1, 1].map(() => new Toy(potEye, paint, true));
    const down = NOSE.y - FLOOR - CUP.tea;
    this.pours = cups.map(
      ({ x, z }) => new Toy(() => pourShape(Math.hypot(x - NOSE.x, z), down), paint, true),
    );
    into.add(this.face.group, ...[...this.eyes, ...this.pours].map((t) => t.group));
    for (const t of [this.face, ...this.eyes]) t.group.name = 'pot';
    for (const t of this.pours) t.group.name = 'pour';
  }

  /** `cups`: how full each is, how long since it bubbled over, and where it stands on the floor. */
  frame(
    deck: Matrix4,
    cups: readonly { x: number; z: number; full: number; ago: number }[],
    dt: number,
    time: number,
  ): void {
    this.face.at(deck);
    const best = cups.reduce((a, b) => (messy(b) > messy(a) + 0.02 ? b : a));
    const mess = messy(best);
    const over = overAt(best.ago);
    const sneezes = cups.map(({ ago }) => clamp((ago - OVER - 0.35) / 0.25) * clamp((OVER + SETTLES - 0.5 - ago) / 0.25)); // prettier-ignore
    const pours = Math.max(...sneezes);
    // Off into the distance, until somebody begins.
    const idle = Math.sin(time * 0.5) * 0.7;
    const to = mess > 0.05 ? Math.atan2(best.z, best.x - EYES.out) : idle;
    const k = dt ? 1 - Math.exp(-dt * 5) : 1;
    this.round += (Math.max(-1.1, Math.min(1.1, to)) - this.round) * k;
    this.up += (over * 0.25 - (mess > 0.05 ? 0.3 : 0) - this.up) * k;
    this.wide += (1 + 0.22 * over - this.wide) * (dt ? 1 - Math.exp(-dt * 12) : 1);
    // (Eyes shut for a sneeze; and now and then for no reason.)
    const blinks = time % 4.7 < 0.14 ? 0.12 : 1;
    const open = Math.min(blinks, 1 - 0.85 * pours);
    for (const [i, s] of [-1, 1].entries()) {
      M.makeRotationY(-this.round + s * 0.06).multiply(M2.makeRotationZ(this.up));
      M.premultiply(M2.makeScale(this.wide, this.wide * open, this.wide));
      M.setPosition(EYES.out, EYES.y, s * EYES.side).premultiply(deck);
      this.eyes[i]!.at(M);
    }
    cups.forEach((c, i) => {
      const { group } = this.pours[i]!;
      const much = sneezes[i]!;
      group.visible = much > 0.02;
      if (!group.visible) return;
      const [dx, dz] = [c.x - NOSE.x, c.z];
      M.makeScale(1, 1, much * (1 + 0.12 * Math.sin(time * 23)));
      M.premultiply(M2.makeRotationY(-Math.atan2(dz, dx))).setPosition(NOSE.x, NOSE.y, 0);
      this.pours[i]!.at(M.premultiply(deck));
    });
  }

  dispose(): void {
    for (const t of [this.face, ...this.eyes, ...this.pours]) t.dispose();
  }
}
const M2 = new Matrix4();
const messy = ({ full, ago }: { full: number; ago: number }): number =>
  full + (ago < OVER + SETTLES ? 2 - ago * 0.1 : 0);

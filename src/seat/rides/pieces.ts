import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  FloatType,
  Group,
  Matrix4,
  RGBAFormat,
  Sphere,
  Vector3,
} from 'three';
import type { Dressed } from '../../look/dressed';
import { HAT, whirl } from '../../look/heads';
import { STREET_BODY } from '../../look/body';
import { dyeOf } from '../../look/look';
import { Jointed, materials, shapeOf } from '../../look/person';
import { Sewing } from '../../look/sewing';
import { HATS as WORN, type HatId } from '../../look/wardrobe';
import { arrowShape, carShape, markShape, starShape } from '../../models/park/dodgem';
import { henShape } from '../../models/park/hen';
import type { Coloured } from '../../models/park/train';
import { byLamps } from '../../render/parkTrain';
import { GLOW } from '../sit';
import { CARS, HATS } from './bump';
import { coarser, type Corners } from './coarser';
import { making, once, rounded } from './machine';

/**
 * Everything that flies about on the dodgems (docs/plans/theme-park.md, "The dodgems"): nine cars, 27 hats, the hen and a
 * few stars, all of it one shape with a joint for each thing, moved by a small table on the graphics chip as a person's limbs
 * are. So all of it is two draw calls: what is the same in every round, and the hats people came in.
 */

/** The joints: the cars, the hats, the hen with her two wings, the ring round one's own car and the arrow over it, and the stars. */
export const PIECE = {
  ...{ cars: 0, hats: CARS, hen: CARS + HATS },
  ...{ mark: CARS + HATS + 3, arrow: CARS + HATS + 4, stars: CARS + HATS + 5 },
} as const;
export const STARS = 16;
const COUNT = PIECE.stars + STARS;

/** A hat is worn on a head this large (m); in the pile it is a little larger than life. */
const HEAD = STREET_BODY.head.r * 1.16;
/** Where its brim is and its top, over the middle of whatever wears it (in heads): the next one begins up there. */
type Fits = readonly [brim: number, top: number];
const FITS: Partial<Record<HatId, Fits>> = {
  ...{ cap: [0.15, 1.1], back: [0.15, 1.1], beanie: [0.12, 1.4], bucket: [0.12, 1.1], straw: [0.28, 1] },
  ...{ ranch: [0.34, 1.2], top: [0.42, 1.9], chef: [0.38, 1.75], hard: [0.06, 1.15], crown: [0.54, 1.4] },
  ...{ party: [0.5, 1.8], wizard: [0.32, 2], winter: [0.12, 1.1], horns: [0.2, 1.15], whirl: [0.15, 1.1] },
  ...{ cat: [0.7, 1.1], bunny: [0.7, 1.4], unicorn: [0.6, 1.35], flowers: [0.34, 0.75], cone: [0.36, 2.1] },
  ...{ duck: [0.66, 2.1], pumpkin: [0.3, 1.7], plant: [0.5, 2.2], ice: [0.4, 2.1], egg: [0.3, 1.35] },
};
const ANY: Fits = [0.3, 1.1];
/** It sits so far down over the one below it (in heads). */
const OVER = 0.3;
/** Which hat it is, and its colour (#rrggbb). */
export interface Hat {
  id: HatId;
  c: string;
}
/** Hats one on top of another: how high the middle of each is over the middle of the head (m); and the top of it all. */
export function piled(hats: readonly Hat[]): { at: number[]; top: number } {
  const at: number[] = [];
  let top = 0.96;
  for (const h of hats) {
    const [brim, high] = FITS[h.id] ?? ANY;
    const y = at.length ? Math.max(at.at(-1)! + 0.3, top - brim - OVER) : 0;
    at.push(y);
    top = y + high;
  }
  return { at: at.map((y) => y * HEAD), top: top * HEAD };
}

/** The park's own hats, two for every car: the ones to be seen from across the floor. */
export const BOX: readonly Hat[] = [
  ...[{ id: 'top', c: '#353941' } as const, { id: 'party', c: '#ff7fb0' } as const],
  ...[{ id: 'chef', c: '#fbfaf4' } as const, { id: 'cone', c: '#ee8f34' } as const],
  ...[{ id: 'crown', c: '#f3bf3a' } as const, { id: 'pumpkin', c: '#ee8f34' } as const],
  ...[{ id: 'bucket', c: '#2f86c9' } as const, { id: 'wizard', c: '#5b4bb0' } as const],
  ...[{ id: 'straw', c: '#ecc873' } as const, { id: 'duck', c: '#ffcf3f' } as const],
  ...[{ id: 'hard', c: '#ffc928' } as const, { id: 'ranch', c: '#b07a45' } as const],
  ...[{ id: 'beanie', c: '#3aa876' } as const, { id: 'plant', c: '#4f9a45' } as const],
  ...[{ id: 'winter', c: '#d8433b' } as const, { id: 'ice', c: '#ff9cc0' } as const],
  ...[{ id: 'whirl', c: '#5ec3e8' } as const, { id: 'flowers', c: '#ff7fb0' } as const],
];

/** The hat somebody came in, as `wears` has it; a traffic cone for whoever has none. */
export function ownHat(look: Readonly<{ hat: number; hatDye: number }>, shirt: string): Hat {
  const [id] = WORN[look.hat] ?? WORN[0]!;
  return id === 'none' ? { id: 'cone', c: '#ee8f34' } : { id, c: dyeOf(look.hatDye, id, shirt) };
}

/** One thing with its joint. */
interface Piece extends Corners {
  joint: (corner: number) => number;
}
const made = new Map<string, Corners>();
/** Corners of a hat nearer together than this are one (m): nobody has one on their nose here. */
export const HATS_CELL = 0.05;
function hatPiece(h: Hat, joint: number): Piece {
  const key = `${h.id}/${h.c}`;
  let is = made.get(key);
  if (!is) {
    const m = new Sewing();
    m.at({ scale: HEAD }, () => {
      HAT[h.id]({ m, c: h.c, trim: h.c });
      if (h.id === 'whirl') whirl(m);
    });
    const parts = m.parts.map((part) => ({ joint: 'body' as const, part }));
    const { position, normal, color } = shapeOf({ parts } as unknown as Dressed).attributes;
    const whole = { at: position!.array as Float32Array, way: normal!.array as Int8Array, colour: color!.array as Uint8Array }; // prettier-ignore
    made.set(key, (is = coarser(whole, HATS_CELL)));
  }
  return { ...is, joint: () => joint };
}
function toyPiece(c: Coloured, joint: Piece['joint']): Piece {
  return {
    at: c.at,
    way: Int8Array.from(rounded(c.at), (v) => Math.round(v * 127)),
    colour: Uint8Array.from(c.colour, (v) => Math.round(v * 255)),
    joint,
  };
}

/** All of them as one shape. */
function together(all: readonly Piece[]): BufferGeometry {
  const long = all.reduce((n, p) => n + p.at.length, 0);
  const at = new Float32Array(long);
  const way = new Int8Array(long);
  const colour = new Uint8Array(long);
  const joint = new Uint8Array((long / 3) * 4);
  const holds = new Uint8Array((long / 3) * 4);
  let n = 0;
  for (const p of all) {
    at.set(p.at, n);
    way.set(p.way, n);
    colour.set(p.colour, n);
    for (let i = 0; i < p.at.length / 3; i++) {
      const k = (n / 3 + i) * 4;
      joint[k] = p.joint(i);
      holds[k] = 255;
    }
    n += p.at.length;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(at, 3));
  g.setAttribute('normal', new BufferAttribute(way, 3, true));
  g.setAttribute('color', new BufferAttribute(colour, 3, true));
  g.setAttribute('skinIndex', new BufferAttribute(joint, 4));
  g.setAttribute('skinWeight', new BufferAttribute(holds, 4, true));
  // (The whole floor: it is all there, or none of it.)
  g.boundingSphere = new Sphere(new Vector3(0, 2, 0), 13);
  return g;
}

/** Where every one of them is, for the graphics chip. */
class Table {
  frame = -1;
  private readonly at = new Float32Array(16 * 16 * 4);
  readonly boneTexture = new DataTexture(this.at, 16, 16, RGBAFormat, FloatType);
  set(i: number, m: Matrix4): void {
    this.at.set(m.elements, i * 16);
  }
  update(): void {
    this.boneTexture.needsUpdate = true;
  }
}

/** A car is painted in these where the shape says `poppy` and `snow`. */
const SKIN = 'poppy';
const shapes = {
  car: once(() => carShape(SKIN)),
  hen: once(henShape),
  star: once(() => starShape('lemon')),
  mark: once(() => markShape('lemon', 'white')),
  arrow: once(() => arrowShape('lemon', 'white')),
};
/** The hen's wings are the parts of her that are cream. */
const CREAM = new Color('#f3e3c3');

const NOWHERE = new Matrix4().makeScale(0, 0, 0);

export class Pieces {
  readonly group = new Group();
  private readonly table = new Table();
  private fixed: Jointed<Table> | null = null;
  private own: Jointed<Table> | null = null;
  private painted = '';
  private cars: { from: number; paint: Uint8Array }[] = [];
  private wears = '';
  private gone = false;

  constructor() {
    for (let i = 0; i < COUNT; i++) this.table.set(i, NOWHERE);
    // (One thing after another, while whoever gets on is on the way: `making`.)
    const all: Piece[] = [];
    const add = (p: () => Piece) => making.do(() => void (this.gone || all.push(p())));
    for (let i = 0; i < CARS; i++) add(() => toyPiece(shapes.car(), () => PIECE.cars + i));
    for (let k = 0; k < BOX.length; k += 3)
      making.do(() => {
        for (let i = k; i < k + 3 && !this.gone; i++) all.push(hatPiece(BOX[i]!, PIECE.hats + CARS + i));
      });
    add(() => {
      const hen = shapes.hen();
      const wing = (i: number) =>
        Math.abs(hen.colour[i * 3]! - CREAM.r) < 0.01 && Math.abs(hen.colour[i * 3 + 2]! - CREAM.b) < 0.01;
      return toyPiece(hen, (i) => PIECE.hen + (wing(i) ? (hen.at[i * 3 + 2]! > 0 ? 1 : 2) : 0));
    });
    add(() => toyPiece(shapes.mark(), () => PIECE.mark));
    add(() => toyPiece(shapes.arrow(), () => PIECE.arrow));
    add(() => {
      const star = toyPiece(shapes.star(), () => 0);
      const n = star.at.length / 3;
      const many = <T extends Float32Array | Int8Array | Uint8Array>(a: T): T => {
        const out = new (a.constructor as new (n: number) => T)(a.length * STARS);
        for (let k = 0; k < STARS; k++) out.set(a as never, k * a.length);
        return out;
      };
      return {
        ...{ at: many(star.at), way: many(star.way), colour: many(star.colour) },
        joint: (i) => PIECE.stars + Math.floor(i / n),
      };
    });
    making.do(() => {
      if (this.gone) return;
      const g = together(all);
      let from = 0;
      this.cars = all.slice(0, CARS).map((p) => {
        const of = { from, paint: p.colour };
        from += p.at.length;
        return of;
      });
      this.fixed = this.mesh(g);
      this.painted = '';
    });
  }

  private mesh(g: BufferGeometry): Jointed<Table> {
    const { colour, depth } = materials();
    const mesh = new Jointed(g, colour, this.table);
    mesh.castShadow = true;
    mesh.customDepthMaterial = depth;
    this.group.add(mesh);
    return mesh;
  }

  /** Is all of it there (`making`)? */
  get here(): boolean {
    return !!this.fixed && !!this.own;
  }

  /** Whose car is which colour (#rrggbb), and the hats they came in. */
  dress(cars: readonly string[], hats: readonly Hat[]): void {
    const wears = JSON.stringify(hats);
    if (wears !== this.wears) {
      this.wears = wears;
      making.do(() => {
        if (this.gone || this.wears !== wears) return;
        const g = together(hats.map((h, i) => hatPiece(h, PIECE.hats + i)));
        if (this.own) {
          this.own.geometry.dispose();
          this.own.geometry = g;
        } else this.own = this.mesh(g);
      });
    }
    const paint = cars.join();
    if (paint === this.painted || !this.fixed) return;
    this.painted = paint;
    const { color } = this.fixed.geometry.attributes;
    const to = color!.array as Uint8Array;
    const was = new Color(SKINNED);
    const [r, g, b] = [was.r, was.g, was.b].map((v) => Math.round(v * 255));
    this.cars.forEach(({ from, paint: p }, i) => {
      const c = new Color(cars[i]);
      const [x, y, z] = [c.r, c.g, c.b].map((v) => Math.round(v * 255)) as [number, number, number];
      for (let k = 0; k < p.length; k += 3) {
        const is = p[k] === r && p[k + 1] === g && p[k + 2] === b;
        to[from + k] = is ? x : p[k]!;
        to[from + k + 1] = is ? y : p[k + 1]!;
        to[from + k + 2] = is ? z : p[k + 2]!;
      }
    });
    color!.needsUpdate = true;
  }

  /** One of them is here now; null: nowhere. */
  put(i: number, m: Matrix4 | null): void {
    this.table.set(i, m ?? NOWHERE);
  }

  /** Before every picture: in the park's own lamps after dark, as whoever drives is. */
  lights(): void {
    const { colour, lit } = materials();
    const on = byLamps.value * GLOW > 0;
    for (const m of [this.fixed, this.own]) if (m) m.material = on ? lit : colour;
  }

  /** What it is made of (tests, and what a picture costs). */
  get triangles(): number {
    return [this.fixed, this.own].reduce((n, m) => n + (m?.geometry.attributes.position!.count ?? 0) / 3, 0);
  }

  dispose(): void {
    this.gone = true;
    for (const m of [this.fixed, this.own]) m?.geometry.dispose();
    this.table.boneTexture.dispose();
    this.group.removeFromParent();
  }
}
/** The colour of `SKIN`. */
const SKINNED = '#e8432e';

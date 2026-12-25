import { cos, rad, sin, smoothed, type Tris, type V3 } from './shapes';
import type { RoomSound } from './sounds';

/**
 * Gathers a room: its triangles with their colours, what moves in it and how, its lamps, what answers a tap, where
 * people sit and stand, and what can't be walked through. Everything is in the room's own metres (its middle at 0,
 * the street at −z, as the building kit has it), and plain data from end to end.
 */

/** How something moves. Its place is where it was made; it turns about its `at`. */
export type Motion =
  /** Round and round: turns a second. */
  | { k: 'spin'; axis: V3; at: V3; rate: number }
  /** To and fro by `by` radians, once every `every` seconds. */
  | { k: 'swing'; axis: V3; at: V3; by: number; every: number; phase?: number }
  /** Up and down (or along `way`), once every `every` seconds. */
  | { k: 'bob'; way: V3; every: number; phase?: number }
  /** Along `way`, and there from the start again: a thing on a belt. `phase` 0 to 1: how far along it begins. */
  | { k: 'ride'; way: V3; every: number; phase: number }
  /** Smaller and larger about its foot, never quite the same: a flame, a puff of steam (`rise`: it goes up as it does). */
  | { k: 'flicker'; at: V3; by: number; rate: number; rise?: number }
  /** A hand of a clock that tells the city's time. */
  | { k: 'hand'; axis: V3; at: V3; of: 'hour' | 'minute' }
  /** Opened by a tap: turned (`by` radians about `axis`), or shifted along `way`, while its toy is on. */
  | { k: 'open'; axis?: V3; at?: V3; by?: number; way?: V3; time?: number }
  /** A wall, which folds down to its foot; or what hangs on it (`hung`: over which spot), which goes with it. */
  | { k: 'wall'; wall: number; hung?: [number, number] }
  /** Stands as it is: only what glows in it changes. */
  | { k: 'still' };

export interface Mover {
  m: Motion;
  /** The mover it is part of (a hand of a clock on a wall), or -1. */
  on: number;
  /** The toy that sets it going, or -1: always. */
  toy: number;
  /** It moves only while its toy is on, or (`false`) whatever it is. */
  waits: boolean;
}

export interface Part {
  /** A pot, or a colour, with `+` or `-` for lighter or darker. */
  c: string;
  /** Triangles where they stand, nine numbers each, and a normal for each corner. */
  t: Tris;
  n: Float32Array;
  /** 0 matt (cloth, paper, wood) to 1 (china, plastic, polish). */
  gloss: number;
  /** How much of its colour it gives off by itself, 0 to 1, while its toy is on. */
  glow: number;
  /** Glass: seen through. */
  clear: boolean;
  mover: number;
  /** Throws a shadow (not a wall, a rug or a flame). */
  casts: boolean;
  /** Which of the recipe's pieces it is of, −1 for the walls and the floor. */
  of: number;
}

export interface Lamp {
  at: V3;
  c: string;
  power: number;
  /** How far its light goes (m). */
  reach: number;
  toy: number;
}

/** What a tap on something does. */
export interface Toy {
  id: string;
  /** What it is, in the words a finger's tap is answered with ("the kettle"). */
  name: string;
  /** Stays on or off when tapped; or goes for `secs` and stops by itself. */
  kind: 'switch' | 'once';
  secs: number;
  on: boolean;
  sound: RoomSound;
  /** What is said when it is tapped, one of these in turn. */
  says: string[];
  /** Its box, for a finger to find. */
  box: { min: V3; max: V3 };
  /** On only when it is dark, unless somebody has touched it. */
  dusk?: boolean;
  /** Goes when somebody steps on it, as well as when it is tapped: a piano's key in the floor. */
  tread?: boolean;
  /** Semitones its sound is up (or, below 0, down): a row of them plays a tune. */
  note?: number;
}

export type Pose = 'stand' | 'sit' | 'lie' | 'work' | 'serve' | 'dance' | 'float';
/** Who a place is for. */
export const PLACE_FOR = [
  'rest',
  'sleep',
  'eat',
  'cook',
  'play',
  'desk',
  'work',
  'serve',
  'shop',
  'learn',
  'teach',
  'watch',
  'baby',
] as const;
export type PlaceFor = (typeof PLACE_FOR)[number];

/** Somewhere a person can be. */
export interface Place {
  at: V3;
  /** Which way they face: degrees, 0 to the street, 90 to −x (the same way round as a piece's `turn`). */
  face: number;
  pose: Pose;
  use: PlaceFor;
  /** Which of the recipe's pieces it is at. */
  of: number;
}

/** What can't be walked through: a box turned `deg`, or a round thing, between two heights. */
export type Solid = { x: number; z: number; y0: number; y1: number; of: number } & (
  { w: number; d: number; deg: number } | { r: number }
);

/** Somewhere to stand above the room's floor: a flat plate, or (`to`) a slope that climbs to `to` along its depth. */
export interface Step {
  x: number;
  z: number;
  w: number;
  d: number;
  deg: number;
  y: number;
  /** Its height at the end away from the front. */
  to?: number;
}

export interface PartOptions {
  gloss?: number;
  glow?: number;
  clear?: boolean;
  /** Faces meeting at more than this many degrees keep their edge (50; 0: every face flat). */
  crease?: number;
  casts?: boolean;
}

/** Rotation (three columns) and shift. */
type Mat = [number, number, number, number, number, number, number, number, number, number, number, number];
const ONE: Mat = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];

function times(a: Mat, b: Mat): Mat {
  const out = new Array<number>(12) as Mat;
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 3; r++)
      out[c * 3 + r] =
        a[r]! * b[c * 3]! + a[3 + r]! * b[c * 3 + 1]! + a[6 + r]! * b[c * 3 + 2]! + (c === 3 ? a[9 + r]! : 0);
  return out;
}

export interface Where {
  at?: V3;
  /** Degrees about the upright axis: 0 faces the street (−z), 90 to −x, as a piece's eighths of a turn. */
  deg?: number;
  /** Then leant back (about its own left and right) and over (about its own front and back), in degrees. */
  lean?: number;
  tip?: number;
  flip?: boolean;
  scale?: number;
}

export class RoomMaker {
  readonly parts: Part[] = [];
  readonly movers: Mover[] = [{ m: { k: 'still' }, on: -1, toy: -1, waits: false }];
  readonly toys: Toy[] = [];
  readonly lamps: Lamp[] = [];
  readonly places: Place[] = [];
  readonly solids: Solid[] = [];
  readonly steps: Step[] = [];
  private m: Mat = ONE;
  private turn = 0;
  private flipped = false;
  private mover = 0;
  private toyNow = -1;
  /** The piece being made: its number, for the names of its toys. */
  piece = -1;
  /** How high the walls are, for what reaches the ceiling. */
  high = 3;

  /** What is made inside is moved to a place, within the place around it. */
  at(w: Where, make: () => void): void {
    const before = [this.m, this.turn, this.flipped] as const;
    const [x, y, z] = w.at ?? [0, 0, 0];
    const a = rad(w.deg ?? 0);
    const [c, s] = [cos(a), sin(a)];
    // (As the kit's `moved`: a turn takes x to x·c + z·s.)
    let m: Mat = [c, 0, -s, 0, 1, 0, s, 0, c, x, y, z];
    if (w.lean) {
      const [cl, sl] = [cos(rad(w.lean)), sin(rad(w.lean))];
      m = times(m, [1, 0, 0, 0, cl, sl, 0, -sl, cl, 0, 0, 0]);
    }
    if (w.tip) {
      const [ct, st] = [cos(rad(w.tip)), sin(rad(w.tip))];
      m = times(m, [ct, st, 0, -st, ct, 0, 0, 0, 1, 0, 0, 0]);
    }
    const k = w.scale ?? 1;
    const f = w.flip ? -1 : 1;
    if (k !== 1 || w.flip) m = times(m, [k * f, 0, 0, 0, k, 0, 0, 0, k, 0, 0, 0]);
    this.m = times(this.m, m);
    // (Seen in a mirror, a turn goes the other way.)
    this.turn += (this.flipped ? -1 : 1) * (w.deg ?? 0);
    if (w.flip) this.flipped = !this.flipped;
    make();
    [this.m, this.turn, this.flipped] = before;
  }

  /** A point of the piece's own, where it is in the room. */
  spot(p: V3): V3 {
    const m = this.m;
    return [
      m[0] * p[0] + m[3] * p[1] + m[6] * p[2] + m[9],
      m[1] * p[0] + m[4] * p[1] + m[7] * p[2] + m[10],
      m[2] * p[0] + m[5] * p[1] + m[8] * p[2] + m[11],
    ];
  }
  /** A direction of the piece's own, in the room. */
  private way(p: V3): V3 {
    const [a, o] = [this.spot(p), this.spot([0, 0, 0])];
    return [a[0] - o[0], a[1] - o[1], a[2] - o[2]];
  }
  /** Degrees the piece is turned by. */
  degrees(): number {
    return this.turn;
  }

  /** Whether it is made as seen in a mirror. */
  mirrored(): boolean {
    return this.flipped;
  }

  /** One coloured part: `make` fills in its triangles in the piece's own space. */
  part(c: string, make: (t: Tris) => void, o: PartOptions = {}): void {
    const t: Tris = [];
    make(t);
    if (!t.length) return;
    const out: Tris = new Array<number>(t.length);
    for (let i = 0; i < t.length; i += 9)
      for (let k = 0; k < 3; k++) {
        const from = i + (this.flipped && k ? 3 - k : k) * 3;
        const q = this.spot([t[from]!, t[from + 1]!, t[from + 2]!]);
        // (To a tenth of a millimetre: the same room in every browser.)
        for (let a = 0; a < 3; a++) out[i + k * 3 + a] = Math.round(q[a]! * 1e4) / 1e4;
      }
    const crease = o.crease ?? 52;
    const toy = this.toys[this.toyNow];
    if (toy)
      for (let i = 0; i < out.length; i += 3)
        for (let a = 0; a < 3; a++) {
          toy.box.min[a] = Math.min(toy.box.min[a]!, out[i + a]!);
          toy.box.max[a] = Math.max(toy.box.max[a]!, out[i + a]!);
        }
    let mover = this.mover;
    // What glows while a toy is on needs a mover of its toy's, to be told by.
    if (o.glow && this.toyNow >= 0 && this.movers[mover]!.toy !== this.toyNow)
      mover = this.addMover({ k: 'still' }, false);
    this.parts.push({
      c,
      t: out,
      n: smoothed(out, crease ? cos(rad(crease)) : 2),
      gloss: o.gloss ?? 0.15,
      glow: o.glow ?? 0,
      clear: o.clear ?? false,
      mover,
      casts: o.casts ?? !(o.glow || o.clear),
      of: this.piece,
    });
  }

  private addMover(m: Motion, waits: boolean): number {
    this.movers.push({ m, on: this.mover === 0 ? -1 : this.mover, toy: this.toyNow, waits });
    return this.movers.length - 1;
  }

  /** What is made inside moves. `waits`: only while the toy it belongs to is on. */
  move(motion: Motion, make: () => void, waits = this.toyNow >= 0): void {
    const m = { ...motion } as Motion & { at?: V3; axis?: V3; way?: V3 };
    if (m.at) m.at = this.spot(m.at);
    if (m.axis) {
      const a = this.way(m.axis);
      const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1;
      const f = this.flipped ? -1 : 1;
      m.axis = [(a[0] / l) * f, (a[1] / l) * f, (a[2] / l) * f];
    }
    if (m.way) m.way = this.way(m.way);
    const before = this.mover;
    this.mover = this.addMover(m, waits);
    make();
    this.mover = before;
  }

  /** What is made inside answers a tap. */
  toy(o: Partial<Omit<Toy, 'box' | 'id'>> & { name: string; says?: string[] }, make: () => void): void {
    const before = this.toyNow;
    this.toys.push({
      id: `${this.piece}.${this.toys.length}`,
      name: o.name,
      kind: o.kind ?? 'switch',
      secs: o.secs ?? 3,
      on: o.on ?? false,
      sound: o.sound ?? 'tap',
      says: o.says ?? [],
      box: { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] },
      ...(o.dusk ? { dusk: true } : {}),
      ...(o.tread ? { tread: true } : {}),
      ...(o.note ? { note: o.note } : {}),
    });
    this.toyNow = this.toys.length - 1;
    make();
    this.toyNow = before;
  }

  /** A light. Inside a toy, it is on while the toy is. */
  lamp(at: V3, c: string, power = 1, reach = 5): void {
    this.lamps.push({ at: this.spot(at), c, power, reach, toy: this.toyNow });
  }

  /** Somewhere for a person: `face` in the piece's own degrees (0: the way the piece faces). */
  place(at: V3, use: PlaceFor, pose: Pose = 'stand', face = 0): void {
    this.places.push({
      at: this.spot(at),
      face: this.turn + (this.flipped ? -face : face),
      pose,
      use,
      of: this.piece,
    });
  }

  /** What stops a walker: a box in the piece's own space. */
  solid(x0: number, x1: number, z0: number, z1: number, y1 = 1, y0 = 0): void {
    const [x, y, z] = this.spot([(x0 + x1) / 2, y0, (z0 + z1) / 2]);
    this.solids.push({
      x,
      z,
      w: Math.abs(x1 - x0),
      d: Math.abs(z1 - z0),
      deg: this.turn,
      y0: y,
      y1: y + y1 - y0,
      of: this.piece,
    });
  }
  /** The same, round. */
  solidRound(x: number, z: number, r: number, y1 = 1, y0 = 0): void {
    const p = this.spot([x, y0, z]);
    this.solids.push({ x: p[0], z: p[2], r, y0: p[1], y1: p[1] + y1 - y0, of: this.piece });
  }
  /** Somewhere to stand: a floor above the floor, or stairs up to `to`, away from the piece's front. */
  step(x0: number, x1: number, z0: number, z1: number, y: number, to?: number): void {
    const [x, h, z] = this.spot([(x0 + x1) / 2, y, (z0 + z1) / 2]);
    this.steps.push({
      x,
      z,
      w: Math.abs(x1 - x0),
      d: Math.abs(z1 - z0),
      deg: this.turn,
      y: h,
      ...(to === undefined ? {} : { to: h + to - y }),
    });
  }
}

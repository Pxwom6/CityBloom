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
  /** There only in its turn: it grows out of `at` when that comes and shrinks back into it (`flat`: in a blink). */
  | { k: 'show'; at: V3; flat?: boolean }
  /** A wall, which folds down to its foot; or what hangs on it (`hung`: over which spot), which goes with it. */
  | { k: 'wall'; wall: number; hung?: [number, number] }
  /** Tapped, it jumps, and lands on its foot at `at`: what every toy does that has nothing else to show. */
  | { k: 'hop'; at: V3; up: number }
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
  /** Its own turn, if it isn't simply its toy's: a number in the room's `cues`. */
  cue?: number;
}

/**
 * When something of a toy has its turn: `after` so many seconds of the toy's being on, for `lasts` seconds (or to the
 * end); `off`: the other way about, whenever that isn't so. `slow`: it takes so many seconds to get there, and back,
 * where the rest are there in a blink: a barrel, on its way across the deck.
 */
export interface Cue {
  toy: number;
  after?: number;
  lasts?: number;
  off?: boolean;
  slow?: number;
}
export type Turn = Omit<Cue, 'toy'>;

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
  /** The toy it is of, or -1; and whether it is out of a finger's way (`far`). */
  toy: number;
  far?: boolean;
}

export interface Lamp {
  at: V3;
  c: string;
  power: number;
  /** How far its light goes (m). */
  reach: number;
  toy: number;
  /** As a mover's: lit later than its toy, or while that is off. */
  cue?: number;
}

/** What a tap on something does. */
export interface Box {
  min: V3;
  max: V3;
}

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
  /** Its box, for a finger to find; and, once the room is made, the box of each thing of it that stands by itself. */
  box: Box;
  boxes: Box[];
  /** On only when it is dark, unless somebody has touched it. */
  dusk?: boolean;
  /** Goes when somebody steps on it, as well as when it is tapped: a piano's key in the floor. */
  tread?: boolean;
  /** Of one that goes when it is stepped on: where to step, if that isn't all of it (`pad`). */
  pads?: Box[];
  /** Semitones its sound is up (or, below 0, down): a row of them plays a tune. */
  note?: number;
  /** What is heard after that, while it is still on: which sound, after how many seconds, how many semitones up. */
  then?: [sound: RoomSound, after: number, note?: number][];
  /** How far the room's other lights go out while it is on: 0 not at all, 1 altogether. */
  hush?: number;
  /**
   * How far the whole room leans, as a ship's does (radians), and for how many seconds of its being on: the picture's
   * right-hand side goes down.
   */
  roll?: { by: number; lasts: number };
  /** One of two that come to something together (`pair`): the other's number, and what is heard and said when both are on. */
  pair?: Pair & { with: number };
}

/** What two things come to while both of them are on. */
export interface Pair {
  then?: [sound: RoomSound, after: number, note?: number][];
  says: string[];
}

export type Pose = 'stand' | 'sit' | 'lie' | 'work' | 'serve' | 'dance' | 'float' | 'doze';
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
  /** It is of its toy, but no place to put a finger: a cork by the far wall. */
  far?: boolean;
  /** It is what has to be stepped on of a toy that is more than that: the pedal, not the hill it sends up. */
  pad?: boolean;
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

/** The least (m) that something must move for it to be noticed. */
const SEEN = 0.11;
/** The least (m², all the way round) that must light up for the same: more than the glint in somebody's eye. */
const SHINES = 0.03;
function areaOf(t: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < t.length; i += 9) {
    const [x, y, z] = [t[i]!, t[i + 1]!, t[i + 2]!];
    const [a, b, c] = [t[i + 3]! - x, t[i + 4]! - y, t[i + 5]! - z];
    const [d, e, f] = [t[i + 6]! - x, t[i + 7]! - y, t[i + 8]! - z];
    const [p, q, r] = [b * f - c * e, c * d - a * f, a * e - b * d];
    sum += Math.sqrt(p * p + q * q + r * r) / 2;
  }
  return sum;
}
/** How large what is made of these triangles is, along its longest side. */
function sizeOf(t: Tris): number {
  const [lo, hi] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  for (let i = 0; i < t.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3]!, t[i]!);
    hi[i % 3] = Math.max(hi[i % 3]!, t[i]!);
  }
  return Math.max(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!);
}

export class RoomMaker {
  readonly parts: Part[] = [];
  readonly movers: Mover[] = [{ m: { k: 'still' }, on: -1, toy: -1, waits: false }];
  readonly toys: Toy[] = [];
  readonly cues: Cue[] = [];
  readonly lamps: Lamp[] = [];
  readonly places: Place[] = [];
  readonly solids: Solid[] = [];
  readonly steps: Step[] = [];
  private m: Mat = ONE;
  private turn = 0;
  private flipped = false;
  private mover = 0;
  private toyNow = -1;
  private cueNow: number | undefined;
  private afar = false;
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
    // (As `spot` does it, without a list made for each of a room's seventy thousand corners.)
    const m = this.m;
    for (let i = 0; i < t.length; i += 9)
      for (let k = 0; k < 3; k++) {
        const from = i + (this.flipped && k ? 3 - k : k) * 3;
        const [x, y, z] = [t[from]!, t[from + 1]!, t[from + 2]!];
        // (To a tenth of a millimetre: the same room in every browser.)
        for (let a = 0; a < 3; a++)
          out[i + k * 3 + a] =
            Math.round((m[a]! * x + m[3 + a]! * y + m[6 + a]! * z + m[9 + a]!) * 1e4) / 1e4;
      }
    const crease = o.crease ?? 52;
    const toy = this.toys[this.toyNow];
    const far = !!o.far || this.afar;
    if (toy && !far)
      for (let a = 0; a < 3; a++) {
        let [lo, hi] = [toy.box.min[a]!, toy.box.max[a]!];
        for (let i = a; i < out.length; i += 3) {
          const v = out[i]!;
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
        [toy.box.min[a], toy.box.max[a]] = [lo, hi];
      }
    if (toy && o.pad) {
      const of = (a: number) => {
        const q = [Infinity, -Infinity] as [number, number];
        for (let i = a; i < out.length; i += 3)
          [q[0], q[1]] = [Math.min(q[0], out[i]!), Math.max(q[1], out[i]!)];
        return q;
      };
      const [x, y, z] = [of(0), of(1), of(2)];
      (toy.pads ??= []).push({ min: [x[0], y[0], z[0]], max: [x[1], y[1], z[1]] });
    }
    let mover = this.mover;
    // What glows while a toy is on needs a mover of its toy's, to be told by.
    const of = this.movers[mover]!;
    if (o.glow && this.toyNow >= 0 && (of.toy !== this.toyNow || of.cue !== this.cueNow || of.m.k === 'hop'))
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
      toy: this.toyNow,
      ...(far ? { far } : {}),
    });
  }

  private addMover(m: Motion, waits: boolean): number {
    this.movers.push({
      ...{ m, on: this.mover === 0 ? -1 : this.mover, toy: this.toyNow, waits },
      ...(this.cueNow === undefined ? {} : { cue: this.cueNow }),
    });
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

  /**
   * What is made inside is seen only on its way: `after` so many seconds of its toy it sets off along `way`, `up` in
   * an arch between if it is thrown, and is gone when it gets there, `lasts` seconds later.
   */
  passes(way: V3, make: () => void, turn: { after?: number; lasts: number; up?: number }): void {
    const { up, ...when } = turn;
    this.cue(when, () =>
      this.move({ k: 'show', at: [0, 0, 0], flat: true }, () =>
        this.move({ k: 'ride', way, every: when.lasts, phase: 0 }, () =>
          up ? this.move({ k: 'bob', way: [0, up, 0], every: when.lasts }, make) : make(),
        ),
      ),
    );
  }

  /** What is made inside answers a tap. (Its number: for `of` and `pair`.) */
  toy(
    o: Partial<Omit<Toy, 'box' | 'boxes' | 'id' | 'pair'>> & { name: string; says?: string[] },
    make: () => void,
  ): number {
    const before = [this.toyNow, this.cueNow] as const;
    this.toys.push({
      id: `${this.piece}.${this.toys.length}`,
      name: o.name,
      kind: o.kind ?? 'switch',
      secs: o.secs ?? 3,
      on: o.on ?? false,
      sound: o.sound ?? 'tap',
      says: o.says ?? [],
      box: { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] },
      boxes: [],
      ...(o.dusk ? { dusk: true } : {}),
      ...(o.tread ? { tread: true } : {}),
      ...(o.note ? { note: o.note } : {}),
      ...(o.then ? { then: o.then } : {}),
      ...(o.hush ? { hush: o.hush } : {}),
      ...(o.roll ? { roll: o.roll } : {}),
    });
    const mine = (this.toyNow = this.toys.length - 1);
    this.cueNow = undefined;
    const [mover, lamp, part] = [this.mover, this.lamps.length, this.parts.length];
    const hop = (this.mover = this.addMover({ k: 'hop', at: [0, 0, 0], up: 0.05 }, true));
    make();
    this.mover = mover;
    [this.toyNow, this.cueNow] = before;
    const { min, max } = this.toys[mine]!.box;
    // (A shiver of a few centimetres is no answer to a finger on a phone: whatever has no more to show jumps as well.)
    const reach = this.parts
      .slice(part)
      .reduce((s, p) => (p.toy === mine && p.mover > hop ? Math.max(s, sizeOf(p.t)) : s), 0);
    const seen = (m: Motion) => {
      const way = 'way' in m && m.way ? Math.abs(m.way[0]) + Math.abs(m.way[1]) + Math.abs(m.way[2]) : 0;
      if (m.k === 'swing' || (m.k === 'open' && m.axis)) return Math.abs(m.by ?? 1.5) * reach * 0.6 >= SEEN;
      if (m.k === 'bob' || m.k === 'open') return way >= SEEN;
      // (A button turning on the spot is a button.)
      if (m.k === 'spin' || m.k === 'show') return reach >= SEEN * 1.5;
      if (m.k === 'flicker') return m.rise ? reach >= SEEN * 2 : m.by * reach >= SEEN || m.by >= 0.3;
      return m.k !== 'still';
    };
    const shows = (m: Mover) =>
      m.toy === mine && (m.waits || m.m.k === 'open' || m.cue !== undefined) && seen(m.m);
    if (
      min[0] < Infinity &&
      !this.movers.slice(hop + 1).some(shows) &&
      !this.lamps.slice(lamp).some((l) => l.toy === mine) &&
      this.parts.slice(part).reduce((s, p) => (p.toy === mine && p.glow >= 0.3 ? s + areaOf(p.t) : s), 0) <
        SHINES
    ) {
      const at: V3 = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
      this.movers[hop]!.m = { k: 'hop', at, up: Math.min(0.26, 0.14 + (max[1] - min[1]) * 0.1) };
      return mine;
    }
    // (It has something of its own to show: as if there had never been a hop.)
    this.movers.splice(hop, 1);
    const less = (i: number) => (i === hop ? mover : i > hop ? i - 1 : i);
    for (const m of this.movers.slice(hop))
      if (m.on >= hop) m.on = m.on === hop && mover === 0 ? -1 : less(m.on);
    for (const p of this.parts.slice(part)) p.mover = less(p.mover);
    return mine;
  }

  /** What is made inside goes with a toy that is made already; a place to put a finger as well only if it is `near`. */
  of(toy: number, make: () => void, near = false): void {
    const before = [this.toyNow, this.cueNow, this.afar] as const;
    [this.toyNow, this.cueNow, this.afar] = [toy, undefined, !near];
    make();
    [this.toyNow, this.cueNow, this.afar] = before;
  }

  /**
   * Two toys that come to something together. What is made inside is there only while both are on, `after` so many
   * seconds of the one set going last; `says` and `then` are said and heard when the second of them is.
   */
  pair(a: number, b: number, o: Pair & { at?: V3; after?: number }, make?: () => void): void {
    const { at, after, ...pair } = o;
    this.toys[a]!.pair = { ...pair, with: b };
    this.toys[b]!.pair = { ...pair, with: a };
    if (!make) return;
    const how = { flat: !at, ...(after ? { after } : {}) };
    this.of(a, () =>
      this.appear(at ?? [0, 0, 0], () => this.of(b, () => this.appear(at ?? [0, 0, 0], make, how)), how),
    );
  }

  /**
   * What is made inside has a turn of its own while its toy is on: it moves, glows and lights up `after` so many
   * seconds, or for as long as it `lasts`; or (`off`) only while the toy isn't on. (One turn inside another is the
   * inner one's; outside a toy there is nothing to wait for.)
   */
  cue(turn: Turn, make: () => void): void {
    if (this.toyNow < 0) return make();
    const before = this.cueNow;
    this.cueNow = this.cues.length;
    this.cues.push({ toy: this.toyNow, ...turn });
    make();
    this.cueNow = before;
  }
  /** What is made inside isn't there until its toy is on (or until its turn): it grows out of `at`. */
  appear(at: V3, make: () => void, turn: Omit<Turn, 'off'> & { flat?: boolean } = {}): void {
    const { flat, ...when } = turn;
    this.cue(when, () => this.move({ k: 'show', at, ...(flat ? { flat } : {}) }, make));
  }
  /** What is made inside is there until its toy is on (or until its turn), and is gone while that lasts, into `at`. */
  vanish(at: V3, make: () => void, turn: Omit<Turn, 'off'> & { flat?: boolean } = {}): void {
    const { flat, ...when } = turn;
    this.cue({ ...when, off: true }, () => this.move({ k: 'show', at, ...(flat ? { flat } : {}) }, make));
  }
  /** What is made inside is of its toy, but no place for a finger: the cork that lands across the room. */
  far(make: () => void): void {
    const before = this.afar;
    this.afar = true;
    make();
    this.afar = before;
  }

  /** A light. Inside a toy, it is on while the toy is; in a turn of its own (`cue`), when that comes. */
  lamp(at: V3, c: string, power = 1, reach = 5): void {
    this.lamps.push({
      ...{ at: this.spot(at), c, power, reach, toy: this.toyNow },
      ...(this.cueNow === undefined ? {} : { cue: this.cueNow }),
    });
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

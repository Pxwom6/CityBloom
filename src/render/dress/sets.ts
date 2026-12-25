import { Color } from 'three';
import type { DressId } from '../../data/dress';
import type { BakedModel } from '../../models/baked';
import { hypot } from '../../models/maths';
import type { ModelData } from '../assets/builder';
import { DROP_STEP, hooksOf, larger, type Door, type Hooks, type Line, type Sill, type Spot } from './hooks';
import { codeOf, KIND, paletteOf, simpler } from './afar';
import {
  bale,
  bat,
  bloom,
  cord,
  firTree,
  flowerBox,
  gem,
  GEM_LONG,
  ghost,
  INK,
  lantern,
  LANTERN_LONG,
  parasol,
  peak,
  pennant,
  pool,
  pumpkin,
  ridgeCord,
  snowman,
  Trim,
  turned,
  web,
  wreath,
  type Place,
} from './pieces';

/**
 * What each set puts where (docs/plans/dress-up.md). A building is dressed by its design's places (`hooksOf`) and its
 * look: which strings, in which colours, whether there is a snowman. So neighbours differ, and everybody sees the
 * same. Close up it is all there, as faces in the city's blocks; from further off a few records stand for it
 * (`afar.ts`): where its strings run, and what stands in its yard.
 */

/** What a building is used for, which decides what suits it. */
export type DressedUse = 'homes' | 'shops' | 'offices' | 'works';
/** One of a design's copies on a lot, where it stands (`handmade.ts`). */
export interface Standing {
  x: number;
  z: number;
  mirror: boolean;
  joinPos: boolean;
  joinNeg: boolean;
}

const C = (list: string[]) => list.map((h) => new Color(h));
/** How bright a bulb is after dark, in its own colour (a lit window is 0.6 to 1; 2 is the most there is). */
const BULB = 0.7;
/** … and a paper lantern, which is much larger: warm, not white. */
const PAPER_GLOW = 0.55;
const BULBS = [
  C(['#ff2a1c', '#ffb400', '#12c84a', '#1f7dff', '#ff3d9a']),
  C(['#ffb648', '#ffa62e']),
  C(['#ff2a1c', '#ffe3b8']),
  C(['#7fd0ff', '#ffffff', '#2f95ff']),
  C(['#12c84a', '#ff2a1c', '#ffb400']),
];
const FLOWERS = [
  C(['#ff86b6', '#ffffff', '#ff86b6', '#ffd23f']),
  C(['#f2528f', '#ffc4dc']),
  C(['#b98bea', '#ffffff', '#ff9ec4']),
  C(['#ffa62e', '#ffffff', '#ff6f93']),
];
const PENNANTS = [
  C(['#e8463c', '#ffffff', '#2f86dd', '#ffcb2e']),
  C(['#ffcb2e', '#29b6a4', '#ff7a59', '#ffffff']),
  C(['#2f86dd', '#ffffff', '#ffcb2e', '#ef6aa8']),
  C(['#ef5b3f', '#ffd23f', '#3aa95c', '#ffffff', '#3f8fe0']),
];
const PAPER = [
  C(['#ff3a14', '#ffa414', '#ff3a14', '#ffc81e']),
  C(['#ffa414', '#ff5f14']),
  C(['#ff3a14', '#ffa414', '#58b52e', '#ffa414']),
];
const SPOOK = C(['#ff7a0a', '#9a4dff', '#ff7a0a', '#4fd63a']);
/** What stands in yards, as it is seen from afar. */
const [SNOW, FIR, GOLD] = [[INK.snow], [INK.fir, INK.firLight], [INK.gold]];
const [PUMPKIN, WATER, HAY] = [[INK.pumpkin], [INK.water], [INK.hay]];

/** The most one copy of a design may be hung with, close up (triangles): a street has dozens. */
export const DRESS_MOST = 330;

/** A design's places as one of its copies on the lot has them. */
function placed(h: Hooks, c: Standing, w: number): Hooks {
  const f = c.mirror ? -1 : 1;
  const move = <T extends { x: number; z: number }>(p: T): T => ({ ...p, x: p.x * f + c.x, z: p.z + c.z });
  const way = <T extends { x: number; z: number; nx: number }>(p: T): T => ({ ...move(p), nx: p.nx * f });
  /** Does the next copy in the row stand against this side? */
  const joined = (x: number, ox: number) =>
    (c.joinPos && ox > 0.3 && x > w / 2 - 0.6) || (c.joinNeg && ox < -0.3 && x < -w / 2 + 0.6);
  return {
    lines: h.lines
      .filter((l) => !l.out.some((o, i) => i % 2 === 0 && joined(l.at[(i / 2) * 3]! * f, o * f)))
      .map((l) => ({
        ...l,
        at: l.at.map((v, i) => (i % 3 === 0 ? v * f + c.x : i % 3 === 2 ? v + c.z : v)),
        out: l.out.map((v, i) => (i % 2 === 0 ? v * f : v)),
      })),
    doors: h.doors.map((d) => ({
      ...way(d),
      over: d.over.map((v, i) => (i % 3 === 0 ? v * f + c.x : i % 3 === 2 ? v + c.z : v)),
      beside: (f < 0 ? [...d.beside].reverse() : d.beside).map((s) => s && move(s)),
    })),
    sills: h.sills.filter((s) => !joined(s.x * f, s.nx * f)).map(way),
    yard: h.yard.map(move),
  };
}

/** A steady throw of the dice: 0 to 1. */
function dice(seed: number): () => number {
  let n = seed | 0;
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let h = Math.imul(n ^ (n >>> 15), 1 | n);
    h = (h + Math.imul(h ^ (h >>> 7), 61 | h)) ^ h;
    return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
  };
}
const seedOf = (id: string, look: number): number => {
  let h = 17 + look * 7919;
  for (const ch of id) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  return h;
};

/** How long each stretch of a line is. */
const stretches = (l: Line): number[] =>
  Array.from({ length: l.out.length / 2 }, (_, k) =>
    hypot(
      l.at[k * 3 + 3]! - l.at[k * 3]!,
      l.at[k * 3 + 4]! - l.at[k * 3 + 1]!,
      l.at[k * 3 + 5]! - l.at[k * 3 + 2]!,
    ),
  );

/** A point so many metres along a line, and the way out there. */
type Along = readonly [x: number, y: number, z: number, ox: number, oz: number];
function spot(l: Line, parts: number[], at: number): Along {
  let [k, from] = [0, 0];
  while (at > from + parts[k]! && k + 1 < parts.length) from += parts[k++]!;
  const f = parts[k]! > 0 ? Math.min(1, (at - from) / parts[k]!) : 0;
  const p = (c: number) => l.at[k * 3 + c]! + (l.at[k * 3 + 3 + c]! - l.at[k * 3 + c]!) * f;
  return [p(0), p(1), p(2), l.out[k * 2]!, l.out[k * 2 + 1]!];
}

/** Each place along a line, a step apart, its ends alike: where, the way out, and how far along. */
function along(
  l: Line,
  step: number,
  /**
   * … how far down it is clear there, `half` a thing's width to either side of it, and the points so far along the
   * line to its left and right.
   */
  each: (p: Along, i: number, down: number, ends: () => [Along, Along]) => void,
  half = 0,
): void {
  const n = Math.max(1, Math.round(l.length / step));
  const parts = stretches(l);
  const last = l.drop.length - 1;
  for (let i = 0; i < n; i++) {
    const at = (l.length / n) * (i + 0.5);
    let down = Infinity;
    for (let d = Math.floor((at - half) / DROP_STEP); d <= Math.ceil((at + half) / DROP_STEP); d++)
      down = Math.min(down, l.drop[Math.min(last, Math.max(0, d))] ?? Infinity);
    each(spot(l, parts, at), i, down, () => [spot(l, parts, at - half), spot(l, parts, at + half)]);
  }
}

/** The first lines of a building, the best, until there are so many metres of them (the last may run over). */
function some(lines: readonly Line[], most: number, want: (l: Line) => boolean = () => true): Line[] {
  const out: Line[] = [];
  let left = most;
  for (const l of lines) {
    if (left < 3) break;
    if (!want(l)) continue;
    out.push(l);
    left -= l.length;
  }
  return out;
}

/**
 * The strings of a set, so many metres of them: a third along the ridges, where there are any. A player looks down on
 * the town, and what hangs under the eaves on a roof's far side can't be seen from there.
 */
function strung(lines: readonly Line[], most: number): Line[] {
  const ridges = some(lines, most / 3, (l) => l.kind === 'ridge');
  const left = most - ridges.reduce((d, l) => d + l.length, 0);
  return [...some(lines, Math.max(left, most / 3), (l) => l.kind === 'eave'), ...ridges];
}

/** The cord a string hangs on: straight as long as it runs along one wall and bends no more than a hand's width. */
function wire(t: Trim, l: Line, col: Color, w = 0.05): void {
  const { at, out } = l;
  for (let k = 0, to; k * 2 < out.length; k = to) {
    const [ox, oz] = [out[k * 2]!, out[k * 2 + 1]!];
    for (to = k + 1; out[to * 2] === ox && out[to * 2 + 1] === oz; to++);
    const run = simpler(at.slice(k * 3, to * 3 + 3), 0.06);
    for (let i = 0; i + 5 < run.length; i += 3) {
      const [a, b] = [run.slice(i, i + 3), run.slice(i + 3, i + 6)];
      if (l.kind === 'ridge') {
        a[1]! += 0.03;
        b[1]! += 0.03;
        // (Lying down it is seen whole; and a wide one would stand off the roof's slopes.)
        ridgeCord(t, a, b, col, w * 0.6);
      } else {
        const off = (p: number[]) => [p[0]! + ox * 0.03, p[1]! - 0.01, p[2]! + oz * 0.03];
        cord(t, off(a), off(b), ox, oz, col, w);
      }
    }
  }
}

/** What dressing one copy has to go on. */
interface Job {
  t: Trim;
  h: Hooks;
  use: DressedUse;
  /** Its lot's own metres of string, for its size. */
  string: number;
  /** How much larger things are on a building seen from further off. */
  big: (y: number) => number;
  look: number;
  r: () => number;
  /** What stands in its yard, for whoever sees it from afar. */
  marks: Mark[];
}
/** Something in a yard as it is seen from afar: round, so high up and half so wide, lying `flat` or not. */
interface Mark {
  at: Spot;
  y: number;
  r: number;
  cols: readonly Color[];
  flat?: boolean;
  glow?: number;
}

/** The most things on a building's strings together (a tower's stand further apart). */
const STRUNG = 42;
/** How far apart things are along a building's lines: `step`, or further where there would be too many. */
const spread = (lines: readonly Line[], step: number): number =>
  Math.max(step, lines.reduce((d, l) => d + l.length, 0) / STRUNG);
/** Less room than this, of what a thing would like, and it isn't hung there. */
const TIGHT = 0.5;

/** Bulbs, flowers or berries along its lines. */
function strings(
  j: Job,
  lines: readonly Line[],
  cols: readonly Color[],
  glow: number,
  step: number,
  size: number,
): void {
  const least = spread(lines, step);
  for (const l of lines) {
    const k = j.big(l.at[1]!);
    along(l, Math.max(least, step * k), ([x, y, z, ox, oz], i, down) => {
      const col = cols[i % cols.length]!;
      if (l.kind === 'ridge') return peak(j.t, x, y - 0.16 * size * k, z, 0.8 * size * k, col, glow);
      const fit = Math.min(1, down / (GEM_LONG * size * k));
      if (fit > TIGHT)
        gem(
          j.t,
          { x: x + ox * 0.045, y: y - 0.01, z: z + oz * 0.045, nx: ox, nz: oz },
          size * k * fit,
          col,
          glow,
        );
    });
  }
}

/** A flag or a lantern on a ridge: its foot a little way into the roof, so that it doesn't stand on its edge. */
const upright = (t: Trim, x: number, y: number, z: number, k: number, col: Color, glow?: number): void =>
  peak(t, x, y - Math.min(0.065, 0.05 * k), z, Math.min(0.32, 0.24 * k), col, glow);

/** The door people come in by, if it is one a person could knock on. */
const knocker = (h: Hooks): Door | undefined => h.doors.find((d) => d.w <= 2.6);
/** … and something can hang on. */
const bare = (d: Door | undefined): d is Door & { proud: number } => !!d && d.proud !== null;
const besides = (d: Door | undefined): Spot[] => (d ? d.beside.filter((s): s is Spot => !!s) : []);
/** Something that stands at a spot and looks at the street, a little to one side. */
const standing = (s: Spot, turn = 0): Place =>
  turned({ x: s.x, y: s.y, z: s.z, nx: 0, nz: -1 }, Math.sqrt(1 - turn * turn), turn);
const onDoor = (d: Door & { proud: number }, up: number): Place => ({
  x: d.x + d.nx * (d.proud + 0.02),
  y: d.y + up,
  z: d.z + d.nz * (d.proud + 0.02),
  nx: d.nx,
  nz: d.nz,
});

const SETS: Record<DressId, (j: Job) => void> = {
  winter(j) {
    const { t, h, use, look, r } = j;
    const cols = BULBS[look % BULBS.length]!;
    const lines = strung(h.lines, j.string * AFAR.winter.share);
    for (const l of lines) wire(t, l, INK.wire);
    strings(j, lines, cols, BULB, 0.95, 0.21);
    const door = knocker(h);
    if (bare(door)) wreath(t, onDoor(door, Math.min(door.h * 0.68, 1.75)), Math.min(0.42, door.w * 0.4));
    const by = besides(door);
    const lawn = h.yard.filter((s) => s.lawn);
    if (use === 'homes' && lawn.length && r() < 0.45) {
      snowman(t, standing(lawn[0]!, (r() - 0.5) * 0.7));
      j.marks.push({ at: lawn[0]!, y: 0.8, r: 0.75, cols: SNOW });
    } else if (lawn.length && r() < 0.4) {
      const tall = 1.7 + Math.min(1.6, lawn[0]!.r);
      firTree(t, standing(lawn[0]!), tall, cols, BULB);
      j.marks.push({ at: lawn[0]!, y: 0.45 * tall, r: 0.42 * tall, cols: FIR });
      // (Its lights together, and the star.)
      j.marks.push({ at: lawn[0]!, y: 0.85 * tall, r: 0.13 * tall, cols: GOLD, glow: 1 });
    } else
      for (const s of by.slice(0, use === 'homes' ? 1 : 2))
        firTree(t, standing(s), use === 'homes' ? 1.3 : 1.7, cols, BULB);
  },

  spooky(j) {
    const { t, h, use, look, r } = j;
    const lines = strung(h.lines, j.string * AFAR.spooky.share);
    // Paper ghosts and bats in turn along the lowest eave, and coloured bulbs along the rest.
    const low = lines
      .filter((l) => l.kind === 'eave')
      .sort((a, b) => a.at[1]! - b.at[1]! || a.at[0]! - b.at[0]!)[0];
    for (const l of lines) {
      wire(t, l, INK.bat);
      if (l !== low) {
        strings(j, [l], SPOOK, BULB, 1.1, 0.19);
        continue;
      }
      const k = j.big(l.at[1]!);
      along(
        l,
        Math.max(1.7 * k, l.length / 7),
        ([x, y, z, ox, oz], i, down) => {
          const flies = (i + look) % 2 === 1;
          const fit = Math.min(1, down / ((flies ? 0.42 : 0.82) * k));
          if (fit <= TIGHT) return;
          const f: Place = { x: x + ox * 0.02, y: y - 0.02, z: z + oz * 0.02, nx: ox, nz: oz, k: k * fit };
          if (flies) bat(t, { ...f, y: f.y - 0.17 * f.k! }, 0.85);
          else ghost(t, f, 0.75);
        },
        0.3 * k,
      );
    }
    const door = knocker(h);
    const by = besides(door);
    by.forEach((s, i) => {
      pumpkin(t, standing(s, i ? -0.3 : 0.3), Math.min(0.38, s.r * 0.8), true);
    });
    if (bare(door))
      web(
        t,
        {
          ...onDoor(door, door.h),
          x: door.x + door.nz * (door.w / 2) * 0.96 + door.nx * (door.proud + 0.02),
          z: door.z - door.nx * (door.w / 2) * 0.96 + door.nz * (door.proud + 0.02),
        },
        Math.min(0.75, door.w * 0.6),
        1,
      );
    const yard = h.yard.filter((s) => s.lawn);
    if (use === 'homes' && yard.length && r() < 0.5) {
      const size = Math.min(0.75, yard[0]!.r * 0.7);
      pumpkin(t, standing(yard[0]!, 0.2), size, true);
      j.marks.push({ at: yard[0]!, y: 0.7 * size, r: 1.1 * size, cols: PUMPKIN, glow: 0.7 });
    }
  },

  blossom(j) {
    const { t, h, use, look, r } = j;
    const cols = FLOWERS[look % FLOWERS.length]!;
    const lines = strung(h.lines, j.string * AFAR.blossom.share);
    for (const l of lines) wire(t, l, INK.leaf, 0.1);
    strings(
      j,
      lines,
      cols.flatMap((c) => [c, INK.leaf]),
      0,
      0.42,
      0.22,
    );
    const boxes = use === 'homes' ? 4 : 5;
    for (const s of h.sills.slice(0, boxes)) box(t, s, cols);
    const door = knocker(h);
    if (door) {
      const { over, nx, nz } = door;
      for (let i = 0; i < over.length; i += 3) {
        const col = i % 2 ? INK.leaf : cols[(i / 6) % cols.length]!;
        gem(t, { x: over[i]!, y: over[i + 1]! + 0.14, z: over[i + 2]!, nx, nz }, 0.17, col);
      }
      for (const s of besides(door)) tub(t, standing(s), cols, 0.32);
    }
    if (use === 'homes' && h.yard.length && r() < 0.5) {
      tub(t, standing(h.yard[0]!), cols, 0.5);
      j.marks.push({ at: h.yard[0]!, y: 0.6, r: 0.75, cols });
    }
  },

  fete(j) {
    const { t, h, use, look, r } = j;
    const cols = PENNANTS[look % PENNANTS.length]!;
    const lines = strung(h.lines, j.string * AFAR.fete.share);
    const least = spread(lines, 0.62);
    for (const l of lines) {
      wire(t, l, INK.cord, 0.06);
      const k = j.big(l.at[1]!);
      const step = Math.max(least, 0.62 * k);
      const half = 0.39 * step;
      along(
        l,
        step,
        ([x, y, z, ox, oz], i, down, ends) => {
          // (On a ridge they stand up, so that they show from both its sides.)
          if (l.kind === 'ridge') return upright(t, x, y, z, k, cols[i % cols.length]!);
          const long = Math.min(0.56 * k, down);
          if (long < 0.56 * k * TIGHT) return;
          const [a, b] = ends().map(([x, y, z]) => [x + ox * 0.045, y - 0.03, z + oz * 0.045]);
          const foot = [x + ox * 0.095, y - 0.03 - long, z + oz * 0.095];
          pennant(t, a!, b!, foot, ox, oz, cols[i % cols.length]!);
        },
        half,
      );
    }
    const [a, b] = [cols[0]!, cols[1]!];
    const shade = (s: Spot) => {
      const [tall, wide] = [Math.min(2.4, 1.35 + s.r * 0.6), Math.min(1.35, s.r * 0.95 + 0.05)];
      parasol(t, standing(s), tall, wide, a, b);
      j.marks.push({ at: s, y: 0.9 * tall, r: wide, cols: [a, b], flat: true });
    };
    const spots = h.yard.filter((s) => s.r >= 0.8);
    const lawn = spots.find((s) => s.lawn);
    if (use === 'homes' && lawn && r() < 0.55) {
      const wide = Math.min(1.15, lawn.r * 0.85);
      pool(t, standing(lawn), wide, b, a);
      j.marks.push({ at: lawn, y: 0.3, r: wide, cols: [a, b], flat: true });
      j.marks.push({ at: lawn, y: 0.4, r: 0.78 * wide, cols: WATER, flat: true });
      const next = spots.find((s) => s !== lawn && s.r >= 1);
      if (next) shade(next);
    } else if (spots[0]) shade(spots[0]);
    else for (const s of besides(knocker(h))) tub(t, standing(s), cols, 0.32);
  },

  lanterns(j) {
    const { t, h, use, look, r } = j;
    const cols = PAPER[look % PAPER.length]!;
    const lines = strung(h.lines, j.string * AFAR.lanterns.share);
    const least = spread(lines, 0);
    for (const l of lines) {
      wire(t, l, INK.pumpkinDark, 0.045);
      const k = j.big(l.at[1]!);
      const r = 0.32 * k;
      along(
        l,
        Math.max(1.9 * k, (least * STRUNG) / 24),
        ([x, y, z, ox, oz], i, down) => {
          if (l.kind === 'ridge') return upright(t, x, y, z, k, cols[i % cols.length]!, PAPER_GLOW);
          const fit = Math.min(1, down / (LANTERN_LONG * r));
          if (fit > TIGHT)
            lantern(
              t,
              { x: x + ox * 0.02, y: y - 0.01, z: z + oz * 0.02, nx: ox, nz: oz },
              r * fit,
              cols[i % cols.length]!,
              PAPER_GLOW,
            );
        },
        r,
      );
    }
    const door = knocker(h);
    const by = besides(door);
    if (by[0]) bale(t, standing(by[0], 0.2), Math.min(1.1, by[0].r * 1.8));
    if (by[1]) pumpkin(t, standing(by[1], -0.2), Math.min(0.36, by[1].r * 0.8), false);
    const yard = h.yard.filter((s) => s.lawn);
    if (use === 'homes' && yard.length && r() < 0.5) {
      const wide = Math.min(1.5, yard[0]!.r * 1.3);
      bale(t, standing(yard[0]!, 0.35), wide);
      j.marks.push({ at: yard[0]!, y: 0.55 * wide, r: 0.55 * wide, cols: HAY, flat: true });
    }
  },
};

const box = (t: Trim, s: Sill, cols: readonly Color[]) =>
  flowerBox(
    t,
    { x: s.x + s.nx * 0.02, y: s.y - 0.1, z: s.z + s.nz * 0.02, nx: s.nx, nz: s.nz },
    s.w + 0.1,
    cols,
  );
/** Flowers in a tub. */
function tub(t: Trim, f: Place, cols: readonly Color[], r: number): void {
  t.thing('tub', () => {
    t.casting = true;
    bowl(t, f, r);
    t.casting = false;
    for (let i = 0; i < 5; i++) {
      const [u, v, o] = [
        [0, 1.65, 0],
        [-0.6, 1.4, 0.3],
        [0.6, 1.4, 0.3],
        [-0.1, 1.3, 0.75],
        [0.25, 1.45, -0.5],
      ][i]!;
      bloom(
        t,
        {
          ...f,
          x: f.x + r * (u! * f.nz + o! * f.nx),
          y: f.y + r * v!,
          z: f.z + r * (-u! * f.nx + o! * f.nz),
        },
        0.42 * r + 0.05,
        cols[i % cols.length]!,
      );
    }
  });
}
function bowl(t: Trim, f: Place, r: number): void {
  const n = 6;
  const p = (i: number, k: number, y: number): [number, number, number] => {
    const a = (2 * Math.PI * (i + 0.5)) / n;
    return [f.x + k * Math.cos(a), f.y + y, f.z - k * Math.sin(a)];
  };
  for (let i = 0; i < n; i++) {
    t.quad(p(i, 0.7 * r, 0), p(i + 1, 0.7 * r, 0), p(i + 1, r, 1.1 * r), p(i, r, 1.1 * r), INK.box);
    t.tri(p(i, 1.15 * r, 1.1 * r), p(i + 1, 1.15 * r, 1.1 * r), [f.x, f.y + 1.6 * r, f.z], INK.leaf);
  }
}

/**
 * A set's strings: how much of a lot's own metres it hangs up, and from afar their colours, whether they are lights
 * or flags, how bright they are after dark, half their thickness (m) and how far apart things are on them (in that).
 */
const AFAR: Record<
  DressId,
  {
    share: number;
    cols: readonly (readonly Color[])[];
    kind: number;
    glow: number;
    thick: number;
    apart: number;
    ribbon: Color;
  }
> = {
  winter: {
    share: 1,
    cols: BULBS,
    kind: KIND.lights,
    glow: 1.1,
    thick: 0.2,
    apart: 4,
    ribbon: new Color('#f6faff'),
  },
  spooky: {
    share: 0.6,
    cols: [SPOOK],
    kind: KIND.lights,
    glow: 1.2,
    thick: 0.2,
    apart: 5.5,
    ribbon: new Color('#9a4dff'),
  },
  blossom: {
    share: 0.62,
    cols: FLOWERS,
    kind: KIND.lights,
    glow: 0.6,
    thick: 0.22,
    apart: 3.8,
    ribbon: new Color('#ff8cbd'),
  },
  fete: {
    share: 1,
    cols: PENNANTS,
    kind: KIND.flags,
    glow: 0.6,
    thick: 0.28,
    apart: 2.2,
    ribbon: new Color('#f5edda'),
  },
  lanterns: {
    share: 0.8,
    cols: PAPER,
    kind: KIND.lights,
    glow: 1.2,
    thick: 0.32,
    apart: 5.9,
    ribbon: new Color('#ffc93c'),
  },
};
// (Every colour has its place in the one table from the start, whichever town is dressed first.)
for (const list of [
  ...Object.values(AFAR).flatMap((a) => a.cols.map((c) => [...c, a.ribbon])),
  SNOW,
  FIR,
  GOLD,
  PUMPKIN,
  WATER,
  HAY,
])
  paletteOf(list);

/** The most records one copy of a design has for its strings: a curly gable's many corners are smoothed over (m). */
const RUNS = 16;
const SMOOTH = [0.35, 0.8];

/** What stands for one copy's strings from afar (`afar.ts`). */
function runs(to: number[], h: Hooks, set: DressId, look: number, string: number): void {
  const { share, cols: lists, kind, glow, thick, apart, ribbon } = AFAR[set];
  const cols = lists[look % lists.length]!;
  const code = codeOf(cols, kind, glow, apart, ribbon);
  let left = RUNS;
  for (const l of strung(h.lines, string * share)) {
    const k = larger(l.at[1]!);
    const up = l.kind === 'ridge' ? 0.7 * thick * k : -0.9 * thick * k;
    // Out from the wall it hangs on, each corner the way of the stretch before it.
    const at = l.at.map((v, i) => {
      if (i % 3 === 1) return v + up;
      const o = Math.max(0, Math.floor(i / 3) - 1) * 2 + (i % 3 === 2 ? 1 : 0);
      return v + 0.1 * l.out[o]!;
    });
    let some = simpler(at, SMOOTH[0]!);
    if (some.length / 3 - 1 > Math.min(left, 6)) some = simpler(at, SMOOTH[1]!);
    for (let i = 0; i + 5 < some.length && left > 0; i += 3) {
      const [x, y, z] = [some[i]!, some[i + 1]!, some[i + 2]!];
      to.push(x, y, z, code, some[i + 3]! - x, some[i + 4]! - y, some[i + 5]! - z, thick * k);
      left--;
    }
  }
}

/**
 * What a hand-made look wears in a set: a model of its own, to be drawn with the building's close up.
 * `look`: which of its design's looks it is.
 */
export const dressing = (...of: Parameters<typeof trimmed>): ModelData => trimmed(...of).near.build();
/** … and what stands for it from further off (`afar.ts`). */
export const fromAfar = (...of: Parameters<typeof trimmed>): Float32Array => trimmed(...of).afar;

/** The same before it is a model (what the tests go over, thing by thing). */
export function trimmed(
  design: BakedModel,
  copies: readonly Standing[],
  use: DressedUse,
  set: DressId,
  look: number,
): { near: Trim; afar: Float32Array } {
  const own = hooksOf(design);
  // As much string as goes twice along its front and once down a side, more on a tower.
  const string = Math.min(40, 1.5 * design.w + 0.5 * design.d + Math.min(16, design.h * 0.25));
  const marks: Mark[] = [];
  const afar: number[] = [];
  const near = new Trim();
  copies.forEach((c, k) => {
    const h = placed(own, c, design.w);
    const n = look + k;
    runs(afar, h, set, n, string);
    SETS[set]({
      ...{ t: near, h, use, string, marks, look: n },
      big: larger,
      r: dice(seedOf(design.id, n)),
    });
  });
  for (const { at, y, r, cols, flat, glow = 0 } of marks)
    afar.push(at.x, at.y + y, at.z, codeOf(cols, flat ? KIND.flat : KIND.round, glow), 0, 0, 0, r);
  return { near, afar: Float32Array.from(afar) };
}

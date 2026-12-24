import { Color } from 'three';
import type { DressId } from '../../data/dress';
import type { BakedModel } from '../../models/baked';
import { hypot } from '../../models/maths';
import type { ModelData } from '../assets/builder';
import { hooksOf, type Door, type Hooks, type Line, type Sill, type Spot } from './hooks';
import {
  bale,
  bat,
  cord,
  firTree,
  flowerBox,
  gem,
  ghost,
  INK,
  lantern,
  parasol,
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
 * same. Three versions: close up, all of it; from afar a dot of colour every few steps along its strings; on the
 * skyline two or three points of light, and nothing of the sets that don't shine.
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
const BULBS = [
  C(['#ff2a1c', '#ffb400', '#12c84a', '#1f7dff', '#ff3d9a']),
  C(['#ffb648', '#ffa62e']),
  C(['#ff2a1c', '#ffe3b8']),
  C(['#7fd0ff', '#ffffff', '#2f95ff']),
  C(['#12c84a', '#ff2a1c', '#ffb400']),
];
const FLOWERS = [
  C(['#ff9ec4', '#ffffff', '#ffd23f']),
  C(['#f56fa1', '#ffc4dc', '#ffffff']),
  C(['#b98bea', '#ffffff', '#ff9ec4']),
  C(['#ffb347', '#ffffff', '#ff7f9c']),
];
const PENNANTS = [
  C(['#e8463c', '#ffffff', '#2f86dd', '#ffcb2e']),
  C(['#ffcb2e', '#29b6a4', '#ff7a59', '#ffffff']),
  C(['#2f86dd', '#ffffff', '#ffcb2e', '#ef6aa8']),
  C(['#ef5b3f', '#ffd23f', '#3aa95c', '#ffffff', '#3f8fe0']),
];
const PAPER = [
  C(['#ff5a3c', '#ffb02e', '#ff5a3c', '#ffd34d']),
  C(['#ffb02e', '#ff7a3c']),
  C(['#ff5a3c', '#ffb02e', '#6cc24a', '#ffb02e']),
];
const SPOOK = C(['#ff8a1f', '#a867ff', '#ff8a1f', '#6fe05a']);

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

/** Each place along a line, a step apart, its ends alike: where, the way out, and how far along. */
function along(
  l: Line,
  step: number,
  each: (x: number, y: number, z: number, ox: number, oz: number, i: number) => void,
): number {
  const n = Math.max(1, Math.round(l.length / step));
  const gap = l.length / n;
  let [k, from] = [0, 0];
  const len = (i: number) =>
    hypot(
      l.at[i * 3 + 3]! - l.at[i * 3]!,
      l.at[i * 3 + 4]! - l.at[i * 3 + 1]!,
      l.at[i * 3 + 5]! - l.at[i * 3 + 2]!,
    );
  let here = len(0);
  for (let i = 0; i < n; i++) {
    const at = gap * (i + 0.5);
    while (at > from + here && k * 2 + 2 < l.out.length) {
      from += here;
      here = len(++k);
    }
    const f = here > 0 ? (at - from) / here : 0;
    const p = (c: number) => l.at[k * 3 + c]! + (l.at[k * 3 + 3 + c]! - l.at[k * 3 + c]!) * f;
    each(p(0), p(1), p(2), l.out[k * 2]!, l.out[k * 2 + 1]!, i);
  }
  return n;
}

/** The first lines of a building, the best, until there are so many metres of them; the last cut to fit. */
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

/** The cord a string hangs on, stretch by stretch. */
function wire(t: Trim, l: Line, col: Color, w = 0.05): void {
  for (let k = 0; k * 2 < l.out.length; k++) {
    const [a, b] = [l.at.slice(k * 3, k * 3 + 3), l.at.slice(k * 3 + 3, k * 3 + 6)];
    if (l.kind === 'ridge') {
      a[1]! += 0.03;
      b[1]! += 0.03;
      ridgeCord(t, a, b, col, w);
    } else {
      const [ox, oz] = [l.out[k * 2]!, l.out[k * 2 + 1]!];
      const off = (p: number[]) => [p[0]! + ox * 0.03, p[1]! - 0.01, p[2]! + oz * 0.03];
      cord(t, off(a), off(b), ox, oz, col, w);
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
}

/** Bulbs, flowers or berries along its lines. */
function strings(
  j: Job,
  lines: readonly Line[],
  cols: readonly Color[],
  glow: number,
  step: number,
  size: number,
): void {
  for (const l of lines) {
    const k = j.big(l.at[1]!);
    along(l, step * k, (x, y, z, ox, oz, i) => {
      const col = cols[i % cols.length]!;
      if (l.kind === 'ridge') {
        // (Seen from above and from both sides: it looks up the street and lies back.)
        gem(j.t, { x, y: y + size * k * 0.9, z, nx: 0, nz: -1 }, size * k, col, glow);
      } else
        gem(
          j.t,
          { x: x + ox * 0.03, y: y - 0.05 * k, z: z + oz * 0.03, nx: ox, nz: oz },
          size * k,
          col,
          glow,
        );
    });
  }
}

const front = (d: Door | undefined): d is Door => !!d;
/** The door people come in by, if it is one a person could knock on. */
const knocker = (h: Hooks): Door | undefined => h.doors.find((d) => d.w <= 2.6);
const besides = (d: Door | undefined): Spot[] => (d ? d.beside.filter((s): s is Spot => !!s) : []);
/** Something that stands at a spot and looks at the street, a little to one side. */
const standing = (s: Spot, turn = 0): Place =>
  turned({ x: s.x, y: s.y, z: s.z, nx: 0, nz: -1 }, Math.sqrt(1 - turn * turn), turn);
const onDoor = (d: Door, up: number, out = 0): Place => ({
  x: d.x + d.nx * (d.proud + 0.02 + out),
  y: d.y + up,
  z: d.z + d.nz * (d.proud + 0.02 + out),
  nx: d.nx,
  nz: d.nz,
});

const SETS: Record<DressId, (j: Job) => void> = {
  winter(j) {
    const { t, h, use, look, r } = j;
    const cols = BULBS[look % BULBS.length]!;
    const lines = some(h.lines, j.string);
    for (const l of lines) wire(t, l, INK.wire);
    strings(j, lines, cols, BULB, 0.8, 0.2);
    const door = knocker(h);
    if (front(door)) wreath(t, onDoor(door, Math.min(door.h * 0.68, 1.75)), Math.min(0.42, door.w * 0.4));
    const by = besides(door);
    const lawn = h.yard.filter((s) => s.lawn);
    if (use === 'homes' && lawn.length && r() < 0.45) snowman(t, standing(lawn[0]!, (r() - 0.5) * 0.7));
    else if (lawn.length && r() < 0.4)
      firTree(t, standing(lawn[0]!), 1.7 + Math.min(1.6, lawn[0]!.r), cols, BULB);
    else
      for (const s of by.slice(0, use === 'homes' ? 1 : 2))
        firTree(t, standing(s), use === 'homes' ? 1.3 : 1.7, cols, BULB);
  },

  spooky(j) {
    const { t, h, use, look, r } = j;
    const lines = some(h.lines, j.string * 0.6, (l) => l.kind === 'eave');
    // Paper ghosts and bats in turn along the lowest of them, and coloured bulbs along the rest.
    const low = [...lines].sort((a, b) => a.at[1]! - b.at[1]! || a.at[0]! - b.at[0]!)[0];
    for (const l of lines) {
      wire(t, l, INK.bat);
      if (l !== low) {
        strings(j, [l], SPOOK, 1.3, 1.1, 0.15);
        continue;
      }
      const k = j.big(l.at[1]!);
      along(l, 1.7 * k, (x, y, z, ox, oz, i) => {
        const f: Place = { x: x + ox * 0.05, y: y - 0.08, z: z + oz * 0.05, nx: ox, nz: oz, k };
        if ((i + look) % 2) bat(t, { ...f, y: f.y - 0.22 * k }, 0.85);
        else ghost(t, f, 0.75);
      });
    }
    const door = knocker(h);
    const by = besides(door);
    by.forEach((s, i) => {
      pumpkin(t, standing(s, i ? -0.3 : 0.3), Math.min(0.38, s.r * 0.8), true);
    });
    if (front(door))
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
    if (use === 'homes' && yard.length && r() < 0.5)
      pumpkin(t, standing(yard[0]!, 0.2), Math.min(0.75, yard[0]!.r * 0.7), true);
  },

  blossom(j) {
    const { t, h, use, look, r } = j;
    const cols = FLOWERS[look % FLOWERS.length]!;
    const lines = some(h.lines, j.string * 0.62, (l) => l.kind === 'eave');
    for (const l of lines) wire(t, l, INK.leaf, 0.1);
    strings(j, lines, [...cols, INK.leaf], 0, 0.72, 0.19);
    const boxes = use === 'homes' ? 4 : 5;
    for (const s of h.sills.slice(0, boxes)) box(t, s, cols);
    const door = knocker(h);
    if (front(door)) {
      // A garland over it.
      const n = 7;
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * (door.w + 0.5);
        const v = door.h + 0.12 + 0.28 * (1 - ((2 * u) / (door.w + 0.5)) ** 2);
        const f = onDoor(door, v);
        gem(
          t,
          { ...f, x: f.x + u * door.nz, z: f.z - u * door.nx },
          0.17,
          i % 2 ? INK.leaf : cols[(i / 2) % cols.length]!,
        );
      }
      for (const s of besides(door)) tub(t, standing(s), cols, 0.32);
    }
    if (use === 'homes' && h.yard.length && r() < 0.5) tub(t, standing(h.yard[0]!), cols, 0.5);
  },

  fete(j) {
    const { t, h, use, look, r } = j;
    const cols = PENNANTS[look % PENNANTS.length]!;
    const lines = some(h.lines, j.string, (l) => l.kind === 'eave');
    for (const l of lines) {
      wire(t, l, INK.cord, 0.06);
      const k = j.big(l.at[1]!);
      const step = 0.62 * k;
      const half = 0.24 * k;
      along(l, step, (x, y, z, ox, oz, i) => {
        // (Along the edge it hangs on, sloping as that does.)
        const s = slope(l, x, y, z);
        const p = (m: number) => [
          x + s[0]! * m + ox * 0.045,
          y + s[1]! * m - 0.03,
          z + s[2]! * m + oz * 0.045,
        ];
        pennant(t, p(-half), p(half), 0.56 * k, ox, oz, cols[i % cols.length]!);
      });
    }
    const [a, b] = [cols[0]!, cols[1]!];
    const spots = h.yard.filter((s) => s.r >= 0.8);
    const lawn = spots.find((s) => s.lawn);
    if (use === 'homes' && lawn && r() < 0.55) {
      pool(t, standing(lawn), Math.min(1.15, lawn.r * 0.85), b, a);
      const next = spots.find((s) => s !== lawn && s.r >= 1);
      if (next) parasol(t, standing(next), Math.min(2.4, 1.4 + next.r * 0.5), a, b);
    } else if (spots[0]) parasol(t, standing(spots[0]), Math.min(2.5, 1.35 + spots[0].r * 0.55), a, b);
    else
      for (const s of besides(knocker(h))
        .filter((s) => s.r >= 0.6)
        .slice(0, 1))
        parasol(t, standing(s), 1.9, a, b);
  },

  lanterns(j) {
    const { t, h, use, look, r } = j;
    const cols = PAPER[look % PAPER.length]!;
    const lines = some(h.lines, j.string * 0.8, (l) => l.kind === 'eave');
    for (const l of lines) {
      wire(t, l, INK.pumpkinDark, 0.045);
      const k = j.big(l.at[1]!);
      along(l, 1.9 * k, (x, y, z, ox, oz, i) =>
        lantern(
          t,
          { x: x + ox * 0.04, y, z: z + oz * 0.04, nx: ox, nz: oz },
          0.3 * k,
          cols[i % cols.length]!,
          1.2,
        ),
      );
    }
    const door = knocker(h);
    const by = besides(door);
    if (by[0]) bale(t, standing(by[0], 0.2), Math.min(1.1, by[0].r * 1.8));
    if (by[1]) pumpkin(t, standing(by[1], -0.2), Math.min(0.36, by[1].r * 0.8), false);
    const yard = h.yard.filter((s) => s.lawn);
    if (use === 'homes' && yard.length && r() < 0.5)
      bale(t, standing(yard[0]!, 0.35), Math.min(1.5, yard[0]!.r * 1.3));
  },
};

/** The way along the line at a point on it (a unit vector). */
function slope(l: Line, x: number, y: number, z: number): [number, number, number] {
  let best: [number, number, number] = [1, 0, 0];
  let least = Infinity;
  for (let k = 0; k * 2 < l.out.length; k++) {
    const [ax, ay, az, bx, by, bz] = l.at.slice(k * 3, k * 3 + 6) as [
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const d = hypot(bx - ax, by - ay, bz - az);
    if (d < 1e-6) continue;
    const u: [number, number, number] = [(bx - ax) / d, (by - ay) / d, (bz - az) / d];
    const s = (x - ax) * u[0] + (y - ay) * u[1] + (z - az) * u[2];
    if (s < -1e-3 || s > d + 1e-3) continue;
    const off = hypot(ax + u[0] * s - x, ay + u[1] * s - y, az + u[2] * s - z);
    if (off < least) [best, least] = [u, off];
  }
  return best;
}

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
      gem(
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

/** The colours of a set's strings from afar, their glow, and how far apart the dots are (m). */
const AFAR: Record<DressId, { cols: readonly (readonly Color[])[]; glow: number; step: number }> = {
  winter: { cols: BULBS, glow: 1.9, step: 2.6 },
  spooky: { cols: [SPOOK], glow: 1.4, step: 3.6 },
  blossom: { cols: FLOWERS, glow: 0, step: 2.2 },
  fete: { cols: PENNANTS, glow: 0, step: 2 },
  lanterns: { cols: PAPER, glow: 1.5, step: 3 },
};
/** A dot of colour: one face, as wide as it is from its string, that looks out and a little up. */
function dot(
  t: Trim,
  x: number,
  y: number,
  z: number,
  ox: number,
  oz: number,
  s: number,
  col: Color,
  glow: number,
): void {
  const [px, pz] = [oz * s, -ox * s];
  t.tri(
    [x - px + ox * 0.12, y - 0.6 * s, z - pz + oz * 0.12],
    [x + px + ox * 0.12, y - 0.6 * s, z + pz + oz * 0.12],
    [x + ox * 0.04, y + 0.9 * s, z + oz * 0.04],
    col,
    glow,
  );
}

function afar(t: Trim, h: Hooks, set: DressId, look: number, string: number, sky: boolean): void {
  const { cols: lists, glow, step } = AFAR[set];
  const cols = lists[look % lists.length]!;
  // The skyline sees light, not bunting.
  if (sky && !glow) return;
  const lines = some(h.lines, sky ? 4 : string * 0.7, (l) => l.kind === 'eave');
  let n = 0;
  for (const l of lines) {
    const long = sky ? Math.max(l.length / 3, 5) : step * (1 + Math.min(1, l.at[1]! / 40));
    along(l, long, (x, y, z, ox, oz, i) => {
      if (sky && n >= 3) return;
      n++;
      dot(t, x, y, z, ox, oz, sky ? 0.62 : 0.3 + Math.min(0.2, y / 200), cols[i % cols.length]!, glow);
    });
  }
}

/**
 * What a hand-made look wears in a set: a model of its own, with a version from afar and one on the skyline, to be
 * drawn with the building's. `look`: which of its design's looks it is.
 */
export function dressing(...of: Parameters<typeof trims>): ModelData {
  const [near, far, sky] = trims(...of).map((t) => t.build()) as [ModelData, ModelData, ModelData];
  return Object.assign(near, { distant: true, far, sky });
}

/** The same before it is a model: close up, from afar and on the skyline (what the tests go over, thing by thing). */
export function trims(
  design: BakedModel,
  copies: readonly Standing[],
  use: DressedUse,
  set: DressId,
  look: number,
): Trim[] {
  const own = hooksOf(design);
  // As much string as goes twice along its front and once down a side, more on a tower.
  const string = Math.min(46, 1.5 * design.w + 0.5 * design.d + Math.min(16, design.h * 0.25));
  return [0, 1, 2].map((level) => {
    const t = new Trim();
    copies.forEach((c, k) => {
      const h = placed(own, c, design.w);
      const n = look + k;
      if (level) return afar(t, h, set, n, string, level === 2);
      SETS[set]({
        ...{ t, h, use, string, look: n },
        big: (y) => 1 + Math.min(1.2, Math.max(0, y - 8) / 40),
        r: dice(seedOf(design.id, n)),
      });
    });
    return t;
  });
}

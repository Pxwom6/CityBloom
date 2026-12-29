import { Color } from 'three';
import { ALL, disc, FAR, FOOT, hose, NEAR, quad, ring, type Bit } from './shipKit';
import { Soup, type P } from './soup';

/**
 * The giant's teapot (docs/plans/the-dig.md): white china with a gold rim, and painted round its belly in blue a town. In
 * its own metres: its foot at nought, its spout along +x, its handle along −x. The lid is a thing by itself, its zero in
 * the middle of what lies on the pot's rim.
 */

const C = (hex: string) => new Color(hex);
export const CHINA = {
  white: C('#fbf8f0'),
  shade: C('#ebe6da'),
  blue: C('#2c5fb4'),
  sky: C('#8fb2e6'),
  gold: C('#eab63a'),
  tea: C('#a8602c'),
  dark: C('#4a2f22'),
  /** The windows of the town on it: they are lit at night. (Nothing else has this colour.) */
  pane: C('#7d9fd8'),
};

/** Its outside, from the foot up: how far out, how high (m). */
export const BELLY: readonly (readonly [r: number, y: number])[] = [
  [2.35, 0],
  [2.55, 0.28],
  [2.5, 0.45],
  [3.3, 1],
  [3.95, 1.75],
  [4.25, 2.5],
  [4.1, 3.2],
  [3.5, 3.85],
  [2.6, 4.25],
];
/** Its rim: how high, how wide the hole is, and how high the tea stands in it. */
export const RIM = { y: 4.5, r: 2.2, hole: 1.92, tea: 4.02 } as const;
/** The end of its spout, and the way that looks. */
export const TIP = { at: [7.2, 7] as const, way: [0.72, 0.69] as const, r: 0.5 };
export const HIGH = 7.4;

/** How far out its side is at a height. */
export function sideAt(y: number): number {
  for (let k = 0; k + 1 < BELLY.length; k++) {
    const [[r0, y0], [r1, y1]] = [BELLY[k]!, BELLY[k + 1]!];
    if (y <= y1) return r0 + ((r1 - r0) * Math.max(0, y - y0)) / (y1 - y0);
  }
  return RIM.r;
}

const SPOUT: readonly P[] = [
  [3.2, 1.45, 0],
  [4.6, 1.75, 0],
  [5.6, 2.7, 0],
  [5.95, 3.95, 0],
  [6.02, 5.2, 0],
  [6.38, 6.2, 0],
  [TIP.at[0], TIP.at[1], 0],
];
const SPOUT_R = [1.3, 1.12, 0.86, 0.66, 0.55, 0.47, TIP.r + 0.06];
const HANDLE: readonly P[] = [
  [-3.3, 3.45, 0],
  [-4.6, 4.45, 0],
  [-5.55, 5.75, 0],
  [-6.6, 6.2, 0],
  [-7.55, 5.5, 0],
  [-7.6, 4, 0],
  [-6.5, 2.55, 0],
  [-4.9, 1.85, 0],
  [-3.4, 1.6, 0],
];
const HANDLE_R = [0.46, 0.42, 0.4, 0.42, 0.44, 0.42, 0.4, 0.42, 0.48];

/** The same bend with a spot more between every two (what is so thick at each, as well). */
function bent(at: readonly P[], r: readonly number[]): [P[], number[]] {
  const mid = (a: number, b: number, c: number, d: number) => (9 * (b + c) - a - d) / 16;
  const [line, thick]: [P[], number[]] = [[], []];
  at.forEach((p, k) => {
    line.push(p);
    thick.push(r[k]!);
    const q = at[k + 1];
    if (!q) return;
    const [o, s] = [at[k - 1] ?? p, at[k + 2] ?? q];
    line.push([mid(o[0], p[0], q[0], s[0]), mid(o[1], p[1], q[1], s[1]), mid(o[2], p[2], q[2], s[2])]);
    thick.push((r[k]! + r[k + 1]!) / 2);
  });
  return [line, thick];
}

/** What is under the pot's paint: a round of white, with a band and a rim. `fine`: with everything on it. */
function pot(sides: number): Soup {
  const s = new Soup();
  const { white, blue, gold, shade } = CHINA;
  const cols = [blue, white, white, white, white, white, white, white];
  s.lathe([0, 0, 0], BELLY.map(([r, y], k) => [r, y, cols[k] ?? white] as const), sides, white); // prettier-ignore
  s.lathe([0, 0, 0], [[2.6, 4.25, white], [RIM.r, 4.32, white], [RIM.r, RIM.y - 0.05, gold], [RIM.r - 0.12, RIM.y, gold], [RIM.hole, RIM.y - 0.08, shade], [RIM.hole, RIM.tea - 0.1]], sides, shade); // prettier-ignore
  return s;
}
/** The spout and the handle, which one sees over the ground long before the rest. */
function arms(sides: number, thin: boolean): Soup {
  const s = new Soup();
  const { white, blue, gold, dark } = CHINA;
  const every = (list: readonly P[]) => (thin ? list.filter((_, k) => k % 2 === 0) : list);
  const r = (list: readonly number[]) => (thin ? list.filter((_, k) => k % 2 === 0) : list);
  if (thin) {
    hose(s, every(SPOUT), r(SPOUT_R), white, sides);
    hose(s, every(HANDLE), r(HANDLE_R), white, sides);
  } else {
    hose(s, ...bent(SPOUT, SPOUT_R), white, sides);
    hose(s, ...bent(HANDLE, HANDLE_R), (k) => (k > 3 && k < 10 && k % 2 ? blue : white), sides);
  }
  const out: P = [TIP.way[0], TIP.way[1], 0];
  const end: P = [TIP.at[0], TIP.at[1], 0];
  disc(s, [end[0] + out[0] * 0.01, end[1] + out[1] * 0.01, 0], out, TIP.r, dark, sides + 2);
  ring(s, end, out, TIP.r + 0.03, thin ? 0.1 : 0.12, gold, sides + 2, 5);
  if (thin) return s;
  // Where they go into the pot, a gold ring; and on its bend a flower somebody has painted.
  ring(s, [4.05, 1.6, 0], [0.98, 0.2, 0], 1.2, 0.09, gold, 12, 4);
  for (const side of [1, -1]) {
    const at: P = [5.86, 3.2, side * 0.78];
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.3;
      s.egg([at[0] + Math.cos(a) * 0.24, at[1] + Math.sin(a) * 0.24, at[2]], [0.15, 0.15, 0.05], blue, 6, 3);
    }
    s.egg([at[0], at[1], at[2] + side * 0.03], [0.11, 0.11, 0.06], gold, 6, 3);
  }
  return s;
}
/** Two bands and a wreath over the town: they show while its belly is still in the ground. */
function trimmings(): Soup {
  const s = new Soup();
  const n = 24;
  const band = (y0: number, y1: number, c: Color) => {
    const [r0, r1] = [sideAt(y0) + 0.025, sideAt(y1) + 0.025];
    for (let k = 0; k < n; k++) {
      const [a, b] = [(k / n) * Math.PI * 2, ((k + 1) / n) * Math.PI * 2];
      const at = (r: number, y: number, t: number): P => [Math.cos(t) * r, y, Math.sin(t) * r];
      quad(s, [at(r0, y0, a), at(r1, y1, a), at(r1, y1, b), at(r0, y0, b)], c);
    }
  };
  band(3.62, 3.74, CHINA.blue);
  band(3.98, 4.04, CHINA.gold);
  return s;
}
/** What stands in it to the brim: tea, until one looks in. */
const tea = (sides: number): Soup =>
  new Soup().lathe([0, RIM.tea, 0], [[RIM.hole + 0.02, 0], [0, 0.02]], sides, CHINA.tea); // prettier-ignore

/** The lid: from below, and from where it is found, very like something that has landed. */
function lid(sides: number, thin: boolean): Soup {
  const s = new Soup(thin ? sides : 99);
  const { white, blue, gold, shade } = CHINA;
  s.lathe([0, 0, 0], [[0, -0.3, shade], [1.78, -0.3, shade], [1.84, 0, shade], [2.28, 0.02, gold], [2.34, 0.14, gold], [2.2, 0.3, white], [1.62, 0.72, white], [0.86, 0.98, blue], [0.46, 1.04, white], [0.3, 1.2, white]], sides, white); // prettier-ignore
  s.egg([0, 1.62, 0], [0.56, 0.52, 0.56], gold, thin ? 6 : 10, thin ? 4 : 6);
  if (thin) return s;
  // A row of round windows? No: dots.
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + 0.2;
    s.egg([Math.cos(a) * 1.92, 0.52, Math.sin(a) * 1.92], [0.17, 0.12, 0.17], CHINA.sky, 6, 3);
  }
  return s;
}

// ---------------------------------------------------------------- the town on it

/** What a place on the picture shows: a tree, a house, a block, a tower, a works. */
export const SIGHTS = ['tree', 'house', 'block', 'tower', 'works'] as const;
export type Sight = (typeof SIGHTS)[number];
/** So many places there are round it, but none where the spout and the handle are. */
export const PLACES = 20;
export const angleOf = (k: number): number => {
  const half = PLACES / 2;
  const wide = Math.PI - 0.62;
  const side = k < half ? 0 : 1;
  return 0.31 + side * Math.PI + (((k % half) + 0.5) / half) * wide;
};
/** The ground the town stands on, and as high as a tower goes (m). */
const GROUND = 1.62;

/** Something flat on the pot's side: round it and up it, cut where the side bends. */
function painted(
  s: Soup,
  a: number,
  x: readonly [number, number],
  y: readonly [number, number, number],
  c: Color,
  off = 0.03,
): void {
  // prettier-ignore
  // (`y`: its foot, its top on the left, its top on the right.)
  const cuts = [y[0], ...BELLY.map(([, h]) => h).filter((h) => h > y[0] + 0.02 && h < Math.max(y[1], y[2]) - 0.02), Math.max(y[1], y[2])]; // prettier-ignore
  const at = (u: number, h: number): P => {
    const r = sideAt(h) + off;
    const t = a + u / r;
    return [Math.cos(t) * r, h, Math.sin(t) * r];
  };
  for (let k = 0; k + 1 < cuts.length; k++) {
    const [h0, h1] = [cuts[k]!, cuts[k + 1]!];
    const [l, r] = [Math.min(h1, y[1]), Math.min(h1, y[2])];
    quad(s, [at(x[0], h0), at(x[0], l), at(x[1], r), at(x[1], h0)], c);
  }
}

/** How wide a block and a tower are (half of it), and how high (m): four of each. */
const SIZES = {
  block: [[0.4, 1.02], [0.34, 0.72], [0.42, 0.88], [0.3, 1.16]],
  tower: [[0.27, 1.9], [0.34, 1.34], [0.24, 1.6], [0.3, 2.02]],
} as const; // prettier-ignore

/** One place of the picture. */
function sight(k: number, what: Sight): Soup {
  const s = new Soup();
  const a = angleOf(k);
  const { blue, sky, pane, white } = CHINA;
  const G = GROUND;
  const p = (x0: number, x1: number, y0: number, y1: number, c: Color, off?: number, y2 = y1) =>
    painted(s, a, [x0, x1], [y0, y1, y2], c, off);
  // The hill it all stands on.
  p(-0.56, 0, G - 0.2, G + 0.02, sky, 0.02, G + 0.09);
  p(0, 0.56, G - 0.2, G + 0.09, sky, 0.02, G + 0.02);
  if (what === 'tree')
    for (const [x, h] of [
      [-0.22, 0.62],
      [0.24, 0.46],
    ] as const) {
      // prettier-ignore
      p(x - 0.03, x + 0.03, G, G + h * 0.5, blue);
      p(x - 0.2, x, G + h * 0.3, G + h * 0.32, blue, 0.035, G + h);
      p(x, x + 0.2, G + h * 0.3, G + h, blue, 0.035, G + h * 0.32);
    }
  if (what === 'house') {
    p(-0.34, 0.26, G, G + 0.44, blue);
    p(-0.42, -0.04, G + 0.44, G + 0.45, blue, 0.03, G + 0.78);
    p(-0.04, 0.34, G + 0.44, G + 0.78, blue, 0.03, G + 0.45);
    p(0.12, 0.2, G + 0.5, G + 0.86, blue, 0.026);
    for (const x of [-0.24, 0.02]) p(x, x + 0.14, G + 0.18, G + 0.34, pane, 0.045);
  }
  if (what === 'block' || what === 'tower') {
    // (No two that stand side by side as wide or as high as each other: it is a town, not a fence.)
    const n = (k * 7) % 4;
    const [w, h] = SIZES[what][n]!;
    p(-w, w, G, G + h, blue);
    // A mast; a smaller floor on top; a roof to one side; a point.
    if (what === 'tower') {
      if (n === 0) p(-0.04, 0.04, G + h, G + h + 0.32, blue);
      if (n === 1) p(-w * 0.55, w * 0.55, G + h, G + h + 0.26, blue);
      if (n === 2) p(-w, w, G + h, G + h + 0.01, blue, 0.03, G + h + 0.3);
      if (n === 3) for (const e of [-1, 1]) p(Math.min(0, e * w), Math.max(0, e * w), G + h, G + h + (e < 0 ? 0.01 : 0.26), blue, 0.03, G + h + (e < 0 ? 0.26 : 0.01)); // prettier-ignore
    }
    for (let y = G + 0.16; y < G + h - 0.2; y += 0.3)
      for (const x of [-w + 0.09, w - 0.25]) p(x, x + 0.16, y, y + 0.16, pane, 0.045);
  }
  if (what === 'works') {
    p(-0.44, 0.1, G, G + 0.5, blue);
    for (const x of [-0.44, -0.17]) p(x, x + 0.27, G + 0.5, G + 0.52, blue, 0.03, G + 0.7);
    p(0.18, 0.34, G, G + 1.16, blue);
    p(0.18, 0.34, G + 0.92, G + 1.02, white, 0.045);
    for (const x of [-0.36, -0.12]) p(x, x + 0.15, G + 0.18, G + 0.32, pane, 0.045);
  }
  return s;
}
/** From afar the town is a few blue teeth. */
function smudge(): Soup {
  const s = new Soup();
  for (let k = 0; k < PLACES; k += 1) painted(s, angleOf(k), [-0.34, 0.34], [GROUND, GROUND + 0.5 + (k * 7 % 5) * 0.22, GROUND + 0.5 + (k * 7 % 5) * 0.22], CHINA.blue, 0.06); // prettier-ignore
  return s;
}

/** What it is made of, by name: how it looks, and from how near. */
export function potBits(slim: boolean): Record<string, Bit> {
  const bit = (soup: Soup, on = ALL): Bit => ({ soup, on });
  const out: Record<string, Bit> = {
    pot: bit(pot(slim ? 18 : 28), NEAR),
    potFar: bit(pot(10), FAR),
    arms: bit(arms(slim ? 8 : 12, false), NEAR),
    armsFar: bit(arms(5, true), FAR),
    trim: bit(trimmings(), NEAR),
    tea: bit(tea(slim ? 12 : 18), NEAR),
    lid: bit(lid(slim ? 14 : 24, false), NEAR),
    lidFar: bit(lid(9, true), FAR),
    smudge: bit(smudge(), FAR),
  };
  for (let k = 0; k < PLACES; k++) for (const what of SIGHTS) out[`${what}${k}`] = bit(sight(k, what), slim ? FOOT : NEAR); // prettier-ignore
  return out;
}

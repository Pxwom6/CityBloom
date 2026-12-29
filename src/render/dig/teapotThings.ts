import { Color } from 'three';
import { ALL, disc, FOOT, hose, NEAR, quad, ring, type Bit } from './shipKit';
import { Soup, type P } from './soup';
import { CHINA } from './teapotBody';

/**
 * What lies about a giant's teapot (docs/plans/the-dig.md): sugar and a spoon that stands in it, a biscuit somebody has had
 * a bite of, a teabag, a cup to swim in, and the things of the four who live in the pot. Each with its foot at nought.
 */

const C = (hex: string) => new Color(hex);
const PAINT = {
  sugar: C('#ffffff'),
  sugar2: C('#e4ebf2'),
  silver: C('#c8d2dc'),
  silver2: C('#96a4b2'),
  bake: C('#dfa455'),
  bake2: C('#c0803a'),
  crumb: C('#f0c987'),
  bag: C('#ecdcbb'),
  leaf: C('#b98d58'),
  string: C('#fff6e4'),
  tag: C('#e2452c'),
  duck: C('#ffcb2e'),
  beak: C('#f0762c'),
  ink: C('#23262e'),
  milk: C('#fdfcf8'),
  nose: C('#f4a3a8'),
  patch: C('#5b4a45'),
  cap: C('#8fd6e8'),
  wood: C('#d29a5c'),
  bristle: C('#fff0cf'),
  fur: C('#6b5a66'),
  fur2: C('#8a7685'),
  foam: C('#f6fbff'),
  pink: C('#f08bb0'),
};
/** The ropes one pulls: gold and white, so that nobody takes them for the ship's. */
const ROPE = [C('#f0a62c'), C('#fff6e4')] as const;

/** So wide and so high the cup is, so high its floor, and how far out its saucer goes (m). */
export const CUP = { r: 1.78, h: 1.5, floor: 0.8, foot: 0.14, saucer: 2.55 } as const;
/**
 * A lump of sugar in the cup, the step out of it: where, half as wide, and how high over the cup's foot. (No higher than a
 * step from the bottom of it: who can't walk out of a place is taken for shut in, and set down beside it.)
 */
export const STEP = { x: 0.75, z: 0.7, half: 0.42, top: 1.14 } as const;
export const BISCUIT = { r: 1.5, thick: 0.3 } as const;

function sugar(): Soup {
  const s = new Soup();
  s.box([0, 0.5, 0], [1.06, 1, 1.02], PAINT.sugar2, 0, PAINT.sugar);
  // (A few grains that have come off.)
  for (const [x, z, r] of [[0.74, 0.3, 0.09], [-0.7, -0.4, 0.07], [0.3, -0.74, 0.08]] as const) s.box([x, r, z], [r * 2, r * 2, r * 2], PAINT.sugar, x); // prettier-ignore
  return s;
}

/** A teaspoon, standing on its bowl. */
function spoon(slim: boolean): Soup {
  const s = new Soup();
  const { silver, silver2 } = PAINT;
  s.egg([0, 0.72, 0.05], [0.56, 0.78, 0.17], silver, slim ? 8 : 12, slim ? 5 : 7);
  s.egg([0, 0.74, -0.03], [0.44, 0.64, 0.15], silver2, slim ? 8 : 12, slim ? 5 : 7);
  hose(s, [[0, 1.42, 0.05], [0, 1.9, 0.12], [0, 3.4, 0.05], [0, 4.6, -0.06]], [0.12, 0.09, 0.1, 0.16], silver, 6); // prettier-ignore
  // A flower at its end, as good spoons have.
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + Math.PI / 2;
    s.egg([Math.cos(a) * 0.24, 4.86 + Math.sin(a) * 0.24, -0.08], [0.17, 0.17, 0.09], silver, 6, 4);
  }
  s.egg([0, 4.86, -0.1], [0.14, 0.14, 0.12], CHINA.gold, 6, 4);
  return s;
}

/** A biscuit, lying down, with a bite out of it. */
function biscuit(slim: boolean): Soup {
  const s = new Soup();
  const n = slim ? 18 : 26;
  const { r, thick } = BISCUIT;
  const edge = Array.from({ length: n }, (_, k): [number, number] => {
    const a = (k / n) * Math.PI * 2;
    // The bite: three teeth's worth, from its back.
    const off = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)));
    const q = off < 0.5 ? r * (0.62 + 0.09 * Math.cos(off * 19)) : r * (k % 2 ? 0.985 : 1.015);
    return [Math.cos(a) * q, Math.sin(a) * q];
  });
  const bitten = (k: number) => Math.hypot(...edge[k % n]!) < r * 0.9;
  for (let k = 0; k < n; k++) {
    const [[x0, z0], [x1, z1]] = [edge[k]!, edge[(k + 1) % n]!];
    const m = 0.92;
    quad(s, [[0, thick, 0], [x1 * m, thick, z1 * m], [x0 * m, thick, z0 * m], [0, thick, 0]], PAINT.bake); // prettier-ignore
    const side = bitten(k) || bitten(k + 1) ? PAINT.crumb : PAINT.bake2;
    quad(s, [[x0 * m, thick, z0 * m], [x1 * m, thick, z1 * m], [x1, thick * 0.6, z1], [x0, thick * 0.6, z0]], side); // prettier-ignore
    quad(s, [[x0, thick * 0.6, z0], [x1, thick * 0.6, z1], [x1, 0, z1], [x0, 0, z0]], side); // prettier-ignore
    quad(
      s,
      [
        [0, 0, 0],
        [x0, 0, z0],
        [x1, 0, z1],
        [0, 0, 0],
      ],
      PAINT.bake2,
    );
  }
  for (const [q, m, by] of [
    [0.45, 5, 0.2],
    [0.98, 9, 0],
  ] as const)
    // prettier-ignore
    for (let k = 0; k < m; k++) {
      const a = (k / m) * Math.PI * 2 + by;
      if (q > 0.7 && Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.8) continue;
      disc(s, [Math.cos(a) * q, thick + 0.012, Math.sin(a) * q], [0, 1, 0], 0.085, PAINT.bake2, 6);
    }
  return s;
}

/** A teabag on its string, lying down; the string goes to a label with a leaf on it. */
function bag(slim: boolean): Soup {
  const s = new Soup();
  const n = slim ? 6 : 8;
  s.egg([0, 0.32, 0], [0.92, 0.32, 0.74], PAINT.bag, n + 2, 5);
  s.egg([0.05, 0.36, 0], [0.62, 0.31, 0.46], PAINT.leaf, n, 4);
  for (const [x, z] of [[-0.86, -0.66], [0.86, -0.66], [0.86, 0.66], [-0.86, 0.66]] as const) s.egg([x * 0.86, 0.2, z * 0.86], [0.2, 0.09, 0.2], PAINT.bag, 6, 3); // prettier-ignore
  hose(s, [[-0.86, 0.3, 0], [-1.3, 0.08, 0.3], [-1.75, 0.06, -0.1], [-2.1, 0.08, 0.15]], 0.045, PAINT.string, 4); // prettier-ignore
  s.box([-2.42, 0.06, 0.2], [0.66, 0.07, 0.56], PAINT.tag, 0.25);
  s.egg([-2.42, 0.1, 0.2], [0.2, 0.05, 0.12], PAINT.string, 6, 3);
  return s;
}

/** A rubber duck; it looks along −z. */
function duck(slim: boolean): Soup {
  const s = new Soup();
  const n = slim ? 8 : 12;
  s.egg([0, 0.36, 0.05], [0.42, 0.36, 0.54], PAINT.duck, n, 6);
  s.egg([0, 0.46, 0.56], [0.16, 0.16, 0.18], PAINT.duck, 6, 4);
  s.egg([0, 0.84, -0.2], [0.3, 0.29, 0.3], PAINT.duck, n, 6);
  s.egg([0, 0.78, -0.5], [0.15, 0.07, 0.15], PAINT.beak, 6, 4);
  for (const x of [-0.13, 0.13]) s.egg([x, 0.92, -0.44], [0.05, 0.07, 0.04], PAINT.ink, 5, 4);
  for (const x of [-0.38, 0.38]) s.egg([x, 0.42, 0.1], [0.1, 0.17, 0.27], PAINT.duck, 6, 4);
  return s;
}

/** The cup, without what is in it. */
function cup(slim: boolean): Soup {
  const s = new Soup();
  const n = slim ? 14 : 22;
  const { white, blue, gold, shade } = CHINA;
  const { r, h, floor } = CUP;
  s.lathe([0, 0, 0], [[0.78, 0, blue], [0.86, 0.12, white], [1.3, 0.42, white], [r - 0.1, 0.95, white], [r - 0.02, h - 0.06, gold], [r, h, gold], [r - 0.13, h, white], [r - 0.2, 0.96, shade], [1.35, floor - 0.1, shade], [0, floor - 0.12]], n, shade); // prettier-ignore
  hose(s, [[1.5, 1.2, 0], [2, 1.32, 0], [2.32, 1, 0], [2.1, 0.62, 0], [1.45, 0.56, 0]], [0.15, 0.13, 0.13, 0.13, 0.17], white, slim ? 6 : 8); // prettier-ignore
  // Somebody hasn't stirred. (Lower down the cup is narrower, and a corner of the lump would come out at its side.)
  const { x, z, half, top } = STEP;
  const [foot, low, off] = [floor - 0.14, 0.95, 0.105];
  s.box([x, (low + top) / 2, z], [half * 2, top - low, half * 2], PAINT.sugar2, 0, PAINT.sugar);
  s.box([x - off, (foot + low) / 2, z - off], [(half - off) * 2, low - foot, (half - off) * 2], PAINT.sugar2);
  // Blue spots all round it.
  for (let k = 0; k < 9; k++) {
    const a = ((k + 0.5) / 9) * Math.PI * 2;
    s.egg([Math.cos(a) * 1.6, 0.86, Math.sin(a) * 1.6], [0.17, 0.17, 0.17], blue, 6, 4);
  }
  return s;
}
function saucer(slim: boolean): Soup {
  const n = slim ? 14 : 24;
  const { white, blue, gold } = CHINA;
  const R = CUP.saucer;
  return new Soup().lathe([0, 0, 0], [[1.1, 0, white], [1.5, 0.03, white], [R, 0.24, gold], [R - 0.04, 0.3, gold], [R - 0.3, 0.26, blue], [R - 0.62, 0.21, white], [1.1, 0.13, white], [0, 0.13]], n, white); // prettier-ignore
}
/** The tea in the cup: its top, which goes up and down. */
const pool = (slim: boolean): Soup => {
  const s = new Soup();
  s.lathe(
    [0, 0, 0],
    [
      [CUP.r - 0.17, 0],
      [0, 0.01],
    ],
    slim ? 14 : 22,
    CHINA.tea,
  );
  // A few bubbles go round on it.
  for (const [x, z, r] of [[0.7, 0.3, 0.1], [0.86, 0.12, 0.07], [-0.5, -0.8, 0.09], [-0.2, 0.9, 0.06]] as const) disc(s, [x, 0.02, z], [0, 1, 0], r, PAINT.bake, 6); // prettier-ignore
  return s;
};
/** What comes out of the spout: a metre of it, from nought down. */
const stream = (): Soup => new Soup().pipe([0, 0, 0], [0, -1, 0], 0.26, CHINA.tea, 7, 0.2);

/** A back brush with a long handle, lying down. */
function brush(): Soup {
  const s = new Soup();
  s.pipe([-0.5, 0.16, 0], [1.5, 0.12, 0], 0.075, PAINT.wood, 6, 0.06);
  s.egg([-0.86, 0.17, 0], [0.5, 0.13, 0.24], PAINT.wood, 8, 4);
  for (let k = 0; k < 9; k++) s.pipe([-1.16 + (k % 5) * 0.15, 0.24, k < 5 ? -0.09 : 0.09], [-1.18 + (k % 5) * 0.16, 0.46, k < 5 ? -0.13 : 0.13], 0.055, PAINT.bristle, 4, 0.05); // prettier-ignore
  s.egg([1.52, 0.12, 0], [0.09, 0.09, 0.09], PAINT.tag, 5, 4);
  return s;
}

/** A milk jug that is a cow: one pours by her tail. She looks along −z. */
function jug(slim: boolean): Soup {
  const s = new Soup();
  const n = slim ? 10 : 16;
  const { milk, patch, nose, ink } = PAINT;
  s.lathe([0, 0, 0], [[0.62, 0], [0.86, 0.22], [0.95, 0.8], [0.8, 1.4], [0.72, 1.75], [0.82, 1.98]], n, milk); // prettier-ignore
  s.lathe(
    [0, 0, 0],
    [
      [0.82, 1.98],
      [0.74, 2],
      [0.66, 1.72],
      [0, 1.7],
    ],
    n,
    milk,
  );
  ring(s, [0, 1.98, 0], [0, 1, 0], 0.79, 0.055, CHINA.gold, n, 4);
  s.egg([0, 1.02, -0.86], [0.42, 0.3, 0.3], nose, 8, 5);
  for (const x of [-1, 1]) {
    s.egg([x * 0.15, 1.05, -1.13], [0.055, 0.08, 0.05], ink, 5, 4);
    s.egg([x * 0.34, 1.5, -0.7], [0.1, 0.14, 0.08], ink, 6, 4);
    s.egg([x * 0.36, 1.55, -0.77], [0.035, 0.045, 0.03], milk, 5, 3);
    s.egg([x * 0.95, 1.66, -0.12], [0.3, 0.13, 0.12], x < 0 ? patch : milk, 7, 4);
    s.pipe([x * 0.5, 1.9, -0.2], [x * 0.66, 2.28, -0.24], 0.1, CHINA.gold, 5, 0.04);
  }
  s.egg([0.62, 0.8, 0.42], [0.42, 0.42, 0.42], patch, 7, 5);
  s.egg([-0.72, 0.42, 0.1], [0.32, 0.27, 0.36], patch, 7, 5);
  hose(s, [[0, 1.6, 0.7], [0, 1.72, 1.2], [0, 1.2, 1.42], [0, 0.66, 1.1], [0, 0.56, 0.8]], [0.12, 0.1, 0.1, 0.1, 0.12], milk, 6); // prettier-ignore
  return s;
}

/** A shower cap; size: mole. */
function cap(slim: boolean): Soup {
  const s = new Soup();
  const n = slim ? 8 : 12;
  s.lathe([0, 0, 0], [[0.36, 0.02], [0.42, 0.1], [0.34, 0.12], [0.38, 0.22], [0.28, 0.4], [0.1, 0.48], [0, 0.49]], n, PAINT.cap); // prettier-ignore
  for (const [a, y, r] of [[0, 0.3, 0.33], [1.3, 0.24, 0.35], [2.6, 0.32, 0.32], [3.9, 0.24, 0.35], [5.1, 0.33, 0.32]] as const) s.egg([Math.cos(a) * r, y, Math.sin(a) * r], [0.055, 0.055, 0.055], PAINT.pink, 5, 3); // prettier-ignore
  return s;
}

/** Four at home, up to their chests in it: they look along −z, their water's top at nought. */
function moles(slim: boolean): Soup {
  const s = new Soup();
  const n = slim ? 8 : 12;
  const { fur, fur2, nose, ink, foam, pink } = PAINT;
  const mole = (x: number, z: number, k: number, face: number, on: (q: (a: P) => P) => void) => {
    const [c, d] = [Math.cos(face), Math.sin(face)];
    const q = ([u, v, w]: P): P => [x + (u * c + w * d) * k, v * k, z + (-u * d + w * c) * k];
    const egg = (p: P, r: P, col: Color, a = n, b = 6) => s.egg(q(p), [r[0] * k, r[1] * k, r[2] * k], col, a, b); // prettier-ignore
    egg([0, 0.28, 0], [0.46, 0.62, 0.42], fur);
    egg([0, 0.22, -0.2], [0.32, 0.4, 0.27], fur2);
    egg([0, 0.98, -0.02], [0.4, 0.36, 0.38], fur);
    egg([0, 0.9, -0.4], [0.17, 0.13, 0.2], fur2, 7, 4);
    egg([0, 0.95, -0.6], [0.09, 0.08, 0.07], nose, 6, 4);
    for (const e of [-1, 1]) {
      egg([e * 0.16, 1.07, -0.35], [0.045, 0.055, 0.04], ink, 5, 3);
      // Hands made for digging: they wave with them.
      egg([e * 0.56, 0.5, -0.24], [0.17, 0.2, 0.09], nose, 6, 4);
    }
    on(q);
  };
  mole(-0.72, -0.35, 1, 0.16, (q) => {
    // He has goggles on, for the deep end.
    for (const e of [-1, 1]) ring(s, q([e * 0.17, 1.08, -0.4]), [e * 0.25, 0.1, -1], 0.13, 0.035, PAINT.tag, 8, 4); // prettier-ignore
  });
  mole(0.72, -0.3, 0.94, -0.2, (q) => {
    const at = q([0, 1.16, 0.04]);
    s.lathe(
      at,
      [
        [0.4, 0],
        [0.45, 0.07],
        [0.36, 0.1],
        [0.36, 0.24],
        [0.18, 0.4],
        [0, 0.43],
      ],
      n,
      PAINT.cap,
    );
    for (const [u, w] of [[0.2, -0.3], [-0.2, -0.28], [0, -0.36]] as const) s.egg([at[0] + u, at[1] + 0.2, at[2] + w], [0.05, 0.05, 0.05], pink, 5, 3); // prettier-ignore
  });
  mole(-0.2, 0.55, 0.62, 0.1, () => undefined);
  mole(0.42, 0.66, 0.54, -0.1, () => undefined);
  // Suds.
  for (const [x, z, r] of [[-0.1, -0.95, 0.3], [0.25, -1.08, 0.22], [-0.45, -1.1, 0.2], [1.35, 0.35, 0.28], [-1.4, 0.3, 0.26], [0, 0, 0.3], [1.1, -1, 0.2], [-1.2, -0.85, 0.22]] as const) s.egg([x, 0.05, z], [r, r * 0.8, r], foam, slim ? 6 : 8, 4); // prettier-ignore
  return s;
}

/** A rope to pull at, through these spots (how far out, how high), with a ring at its end. */
function pull(line: readonly (readonly [number, number])[]): Soup {
  const s = new Soup();
  const at: P[] = [];
  // (Cut into its stripes.)
  line.forEach(([x, y], k) => {
    const to = line[k + 1];
    if (!to) return void at.push([x, y, 0]);
    const n = Math.max(1, Math.round(Math.hypot(to[0] - x, to[1] - y) / 0.36));
    for (let i = 0; i < n; i++) at.push([x + ((to[0] - x) * i) / n, y + ((to[1] - y) * i) / n, 0]);
  });
  hose(s, at, 0.06, (k) => ROPE[k % 2]!, 5);
  const [x, y] = line[line.length - 1]!;
  ring(s, [x, y - 0.2, 0], [1, 0, 0], 0.2, 0.065, PAINT.tag, 9, 5);
  return s;
}
/** From the lid's edge over the pot's shoulder and down to a hand's height; and from the spout (m, from where it is tied). */
const LID_ROPE = [[2.25, 4.62], [3.3, 4.28], [4.1, 3.6], [4.42, 2.9], [4.5, 1.75]] as const; // prettier-ignore
const SPOUT_ROPE = [[0, 0], [0, -3.45]] as const; // prettier-ignore

/** A hole in a heap that the steam comes out of: its foot at nought. */
export function vent(): Soup {
  const [rim, deep, hot] = [C('#a9764c'), C('#33201a'), C('#c2562a')];
  return new Soup().lathe([0, -0.1, 0], [[0.36, 0], [0.24, 0.2, rim], [0.2, 0.23, rim], [0.14, 0.2, hot], [0.1, 0.08, deep], [0, 0.07]], 7, rim); // prettier-ignore
}

export function crockery(slim: boolean) {
  const bit = (soup: Soup, on = ALL): Bit => ({ soup, on });
  return {
    sugar: bit(sugar()),
    spoon: bit(spoon(slim)),
    biscuit: bit(biscuit(slim), slim ? NEAR : ALL),
    bag: bit(bag(slim), NEAR),
    duck: bit(duck(slim)),
    cup: bit(cup(slim)),
    saucer: bit(saucer(slim)),
    pool: bit(pool(slim), NEAR),
    stream: bit(stream()),
    brush: bit(brush(), NEAR),
    jug: bit(jug(slim)),
    cap: bit(cap(slim), NEAR),
    moles: bit(moles(slim), slim ? FOOT : NEAR),
    pullL: bit(pull(LID_ROPE), NEAR),
    pullR: bit(pull(LID_ROPE), NEAR),
    pullS: bit(pull(SPOUT_ROPE), NEAR),
  } satisfies Record<string, Bit>;
}
export type Thing = keyof ReturnType<typeof crockery>;

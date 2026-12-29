import { Color } from 'three';
import { ALL, disc, FAR, FOOT, NEAR, plate, quad, type Bit } from './shipKit';
import { Soup, type P } from './soup';

/**
 * The pirate ship herself (docs/plans/the-dig.md): hull, decks, masts and sails, as she was built by somebody who had
 * the drawing the right way up. In her own metres: x toward her bow, y up from the main deck, z toward the road.
 */

export const C = (hex: string) => new Color(hex);
export const PAINT = {
  hull: C('#a4583a'),
  low: C('#7d4029'),
  seam: C('#6a3522'),
  stripe: C('#f3bd3d'),
  rail: C('#f0c98d'),
  deck: C('#dcae76'),
  deck2: C('#cf9d64'),
  inner: C('#b9774a'),
  mast: C('#c98f55'),
  sail: C('#fff4df'),
  red: C('#e2452c'),
  navy: C('#2c3c66'),
  gold: C('#f5c542'),
  glass: C('#a6e6f5'),
  /** The lantern's own. */
  lamp: C('#ffe58a'),
  ink: C('#2b2a33'),
  pink: C('#ff85ab'),
  pink2: C('#f2638f'),
  snow: C('#fffaf0'),
  steel: C('#5c6672'),
  leaf: C('#4fae5c'),
  sky: C('#4aa3df'),
  rope: C('#e9cf9a'),
  skin: C('#f3b78e'),
};

/** Where she is as long as: her stern, the front of the poop, her bow. */
export const STERN = -10.5;
export const POOP = -5;
export const BOW = 10.5;
/** How much higher the poop is than the deck, and how deep she goes under it (m). */
export const POOP_UP = 0.85;
/** The steps up to it: how far out from its front each begins, and how high. (Nobody takes more than half a metre at once.) */
export const POOP_STEPS = [[0.84, 0.29], [0.42, 0.57]] as const; // prettier-ignore
/** Half how wide they are. */
export const POOP_STAIR = 1.1;
const KEEL = -3.6;
/** The way in: a gap in her rail on the side towards the road. */
export const GAP = [-3.5, -1.9] as const;
/** How thick her side is. */
const THICK = 0.2;

const STATIONS = [STERN, -7.8, POOP, GAP[0], GAP[1], 2, 5, 7.6, 9.4, BOW];
const FEW = [STERN, POOP, 2, 6.5, 9.2, BOW];

/** Half how wide she is at a place along her. */
export function half(x: number): number {
  if (x <= 2) return 3.7 - 1.1 * ((2 - x) / 12.5) ** 2;
  return 3.7 * Math.sqrt(Math.max(0, 1 - ((x - 2) / 8.5) ** 2));
}
/** How high her rail is there: the main one, and the poop's. */
export const railAt = (x: number): number => 0.72 + 0.95 * Math.max(0, (x - 1) / 9.5) ** 2;
export const poopRail = (x: number): number => POOP_UP + 0.68 + 0.3 * ((POOP - x) / (POOP - STERN));

/** Between which two places the rail is left out, on the side towards the road (`side` 1). */
const open = (x0: number, side: number): boolean => side > 0 && x0 === GAP[0];

function hull(coarse: boolean): Soup {
  const s = new Soup(coarse ? 5 : 99);
  const { hull: up, stripe, low } = PAINT;
  for (let k = 0; k + 1 < STATIONS.length; k++) {
    const [x0, x1] = [STATIONS[k]!, STATIONS[k + 1]!];
    for (const side of [1, -1]) {
      const gap = open(x0, side);
      // Down her side: the rail, a little out to the yellow stripe, and in to the keel.
      const spots = (x: number): P[] => {
        const b = half(x);
        const out = b > 0 ? 1 : 0;
        const fwd = x > 5 ? (x - 5) * 0.22 : 0;
        return [
          [x, gap ? 0 : railAt(x), side * b],
          [x, -0.25, side * (b + 0.16 * out)],
          [x, -0.6, side * (b + 0.17 * out)],
          [x - fwd, KEEL, side * b * 0.72],
        ];
      };
      const [a, b] = [spots(x0), spots(x1)];
      [up, stripe, low].forEach((c, j) => {
        const p = side > 0 ? ([a[j]!, a[j + 1]!, b[j + 1]!, b[j]!] as const) : ([b[j]!, b[j + 1]!, a[j + 1]!, a[j]!] as const); // prettier-ignore
        quad(s, p, c);
      });
      const [i0, i1] = [Math.max(0, half(x0) - THICK), Math.max(0, half(x1) - THICK)];
      if (!gap) {
        // The inside of her rail, and its top, which wants a polish.
        const [r0, r1] = [railAt(x0), railAt(x1)];
        const q: [P, P, P, P] = [
          [x0, 0, side * i0],
          [x1, 0, side * i1],
          [x1, r1, side * i1],
          [x0, r0, side * i0],
        ];
        if (x0 >= POOP) quad(s, side > 0 ? [q[1], q[0], q[3], q[2]] : q, PAINT.inner);
        const o = (x: number) => half(x) + 0.08;
        const t: [P, P, P, P] = [
          [x0, r0 + 0.02, side * Math.max(0, i0 - 0.06)],
          [x1, r1 + 0.02, side * Math.max(0, i1 - 0.06)],
          [x1, r1 + 0.02, side * o(x1)],
          [x0, r0 + 0.02, side * o(x0)],
        ];
        if (x0 >= POOP) quad(s, side > 0 ? [t[0], t[3], t[2], t[1]] : t, PAINT.rail);
      }
      if (x1 > POOP) continue;
      // Her poop stands on that.
      const [r0, r1] = [poopRail(x0), poopRail(x1)];
      const wall: [P, P, P, P] = [
        [x0, railAt(x0), side * half(x0)],
        [x1, railAt(x1), side * half(x1)],
        [x1, r1, side * half(x1)],
        [x0, r0, side * half(x0)],
      ];
      quad(s, side > 0 ? wall : [wall[1], wall[0], wall[3], wall[2]], up);
      const inside: [P, P, P, P] = [
        [x0, POOP_UP, side * i0],
        [x1, POOP_UP, side * i1],
        [x1, r1, side * i1],
        [x0, r0, side * i0],
      ];
      quad(s, side > 0 ? [inside[1], inside[0], inside[3], inside[2]] : inside, PAINT.inner);
      const top: [P, P, P, P] = [
        [x0, r0 + 0.02, side * (i0 - 0.06)],
        [x1, r1 + 0.02, side * (i1 - 0.06)],
        [x1, r1 + 0.02, side * (half(x1) + 0.08)],
        [x0, r0 + 0.02, side * (half(x0) + 0.08)],
      ];
      quad(s, side > 0 ? [top[0], top[3], top[2], top[1]] : top, PAINT.rail);
    }
  }
  // Her decks, in planks.
  const strips = coarse ? 1 : 6;
  for (let k = 0; k + 1 < STATIONS.length; k++) {
    const [x0, x1] = [STATIONS[k]!, STATIONS[k + 1]!];
    const y = x1 <= POOP ? POOP_UP : 0;
    const [i0, i1] = [Math.max(0, half(x0) - THICK), Math.max(0, half(x1) - THICK)];
    // (At the gap the deck goes right to the edge.)
    const f = open(x0, 1) ? half(x0) : i0;
    const g = open(x0, 1) ? half(x1) : i1;
    for (let j = 0; j < strips; j++) {
      const [u, v] = [j / strips, (j + 1) / strips];
      const z = (a: number, b: number, t: number) => -a + (a + b) * t;
      quad(
        s,
        [
          [x0, y, z(i0, f, v)],
          [x1, y, z(i1, g, v)],
          [x1, y, z(i1, g, u)],
          [x0, y, z(i0, f, u)],
        ],
        j % 2 ? PAINT.deck2 : PAINT.deck,
      );
    }
  }
  const b = half(POOP) - THICK;
  quad(s, [[POOP, 0, b], [POOP, 0, -b], [POOP, POOP_UP, -b], [POOP, POOP_UP, b]], PAINT.hull); // prettier-ignore
  POOP_STEPS.forEach(([out, up], k) => {
    const low = k ? POOP_STEPS[k - 1]![1] : 0;
    s.box([POOP + out / 2, (low + up) / 2, 0], [out, up - low, POOP_STAIR * 2], PAINT.inner, 0, PAINT.deck);
  });
  stern(s);
  return s;
}

/** Her back: three windows with the light on, and a lantern's bracket over them. */
function stern(s: Soup): void {
  const b = half(STERN);
  const x = STERN;
  const line = [poopRail(x), -0.25, -0.6, KEEL];
  const wide = [b, b + 0.16, b + 0.17, b * 0.72];
  [PAINT.hull, PAINT.stripe, PAINT.low].forEach((c, j) => {
    const [y0, y1, w0, w1] = [line[j]!, line[j + 1]!, wide[j]!, wide[j + 1]!];
    quad(s, [[x, y1, -w1], [x, y1, w1], [x, y0, w0], [x, y0, -w0]], c); // prettier-ignore
  });
  const i = b - THICK;
  quad(s, [[x + 0.01, POOP_UP, i], [x + 0.01, POOP_UP, -i], [x + 0.01, line[0]!, -i], [x + 0.01, line[0]!, i]], PAINT.inner); // prettier-ignore
  for (const z of [-1.6, 0, 1.6]) {
    const pane = (w: number, y0: number, y1: number, off: number, c: Color) =>
      quad(s, [[x - off, y0, z - w], [x - off, y0, z + w], [x - off, y1, z + w], [x - off, y1, z - w]], c); // prettier-ignore
    pane(0.66, 0.02, 1.2, 0.05, PAINT.stripe);
    pane(0.5, 0.16, 1.06, 0.09, PAINT.glass);
    if (s.coarse) continue;
    s.box([x - 0.11, 0.61, z], [0.05, 0.9, 0.09], PAINT.stripe);
    s.box([x - 0.11, 0.61, z], [0.05, 0.09, 1], PAINT.stripe);
  }
}

/** Her portholes: brass rings, both sides, over the stripe. */
function portholes(coarse: boolean): Soup {
  const s = new Soup(coarse ? 5 : 99);
  for (const x of [-7.4, -4.4, 0, 2.6, 5.2])
    for (const side of [1, -1]) {
      const poop = x < POOP;
      const [y, r] = poop ? [0.78, 0.3] : [-1.25, 0.36];
      const deep = poop
        ? 0
        : 0.17 * (1 - (-0.6 - y) / (-0.6 - KEEL)) - half(x) * 0.28 * ((-0.6 - y) / (-0.6 - KEEL));
      const z = side * (half(x) + deep + 0.03);
      const slope = (half(x + 0.3) - half(x - 0.3)) / 0.6;
      const l = Math.hypot(1, slope, 0.25);
      disc(s, [x, y, z], [-slope / l, poop ? 0 : -0.25 / l, side / l], r, PAINT.glass, 9, { r: r + 0.15, c: PAINT.stripe }); // prettier-ignore
    }
  return s;
}

/** Seams between her planks: only for whoever stands before her. */
function seams(): Soup {
  const s = new Soup();
  const at = (x: number, t: number, side: number): P => {
    const b = half(x);
    const out = b > 0 ? 1 : 0;
    const fwd = x > 5 ? (x - 5) * 0.22 * t : 0;
    return [
      x - fwd,
      -0.6 + (KEEL + 0.6) * t,
      side * (b + 0.17 * out + (b * 0.72 - b - 0.17 * out) * t + 0.015),
    ];
  };
  for (const t of [0.13, 0.3, 0.47])
    for (const side of [1, -1])
      for (let k = 0; k + 1 < STATIONS.length; k++) {
        const [x0, x1] = [STATIONS[k]!, STATIONS[k + 1]!];
        const q = [
          at(x0, t, side),
          at(x0, t + 0.018, side),
          at(x1, t + 0.018, side),
          at(x1, t, side),
        ] as const;
        quad(s, side > 0 ? q : [q[3], q[2], q[1], q[0]], PAINT.seam);
      }
  return s;
}

function farHull(): Soup {
  const s = new Soup(5);
  for (let k = 0; k + 1 < FEW.length; k++) {
    const [x0, x1] = [FEW[k]!, FEW[k + 1]!];
    const rail = (x: number) => (x1 <= POOP ? poopRail(x) : railAt(x));
    for (const side of [1, -1]) {
      const p = (x: number, y: number, w = 1): P => [x, y, side * half(x) * w];
      const q = [p(x0, KEEL, 0.72), p(x1, KEEL, 0.72), p(x1, -0.6), p(x0, -0.6)] as const;
      const r = [p(x0, -0.6), p(x1, -0.6), p(x1, rail(x1)), p(x0, rail(x0))] as const;
      for (const [f, c] of [
        [q, PAINT.low],
        [r, PAINT.hull],
      ] as const)
        quad(s, side > 0 ? f : [f[1], f[0], f[3], f[2]], c);
    }
    // (Her deck as high as her rail: from the map that is a yellow line round it.)
    const [y0, y1] = x1 <= POOP ? [POOP_UP, POOP_UP] : [0.1, 0.1];
    const [a, b] = [half(x0), half(x1)];
    quad(s, [[x0, y0, a - 0.35], [x1, y1, Math.max(0, b - 0.35)], [x1, y1, -Math.max(0, b - 0.35)], [x0, y0, -a + 0.35]], PAINT.deck); // prettier-ignore
    for (const side of [1, -1]) {
      const t: [P, P, P, P] = [
        [x0, rail(x0), side * (a - 0.4)],
        [x1, rail(x1), side * Math.max(0, b - 0.4)],
        [x1, rail(x1), side * b],
        [x0, rail(x0), side * a],
      ];
      quad(s, side > 0 ? [t[0], t[3], t[2], t[1]] : t, PAINT.rail);
    }
  }
  const b = half(STERN);
  quad(s, [[STERN, KEEL, -b * 0.72], [STERN, KEEL, b * 0.72], [STERN, poopRail(STERN), b], [STERN, poopRail(STERN), -b]], PAINT.hull); // prettier-ignore
  const w = half(POOP);
  quad(
    s,
    [
      [POOP, 0, w],
      [POOP, 0, -w],
      [POOP, poopRail(POOP), -w],
      [POOP, poopRail(POOP), w],
    ],
    PAINT.hull,
  );
  return s;
}

// ---------------------------------------------------------------- masts and sails

/** Where her masts stand along her, and how high each part of them goes: as she lay, and as she stands. */
export const MAST = { x: 0.5, r: 0.27, foot: 2.35 };
export const MIZZEN = { x: -5.9, r: 0.18, foot: 1.9 };
/** The upper parts slide into the lowest one: so far each comes up (m). */
export const RISE = { mid: 3.4, top: 6.9, tip: 1.6, mizzen: 3 };
/** How a sail is turned: with the wind she would have, if there were any. */
export const BRACE = -1.02;

const pole = (y0: number, y1: number, r: number, end = r, coarse = false): Soup =>
  new Soup(coarse ? 5 : 99).pipe([0, y0, 0], [0, y1, 0], r, PAINT.mast, 7, end);

/** A square sail that hangs from y = 0, so wide and so high, with a belly; in stripes. */
function sail(wide: number, high: number, coarse: boolean): Soup {
  const s = new Soup();
  const [n, m] = [5, coarse ? 2 : 4];
  const at = (i: number, j: number): P => {
    const [u, v] = [i / n, j / m];
    const slim = 1 - 0.1 * Math.sin(v * Math.PI) + 0.06 * v;
    const belly = 0.95 * Math.sin(Math.min(1, v * 1.05) * Math.PI * 0.92) * (1 - 0.75 * (2 * u - 1) ** 2);
    return [belly, -high * v, (u - 0.5) * wide * slim];
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      quad(s, [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], i % 2 ? PAINT.sail : PAINT.red, true);
  return s;
}
const yard = (wide: number, y: number, coarse: boolean): Soup =>
  new Soup(coarse ? 5 : 99).pipe([0, y, -wide / 2], [0, y, wide / 2], 0.11, PAINT.mast, 5);

/** The barrel at the top of her mast. */
function nest(coarse: boolean): Soup {
  const s = new Soup(coarse ? 6 : 99);
  s.lathe([0, 0, 0], [[0, 0], [0.42, 0.02], [0.66, 0.26]], 8, PAINT.hull); // prettier-ignore
  s.lathe(
    [0, 0, 0],
    [
      [0.66, 0.26],
      [0.68, 0.42],
    ],
    8,
    PAINT.stripe,
  );
  s.lathe([0, 0, 0], [[0.68, 0.42], [0.66, 0.78], [0.54, 0.78], [0.5, 0.3], [0, 0.3]], 8, (y) => (y > 0.7 ? PAINT.rail : y > 0.4 ? PAINT.hull : PAINT.ink)); // prettier-ignore
  return s;
}

/** Her colours: a face with an eye patch, over two crossed lollies. It is smiling. */
function flag(): Soup {
  const s = new Soup();
  const [w, h] = [2, 1.3];
  // (Along −x from the mast, in two halves that hang a little.)
  const at = (u: number, v: number, off = 0): P => [
    -u * w,
    v * h - u * u * 0.1,
    Math.sin(u * 3.4) * 0.14 + off,
  ];
  for (let k = 0; k < 3; k++) {
    const [a, b] = [k / 3, (k + 1) / 3];
    quad(s, [at(b, 0), at(a, 0), at(a, 1), at(b, 1)], PAINT.navy, true);
  }
  for (const side of [1, -1]) {
    const q = (u: number, v: number): P => at(u, v, side * 0.05);
    const shape = (list: readonly (readonly [number, number])[], c: Color) =>
      plate(
        s,
        (side > 0 ? list : [...list].reverse()).map(([u, v]) => q(u, v)),
        c,
      );
    // (Its u runs away from the mast: to the left as one looks at it from the road's side.)
    shape([[0.64, 0.42], [0.5, 0.3], [0.36, 0.42], [0.34, 0.68], [0.42, 0.86], [0.58, 0.86], [0.66, 0.68]], PAINT.snow); // prettier-ignore
    const over = (list: readonly (readonly [number, number])[], c: Color) =>
      plate(
        s,
        (side > 0 ? list : [...list].reverse()).map(([u, v]) => at(u, v, side * 0.08)),
        c,
      );
    over([[0.6, 0.6], [0.52, 0.6], [0.52, 0.76], [0.6, 0.76]], PAINT.ink); // prettier-ignore
    over([[0.46, 0.63], [0.41, 0.63], [0.41, 0.72], [0.46, 0.72]], PAINT.ink); // prettier-ignore
    over([[0.58, 0.5], [0.5, 0.41], [0.42, 0.5], [0.5, 0.46]], PAINT.red); // prettier-ignore
    // The lollies.
    over([[0.78, 0.08], [0.75, 0.05], [0.33, 0.27], [0.36, 0.3]], PAINT.snow); // prettier-ignore
    over([[0.22, 0.08], [0.25, 0.05], [0.67, 0.27], [0.64, 0.3]].map(([u, v]) => [u!, v!] as const).reverse(), PAINT.snow); // prettier-ignore
  }
  return s;
}
const farFlag = (): Soup =>
  quad(new Soup(), [[-2, 0, 0], [0, 0, 0], [0, 1.3, 0], [-2, 1.3, 0]], PAINT.navy, true); // prettier-ignore

/** The three-cornered one over her poop, with a patch on it. */
function lateen(coarse: boolean): Soup {
  const s = new Soup();
  const [a, b, c]: [P, P, P] = [[-0.2, 0, 0], [-0.2, -2.5, 0], [-4.4, -2.2, 0]]; // prettier-ignore
  const n = coarse ? 1 : 3;
  const at = (t: number, u: number): P => {
    const p = [0, 1, 2].map((i) => a[i]! + (b[i]! + (c[i]! - b[i]!) * u - a[i]!) * t);
    return [p[0]!, p[1]!, 0.7 * Math.sin(u * Math.PI) * t * (1.1 - t * 0.6)];
  };
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < n; i++) {
      const [t0, t1, u0, u1] = [j / 3, (j + 1) / 3, i / n, (i + 1) / n];
      quad(s, [at(t0, u1), at(t1, u1), at(t1, u0), at(t0, u0)], j % 2 ? PAINT.red : PAINT.sail, true);
    }
  if (!coarse)
    quad(s, [[-1.6, -1.95, 0.8], [-1, -2, 0.7], [-0.96, -1.45, 0.62], [-1.56, -1.4, 0.7]], PAINT.sky, true); // prettier-ignore
  return s;
}

/** The pole in front of her bow. */
const sprit = (coarse: boolean): Soup =>
  new Soup(coarse ? 5 : 99).pipe([9.2, 0.95, 0], [13.4, 2.45, 0], 0.17, PAINT.mast, 6, 0.1);

/** Ropes from her sides to her masts, for whoever would climb them. */
function shrouds(): Soup {
  const s = new Soup();
  for (const side of [1, -1])
    for (const dx of [-1.1, 0, 1.1]) {
      const x = MAST.x + dx;
      s.pipe([x, railAt(x), side * (half(x) - 0.05)], [MAST.x, 5.7, 0], 0.035, PAINT.rope, 3);
    }
  for (const side of [1, -1])
    for (let k = 1; k < 7; k++) {
      const t = k / 9;
      const at = (dx: number): P => {
        const x = MAST.x + dx;
        const [y, z] = [railAt(x), side * (half(x) - 0.05)];
        return [x + (MAST.x - x) * t, y + (5.7 - y) * t, z * (1 - t)];
      };
      s.pipe(at(-1.1), at(1.1), 0.025, PAINT.rope, 3);
    }
  return s;
}

/** What she is made of, by name: how it looks, and from how near. */
export function shipBits(slim: boolean) {
  const bit = (soup: Soup, on = ALL): Bit => ({ soup, on });
  return {
    hull: bit(hull(slim), NEAR),
    hullFar: bit(farHull(), FAR),
    portholes: bit(portholes(slim), NEAR),
    seams: bit(seams(), FOOT),
    mast: bit(pole(-0.4, MAST.foot, MAST.r, MAST.r * 0.95, slim)),
    mastMid: bit(pole(-1.6, 2.7, 0.21, 0.19, slim)),
    mastTop: bit(pole(-1.7, 2.4, 0.15, 0.13, slim)),
    mastTip: bit(pole(0.6, 3.2, 0.1, 0.08, slim)),
    knob: bit(new Soup(slim ? 6 : 99).egg([0, 3.24, 0], [0.24, 0.24, 0.24], PAINT.gold, 8, 5)),
    nest: bit(nest(slim)),
    flag: bit(flag(), NEAR),
    flagFar: bit(farFlag(), FAR),
    main: bit(sail(7.2, 3.3, slim)),
    mainYard: bit(yard(7.6, 0, slim)),
    course: bit(sail(5.2, 2.3, slim)),
    courseYard: bit(yard(5.6, 0, slim)),
    mizzen: bit(pole(-0.3, MIZZEN.foot, MIZZEN.r, MIZZEN.r, slim)),
    mizzenTop: bit(pole(-1.4, 2.15, 0.13, 0.1, slim)),
    lateen: bit(lateen(slim)),
    sprit: bit(sprit(slim)),
    shrouds: bit(shrouds(), slim ? FOOT : NEAR),
  } satisfies Record<string, Bit>;
}

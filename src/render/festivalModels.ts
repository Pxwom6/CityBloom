/**
 * What stands at a festival (City Life, feature 3), made in code as the game's other small things are:
 * stalls, a stage, the cake, the fir tree, blossom, hay, pumpkins, a carousel, bunting and people. The
 * whole fair is merged into one mesh when it opens (`Merger`), so a street of stalls costs one draw call.
 * Local space is a building's: x along the front, the front facing −z, y up.
 */
import { BufferAttribute, BufferGeometry, Color } from 'three';
import { ModelBuilder, type ModelData } from './assets/builder';
import type { PropKind, StallKind } from './festivalPlan';

const C = (hex: string) => new Color(hex);
const WOOD = C('#a87a52');
const WOOD_DARK = C('#7f5838');
const CREAM = C('#fbf4e4');
const WHITE = C('#ffffff');
const LEAF = C('#4f9a45');
const FIR = C('#2f6b46');
const FIR_LIGHT = C('#3f8156');
const GOLD = C('#f5c542');
const IRON = C('#4a4f55');
const HAY = C('#e3bf62');
const HAY_DARK = C('#c79f45');
const PUMPKIN = C('#ea7a24');
const PUMPKIN_DARK = C('#cf641a');
const PINK = C('#f7b6cc');
const PINK_DEEP = C('#ee8fb0');
const STONE = C('#d9d3c6');

/** The awnings', balloons' and pennants' colours, the same six everywhere. */
export const BRIGHT = ['#e0483e', '#2f7fd6', '#f2b430', '#3aa35c', '#8e5bb5', '#ef7a2c'].map(C);
/** Each festival's own, over the plain six: a day of pink, a night of gold. */
export const DRESS: Record<string, readonly Color[]> = {
  blossom: ['#ee8fb0', '#f7c4d4', '#8ec07c', '#f2d16b', '#ee8fb0', '#b48fd0'].map(C),
  harvest: ['#e0782a', '#c94c3a', '#d9a531', '#8c9a3c', '#a85a32', '#e0782a'].map(C),
  lights: ['#c23b3b', '#2f7a53', '#c23b3b', '#e2b23c', '#2f7a53', '#3c6fb0'].map(C),
  newyear: ['#2f4fa8', '#e2b23c', '#7a49b8', '#e2b23c', '#2f4fa8', '#c23b6b'].map(C),
};

/** A light on a model: where, what colour, how big a glow (m). */
export interface Lamp {
  x: number;
  y: number;
  z: number;
  c: Color;
  r: number;
}
export interface Made {
  model: ModelData;
  lamps: Lamp[];
}

/** A round thing: rings of a sphere, squashed to `ky`. */
function blob(
  m: ModelBuilder,
  x: number,
  y: number,
  z: number,
  r: number,
  col: Color,
  ky = 1,
  sides = 7,
): void {
  const rings = 4;
  for (let k = 0; k < rings; k++) {
    const a0 = -Math.PI / 2 + (k / rings) * Math.PI;
    const a1 = -Math.PI / 2 + ((k + 1) / rings) * Math.PI;
    m.frustum(
      x,
      z,
      Math.max(0.001, r * Math.cos(a0)),
      Math.max(0.001, r * Math.cos(a1)),
      y + r * ky * Math.sin(a0),
      y + r * ky * Math.sin(a1),
      col,
      sides,
      false,
    );
  }
}

/** What each kind of stall has on its counter. */
const GOODS: Record<StallKind, { cols: Color[]; round: boolean }> = {
  food: { cols: [C('#d98a3d'), C('#e8c27a'), C('#b5532f')], round: false },
  sweets: { cols: [C('#f29ac0'), C('#8fd3ee'), C('#f7e08a'), C('#ffffff')], round: true },
  harvest: { cols: [PUMPKIN, C('#c9382f'), C('#7fae45'), C('#d9b13f')], round: true },
  flowers: { cols: [C('#ee6f9a'), C('#f7d154'), C('#9b7fd1'), C('#ffffff')], round: true },
  gifts: { cols: [C('#3f8fd6'), C('#d94a4a'), C('#4fae66'), C('#f2c037')], round: false },
  drinks: { cols: [C('#7a4a2b'), C('#f3ead8'), C('#c0392b')], round: false },
};

/**
 * A stall: a counter of goods under a striped awning, somebody behind it, two bulbs over the front. `bare`: nothing lies on
 * it, and its top is of this colour.
 */
export function stall(kind: StallKind, awning: Color, bare?: Color): Made {
  const m = new ModelBuilder();
  const w = 1.35;
  for (const x of [-w, w])
    for (const z of [-0.95, 0.85])
      m.box(x - 0.05, x + 0.05, 0, z < 0 ? 2.15 : 2.5, z - 0.05, z + 0.05, WOOD_DARK);
  m.box(-w, w, 0, 0.95, -0.98, -0.42, WOOD, bare ?? CREAM);
  // A cloth down the front in the awning's colour, scalloped by leaving gaps.
  for (let i = 0; i < 6; i++) {
    const x = -w + (i * w) / 3;
    m.box(x, x + w / 3, 0.5 - (i % 2) * 0.12, 0.96, -1.02, -0.98, i % 2 ? WHITE : awning);
  }
  // Striped awning, sloping to the front and hanging over it.
  for (let i = 0; i < 6; i++) {
    const x0 = -w - 0.15 + (i * (w + 0.15)) / 3;
    const x1 = x0 + (w + 0.15) / 3;
    const c = i % 2 ? WHITE : awning;
    m.quad([x0, 2.05, -1.45], [x0, 2.6, 0.95], [x1, 2.6, 0.95], [x1, 2.05, -1.45], c);
    m.quad([x0, 2.05, -1.45], [x1, 2.05, -1.45], [x1, 1.99, -1.45], [x0, 1.99, -1.45], c);
    m.quad([x0, 1.75, -1.45], [x0, 2.05, -1.45], [x1, 2.05, -1.45], [x1, 1.75, -1.45], c);
    m.quad([x0, 2.05, -1.45], [x1, 2.05, -1.45], [x1, 2.6, 0.95], [x0, 2.6, 0.95], c);
  }
  const g = GOODS[kind];
  for (let i = 0; i < 7 && !bare; i++) {
    const x = -1.1 + i * 0.37;
    const c = g.cols[i % g.cols.length]!;
    if (g.round) blob(m, x, 1.07, -0.7 + (i % 2) * 0.14, 0.14, c, 1, 5);
    else m.box(x - 0.12, x + 0.12, 0.95, 1.12 + (i % 3) * 0.08, -0.84, -0.58, c);
  }
  return {
    model: m.build(),
    lamps: [
      { x: -0.8, y: 1.9, z: -1.1, c: C('#ffd27a'), r: 0.95 },
      { x: 0.8, y: 1.9, z: -1.1, c: C('#ffd27a'), r: 0.95 },
    ],
  };
}

export function pole(h: number): Made {
  const m = new ModelBuilder();
  m.box(-0.07, 0.07, 0, h, -0.07, 0.07, C('#f3ead8'));
  m.box(-0.13, 0.13, h, h + 0.2, -0.13, 0.13, GOLD);
  return { model: m.build(), lamps: [] };
}

function stage(): Made {
  const m = new ModelBuilder();
  const red = C('#b8413a');
  m.box(-2.9, 2.9, 0, 0.7, -1.7, 1.7, WOOD_DARK, WOOD);
  m.box(-2.9, 2.9, 0.7, 3.5, 1.5, 1.7, C('#2f4f8f'));
  for (const x of [-2.8, 2.8]) {
    m.box(x - 0.1, x + 0.1, 0.7, 3.7, -1.6, -1.4, IRON);
    m.box(x - 0.1, x + 0.1, 0.7, 3.7, 1.35, 1.55, IRON);
    // Speakers.
    m.box(x - 0.35, x + 0.35, 0.7, 1.9, -1.3, -0.7, C('#2b2d31'));
  }
  m.gable(-2.9, 2.9, -1.7, 1.7, 3.6, 0.8, red, CREAM, true, 0.3);
  // A drum kit and a keyboard.
  m.cylinder(1.1, 0.6, 0.38, 0.7, 1.3, red, 8, CREAM);
  m.cylinder(1.75, 0.35, 0.22, 0.95, 1.2, C('#e9e4d8'), 7, CREAM);
  m.box(-1.95, -0.95, 1.35, 1.47, -0.35, -0.05, C('#22252b'), CREAM);
  const lamps: Lamp[] = [];
  for (let i = 0; i < 5; i++)
    lamps.push({ x: -2.2 + i * 1.1, y: 3.5, z: -1.65, c: BRIGHT[i]!.clone(), r: 1.3 });
  return { model: m.build(), lamps };
}

/** The town's birthday cake, on a cart, and its candles. */
function cake(): Made {
  const m = new ModelBuilder();
  const choc = C('#7a4a2b');
  m.box(-2.1, 2.1, 0.35, 0.6, -2.1, 2.1, WOOD, CREAM);
  for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) m.cylinder(x, z, 0.34, 0, 0.36, IRON, 7);
  const tiers: [number, number, number, Color, Color][] = [
    [1.85, 0.6, 1.75, PINK, WHITE],
    [1.3, 1.75, 2.75, CREAM, C('#ee6f8f')],
    [0.78, 2.75, 3.6, choc, WHITE],
  ];
  for (const [r, y0, y1, side, ice] of tiers) {
    m.cylinder(0, 0, r, y0, y1, side, 14, ice);
    // Icing run down the side, a drip in every other place.
    for (let i = 0; i < 14; i++) {
      const a = ((i + 0.5) / 14) * Math.PI * 2;
      const drop = i % 2 ? 0.18 : 0.42;
      blob(m, Math.cos(a) * r, y1 - drop / 2, Math.sin(a) * r, 0.16, ice, drop / 0.32, 5);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      blob(m, Math.cos(a) * (r - 0.2), y1 + 0.08, Math.sin(a) * (r - 0.2), 0.13, BRIGHT[i % 6]!, 1, 5);
    }
  }
  const lamps: Lamp[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const x = Math.cos(a) * 0.45;
    const z = Math.sin(a) * 0.45;
    m.cylinder(x, z, 0.06, 3.6, 4.35, BRIGHT[i % 6]!, 5);
    m.frustum(x, z, 0.07, 0.01, 4.38, 4.65, C('#ffb545'), 5);
    lamps.push({ x, y: 4.5, z, c: C('#ffb04a'), r: 0.8 });
  }
  return { model: m.build(), lamps };
}

/** A tall fir wired up from top to bottom, with a star. */
function fir(): Made {
  const m = new ModelBuilder();
  m.cylinder(0, 0, 0.22, 0, 1.1, WOOD_DARK, 6);
  const rows: [number, number, number, number][] = [
    [2.35, 1.35, 0.9, 3.0],
    [1.95, 1.05, 2.4, 4.4],
    [1.5, 0.7, 3.8, 5.7],
    [1.05, 0.02, 5.1, 7.4],
  ];
  for (const [i, [r0, r1, y0, y1]] of rows.entries())
    m.frustum(0, 0, r0, r1, y0, y1, i % 2 ? FIR_LIGHT : FIR, 9);
  for (let i = 0; i < 5; i++) {
    // The star: five spikes.
    const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    const p = (r: number, b: number, z: number) => [Math.cos(b) * r, 7.7 - Math.sin(b) * r, z];
    const q = Math.PI / 5;
    for (const z of [-0.07, 0.07]) {
      const [u, v] = z < 0 ? [a - q, a + q] : [a + q, a - q];
      m.tri(p(0.55, a, z), p(0.24, v, z), [0, 7.7, z * 2], 0, 0, Math.sign(z), GOLD);
      m.tri(p(0.24, u, z), p(0.55, a, z), [0, 7.7, z * 2], 0, 0, Math.sign(z), GOLD);
    }
  }
  const lamps: Lamp[] = [{ x: 0, y: 7.7, z: 0, c: C('#ffe08a'), r: 1.5 }];
  const cols = ['#ff6b5e', '#ffd36b', '#7fd0ff', '#8dffa0', '#ffd36b'].map(C);
  const turns = 5.5;
  const n = 46;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const y = 1.1 + 6 * k;
    const r = 2.35 * (1 - k * 0.93) + 0.1;
    const a = k * turns * Math.PI * 2;
    lamps.push({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, c: cols[i % cols.length]!, r: 0.55 });
  }
  return { model: m.build(), lamps };
}

/** A blossom tree in a tub. */
function blossom(): Made {
  const m = new ModelBuilder();
  m.frustum(0, 0, 0.45, 0.6, 0, 0.55, C('#b86f4c'), 8);
  m.cylinder(0, 0, 0.11, 0.5, 1.9, WOOD_DARK, 5);
  const puffs: [number, number, number, number, Color][] = [
    [0, 2.65, 0, 0.95, PINK],
    [0.65, 2.25, 0.25, 0.62, PINK_DEEP],
    [-0.62, 2.35, -0.2, 0.68, C('#fbd3df')],
    [0.1, 2.2, -0.65, 0.6, PINK],
    [-0.15, 3.3, 0.1, 0.6, C('#fbd3df')],
  ];
  for (const [x, y, z, r, c] of puffs) blob(m, x, y, z, r, c, 0.86);
  return { model: m.build(), lamps: [] };
}

function rug(colour: Color): Made {
  const m = new ModelBuilder();
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const x = -1.2 + i * 0.6;
      const z = -1.2 + j * 0.6;
      m.quad(
        [x, 0.03, z],
        [x, 0.03, z + 0.6],
        [x + 0.6, 0.03, z + 0.6],
        [x + 0.6, 0.03, z],
        (i + j) % 2 ? WHITE : colour,
      );
    }
  m.box(-0.3, 0.3, 0.03, 0.36, -0.2, 0.2, WOOD, HAY);
  m.cylinder(0.55, 0.2, 0.09, 0.03, 0.2, WHITE, 6);
  return { model: m.build(), lamps: [] };
}

function hay(): Made {
  const m = new ModelBuilder();
  m.box(-1.0, 0, 0, 0.62, -0.4, 0.4, HAY_DARK, HAY);
  m.box(0.05, 1.05, 0, 0.62, -0.42, 0.38, HAY_DARK, HAY);
  m.box(-0.5, 0.52, 0.62, 1.22, -0.38, 0.42, HAY_DARK, HAY);
  blob(m, 0.75, 0.86, 0, 0.27, PUMPKIN, 0.8);
  m.cylinder(0.75, 0, 0.04, 1.02, 1.16, LEAF, 4);
  return { model: m.build(), lamps: [] };
}

function pumpkins(): Made {
  const m = new ModelBuilder();
  const at: [number, number, number][] = [
    [0, 0, 0.42],
    [0.66, 0.2, 0.3],
    [-0.55, 0.32, 0.33],
    [0.2, -0.62, 0.25],
    [-0.4, -0.42, 0.22],
  ];
  for (const [i, [x, z, r]] of at.entries()) {
    blob(m, x, r * 0.72, z, r, i % 2 ? PUMPKIN_DARK : PUMPKIN, 0.78, 8);
    m.cylinder(x, z, r * 0.13, r * 1.35, r * 1.75, LEAF, 4);
  }
  // One is carved, and lit.
  return { model: m.build(), lamps: [{ x: 0, y: 0.35, z: -0.44, c: C('#ffa236'), r: 0.7 }] };
}

function snowman(): Made {
  const m = new ModelBuilder();
  const snow = C('#f4f8fb');
  blob(m, 0, 0.5, 0, 0.58, snow, 0.95, 9);
  blob(m, 0, 1.2, 0, 0.4, snow, 0.95, 9);
  blob(m, 0, 1.72, 0, 0.27, snow, 1, 8);
  m.frustum(0, -0.33, 0.06, 0.01, 1.7, 1.74, PUMPKIN, 4);
  m.box(-0.05, 0.05, 1.66, 1.74, -0.5, -0.25, PUMPKIN);
  m.cylinder(0, 0, 0.32, 1.92, 1.97, C('#2b2d31'), 9);
  m.cylinder(0, 0, 0.2, 1.97, 2.28, C('#2b2d31'), 9);
  m.cylinder(0, 0, 0.3, 1.42, 1.54, C('#c23b3b'), 9);
  return { model: m.build(), lamps: [] };
}

/** A clipped little fir in a tub: what stands there when it hasn't snowed. */
function planter(): Made {
  const m = new ModelBuilder();
  m.frustum(0, 0, 0.38, 0.5, 0, 0.5, C('#b86f4c'), 8);
  m.frustum(0, 0, 0.62, 0.3, 0.5, 1.4, FIR, 8);
  m.frustum(0, 0, 0.45, 0.01, 1.2, 2.2, FIR_LIGHT, 8);
  const lamps: Lamp[] = [];
  for (let i = 0; i < 9; i++) {
    const k = i / 8;
    const a = k * 15;
    const r = 0.62 * (1 - k) + 0.06;
    lamps.push({ x: Math.cos(a) * r, y: 0.65 + 1.5 * k, z: Math.sin(a) * r, c: C('#ffe0a0'), r: 0.4 });
  }
  return { model: m.build(), lamps };
}

function balloons(): Made {
  const m = new ModelBuilder();
  m.box(-0.14, 0.14, 0, 0.2, -0.14, 0.14, IRON);
  const at: [number, number, number][] = [
    [0, 3.1, 0],
    [0.42, 2.7, 0.12],
    [-0.4, 2.75, 0.1],
    [0.12, 2.45, -0.38],
    [-0.12, 2.4, 0.42],
  ];
  for (const [i, [x, y, z]] of at.entries()) {
    blob(m, x, y, z, 0.32, BRIGHT[i]!, 1.18);
    m.quad(
      [x * 0.1, 0.2, 0],
      [x - 0.012, y - 0.36, z],
      [x + 0.012, y - 0.36, z],
      [x * 0.1 + 0.02, 0.2, 0],
      WHITE,
    );
    m.quad(
      [x * 0.1 + 0.02, 0.2, 0],
      [x + 0.012, y - 0.36, z],
      [x - 0.012, y - 0.36, z],
      [x * 0.1, 0.2, 0],
      WHITE,
    );
  }
  return { model: m.build(), lamps: [] };
}

/** Half the way across a street: red and white boards on two feet, an amber lamp at each end. */
function barrier(half: number): Made {
  const m = new ModelBuilder();
  const red = C('#d8402f');
  const n = Math.max(3, Math.round(half / 0.4));
  for (const y of [0.55, 0.95])
    for (let i = 0; i < n; i++) {
      const x0 = -half / 2 + (half * i) / n;
      m.box(x0, x0 + half / n, y, y + 0.26, -0.04, 0.04, i % 2 ? WHITE : red);
    }
  for (const x of [-half / 2 + 0.15, half / 2 - 0.15]) {
    m.box(x - 0.05, x + 0.05, 0, 1.24, -0.04, 0.04, IRON);
    m.box(x - 0.06, x + 0.06, 0, 0.07, -0.35, 0.35, IRON);
    m.box(x - 0.09, x + 0.09, 1.24, 1.42, -0.07, 0.07, C('#ffb02e'));
  }
  return {
    model: m.build(),
    lamps: [-1, 1].map((k) => ({ x: k * (half / 2 - 0.15), y: 1.34, z: 0, c: C('#ffa52a'), r: 0.6 })),
  };
}

/** The merry-go-round's still part: its floor and the step up to it. */
function carouselBase(): Made {
  const m = new ModelBuilder();
  m.cylinder(0, 0, 3.3, 0, 0.2, C('#b8413a'), 18, STONE);
  return { model: m.build(), lamps: [] };
}

/** The part that turns: the floor, the horses on their poles, and the striped roof. */
export function carouselTop(): Made {
  const m = new ModelBuilder();
  m.cylinder(0, 0, 3, 0.2, 0.42, CREAM, 18, C('#e9d6b0'));
  m.cylinder(0, 0, 0.5, 0.42, 3.4, C('#f3d37a'), 10);
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const c = i % 2 ? WHITE : C('#d8483e');
    const p = (r: number, a: number, y: number) => [Math.cos(a) * r, y, Math.sin(a) * r];
    m.quad(p(3.3, a0, 3.2), p(0.2, a0, 4.6), p(0.2, a1, 4.6), p(3.3, a1, 3.2), c);
    m.quad(p(3.3, a0, 2.85), p(3.3, a0, 3.2), p(3.3, a1, 3.2), p(3.3, a1, 2.85), i % 2 ? GOLD : c);
    m.quad(p(3.3, a1, 3.2), p(3.3, a0, 3.2), p(3.3, a0, 2.85), p(3.3, a1, 2.85), c);
  }
  blob(m, 0, 4.75, 0, 0.24, GOLD);
  const horses = 8;
  const lamps: Lamp[] = [];
  for (let i = 0; i < horses; i++) {
    const a = (i / horses) * Math.PI * 2;
    const x = Math.cos(a) * 2.35;
    const z = Math.sin(a) * 2.35;
    const y = 1.0 + (i % 2) * 0.28;
    const c = [WHITE, C('#6b4a33'), C('#d9a066'), C('#3f4450')][i % 4]!;
    m.cylinder(x, z, 0.045, 0.42, 3.2, GOLD, 5);
    // A horse is a long box and a neck, facing the way it goes round.
    const f = [-Math.sin(a), Math.cos(a)] as const;
    const at = (u: number, v: number, h: number) => [x + f[0] * u - f[1] * v, h, z + f[1] * u + f[0] * v];
    const box = (u0: number, u1: number, v: number, y0: number, y1: number, col: Color) => {
      m.quad(at(u0, -v, y1), at(u1, -v, y1), at(u1, v, y1), at(u0, v, y1), col);
      m.quad(at(u0, v, y0), at(u0, v, y1), at(u1, v, y1), at(u1, v, y0), col);
      m.quad(at(u1, -v, y0), at(u1, -v, y1), at(u0, -v, y1), at(u0, -v, y0), col);
      m.quad(at(u1, v, y0), at(u1, v, y1), at(u1, -v, y1), at(u1, -v, y0), col);
      m.quad(at(u0, -v, y0), at(u0, -v, y1), at(u0, v, y1), at(u0, v, y0), col);
    };
    box(-0.55, 0.45, 0.17, y, y + 0.42, c);
    box(0.32, 0.6, 0.1, y + 0.3, y + 0.95, c);
    box(-0.12, 0.2, 0.19, y + 0.36, y + 0.5, BRIGHT[i % 6]!);
    lamps.push({
      x: Math.cos(a + 0.39) * 3.32,
      y: 3.02,
      z: Math.sin(a + 0.39) * 3.32,
      c: C('#ffdf94'),
      r: 0.9,
    });
  }
  return { model: m.build(), lamps };
}

/** A striped tent for the prize marrows. */
function marquee(): Made {
  const m = new ModelBuilder();
  const n = 8;
  const w = 3;
  for (let i = 0; i < n; i++) {
    const x0 = -w + (i * 2 * w) / n;
    const x1 = x0 + (2 * w) / n;
    const c = i % 2 ? CREAM : C('#d9772c');
    m.quad([x0, 2.1, -2.3], [x0, 3.6, 0], [x1, 3.6, 0], [x1, 2.1, -2.3], c);
    m.quad([x1, 2.1, 2.3], [x1, 3.6, 0], [x0, 3.6, 0], [x0, 2.1, 2.3], c);
    m.quad([x0, 1.75, -2.3], [x0, 2.1, -2.3], [x1, 2.1, -2.3], [x1, 1.75, -2.3], c);
    m.quad([x1, 0, 2.3], [x1, 2.1, 2.3], [x0, 2.1, 2.3], [x0, 0, 2.3], c);
  }
  for (const x of [-w, w]) {
    const out = Math.sign(x);
    const a = [x, 0, -2.3];
    const b = [x, 0, 2.3];
    m.quad(
      ...((out > 0 ? [b, [x, 2.1, 2.3], [x, 2.1, -2.3], a] : [a, [x, 2.1, -2.3], [x, 2.1, 2.3], b]) as [
        number[],
        number[],
        number[],
        number[],
      ]),
      CREAM,
    );
    m.tri([x, 2.1, -2.3], [x, 2.1, 2.3], [x, 3.6, 0], out, 0, 0, CREAM);
  }
  // The table, and what is on it.
  m.box(-2.2, 2.2, 0, 0.9, -0.5, 0.4, WOOD, CREAM);
  for (let i = 0; i < 6; i++)
    blob(m, -1.8 + i * 0.72, 1.08, -0.1, 0.17 + (i % 3) * 0.06, i % 2 ? PUMPKIN : LEAF, 0.8);
  return {
    model: m.build(),
    lamps: [-1.6, 0, 1.6].map((x) => ({ x, y: 2, z: -2.2, c: C('#ffcf7a'), r: 1.1 })),
  };
}

export function prop(kind: PropKind, size: number, colour: number, snowy: boolean): Made {
  if (kind === 'stage') return stage();
  if (kind === 'cake') return cake();
  if (kind === 'fir') return fir();
  if (kind === 'blossom') return blossom();
  if (kind === 'rug') return rug(DRESS.blossom![colour % 6]!);
  if (kind === 'hay') return hay();
  if (kind === 'pumpkins') return pumpkins();
  if (kind === 'snowman') return snowy ? snowman() : planter();
  if (kind === 'balloons') return balloons();
  if (kind === 'barrier') return barrier(size);
  if (kind === 'carousel') return carouselBase();
  if (kind === 'marquee') return marquee();
  return planter();
}

interface Point3 {
  x: number;
  y: number;
  z: number;
}
const tint = new Color();

/** What is in a light of its own says so in the number that says what sways: it hangs on no string. */
export const LIT = 0.4;

/** Many models put down and turned, as one mesh's worth of triangles. */
export class Merger {
  private pos: number[] = [];
  private nrm: number[] = [];
  private col: number[] = [];
  private sways: number[] = [];
  readonly lamps: Lamp[] = [];

  /** `lit`: how far it is in a light of its own (`fairMaterial`, for whoever asks for it). */
  add(made: Made, at: { x: number; y: number; z: number }, yaw: number, k = 1, lit = 0): void {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    const { pos, nrm, col } = made.model;
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i]! * k;
      const z = pos[i + 2]! * k;
      this.pos.push(at.x + x * c + z * s, at.y + pos[i + 1]! * k, at.z - x * s + z * c);
      this.nrm.push(nrm[i]! * c + nrm[i + 2]! * s, nrm[i + 1]!, -nrm[i]! * s + nrm[i + 2]! * c);
      this.col.push(col[i]!, col[i + 1]!, col[i + 2]!);
      this.sways.push(lit * LIT);
    }
    for (const l of made.lamps)
      this.lamps.push({
        x: at.x + (l.x * c + l.z * s) * k,
        y: at.y + l.y * k,
        z: at.z + (-l.x * s + l.z * c) * k,
        c: l.c,
        r: l.r * Math.sqrt(k),
      });
  }

  private corner(x: number, y: number, z: number, n: readonly [number, number, number], c: Color): void {
    this.pos.push(x, y, z);
    this.nrm.push(...n);
    this.col.push(c.r, c.g, c.b);
    // (Everything on a string sways with it: `SWAY`.)
    this.sways.push(1);
  }

  /** A string from point to point: a ribbon as thin as a pixel close to. */
  line(points: readonly Point3[], col: Color, w = 0.03): void {
    const up = [0, 1, 0] as const;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      const v = [
        [a.x, a.y - w, a.z],
        [b.x, b.y - w, b.z],
        [b.x, b.y + w, b.z],
        [a.x, a.y + w, a.z],
      ] as const;
      for (const k of [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]) this.corner(...v[k]!, up, col);
    }
  }

  /** Bunting: a three-cornered flag hung between each two points, `drop` metres deep, in these colours by turns. */
  pennants(points: readonly Point3[], cols: readonly Color[], drop = 0.62): void {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      const c = cols[i % cols.length]!;
      const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const n = [-(b.z - a.z) / len, 0.45, (b.x - a.x) / len] as const;
      const back = [-n[0], 0.45, -n[2]] as const;
      // (A little gap between one and the next.)
      const p = { x: a.x + (b.x - a.x) * 0.1, y: a.y + (b.y - a.y) * 0.1, z: a.z + (b.z - a.z) * 0.1 };
      const q = { x: a.x + (b.x - a.x) * 0.9, y: a.y + (b.y - a.y) * 0.9, z: a.z + (b.z - a.z) * 0.9 };
      const t = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - drop, z: (a.z + b.z) / 2 };
      this.corner(p.x, p.y, p.z, n, c);
      this.corner(t.x, t.y, t.z, n, c);
      this.corner(q.x, q.y, q.z, n, c);
      this.corner(p.x, p.y, p.z, back, c);
      this.corner(q.x, q.y, q.z, back, c);
      this.corner(t.x, t.y, t.z, back, c);
    }
  }

  /** A paper lantern or pompom hung from a string. */
  ball(at: Point3, r: number, c: Color, tall = 1.15): void {
    const m = new ModelBuilder();
    blob(m, 0, 0, 0, r, c, tall, 7);
    const { pos, nrm, col } = m.build();
    for (let i = 0; i < pos.length; i += 3)
      this.corner(
        at.x + pos[i]!,
        at.y - r * tall - 0.06 + pos[i + 1]!,
        at.z + pos[i + 2]!,
        [nrm[i]!, nrm[i + 1]!, nrm[i + 2]!],
        // (Not the builder's shading at the foot of a wall: this hangs in the air.)
        tint.setRGB(col[i]! / 0.78, col[i + 1]! / 0.78, col[i + 2]! / 0.78),
      );
  }

  get triangles(): number {
    return this.pos.length / 9;
  }
  /** Where the next thing begins. */
  get corners(): number {
    return this.pos.length / 3;
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nrm), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('aSway', new BufferAttribute(new Float32Array(this.sways), 1));
    g.computeBoundingSphere();
    return g;
  }
}

/** Parts of a person that take a colour of their own (`aPart`): the shirt, the hair, the skin, the scarf. */
export const PART = { own: 0, shirt: 1, hair: 2, skin: 3, scarf: 4, seat: 5, face: 6, waves: 10 } as const;

/** The corners of a person without arms or a scarf, four boxes of ten triangles: from far off nobody sees the difference. */
export const PERSON_THIN = 4 * 10 * 3;

/** A person 1.75 m tall facing +x, as the ones on the pavements but with arms, hair and a scarf. */
export function personGeometry(): BufferGeometry {
  const parts: number[] = [];
  const pos: number[] = [];
  const nrm: number[] = [];
  const col: number[] = [];
  const box = (part: number, c: Color, ...b: [number, number, number, number, number, number]) => {
    const m = new ModelBuilder();
    m.box(b[0], b[1], b[2], b[3], b[4], b[5], c);
    const d = m.build();
    pos.push(...d.pos);
    nrm.push(...d.nrm);
    // (Tinted parts keep only their shading.)
    col.push(...d.col);
    for (let i = 0; i < d.pos.length / 3; i++) parts.push(part);
  };
  box(PART.own, C('#3a3f4a'), -0.12, 0.12, 0, 0.85, -0.17, 0.17);
  box(PART.shirt, WHITE, -0.15, 0.15, 0.85, 1.4, -0.22, 0.22);
  box(PART.skin, WHITE, -0.12, 0.12, 1.47, 1.72, -0.11, 0.11);
  box(PART.hair, WHITE, -0.15, 0.08, 1.62, 1.79, -0.13, 0.13);
  // (What nobody misses from a rooftop comes last: `PERSON_THIN`.)
  box(PART.shirt, WHITE, -0.07, 0.09, 0.9, 1.38, 0.22, 0.32);
  box(PART.shirt, WHITE, -0.07, 0.09, 0.9, 1.38, -0.32, -0.22);
  box(PART.scarf, WHITE, -0.16, 0.16, 1.38, 1.48, -0.17, 0.17);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setAttribute('aPart', new BufferAttribute(new Float32Array(parts), 1));
  return g;
}

/** A supporter's flag on a stick, held up: the cloth streams along +x and is tinted (`aPart`). */
export function flagGeometry(): BufferGeometry {
  const pos: number[] = [];
  const nrm: number[] = [];
  const col: number[] = [];
  const parts: number[] = [];
  const stick = new ModelBuilder();
  stick.box(-0.02, 0.02, 1.1, 3.1, -0.02, 0.02, CREAM);
  const s = stick.build();
  pos.push(...s.pos);
  nrm.push(...s.nrm);
  col.push(...s.col);
  for (let i = 0; i < s.pos.length / 3; i++) parts.push(PART.waves + PART.own);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x0 = (i / n) * 1.3;
    const x1 = ((i + 1) / n) * 1.3;
    const v = [
      [x0, 2.25, 0],
      [x1, 2.25, 0],
      [x1, 3.05, 0],
      [x0, 3.05, 0],
    ];
    for (const [side, order] of [
      [1, [0, 1, 2, 0, 2, 3]],
      [-1, [0, 2, 1, 0, 3, 2]],
    ] as const)
      for (const k of order) {
        pos.push(...(v[k] as [number, number, number]));
        nrm.push(0, 0.35, side);
        const w = i === 2 ? 0.98 : 1;
        col.push(w, w, w);
        parts.push(PART.waves + (i === 2 ? PART.scarf : PART.shirt));
      }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setAttribute('aPart', new BufferAttribute(new Float32Array(parts), 1));
  return g;
}

import { BufferAttribute, BufferGeometry, Color } from 'three';
import { ModelBuilder } from '../assets/builder';
import type { Made } from '../festivalModels';
import { BASIN } from './plan';

/**
 * What stands on the High Street, made in code as a festival's things are (`festivalModels.ts`, whose stalls and bunting
 * it has too). Local space: x along the street, the front facing −z (its middle), y up.
 */
const C = (hex: string) => new Color(hex);
const WHITE = C('#ffffff');
const CREAM = C('#fbf4e4');
const POST = C('#2f6f73');
const GOLD = C('#f5c542');
const GLASS = C('#ffe3a1');
const WOOD = C('#b98456');
const WOOD_DARK = C('#7f5838');
const IRON = C('#4a4f55');
const STONE = C('#e2d6c2');
const STONE_DARK = C('#c4b59d');
const WATER = C('#5ec4e6');
const FOAM = C('#d9f3fb');
const LEAF = C('#5f9a4c');
const RED = C('#d9483b');
const TEAL = C('#2f8f93');
const FUR = C('#c98a4b');
const FUR_LIGHT = C('#f2dfc0');
const DARK = C('#2b2d31');
const HOUSE_PAINT = C('#f6c65b');
export const SHADES = ['#e8604c', '#f2b430', '#3f9fb8', '#f4f0e4'].map(C);
/** What the thin shapes are painted with, too (`thin.ts`). */
export const INK = {
  ...{ post: POST, gold: GOLD, glass: GLASS, cream: CREAM, white: WHITE, wood: WOOD, woodDark: WOOD_DARK },
  ...{ stone: STONE, water: WATER, leaf: LEAF, red: RED, teal: TEAL, house: HOUSE_PAINT },
};

/** A pole for the strings with a lantern out over the pavement; `lantern` is the glow's place on it. */
export function lanternPole(h: number): Made {
  const m = new ModelBuilder();
  m.box(-0.15, 0.15, 0, 0.3, -0.15, 0.15, POST);
  m.box(-0.065, 0.065, 0.3, h, -0.065, 0.065, POST);
  m.box(-0.11, 0.11, h, h + 0.2, -0.11, 0.11, GOLD);
  // The arm it hangs from, with a curl to it.
  m.box(-0.035, 0.035, 3.12, 3.2, -0.62, 0, POST);
  m.box(-0.035, 0.035, 2.98, 3.12, -0.6, -0.53, POST);
  m.frustum(0, -0.55, 0.24, 0.05, 2.84, 3.02, POST, 6);
  m.frustum(0, -0.55, 0.14, 0.21, 2.42, 2.84, GLASS, 6, false);
  m.cylinder(0, -0.55, 0.15, 2.36, 2.42, POST, 6);
  return { model: m.build(), lamps: [] };
}

/** A round table for two and its chairs. */
function tableAlone(m: ModelBuilder): void {
  m.frustum(0, 0, 0.26, 0.05, 0, 0.09, IRON, 6, false);
  m.frustum(0, 0, 0.045, 0.045, 0.05, 0.7, IRON, 4, false);
  m.cylinder(0, 0, 0.42, 0.7, 0.76, CREAM, 9, WHITE);
  // Something on it: a cup, and a bun nobody has finished.
  m.box(0.11, 0.21, 0.76, 0.85, 0.07, 0.17, TEAL, C('#7a4a2b'));
  m.cylinder(-0.17, -0.08, 0.09, 0.76, 0.83, C('#e0a35a'), 5, C('#f3c987'));
  for (const e of [-1, 1]) {
    const x = e * 0.8;
    m.box(x - 0.2, x + 0.2, 0.42, 0.48, -0.2, 0.2, WOOD);
    const back = e * 1.0;
    m.box(back - 0.03, back + 0.03, 0.48, 0.95, -0.2, 0.2, WOOD);
    // (Two legs of sheet iron, each as wide as the seat.)
    for (const v of [-0.17, 0.17]) m.box(x - 0.16, x + 0.16, 0, 0.42, v - 0.015, v + 0.015, IRON);
  }
}
/** Its parasol, striped by its valance. */
function parasol(p: ModelBuilder, shade: Color, stripe: Color, inside: Color): void {
  p.frustum(0, 0, 0.035, 0.035, 0.76, 2.5, shade, 4, false);
  const n = 8;
  const r = 1.18;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const rim = (t: number, y: number) => [Math.cos(t) * r, y, Math.sin(t) * r];
    const [c, s] = [Math.cos((a + b) / 2) * 0.36, Math.sin((a + b) / 2) * 0.36];
    p.tri([0, 2.5, 0], rim(b, 2.05), rim(a, 2.05), c, 0.93, s, shade);
    p.tri([0, 2.5, 0], rim(a, 2.05), rim(b, 2.05), -c, -0.93, -s, inside);
    p.quad(rim(a, 1.9), rim(a, 2.05), rim(b, 2.05), rim(b, 1.9), i % 2 ? stripe : shade);
  }
}
/** One that stays where it is, its parasol one of the four colours. */
export function table(shade: number): Made {
  const m = new ModelBuilder();
  tableAlone(m);
  const c = SHADES[shade]!;
  parasol(m, c, shade === 3 ? RED : CREAM, c.clone().multiplyScalar(0.8));
  return { model: m.build(), lamps: [] };
}
/** The same for one that hops out of the way: its parasol is the instance's colour. */
export function tableGeometry(): BufferGeometry {
  const [m, p] = [new ModelBuilder(), new ModelBuilder()];
  tableAlone(m);
  parasol(p, WHITE, CREAM, C('#cccccc'));
  return tinted([m.build(), p.build()], [false, true]);
}

/** Models as one geometry, some of them in their instance's colour (`aTint`). */
function tinted(models: { pos: Float32Array; nrm: Float32Array; col: Float32Array }[], tints: boolean[]) {
  const pos: number[] = [];
  const nrm: number[] = [];
  const col: number[] = [];
  const tint: number[] = [];
  models.forEach((d, i) => {
    pos.push(...d.pos);
    nrm.push(...d.nrm);
    col.push(...d.col);
    for (let k = 0; k < d.pos.length / 3; k++) tint.push(tints[i] ? 1 : 0);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  g.setAttribute('aTint', new BufferAttribute(new Float32Array(tint), 1));
  return g;
}

export const plain = (made: Made): BufferGeometry => tinted([made.model], [false]);

/** A bollard with a white band and a gold hat. */
export function bollard(): Made {
  const m = new ModelBuilder();
  m.frustum(0, 0, 0.12, 0.12, 0, 0.62, POST, 7, false);
  m.frustum(0, 0, 0.125, 0.125, 0.62, 0.78, CREAM, 7, false);
  m.frustum(0, 0, 0.12, 0.12, 0.78, 0.9, POST, 7, false);
  m.frustum(0, 0, 0.14, 0.08, 0.9, 1.0, GOLD, 7);
  return { model: m.build(), lamps: [] };
}

/** A bench. */
export function bench(): Made {
  const m = new ModelBuilder();
  for (const x of [-0.72, 0.72]) m.box(x - 0.05, x + 0.05, 0, 0.42, -0.26, 0.2, POST);
  m.box(-0.9, 0.9, 0.42, 0.5, -0.24, 0.18, WOOD);
  m.box(-0.9, 0.9, 0.5, 0.95, 0.18, 0.26, WOOD);
  return { model: m.build(), lamps: [] };
}

/** A tub of flowers. */
export function tub(): Made {
  const m = new ModelBuilder();
  m.box(-0.7, 0.7, 0, 0.45, -0.32, 0.32, STONE, C('#6b4a33'));
  for (let i = 0; i < 5; i++) {
    const x = -0.5 + i * 0.25;
    const z = (i % 2) * 0.2 - 0.1;
    m.frustum(x, z, 0.2, 0.1, 0.44, 0.62, LEAF, 5);
    m.frustum(x, z, 0.11, 0.05, 0.6, 0.71, [RED, GOLD, WHITE, C('#ef8fb4')][i % 4]!, 5);
  }
  return { model: m.build(), lamps: [] };
}

/** What the fountain goes down under when something comes through: a plate in the paving with a pattern to it. */
export function plate(): Made {
  const m = new ModelBuilder();
  const n = 20;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const p = (r: number, t: number) => [Math.cos(t) * r, 0.03, Math.sin(t) * r];
    for (const [r0, r1, c] of [
      [0, BASIN * 0.55, i % 2 ? STONE_DARK : STONE],
      [BASIN * 0.55, BASIN * 0.9, i % 2 ? STONE : STONE_DARK],
      [BASIN * 0.9, BASIN + 0.12, IRON],
    ] as const) {
      m.tri(p(r0, a), p(r1, b), p(r1, a), 0, 1, 0, c);
      if (r0) m.tri(p(r0, a), p(r0, b), p(r1, b), 0, 1, 0, c);
    }
  }
  return { model: m.build(), lamps: [] };
}

/** How deep the water is over the street, and how high the rim. */
export const POOL = { water: 0.34, rim: 0.46, top: 1.62 };
/** The fountain: a round pool, a bowl on a stem in it, and a gold fish on top that the water comes out of. */
export function fountain(): Made {
  const m = new ModelBuilder();
  const n = 20;
  const inner = BASIN - 0.24;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const p = (r: number, t: number, y: number) => [Math.cos(t) * r, y, Math.sin(t) * r];
    m.quad(p(BASIN, a, 0), p(BASIN, a, POOL.rim), p(BASIN, b, POOL.rim), p(BASIN, b, 0), STONE);
    m.quad(p(BASIN, a, POOL.rim), p(inner, a, POOL.rim), p(inner, b, POOL.rim), p(BASIN, b, POOL.rim), CREAM);
    m.quad(p(inner, b, 0.1), p(inner, b, POOL.rim), p(inner, a, POOL.rim), p(inner, a, 0.1), STONE_DARK);
    m.tri([0, POOL.water, 0], p(inner, b, POOL.water), p(inner, a, POOL.water), 0, 1, 0, WATER);
  }
  m.cylinder(0, 0, 0.2, POOL.water, 0.95, STONE, 8);
  m.frustum(0, 0, 0.2, 0.72, 0.95, 1.18, STONE, 12, false);
  m.cylinder(0, 0, 0.66, 1.1, 1.14, FOAM, 12, WATER);
  // The fish, standing on its tail.
  m.frustum(0, 0, 0.09, 0.17, 1.14, 1.32, GOLD, 7);
  m.frustum(0, 0, 0.17, 0.1, 1.32, 1.5, GOLD, 7);
  m.frustum(0, 0, 0.1, 0.06, 1.5, POOL.top, C('#e89b2e'), 7);
  m.box(-0.2, 0.2, 1.14, 1.2, -0.03, 0.03, GOLD);
  for (const x of [-0.13, 0.13]) m.box(x - 0.03, x + 0.03, 1.4, 1.47, -0.13, -0.07, DARK);
  return { model: m.build(), lamps: [] };
}

/** The dog's crate, its hat for the coins, and the sign. */
export function buskerBox(): Made {
  const m = new ModelBuilder();
  m.box(-0.42, 0.42, 0, 0.42, -0.36, 0.36, WOOD_DARK, WOOD);
  for (const y of [0.1, 0.24]) m.box(-0.43, 0.43, y, y + 0.06, -0.38, -0.36, CREAM);
  // A hat, upside down, with something in it.
  m.frustum(0.15, -0.95, 0.13, 0.17, 0, 0.17, DARK, 8, false);
  m.cylinder(0.15, -0.95, 0.24, 0.15, 0.17, DARK, 8, GOLD);
  // The sign: a paw and a note.
  m.box(-1.05, -0.62, 0.08, 0.68, -0.44, -0.4, WOOD, CREAM);
  m.box(-0.9, -0.76, 0.3, 0.44, -0.46, -0.44, RED);
  for (const x of [-0.93, -0.83, -0.73]) m.box(x - 0.03, x + 0.03, 0.48, 0.54, -0.46, -0.44, RED);
  return { model: m.build(), lamps: [] };
}

/** Somebody small: a brown dog with one ear up, sitting on its crate, in a red neckerchief. */
export function dog(): Made {
  const m = new ModelBuilder();
  const y = 0.42;
  m.box(-0.17, 0.17, y, y + 0.46, -0.12, 0.2, FUR, FUR);
  m.box(-0.12, 0.12, y + 0.04, y + 0.36, -0.15, -0.12, FUR_LIGHT);
  for (const x of [-0.14, 0.14]) {
    m.box(x - 0.07, x + 0.07, y, y + 0.12, -0.32, -0.08, FUR, FUR);
    m.box(x - 0.07, x + 0.07, y, y + 0.1, -0.38, -0.32, FUR_LIGHT);
  }
  m.box(-0.19, 0.19, y + 0.42, y + 0.5, -0.17, 0.2, RED);
  // The head, the nose, two eyes, and the ears: one up, one down.
  m.box(-0.19, 0.19, y + 0.5, y + 0.84, -0.17, 0.17, FUR, FUR);
  m.box(-0.1, 0.1, y + 0.52, y + 0.67, -0.32, -0.17, FUR_LIGHT, FUR_LIGHT);
  m.box(-0.045, 0.045, y + 0.63, y + 0.7, -0.35, -0.31, DARK);
  for (const x of [-0.1, 0.1]) m.box(x - 0.03, x + 0.03, y + 0.7, y + 0.77, -0.185, -0.17, DARK);
  m.box(0.09, 0.2, y + 0.84, y + 1.04, -0.03, 0.05, C('#8a5a2c'));
  m.box(-0.25, -0.18, y + 0.54, y + 0.82, -0.06, 0.08, C('#8a5a2c'));
  // The tail, that beats the time.
  m.box(-0.04, 0.04, y + 0.06, y + 0.34, 0.2, 0.3, FUR);
  return { model: m.build(), lamps: [] };
}

/** Something loud: an accordion a metre wide from end to end, squeezed as it is drawn. */
export function accordion(): Made {
  const m = new ModelBuilder();
  for (const e of [-1, 1]) {
    const x = e * 0.39;
    m.box(x - 0.11, x + 0.11, -0.17, 0.17, -0.1, 0.1, RED);
    for (let i = 0; i < 5; i++)
      m.box(x - 0.07, x + 0.07, -0.14 + i * 0.06, -0.105 + i * 0.06, -0.13, -0.1, i % 2 ? DARK : WHITE);
  }
  for (let i = 0; i < 5; i++) {
    const x = -0.28 + i * 0.112;
    m.box(x, x + 0.07, -0.15, 0.15, -0.09, 0.09, i % 2 ? CREAM : C('#3f4450'));
  }
  m.box(-0.28, 0.28, -0.12, 0.12, -0.06, 0.06, DARK);
  return { model: m.build(), lamps: [] };
}

/** How high the clock's floor is over the street, the middle of its faces, and how far its rail reaches along it (m). */
export const CLOCK = { floor: 4.75, face: 7.35, r: 1.12, rail: 2.15, door: 1.25 };
/** Its house: half as wide along the street at the foot and at the top as this, and how high that is. */
export const HOUSE = { low: 1.2, high: 1.42, top: 8.7 };
/** Where its wall is, so high over the floor. */
const wallAt = (h: number) => HOUSE.low + ((HOUSE.high - HOUSE.low) * h) / (HOUSE.top - CLOCK.floor);

/** A big silly clock astride the street: four striped legs, a crooked house on top, two faces that look along it. */
export function clockTower(half: number): Made {
  const m = new ModelBuilder();
  const { floor, face, r, rail } = CLOCK;
  for (const x of [-1.05, 1.05])
    for (const z of [-half, half]) {
      for (let i = 0; i < 7; i++) {
        const y = (i * (floor - 0.3)) / 7;
        m.box(x - 0.17, x + 0.17, y, y + (floor - 0.3) / 7, z - 0.17, z + 0.17, i % 2 ? CREAM : TEAL);
      }
      m.box(x - 0.26, x + 0.26, 0, 0.22, z - 0.26, z + 0.26, STONE_DARK, STONE);
    }
  // The beams across, and the floor with its round rail for whatever comes out.
  m.box(-1.3, 1.3, floor - 0.32, floor, -half - 0.25, half + 0.25, WOOD, CREAM);
  under(m, -1.3, 1.3, floor - 0.32, -half - 0.25, half + 0.25, WOOD_DARK);
  const n = 18;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const p = (q: number, t: number, y: number) => [Math.cos(t) * q, y, Math.sin(t) * q];
    const out = rail + 0.55;
    m.tri([0, floor + 0.02, 0], p(out, b, floor + 0.02), p(out, a, floor + 0.02), 0, 1, 0, CREAM);
    m.tri([0, floor - 0.2, 0], p(out, a, floor - 0.2), p(out, b, floor - 0.2), 0, -1, 0, WOOD_DARK);
    m.quad(
      p(out, a, floor - 0.2),
      p(out, a, floor + 0.02),
      p(out, b, floor + 0.02),
      p(out, b, floor - 0.2),
      i % 2 ? RED : GOLD,
    );
  }
  // The house, wider at the top than at the foot, as if drawn by somebody in a hurry.
  const { low: w0, high: w1, top } = HOUSE;
  const [d0, d1] = [1.15, 1.3];
  const at = (sx: number, sz: number, up: boolean) => [
    sx * (up ? w1 : w0),
    up ? top : floor,
    sz * (up ? d1 : d0),
  ];
  const wall = (a: [number, number], b: [number, number], c: Color) =>
    m.quad(at(...a, false), at(...a, true), at(...b, true), at(...b, false), c);
  wall([-1, -1], [1, -1], HOUSE_PAINT);
  wall([1, 1], [-1, 1], HOUSE_PAINT);
  wall([-1, 1], [-1, -1], C('#f1b545'));
  wall([1, -1], [1, 1], C('#f1b545'));
  // A roof with a lean to it, a ball on top and a flag.
  const peak = [0.32, 10.5, -0.2];
  const eave = (sx: number, sz: number) => [sx * (w1 + 0.35), top - 0.1, sz * (d1 + 0.35)];
  const roof = (a: number[], b: number[]) => {
    const u = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
    const v = [peak[0]! - a[0]!, peak[1]! - a[1]!, peak[2]! - a[2]!];
    const k = [
      -(u[1]! * v[2]! - u[2]! * v[1]!),
      -(u[2]! * v[0]! - u[0]! * v[2]!),
      -(u[0]! * v[1]! - u[1]! * v[0]!),
    ];
    const l = Math.hypot(k[0]!, k[1]!, k[2]!) || 1;
    m.tri(a, peak, b, k[0]! / l, k[1]! / l, k[2]! / l, TEAL);
  };
  roof(eave(-1, -1), eave(1, -1));
  roof(eave(1, -1), eave(1, 1));
  roof(eave(1, 1), eave(-1, 1));
  roof(eave(-1, 1), eave(-1, -1));
  under(m, -w1 - 0.35, w1 + 0.35, top - 0.1, -d1 - 0.35, d1 + 0.35, WOOD_DARK);
  m.box(
    peak[0]! - 0.04,
    peak[0]! + 0.04,
    peak[1]! - 0.1,
    peak[1]! + 0.9,
    peak[2]! - 0.04,
    peak[2]! + 0.04,
    IRON,
  );
  m.dome(peak[0]!, peak[2]!, 0.17, peak[1]! + 0.85, GOLD, 3, 8);
  // The faces: they look along the street, both ways.
  for (const e of [-1, 1]) {
    // (Upright, clear of a wall that leans.)
    const x = e * (wallAt(face + r - floor) + 0.03);
    disc(m, x, face, r + 0.16, GOLD, e, 20);
    disc(m, x + e * 0.03, face, r, WHITE, e, 20);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const [y, z] = [face + Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.84];
      const s = k % 3 ? 0.045 : 0.09;
      m.box(
        Math.min(x, x + e * 0.06),
        Math.max(x, x + e * 0.06),
        y - s,
        y + s,
        z - s,
        z + s,
        k % 3 ? TEAL : RED,
      );
    }
  }
  return { model: m.build(), lamps: [] };
}
/** The underside of a slab: somebody walks under it. */
function under(m: ModelBuilder, x0: number, x1: number, y: number, z0: number, z1: number, c: Color): void {
  m.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], c);
}
/** A round plate that looks along x. */
function disc(m: ModelBuilder, x: number, y: number, r: number, c: Color, e: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    const p = (t: number) => [x, y + Math.cos(t) * r, Math.sin(t) * r];
    const [q, s] = e > 0 ? [p(a), p(b)] : [p(b), p(a)];
    m.tri([x, y, 0], q!, s!, e, 0, 0, c);
  }
}

/** A hand of it, for both faces at once: so the one at the back runs backwards. As long as the big one. */
export function hand(): Made {
  const m = new ModelBuilder();
  for (const e of [-1, 1]) {
    const x = e * (wallAt(CLOCK.face + CLOCK.r - CLOCK.floor) + 0.13);
    m.box(x - 0.02, x + 0.02, -0.16, 0.86, -0.05, 0.05, DARK, RED);
    m.box(x - 0.025, x + 0.025, -0.09, 0.09, -0.09, 0.09, RED);
  }
  return { model: m.build(), lamps: [] };
}
/** The big one, and the little one: shorter, and fatter. */
export const HANDS = [
  { out: 1.03, long: 1, wide: 1 },
  { out: 1, long: 0.65, wide: 1.6 },
];

/** All its doors, shut. */
export function clockShut(): Made {
  const m = new ModelBuilder();
  for (const e of [-1, 1]) {
    const x = e * 1.32;
    m.box(x - 0.03, x + 0.03, 0, CLOCK.door, -0.55, 0.55, RED, RED);
    m.box(x - 0.035, x + 0.035, 0, CLOCK.door, -0.02, 0.02, DARK);
    for (const z of [-0.1, 0.1]) m.box(x - 0.05, x + 0.05, 0.6, 0.7, z - 0.04, z + 0.04, GOLD);
  }
  return { model: m.build(), lamps: [] };
}
/** Half of one of the clock's doors, hinged at its edge. */
export function clockDoor(): Made {
  const m = new ModelBuilder();
  m.box(-0.03, 0.03, 0, CLOCK.door, 0, 0.55, RED, RED);
  m.box(-0.05, 0.05, 0.6, 0.7, 0.42, 0.5, GOLD);
  return { model: m.build(), lamps: [] };
}
/** The dark behind them. */
export function clockHole(): Made {
  const m = new ModelBuilder();
  for (const e of [-1, 1]) {
    const [x, y] = [e * (wallAt(0) + 0.015), CLOCK.door];
    const up = e * (wallAt(y) + 0.015);
    const z = 0.55 * e;
    m.quad([x, 0, -z], [up, y, -z], [up, y, z], [x, 0, z], DARK);
  }
  return { model: m.build(), lamps: [] };
}

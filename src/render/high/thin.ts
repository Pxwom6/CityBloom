import { Color } from 'three';
import { ModelBuilder } from '../assets/builder';
import type { Made } from '../festivalModels';
import type { StallKind } from '../festivalPlan';
import { CLOCK, HOUSE, INK, POOL, SHADES } from './models';
import { BASIN } from './plan';

/**
 * What stands on the High Street as it looks from a rooftop or from the other end of it (`Standing`): the same colours in
 * the same places, in a tenth of the triangles.
 */
const made = (draw: (m: ModelBuilder) => void): Made => {
  const m = new ModelBuilder();
  draw(m);
  return { model: m.build(), lamps: [] };
};
/** A post with four sides and nothing on top. */
const post = (m: ModelBuilder, x: number, z: number, w: number, y0: number, y1: number, c: Color) =>
  m.frustum(x, z, w, w, y0, y1, c, 4, false);

export const pole = (h: number): Made =>
  made((m) => {
    post(m, 0, 0, 0.1, 0, h, INK.post);
    m.box(-0.19, 0.19, 2.42, 2.98, -0.74, -0.36, INK.glass, INK.post);
  });

export const table = (shade: number): Made =>
  made((m) => {
    const c = SHADES[shade]!;
    post(m, 0, 0, 0.07, 0, 2.3, c);
    m.frustum(0, 0, 0.42, 0.42, 0.66, 0.76, INK.cream, 4, false);
    const at = (i: number) => {
      const a = (i / 8) * Math.PI * 2;
      return [Math.cos(a) * 1.18, 1.98, Math.sin(a) * 1.18];
    };
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      m.tri([0, 2.5, 0], at(i + 1), at(i), Math.cos(a) * 0.4, 0.92, Math.sin(a) * 0.4, c);
    }
  });

export const bollard = (): Made => made((m) => m.box(-0.11, 0.11, 0, 0.98, -0.11, 0.11, INK.post, INK.gold));

export const bench = (): Made =>
  made((m) => {
    m.box(-0.9, 0.9, 0.3, 0.72, -0.16, 0.26, INK.wood);
  });

export const tub = (): Made =>
  made((m) => {
    m.box(-0.7, 0.7, 0, 0.45, -0.32, 0.32, INK.stone, INK.leaf);
    const petals = [INK.red, INK.gold, INK.white, INK.red];
    for (const [i, c] of petals.entries()) {
      const x = -0.42 + i * 0.28;
      m.quad([x - 0.1, 0.62, -0.18], [x - 0.1, 0.62, 0.18], [x + 0.1, 0.62, 0.18], [x + 0.1, 0.62, -0.18], c);
    }
  });

/** What is on a stall's counter, told apart by its colour. */
export const HEAP: Record<StallKind, Color> = {
  food: new Color('#d99a4e'),
  drinks: new Color('#e07b39'),
  flowers: new Color('#ef8fb4'),
  sweets: new Color('#f29ac0'),
  gifts: new Color('#4f7fc9'),
  harvest: new Color('#d9772f'),
};
export const stall = (kind: StallKind, awning: Color): Made =>
  made((m) => {
    const w = 1.35;
    for (const x of [-w, w])
      for (const e of [-0.06, 0.06])
        m.quad([x - e, 0, -0.95], [x - e, 2.1, -0.95], [x + e, 2.1, -0.95], [x + e, 0, -0.95], INK.woodDark);
    m.box(-w, w, 0, 0.95, -1.0, -0.42, INK.wood, HEAP[kind]);
    m.quad([-w, 0.44, -1.03], [-w, 0.96, -1.03], [w, 0.96, -1.03], [w, 0.44, -1.03], awning);
    for (let i = 0; i < 6; i++) {
      const x0 = -w - 0.15 + (i * (w + 0.15)) / 3;
      const x1 = x0 + (w + 0.15) / 3;
      const c = i % 2 ? INK.white : awning;
      m.quad([x0, 2.05, -1.45], [x0, 2.6, 0.95], [x1, 2.6, 0.95], [x1, 2.05, -1.45], c);
    }
    m.quad([-w, 1.75, -1.45], [-w, 2.05, -1.45], [w, 2.05, -1.45], [w, 1.75, -1.45], awning);
    m.quad([w, 1.7, 0.95], [w, 2.6, 0.95], [-w, 2.6, 0.95], [-w, 1.7, 0.95], awning);
  });

export const buskerBox = (): Made =>
  made((m) => {
    m.box(-0.42, 0.42, 0, 0.42, -0.36, 0.36, INK.woodDark, INK.wood);
    m.box(-1.05, -0.62, 0.08, 0.68, -0.44, -0.4, INK.cream);
  });

export const fountain = (): Made =>
  made((m) => {
    m.frustum(0, 0, BASIN, BASIN, 0, POOL.rim, INK.stone, 9, false);
    m.frustum(0, 0, BASIN, BASIN - 0.24, POOL.rim, POOL.rim + 0.01, INK.cream, 9, false);
    m.cylinder(0, 0, BASIN - 0.24, POOL.water, POOL.rim, INK.stone, 9, INK.water);
    m.frustum(0, 0, 0.2, 0.72, 0.6, 1.18, INK.stone, 6, false);
    m.frustum(0, 0, 0.72, 0.1, 1.12, 1.16, INK.water, 6, false);
    post(m, 0, 0, 0.17, 1.14, POOL.top, INK.gold);
  });

/** The clock: its legs in fewer stripes, its floor and house, and its two faces. */
export const clock = (half: number): Made =>
  made((m) => {
    const { floor, face, r, rail } = CLOCK;
    const { low, high, top } = HOUSE;
    for (const x of [-1.05, 1.05])
      for (const z of [-half, half])
        for (let i = 0; i < 3; i++) {
          const y = (i * (floor - 0.3)) / 3;
          post(m, x, z, 0.22, y, y + (floor - 0.3) / 3, i % 2 ? INK.cream : INK.teal);
        }
    m.box(-1.3, 1.3, floor - 0.32, floor, -half - 0.25, half + 0.25, INK.wood, INK.cream);
    m.frustum(0, 0, rail + 0.55, rail + 0.55, floor - 0.2, floor + 0.02, INK.red, 10);
    const [d0, d1] = [1.15, 1.3];
    const at = (sx: number, sz: number, up: boolean) => [
      sx * (up ? high : low),
      up ? top : floor,
      sz * (up ? d1 : d0),
    ];
    for (const [a, b] of [
      [-1, -1, 1, -1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
      [1, -1, 1, 1],
    ].map((k) => [k.slice(0, 2), k.slice(2)] as [number[], number[]]))
      m.quad(at(a[0]!, a[1]!, false), at(a[0]!, a[1]!, true), at(b[0]!, b[1]!, true), at(b[0]!, b[1]!, false), INK.house); // prettier-ignore
    m.hip(-high, high, -d1, d1, top - 0.1, 1.75, INK.teal, 0.35);
    for (const e of [-1, 1]) {
      const x = e * (low + ((high - low) * (face + r - floor)) / (top - floor) + 0.04);
      for (const [k, q, c] of [
        [0, r + 0.16, INK.gold],
        [1, r, INK.white],
      ] as const)
        for (let i = 0; i < 10; i++) {
          const p = (n: number) => {
            const a = (n / 10) * Math.PI * 2;
            return [x + e * k * 0.03, face + Math.cos(a) * q, Math.sin(a) * q];
          };
          const [f, g] = e > 0 ? [p(i), p(i + 1)] : [p(i + 1), p(i)];
          m.tri([x + e * k * 0.03, face, 0], f, g, e, 0, 0, c);
        }
    }
  });

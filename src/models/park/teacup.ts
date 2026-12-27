import { cos, sin } from '../maths';
import type { Colour } from '../kit/colours';
import { nearer } from '../kit/drawing';
import { lathe, type P2, type Tris, type V3 } from '../kit/geometry';
import { ball, rod, solid, TURN } from '../kit/parkToys';
import { Maker } from '../kit/piece';
import type { Role } from '../roles';
import { FAIR } from './colours';
import { aloft, coloured, type Coloured } from './train';

/**
 * The teacups as somebody sits in one (docs/plans/theme-park.md, "The teacups"). The city's own (`park_teacups`) are filled
 * in; these have an inside: four lumps of sugar to sit on, bubble tea up to the ankles, and a doughnut on a straw for a
 * wheel. In metres from the middle of its saucer, y up; the first seat is at +x, the others by quarters from there to +z.
 */

/** How high its rim is, how far out, and how far the walls are inside it; how high its tea stands. */
export const CUP = { rim: 1.42, out: 1.6, in: 1.48, tea: 0.62 } as const;
/** Where somebody's hips are on their lump of sugar: so far out, and so high. */
export const SEAT = { out: 1.02, y: 0.97 } as const;
/** The wheel: its middle, and how far out it is held. */
export const WHEEL = { y: 1.27, r: 0.35 } as const;

const wears = (skin: Role): Partial<Record<Role, Colour>> => ({
  ...FAIR,
  // (A colour of its own each: roles are all there is to a part.)
  wall: FAIR[skin]!,
  metal: 'soot',
  paving: 'blush',
  wall_alt: 'crust',
  roof: 'cocoa',
  shop_glass: 'paper',
});

const around = (a: number, r: number, y: number): V3 => [cos(a) * r, y, sin(a) * r];

/** The cup, its saucer, handle and seats; and a face on it, for those in the next one to laugh at. */
export function cupShape(skin: Role): Coloured {
  const m = new Maker(true);
  const n = 24;
  const inner: P2[] = [
    [CUP.in, CUP.rim],
    [1.38, 1.02],
    [1.2, 0.64],
    [1.0, 0.45],
  ];
  m.part(
    'saucer',
    'trim',
    (t) =>
    lathe(t, [[0, 0], [1.05, 0], [1.92, 0.15], [1.84, 0.22], [1.1, 0.1], [0.4, 0.09]], n), // prettier-ignore
  );
  nearer(
    m,
    'saucer_ring',
    'sign',
    (t) =>
    lathe(t, [[1.52, 0.147], [1.64, 0.171], [1.62, 0.2], [1.5, 0.178]], n), // prettier-ignore
  );
  m.part('cup', 'wall', (t) => {
    lathe(t, [[0.4, 0.09], [0.74, 0.09], [0.94, 0.24], [1.32, 0.6], [1.48, 1.0], [CUP.out, CUP.rim]], n); // prettier-ignore
    // An ear on the side.
    const line: P2[] = [
      [1.28, 0.5],
      [1.8, 0.5],
      [2.08, 0.76],
      [2.0, 1.12],
      [1.5, 1.2],
    ];
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i]!, line[i + 1]!];
      rod(t, [a[0] * HALF, a[1], a[0] * HALF], [b[0] * HALF, b[1], b[0] * HALF], 0.095, 8);
      ball(t, [b[0] * HALF, b[1], b[0] * HALF], 0.095, 8);
    }
  });
  m.part('cup_in', 'trim', (t) => {
    lathe(t, inner, n);
    // (Its lip, thick and round.)
    const [a, b] = [CUP.in, CUP.out];
    lathe(t, [[b, CUP.rim - 0.03], [b + 0.035, CUP.rim + 0.01], [b + 0.02, CUP.rim + 0.05], [(a + b) / 2, CUP.rim + 0.07], [a - 0.02, CUP.rim + 0.05], [a - 0.025, CUP.rim]], n); // prettier-ignore
  });
  // A row of hearts would be too sweet even here: dots, all round inside, under the rim.
  nearer(m, 'cup_dot', 'wall', (t) => {
    for (let i = 0; i < 16; i++) disc(t, ((i + 0.5) * TURN) / 16, 1.425, 1.22, 0.07, -1);
  });
  nearer(m, 'cup_sugar', 'shop_glass', (t) => {
    for (let k = 0; k < 4; k++) lump(t, (k * TURN) / 4);
  });
  face(m);
  return coloured(aloft(m), wears(skin));
}
const HALF = Math.SQRT1_2;

/** A lump of sugar, its edges worn. */
function lump(t: Tris, a: number): void {
  const [mid, y0, y1, w] = [0.98, 0.5, SEAT.y - 0.11, 0.21];
  const ring = (y: number, by: number): V3[] =>
    [
      [-1, -0.8],
      [-0.8, -1],
      [0.8, -1],
      [1, -0.8],
      [1, 0.8],
      [0.8, 1],
      [-0.8, 1],
      [-1, 0.8],
    ].map(([x, z]): V3 => {
      const [r, s] = [mid + x! * by, z! * by];
      return [cos(a) * r - sin(a) * s, y, sin(a) * r + cos(a) * s];
    });
  solid(t, [ring(y0, w), ring(y1 - 0.04, w), ring(y1, w - 0.04)], [0, -1, 0], [0, 1, 0]);
}

/** Something round and flat on a wall that is round itself; `side` 1: it looks out, -1: in. */
function disc(t: Tris, a: number, out: number, y: number, r: number, side: 1 | -1, tall = r): void {
  const ring = (by: number, d: number): V3[] =>
    Array.from({ length: 12 }, (_, i) => {
      const q = (i * TURN) / 12;
      return around(a + (cos(q) * r * by) / out, out + d * side + sin(q) * tall * by * LEANS, y + sin(q) * tall * by); // prettier-ignore
    });
  const to: V3 = [cos(a) * side, 0, sin(a) * side];
  solid(t, [ring(1, 0), ring(0.92, 0.02)], [-to[0], 0, -to[2]], to);
}
/** (Its walls lean outwards by so much a metre up.) */
const LEANS = 0.32;

/** Two eyes that have seen this before, pink cheeks and a big smile, opposite its handle. */
function face(m: Maker): void {
  const at = (5 * TURN) / 8;
  const wall = (y: number) => 1.48 + (y - 1) * LEANS;
  nearer(m, 'cup_eye', 'trim', (t) => {
    for (const s of [-1, 1]) disc(t, at + s * 0.27, wall(1), 1, 0.2, 1, 0.23);
  });
  nearer(m, 'cup_dark', 'metal', (t) => {
    // (One looks here, the other there.)
    disc(t, at - 0.22, wall(1.03) + 0.022, 1.03, 0.095, 1, 0.115);
    disc(t, at + 0.29, wall(0.94) + 0.022, 0.94, 0.095, 1, 0.115);
    const mouth = Array.from({ length: 7 }, (_, i): V3 => {
      const u = i / 3 - 1;
      const y = 0.56 + 0.13 * u * u;
      return around(at + u * 0.27, wall(y) + 0.02, y);
    });
    for (let i = 0; i + 1 < mouth.length; i++) {
      rod(t, mouth[i]!, mouth[i + 1]!, 0.032, 6);
      ball(t, mouth[i + 1]!, 0.034, 6);
    }
  });
  nearer(m, 'cup_cheek', 'frame', (t) => {
    for (const s of [-1, 1]) disc(t, at + s * 0.5, wall(0.76), 0.76, 0.1, 1);
  });
}

/** The wheel: a doughnut on a bendy straw, about its own middle. It is all icing where hands were. */
export function wheelShape(): Coloured {
  const m = new Maker(true);
  const n = 20;
  const ring = (from: number, to: number, fat: number): P2[] => {
    const mid = 0.25;
    return Array.from({ length: 8 }, (_, i) => {
      const q = from + ((to - from) * i) / 7;
      return [mid + cos(q) * 0.125 * fat, sin(q) * 0.085 * fat];
    });
  };
  m.part('dough', 'wall_alt', (t) => lathe(t, ring(-Math.PI, 0.12, 1), n));
  m.part('dough_in', 'wall_alt', (t) => lathe(t, [[0.125, 0.02], [0.125, -0.02]], n)); // prettier-ignore
  m.part('icing', 'frame', (t) => {
    lathe(t, ring(-0.05, Math.PI + 0.1, 1.07), n);
    // (It has run a little.)
    for (let i = 0; i < 9; i++) {
      const a = (i * TURN) / 9 + (i % 2) * 0.12;
      ball(t, around(a, 0.372, -0.01 - (i % 3) * 0.014), 0.027, 8, 0.04);
    }
  });
  const sprinkles = (role: Role, off: number) =>
    nearer(m, 'sprinkle', role, (t) => {
      for (let i = off; i < 28; i += 4) {
        const a = i * 2.4;
        const q = 0.55 + ((i * 7) % 11) * 0.19;
        const [r, y] = [0.25 + cos(q) * 0.135, sin(q) * 0.094];
        const [c, s] = [cos(a + i) * 0.028, sin(a + i) * 0.028];
        const [x, , z] = around(a, r, 0);
        rod(t, [x - c, y, z - s], [x + c, y, z + s], 0.0095, 5);
      }
    });
  sprinkles('sign', 0);
  sprinkles('door', 1);
  sprinkles('trim', 2);
  sprinkles('accent', 3);
  // The straw goes through the hole, down into the tea; four little arms hold the doughnut.
  const down = CUP.tea - WHEEL.y - 0.1;
  for (const [k, role] of (['trim', 'awning'] as const).entries())
    m.part('straw', role, (t) => {
      const step = 0.095;
      for (let i = k; i * step + down < 0.14; i += 2)
        rod(t, [0, down + i * step, 0], [0, down + (i + 1) * step, 0], 0.05, 10);
      // (And its bend.)
      const bend: V3[] = [[0, 0.13, 0], [0.012, 0.18, 0], [0.05, 0.215, 0], [0.1, 0.235, 0], [0.16, 0.25, 0]]; // prettier-ignore
      for (let i = k; i + 1 < bend.length; i += 2) rod(t, bend[i]!, bend[i + 1]!, 0.05, 10);
    });
  nearer(m, 'wheel_arm', 'sign', (t) => {
    for (let i = 0; i < 4; i++) rod(t, [0, -0.03, 0], around((i * TURN) / 4, 0.165, -0.03), 0.02, 6);
  });
  return coloured(aloft(m), wears('trim'));
}

/** What is in it: strawberry bubble tea, and its pearls. Round its middle, at the height it stands. */
export function teaShape(): Coloured {
  const m = new Maker(true);
  m.part('tea', 'paving', (t) => lathe(t, [[1.2, 0], [0.6, -0.015], [0, -0.035]], 24)); // prettier-ignore
  nearer(m, 'tea_swirl', 'trim', (t) => {
    // Two arms of milk, that show which way it goes and how fast.
    for (const s of [0, Math.PI]) {
      const line = Array.from({ length: 11 }, (_, i) => {
        const u = i / 10;
        return { a: s + u * 2.6, r: 0.14 + u * 0.82, w: 0.028 + 0.055 * sin(u * Math.PI) };
      });
      for (let i = 0; i + 1 < line.length; i++) {
        const [p, q] = [line[i]!, line[i + 1]!];
        const [a, b, c, d] = [
          around(p.a, p.r - p.w, 0.006),
          around(q.a, q.r - q.w, 0.006),
          around(q.a, q.r + q.w, 0.006),
          around(p.a, p.r + p.w, 0.006),
        ];
        t.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
    }
  });
  nearer(m, 'tea_pearl', 'roof', (t) => {
    for (let i = 0; i < 16; i++) ball(t, around(i * 2.4, 0.2 + ((i * 5) % 16) * 0.056, 0.012), 0.062, 8);
  });
  return coloured(aloft(m), wears('trim'));
}

/**
 * The pot in the middle has been here longer than anybody: spectacles, a moustache, and its spout for a nose. In the metres
 * of the city's own pot (`park_teacups`), its spout at +x.
 */
const POT = { y: 0.61, r: 1.89 } as const;
/** Where its eyes sit, how large they are, and the tip of its nose. */
export const EYES = { out: 1.62, side: 0.56, y: POT.y + POT.r * 1.16, r: 0.4 } as const;
export const NOSE = { x: POT.r * 1.75, y: POT.y + POT.r * 1.5 } as const;

export function potFace(): Coloured {
  const m = new Maker(true);
  nearer(m, 'pot_specs', 'sign', (t) => {
    // Gold rims round both eyes, and the bridge between them.
    for (const s of [-1, 1]) {
      const c: V3 = [EYES.out + 0.16, EYES.y, s * EYES.side];
      const [a, q] = [s * 0.3, TURN / 16];
      const p = (i: number): V3 => {
        const [u, v] = [cos(i * q) * 0.47, sin(i * q) * 0.47];
        return [c[0] - sin(a) * u * s * s, c[1] + v, c[2] + cos(a) * u];
      };
      for (let i = 0; i < 16; i++) rod(t, p(i), p(i + 1), 0.045, 6);
    }
    rod(t, [EYES.out + 0.3, EYES.y + 0.05, -0.13], [EYES.out + 0.3, EYES.y + 0.05, 0.13], 0.04, 6);
  });
  nearer(m, 'pot_moustache', 'trim', (t) => {
    for (const s of [-1, 1]) {
      const line = [
        [1.92, 1.52, 0.06, 0.15],
        [1.98, 1.42, 0.3, 0.2],
        [1.9, 1.33, 0.62, 0.17],
        [1.74, 1.38, 0.92, 0.12],
        [1.6, 1.56, 1.12, 0.03],
      ] as const;
      for (let i = 0; i + 1 < line.length; i++) {
        const [a, b] = [line[i]!, line[i + 1]!];
        rod(t, [a[0], a[1], a[2] * s], [b[0], b[1], b[2] * s], a[3], 8, b[3]);
        if (i) ball(t, [a[0], a[1], a[2] * s], a[3], 8);
      }
    }
  });
  nearer(m, 'pot_brow', 'trim', (t) => {
    for (const s of [-1, 1])
      rod(t, [1.6, EYES.y + 0.62, s * 0.3], [1.42, EYES.y + 0.56, s * 0.86], 0.075, 7, 0.045);
  });
  nearer(m, 'pot_cheek', 'frame', (t) => {
    for (const s of [-1, 1]) ball(t, [1.62, POT.y + POT.r * 0.76, s * 0.96], 0.2, 9, 0.17);
  });
  return coloured(aloft(m), wears('trim'));
}
/** One of its eyes, looking along +x. */
export function potEye(): Coloured {
  const m = new Maker(true);
  m.part('pot_eye', 'trim', (t) => orb(t, [0, 0, 0], EYES.r));
  nearer(m, 'pot_pupil', 'metal', (t) => orb(t, [0.255, 0, 0], 0.19));
  nearer(m, 'pot_gleam', 'shop_glass', (t) => ball(t, [0.42, 0.08, -0.05], 0.045, 6));
  return coloured(aloft(m), wears('trim'));
}
/** A rounder ball than the city's. */
function orb(t: Tris, [x, y, z]: V3, r: number): void {
  const line = Array.from({ length: 9 }, (_, i): P2 => {
    const q = (i / 8 - 0.5) * Math.PI;
    return [i % 8 ? cos(q) * r : 0, y + sin(q) * r];
  });
  lathe(t, line, 14, x, z);
}

/** Tea on its way out of that nose, from its tip at the middle here: so far along +x, and so far down (m). */
export function pourShape(far: number, down: number): Coloured {
  const m = new Maker(true);
  m.part('pour', 'frame', (t) => {
    const rings = Array.from({ length: 13 }, (_, i) => {
      const u = i / 12;
      // (Up a little at first, as a sneeze goes.)
      const [x, y] = [u * far, (0.9 * u - 1.9 * u * u) * down];
      const way = ((0.9 - 3.8 * u) * down) / far;
      const k = 1 / Math.sqrt(1 + way * way);
      const r = 0.04 + 0.025 * u;
      return Array.from({ length: 10 }, (_, n): V3 => {
        const q = (n * TURN) / 10;
        return [x - way * k * cos(q) * r, y + k * cos(q) * r, sin(q) * r];
      });
    });
    solid(t, rings, [-1, 0, 0], [0, -1, 0]);
  });
  return coloured(aloft(m), wears('trim'));
}

/** A rubber duck, half a metre long, that looks along +x and floats on y = 0. */
export function duckShape(): Coloured {
  const m = new Maker(true);
  m.part('duck', 'sign', (t) => {
    const egg = (c: V3, r: number, tall: number) => {
      const line = Array.from({ length: 8 }, (_, i): P2 => {
        const q = (i / 7 - 0.5) * Math.PI;
        return [i % 7 ? cos(q) * r : 0, c[1] + sin(q) * tall];
      });
      lathe(t, line, 12, c[0], c[2]);
    };
    egg([0, 0.06, 0], 0.19, 0.15);
    egg([0.13, 0.31, 0], 0.135, 0.135);
    // A tail that turns up, and a wing on either side.
    rod(t, [-0.1, 0.1, 0], [-0.27, 0.22, 0], 0.09, 8, 0.015);
    for (const s of [-1, 1]) ball(t, [-0.03, 0.1, s * 0.16], 0.085, 8, 0.06);
  });
  nearer(m, 'duck_bill', 'awning', (t) => rod(t, [0.23, 0.29, 0], [0.345, 0.285, 0], 0.052, 8, 0.03));
  nearer(m, 'duck_eye', 'metal', (t) => {
    for (const s of [-1, 1]) ball(t, [0.215, 0.35, s * 0.072], 0.026, 7);
  });
  return coloured(aloft(m), { ...wears('trim'), awning: 'marigold' });
}

/** A blob of foam, one metre across. */
export function foamShape(): Coloured {
  const m = new Maker(true);
  m.part('foam', 'shop_glass', (t) => {
    const half = Array.from({ length: 8 }, (_, i): P2 => {
      const q = (i / 7 - 0.5) * Math.PI;
      return [i % 7 ? cos(q) * 0.5 : 0, sin(q) * 0.5];
    });
    lathe(t, half, 11);
  });
  return coloured(aloft(m), wears('trim'));
}

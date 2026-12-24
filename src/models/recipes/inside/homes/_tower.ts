import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';

/**
 * What the tower flats share: cloth, leaves, ropes, bedding for beds that aren't beds, birds, and small animals who
 * sit about. Only helpers, no furniture of its own; each tower's own things are in its own file.
 */

export const shiny = { gloss: 1 } as const;
export const satin = { gloss: 0.6 } as const;
export const matt = { gloss: 0 } as const;
/** Something painted on something else, or lying flat on the floor. */
export const flat = { crease: 0, casts: false, gloss: 0.2 } as const;
/** Something that gives light. */
export const lit = { glow: 1, casts: false } as const;
export const TAU = Math.PI * 2;

/** `n` things round a ring: `f(cos, sin, i, angle)`. */
export function around(
  n: number,
  f: (c: number, s: number, i: number, a: number) => void,
  from = 0,
  sweep = TAU,
): void {
  for (let i = 0; i < n; i++) {
    const a = from + (i * sweep) / n;
    f(cos(a), sin(a), i, a);
  }
}

/** A round (or, with `sz`, a long) shape lying at `y`, looking up. */
export const disc = (t: Tris, x: number, y: number, z: number, r: number, n = 14, sz = 1): void =>
  facing(
    t,
    round(n, r).map(([a, b]) => [x + a, y, z + b * sz] as V3),
    [0, 1, 0],
  );

/** A plump star, for whatever hangs over a bed. */
export const star5 = (r: number): P2[] => star(5, r, r * 0.5);

/** A blob on the floor, a bit different by `seed`. */
export function splat(t: Tris, x: number, y: number, z: number, r: number, seed = 1): void {
  const n = 16;
  const ring = Array.from({ length: n }, (_, i): V3 => {
    const a = (i / n) * TAU;
    const k = r * (0.84 + 0.1 * sin(a * 3 + seed * 1.7) + 0.09 * cos(a * 5 + seed * 2.9));
    return [x + cos(a) * k, y, z + sin(a) * k];
  });
  for (let i = 0; i < n; i++) facing(t, [[x, y, z], ring[i]!, ring[(i + 1) % n]!], [0, 1, 0]);
}

/** A flat strip along a line on the floor (or on anything lying), `w` wide. */
export function strip(t: Tris, way: readonly V3[], w: number): void {
  const n = way.length - 1;
  const side = (i: number): [V3, V3] => {
    const [a, b] = [way[Math.max(0, i - 1)]!, way[Math.min(n, i + 1)]!];
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    const [ox, oz] = [((-dz / l) * w) / 2, ((dx / l) * w) / 2];
    const q = way[i]!;
    return [
      [q[0] + ox, q[1], q[2] + oz],
      [q[0] - ox, q[1], q[2] - oz],
    ];
  };
  for (let i = 0; i < n; i++) {
    const [a, b] = [side(i), side(i + 1)];
    facing(t, [a[0], b[0], b[1], a[1]], [0, 1, 0]);
  }
}

/** A sheet through a grid of points (rows of as many each), seen from both sides. */
export function cloth(t: Tris, rows: readonly (readonly V3[])[]): void {
  for (let i = 0; i + 1 < rows.length; i++)
    for (let j = 0; j + 1 < rows[i]!.length; j++) {
      const q = [rows[i]![j]!, rows[i]![j + 1]!, rows[i + 1]![j + 1]!, rows[i + 1]![j]!] as const;
      const [a, , c] = q;
      const [ux, uy, uz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const [wx, wy, wz] = [q[3][0] - q[1][0], q[3][1] - q[1][1], q[3][2] - q[1][2]];
      const n: V3 = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
      const l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]);
      if (l < 1e-9) continue;
      const o = 0.006 / l;
      facing(t, q, n);
      facing(
        t,
        q.map((k) => [k[0] - n[0] * o, k[1] - n[1] * o, k[2] - n[2] * o] as V3),
        [-n[0], -n[1], -n[2]],
      );
    }
}

/**
 * A leaf (or a petal, or a feather) along a line: `w` wide where it is widest, a crease down its middle; `side`: the
 * way across it. `wide`: how far along it is widest, 0.2 near its foot to 0.8 near its tip.
 */
export function leaf(t: Tris, line: readonly V3[], w: number, side: V3, fold = 0.2, wide = 0.4): void {
  const n = line.length - 1;
  cloth(
    t,
    line.map((q, i) => {
      const q0 = i / n;
      const k = q0 < wide ? (q0 / wide) * 0.5 : 0.5 + ((q0 - wide) / (1 - wide)) * 0.5;
      const h = (w / 2) * Math.max(i === n ? 0.02 : 0.14, sin(Math.PI * Math.min(1, 0.06 + k * 0.94)));
      return [
        v(q[0] - side[0] * h, q[1] - side[1] * h + fold * h, q[2] - side[2] * h),
        q,
        v(q[0] + side[0] * h, q[1] + side[1] * h + fold * h, q[2] + side[2] * h),
      ];
    }),
  );
}

export const rope = (m: RoomMaker, way: readonly V3[], c = 'linen-', r = 0.018): void =>
  m.part(c, (t) => pipe(t, way, r, 5), matt);

/** What is made inside is nowhere until its toy is on, and then grows out of `at`. */
export const show = (m: RoomMaker, at: V3, make: () => void): void =>
  m.move({ k: 'flicker', at, by: 0, rate: 1 }, make);

/** A hammock slung between (−L/2, y) and (L/2, y) along x, sagging, in stripes of two colours. */
export function hammock(m: RoomMaker, L: number, y: number, a: string, b: string, W = 0.9): void {
  const n = 10;
  const at = (i: number, k: number): V3 => {
    const s = (i / n) * 2 - 1;
    const wide = 1 - s * s * s * s * 0.94;
    return [s * (L / 2 - 0.12), y - (1 - s * s) * 0.6 - (1 - k * k) * 0.13 * wide, (k * W * wide) / 2];
  };
  const across = [-1, -0.5, 0, 0.5, 1];
  for (const [c, odd] of [
    [a, 0],
    [b, 1],
  ] as const)
    m.part(c, (t) => {
      for (let i = odd; i < n; i += 2)
        cloth(t, [across.map((k) => at(i, k)), across.map((k) => at(i + 1, k))]);
    });
  for (const s of [-1, 1]) rope(m, [v((s * L) / 2, y + 0.02, 0), v(s * (L / 2 - 0.13), y - 0.02, 0)]);
}

/** A mattress, pillows and a quilt, for anything that is slept in: heads to z = 0, feet to −l, its foot at `y`. */
export function bedding(
  m: RoomMaker,
  w: number,
  l: number,
  y: number,
  c: string,
  o: { c2?: string; two?: boolean; kind?: 'stripes' | 'dots' | 'plain'; sheet?: string } = {},
): void {
  const two = o.two ?? w > 1.2;
  const beds = two ? [-w / 4, w / 4] : [0];
  m.part(o.sheet ?? 'snow', (t) => {
    soft(t, -w / 2, w / 2, y, y + 0.16, -l, 0, 0.05);
    const r = Math.min(0.28, w * 0.36);
    for (const x of beds) soft(t, x - r, x + r, y + 0.14, y + 0.28, -0.42, -0.08, 0.06);
  });
  const [z0, z1, top] = [-l - 0.02, -l * 0.36, y + 0.25];
  const c2 = o.c2 ?? 'trim';
  m.part(c, (t) => soft(t, -w / 2 - 0.03, w / 2 + 0.03, y + 0.02, top, z0, z1, 0.06), matt);
  m.part(
    c2,
    (t) => soft(t, -w / 2 - 0.034, w / 2 + 0.034, top - 0.05, top + 0.02, z1 - 0.13, z1 + 0.05, 0.03),
    matt,
  );
  if (o.kind === 'stripes')
    m.part(
      c2,
      (t) => {
        for (let z = z0 + 0.14; z < z1 - 0.26; z += 0.24)
          facing(
            t,
            [
              v(-w / 2, top + 0.004, z),
              v(w / 2, top + 0.004, z),
              v(w / 2, top + 0.004, z + 0.11),
              v(-w / 2, top + 0.004, z + 0.11),
            ],
            [0, 1, 0],
          );
      },
      flat,
    );
  else if (o.kind === 'dots')
    m.part(
      c2,
      (t) => {
        for (let j = 0; z0 + 0.14 + j * 0.2 < z1 - 0.18; j++)
          for (let x = -w / 2 + 0.12 + (j % 2) * 0.13; x < w / 2 - 0.05; x += 0.26)
            disc(t, x, top + 0.004, z0 + 0.14 + j * 0.2, 0.05, 8);
      },
      flat,
    );
  for (const x of beds) m.place([x, y + 0.12, -l / 2], 'sleep', 'lie');
}

/** Two eyes looking along −z, each `r`, `gap` either side of x 0. `lid`: a colour to half close them with. */
export function eyes(m: RoomMaker, gap: number, y: number, z: number, r: number, lid?: string): void {
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * gap, y, z, r, 1.1, 9, 5);
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * gap * 0.94, y - r * 0.12, z - r * 0.62, r * 0.52, 1.15, 8, 5);
    },
    shiny,
  );
  if (lid)
    m.part(lid, (t) => {
      for (const s of [-1, 1]) ball(t, s * gap, y + r * 0.24, z + r * 0.06, r * 1.08, 0.95, 9, 5);
    });
}

/** Round spectacles over eyes `gap` apart. */
export function glasses(m: RoomMaker, gap: number, y: number, z: number, r: number, c = 'ink'): void {
  m.part(
    c,
    (t) => {
      for (const s of [-1, 1]) {
        const ring: V3[] = Array.from({ length: 13 }, (_, i) =>
          v(s * gap + cos((i * TAU) / 12) * r, y + sin((i * TAU) / 12) * r, z),
        );
        pipe(t, ring, r * 0.13, 5);
        pipe(t, [v(s * (gap + r), y, z), v(s * (gap + r * 1.25), y + r * 0.1, z + r * 1.9)], r * 0.1, 4);
      }
      pipe(t, [v(-gap + r, y, z), v(gap - r, y, z)], r * 0.12, 5);
    },
    shiny,
  );
}

export interface Bird {
  belly?: string;
  wing?: string;
  beak?: string;
  tail?: string;
  /** A tail this long (0.12; a parrot's 0.4). */
  long?: number;
  crest?: string;
  s?: number;
}
/** A bird on its feet, facing −z, about 0.42 high: a gull, a parrot, a pigeon, by its colours. */
export function bird(m: RoomMaker, c: string, o: Bird = {}): void {
  m.at({ scale: o.s ?? 1 }, () => {
    m.part(c, (t) => {
      ball(t, 0, 0.18, 0.02, 0.11, 1.15, 11, 6);
      ball(t, 0, 0.34, -0.04, 0.08, 1, 10, 6);
    });
    m.part(o.belly ?? 'snow', (t) => ball(t, 0, 0.17, -0.028, 0.09, 1.1, 9, 5));
    m.part(o.wing ?? `${c}-`, (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          [v(s * 0.1, 0.25, -0.02), v(s * 0.12, 0.17, 0.05), v(s * 0.06, 0.1, 0.18)],
          [0.035, 0.05, 0.012],
          6,
        );
    });
    const l = o.long ?? 0.12;
    m.part(o.tail ?? o.wing ?? `${c}-`, (t) =>
      pipe(t, [v(0, 0.15, 0.1), v(0, 0.13 - l * 0.5, 0.14 + l)], [0.055, 0.03], 5),
    );
    m.part(o.beak ?? 'marigold', (t) => {
      pipe(t, [v(0, 0.335, -0.1), v(0, 0.315, -0.19)], [0.034, 0.006], 6);
      for (const s of [-1, 1])
        pipe(t, [v(s * 0.04, 0.08, 0), v(s * 0.045, 0.01, -0.01), v(s * 0.045, 0.01, -0.07)], 0.013, 5);
    });
    if (o.crest)
      m.part(o.crest, (t) => {
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            bend([0, 0.4, -0.05 + i * 0.03], [0, 0.52, -0.04 + i * 0.04], [0, 0.5, 0.06 + i * 0.05], 3),
            [0.02, 0.022, 0.014, 0.005],
            5,
          );
      });
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.045, 0.362, -0.1, 0.016, 1, 6, 4);
      },
      shiny,
    );
  });
}

export interface Beast {
  c: string;
  belly?: string;
  ears?: 'round' | 'long' | 'point' | 'none';
  /** The inside of its ears. */
  inner?: string;
  nose?: string;
  tail?: 'puff' | 'bush' | 'none';
  /** Its arms: by its sides, up, or held out before it. */
  arms?: 'down' | 'up' | 'out';
  s?: number;
  /** Eyes shut. */
  asleep?: boolean;
}
/** An animal sitting up, facing −z, about 0.72 high with its ears. The middle of its head is at y 0.5. */
export function beast(m: RoomMaker, o: Beast): void {
  m.at({ scale: o.s ?? 1 }, () => {
    m.part(
      o.c,
      (t) => {
        lathe(t, [p(0, 0), p(0.15, 0.01), p(0.19, 0.1), p(0.16, 0.25), p(0.09, 0.36), p(0, 0.38)], 12);
        ball(t, 0, 0.5, -0.02, 0.17, 0.92, 12, 7);
        for (const s of [-1, 1]) {
          ball(t, s * 0.11, 0.05, -0.14, 0.065, 0.85, 8, 5);
          const hand: V3 =
            o.arms === 'up'
              ? [s * 0.24, 0.5, -0.1]
              : o.arms === 'out'
                ? [s * 0.13, 0.26, -0.26]
                : [s * 0.15, 0.13, -0.16];
          pipe(t, bend([s * 0.12, 0.3, 0], [s * 0.22, 0.26, -0.05], hand, 3), [0.05, 0.05, 0.048, 0.044], 6);
        }
        if (o.ears === 'long')
          for (const s of [-1, 1])
            pipe(
              t,
              bend([s * 0.06, 0.62, 0], [s * 0.08, 0.78, 0.02], [s * 0.13, 0.92, 0.04], 3),
              [0.035, 0.05, 0.045, 0.018],
              7,
            );
        else if (o.ears === 'point')
          for (const s of [-1, 1]) lathe(t, [p(0.062, 0.6), p(0, 0.75)], 6, s * 0.095, 0);
        else if (o.ears !== 'none') for (const s of [-1, 1]) ball(t, s * 0.13, 0.63, 0, 0.062, 1, 8, 5);
        if (o.tail === 'bush')
          pipe(
            t,
            bend([0, 0.08, 0.14], [0, 0.1, 0.42], [0, 0.5, 0.3], 6),
            [0.05, 0.08, 0.1, 0.11, 0.1, 0.07, 0.02],
            7,
          );
        else if (o.tail === 'puff') ball(t, 0, 0.1, 0.19, 0.06, 1, 8, 5);
      },
      matt,
    );
    m.part(
      o.belly ?? `${o.c}+`,
      (t) => {
        ball(t, 0, 0.17, -0.09, 0.115, 1.1, 10, 5);
        ball(t, 0, 0.455, -0.14, 0.075, 0.75, 9, 5);
      },
      matt,
    );
    if (o.ears !== 'none' && o.ears !== 'long' && o.ears !== 'point')
      m.part(o.inner ?? 'shell', (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.13, 0.63, -0.035, 0.038, 1, 7, 4);
      });
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1])
          if (o.asleep)
            pipe(
              t,
              bend([s * 0.09, 0.53, -0.165], [s * 0.065, 0.505, -0.18], [s * 0.04, 0.53, -0.175], 3),
              0.008,
              4,
            );
          else ball(t, s * 0.068, 0.535, -0.165, 0.02, 1.15, 7, 5);
        if (!o.nose) ball(t, 0, 0.48, -0.21, 0.022, 0.8, 7, 4);
      },
      shiny,
    );
    if (o.nose) m.part(o.nose, (t) => ball(t, 0, 0.48, -0.212, 0.026, 0.8, 7, 4), shiny);
  });
}

/** A lamp that hangs on a line from the ceiling (or from `y`), a ball of light. */
export function globe(
  m: RoomMaker,
  at: V3,
  r: number,
  c = 'bulb',
  power = 1,
  reach = 5,
  name = 'lamp',
): void {
  m.toy({ name, sound: 'click', dusk: true }, () => {
    m.part('metal', (t) => pipe(t, [v(at[0], m.high, at[2]), v(at[0], at[1] + r, at[2])], 0.012, 5));
    m.part('metal', (t) => drum(t, at[0], at[2], at[1] + r * 0.86, at[1] + r * 1.15, r * 0.4, 10, 0.01));
    m.part(c, (t) => ball(t, at[0], at[1], at[2], r, 1, 14, 8), { glow: 0.85, casts: false });
    m.lamp(at, c, power, reach);
  });
}

/** Bushy green: balls of leaves, `n` of them, over a place `w` by `d`. */
export function bush(
  t: Tris,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  n = 5,
  seed = 1,
): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed;
    const k = Math.sqrt((i + 0.4) / n) * 0.62;
    const r = Math.min(w, d, h * 1.4) * (0.3 + 0.07 * ((i * 3 + seed) % 3));
    ball(
      t,
      x + (cos(a) * k * (w - r)) / 1.3,
      y + h * 0.45 + (h * 0.2 * ((i * 5) % 3)) / 2,
      z + (sin(a) * k * (d - r)) / 1.3,
      r,
      0.9,
      7,
      4,
    );
  }
}

/** A hedge, clipped square: a soft box with a leafy top, its foot at `y`. */
export function hedge(
  m: RoomMaker,
  x0: number,
  x1: number,
  y: number,
  h: number,
  z0: number,
  z1: number,
  c = 'leaf',
): void {
  m.part(c, (t) => soft(t, x0, x1, y, y + h, z0, z1, 0.06), matt);
  m.part(
    `${c}+`,
    (t) => {
      const long = x1 - x0 > z1 - z0;
      const L = long ? x1 - x0 : z1 - z0;
      const n = Math.max(2, Math.round(L / 0.2));
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        const j = ((i * 7) % 3) / 3 - 0.33;
        const [x, z] = long
          ? [x0 + k * L, (z0 + z1) / 2 + j * (z1 - z0) * 0.6]
          : [(x0 + x1) / 2 + j * (x1 - x0) * 0.6, z0 + k * L];
        ball(t, x, y + h, z, 0.07, 0.6, 6, 3);
      }
    },
    matt,
  );
}

import { figureParts, JOINTS, PIVOT, type Build } from '../../../../inside/figure';
import { count, piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';

/** What the shops and offices of the high street share: steps up, arches, awnings, umbrellas, ladders, columns. */

export const shiny = { gloss: 1 };
export const flat = { crease: 0, casts: false };
export const lit = { glow: 1, casts: false };
export const TAU = 6.28318;

/** What is made inside grows out of `at` when its toy goes on, and is gone when it goes off. */
export const appears = (m: RoomMaker, at: V3, make: () => void): void =>
  m.move({ k: 'flicker', at, by: 0, rate: 1 }, make);

/** A line of handwriting nobody can read, on a wall: from x0 to x1, `s` tall. */
export function squiggle(t: Tris, x0: number, x1: number, y: number, z: number, s = 0.03, seed = 0): void {
  const n = Math.max(3, Math.round(Math.abs(x1 - x0) / (s * 1.5)));
  const w = s * 0.24;
  const at = (i: number): P2 =>
    p(x0 + ((x1 - x0) * i) / n, y + (i % 2 ? s * 0.5 : -s * 0.5) * (0.5 + (((i + seed) * 5) % 7) / 9));
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)];
    facing(
      t,
      [v(a[0], a[1] - w, z), v(b[0], b[1] - w, z), v(b[0], b[1] + w, z), v(a[0], a[1] + w, z)],
      [0, 0, -1],
    );
  }
}
/** The same, lying on a table or the floor. */
export function scribble(t: Tris, x0: number, x1: number, z: number, y: number, s = 0.03, seed = 0): void {
  const n = Math.max(3, Math.round(Math.abs(x1 - x0) / (s * 1.5)));
  const w = s * 0.24;
  const at = (i: number): P2 =>
    p(x0 + ((x1 - x0) * i) / n, z + (i % 2 ? s * 0.5 : -s * 0.5) * (0.5 + (((i + seed) * 5) % 7) / 9));
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)];
    facing(
      t,
      [v(a[0], y, a[1] - w), v(b[0], y, b[1] - w), v(b[0], y, b[1] + w), v(a[0], y, a[1] + w)],
      [0, 1, 0],
    );
  }
}

/** A flat patch of any outline, lying at `y`. */
export function patch(t: Tris, q: readonly P2[], y: number): void {
  let [cx, cz] = [0, 0];
  for (const [x, z] of q) [cx, cz] = [cx + x / q.length, cz + z / q.length];
  q.forEach((a, i) => {
    const b = q[(i + 1) % q.length]!;
    facing(t, [v(cx, y, cz), v(a[0], y, a[1]), v(b[0], y, b[1])], [0, 1, 0]);
  });
}
/** A blot: round, but not very. */
export const blot = (r: number, x = 0, z = 0, seed = 0, n = 16, sz = 1): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const k = r * (0.84 + 0.2 * sin(a * 3 + seed) + 0.08 * sin(a * 5 + seed * 2));
    return p(x + cos(a) * k, z + sin(a) * k * sz);
  });

/** An umbrella up, its handle's foot at 0: canopy in two colours, `r` across half of it, `h` to its tip. */
export function brolly(
  m: RoomMaker,
  r: number,
  h: number,
  a: string,
  b: string,
  n = 8,
  handle = 'oak',
): void {
  const rise = r * 0.52;
  const rim = (i: number, k: number, y: number): V3 => v(cos((i / n) * TAU) * k, y, sin((i / n) * TAU) * k);
  for (const odd of [0, 1])
    m.part(
      odd ? b : a,
      (t) => {
        for (let i = odd; i < n; i += 2)
          for (const [k0, y0, k1, y1] of [
            [r, h - rise, r * 0.62, h - rise * 0.36],
            [r * 0.62, h - rise * 0.36, 0.01, h],
          ] as const) {
            const q = [rim(i, k0, y0), rim(i + 1, k0, y0), rim(i + 1, k1, y1), rim(i, k1, y1)];
            const out: V3 = [cos(((i + 0.5) / n) * TAU), 0.8, sin(((i + 0.5) / n) * TAU)];
            facing(t, q, out);
            facing(
              t,
              q.map(([x, y, z]) => v(x * 0.985, y - 0.012, z * 0.985)),
              [-out[0], -out[1], -out[2]],
            );
          }
      },
      { gloss: 0.35, crease: 20 },
    );
  m.part(
    'chrome',
    (t) => {
      pipe(t, [v(0, h * 0.2, 0), v(0, h + 0.05 * r + 0.03, 0)], Math.max(0.01, r * 0.022), 5);
      for (let i = 0; i < n; i++)
        pipe(t, [v(0, h - rise * 0.75, 0), rim(i, r * 0.6, h - rise * 0.4)], Math.max(0.005, r * 0.009), 3);
    },
    shiny,
  );
  m.part(
    handle,
    (t) => {
      const q = Math.max(0.05, r * 0.12);
      pipe(
        t,
        [
          v(0, h * 0.26, 0),
          v(0, q * 0.6, 0),
          ...bend([0, q * 0.5, 0], [0, -q * 0.7, 0], [q * 1.3, q * 0.5, 0], 4),
        ],
        Math.max(0.016, r * 0.035),
        6,
      );
    },
    { gloss: 0.8 },
  );
}

/** An umbrella rolled up, standing on its tip. */
export function furled(m: RoomMaker, h: number, c: string, i = 0): void {
  m.part(
    c,
    (t) =>
      lathe(
        t,
        [
          p(0.014, h * 0.05),
          p(h * 0.065, h * 0.2),
          p(h * 0.1, h * 0.6),
          p(h * 0.04, h * 0.68),
          p(0, h * 0.68),
        ],
        8,
      ),
    { gloss: 0.4 },
  );
  m.part('snow', (t) => lathe(t, [p(h * 0.09, h * 0.4), p(h * 0.1, h * 0.44), p(h * 0.098, h * 0.5)], 8));
  m.part(
    i % 3 === 1 ? 'mahogany' : i % 3 ? 'oak' : 'sunflower',
    (t) => {
      const q = h * 0.09;
      if (i % 4 === 3) {
        pipe(t, [v(0, h * 0.66, 0), v(0, h * 0.86, 0)], h * 0.026, 6);
        ball(t, 0, h * 0.9, 0, h * 0.055, 1, 8, 5);
      } else
        pipe(
          t,
          [
            v(0, h * 0.66, 0),
            v(0, h - q, 0),
            ...bend([0, h - q * 0.9, 0], [q * 0.8, h + q * 0.9, 0], [q * 1.5, h - q, 0], 4),
          ],
          h * 0.026,
          6,
        );
    },
    { gloss: 0.8 },
  );
}

/** A floor a little higher than the floor. Up to 0.3 is a step for a walker; more wants steps before it. */
export const dais = piece({
  id: 'in_hs_dais',
  name: 'A step up',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 3, 0.6, 14, 0.1),
    d: size('Depth', 2, 0.4, 9, 0.1),
    h: size('Height', 0.22, 0.06, 1.2, 0.02),
    skin: skin('wood'),
    edge: skin('trim', 'Edge'),
    round: yes('Round', false),
  },
  build(o, m) {
    const { w, d, h } = o;
    if (o.round) {
      m.part(o.skin, (t) => drum(t, 0, 0, 0, h, w / 2, 30, 0.02), { gloss: 0.35 });
      m.part(o.edge, (t) => hoop(t, 0, h - 0.025, 0, w / 2, 0.03, 30, 5), { gloss: 0.7 });
      // (A walker's floors are square: three of them, turned, are round enough.)
      for (let i = 0; i < 3; i++)
        m.at({ deg: i * 30 }, () => m.step(-w * 0.37, w * 0.37, -w * 0.37, w * 0.37, h));
      if (h > 0.3) m.solidRound(0, 0, w / 2, h);
      return;
    }
    m.part(o.skin, (t) => soft(t, -w / 2, w / 2, 0, h, -d / 2, d / 2, 0.02, true), { gloss: 0.35 });
    m.part(
      o.edge,
      (t) => soft(t, -w / 2 - 0.01, w / 2 + 0.01, h - 0.05, h + 0.006, -d / 2 - 0.02, -d / 2 + 0.08, 0.015),
      {
        gloss: 0.7,
      },
    );
    m.step(-w / 2, w / 2, -d / 2, d / 2, h);
  },
});

/** A wall with arches cut in it, from x0 to x1: its faces at z ±`deep` / 2. */
export function archWall(
  t: Tris,
  x0: number,
  x1: number,
  h: number,
  holes: readonly { x: number; w: number; up: number }[],
  deep: number,
): void {
  const z = deep / 2;
  const both = (q: readonly P2[]) => {
    facing(
      t,
      q.map(([x, y]) => v(x, y, -z)),
      [0, 0, -1],
    );
    facing(
      t,
      q.map(([x, y]) => v(x, y, z)),
      [0, 0, 1],
    );
  };
  const list = [...holes].sort((a, b) => a.x - b.x);
  let x = x0;
  const pier = (a: number, b: number) => {
    if (b - a < 0.01) return;
    both([p(a, 0), p(b, 0), p(b, h), p(a, h)]);
  };
  for (const o of list) {
    const [a, b] = [o.x - o.w / 2, o.x + o.w / 2];
    pier(x, a);
    const r = o.w / 2;
    const q: P2[] = Array.from({ length: 11 }, (_, i) =>
      p(o.x - cos((i / 10) * 3.14159) * r, o.up + sin((i / 10) * 3.14159) * r),
    );
    for (let i = 0; i < 10; i++) both([q[i]!, q[i + 1]!, p(q[i + 1]![0], h), p(q[i]![0], h)]);
    const line = [p(a, 0), ...q, p(b, 0)];
    for (let i = 0; i + 1 < line.length; i++) {
      const [c, d] = [line[i]!, line[i + 1]!];
      const mid: V3 = [o.x - (c[0] + d[0]) / 2, o.up - (c[1] + d[1]) / 2, 0];
      facing(
        t,
        [v(c[0], c[1], -z), v(d[0], d[1], -z), v(d[0], d[1], z), v(c[0], c[1], z)],
        i === 0 ? [1, 0, 0] : i === line.length - 2 ? [-1, 0, 0] : mid,
      );
    }
    x = b;
  }
  pier(x, x1);
  facing(t, [v(x0, h, -z), v(x1, h, -z), v(x1, h, z), v(x0, h, z)], [0, 1, 0]);
  for (const s of [x0, x1])
    facing(t, [v(s, 0, -z), v(s, h, -z), v(s, h, z), v(s, 0, z)], [s === x0 ? -1 : 1, 0, 0]);
}

/** The band round an arch, standing a little out of its wall. */
export function archBand(t: Tris, x: number, w: number, up: number, z: number, r = 0.06): void {
  const q: V3[] = [v(x - w / 2, 0.02, z), v(x - w / 2, up, z)];
  for (let i = 1; i <= 10; i++)
    q.push(v(x - cos((i / 10) * 3.14159) * (w / 2), up + sin((i / 10) * 3.14159) * (w / 2), z));
  q.push(v(x + w / 2, 0.02, z));
  pipe(t, q, r, 6);
}

/** An arcade to walk through, or an arch between two rooms. */
export const arches = piece({
  id: 'in_hs_arches',
  name: 'Arches',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: {
    n: count('How many', 1, 1, 6),
    w: size('Each', 1.6, 0.8, 4, 0.1),
    h: size('Height', 2.8, 1.6, 4.5, 0.1),
    pier: size('Pillars', 0.35, 0.15, 1, 0.05),
    deep: size('Thick', 0.3, 0.12, 0.8, 0.02),
    skin: skin('wall2'),
    band: skin('trim', 'Edges'),
  },
  build(o, m) {
    const each = o.w + o.pier;
    const W = each * o.n + o.pier;
    const up = o.h - o.w / 2 - 0.28;
    const xs = Array.from({ length: o.n }, (_, i) => (i - (o.n - 1) / 2) * each);
    m.part(
      o.skin,
      (t) =>
        archWall(
          t,
          -W / 2,
          W / 2,
          o.h,
          xs.map((x) => ({ x, w: o.w, up })),
          o.deep,
        ),
      {
        gloss: 0.1,
        crease: 20,
      },
    );
    m.part(
      o.band,
      (t) => {
        for (const x of xs) archBand(t, x, o.w, up, -o.deep / 2 - 0.01, 0.05);
        soft(
          t,
          -W / 2 - 0.05,
          W / 2 + 0.05,
          o.h - 0.02,
          o.h + 0.08,
          -o.deep / 2 - 0.05,
          o.deep / 2 + 0.05,
          0.02,
        );
      },
      { gloss: 0.4 },
    );
    for (let i = 0; i <= o.n; i++) {
      const x = -W / 2 + i * each;
      m.solid(x, x + o.pier, -o.deep / 2, o.deep / 2, o.h);
    }
  },
});

/** Cloth in stripes, sloping out over a stall or a counter; its back edge at 0. */
export function awningOn(
  m: RoomMaker,
  w: number,
  out: number,
  a: string,
  b: string,
  n = 7,
  drop = 0.35,
): void {
  const each = w / n;
  for (const odd of [0, 1])
    m.part(
      odd ? b : a,
      (t) => {
        for (let i = odd; i < n; i += 2) {
          const [x0, x1] = [-w / 2 + i * each, -w / 2 + (i + 1) * each];
          const q = [v(x0, 0, 0), v(x1, 0, 0), v(x1, -drop, -out), v(x0, -drop, -out)];
          facing(t, q, [0, 1, -0.3]);
          facing(
            t,
            q.map(([x, y, z]) => v(x, y - 0.015, z)),
            [0, -1, 0.3],
          );
          // Its edge hangs down in a half round.
          const c = (x0 + x1) / 2;
          const lip: V3[] = [v(x0, -drop, -out)];
          for (let k = 0; k <= 6; k++)
            lip.push(
              v(c - cos((k / 6) * 3.14159) * (each / 2), -drop - 0.06 - sin((k / 6) * 3.14159) * 0.1, -out),
            );
          lip.push(v(x1, -drop, -out));
          facing(t, lip, [0, 0, -1]);
          facing(
            t,
            lip.map(([x, y, z]) => v(x, y, z + 0.012)),
            [0, 0, 1],
          );
        }
      },
      { gloss: 0.12, crease: 20 },
    );
}
export const awning = piece({
  id: 'in_hs_awning',
  name: 'Awning',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 2.4, 0.8, 12, 0.1),
    out: size('Comes out', 0.8, 0.3, 2, 0.05),
    a: skin('one'),
    b: skin('snow', 'And'),
  },
  build(o, m) {
    awningOn(m, o.w, o.out, o.a, o.b, Math.max(3, Math.round(o.w / 0.36) | 1));
  },
});

/** A column, as banks and palaces have them. */
export function columnOn(t: Tris, x: number, z: number, h: number, r: number, n = 14): void {
  lathe(
    t,
    [
      p(0, 0),
      p(r * 1.45, 0),
      p(r * 1.45, r * 0.4),
      p(r * 1.12, r * 0.7),
      p(r, r * 1.2),
      p(r * 0.86, h - r * 1.3),
      p(r * 1.1, h - r * 0.8),
      p(r * 1.1, h - r * 0.6),
      p(r * 1.5, h - r * 0.25),
      p(r * 1.5, h),
      p(0, h),
    ],
    n,
    x,
    z,
  );
}
export const column = piece({
  id: 'in_hs_column',
  name: 'Column',
  shelf: 'walls',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('Height', 3, 0.6, 5.5, 0.1),
    r: size('How thick', 0.17, 0.08, 0.5, 0.01),
    skin: skin('ivory'),
  },
  build(o, m) {
    m.part(o.skin, (t) => columnOn(t, 0, 0, o.h, o.r), { gloss: 0.4 });
  },
});

/** A ladder on wheels, leaning on whatever it serves; tapped, it rolls along and back. */
export const ladder = piece({
  id: 'in_hs_ladder',
  name: 'Ladder on a rail',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: {
    h: size('Height', 2.4, 1.4, 4.5, 0.1),
    run: size('Rolls', 1, 0, 4, 0.1),
    skin: skin('oak'),
    rail: size('Rail', 0, 0, 10, 0.1),
  },
  build(o, m) {
    if (o.rail)
      m.part(
        'brass',
        (t) => pipe(t, [v(-o.rail / 2, o.h, -0.42), v(o.rail / 2, o.h, -0.42)], 0.022, 6),
        shiny,
      );
    m.toy(
      {
        name: 'ladder',
        kind: 'once',
        secs: 4,
        sound: 'slide',
        says: ['All aboard for the top shelf.', 'It goes along. It has never gone up by itself.'],
      },
      () =>
        m.move({ k: 'bob', way: [o.run, 0, 0], every: 4 }, () => {
          const foot = -0.42 - o.h * 0.24;
          m.part(
            o.skin,
            (t) => {
              for (const s of [-1, 1]) pipe(t, [v(s * 0.23, 0.08, foot), v(s * 0.2, o.h, -0.44)], 0.034, 6);
              const n = Math.round(o.h / 0.3);
              for (let i = 1; i < n; i++) {
                const k = i / n;
                pipe(
                  t,
                  [v(-0.22, o.h * k, foot + (-0.44 - foot) * k), v(0.22, o.h * k, foot + (-0.44 - foot) * k)],
                  0.024,
                  5,
                );
              }
            },
            { gloss: 0.5 },
          );
          m.part(
            'brass',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.23, 0.05, foot, 0.055, 1, 8, 5);
              for (const s of [-1, 1]) hoop(t, s * 0.2, o.h, -0.43, 0.045, 0.014, 8, 4);
            },
            shiny,
          );
        }),
    );
    m.solid(-0.25, 0.25, -0.42 - o.h * 0.24, -0.42, 1.6);
  },
});

/** A price on a string: a tag with a hole, and dots for what it costs. */
export function tagOn(m: RoomMaker, s: number, dots: number, c = 'butter'): void {
  m.part(
    c,
    (t) =>
      board(
        t,
        [
          p(-s * 0.5, 0),
          p(-s * 0.32, s * 0.36),
          p(s * 0.9, s * 0.36),
          p(s * 0.9, -s * 0.36),
          p(-s * 0.32, -s * 0.36),
        ],
        -0.012,
        0.024,
      ),
    { gloss: 0.2 },
  );
  m.part(
    'tomato',
    (t) => {
      for (let i = 0; i < dots; i++) board(t, round(8, s * 0.1, -s * 0.05 + i * s * 0.27, 0), -0.02, 0.006);
    },
    flat,
  );
}

/** A striped rope between two gold posts, for what is only to be looked at. */
export const rope = piece({
  id: 'in_hs_rope',
  name: 'Rope and posts',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 1.4, 0.6, 5, 0.1), n: count('Posts', 2, 2, 6), skin: skin('tomato') },
  build(o, m) {
    const x = (i: number) => -o.w / 2 + (i * o.w) / (o.n - 1);
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          drum(t, x(i), 0, 0, 0.05, 0.14, 12, 0.015);
          pipe(t, [v(x(i), 0.04, 0), v(x(i), 0.78, 0)], 0.026, 7);
          ball(t, x(i), 0.83, 0, 0.055, 1, 8, 5);
        }
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i + 1 < o.n; i++)
          pipe(t, bend([x(i), 0.72, 0], [(x(i) + x(i + 1)) / 2, 0.32, 0], [x(i + 1), 0.72, 0], 6), 0.032, 6);
      },
      { gloss: 0.2 },
    );
    m.solid(-o.w / 2 - 0.1, o.w / 2 + 0.1, -0.07, 0.07, 0.8);
  },
});

/** A thin box in a colour: what a shelf's back, a counter's front or a sheet of card is. */
export function slab(t: Tris, x: number, y: number, z: number, w: number, h: number, d: number): void {
  box(t, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2);
}

/** Somebody who is always here: one of the town's own faces. `held` turns arms and head (degrees, forwards and out). */
export function someone(
  m: RoomMaker,
  build: Build,
  held: Partial<Record<(typeof JOINTS)[number], readonly [number, number]>> = {},
  legs = false,
): void {
  for (const f of figureParts(build)) {
    const name = JOINTS[f.joint]!;
    if (!legs && (name === 'legL' || name === 'legR')) continue;
    const [lean, tip] = held[name] ?? [0, 0];
    const [x, y, z] = PIVOT[name];
    const make = () =>
      m.at({ at: [-x, -y, -z] }, () =>
        m.part(f.part.c, (t) => t.push(...f.part.t), {
          gloss: f.part.gloss,
          glow: f.part.glow,
          casts: f.part.casts,
        }),
      );
    m.at({ at: [x, y, z], lean, tip }, make);
  }
}

/** Every other gore of a round thing (a balloon, a parasol, a dome), from its outline [r, y]: `odd` 0 or 1 of `n`. */
export function gores(t: Tris, line: readonly P2[], n: number, odd: number, y = 0): void {
  for (let i = odd; i < n; i += 2) {
    const [a, b, c] = [(i / n) * TAU, ((i + 1) / n) * TAU, ((i + 0.5) / n) * TAU];
    for (let k = 0; k + 1 < line.length; k++) {
      const [[r0, y0], [r1, y1]] = [line[k]!, line[k + 1]!];
      const q = [
        v(cos(a) * r0, y + y0, sin(a) * r0),
        v(cos(b) * r0, y + y0, sin(b) * r0),
        v(cos(b) * r1, y + y1, sin(b) * r1),
        v(cos(a) * r1, y + y1, sin(a) * r1),
      ];
      // (Outwards: across the slope of its outline.)
      const [dr, dy] = [r1 - r0, y1 - y0];
      const s = dy > 0 || (dy === 0 && dr < 0) ? 1 : -1;
      facing(t, q, [cos(c) * dy * s, -dr * s, sin(c) * dy * s]);
    }
  }
}

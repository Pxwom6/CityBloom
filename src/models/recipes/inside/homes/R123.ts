import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import { count, piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  heart,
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
import { mat } from './_pair';
import {
  shiny,
  satin,
  matt,
  flat,
  TAU,
  rod,
  around,
  laidOut,
  blot,
  duckling,
  lamp,
  sheet,
} from './_terraces';

const away = (x: number, y: number): number => x * x + y * y;
/** A flat pattern on a wall, facing the street. */
const laidOnWall = (t: Tris, q: readonly P2[], z: number): void =>
  facing(
    t,
    q.map(([a, b]) => v(a, b, z)),
    [0, 0, -1],
  );
/** A horseshoe arch, with stripes on, for looking at a wall through. */
const shoe = (r: number, n = 22): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = -0.62 + (i * (Math.PI + 1.24)) / n;
    return p(cos(a) * r, sin(a) * r);
  });
export const arches = piece({
  id: 'in_r123_arches',
  name: 'Horseshoe arches',
  shelf: 'walls',
  zero: 'back',
  solid: 'own',
  params: {
    n: count('Arches', 3, 1, 5),
    w: size('Width of each', 1.9, 1.2, 3, 0.05),
    h: size('Up to the bend', 1.75, 1.2, 2.6, 0.05),
    a: skin('salmon'),
    b: skin('snow'),
    back: skin('verdigris', 'Behind'),
  },
  build(o, m) {
    const { n, w, h } = o;
    const R = w / 2 - 0.2;
    const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * w);
    const outer = R + 0.2;
    for (let i = 0; i <= n; i++) m.solid((i - n / 2) * w - 0.13, (i - n / 2) * w + 0.13, -0.42, 0, 2);
    m.part(
      o.back,
      (t) => {
        for (const x of xs)
          board(
            t,
            [p(x - R * 0.82, 0.02), p(x + R * 0.82, 0.02), ...shoe(R).map(([a, b]) => p(x + a, h + b))],
            -0.02,
            0.02,
          );
      },
      { ...flat, gloss: 0.3 },
    );
    // Little tiles behind, eight points each.
    m.part(
      'gold',
      (t) => {
        for (const x of xs)
          for (let j = 0; j < 8; j++)
            for (let i = -1; i <= 1; i++) {
              const [a, b] = [x + (i + (j % 2 ? 0.5 : 0)) * 0.42, 0.3 + j * 0.3];
              if (b > h && away(a - x, b - h) > away(R - 0.1, 0)) continue;
              if (Math.abs(a - x) < R * 0.75 && (i + j) % 2) laidOnWall(t, star(8, 0.11, 0.06, a, b), -0.03);
            }
      },
      { ...flat, gloss: 0.8 },
    );
    for (const [c, k] of [
      [o.a, 0],
      [o.b, 1],
    ] as const)
      m.part(
        c,
        (t) => {
          for (const x of xs) {
            const [q, s] = [shoe(R, 15), shoe(outer, 15)];
            for (let i = k; i < 15; i += 2)
              board(
                t,
                [
                  p(x + q[i]![0], h + q[i]![1]),
                  p(x + s[i]![0], h + s[i]![1]),
                  p(x + s[i + 1]![0], h + s[i + 1]![1]),
                  p(x + q[i + 1]![0], h + q[i + 1]![1]),
                ],
                -0.34,
                0.3,
              );
          }
        },
        { gloss: 0.4 },
      );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i <= n; i++) {
          const x = (i - n / 2) * w;
          drum(t, x, -0.2, 0.0, 0.16, 0.17, 13, 0.03);
          drum(t, x, -0.2, 0.14, h - 0.46, 0.095, 13);
          lathe(t, [p(0.095, h - 0.5), p(0.18, h - 0.36), p(0.2, h - 0.3), p(0, h - 0.3)], 13, x, -0.2);
        }
        soft(t, (-n / 2) * w - 0.24, (n / 2) * w + 0.24, h + outer - 0.02, h + outer + 0.1, -0.42, 0, 0.02);
      },
      { gloss: 0.7 },
    );
    m.part(
      'verdigris',
      (t) => {
        const k = Math.round((n * w) / 0.36);
        for (let i = 0; i < k; i++) {
          const x = (-n / 2) * w + ((i + 0.5) * n * w) / k;
          board(
            t,
            [
              p(x - 0.13, h + outer + 0.09),
              p(x + 0.13, h + outer + 0.09),
              p(x + 0.13, h + outer + 0.2),
              p(x + 0.05, h + outer + 0.26),
              p(x, h + outer + 0.36),
              p(x - 0.05, h + outer + 0.26),
              p(x - 0.13, h + outer + 0.2),
            ],
            -0.36,
            0.1,
          );
        }
      },
      { gloss: 0.5 },
    );
  },
});

/** Half of a heart, from its foot to its dip, for a neck: how far along (0 to 1), and which half. */
const half = (k: number, s: number): P2 => {
  const a = 2.98 - k * 2.72;
  const q = sin(a);
  return [s * 0.5 * q * q * q, 1.62 + 0.031 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))];
};

/** One of the two, up to one knee in the pool: asleep, or with its half of what they do together. */
function flamingo(m: RoomMaker, s: 1 | -1): void {
  const chest = v(s * 0.1, 1.12, 0);
  m.part(
    'flamingo',
    (t) => {
      rod(t, v(s * 0.44, 0.12, 0), v(s * 0.42, 0.95, 0), 0.026, 6);
      pipe(t, [v(s * 0.5, 0.98, 0.03), v(s * 0.52, 0.66, 0.04), v(s * 0.3, 0.6, 0.02)], 0.024, 6);
      const q: Tris = [];
      ball(q, 0, 0, 0, 0.25, 0.86, 13, 8);
      for (let i = 0; i < q.length; i += 3) t.push(q[i]! * 1.45 + s * 0.42, q[i + 1]! + 1.08, q[i + 2]!);
      pipe(t, [v(s * 0.7, 1.12, 0), v(s * 0.98, 1.2, 0)], [0.13, 0.02], 7);
    },
    matt,
  );
  m.part(
    'rose',
    (t) => {
      for (const z of [-1, 1]) {
        const q: Tris = [];
        ball(q, 0, 0, 0, 0.17, 0.8, 10, 6);
        for (let i = 0; i < q.length; i += 3)
          t.push(q[i]! * 1.6 + s * 0.48, q[i + 1]! + 1.12, q[i + 2]! * 0.45 + z * 0.2);
      }
    },
    matt,
  );
  const face = (x: number, y: number, to: V3, shut: boolean) => {
    m.part('flamingo', (t) => ball(t, x, y, 0, 0.085, 0.95, 10, 6), matt);
    m.part(
      'snow',
      (t) =>
        pipe(
          t,
          [v(x + to[0] * 0.05, y + to[1] * 0.05, 0), v(x + to[0] * 0.13, y + to[1] * 0.13, 0)],
          [0.05, 0.04],
          7,
        ),
      matt,
    );
    m.part('ink', (t) => {
      pipe(
        t,
        [v(x + to[0] * 0.13, y + to[1] * 0.13, 0), v(x + to[0] * 0.2, y + to[1] * 0.2 - 0.02, 0)],
        [0.041, 0.012],
        7,
      );
      if (shut) rod(t, v(x - 0.025, y + 0.015, -0.08), v(x + 0.03, y + 0.01, -0.08), 0.008, 4);
      else ball(t, x + s * 0.01, y + 0.02, -0.075, 0.017, 1.1, 6, 4);
    });
  };
  m.vanish(chest, () => {
    m.part(
      'flamingo',
      (t) =>
        pipe(
          t,
          bend(chest, [s * -0.06, 1.62, -0.02], [s * 0.3, 1.52, 0], 7),
          [0.1, 0.075, 0.06, 0.055, 0.055, 0.055, 0.055, 0.06],
          8,
        ),
      matt,
    );
    m.at({ at: [s * 0.34, 1.46, 0] }, () => face(0, 0, [s * 0.75, -0.65, 0], true));
    // (A nightcap. It wasn't its idea.)
    m.part(
      'navy',
      (t) => {
        lathe(t, [p(0.095, 1.5), p(0.075, 1.58), p(0, 1.61)], 9, s * 0.33, 0);
        pipe(
          t,
          [v(s * 0.33, 1.6, 0), v(s * 0.22, 1.6, -0.05), v(s * 0.13, 1.46, -0.06)],
          [0.05, 0.035, 0.01],
          6,
        );
        ball(t, s * 0.13, 1.44, -0.06, 0.035, 1, 7, 4);
      },
      matt,
    );
  });
  m.appear(
    chest,
    () => {
      m.part(
        'flamingo',
        (t) =>
          pipe(
            t,
            Array.from({ length: 15 }, (_, i) => {
              const [x, y] = half(i / 14, s);
              return v(x, y, 0);
            }),
            Array.from({ length: 15 }, (_, i) => 0.1 - Math.min(0.045, i * 0.012)),
            8,
          ),
        matt,
      );
      const [x, y] = half(1, s);
      face(x + s * 0.03, y - 0.03, [-s * 0.3, -0.95, 0], false);
    },
    { after: 0.1, lasts: 5.4 },
  );
}

/** A lamp that wants a rub. He was in the bath. He's always in the bath. */
export const genie = piece({
  id: 'in_r123_genie',
  name: 'Lamp with somebody in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('verdigris', 'Table') },
  build(o, m) {
    m.solidRound(0, 0, 0.34, 1.0);
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, 0.06, 0.26, 14, 0.02);
        drum(t, 0, 0, 0.05, 0.6, 0.07, 10);
        drum(t, 0, 0, 0.58, 0.66, 0.34, 16, 0.02);
      },
      satin,
    );
    m.toy(
      {
        name: 'magic lamp',
        kind: 'once',
        secs: 6.5,
        sound: 'squeak',
        then: [
          ['steam', 0.3],
          ['pop', 0.6],
          ['quack', 1.6],
          ['swish', 6.1],
        ],
        says: [
          '“Your wish is my… hang on, soap in my eye.”',
          'Three wishes. You’ve had one: it was a towel.',
          'He was in the bath. He’s always in the bath.',
          '“Rubber ducks I can do. Anything else is Tuesdays.”',
        ],
      },
      () => {
        m.part(
          'gold',
          (t) => {
            lathe(
              t,
              [
                p(0, 0.66),
                p(0.1, 0.66),
                p(0.07, 0.7),
                p(0.2, 0.78),
                p(0.19, 0.84),
                p(0.09, 0.9),
                p(0.03, 0.93),
                p(0, 0.98),
              ],
              14,
            );
            pipe(
              t,
              bend([0.16, 0.8, 0], [0.32, 0.78, 0], [0.38, 0.94, 0], 5),
              [0.06, 0.05, 0.04, 0.034, 0.03, 0.034],
              7,
            );
            pipe(t, bend([-0.17, 0.84, 0], [-0.38, 0.9, 0], [-0.17, 0.74, 0], 6), 0.018, 5);
          },
          shiny,
        );
        m.appear(
          [0.38, 0.94, 0],
          () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0.38, 0.94, 0], by: 0.05, every: 2.6 }, () => {
              m.part(
                'blue',
                (t) => {
                  pipe(
                    t,
                    [
                      v(0.38, 0.95, 0),
                      v(0.44, 1.08, 0),
                      v(0.3, 1.24, 0),
                      v(0.12, 1.4, 0),
                      v(0.1, 1.62, 0),
                      v(0.12, 1.88, 0),
                      v(0.13, 1.98, 0),
                    ],
                    [0.02, 0.06, 0.12, 0.22, 0.29, 0.24, 0.12],
                    12,
                  );
                  ball(t, 0.14, 2.14, -0.02, 0.23, 0.95, 14, 8);
                  for (const q of [-1, 1]) {
                    pipe(
                      t,
                      bend(
                        [0.12 + q * 0.2, 1.84, 0],
                        [0.12 + q * 0.46, 1.72, -0.05],
                        [0.12 + q * (q > 0 ? 0.42 : 0.34), q > 0 ? 2.12 : 1.6, -0.2],
                        4,
                      ),
                      [0.09, 0.08, 0.07, 0.065, 0.07],
                      8,
                    );
                    ball(t, 0.14 + q * 0.23, 2.12, 0, 0.055, 1, 7, 4);
                  }
                },
                { gloss: 0.4 },
              );
              // A towel, a shower cap, a beard of bubbles.
              m.part(
                'snow',
                (t) => {
                  lathe(t, [p(0.24, 1.36), p(0.31, 1.44), p(0.32, 1.64), p(0.29, 1.66)], 14, 0.11, 0);
                  for (let i = 0; i < 7; i++)
                    ball(
                      t,
                      0.14 + cos(3.4 + i * 0.5) * 0.17,
                      2.02 + sin(3.4 + i * 0.5) * 0.09,
                      -0.16,
                      0.055,
                      1,
                      7,
                      4,
                    );
                },
                matt,
              );
              m.part(
                'icing',
                (t) => {
                  ball(t, 0.14, 2.24, 0.02, 0.24, 0.72, 13, 7);
                  around(10, (_, c, n) => ball(t, 0.14 + c * 0.225, 2.2, 0.01 + n * 0.225, 0.045, 0.8, 6, 3));
                },
                satin,
              );
              m.part(
                'ink',
                (t) => {
                  for (const q of [-1, 1]) ball(t, 0.14 + q * 0.08, 2.13, -0.235, 0.026, 1.25, 7, 4);
                },
                shiny,
              );
              // The duck, for his wish.
              m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.8 }, () =>
                m.at({ at: [0.56, 2.16, -0.2] }, () => duckling(m, 'sunflower', 0.85)),
              );
            }),
          { after: 0.45, lasts: 5.7 },
        );
      },
    );
  },
});

/** Three metres of the sea, indoors. The flamingos came with it. */
export const pool = piece({
  id: 'in_r123_pool',
  name: 'Pool with two flamingos',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.25, 0.7, 2.4, 0.05), skin: skin('verdigris') },
  build(o, m) {
    const r = o.r;
    m.solidRound(0, 0, r + 0.14, 0.4);
    const eight = (k: number): P2[] =>
      Array.from({ length: 32 }, (_, i) => {
        const a = (i * TAU) / 32;
        const u = Math.abs(((i % 4) - 2) / 2);
        return p(cos(a) * k * (0.94 + u * 0.1), sin(a) * k * (0.94 + u * 0.1));
      });
    const wall = (t: Tris, q: readonly P2[], y0: number, y1: number, out: number) =>
      q.forEach((a, i) => {
        const b = q[(i + 1) % q.length]!;
        facing(
          t,
          [v(a[0], y0, a[1]), v(b[0], y0, b[1]), v(b[0], y1, b[1]), v(a[0], y1, a[1])],
          [a[0] * out, 0, a[1] * out],
        );
      });
    const lip = (t: Tris, a: readonly P2[], b: readonly P2[], y: number) =>
      a.forEach((q, i) => {
        const j = (i + 1) % a.length;
        facing(
          t,
          [v(q[0], y, q[1]), v(a[j]![0], y, a[j]![1]), v(b[j]![0], y, b[j]![1]), v(b[i]![0], y, b[i]![1])],
          [0, 1, 0],
        );
      });
    m.part(
      'snow',
      (t) => {
        wall(t, eight(r + 0.14), 0, 0.3, 1);
        lip(t, eight(r + 0.17), eight(r - 0.06), 0.36);
        wall(t, eight(r + 0.17), 0.28, 0.36, 1);
        wall(t, eight(r - 0.06), 0.1, 0.36, -1);
      },
      { gloss: 0.7 },
    );
    m.part(
      o.skin,
      (t) => {
        const q = eight(r + 0.146);
        for (let i = 0; i < 32; i += 2) {
          const [a, b] = [q[i]!, q[i + 1]!];
          facing(
            t,
            [v(a[0], 0.07, a[1]), v(b[0], 0.07, b[1]), v(b[0], 0.23, b[1]), v(a[0], 0.23, a[1])],
            [a[0], 0, a[1]],
          );
        }
      },
      { ...flat, gloss: 0.5 },
    );
    m.part('pool', (t) => laidOut(t, eight(r - 0.05), 0.25), {
      gloss: 1,
      crease: 0,
      casts: false,
      glow: 0.12,
    });
    m.lamp([0, 0.7, 0], 'pool', 0.5, 2.6);
    m.part(
      'ice',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4;
          const d = r * (0.2 + (i % 4) * 0.2);
          laidOut(t, blot(0.09, cos(a) * d, sin(a) * d, i, 9, 0.4), 0.254);
        }
      },
      flat,
    );
    for (const [x, z, k] of [
      [-0.55, -0.35, 1],
      [0.5, 0.42, 0.8],
      [-0.3, 0.62, 0.7],
    ] as const) {
      m.part(
        'leaf',
        (t) =>
          laidOut(
            t,
            Array.from({ length: 15 }, (_, i) => {
              const a = 0.3 + (i * 5.7) / 14;
              return p(x * r + cos(a) * 0.17 * k, z * r + sin(a) * 0.17 * k);
            }).concat([p(x * r, z * r)]),
            0.258,
          ),
        flat,
      );
      m.part(
        'flamingo',
        (t) => {
          around(7, (_, c, s) =>
            ball(t, x * r + c * 0.045 * k, 0.29, z * r + s * 0.045 * k, 0.035 * k, 1.3, 6, 3),
          );
        },
        satin,
      );
    }
    const two = ([1, -1] as const).map((s) =>
      m.toy(
        {
          name: s > 0 ? 'one flamingo' : 'the other flamingo',
          kind: 'once',
          secs: 6,
          sound: 'honk',
          tread: true,
          note: s > 0 ? 0 : 4,
          then: [
            ['swish', 0.2],
            ['splash', 5.6],
          ],
          says: [
            'Half a heart. The other half is asleep.',
            '“I wasn’t asleep. I was being elegant.”',
            'They came with the flat. They’re on the lease.',
            'A mat each, and they’ll show you the thing they do.',
          ],
        },
        () => {
          mat(m, s * 1.08, -1.52, s > 0 ? 'sunflower' : 'lagoon', { mark: 'heart' });
          m.at({ scale: 1.28 }, () => flamingo(m, s));
        },
      ),
    );
    // What they do, when both of them are up.
    m.pair(
      two[0]!,
      two[1]!,
      {
        at: [0, 1.7, 0],
        after: 0.35,
        then: [
          ['musicbox', 0.4],
          ['cheer', 1],
        ],
        says: [
          'There. It takes two necks.',
          'They’ve been practising since the pool went in.',
          'Awww. Don’t look at them, they’ll stop.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 1.1 }, () =>
          m.part('poppy', (t) => board(t, heart(0.42, 0, 2.12), -0.06, 0.12, 0.02), {
            glow: 0.55,
            casts: false,
          }),
        );
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4;
          m.move({ k: 'ride', way: [0, 1.5, 0], every: 1.7 + (i % 3) * 0.35, phase: i / 9 }, () =>
            m.part(
              i % 2 ? 'icing' : 'poppy',
              (t) => laidOnWall(t, heart(0.09, cos(a) * (0.45 + (i % 4) * 0.2), 0.75), sin(a) * 0.7 - 0.1),
              { crease: 0, glow: 0.4, casts: false },
            ),
          );
        }
        m.lamp([0, 2.1, -0.7], 'flamingo', 1.4, 4);
      },
    );
  },
});

/** It's been told it can't come on the furniture. It isn't on the furniture. */
export const carpet = piece({
  id: 'in_r123_carpet',
  name: 'Carpet that hovers',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 1.9, 1, 3, 0.05),
    d: size('Depth', 1.15, 0.6, 2, 0.05),
    up: size('How high', 0.42, 0.1, 2, 0.05),
    a: skin('jam'),
    b: skin('gold'),
  },
  build(o, m) {
    const { w, d } = o;
    const wave = (x: number) => 0.05 * sin(x * 4.2);
    m.part('mist', (t) => laidOut(t, round(18, w * 0.42, 0, 0, 0.6), 0.006), {
      ...flat,
      clear: true,
      casts: false,
    });
    m.toy(
      {
        name: 'carpet',
        kind: 'once',
        secs: 5,
        sound: 'whee',
        says: [
          'All aboard. Mind the lamps.',
          'It’s only a short hop. It’s only a hall carpet.',
          'It wants to go out. It’s raining. It can’t go out.',
          'Would you like the window seat?',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.5, every: 4.6 }, () =>
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 2.3 }, () =>
            m.move({ k: 'bob', way: [0, 0.05, 0], every: 2.6 }, () => {
              const strip = (t: Tris, x0: number, x1: number, z0: number, z1: number, up: number) => {
                const n = Math.max(1, Math.round((x1 - x0) / 0.16));
                for (let i = 0; i < n; i++) {
                  const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
                  sheet(t, [
                    v(a, o.up + wave(a) + up, z0),
                    v(b, o.up + wave(b) + up, z0),
                    v(b, o.up + wave(b) + up, z1),
                    v(a, o.up + wave(a) + up, z1),
                  ]);
                }
              };
              m.part(
                o.a,
                (t) => {
                  strip(t, -w / 2, w / 2, -d / 2, d / 2, 0);
                  strip(t, -w / 2, w / 2, -d / 2, d / 2, 0.03);
                  for (const s of [-1, 1])
                    for (let i = 0; i < 12; i++) {
                      const [a, b] = [-w / 2 + (w * i) / 12, -w / 2 + (w * (i + 1)) / 12];
                      facing(
                        t,
                        [
                          v(a, o.up + wave(a), (s * d) / 2),
                          v(b, o.up + wave(b), (s * d) / 2),
                          v(b, o.up + wave(b) + 0.03, (s * d) / 2),
                          v(a, o.up + wave(a) + 0.03, (s * d) / 2),
                        ],
                        [0, 0, s],
                      );
                    }
                },
                { crease: 60, gloss: 0 },
              );
              m.part(
                o.b,
                (t) => {
                  for (const s of [-1, 1]) {
                    strip(
                      t,
                      -w / 2 + 0.07,
                      w / 2 - 0.07,
                      s * (d / 2 - 0.09) - 0.025,
                      s * (d / 2 - 0.09) + 0.025,
                      0.036,
                    );
                    for (let i = 0; i < 10; i++)
                      rod(
                        t,
                        v(
                          (s * w) / 2,
                          o.up + wave((s * w) / 2) + 0.015,
                          -d / 2 + 0.06 + (i * (d - 0.12)) / 9,
                        ),
                        v(
                          s * (w / 2 + 0.13),
                          o.up + wave((s * w) / 2) - 0.04,
                          -d / 2 + 0.06 + (i * (d - 0.12)) / 9,
                        ),
                        0.012,
                        3,
                      );
                  }
                  strip(t, -0.3, 0.3, -0.05, 0.05, 0.037);
                  strip(t, -0.05, 0.05, -0.3, 0.3, 0.037);
                },
                { gloss: 0.4 },
              );
              m.part(
                'snow',
                (t) => {
                  strip(t, -0.62, -0.5, -0.14, 0.14, 0.037);
                  strip(t, 0.5, 0.62, -0.14, 0.14, 0.037);
                },
                flat,
              );
              m.part(
                'verdigris',
                (t) => {
                  soft(t, 0.3, 0.7, o.up + 0.03, o.up + 0.2, 0.02, 0.38, 0.06);
                },
                matt,
              );
              m.part(
                'snow',
                (t) => {
                  ball(t, -0.45, o.up + 0.15, 0.1, 0.09, 0.85, 9, 5);
                  pipe(
                    t,
                    [v(-0.53, o.up + 0.14, 0.1), v(-0.62, o.up + 0.18, 0.1), v(-0.66, o.up + 0.25, 0.1)],
                    [0.025, 0.016, 0.012],
                    5,
                  );
                },
                shiny,
              );
            }),
          ),
        ),
    );
  },
});

/** Stars, with a hole punched wherever a star should be. */
export const lanterns = piece({
  id: 'in_r123_stars',
  name: 'Star lanterns',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    n: count('How many', 3, 1, 5),
    drop: size('How far down', 1.1, 0.4, 2.4, 0.05),
    skin: skin('butter'),
  },
  build(o, m) {
    const at = Array.from(
      { length: o.n },
      (_, i) =>
        [
          (i - (o.n - 1) / 2) * 0.62,
          -o.drop + (i % 2 ? 0.34 : 0) + i * 0.05,
          i % 2 ? 0.12 : 0,
          i % 2 ? 0.27 : 0.35,
        ] as const,
    );
    m.part(
      'gold',
      (t) => {
        for (const [x, y, z, r] of at) {
          rod(t, v(x, 0, z), v(x, y + r, z), 0.008, 3);
          ball(t, x, y - r - 0.03, z, 0.03, 1.3, 6, 4);
        }
      },
      shiny,
    );
    lamp(
      m,
      {
        name: 'star lanterns',
        at: [0, -o.drop - 0.3, -0.2],
        c: 'amber',
        power: 1.55,
        reach: 5.4,
        says: ['Click. Good evening, sky.', 'They only come out when you’re not looking.'],
      },
      () => {
        for (const [k, [x, y, z, r]] of at.entries())
          m.part(
            k % 2 ? 'flamingo' : o.skin,
            (t) => {
              for (let i = 0; i < 12; i++) {
                const y2 = 1 - ((i + 0.5) * 2) / 12;
                const q = Math.sqrt(1 - y2 * y2);
                const a = i * 2.4;
                const [dx, dy, dz] = [cos(a) * q, y2, sin(a) * q];
                pipe(
                  t,
                  [
                    v(x + dx * r * 0.35, y + dy * r * 0.35, z + dz * r * 0.35),
                    v(x + dx * r, y + dy * r, z + dz * r),
                  ],
                  [r * 0.3, 0.004],
                  4,
                );
              }
              ball(t, x, y, z, r * 0.5, 1, 8, 5);
            },
            { glow: 0.85, casts: false, crease: 10 },
          );
      },
    );
  },
});

/** Palms like it here. It's the damp. */
export const palm = piece({
  id: 'in_r123_palm',
  name: 'Palm in a pot',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 2.1, 1.2, 3.4, 0.05), skin: skin('verdigris', 'Pot') },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.28, 1);
    m.part(
      o.skin,
      (t) => lathe(t, [p(0, 0), p(0.2, 0), p(0.29, 0.2), p(0.24, 0.38), p(0.28, 0.42), p(0, 0.4)], 14),
      shiny,
    );
    m.part(
      'chestnut',
      (t) => {
        const n = 7;
        for (let i = 0; i < n; i++)
          lathe(
            t,
            [
              p(0.06, 0.36 + (i * (h - 0.8)) / n),
              p(0.09, 0.36 + ((i + 0.9) * (h - 0.8)) / n),
              p(0.05, 0.36 + ((i + 1) * (h - 0.8)) / n),
            ],
            8,
            i * i * 0.0035,
          );
      },
      matt,
    );
    const X = 0.17;
    m.move({ k: 'swing', axis: [0, 0, 1], at: [X, h - 0.45, 0], by: 0.03, every: 3.4 }, () => {
      for (const [c, k] of [
        ['leaf', 0],
        ['meadow', 1],
      ] as const)
        m.part(
          c,
          (t) => {
            for (let i = k; i < 10; i += 2) {
              const a = i * 0.628 + 0.2;
              const [x, z] = [cos(a), sin(a)];
              const way = bend(
                [X, h - 0.45, 0],
                [X + x * 0.42, h + 0.12, z * 0.42],
                [X + x * 0.92, h - 0.62 + (i % 3) * 0.1, z * 0.92],
                5,
              );
              for (let j = 1; j < way.length; j++) {
                const [q, r] = [way[j - 1]!, way[j]!];
                const [g, f] = [0.15 * (1.05 - (j - 1) / 5.4), 0.15 * (1.05 - j / 5.4)];
                for (const s of [-1, 1])
                  sheet(t, [
                    q,
                    v(q[0] - z * g * s, q[1] - 0.05, q[2] + x * g * s),
                    v(r[0] - z * f * s, r[1] - 0.05, r[2] + x * f * s),
                    r,
                  ]);
              }
            }
          },
          { crease: 0, gloss: 0 },
        );
    });
    m.part(
      'chestnut',
      (t) => {
        for (let i = 0; i < 3; i++)
          ball(t, X + cos(i * 2.1) * 0.1, h - 0.52, sin(i * 2.1) * 0.1, 0.065, 1, 7, 4);
      },
      matt,
    );
  },
});

/** The twin-dome flats: marble to the ankles. */
const room: RoomRecipe = {
  v: 1,
  id: 'R123',
  name: 'Twin-dome flats',
  w: 9.6,
  d: 6.2,
  h: 3.5,
  yaw: -0.22,
  floor: 'check',
  dim: 0.42,
  paint: { floor: 'wine', floor2: 'jam', wood: 'mahogany', trim: 'gold', wall: 'flamingo' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.5, top: 'round', c: 'navy' },
    { kind: 'window', wall: 'right', along: -0.4, w: 1.1, h: 1.6, up: 1.1, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 'front', along: -2.6, w: 1.2, h: 1.6, up: 0.9, top: 'round' },
  ],
  pieces: [
    { p: 'in_r123_arches', wall: ['back', 0], o: { n: 4, w: 1.85, h: 1.85 } },
    { p: 'in_r123_pool', at: [0.15, 0, 0.5], o: { r: 1.3 } },
    { p: 'in_r123_carpet', at: [-2.75, 0, 1.55], deg: 8 },
    { p: 'in_r123_genie', at: [1.95, 0, 1.75], deg: -10 },
    { p: 'in_r123_stars', at: [-1.45, 0, 1.9], o: { n: 3, drop: 0.95 } },
    { p: 'in_r123_stars', at: [2.9, 0, 1.9], o: { n: 2, drop: 0.95, skin: 'peach' } },
    { p: 'in_r123_palm', at: [-4.1, 0, 2.15], o: { h: 2.3 } },
    { p: 'in_r123_palm', at: [4.1, 0, 2.2], deg: 180, o: { h: 2.2, skin: 'gold' } },
    { p: 'in_counter', wall: ['right', 1.1], o: { w: 2, skin: 'navy', has: 'both', top: 'snow' } },
    { p: 'in_terrace_sconce', wall: ['right', 2.5, 1.8], o: { kind: 'shade', skin: 'amber', arm: 'gold' } },
    { nook: 'fond', at: [2.35, 0, -1.75], deg: 75 },
    { nook: 'table', at: [-2.35, 0, -1.6] },
    {
      p: 'in_bed',
      wall: ['left', 0.75],
      o: { w: 1.6, l: 1.95, quilt: 'plum', pattern: 'dots', head: 'round', skin: 'gold' },
    },
    { nook: 'bed', wall: ['left', -1.05] },
    { p: 'in_doormat', at: [0, 0, -2.7], o: { skin: 'navy' } },
  ],
};
export default room;

import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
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
import { good } from '../../../kit/shelves/insideGoods';
import {
  TAU,
  arc,
  around,
  bird,
  bx,
  chip,
  egg,
  facing2,
  flat,
  folk,
  lit,
  matt,
  onSide,
  rod,
  sag,
  satin,
  shiny,
  splat,
} from './_tall';

/** The sail tower: an office with a mast through it. The wind is from the right, and everything has got used to it. */

/** The mast, its boom, and the sail with the weather in it. */
export const sail = piece({
  id: 'in_c222_3_sail',
  name: 'Mast and sail',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 4.1, 2.5, 5, 0.1), w: size('How wide', 3.9, 2, 5, 0.1), skin: skin('snow') },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        pipe(t, [v(0, 0, 0), v(0, o.h * 0.5, 0), v(0, o.h, 0)], [0.17, 0.14, 0.11], 12);
        rod(t, v(0.05, 1.42, 0), v(o.w + 0.15, 1.56, 0), 0.075, 9);
      },
      satin,
    );
    m.part(
      'navy',
      (t) => {
        for (const y of [0.34, 1.32, 1.52, 2.6]) drum(t, 0, 0, y, y + 0.1, 0.2, 12, 0.02);
        drum(t, 0, 0, 0, 0.1, 0.42, 16, 0.03);
        ball(t, o.w + 0.18, 1.56, 0, 0.11, 1, 8, 5);
      },
      satin,
    );
    // Rope round its foot, and an anchor to keep the building where it is.
    m.part(
      'birch',
      (t) => {
        for (let i = 0; i < 4; i++) arcFlat(t, 0, 0.13 + i * 0.05, 0, 0.36 - i * 0.03);
      },
      matt,
    );
    m.toy(
      {
        name: 'sail',
        sound: 'swish',
        says: [
          'Whoomph. That’s the third floor turned round.',
          'We’re doing four knots. The bank’s only doing two.',
          'Hold on to your tea!',
        ],
      },
      () => {
        const [n, k] = [9, 7];
        // Full of wind already; when it is tapped it takes more.
        const at = (i: number, j: number, full: number): V3 => {
          const y = 1.62 + (o.h - 0.25 - 1.62) * (j / k);
          const wide = (o.w - 0.1) * (1 - (j / k) * 0.94);
          const u = i / n;
          const belly = full * 4 * u * (1 - u) * (0.35 + 0.65 * (4 * (j / k) * (1 - j / k))) + 0.05;
          return [0.12 + u * wide, y + (1 - j / k) * u * 0.02, -belly];
        };
        m.move({ k: 'swing', axis: [0, 1, 0.1], at: [0, 0, 0], by: 0.16, every: 1.7 }, () => {
          for (const c of [0, 1])
            m.part(
              c ? 'lagoon' : o.skin,
              (t) => {
                for (let j = 0; j < k; j++) {
                  if ((j === 1 || j === 4) !== !!c) continue;
                  for (let i = 0; i < n; i++)
                    facing2(t, [
                      at(i, j, 0.62),
                      at(i + 1, j, 0.62),
                      at(i + 1, j + 1, 0.62),
                      at(i, j + 1, 0.62),
                    ]);
                }
              },
              { gloss: 0.1, crease: 70 },
            );
          m.part(
            'navy',
            (t) => {
              pipe(
                t,
                Array.from({ length: k + 1 }, (_, j) => at(n, j, 0.62)),
                0.026,
                5,
              );
              pipe(
                t,
                Array.from({ length: n + 1 }, (_, i) => at(i, 0, 0.62)),
                0.026,
                5,
              );
            },
            matt,
          );
          // Its number is a duck.
          m.at({ at: [1.35, 2.35, -0.66], deg: -8, scale: 2.1 }, () => {
            m.part(
              'sunflower',
              (t) => {
                board(t, round(14, 0.13, 0, 0, 0.72), -0.03, 0.02);
                board(t, round(12, 0.075, -0.09, 0.13), -0.035, 0.02);
                board(t, [p(0.1, 0.02), p(0.2, 0.1), p(0.12, -0.05)], -0.03, 0.02);
              },
              flat,
            );
            m.part(
              'marigold',
              (t) => board(t, [p(-0.155, 0.14), p(-0.24, 0.115), p(-0.155, 0.095)], -0.034, 0.02),
              flat,
            );
            m.part('ink', (t) => board(t, round(7, 0.013, -0.105, 0.15), -0.045, 0.01), flat);
          });
        });
      },
    );
    m.part(
      'tomato',
      (t) => facing2(t, [v(0, o.h - 0.05, 0), v(0.9, o.h - 0.16, -0.08), v(0, o.h - 0.3, 0)]),
      matt,
    );
    m.solidRound(0, 0, 0.3, 2);
  },
});
/** A turn of rope lying flat. */
function arcFlat(t: Tris, x: number, y: number, z: number, r: number): void {
  pipe(
    t,
    Array.from({ length: 15 }, (_, i) => v(x + cos((i / 14) * TAU) * r, y, z + sin((i / 14) * TAU) * r)),
    0.035,
    5,
  );
}

/** The lunch goes up. It comes down again by itself, sooner or later. */
export const hoist = piece({
  id: 'in_c222_3_hoist',
  name: 'Lunch being hoisted',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { up: size('How high', 1.7, 0.6, 2.4, 0.1) },
  build(o, m) {
    const top = o.up + 1.9;
    m.part(
      'larch',
      (t) => {
        rod(t, v(0.95, 0, 0.1), v(0.95, top, 0.1), 0.075, 9);
        rod(t, v(1.05, top - 0.08, 0.1), v(-0.15, top - 0.02, 0.0), 0.06, 8);
        rod(t, v(0.95, top - 0.75, 0.1), v(0.4, top - 0.06, 0.05), 0.045, 7);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        onSide(t, -0.03, top - 0.2, 0, (q) => drum(q, 0, 0, 0, 0.07, 0.12, 12, 0.015));
      },
      shiny,
    );
    m.toy(
      {
        name: 'lunch',
        sound: 'whirr',
        says: [
          'Heave! …Heave! …Cheese and pickle!',
          'It’s for the ninth floor. They’ll never finish it.',
          'Up she goes. Mind the crumbs.',
        ],
      },
      () => {
        m.part('birch', (t) => rod(t, v(0.12, top - 0.2, 0), v(0.62, 0.66, -0.42), 0.018, 5), matt);
        m.move({ k: 'open', way: [0, o.up, 0] }, () => {
          m.part(
            'birch',
            (t) => {
              for (const [x, z] of [
                [-0.48, -0.32],
                [0.48, -0.32],
                [-0.48, 0.32],
                [0.48, 0.32],
              ] as const)
                rod(t, v(x, 0.16, z), v(0, 1.05, 0), 0.012, 4);
              rod(t, v(0, 1.05, 0), v(0, 1.7, 0), 0.014, 4);
            },
            matt,
          );
          m.part('oak', (t) => bx(t, 0, 0.12, 0, 1.12, 0.06, 0.8, 0.02), satin);
          // The sandwich.
          const slab = (c: string, y: number, h: number, w: number, d: number, g = 0.1) =>
            m.part(c, (t) => bx(t, 0, y, 0, w, h, d, Math.min(0.05, h / 2)), { gloss: g });
          slab('bread', 0.18, 0.13, 0.94, 0.62);
          slab('lettuce', 0.3, 0.04, 1.04, 0.72);
          slab('cheese', 0.335, 0.05, 1.0, 0.68, 0.6);
          slab('tomato2', 0.38, 0.05, 0.9, 0.6, 0.8);
          slab('lettuce+', 0.42, 0.04, 1.02, 0.7);
          slab('bread', 0.455, 0.15, 0.94, 0.62);
          m.part('larch', (t) => rod(t, v(0, 0.3, 0), v(0, 0.82, 0), 0.014, 5), satin);
          m.part('leaf', (t) => egg(t, 0, 0.8, 0, 0.055, 0.07, 0.055, 8, 5), shiny);
        });
        // The crew: one gull who pulls, and one who says "heave".
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0.66, 0, -0.42], by: 0.16, every: 0.9 }, () =>
          m.at({ at: [0.68, 0, -0.45], deg: 40, scale: 1.35 }, () =>
            bird(m, {
              c: 'snow',
              wing: 'steel',
              legs: 0.12,
              neck: 0.03,
              tailC: 'ink',
              head: () => sailorHat(m),
            }),
          ),
        );
      },
    );
    m.at({ at: [1.35, 0, -0.35], deg: 60, scale: 1.2 }, () =>
      bird(m, { c: 'snow', wing: 'steel', legs: 0.12, neck: 0.03, tailC: 'ink' }),
    );
    m.solid(-0.56, 0.56, -0.4, 0.4, 0.7);
    m.solidRound(0.95, 0.1, 0.1, 2);
    m.solidRound(0.7, -0.45, 0.2, 0.6);
    m.solidRound(1.35, -0.35, 0.2, 0.6);
    m.place([-0.1, 0, -1.0], 'eat', 'stand', 180);
  },
});
/** A white cap on a bird's head. */
function sailorHat(m: Parameters<Parameters<typeof piece>[0]['build']>[1]): void {
  m.part('snow', (t) => lathe(t, [p(0.06, 0.07), p(0.095, 0.09), p(0.095, 0.14), p(0, 0.13)], 10), matt);
  m.part('navy', (t) => lathe(t, [p(0.097, 0.095), p(0.097, 0.115)], 10), matt);
}

/** Half a rowing boat makes a very good desk, as long as nobody pulls out the plug. */
export const desk = piece({
  id: 'in_c222_3_desk',
  name: 'Rowing-boat desk',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('navy') },
  build(o, m) {
    // The hull: its ribs along x, the bow at the picture's left.
    const N = 8;
    const at = (i: number, s: number, k: number): V3 => {
      const u = i / N;
      const beam = 0.46 * Math.sqrt(Math.max(0, 1 - u * u * u)) + 0.02;
      const x = -0.85 + u * 1.95;
      const y = [0.12 + u * u * 0.12, 0.3 + u * 0.1, 0.72 + u * u * 0.22][k]!;
      return [x + (k === 2 ? u * 0.12 : 0), y, s * beam * [0.35, 0.8, 1][k]!];
    };
    const skinOf = (c: string, k: number) =>
      m.part(
        c,
        (t) => {
          for (let i = 0; i < N; i++)
            for (const s of [-1, 1])
              facing2(t, [at(i, s, k), at(i + 1, s, k), at(i + 1, s, k + 1), at(i, s, k + 1)]);
          facing2(t, [at(0, -1, k), at(0, 1, k), at(0, 1, k + 1), at(0, -1, k + 1)]);
        },
        { gloss: 0.5, crease: 45 },
      );
    skinOf(`${o.skin}`, 0);
    skinOf('snow', 1);
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            Array.from({ length: N + 1 }, (_, i) => at(i, s, 2)),
            0.035,
            6,
          );
        // The desk's own top, laid across.
        soft(t, -0.92, 0.72, 0.72, 0.79, -0.44, 0.44, 0.02);
        for (const x of [-0.7, 0.3]) bx(t, x, 0, 0, 0.1, 0.2, 0.8, 0.02);
      },
      satin,
    );
    m.at({ at: [0.05, 0.79, 0.02], deg: 180, scale: 1.45 }, () => good(m, 'screens', 1));
    m.at({ at: [-0.62, 0.79, -0.05], scale: 1.3 }, () => good(m, 'cups', 3));
    // The papers, and what keeps them there.
    m.part(
      'paper',
      (t) => {
        for (let i = 0; i < 3; i++) bx(t, 0.48 + i * 0.012, 0.79 + i * 0.012, 0.1, 0.24, 0.01, 0.32, 0.003);
      },
      matt,
    );
    m.at({ at: [0.48, 0.83, 0.1], scale: 1 }, () => good(m, 'anchors', 0));
    // An oar for a ruler.
    m.part(
      'birch',
      (t) => {
        rod(t, v(1.35, 0.02, -0.52), v(0.4, 1.0, -0.5), 0.025, 6);
        soft(t, 0.2, 0.5, 0.98, 1.0, -0.56, -0.44, 0.01);
      },
      satin,
    );
    // A barrel to sit on.
    m.part(
      'oak',
      (t) => lathe(t, [p(0, 0), p(0.19, 0), p(0.24, 0.22), p(0.2, 0.44), p(0, 0.44)], 12, -0.1, 0.82),
      satin,
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const [y, r] of [
          [0.1, 0.225],
          [0.33, 0.228],
        ] as const)
          lathe(t, [p(r, y), p(r + 0.008, y + 0.05)], 12, -0.1, 0.82);
      },
      shiny,
    );
    m.solid(-0.95, 1.15, -0.5, 0.5, 0.9);
    m.solidRound(-0.1, 0.82, 0.2, 0.44);
    m.place([-0.1, 0, 0.82], 'desk', 'sit', 0);
  },
});

/** Off watch. He said to wake him if we saw land, and then he went to sleep in the middle of it. */
export const hammock = piece({
  id: 'in_c222_3_hammock',
  name: 'Hammock with a sea dog',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 2.6, 2, 3.4, 0.1), skin: skin('tomato') },
  build(o, m) {
    const k = o.w / 2;
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * k, 0, 0), v(s * (k + 0.1), 1.6, 0), 0.07, 8);
          bx(t, s * k, 0, 0, 0.16, 0.08, 0.9, 0.03);
        }
      },
      satin,
    );
    m.toy(
      {
        name: 'sea dog',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          '“Land ahoy… zzz.”',
          'He’s on nights. And days.',
          'Captain’s orders: nobody tell the captain.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.5, 0], by: 0.13, every: 3.4 }, () => {
          const n = 10;
          const line = (s: number): V3[] =>
            sag([-k + 0.3, 1.18, s * 0.34], [k - 0.3, 1.18, s * 0.34], 0.44, n);
          const [a, b, c] = [line(-1), sag([-k + 0.3, 1.1, 0], [k - 0.3, 1.1, 0], 0.6, n), line(1)];
          for (const q of [0, 1])
            m.part(
              q ? 'snow' : o.skin,
              (t) => {
                for (let i = q; i < n; i += 2) {
                  facing2(t, [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!]);
                  facing2(t, [b[i]!, b[i + 1]!, c[i + 1]!, c[i]!]);
                }
              },
              { gloss: 0, crease: 70 },
            );
          m.part(
            'birch',
            (t) => {
              for (const s of [-1, 1])
                for (const z of [-0.34, -0.1, 0.1, 0.34])
                  rod(t, v(s * (k - 0.3), 1.16, z), v(s * (k + 0.07), 1.5, 0), 0.011, 4);
            },
            matt,
          );
          // The dog: a tummy, four paws, a nose.
          m.at({ at: [0, 0.74, 0] }, () => {
            m.move(
              { k: 'bob', way: [0, 0.035, 0], every: 3.2 },
              () => m.part('snow', (t) => egg(t, 0.02, 0.06, 0, 0.5, 0.2, 0.25, 12, 7), matt),
              false,
            );
            m.part(
              'navy',
              (t) => {
                for (const x of [-0.2, 0, 0.2])
                  onSide(t, x - 0.035, 0.06, 0, (q) => drum(q, 0, 0, 0, 0.07, 0.215, 14, 0.01, 0.222));
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                for (const [x, z] of [
                  [0.42, -0.14],
                  [0.42, 0.14],
                  [-0.3, -0.24],
                  [-0.3, 0.24],
                ] as const)
                  pipe(t, [v(x * 0.8, 0.12, z * 0.8), v(x * 1.05, 0.34, z)], [0.07, 0.06], 7);
                egg(t, -0.6, 0.15, 0, 0.2, 0.17, 0.18, 11, 7);
                egg(t, -0.58, 0.29, 0, 0.1, 0.13, 0.085, 9, 5);
              },
              matt,
            );
            m.part(
              'cocoa',
              (t) => {
                for (const s of [-1, 1]) egg(t, -0.72, 0.05, s * 0.17, 0.12, 0.05, 0.07, 8, 5);
                ball(t, -0.55, 0.42, 0, 0.04, 0.8, 7, 4);
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(-0.7, 0.27, s * 0.055), v(-0.68, 0.285, s * 0.08), v(-0.66, 0.275, s * 0.105)],
                    0.009,
                    4,
                  );
              },
              satin,
            );
            m.at({ at: [-0.8, 0.16, 0], tip: 80, scale: 1.7 }, () => {
              m.part(
                'snow',
                (t) => lathe(t, [p(0.06, -0.02), p(0.1, 0), p(0.1, 0.05), p(0, 0.045)], 12),
                matt,
              );
              m.part('navy', (t) => lathe(t, [p(0.102, 0.005), p(0.102, 0.025)], 12), matt);
            });
          });
        }),
    );
    m.solidRound(-k, 0, 0.14, 1.6);
    m.solidRound(k, 0, 0.14, 1.6);
    m.solid(-k + 0.3, k - 0.3, -0.3, 0.3, 1.2, 0.6);
  },
});

/** The chart: the pond in the park, sounded, buoyed, and with its monster marked. */
export const chart = piece({
  id: 'in_c222_3_chart',
  name: 'Chart of the pond',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.3, 1.2, 3.4, 0.1) },
  build(o, m) {
    m.at({ scale: o.w / 2.3 }, () => {
      m.part(
        'oak',
        (t) => {
          for (const y of [-0.8, 0.8])
            onSide(t, -1.22, y, -0.06, (q) => drum(q, 0, 0, 0, 2.44, 0.055, 9, 0.01));
        },
        satin,
      );
      m.part('cream2', (t) => chip(t, 0, -0.8, -0.04, 2.3, 1.6), { crease: 0, gloss: 0 });
      const lift = (t: Tris, make: (q: Tris) => void, z: number) => {
        const q: Tris = [];
        make(q);
        for (let i = 0; i < q.length; i += 9)
          facing(
            t,
            [0, 3, 6].map((k) => v(q[i + k]!, q[i + k + 2]!, z)),
            [0, 0, -1],
          );
      };
      m.part('pool', (t) => lift(t, (q) => splat(q, 0.1, 0, 0, 0.86, 2), -0.046), flat);
      m.part('ice', (t) => lift(t, (q) => splat(q, 0.02, 0, 0.02, 0.5, 5), -0.05), flat);
      m.part(
        'leaf',
        (t) => {
          for (const [x, y] of [
            [0.95, 0.5],
            [0.98, -0.42],
            [-0.92, -0.55],
            [-0.98, 0.2],
          ] as const)
            board(t, round(8, 0.11, x, y), -0.055, 0.012);
        },
        flat,
      );
      // The way round it: dots, and a cross.
      m.part(
        'tomato',
        (t) => {
          for (let i = 0; i < 9; i++)
            chip(t, 0.66 - i * 0.12, -0.34 + 0.16 * sin(i * 0.8) - 0.015, -0.056, 0.06, 0.03);
          for (const a of [0.78, 2.36]) {
            const [c, s] = [cos(a) * 0.12, sin(a) * 0.12];
            facing(
              t,
              [
                v(-0.52 + c - s * 0.2, -0.22 + s + c * 0.2, -0.057),
                v(-0.52 + c + s * 0.2, -0.22 + s - c * 0.2, -0.057),
                v(-0.52 - c + s * 0.2, -0.22 - s - c * 0.2, -0.057),
                v(-0.52 - c - s * 0.2, -0.22 - s + c * 0.2, -0.057),
              ],
              [0, 0, -1],
            );
          }
        },
        flat,
      );
      m.part(
        'navy',
        (t) => {
          board(t, star(4, 0.2, 0.055, -0.85, -0.05 - 0.45 + 0.95), -0.056, 0.01);
          arc(t, -0.85, 0.45, -0.052, 0.12, 0.135, 0, TAU, 0.006, 14);
        },
        flat,
      );
      m.toy(
        {
          name: 'chart',
          kind: 'once',
          secs: 3,
          sound: 'quack',
          says: [
            'Here be duck.',
            'Nobody’s ever been across. Nobody’s ever come back wet.',
            'It’s two foot deep. We don’t write that down.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [-0.7, 0.12, 0], every: 1.5 }, () => {
            m.part(
              'ink',
              (t) => {
                for (let i = 0; i < 3; i++)
                  arc(
                    t,
                    0.05 - i * 0.2 + 0.28,
                    0.02,
                    -0.075,
                    0.075 - i * 0.012,
                    0.11 - i * 0.012,
                    0,
                    Math.PI,
                    0.02,
                    7,
                  );
              },
              flat,
            );
            m.at({ at: [0.55, 0.02, -0.07], scale: 1.5 }, () => {
              m.part(
                'sunflower',
                (t) => {
                  board(t, round(12, 0.13, 0, 0.04, 0.72), -0.03, 0.02);
                  board(t, round(12, 0.085, -0.08, 0.18), -0.034, 0.02);
                },
                flat,
              );
              m.part(
                'marigold',
                (t) => board(t, [p(-0.15, 0.2), p(-0.25, 0.165), p(-0.15, 0.13)], -0.034, 0.02),
                flat,
              );
              m.part('ink', (t) => board(t, round(7, 0.016, -0.1, 0.2), -0.046, 0.01), flat);
            });
          }),
      );
    });
  },
});

/** Where the wind comes from. When it is off sick, there is this. */
export const fan = piece({
  id: 'in_c222_3_fan',
  name: 'Wind department',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.66, 0.35, 0.9, 0.02), skin: skin('navy') },
  build(o, m) {
    const y = o.r + 0.5;
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.44, 18, 0.03);
        rod(t, v(0, 0.1, 0.12), v(0, y, 0.12), 0.075, 9);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        arc(t, 0, y, -0.24, o.r, o.r + 0.05, 0, TAU, 0.05, 26);
        arc(t, 0, y, 0.1, o.r * 0.96, o.r + 0.02, 0, TAU, 0.04, 22);
        around(14, (c, s) => {
          pipe(
            t,
            [
              v(c * 0.1, y + s * 0.1, -0.27),
              v(c * o.r * 0.7, y + s * o.r * 0.7, -0.27),
              v(c * o.r, y + s * o.r, -0.21),
            ],
            0.011,
            4,
          );
          rod(t, v(c * o.r, y + s * o.r, -0.2), v(c * o.r, y + s * o.r, 0.12), 0.012, 4);
        });
        board(t, round(12, 0.12, 0, y), -0.29, 0.04, 0.01);
      },
      shiny,
    );
    m.toy(
      {
        name: 'wind department',
        sound: 'whirr',
        on: true,
        says: [
          'Off, and everybody falls over the other way.',
          'Force six. That’s “hold your hat” in the book.',
          'He’s been head of wind for years.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, y, 0], rate: 1.7 }, () =>
          m.part(
            'tomato',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const a = (i / 4) * TAU;
                const q = (r: number, b: number): P2 => [cos(a + b) * r, y + sin(a + b) * r];
                board(
                  t,
                  [q(0.06, 0), q(o.r * 0.6, -0.34), q(o.r * 0.9, -0.12), q(o.r * 0.86, 0.3), q(0.1, 0.5)],
                  -0.1 - i * 0.005,
                  0.03,
                  0.008,
                );
              }
            },
            satin,
          ),
        );
        for (let i = 0; i < 3; i++)
          m.move(
            {
              k: 'swing',
              axis: [1, 0, 0],
              at: [0, y - 0.2 + i * 0.24, -0.27],
              by: 0.2,
              every: 0.5 + i * 0.07,
              phase: i * 0.3,
            },
            () =>
              m.part(
                ['sunflower', 'snow', 'lagoon'][i]!,
                (t) => {
                  const x = (i - 1) * 0.26;
                  const q = Array.from({ length: 7 }, (_, j) =>
                    v(x, y - 0.2 + i * 0.24 + sin(j * 1.3) * 0.04, -0.27 - j * 0.11),
                  );
                  for (let j = 0; j + 1 < q.length; j++) {
                    const [a, b] = [q[j]!, q[j + 1]!];
                    facing2(t, [
                      v(a[0] - 0.03, a[1], a[2]),
                      v(a[0] + 0.03, a[1], a[2]),
                      v(b[0] + 0.03, b[1], b[2]),
                      v(b[0] - 0.03, b[1], b[2]),
                    ]);
                  }
                },
                { gloss: 0, casts: false },
              ),
          );
      },
    );
    m.solidRound(0, 0, 0.44, y + o.r);
  },
});

/** A ship's lantern, hanging the way everything hangs in here: a bit to the left. */
export const lantern = piece({
  id: 'in_c222_3_lantern',
  name: 'Lantern in the wind',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    drop: size('How far down', 1, 0.4, 2.4, 0.1),
    lean: size('How windy', 15, -30, 30, 1),
    skin: skin('bulb'),
  },
  build(o, m) {
    m.at({ tip: o.lean }, () =>
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 2.3 }, () => {
        const y = -o.drop;
        m.part('birch', (t) => rod(t, v(0, 0, 0), v(0, y + 0.3, 0), 0.018, 5), { casts: false });
        m.part(
          'gold',
          (t) => {
            lathe(t, [p(0.14, y - 0.2), p(0.17, y - 0.17), p(0.14, y - 0.13)], 12);
            lathe(t, [p(0.16, y + 0.12), p(0.12, y + 0.2), p(0.03, y + 0.28), p(0, y + 0.3)], 12);
            around(5, (c, s) =>
              rod(t, v(c * 0.145, y - 0.16, s * 0.145), v(c * 0.145, y + 0.14, s * 0.145), 0.012, 4),
            );
          },
          shiny,
        );
        m.toy(
          {
            name: 'lantern',
            sound: 'squeak',
            dusk: true,
            says: ['Squeak. …Squeak. That’s how we know it’s windy.'],
          },
          () => {
            m.part(
              o.skin,
              (t) =>
                lathe(
                  t,
                  [p(0, y - 0.15), p(0.11, y - 0.15), p(0.125, y), p(0.11, y + 0.13), p(0, y + 0.13)],
                  12,
                ),
              lit,
            );
            m.lamp([0, y, 0], o.skin, 1.7, 5);
          },
        );
      }),
    );
  },
});

/** The coat stand, and a scarf that has been flying since Monday. The palm has given in. */
export const blown = piece({
  id: 'in_c222_3_blown',
  name: 'Coats in the wind',
  shelf: 'storage',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'oak',
      (t) => {
        drum(t, 0, 0, 0, 0.08, 0.28, 14, 0.02);
        pipe(t, [v(0, 0, 0), v(0.03, 0.9, 0), v(0.12, 1.72, 0)], [0.05, 0.045, 0.04], 7);
        for (const s of [-1, 1]) rod(t, v(0.1, 1.55, 0), v(0.1, 1.66, s * 0.2), 0.025, 5);
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        // An oilskin, sleeves and all, on its way out.
        m0(
          t,
          [
            [0.12, 1.6],
            [0.5, 1.5],
            [0.78, 1.2],
            [0.7, 0.95],
            [0.5, 0.92],
            [0.2, 1.15],
            [0.06, 1.3],
          ],
          -0.1,
          0.18,
        );
        pipe(t, [v(0.4, 1.48, -0.12), v(0.8, 1.5, -0.16), v(1.02, 1.36, -0.16)], [0.085, 0.08, 0.075], 7);
      },
      { gloss: 0.8 },
    );
    m.move({ k: 'swing', axis: [0, 0, 1], at: [0.12, 1.68, 0.1], by: 0.09, every: 0.7 }, () =>
      m.part(
        'tomato',
        (t) => {
          const q = Array.from({ length: 9 }, (_, i) =>
            v(0.12 + i * 0.13, 1.72 + sin(i * 0.9) * 0.05 + i * 0.015, 0.12),
          );
          for (let i = 0; i + 1 < q.length; i++) {
            const [a, b] = [q[i]!, q[i + 1]!];
            facing2(t, [
              v(a[0], a[1] - 0.08, a[2]),
              v(b[0], b[1] - 0.08, b[2]),
              v(b[0], b[1] + 0.08, b[2]),
              v(a[0], a[1] + 0.08, a[2]),
            ]);
          }
        },
        matt,
      ),
    );
    m.part(
      'navy',
      (t) => lathe(t, [p(0.24, 1.72), p(0.2, 1.76), p(0.14, 1.78), p(0.12, 1.92), p(0, 1.95)], 12, 0.13, 0),
      satin,
    );
  },
});
function m0(t: Tris, q: readonly (readonly [number, number])[], z: number, d: number): void {
  board(
    t,
    q.map(([x, y]) => [x, y] as P2),
    z,
    d,
    0.04,
  );
}

/** A palm that has met the wind and come to an arrangement. */
export const palm = piece({
  id: 'in_c222_3_palm',
  name: 'Leaning palm',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.9, 1, 3, 0.1) },
  build(o, m) {
    m.part(
      'tomato',
      (t) => lathe(t, [p(0, 0), p(0.24, 0), p(0.31, 0.38), p(0.34, 0.42), p(0.28, 0.42), p(0, 0.37)], 14),
      satin,
    );
    m.part(
      'oak',
      (t) =>
        pipe(
          t,
          bend([0, 0.3, 0], [0.04, o.h * 0.75, 0], [0.62, o.h, 0], 7),
          [0.085, 0.08, 0.075, 0.07, 0.065, 0.06, 0.055, 0.05],
          8,
        ),
      matt,
    );
    for (const c of [0, 1])
      m.part(
        c ? 'leaf' : 'meadow-',
        (t) => {
          for (let i = c; i < 7; i += 2) {
            const z = (i - 3) * 0.16;
            const y = o.h + 0.12 - Math.abs(i - 3) * 0.06;
            const way = bend(
              [0.62, o.h, 0],
              [1.1, y + 0.16, z],
              [1.52 - Math.abs(i - 3) * 0.05, y - 0.22, z * 1.7],
              5,
            );
            for (let j = 0; j + 1 < way.length; j++) {
              const w = (k: number) => 0.13 * sin((k / 5) * 2.6 + 0.35);
              const [a, b] = [way[j]!, way[j + 1]!];
              facing2(t, [
                v(a[0], a[1], a[2] - w(j)),
                v(b[0], b[1], b[2] - w(j + 1)),
                v(b[0], b[1], b[2] + w(j + 1)),
                v(a[0], a[1], a[2] + w(j)),
              ]);
            }
          }
        },
        { gloss: 0.4, crease: 60 },
      );
    m.solidRound(0, 0, 0.3, 0.5);
  },
});

/** The captain, who is the manager, who is a walrus as far as anybody can tell. He has the wheel. */
export const captain = piece({
  id: 'in_c222_3_captain',
  name: 'Captain at the wheel',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'larch',
      (t) => {
        bx(t, 0, 0, 0, 0.34, 0.86, 0.26, 0.04);
        bx(t, 0, 0, 0, 0.6, 0.08, 0.5, 0.03);
        // (A box to stand on. It is a captain's box.)
        bx(t, 0, 0, 0.56, 0.84, 0.42, 0.62, 0.04);
      },
      satin,
    );
    m.toy(
      {
        name: 'ship’s wheel',
        kind: 'once',
        secs: 3,
        sound: 'horn',
        says: [
          '“Hard a-port! No, the other port!”',
          '“Left a bit. That’s the car park.”',
          '“Steady as she goes. She doesn’t go. Steady.”',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 1.0, -0.2], rate: 0.35 }, () => {
          m.part(
            'oak',
            (t) => {
              arc(t, 0, 1.0, -0.26, 0.34, 0.43, 0, TAU, 0.08, 20);
              around(8, (c, s) =>
                rod(t, v(c * 0.05, 1.0 + s * 0.05, -0.22), v(c * 0.58, 1.0 + s * 0.58, -0.22), 0.026, 6),
              );
            },
            satin,
          );
          m.part('gold', (t) => board(t, round(12, 0.1, 0, 1.0), -0.3, 0.12, 0.02), shiny);
        });
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0.5], by: 0.05, every: 1.2 }, () =>
          m.at({ at: [0, 0.42, 0.55], scale: 1.5 }, () =>
            folk(m, {
              c: 'rust',
              belly: 'peach',
              ear: 'none',
              muzzle: 'peach',
              fat: 1.3,
              arms: 'front',
              body: () => {
                m.part(
                  'navy',
                  (t) => lathe(t, [p(0.29, 0.1), p(0.285, 0.2), p(0.262, 0.34), p(0.18, 0.5)], 14),
                  satin,
                );
                m.part(
                  'gold',
                  (t) => {
                    for (const y of [0.22, 0.32, 0.42])
                      for (const s of [-1, 1]) ball(t, s * 0.07, y, -0.29 + (y - 0.2) * 0.4, 0.02, 1, 6, 4);
                  },
                  shiny,
                );
              },
              head: () => {
                m.part(
                  'snow',
                  (t) => {
                    for (const s of [-1, 1])
                      pipe(t, [v(s * 0.05, -0.1, -0.2), v(s * 0.055, -0.25, -0.215)], [0.026, 0.01], 6);
                  },
                  shiny,
                );
                m.part(
                  'peach',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.055, -0.065, -0.21, 0.065, 0.85, 8, 5);
                  },
                  matt,
                );
                m.part(
                  'snow',
                  (t) => lathe(t, [p(0.17, 0.13), p(0.21, 0.19), p(0.2, 0.25), p(0, 0.27)], 14),
                  satin,
                );
                m.part(
                  'ink',
                  (t) => {
                    lathe(t, [p(0.175, 0.1), p(0.175, 0.16)], 14);
                    egg(t, 0, 0.115, -0.17, 0.12, 0.014, 0.08, 9, 4);
                  },
                  satin,
                );
                m.part('gold', (t) => ball(t, 0, 0.2, -0.2, 0.03, 1, 6, 4), shiny);
              },
            }),
          ),
        );
      },
    );
    m.solid(-0.4, 0.4, -0.3, 0.95, 1.5);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C222-3',
  name: 'Sail tower',
  w: 11,
  d: 7,
  h: 4.2,
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'birch',
    floor2: 'larch',
    wall: 'sky',
    wall2: 'navy',
    trim: 'snow',
    wood: 'larch',
    one: 'navy',
    two: 'tomato',
    three: 'lagoon',
  },
  dim: 0.2,
  says: [
    'Port’s left. Or it’s for after lunch.',
    'We’ve moved four inches since March. North, mostly.',
    'All hands to the photocopier!',
    'You get used to the lean. I walk like this at home.',
    'Permission to come aboard? It’s Tuesday, you work here.',
    'The kettle’s on the high side.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.8, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.9, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'front', along: -3.2, w: 1.9, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'back', along: -4.2, w: 1.35, h: 1.35, up: 1.9, top: 'round' },
    { kind: 'window', wall: 'left', along: 1.4, w: 1.35, h: 1.35, up: 1.6, top: 'round' },
    { kind: 'window', wall: 'left', along: -1.4, w: 1.35, h: 1.35, up: 1.6, top: 'round' },
    { kind: 'window', wall: 'right', along: 0.4, w: 1.35, h: 1.35, up: 1.5, top: 'round' },
  ],
  pieces: [
    { p: 'in_c222_3_sail', at: [-0.4, 0, 2.0] },
    { p: 'in_c222_3_chart', wall: ['back', 3.0, 2.5], o: { w: 2.5 } },
    { p: 'in_c222_3_captain', at: [-2.6, 0, 1.45], deg: 14 },
    { p: 'in_c222_3_hoist', at: [3.0, 0, 1.0], deg: 8 },
    { p: 'in_c222_3_desk', at: [-3.2, 0, -1.35], deg: 16 },
    { p: 'in_c222_3_hammock', at: [3.55, 0, -1.75], deg: 8, o: { w: 2.5 } },
    { p: 'in_c222_3_fan', at: [-4.85, 0, 0.55], deg: -62 },
    { p: 'in_c222_3_blown', at: [0.9, 0, 2.9], deg: 0 },
    { p: 'in_c222_3_palm', at: [-4.6, 0, 2.7] },
    { p: 'in_c222_3_lantern', at: [-2.6, 0, -0.3], o: { drop: 0.9 } },
    { p: 'in_c222_3_lantern', at: [1.4, 0, -0.9], o: { drop: 1 } },
    { p: 'in_c222_3_lantern', at: [3.9, 0, 0.1], o: { drop: 0.9 } },
    { p: 'in_doormat', at: [0, 0, -3.05], o: { w: 1.5, skin: 'navy' } },
  ],
};
export default room;

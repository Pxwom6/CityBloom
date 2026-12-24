import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  box,
  cos,
  facing,
  hoop,
  lathe,
  pipe,
  p,
  rad,
  sin,
  soft,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { shiny, flat, show, cloth, hat } from './_small';

/** A marble column, fluted, on its feet. What is in it is its own business. */
function column(t: Tris, r: number, h: number, x = 0, z = 0): void {
  const n = 28;
  const ring = (y: number, k: number): V3[] =>
    Array.from({ length: n }, (_, i) => {
      const q = (i % 2 ? 0.9 : 1) * r * k;
      return v(x + cos((i / n) * 6.28319) * q, y, z + sin((i / n) * 6.28319) * q);
    });
  const [a, b] = [ring(0.2, 1), ring(h - 0.26, 0.88)];
  for (let i = 0; i < n; i++) {
    const m = ((i + 0.5) / n) * 6.28319;
    facing(t, [a[i]!, a[(i + 1) % n]!, b[(i + 1) % n]!, b[i]!], [cos(m), 0, sin(m)]);
  }
  soft(t, x - r * 1.25, x + r * 1.25, 0, 0.1, z - r * 1.25, z + r * 1.25, 0.02);
  lathe(t, [p(r * 1.22, 0.1), p(r * 1.26, 0.15), p(r * 1.04, 0.2), p(r, 0.21)], 18, x, z);
  lathe(
    t,
    [p(r * 0.88, h - 0.27), p(r * 1.02, h - 0.24), p(r * 1.22, h - 0.14), p(r * 1.22, h - 0.11)],
    18,
    x,
    z,
  );
  soft(t, x - r * 1.3, x + r * 1.3, h - 0.12, h, z - r * 1.3, z + r * 1.3, 0.02);
}

export const pillar = piece({
  id: 'in_r021_pillar',
  name: 'Marble pillar',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    is: {
      kind: 'pick',
      name: 'What it is',
      of: ['a pillar', 'a fridge', 'a shower', 'a planter'],
      def: 'a pillar',
    },
    h: size('Height', 2.7, 1, 4, 0.05),
  },
  build(o, m) {
    const r = 0.36;
    m.solidRound(0, 0, r * 1.2, o.h);
    if (o.is === 'a planter') {
      // This one fell over in about the year 90, and has been in the garden since.
      m.part('snow', (t) => column(t, r, o.h), { gloss: 0.7, crease: 18 });
      m.part('leaf', (t) => {
        for (let i = 0; i < 26; i++) {
          const a = i * 0.62;
          ball(
            t,
            cos(a) * r * 1.02,
            0.25 + i * 0.085,
            sin(a) * r * 1.02,
            0.085 + (i % 3) * 0.018,
            0.75,
            6,
            4,
          );
        }
      });
      m.part('icing', (t) => {
        for (let i = 0; i < 7; i++)
          ball(t, cos(i * 2.2) * r * 1.24, 0.5 + i * 0.3, sin(i * 2.2) * r * 1.24, 0.055, 0.8, 7, 4);
      });
      return;
    }
    if (o.is === 'a pillar') {
      m.part('snow', (t) => column(t, r, o.h), { gloss: 0.7, crease: 18 });
      return;
    }
    const cold = o.is === 'a fridge';
    // Hollow: a back, a head and a foot, and a door which is the front of it.
    const n = 22;
    const arc = (R: number, a0: number, a1: number, y: number, k: number): V3[] =>
      Array.from({ length: k + 1 }, (_, i) => {
        const a = rad(a0 + ((a1 - a0) * i) / k);
        return v(cos(a) * R, y, sin(a) * R);
      });
    const wall = (
      t: Tris,
      R: number,
      a0: number,
      a1: number,
      y0: number,
      y1: number,
      k: number,
      out: number,
    ) => {
      const [A, B] = [arc(R, a0, a1, y0, k), arc(R * (out > 0 ? 0.985 : 1), a0, a1, y1, k)];
      for (let i = 0; i < k; i++) {
        const a = rad(a0 + ((a1 - a0) * (i + 0.5)) / k);
        facing(t, [A[i]!, A[i + 1]!, B[i + 1]!, B[i]!], [cos(a) * out, 0, sin(a) * out]);
      }
    };
    const top = o.h - 0.26;
    m.part(
      'snow',
      (t) => {
        soft(t, -r * 1.25, r * 1.25, 0, 0.1, -r * 1.25, r * 1.25, 0.02);
        lathe(t, [p(r * 1.22, 0.1), p(r * 1.26, 0.15), p(r * 1.04, 0.2), p(0, 0.21)], 18);
        lathe(t, [p(0, top - 0.02), p(r * 1.02, top), p(r * 1.22, o.h - 0.14), p(r * 1.22, o.h - 0.11)], 18);
        soft(t, -r * 1.3, r * 1.3, o.h - 0.12, o.h, -r * 1.3, r * 1.3, 0.02);
        wall(t, r, -20, 200, 0.2, top, n, 1);
      },
      { gloss: 0.7, crease: 18 },
    );
    m.part(cold ? 'ice' : 'lagoon', (t) => wall(t, r * 0.93, -20, 200, 0.21, top, 12, -1), { gloss: 0.8 });
    m.part(
      'brass',
      (t) => pipe(t, [v(-r * 0.62, 1.0, -r * 0.86), v(-r * 0.62, 1.35, -r * 0.86)], 0.018, 6),
      shiny,
    );
    if (cold) {
      m.part(
        'snow',
        (t) => {
          for (const y of [0.62, 1.05, 1.5, 1.95])
            lathe(t, [p(0, y - 0.02), p(r * 0.9, y - 0.02), p(r * 0.9, y), p(0, y)], 16);
        },
        shiny,
      );
      for (const [y, of] of [
        [0.62, 'milk'],
        [1.05, 'cheese'],
        [1.5, 'melons'],
        [0.22, 'bottles'],
      ] as const)
        for (const x of [-0.13, 0.12])
          m.at({ at: [x, y, -0.08], scale: 0.85 }, () => good(m, of, x > 0 ? 1 : 0));
      m.at({ at: [0, 1.95, -0.05], scale: 0.9 }, () => good(m, 'cake', 0));
    } else {
      m.part(
        'brass',
        (t) => {
          lathe(t, [p(0, top - 0.2), p(0.13, top - 0.19), p(0.05, top - 0.1), p(0.02, top)], 12);
        },
        shiny,
      );
    }
    const door = () =>
      m.part(
        'snow',
        (t) => {
          const [A, B] = [0.21, top - 0.02];
          wall(t, r * 1.005, 200, 340, A, B, 14, 1);
          wall(t, r * 0.94, 200, 340, A, B, 10, -1);
        },
        { gloss: 0.7, crease: 18 },
      );
    if (cold)
      m.toy(
        {
          name: 'fridge pillar',
          kind: 'once',
          secs: 4,
          sound: 'fridge',
          says: [
            'Holding up the roof, and the milk.',
            'Ionic. No: iconic.',
            'Eat the melon first or the ceiling comes down.',
          ],
        },
        () => {
          m.move({ k: 'open', axis: [0, 1, 0], at: [r * 0.94, 0, -r * 0.34], by: -1.9, time: 0.5 }, door);
          m.lamp([0, 1.4, -0.4], 'ice', 0.8, 2.2);
        },
      );
    else
      m.toy(
        {
          name: 'shower pillar',
          kind: 'once',
          secs: 4,
          sound: 'water',
          says: [
            'La la LAAA… do you MIND?',
            'All the hot water goes to the arts.',
            'Occupied! By a senator!',
          ],
        },
        () => {
          m.move({ k: 'open', axis: [0, 1, 0], at: [r * 0.94, 0, -r * 0.34], by: -1.2, time: 0.5 }, door);
          for (let i = 0; i < 9; i++) {
            const [x, z] = [
              cos(i * 2.4) * 0.18 * ((i % 3) / 2 + 0.3),
              sin(i * 2.4) * 0.18 * ((i % 3) / 2 + 0.3),
            ];
            show(m, [x, top - 0.2, z], () =>
              m.move({ k: 'ride', way: [0, -1.9, 0], every: 0.8, phase: i / 9 }, () =>
                m.part('lagoon+', (t) => ball(t, x, top - 0.28, z, 0.022, 2.4, 6, 4), {
                  clear: true,
                  casts: false,
                  gloss: 1,
                }),
              ),
            );
          }
          // Somebody behind a curtain with a duck on it, to the knees.
          m.part('butter', (t) => wall(t, r * 0.8, 205, 335, 0.75, 1.9, 12, 1), { gloss: 0.2 });
          m.part('shell-', (t) => {
            for (const s of [-1, 1]) {
              pipe(t, [v(s * 0.08, 0.8, 0), v(s * 0.08, 0.24, 0)], 0.05, 7);
              ball(t, s * 0.08, 0.25, -0.05, 0.06, 0.6, 7, 4);
            }
          });
          m.at({ at: [0, 1.2, -r * 0.82], scale: 1.1 }, () => good(m, 'ducks', 0));
        },
      );
  },
});

/** The bath, up two steps, where in another temple there would be something more solemn. */
export const bath = piece({
  id: 'in_r021_bath',
  name: 'Bath on the altar',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Steps, how wide', 3, 2, 5, 0.1) },
  build(o, m) {
    const w = o.w / 2;
    m.part(
      'snow',
      (t) => {
        soft(t, -w, w, 0, 0.16, -2, 0, 0.02);
        soft(t, -w + 0.3, w - 0.3, 0.16, 0.32, -1.65, 0, 0.02);
      },
      { gloss: 0.5 },
    );
    m.part(
      'verdigris',
      (t) => {
        for (const [q, y, z] of [
          [w - 0.12, 0.161, -1.84],
          [w - 0.42, 0.321, -1.5],
        ] as const)
          for (let i = 0; i < Math.round(q / 0.17); i++) {
            const x = -q + 0.12 + (i * (q * 2 - 0.24)) / (Math.round(q / 0.17) - 1);
            box(t, x - 0.06, x + 0.06, y, y + 0.004, z - 0.05, z + 0.05, ['y-']);
          }
      },
      flat,
    );
    m.step(-w, w, -2, 0, 0.16);
    m.step(-w + 0.3, w - 0.3, -1.65, 0, 0.32);
    const Y = 0.32;
    const oval = (k: number, y: number): V3[] =>
      Array.from({ length: 24 }, (_, i) =>
        v(cos((i / 24) * 6.28319) * 0.92 * k, y, -0.78 + sin((i / 24) * 6.28319) * 0.46 * k),
      );
    const skirt = (t: Tris, a: V3[], b: V3[], s: number) => {
      for (let i = 0; i < 24; i++) {
        const q = ((i + 0.5) / 24) * 6.28319;
        facing(t, [a[i]!, a[(i + 1) % 24]!, b[(i + 1) % 24]!, b[i]!], [cos(q) * s * 0.6, 0.02, sin(q) * s]);
      }
    };
    m.part(
      'icing',
      (t) => {
        skirt(t, oval(0.68, Y + 0.12), oval(0.92, Y + 0.34), 1);
        skirt(t, oval(0.92, Y + 0.34), oval(1, Y + 0.6), 1);
        pipe(t, [...oval(1, Y + 0.61), oval(1, Y + 0.61)[0]!], 0.045, 7);
      },
      shiny,
    );
    m.part('snow', (t) => skirt(t, oval(0.9, Y + 0.4), oval(0.97, Y + 0.6), -1), shiny);
    m.part(
      'brass',
      (t) => {
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            ball(t, sx * 0.52, Y + 0.05, -0.78 + sz * 0.26, 0.06, 0.9, 8, 5);
            pipe(
              t,
              [v(sx * 0.52, Y + 0.06, -0.78 + sz * 0.26), v(sx * 0.58, Y + 0.24, -0.78 + sz * 0.27)],
              [0.04, 0.055],
              7,
            );
          }
        pipe(
          t,
          [
            v(0.98, Y - 0.02, -0.78),
            v(0.98, Y + 0.95, -0.78),
            v(0.9, Y + 1.03, -0.78),
            v(0.72, Y + 0.97, -0.78),
          ],
          0.028,
          7,
        );
        for (const s of [-1, 1])
          pipe(t, [v(0.98, Y + 0.8, -0.78), v(0.98, Y + 0.8, -0.78 + s * 0.13)], 0.02, 5);
      },
      shiny,
    );
    m.part('lagoon+', (t) => facing(t, oval(0.95, Y + 0.5), [0, 1, 0]), { gloss: 1, casts: false });
    m.toy(
      {
        name: 'bath',
        kind: 'once',
        secs: 4,
        sound: 'splash',
        says: [
          'A bath! A bath! For everybody but the statue.',
          'The duck presides.',
          'Rub-a-dub. It echoes in here.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0.16, 0.03, 0], every: 2.2 }, () =>
          m.at({ at: [-0.1, Y + 0.5, -0.8], deg: 40, scale: 2.4 }, () => good(m, 'ducks', 0)),
        );
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 15; i++) {
              const a = i * 2.4;
              const r = 0.34 + ((i * 0.37) % 1) * 0.5;
              ball(
                t,
                cos(a) * r * 0.92,
                Y + 0.52,
                -0.78 + sin(a) * r * 0.42,
                0.075 + (i % 3) * 0.025,
                0.8,
                8,
                4,
              );
            }
          },
          { gloss: 0.7 },
        );
        for (let i = 0; i < 6; i++)
          show(m, [cos(i) * 0.5, Y + 0.55, -0.78], () =>
            m.move({ k: 'ride', way: [0.1 * cos(i * 2), 1.3, 0], every: 2.4 + i * 0.2, phase: i / 6 }, () =>
              m.part(
                'ice',
                (t) =>
                  ball(
                    t,
                    cos(i * 1.7) * 0.6,
                    Y + 0.6,
                    -0.78 + sin(i * 1.7) * 0.25,
                    0.06 + (i % 3) * 0.02,
                    1,
                    9,
                    5,
                  ),
                { clear: true, gloss: 1, casts: false },
              ),
            ),
          );
      },
    );
    m.solid(-0.92, 0.92, -1.22, -0.32, Y + 0.65, Y);
  },
});

/** A goddess, of something. She has the coats, a scarf since October, and somebody's umbrella. */
export const statue = piece({
  id: 'in_r021_statue',
  name: 'Statue with the coats',
  shelf: 'storage',
  zero: 'middle',
  solid: 'own',
  params: { coat: skin('tomato', 'Coat'), scarf: skin('sunflower', 'Scarf') },
  build(o, m) {
    m.solidRound(0, 0, 0.4, 2);
    m.part(
      'stone',
      (t) => {
        soft(t, -0.36, 0.36, 0, 0.1, -0.36, 0.36, 0.02);
        soft(t, -0.3, 0.3, 0.1, 0.4, -0.3, 0.3, 0.02);
        soft(t, -0.34, 0.34, 0.38, 0.46, -0.34, 0.34, 0.02);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'statue',
        kind: 'once',
        secs: 2.6,
        sound: 'scratch',
        says: [
          'Did she just…? No.',
          'Arms full since 200 BC.',
          'She’d like the scarf back on, please. It’s marble in here.',
        ],
      },
      () => {
        m.part(
          'snow',
          (t) => {
            // Her robe in folds, then all of her that isn't robe.
            const n = 20;
            const ring = (y: number, r: number, f: number): V3[] =>
              Array.from({ length: n }, (_, i) =>
                v(
                  cos((i / n) * 6.28319) * r * (i % 2 ? f : 1),
                  y,
                  sin((i / n) * 6.28319) * r * (i % 2 ? f : 1) * 0.85,
                ),
              );
            const rows = [
              ring(0.46, 0.27, 0.84),
              ring(0.9, 0.22, 0.86),
              ring(1.18, 0.165, 0.94),
              ring(1.42, 0.19, 0.97),
              ring(1.56, 0.13, 1),
            ];
            for (let j = 0; j + 1 < rows.length; j++)
              for (let i = 0; i < n; i++) {
                const a = ((i + 0.5) / n) * 6.28319;
                facing(
                  t,
                  [rows[j]![i]!, rows[j]![(i + 1) % n]!, rows[j + 1]![(i + 1) % n]!, rows[j + 1]![i]!],
                  [cos(a), 0.1, sin(a)],
                );
              }
            pipe(t, [v(0, 1.5, 0), v(0, 1.68, -0.01)], 0.055, 8);
            pipe(t, [v(-0.15, 1.46, 0), v(-0.36, 1.4, -0.05), v(-0.56, 1.52, -0.1)], [0.06, 0.05, 0.038], 7);
            pipe(t, [v(0.15, 1.46, 0), v(0.34, 1.32, -0.08), v(0.47, 1.5, -0.2)], [0.06, 0.05, 0.038], 7);
          },
          { gloss: 0.6, crease: 20 },
        );
        m.move({ k: 'open', axis: [0, 1, 0], at: [0, 0, 0], by: 0.7, time: 0.7 }, () => {
          m.part(
            'snow',
            (t) => {
              ball(t, 0, 1.79, -0.01, 0.125, 1.12, 12, 7);
              for (let i = 0; i < 9; i++)
                ball(
                  t,
                  cos(i * 0.698) * 0.115,
                  1.85 + (i % 2) * 0.02,
                  sin(i * 0.698) * 0.115,
                  0.045,
                  1,
                  7,
                  4,
                );
              ball(t, 0, 1.92, 0.09, 0.06, 1, 8, 5);
              pipe(t, [v(0, 1.82, -0.125), v(0, 1.765, -0.15)], [0.012, 0.022], 5);
            },
            { gloss: 0.6 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.045, 1.81, -0.12, 0.011, 1, 5, 3);
            },
            flat,
          );
          m.at({ at: [0, 1.93, 0] }, () => hat(m, 'beanie', 'lagoon', 'snow', 0.62));
        });
      },
    );
    m.part(
      o.scarf,
      (t) => {
        hoop(t, 0, 1.6, 0, 0.105, 0.05, 14, 6);
        soft(t, -0.12, -0.02, 1.12, 1.6, -0.215, -0.165, 0.02);
      },
      { gloss: 0 },
    );
    // What she has been given to hold.
    m.part(
      o.coat,
      (t) => {
        cloth(t, [
          [v(-0.28, 1.46, -0.13), v(-0.42, 1.5, -0.14), v(-0.54, 1.56, -0.15)],
          [v(-0.3, 1.1, -0.17), v(-0.43, 1.12, -0.21), v(-0.58, 1.12, -0.17)],
          [v(-0.27, 0.72, -0.16), v(-0.44, 0.7, -0.22), v(-0.62, 0.72, -0.16)],
        ]);
        cloth(t, [
          [v(-0.28, 1.46, -0.0), v(-0.42, 1.5, 0), v(-0.54, 1.56, -0.02)],
          [v(-0.3, 1.1, 0.06), v(-0.43, 1.12, 0.09), v(-0.58, 1.12, 0.05)],
          [v(-0.27, 0.78, 0.06), v(-0.44, 0.74, 0.1), v(-0.62, 0.78, 0.05)],
        ]);
      },
      { gloss: 0 },
    );
    m.part(
      'navy',
      (t) => pipe(t, [v(0.47, 1.44, -0.2), v(0.47, 1.0, -0.2), v(0.47, 0.72, -0.2)], [0.02, 0.06, 0.008], 8),
      { gloss: 0.4 },
    );
    m.part('walnut', (t) =>
      pipe(t, bend([0.47, 1.42, -0.2], [0.47, 1.62, -0.2], [0.55, 1.56, -0.2], 4), 0.014, 5),
    );
  },
});

/** An urn as tall as a child, with a story round it: a man, a dog, a sausage. */
export const urn = piece({
  id: 'in_r021_urn',
  name: 'Urn with a story',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.5, 2, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'terracotta',
        (t) => {
          lathe(
            t,
            [
              p(0, 0),
              p(0.16, 0),
              p(0.13, 0.05),
              p(0.09, 0.09),
              p(0.2, 0.32),
              p(0.28, 0.58),
              p(0.25, 0.76),
              p(0.12, 0.88),
              p(0.11, 0.98),
              p(0.17, 1.04),
              p(0.13, 1.04),
              p(0.08, 0.96),
              p(0, 0.9),
            ],
            20,
          );
          for (const s of [-1, 1])
            pipe(t, bend([s * 0.12, 0.98, 0], [s * 0.4, 0.95, 0], [s * 0.255, 0.7, 0], 6), 0.025, 6);
        },
        { gloss: 0.5 },
      );
      m.part(
        'ink',
        (t) => {
          lathe(t, [p(0.262, 0.72), p(0.268, 0.69), p(0.275, 0.66), p(0.278, 0.655)], 20);
          lathe(t, [p(0.242, 0.42), p(0.234, 0.39), p(0.225, 0.37)], 20);
          lathe(t, [p(0.178, 1.045), p(0.178, 1.03), p(0.12, 0.99)], 20);
        },
        { gloss: 0.6 },
      );
      m.toy(
        {
          name: 'urn',
          kind: 'once',
          secs: 3,
          sound: 'whirr',
          says: [
            'A man. A dog. A sausage. A dog and no sausage.',
            'It’s a tragedy in one act.',
            'Ancient. About lunchtime.',
          ],
        },
        () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.4 }, () =>
            m.part(
              'ink',
              (t) => {
                for (let i = 0; i < 3; i++) {
                  const put = (a: number, y: number, r: number, sy = 1) =>
                    ball(t, cos(a) * 0.268, y, sin(a) * 0.268, r, sy, 7, 4);
                  const a = i * 2.094 - 1.6;
                  put(a, 0.62, 0.026);
                  put(a, 0.54, 0.027, 1.9);
                  put(a + 0.34, 0.5, 0.026, 0.8);
                  put(a + 0.46, 0.5, 0.026, 0.8);
                  put(a + 0.56, 0.545, 0.022);
                  put(a + 0.86, 0.56, 0.018);
                  put(a + 0.95, 0.565, 0.018);
                }
              },
              flat,
            ),
          ),
      );
    });
  },
});

/** An eternal flame. It is off on Tuesdays. */
export const brazier = piece({
  id: 'in_r021_flame',
  name: 'Eternal flame',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.25, 0.5, 1.8, 0.05) },
  build(o, m) {
    m.solidRound(0, 0, 0.16, o.h);
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 3; i++) {
          const a = i * 2.094 + 0.5;
          pipe(
            t,
            bend(
              [cos(a) * 0.2, 0, sin(a) * 0.2],
              [cos(a) * 0.02, o.h * 0.55, sin(a) * 0.02],
              [cos(a) * 0.17, o.h, sin(a) * 0.17],
              6,
            ),
            0.018,
            5,
          );
        }
        hoop(t, 0, o.h * 0.45, 0, 0.07, 0.014, 12, 4);
        lathe(
          t,
          [
            p(0, o.h - 0.06),
            p(0.14, o.h - 0.04),
            p(0.26, o.h + 0.07),
            p(0.27, o.h + 0.09),
            p(0.24, o.h + 0.085),
            p(0, o.h + 0.03),
          ],
          18,
        );
      },
      shiny,
    );
    m.part('coal', (t) => {
      for (let i = 0; i < 7; i++)
        ball(t, i ? cos(i * 1.05) * 0.13 : 0, o.h + 0.07, i ? sin(i * 1.05) * 0.13 : 0, 0.05, 0.8, 5, 3);
    });
    m.toy(
      {
        name: 'eternal flame',
        dusk: true,
        sound: 'fire',
        says: [
          'Eternal. Except Tuesdays.',
          'It has burned for a thousand years. We relight it at six.',
          'Marshmallow?',
        ],
      },
      () => {
        for (const [x, z, s, r, c] of [
          [0, 0, 1.25, 1, 'flame'],
          [-0.09, 0.03, 0.8, 1.4, 'flame'],
          [0.09, -0.03, 0.85, 1.2, 'flame'],
          [0, -0.07, 0.75, 1.7, 'lemon'],
        ] as const)
          m.move({ k: 'flicker', at: [x, o.h + 0.07, z], by: 0.2, rate: r }, () =>
            m.part(
              c,
              (t) =>
                lathe(
                  t,
                  [
                    p(0, o.h + 0.06),
                    p(0.075 * s, o.h + 0.15),
                    p(0.045 * s, o.h + 0.26 * s),
                    p(0, o.h + 0.42 * s),
                  ],
                  9,
                  x,
                  z,
                ),
              { glow: 1, casts: false },
            ),
          );
        m.lamp([0, o.h + 0.7, 0.05], 'flame', 1.5, 5.5);
      },
    );
  },
});

/** The garden temple: worship is at seven, with bubbles. */
const room: RoomRecipe = {
  v: 1,
  id: 'R021',
  name: 'Garden temple',
  w: 8,
  d: 6.2,
  h: 3.1,
  dim: 0.4,
  floor: 'check',
  paper: 'plain',
  paint: { floor: 'snow', floor2: 'mintice', wood: 'larch', wall: 'mint', trim: 'snow' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 2.4, w: 1.25, h: 1.9, up: 0.6, bars: 'grid' },
    { kind: 'window', wall: 'front', along: -2.4, w: 1.25, h: 1.9, up: 0.6, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.1, w: 1.2, h: 1.5, up: 1.05, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 1.3, w: 1.2, h: 1.9, up: 0.65, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 0, w: 1.9, h: 1.7, up: 1, top: 'round', bars: 'none' },
  ],
  pieces: [
    { p: 'in_r021_bath', wall: ['back', 0], o: { w: 3.2 } },
    { p: 'in_r021_pillar', at: [2, 0, 2.4], o: { is: 'a planter', h: 2.7 } },
    { p: 'in_r021_pillar', at: [-2, 0, 2.4], o: { is: 'a shower', h: 2.7 } },
    { p: 'in_r021_pillar', at: [3.45, 0, 0.35], deg: 40, o: { is: 'a fridge', h: 2.5 } },
    { p: 'in_r021_pillar', at: [-3.4, 0, 0.65], o: { is: 'a pillar', h: 1.15 } },
    { p: 'in_cat', at: [-3.4, 1.15, 0.65], deg: 35, o: { pose: 'sitting', skin: 'snow' } },
    { p: 'in_counter', wall: ['left', -1.3], o: { w: 1.9, skin: 'snow', top: 'verdigris', has: 'both' } },
    { p: 'in_r021_flame', at: [1.95, 0, 1.4] },
    { p: 'in_r021_flame', at: [-1.95, 0, 1.4] },
    { p: 'in_r021_statue', at: [-1.65, 0, -0.15], deg: 20 },
    { p: 'in_r021_urn', at: [0.95, 0, 0.55], o: { s: 0.9 } },
    { p: 'in_r021_urn', at: [3.5, 0, 2.6], o: { s: 1.2 } },
    { nook: 'table', at: [1.45, 0, -1.2] },
    {
      p: 'in_bed',
      wall: ['right', 1.85],
      o: { w: 1.4, l: 1.8, pattern: 'plain', quilt: 'verdigris', head: 'round', skin: 'snow' },
    },
    { nook: 'bed', wall: ['right', -2.05] },
    { nook: 'fond', at: [-2.9, 0, -0.35], deg: -90 },
    { p: 'in_doormat', at: [0, 0, -2.7], o: { skin: 'verdigris' } },
  ],
};
export default room;

import { good } from '../../../kit/shelves/insideGoods';
import { flowersOn } from '../../../kit/shelves/insideHome';
import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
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
  quad,
  round,
  sin,
  soft,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { TAU, bx, chip, egg, eyes, flat, half, lit, plate, rod, shiny } from './_town';

/** The hospital: everybody is better, and nobody is leaving, because of the biscuits. */

/** A plus sign as an outline. */
const plus = (s: number, w: number, x = 0, y = 0): P2[] => {
  const [a, b] = [s / 2, w / 2];
  return (
    [
      [-b, -a],
      [b, -a],
      [b, -b],
      [a, -b],
      [a, b],
      [b, b],
      [b, a],
      [-b, a],
      [-b, b],
      [-a, b],
      [-a, -b],
      [-b, -b],
    ] as P2[]
  ).map(([q, r]) => [x + q, y + r]);
};

/** A bed that goes up. It also comes down, but nobody asks for that. */
export const lift = piece({
  id: 'in_hospital_lift',
  name: 'Bed with a lever',
  shelf: 'civic',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('one'), up: size('How far up', 1.05, 0.4, 1.6, 0.05) },
  build(o, m) {
    m.part('steel', (t) => bx(t, 0, 0, -1, 0.9, 0.16, 1.5, 0.04), { gloss: 0.8 });
    m.toy(
      {
        name: 'bed lever',
        sound: 'whirr',
        says: ['Up. Down. Up. He says that’s the medicine.', 'You can see the biscuits from up there.'],
      },
      () => {
        m.move({ k: 'open', way: [0, o.up, 0] }, () => {
          m.part(
            'chrome',
            (t) => {
              for (const z of [-0.55, -1.45]) {
                rod(t, v(0, -o.up + 0.1, z), v(0, 0.36, z), 0.055, 9);
                rod(t, v(0, 0.2, z), v(0, 0.36, z), 0.085, 9);
              }
            },
            shiny,
          );
          m.part(
            'snow',
            (t) => {
              bx(t, 0, 0.34, -1, 1, 0.08, 1.9, 0.02);
              bx(t, 0, 0.42, -1, 0.94, 0.16, 1.84, 0.07);
              bx(t, 0, 0.56, -0.34, 0.66, 0.2, 0.4, 0.09);
              for (const [z, h] of [
                [-0.03, 0.72],
                [-1.97, 0.4],
              ] as const) {
                pipe(
                  t,
                  [v(-0.5, 0.36, z), v(-0.5, 0.36 + h, z), v(0.5, 0.36 + h, z), v(0.5, 0.36, z)],
                  0.032,
                  7,
                );
                for (const x of [-0.25, 0, 0.25]) rod(t, v(x, 0.36, z), v(x, 0.36 + h, z), 0.014, 5);
              }
            },
            half,
          );
          m.part(o.skin, (t) => bx(t, 0, 0.44, -1.33, 0.98, 0.2, 1.22, 0.08), { gloss: 0.1 });
          m.part('snow', (t) => bx(t, 0, 0.6, -0.76, 0.985, 0.07, 0.2, 0.03), { gloss: 0 });
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, -0.5], by: 0.07, every: 1.6 }, () =>
            m.at({ at: [0, 0.58, -0.6], lean: 14, scale: 3.7 }, () => {
              good(m, 'robots', 2);
              m.part(
                'flamingo',
                (t) => {
                  m0(t, 0.012, 0.2);
                },
                { gloss: 0.2 },
              );
            }),
          );
        });
        // The lever, on a stand of its own where a visitor can't help it.
        m.part(
          'steel',
          (t) => {
            bx(t, -0.78, 0, -1.75, 0.3, 0.05, 0.3, 0.02);
            rod(t, v(-0.78, 0, -1.75), v(-0.78, 0.8, -1.75), 0.045, 8);
            bx(t, -0.78, 0.76, -1.75, 0.2, 0.16, 0.2, 0.04);
          },
          shiny,
        );
        m.move({ k: 'open', axis: [1, 0, 0], at: [-0.78, 0.86, -1.75], by: -1.3 }, () => {
          m.part('chrome', (t) => rod(t, v(-0.78, 0.86, -1.75), v(-0.78, 1.14, -1.98), 0.026, 7), shiny);
          m.part('tomato', (t) => ball(t, -0.78, 1.18, -2.01, 0.085, 1, 11, 7), shiny);
        });
      },
    );
    m.solid(-0.52, 0.52, -2, 0, 1);
    m.solid(-0.95, -0.62, -1.9, -1.58, 1);
    m.place([-0.95, 0, -2.45], 'work', 'work', 200);
  },
});
/** A plaster, crossed over a robot's bolts. */
function m0(t: number[], y0: number, y1: number): void {
  soft(t, -0.05, 0.01, y1 - 0.004, y1 + 0.012, -0.042, -0.034, 0.003);
  soft(t, -0.028, -0.012, y1 - 0.022 + y0 * 0, y1 + 0.03, -0.043, -0.035, 0.003);
}

/** The giraffe is in for its neck. All of it. */
export const giraffe = piece({
  id: 'in_hospital_giraffe',
  name: 'Giraffe with a stiff neck',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 3.1, 2.2, 3.8, 0.1), skin: skin('honey') },
  build(o, m) {
    const c = o.skin;
    const top = o.h - 0.25;
    m.part(c, (t) => {
      egg(t, 0, 0.98, 0.12, 0.27, 0.25, 0.44, 12, 7);
      for (const s of [-1, 1])
        for (const z of [-0.14, 0.4])
          pipe(t, [v(s * 0.15, 0.9, z), v(s * 0.16, 0.45, z), v(s * 0.16, 0.08, z)], [0.09, 0.055, 0.06], 7);
      pipe(t, bend([0, 1.0, 0.52], [0, 0.95, 0.75], [0.05, 0.6, 0.72], 4), 0.025, 5);
    });
    m.part('cocoa', (t) => ball(t, 0.05, 0.57, 0.72, 0.05, 1.5, 6, 4));
    // Four slippers, for the lino.
    m.part(
      'flamingo',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-0.14, 0.4]) {
            egg(t, s * 0.16, 0.07, z - 0.06, 0.1, 0.075, 0.16, 9, 5);
            ball(t, s * 0.16, 0.15, z - 0.14, 0.045, 1, 6, 4);
          }
      },
      { gloss: 0 },
    );
    m.toy(
      {
        name: 'giraffe',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          '“It’s only stiff at the top. And the middle. And the bottom.”',
          'It took nine nurses and a ladder. It feels lovely now.',
          '“The tea’s cold by the time it gets there.”',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.05, -0.15], by: 0.09, every: 2 }, () => {
          const n: V3[] = bend([0, 1.0, -0.12], [0, 1.4, -0.42], [0, top, -0.36], 7);
          m.part(c, (t) => {
            pipe(t, n, [0.22, 0.17, 0.14, 0.12, 0.11, 0.105, 0.1, 0.1], 9);
            egg(t, 0, top + 0.06, -0.42, 0.13, 0.13, 0.15, 11, 7);
            for (const s of [-1, 1]) {
              rod(t, v(s * 0.06, top + 0.15, -0.36), v(s * 0.075, top + 0.32, -0.33), 0.022, 6);
              egg(t, s * 0.17, top + 0.1, -0.34, 0.09, 0.035, 0.045, 7, 4);
            }
          });
          m.part('cream2', (t) => egg(t, 0, top, -0.56, 0.095, 0.08, 0.13, 10, 6));
          m.part('cocoa', (t) => {
            for (const s of [-1, 1]) {
              ball(t, s * 0.077, top + 0.34, -0.33, 0.036, 1, 7, 4);
              egg(t, s * 0.035, top + 0.035, -0.675, 0.013, 0.016, 0.012, 5, 3);
            }
          });
          eyes(m, top + 0.11, -0.53, 0.075, 0.02);
          // The bandage: red and white, twice round for every spot.
          const wind = (k: number) => {
            const i = Math.min(6, Math.floor(k * 7));
            const f = k * 7 - i;
            return [0, 1, 2].map((a) => n[i]![a]! + (n[i + 1]![a]! - n[i]![a]!) * f) as V3;
          };
          for (const s of [0, 1])
            m.part(
              s ? 'snow' : 'tomato',
              (t) => {
                for (let i = s; i < 15; i += 2) {
                  const [a, b] = [wind(0.22 + i * 0.045), wind(0.22 + (i + 1) * 0.045)];
                  const r = 0.175 - i * 0.0028;
                  pipe(t, [a, b], [r, r - 0.012], 10);
                }
              },
              { gloss: 0 },
            );
          m.part(
            'tomato',
            (t) =>
              pipe(
                t,
                bend([0.14, 1.65, -0.42], [0.36, 1.5, -0.55], [0.3, 1.12, -0.5], 4),
                [0.05, 0.05, 0.05, 0.06],
                5,
              ),
            { gloss: 0 },
          );
          // A thermometer, since it is the fashion.
          m.part(
            'snow',
            (t) => rod(t, v(0.03, top - 0.03, -0.66), v(0.12, top + 0.01, -0.9), 0.016, 6),
            shiny,
          );
          m.part('tomato', (t) => ball(t, 0.125, top + 0.012, -0.915, 0.024, 1, 7, 4), shiny);
        }),
    );
    m.part('cocoa-', (t) => {
      for (const [a, y, r] of [
        [0.6, 1.08, 0.075],
        [2.4, 1.0, 0.08],
        [3.9, 1.1, 0.06],
        [5.4, 0.95, 0.075],
      ] as const) {
        const [cx, cz] = [cos(a), sin(a)];
        egg(
          t,
          cx * 0.225,
          y,
          0.12 + cz * 0.35,
          r * (0.3 + Math.abs(cz) * 0.7),
          r,
          r * (0.3 + Math.abs(cx) * 0.8),
          7,
          4,
        );
      }
    });
    // The ladder, and a cup of tea on its way up.
    m.at({ at: [-0.62, 0, -0.35], deg: 90 }, () => {
      m.part(
        'birch',
        (t) => {
          for (const s of [-1, 1]) rod(t, v(s * 0.2, 0, -0.35), v(s * 0.16, o.h - 0.75, 0.08), 0.032, 6);
          const k = Math.floor((o.h - 0.8) / 0.32);
          for (let i = 1; i <= k; i++) {
            const f = (i * 0.32) / (o.h - 0.75);
            rod(
              t,
              v(-0.2 + f * 0.04, i * 0.32, -0.35 + f * 0.43),
              v(0.2 - f * 0.04, i * 0.32, -0.35 + f * 0.43),
              0.022,
              5,
            );
          }
        },
        half,
      );
      m.part(
        'snow',
        (t) =>
          lathe(
            t,
            [
              p(0, o.h - 0.72),
              p(0.06, o.h - 0.72),
              p(0.09, o.h - 0.58),
              p(0.08, o.h - 0.58),
              p(0, o.h - 0.63),
            ],
            12,
            0,
            0.06,
          ),
        shiny,
      );
      m.part(
        'one',
        (t) =>
          lathe(
            t,
            [p(0, o.h - 0.75), p(0.1, o.h - 0.75), p(0.14, o.h - 0.71), p(0, o.h - 0.72)],
            14,
            0,
            0.06,
          ),
        shiny,
      );
    });
    m.solid(-0.3, 0.3, -0.35, 0.62, 1.4);
    m.solid(-0.75, -0.4, -0.62, -0.05, 1.4);
    m.place([-0.1, 0, -1.25], 'watch', 'stand', 180);
  },
});

/** An X-ray of a teddy. There is a heart in there, a button, and a fish he says he knows nothing about. */
export const xray = piece({
  id: 'in_hospital_xray',
  name: 'X-ray of a teddy',
  shelf: 'civic',
  zero: 'wall',
  params: { s: size('Size', 1, 0.7, 1.5, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('snow', (t) => bx(t, 0, -0.95, -0.05, 1.56, 1.9, 0.1, 0.05), half);
      m.toy(
        {
          name: 'X-ray',
          on: true,
          sound: 'hum',
          says: ['There. All heart. We checked twice.', 'He says he’s never seen that fish before.'],
        },
        () => {
          m.part('navy', (t) => chip(t, 0, -0.86, -0.104, 1.4, 1.72), { glow: 0.55, crease: 0 });
          m.part(
            'periwinkle',
            (t) => {
              board(t, round(20, 0.42, 0, -0.26, 1.08), -0.118, 0.008);
              board(t, round(18, 0.31, 0, 0.36), -0.124, 0.008);
              for (const s of [-1, 1]) {
                board(t, round(12, 0.12, s * 0.27, 0.62), -0.12, 0.008);
                board(t, round(12, 0.13, s * 0.5, -0.08, 1.5), -0.12, 0.008);
                board(t, round(12, 0.17, s * 0.27, -0.66, 0.95), -0.126, 0.008);
              }
            },
            { glow: 0.6, casts: false, crease: 0 },
          );
          m.part(
            'powder',
            (t) => {
              board(t, round(12, 0.13, 0, 0.27, 0.8), -0.134, 0.006);
              for (let i = 0; i < 4; i++)
                for (const s of [-1, 1])
                  pipe(
                    t,
                    bend(
                      [s * 0.05, 0.02 - i * 0.12, -0.13],
                      [s * 0.3, 0.02 - i * 0.12, -0.13],
                      [s * (0.27 - i * 0.02), -0.08 - i * 0.12, -0.13],
                      4,
                    ),
                    0.017,
                    4,
                  );
              // The fish.
              board(t, round(10, 0.07, 0.14, -0.5, 0.6), -0.136, 0.006);
              board(t, [p(0.07, -0.5), p(-0.02, -0.44), p(-0.02, -0.56)], -0.136, 0.006);
            },
            { glow: 0.9, casts: false },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) board(t, round(9, 0.035, s * 0.12, 0.42), -0.136, 0.006);
              board(t, round(9, 0.05, 0, 0.31, 0.75), -0.142, 0.006);
            },
            flat,
          );
          m.move({ k: 'flicker', at: [0.12, -0.14, -0.14], by: 0.13, rate: 0.9 }, () =>
            m.part('neonpink', (t) => board(t, heart(0.32, 0.12, -0.14), -0.16, 0.02), lit),
          );
          m.lamp([0, 0, -0.7], 'periwinkle', 0.9, 3);
        },
      );
      m.part(
        'steel',
        (t) => {
          for (const s of [-1, 1]) bx(t, s * 0.45, 0.9, -0.09, 0.16, 0.12, 0.1, 0.02);
        },
        shiny,
      );
    });
  },
});

/** The biscuits. A nurse has tried to hide behind them. */
export const trolley = piece({
  id: 'in_hospital_trolley',
  name: 'Biscuit trolley',
  shelf: 'civic',
  zero: 'middle',
  params: { skin: skin('three') },
  build(o, m) {
    m.part(
      'chrome',
      (t) => {
        for (const x of [-0.5, 0.5])
          for (const z of [-0.28, 0.28]) rod(t, v(x, 0.1, z), v(x, 0.86, z), 0.022, 6);
        pipe(t, [v(0.5, 0.8, -0.28), v(0.66, 0.96, -0.26), v(0.66, 0.96, 0.26), v(0.5, 0.8, 0.28)], 0.024, 6);
      },
      shiny,
    );
    m.part('rubber', (t) => {
      for (const x of [-0.5, 0.5]) for (const z of [-0.28, 0.28]) ball(t, x, 0.06, z, 0.06, 1, 8, 5);
    });
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.32, 0, 1.08, 0.05, 0.64, 0.02);
        bx(t, 0, 0.72, 0, 1.12, 0.05, 0.68, 0.02);
      },
      half,
    );
    m.part('snow', (t) => drum(t, 0.05, 0, 0.77, 0.81, 0.36, 20, 0.015, 0.4), shiny);
    m.toy(
      {
        name: 'biscuits',
        kind: 'once',
        secs: 1.8,
        sound: 'pop',
        says: [
          '“I’m much worse all of a sudden.”',
          'One for the pain. One for no pain.',
          'Everybody’s better. Nobody’s leaving.',
        ],
      },
      () => {
        const c = ['crust', 'choc', 'waffle', 'icing', 'larch'];
        for (let j = 0; j < 5; j++)
          m.part(
            c[j]!,
            (t) => {
              for (let i = j; i < 24; i += 5) {
                const ringAt =
                  i < 10 ? [10, 0.27, 0] : i < 17 ? [7, 0.18, 1] : i < 21 ? [4, 0.09, 2] : [3, 0.02, 3];
                const [n, r, up] = ringAt as [number, number, number];
                const a = (i / n) * TAU + up;
                drum(
                  t,
                  0.05 + cos(a) * r,
                  sin(a) * r,
                  0.81 + up * 0.085 + (i % 2) * 0.012,
                  0.87 + up * 0.085 + (i % 2) * 0.012,
                  0.1,
                  10,
                  0.02,
                );
              }
            },
            { gloss: 0.2 },
          );
        m.move({ k: 'bob', way: [0, 0.3, 0], every: 0.9 }, () =>
          m.at({ at: [0.05, 1.12, 0], scale: 1.5 }, () => good(m, 'biscuits', 0)),
        );
      },
    );
    m.at({ at: [-0.36, 0.77, -0.18], scale: 1.1 }, () => good(m, 'teapots', 1));
    m.at({ at: [-0.25, 0.37, 0], scale: 1.3 }, () => good(m, 'cups', 0));
    m.at({ at: [0.2, 0.37, 0.05], scale: 1.3 }, () => good(m, 'cups', 2));
    m.place([-0.95, 0, 0.1], 'eat', 'stand', -90);
    m.place([0.35, 0, -0.85], 'watch', 'stand', 180);
  },
});

/** The front desk, round as a smile, with the hospital's heart on it. */
export const desk = piece({
  id: 'in_hospital_desk',
  name: 'Round front desk',
  shelf: 'civic',
  zero: 'middle',
  solid: 'own',
  params: { r: size('Size', 1.25, 0.9, 2, 0.05), skin: skin('one') },
  build(o, m) {
    const n = 8;
    const at = (i: number, r: number, y: number): V3 => {
      const a = Math.PI + 0.25 + ((Math.PI - 0.5) * i) / n;
      return v(cos(a) * r, y, sin(a) * r);
    };
    const [r0, r1] = [o.r - 0.5, o.r];
    const shell = (a: number, b: number, y0: number, y1: number) => (t: number[]) => {
      for (let i = 0; i < n; i++) {
        quad(t, at(i, b, y0), at(i, b, y1), at(i + 1, b, y1), at(i + 1, b, y0));
        quad(t, at(i, a, y0), at(i + 1, a, y0), at(i + 1, a, y1), at(i, a, y1));
        facing(t, [at(i, a, y1), at(i, b, y1), at(i + 1, b, y1), at(i + 1, a, y1)], [0, 1, 0]);
      }
      for (const [i, s] of [
        [0, 1],
        [n, -1],
      ] as const)
        facing(t, [at(i, a, y0), at(i, b, y0), at(i, b, y1), at(i, a, y1)], [-s, 0, 0.3]);
    };
    m.part(o.skin, shell(r0 + 0.1, r1 - 0.04, 0, 0.9), { gloss: 0.6, crease: 40 });
    m.part('snow', shell(r0, r1, 0.9, 0.97), { gloss: 0.8, crease: 40 });
    m.part('snow', shell(r0 + 0.1, r1 - 0.015, 0.12, 0.2), { gloss: 0.6, crease: 40 });
    m.at({ at: [0, 0.54, -r1 + 0.02] }, () => {
      m.part('snow', (t) => board(t, heart(0.62), -0.05, 0.1, 0.02), half);
      m.part('tomato', (t) => board(t, plus(0.32, 0.12, 0, 0.02), -0.08, 0.05, 0.015), half);
    });
    m.at({ at: [cos(3.75) * (o.r - 0.25), 0.97, sin(3.75) * (o.r - 0.25)] }, () => flowersOn(m, 'two', 1.25));
    m.toy(
      {
        name: 'telephone',
        kind: 'once',
        secs: 2,
        sound: 'ring',
        says: ['“Hello, biscuits? I mean, hospital?”', '“Yes, he’s much better. No, he won’t come home.”'],
      },
      () => {
        const [x, z] = [cos(5.35) * (o.r - 0.25), sin(5.35) * (o.r - 0.25)];
        m.part(
          'tomato',
          (t) => {
            soft(t, x - 0.13, x + 0.13, 0.97, 1.08, z - 0.11, z + 0.11, 0.04);
          },
          shiny,
        );
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.25 }, () =>
          m.part(
            'tomato-',
            (t) =>
              pipe(
                t,
                [v(x - 0.17, 1.1, z), v(x - 0.12, 1.16, z), v(x + 0.12, 1.16, z), v(x + 0.17, 1.1, z)],
                [0.045, 0.028, 0.028, 0.045],
                7,
              ),
            shiny,
          ),
        );
      },
    );
    for (let i = 0; i < n; i += 1) {
      const c = at(i + 0.5, (r0 + r1) / 2 + 0.03, 0);
      m.solidRound(c[0], c[2], 0.25, 0.97);
    }
    m.place([0, 0, -0.1], 'serve', 'serve');
    m.place([0.1, 0, -o.r - 0.5], 'shop', 'stand', 180);
  },
});

/** The hospital's own great cross, laid on the floor to be walked on, with its heart in the middle. */
export const cross = piece({
  id: 'in_hospital_cross',
  name: 'Great cross on the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { s: size('Size', 3.6, 1.5, 6, 0.1), skin: skin('verdigris'), edge: skin('snow') },
  build(o, m) {
    const lay = (q: P2[], y: number) => (t: number[]) => {
      // (Convex pieces: a plus is three of them.)
      facing(
        t,
        q.map(([x, z]) => v(x, y, z)),
        [0, 1, 0],
      );
    };
    const three = (s: number, w: number, y: number) => (t: number[]) => {
      const [a, b] = [s / 2, w / 2];
      lay(
        [
          [-b, -a],
          [b, -a],
          [b, a],
          [-b, a],
        ],
        y,
      )(t);
      for (const k of [-1, 1])
        lay(
          [
            [k * b, -b],
            [k * a, -b],
            [k * a, b],
            [k * b, b],
          ],
          y,
        )(t);
    };
    m.part(o.edge, three(o.s, o.s * 0.38, 0.012), flat);
    m.part(o.skin, three(o.s - 0.2, o.s * 0.38 - 0.2, 0.024), flat);
    m.part(
      'tomato',
      (t) => {
        const h = heart(o.s * 0.26);
        // (Fanned from its middle, for a heart is not convex.)
        for (let i = 0; i < h.length; i++) {
          const [a, b] = [h[i]!, h[(i + 1) % h.length]!];
          facing(t, [v(0, 0.036, 0), v(a[0], 0.036, a[1]), v(b[0], 0.036, b[1])], [0, 1, 0]);
        }
      },
      flat,
    );
  },
});

/** A curtain on a bent rail. It swishes. That is all it does, and it is enough. */
export const curtain = piece({
  id: 'in_hospital_curtain',
  name: 'Curtain between beds',
  shelf: 'civic',
  zero: 'back',
  solid: 'own',
  params: { d: size('How long', 2, 1, 3, 0.1), skin: skin('one') },
  build(o, m) {
    const h = 1.9;
    m.part(
      'chrome',
      (t) => {
        rod(t, v(0, h, 0), v(0, h, -o.d), 0.022, 6);
        rod(t, v(0, 0, -o.d), v(0, h, -o.d), 0.022, 6);
        drum(t, 0, -o.d, 0, 0.04, 0.12, 12, 0.01);
      },
      shiny,
    );
    m.toy({ name: 'curtain', sound: 'swish', says: ['Swish.', 'Ta-da! It’s a bed.'] }, () => {
      const n = 10;
      const w = (o.d * 0.62) / n;
      for (let i = 0; i < n; i++)
        m.move({ k: 'open', way: [0, 0, o.d * 0.34 * (i / n)] }, () =>
          m.part(
            i % 2 ? 'snow' : o.skin,
            (t) =>
              soft(
                t,
                -0.05 + (i % 2) * 0.03,
                0.02 + (i % 2) * 0.03,
                0.35,
                h - 0.02,
                -0.06 - (i + 1) * w - 0.01 - o.d * 0.3 * (i / n),
                -0.06 - i * w - o.d * 0.3 * (i / n),
                0.025,
              ),
            { gloss: 0 },
          ),
        );
    });
    m.solid(-0.05, 0.05, -o.d, 0, h, 0.3);
  },
});

/** The helicopter from the roof, in the size the ceiling allows. */
export const copter = piece({
  id: 'in_hospital_copter',
  name: 'Hanging helicopter',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.9, 0.4, 2, 0.1), s: size('Size', 1, 0.5, 1.6, 0.1) },
  build(o, m) {
    m.part('ink', (t) => rod(t, v(0, 0, 0), v(0, -o.drop + 0.3 * o.s, 0), 0.007, 4), { casts: false });
    m.toy(
      {
        name: 'helicopter',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: ['It only does deliveries. Mostly biscuits.', 'The big one’s upstairs. This one’s braver.'],
      },
      () => {
        m.at({ at: [0, -o.drop, 0], scale: o.s }, () => {
          m.part(
            'tomato',
            (t) => {
              egg(t, 0, 0, 0, 0.2, 0.19, 0.28, 12, 7);
              pipe(t, [v(0, 0.04, 0.2), v(0, 0.08, 0.62)], [0.085, 0.03], 7);
              board(t, [p(-0.01, 0.05), p(0.02, 0.05), p(0.02, 0.26), p(-0.01, 0.26)], 0.56, 0.12, 0.01);
            },
            shiny,
          );
          m.part('shopglass', (t) => egg(t, 0, 0.03, -0.12, 0.165, 0.15, 0.2, 10, 6), shiny);
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  [v(s * 0.17, -0.25, -0.26), v(s * 0.17, -0.27, -0.15), v(s * 0.17, -0.27, 0.22)],
                  0.018,
                  5,
                );
                rod(t, v(s * 0.1, -0.13, 0), v(s * 0.17, -0.27, 0), 0.014, 5);
                plate(t, 0, 0, 0, 0.001, 0.001, 4);
              }
            },
            half,
          );
          m.move(
            { k: 'spin', axis: [0, 1, 0], at: [0, 0.24, 0], rate: 0.12 },
            () =>
              m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0.24, 0], rate: 1.4 }, () =>
                m.part(
                  'sunflower',
                  (t) => {
                    soft(t, -0.62, 0.62, 0.235, 0.255, -0.04, 0.04, 0.008);
                    soft(t, -0.04, 0.04, 0.235, 0.255, -0.62, 0.62, 0.008);
                    drum(t, 0, 0, 0.17, 0.27, 0.035, 9, 0.01);
                  },
                  half,
                ),
              ),
            false,
          );
        });
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'hospital',
  name: 'Great cross',
  w: 11.4,
  d: 7,
  h: 3.7,
  floor: 'tiles',
  paper: 'half',
  paint: {
    floor: 'ivory',
    floor2: 'mist',
    wall: 'ivory',
    wall2: 'lagoon',
    one: 'teal',
    two: 'coral',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'You’re better. You’ve been better since Tuesday. Put the biscuit down.',
    'Deep breath in. And out. And custard cream.',
    'Visiting time’s whenever there’s cake.',
    'The giraffe’s doing very well. It just takes a while to reach the top.',
    'Everyone asks for the bed with the lever.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.6, w: 1.9, h: 2.4, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.4, w: 1.9, h: 1.7, up: 0.8 },
    { kind: 'window', wall: 'front', along: -4, w: 1.9, h: 1.7, up: 0.8 },
    { kind: 'window', wall: 'back', along: -3.9, w: 1.8, h: 1.5, up: 1.35 },
    { kind: 'window', wall: 'back', along: 3.7, w: 1.8, h: 1.5, up: 1.35 },
    { kind: 'window', wall: 'left', along: 1.25, w: 1.6, h: 1.4, up: 1.5 },
    { kind: 'window', wall: 'left', along: -1.55, w: 1.6, h: 1.4, up: 1.5 },
  ],
  pieces: [
    // The ward: beds along the left.
    { p: 'in_hospital_lift', wall: ['left', 1.5], o: { skin: 'one' } },
    { p: 'in_hospital_curtain', wall: ['left', 0.15], o: { d: 2.1, skin: 'one' } },
    { p: 'in_hospital_bed', wall: ['left', -1.25], o: { who: 'teddy', skin: 'three' } },
    { p: 'in_hospital_giraffe', at: [1.75, 0, 2.3], deg: -10 },
    { p: 'in_hospital_xray', wall: ['back', 1.1, 2.15] },
    { p: 'in_hospital_trolley', at: [-0.75, 0, 1.85], deg: 8 },
    // The way in.
    { p: 'in_hospital_cross', at: [0.4, 0, -0.75], o: { s: 3.4 } },
    { p: 'in_hospital_desk', at: [-3.7, 0, 0.75], deg: -24 },
    {
      p: 'in_shelves',
      wall: ['back', 3.7],
      o: { w: 1.7, h: 1.2, of: 'medicine', and: 'teddies', n: 2, skin: 'snow' },
    },
    { p: 'in_sofa', wall: ['right', 1.5], o: { w: 2, skin: 'two', pillow: 'three' } },
    { p: 'in_plant', at: [-5.1, 0, 2.9], o: { h: 1.2, kind: 1 } },
    { p: 'in_hospital_copter', at: [0.3, 0, -0.6], o: { drop: 0.75, s: 1.1 } },
    { p: 'in_giant', at: [5.2, 0, -3], o: { of: 'balloons', s: 3 } },
    { p: 'in_pendant', at: [3.2, 0, 0.1], o: { kind: 'ball', skin: 'cream2', drop: 0.6, power: 1.4 } },
    { p: 'in_pendant', at: [-3.7, 0, 0.6], o: { kind: 'ball', skin: 'cream2', drop: 0.6, power: 1.4 } },
  ],
};
export default room;

import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  facing,
  hoop,
  lathe,
  pipe,
  p,
  rad,
  round,
  sin,
  soft,
  star,
  v,
  type V3,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { cup, candle } from '../../../kit/shelves/insideHome';
import { shiny, flat, rope, bird, flower, curled } from './_small';

/** What folds: a panel on the wall, blue and white, that comes down to be something. Shut, it is a picture of it. */
const HINGE = 0.78;

/** The table comes out of the wall. The cups are glued on, since the time they weren't. */
export const flapTable = piece({
  id: 'in_r013_4_table',
  name: 'Table out of the wall',
  shelf: 'tables',
  zero: 'wall',
  solid: 'own',
  params: { w: size('Width', 1.5, 0.8, 2.4, 0.1), out: size('How far out', 1.05, 0.6, 1.5, 0.05) },
  build(o, m) {
    const [w, l] = [o.w / 2, o.out];
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          soft(t, s * (w + 0.06) - 0.05, s * (w + 0.06) + 0.05, -0.05, l + 0.12, -0.07, 0, 0.015);
        soft(t, -w - 0.11, w + 0.11, l + 0.08, l + 0.17, -0.08, 0, 0.015);
        soft(t, -w - 0.11, w + 0.11, -0.1, -0.02, -0.08, 0, 0.015);
      },
      { gloss: 0.4 },
    );
    m.part('denim', (t) => box(t, -w, w, 0, l + 0.08, -0.02, 0, ['z+']), { gloss: 0.3, crease: 0 });
    m.part(
      'snow',
      (t) => {
        board(t, round(14, 0.16, 0, l * 0.55, 0.85), -0.03, 0.008);
        pipe(t, [v(0.14, l * 0.55, -0.028), v(0.27, l * 0.66, -0.028)], 0.026, 5);
        for (const s of [-1, 1]) board(t, star(4, 0.09, 0.03, s * w * 0.68, l * 0.55), -0.03, 0.008);
      },
      flat,
    );
    m.toy(
      {
        name: 'folding table',
        on: true,
        sound: 'thump',
        says: ['Up. Dinner’s over.', 'Down. Dinner!', 'The cups are glued on. We learned.'],
      },
      () =>
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0, -0.06], by: -1.5708, time: 0.5 }, () => {
          // (Built folded: its top is against the wall, its underside to the room.)
          m.part('larch', (t) => soft(t, -w, w, 0.01, l, -0.09, -0.045, 0.015), { gloss: 0.5 });
          m.part(
            'denim',
            (t) => {
              for (const s of [-1, 1]) board(t, round(4, 0.14, s * w * 0.5, l * 0.5), -0.098, 0.01);
            },
            flat,
          );
          // Lying on the top, which is the far side for now.
          m.at({ at: [0, 0, -0.045], lean: 90 }, () => {
            for (const [x, z, c] of [
              [-w * 0.55, -0.35, 'lagoon'],
              [w * 0.55, -0.35, 'tomato'],
              [-w * 0.5, -0.78, 'sunflower'],
              [w * 0.5, -0.78, 'snow'],
            ] as const)
              cup(m, x, 0, z, c);
            m.at({ at: [0, 0, -0.55] }, () => {
              m.part(
                'snow',
                (t) => {
                  ball(t, 0, 0.1, 0, 0.11, 0.85, 12, 6);
                  pipe(
                    t,
                    bend([-0.09, 0.08, 0], [-0.18, 0.09, 0], [-0.2, 0.18, 0], 4),
                    [0.028, 0.022, 0.016],
                    6,
                  );
                  pipe(t, bend([0.08, 0.15, 0], [0.21, 0.14, 0], [0.09, 0.05, 0], 5), 0.012, 5);
                },
                shiny,
              );
              m.part('denim', (t) => hoop(t, 0, 0.11, 0, 0.108, 0.012, 14, 4), shiny);
            });
          });
          m.move({ k: 'open', axis: [1, 0, 0], at: [0, l - 0.06, -0.09], by: 1.5708, time: 0.5 }, () =>
            m.part(
              'larch',
              (t) => {
                for (const s of [-1, 1])
                  soft(
                    t,
                    s * (w - 0.12) - 0.03,
                    s * (w - 0.12) + 0.03,
                    l - 0.06 - HINGE,
                    l - 0.04,
                    -0.13,
                    -0.09,
                    0.01,
                  );
              },
              { gloss: 0.4 },
            ),
          );
        }),
    );
    m.solid(-w, w, -l, 0, 0.05, -0.05);
  },
});

/** The guest's bed. The cat has it. When it is folded up, so has the wall. */
export const wallBed = piece({
  id: 'in_r013_4_bed',
  name: 'Bed out of the wall',
  shelf: 'beds',
  zero: 'wall',
  solid: 'none',
  params: { quilt: skin('tomato', 'Quilt') },
  build(o, m) {
    const [w, l] = [0.46, 1.75];
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          soft(t, s * (w + 0.06) - 0.05, s * (w + 0.06) + 0.05, -0.1, l + 0.1, -0.26, 0, 0.015);
        soft(t, -w - 0.11, w + 0.11, l + 0.06, l + 0.15, -0.27, 0, 0.015);
      },
      { gloss: 0.4 },
    );
    m.part('denim', (t) => box(t, -w, w, -0.1, l + 0.08, -0.03, 0, ['z+']), { gloss: 0.2, crease: 0 });
    m.toy(
      {
        name: 'folding bed',
        kind: 'once',
        secs: 5,
        sound: 'creak',
        says: [
          'There’s somebody in it.',
          'It comes down for guests. The guests come down for breakfast.',
          'Mrrrp?',
        ],
      },
      () =>
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0, -0.05], by: -1.5, time: 0.7 }, () => {
          m.part('larch', (t) => soft(t, -w, w, 0, l, -0.27, -0.21, 0.02), { gloss: 0.5 });
          m.part(
            'denim',
            (t) => {
              for (const y of [0.45, 1.25]) board(t, round(4, 0.24, 0, y), -0.278, 0.01);
            },
            flat,
          );
          m.part(
            'snow',
            (t) => {
              for (const y of [0.45, 1.25]) board(t, flower(6, 0.12, 0, y), -0.284, 0.01);
              soft(t, -w + 0.03, w - 0.03, 0.05, l - 0.05, -0.215, -0.09, 0.03);
              soft(t, -w + 0.1, w - 0.1, 0.1, 0.42, -0.12, -0.045, 0.03);
            },
            flat,
          );
          m.part(o.quilt, (t) => soft(t, -w + 0.01, w - 0.01, 0.55, l - 0.04, -0.2, -0.075, 0.025));
          m.at({ at: [0, 0.95, -0.12], lean: 90 }, () => curled(m, 'tabby', 0.95));
        }),
    );
    m.part('cream2', (t) => {
      for (const s of [-1, 1])
        pipe(t, [v(s * (w - 0.03), l + 0.02, -0.14), v(s * (w - 0.03), l - 0.3, -0.24)], 0.008, 3);
    });
  },
});

/** The piano: eleven notes and a candle, and it lets down on two chains. */
export const wallPiano = piece({
  id: 'in_r013_4_piano',
  name: 'Piano out of the wall',
  shelf: 'fun',
  zero: 'wall',
  solid: 'none',
  params: { skin: skin('navy') },
  build(o, m) {
    const [w, h] = [0.72, 0.62];
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          soft(t, s * (w + 0.05) - 0.05, s * (w + 0.05) + 0.05, -0.06, h + 0.36, -0.2, 0, 0.02);
        soft(t, -w - 0.12, w + 0.12, h + 0.32, h + 0.42, -0.23, 0, 0.02);
        soft(t, -w - 0.1, w + 0.1, -0.1, 0, -0.2, 0, 0.02);
        box(t, -w, w, 0, h + 0.33, -0.05, 0, ['z+']);
      },
      { gloss: 0.8 },
    );
    m.part(
      'brass',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(
            t,
            [
              v(s * w * 0.8, h + 0.1, -0.05),
              v(s * w * 0.8, h + 0.08, -0.16),
              v(s * w * 0.8, h + 0.14, -0.16),
            ],
            0.014,
            5,
          );
          pipe(t, [v(s * (w - 0.04), h + 0.02, -0.06), v(s * (w - 0.04), h * 0.55, -0.19)], 0.006, 3);
        }
      },
      shiny,
    );
    for (const s of [-1, 1]) m.at({ at: [s * w * 0.8, h + 0.13, -0.16] }, () => candle(m, 0, 0, 0, 0.14));
    m.toy(
      {
        name: 'folding piano',
        kind: 'once',
        secs: 4,
        sound: 'piano',
        says: [
          'Plink plonk plink. Mind your knees.',
          'Next door plays the other half.',
          'It’s in tune when it’s shut.',
        ],
      },
      () =>
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0, -0.08], by: -1.5708, time: 0.5 }, () => {
          m.part(o.skin, (t) => soft(t, -w, w, 0.01, h, -0.17, -0.12, 0.012), { gloss: 0.8 });
          m.part('brass', (t) => board(t, star(5, 0.15, 0.065, 0, h * 0.5), -0.182, 0.014), shiny);
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 14; i++)
                soft(
                  t,
                  -w + 0.06 + i * 0.0935,
                  -w + 0.145 + i * 0.0935,
                  0.12,
                  h - 0.05,
                  -0.122,
                  -0.09,
                  0.006,
                );
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (let i = 0; i < 13; i++)
                if (![2, 6, 9].includes(i))
                  soft(t, -w + 0.125 + i * 0.0935, -w + 0.18 + i * 0.0935, 0.12, 0.38, -0.1, -0.07, 0.006);
            },
            shiny,
          );
        }),
    );
  },
});

/** The sofa is still on its rope: the stairs were too narrow, and then so was the window, and then it was teatime. */
export const hoist = piece({
  id: 'in_r013_4_hoist',
  name: 'Sofa on a hoist',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 1.15, 0.5, 2.5, 0.05), skin: skin('sunflower') },
  build(o, m) {
    const y = -o.drop;
    m.part(
      'walnut',
      (t) => {
        soft(t, -0.06, 0.06, -0.12, 0.02, -0.9, 0.7, 0.02);
        board(t, round(14, 0.13, 0, -0.26), -0.05, 0.1, 0.02);
      },
      { gloss: 0.4 },
    );
    m.part('brass', (t) => pipe(t, [v(0, -0.26, -0.07), v(0, -0.26, 0.07)], 0.03, 7), shiny);
    m.toy(
      {
        name: 'sofa on a rope',
        on: true,
        sound: 'creak',
        says: [
          'It’s been up there since we moved in.',
          'Left a bit. LEFT. Never mind.',
          'It’s the best seat in the house, if you’re a pigeon.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.16, every: 6.5 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, -0.26, 0], by: 0.045, every: 3.4 }, () => {
            rope(m, [v(0.12, -0.24, 0), v(0.02, y + 0.42, 0)], 'honey-', 0.016);
            for (const sx of [-1, 1])
              for (const z of [-0.26, 0.26])
                rope(m, [v(0, y + 0.42, 0), v(sx * 0.62, y - 0.2, z)], 'honey-', 0.013);
            m.part('iron', (t) => hoop(t, 0, y + 0.42, 0, 0.045, 0.014, 9, 5), shiny);
            m.at({ at: [0, y - 0.62, 0.32], tip: 4 }, () => {
              m.part(o.skin, (t) => {
                soft(t, -0.7, 0.7, 0.08, 0.32, -0.62, 0, 0.05);
                soft(t, -0.64, 0.64, 0.28, 0.72, -0.18, 0.02, 0.08);
                for (const s of [-1, 1])
                  soft(t, s * 0.66 - 0.09, s * 0.66 + 0.09, 0.16, 0.52, -0.62, 0, 0.075);
              });
              m.part(`${o.skin}+`, (t) => {
                for (const s of [-1, 1])
                  soft(t, s * 0.28 - 0.27, s * 0.28 + 0.27, 0.3, 0.42, -0.59, -0.14, 0.05);
              });
              m.part('walnut', (t) => {
                for (const sx of [-1, 1])
                  for (const z of [-0.55, -0.08])
                    pipe(t, [v(sx * 0.6, 0.1, z), v(sx * 0.62, 0, z)], 0.024, 5);
              });
              // It has a tenant.
              m.at({ at: [0.22, 0.42, -0.34], deg: 20 }, () =>
                bird(m, 'steel', { belly: 'powder', wing: 'slate', s: 0.8 }),
              );
            });
          }),
        ),
    );
  },
});

/** The canal, at the back window, and whoever has tied up. */
export const canal = piece({
  id: 'in_r013_4_canal',
  name: 'Boat at the window',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: {
    w: size('Width of the window', 1.9, 0.8, 3, 0.1),
    h: size('Its height', 1.7, 0.8, 2.5, 0.1),
    skin: skin('tomato', 'Boat'),
  },
  build(o, m) {
    const [w, y0] = [o.w / 2, -o.h / 2];
    m.part(
      'snow',
      (t) => {
        soft(t, -w - 0.12, w + 0.12, y0 - 0.12, y0, -0.24, 0, 0.02);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'canal boat',
        on: true,
        sound: 'splash',
        says: [
          'Morning! Got any milk?',
          'He’s only stopping an hour. That was in spring.',
          'Duck!',
          'No, a real one.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0.02, 0.035, 0], every: 3.6 }, () => {
          // Its bows, come in over the sill to be sociable.
          m.part(
            o.skin,
            (t) => {
              pipe(
                t,
                [v(0.62, y0 + 0.36, -0.1), v(0.2, y0 + 0.32, -0.14), v(-0.18, y0 + 0.44, -0.24)],
                [0.22, 0.18, 0.03],
                10,
              );
            },
            { gloss: 0.7 },
          );
          m.part(
            'snow',
            (t) =>
              pipe(
                t,
                [v(0.72, y0 + 0.6, -0.03), v(0.22, y0 + 0.51, -0.15), v(-0.19, y0 + 0.49, -0.25)],
                [0.035, 0.03, 0.02],
                6,
              ),
            { gloss: 0.6 },
          );
          m.part('leaf', (t) => box(t, 0.38, w, y0 + 0.6, y0 + 0.92, -0.04, -0.02), { gloss: 0.6 });
          m.part(
            'sunflower',
            (t) => {
              board(t, round(12, 0.085, 0.62, y0 + 0.77), -0.06, 0.02);
              soft(t, 0.34, w, y0 + 0.9, y0 + 0.96, -0.08, -0.01, 0.012);
            },
            { gloss: 0.6 },
          );
          m.part('ice', (t) => board(t, round(12, 0.06, 0.62, y0 + 0.77), -0.066, 0.01), shiny);
        });
        m.move({ k: 'bob', way: [0, 0.02, 0], every: 2.6 }, () => {
          m.part('lagoon', (t) => box(t, -w, w, y0, y0 + 0.2, -0.03, -0.01, ['z+', 'y-']), {
            ...flat,
            gloss: 1,
          });
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 4; i++)
                pipe(
                  t,
                  bend(
                    [-w + 0.12 + i * 0.46, y0 + 0.14, -0.04],
                    [-w + 0.24 + i * 0.46, y0 + 0.19, -0.04],
                    [-w + 0.36 + i * 0.46, y0 + 0.14, -0.04],
                    4,
                  ),
                  0.009,
                  3,
                );
            },
            flat,
          );
        });
        m.move({ k: 'bob', way: [0.12, 0.02, 0], every: 5 }, () =>
          m.at({ at: [-w + 0.4, y0 + 0.13, -0.06], deg: 60, scale: 1.6 }, () => good(m, 'ducks', 0)),
        );
      },
    );
    rope(
      m,
      bend([-0.18, y0 + 0.42, -0.26], [-0.45, y0 + 0.1, -0.3], [-w - 0.04, y0 - 0.03, -0.25], 6),
      'honey-',
      0.016,
    );
    m.part(
      'iron',
      (t) => pipe(t, [v(-w - 0.04, y0 - 0.02, -0.2), v(-w - 0.04, y0 + 0.07, -0.2)], [0.03, 0.045], 7),
      shiny,
    );
  },
});

/** The bicycle lives on the wall, over the bed, where one can keep an eye on it. */
export const bicycle = piece({
  id: 'in_r013_4_bicycle',
  name: 'Bicycle on hooks',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.part('walnut', (t) => {
      for (const s of [-1, 1]) soft(t, s * 0.2 - 0.03, s * 0.2 + 0.03, 0.17, 0.3, -0.16, 0, 0.01);
    });
    const wheel_ = (x: number) => {
      m.part('ink', (t) =>
        pipe(
          t,
          Array.from({ length: 19 }, (_, i) =>
            v(x + cos(i * 0.349) * 0.32, -0.12 + sin(i * 0.349) * 0.32, -0.12),
          ),
          0.022,
          5,
        ),
      );
      m.part(
        'steel',
        (t) => {
          for (let i = 0; i < 5; i++)
            pipe(
              t,
              [
                v(x + cos(i * 0.628) * 0.31, -0.12 + sin(i * 0.628) * 0.31, -0.12),
                v(x - cos(i * 0.628) * 0.31, -0.12 - sin(i * 0.628) * 0.31, -0.12),
              ],
              0.005,
              3,
            );
        },
        shiny,
      );
    };
    m.toy(
      {
        name: 'bicycle',
        kind: 'once',
        secs: 2.6,
        sound: 'bell',
        says: [
          'Ding ding!',
          'It’s quicker than the boat and drier than the canal.',
          'Everybody has one. Nobody has space.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [-0.52, -0.12, 0], rate: -0.9 }, () => wheel_(-0.52));
        wheel_(0.52);
      },
    );
    m.part(
      o.skin,
      (t) => {
        const [a, b, c, d, e] = [
          v(-0.52, -0.12, -0.12),
          v(-0.36, 0.3, -0.12),
          v(0.17, 0.26, -0.12),
          v(0.03, -0.14, -0.12),
          v(0.52, -0.12, -0.12),
        ];
        for (const [x, y] of [
          [a, b],
          [b, c],
          [b, d],
          [c, d],
          [c, e],
          [d, e],
        ] as const)
          pipe(t, [x, y], 0.022, 6);
      },
      { gloss: 0.8 },
    );
    m.part('ink', (t) => {
      pipe(t, [v(0.17, 0.26, -0.12), v(0.2, 0.36, -0.12)], 0.016, 5);
      soft(t, 0.1, 0.33, 0.35, 0.4, -0.18, -0.06, 0.02);
      pipe(t, [v(-0.36, 0.3, -0.12), v(-0.39, 0.42, -0.12), v(-0.48, 0.42, -0.2)], 0.015, 5);
    });
    m.part(
      'honey',
      (t) => {
        soft(t, -0.74, -0.5, 0.18, 0.36, -0.22, -0.03, 0.02);
      },
      { gloss: 0 },
    );
    m.part('poppy', (t) => {
      for (let i = 0; i < 4; i++) ball(t, -0.7 + i * 0.055, 0.4 + (i % 2) * 0.04, -0.12, 0.035, 1.2, 7, 4);
    });
  },
});

/** The good tiles: a windmill that took somebody nine years, and it still goes round. */
export const tiles = piece({
  id: 'in_r013_4_tiles',
  name: 'Windmill in blue tiles',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: {},
  build(_o, m) {
    const s = 0.23;
    m.part(
      'denim',
      (t) => box(t, -s * 2.5 - 0.03, s * 2.5 + 0.03, -s * 2 - 0.03, s * 2 + 0.03, -0.02, 0, ['z+']),
      flat,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 5; i++)
          for (let j = 0; j < 4; j++)
            soft(
              t,
              (i - 2.5) * s + 0.006,
              (i - 1.5) * s - 0.006,
              (j - 2) * s + 0.006,
              (j - 1) * s - 0.006,
              -0.035,
              -0.015,
              0.006,
            );
      },
      { gloss: 1 },
    );
    m.part(
      'denim',
      (t) => {
        for (const [i, j] of [
          [0, 0],
          [4, 0],
          [0, 3],
          [4, 3],
          [0, 1],
          [4, 2],
        ] as const)
          board(t, flower(4, 0.06, (i - 2) * s, (j - 1.5) * s), -0.041, 0.006);
        board(t, [p(-0.15, -0.36), p(0.15, -0.36), p(0.1, 0.06), p(-0.1, 0.06)], -0.043, 0.008);
        board(t, [p(-0.11, 0.07), p(0.11, 0.07), p(0.05, 0.17), p(-0.05, 0.17)], -0.043, 0.008);
        board(t, [p(-0.45, -0.4), p(0.45, -0.4), p(0.42, -0.36), p(-0.42, -0.36)], -0.043, 0.008);
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        board(t, [p(-0.035, -0.36), p(0.035, -0.36), p(0.035, -0.24), p(-0.035, -0.24)], -0.048, 0.006);
        board(t, round(8, 0.03, 0, -0.1), -0.048, 0.006);
      },
      flat,
    );
    m.toy(
      {
        name: 'tile windmill',
        on: true,
        sound: 'creak',
        says: [
          'Nine years. He ran out of blue in the last week.',
          'It grinds nothing, beautifully.',
          'One tile’s a fake. We don’t talk about the tile.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0.08, 0], rate: 0.08 }, () =>
          m.part(
            'denim-',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const a = rad(i * 90 + 20);
                const [c, n] = [cos(a), sin(a)];
                const q = (u: number, w: number) => p(c * u - n * w, 0.08 + n * u + c * w);
                board(
                  t,
                  [q(0, -0.012), q(0.36, -0.012), q(0.36, 0.075), q(0.08, 0.06), q(0.07, 0.012), q(0, 0.012)],
                  -0.056,
                  0.008,
                );
              }
              board(t, round(9, 0.03, 0, 0.08), -0.064, 0.01);
            },
            flat,
          ),
        ),
    );
  },
});

/** Tulips. In 1637 this lot would have bought the house. */
export const tulips = piece({
  id: 'in_r013_4_tulips',
  name: 'Tulips, a great many',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solid(-0.62, 0.62, -0.2, 0.2, 0.5);
    m.part('larch', (t) => soft(t, -0.62, 0.62, 0, 0.09, -0.2, 0.2, 0.012), { gloss: 0.3 });
    m.toy(
      {
        name: 'tulips',
        kind: 'once',
        secs: 2.4,
        sound: 'swish',
        says: [
          'In 1637 the yellow ones would have bought the house.',
          'Smell of nothing at all. Lovely.',
          'Sold! To the goat with the wheelbarrow.',
        ],
      },
      () => {
        for (const [b, c] of [
          [-0.4, 'tomato'],
          [0, 'sunflower'],
          [0.4, 'plum'],
        ] as const) {
          m.part(
            'steel',
            (t) => {
              lathe(
                t,
                [p(0, 0.1), p(0.12, 0.1), p(0.16, 0.38), p(0.17, 0.39), p(0.15, 0.39), p(0, 0.34)],
                14,
                b,
                0,
              );
            },
            shiny,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [b, 0.35, 0], by: 0.09, every: 0.8 + b * 0.2 }, () => {
            const at = (i: number): V3 =>
              v(b + (i ? cos(i * 1.05) * 0.17 : 0), 0.78 + (i % 3) * 0.06, i ? sin(i * 1.05) * 0.15 : 0);
            m.part('leaf', (t) => {
              for (let i = 0; i < 7; i++) {
                const q = at(i);
                pipe(t, [v(b + (q[0] - b) * 0.4, 0.34, q[2] * 0.4), q], 0.011, 4);
                if (i % 2)
                  facing(
                    t,
                    [
                      v(b + (q[0] - b) * 0.5, 0.36, q[2] * 0.5),
                      v(b + (q[0] - b) * 1.5 + 0.03, 0.56, q[2] * 1.4),
                      v(b + (q[0] - b) * 1.7, 0.72, q[2] * 1.7),
                      v(b + (q[0] - b) * 1.4 - 0.03, 0.54, q[2] * 1.5),
                    ],
                    [q[0] - b, 0.6, q[2] - 0.2],
                  );
              }
            });
            m.part(
              c,
              (t) => {
                for (let i = 0; i < 7; i++) {
                  const [x, y, z] = at(i);
                  lathe(
                    t,
                    [
                      p(0, y - 0.01),
                      p(0.05, y + 0.02),
                      p(0.058, y + 0.07),
                      p(0.036, y + 0.13),
                      p(0, y + 0.1),
                    ],
                    7,
                    x,
                    z,
                  );
                }
              },
              { gloss: 0.5 },
            );
          });
        }
      },
    );
  },
});

/** The curly-gabled canal house: five metres across, so everything lives in the walls, and the walls take turns. */
const room: RoomRecipe = {
  v: 1,
  id: 'R013-4',
  name: 'Curly-gabled canal house',
  w: 4.9,
  d: 7.6,
  h: 3.3,
  dim: 0.45,
  floor: 'check',
  paper: 'half',
  paint: { floor: 'snow', floor2: 'slate', wood: 'larch', wall: 'cream2', wall2: 'denim', trim: 'snow' },
  openings: [
    { kind: 'door', wall: 'front', along: 1.3, w: 1.2, h: 2.4, glass: true, c: 'pine' },
    { kind: 'window', wall: 'front', along: -0.1, w: 1.15, h: 1.8, up: 0.8, bars: 'grid' },
    { kind: 'window', wall: 'front', along: -1.6, w: 1.15, h: 1.8, up: 0.8, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -2.6, w: 1.1, h: 1.6, up: 1.05, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 0.35, w: 1.9, h: 1.7, up: 0.75, bars: 'grid' },
  ],
  pieces: [
    { p: 'in_r013_4_canal', wall: ['back', 0.35, 1.6], o: { w: 1.9, h: 1.7 } },
    { p: 'in_counter', wall: ['left', -2.6], o: { w: 1.9, skin: 'snow', has: 'both' } },
    { p: 'in_fridge', wall: ['right', 3.25], o: { skin: 'tomato' } },
    { p: 'in_r013_4_table', wall: ['left', 1.0, 0.78], o: { w: 1.4 } },
    { p: 'in_stool', at: [1.9, 0, 0.05], o: { kind: 'wood', skin: 'tomato' } },
    { p: 'in_stool', at: [0.95, 0, 1.0], o: { kind: 'wood', skin: 'sunflower' } },
    { p: 'in_stool', at: [1.9, 0, 1.95], o: { kind: 'wood', skin: 'teal' } },
    { p: 'in_r013_4_bed', wall: ['left', 2.95, 0.42], o: { quilt: 'tomato' } },
    { p: 'in_r013_4_piano', wall: ['left', -0.75, 0.72], o: { skin: 'navy' } },
    { p: 'in_r013_4_hoist', at: [-0.45, 0, 0.75], deg: 14 },
    { p: 'in_r013_4_bicycle', wall: ['right', -0.3, 2.4] },
    {
      p: 'in_bed',
      wall: ['right', 1.1],
      o: { w: 1.4, l: 1.8, pattern: 'stripes', quilt: 'denim', head: 'round' },
    },
    { nook: 'bed', wall: ['back', 1.65] },
    { nook: 'fond', at: [0.3, 0, -0.4], deg: 0 },
    { p: 'in_rug', at: [0.25, 0, -0.35], o: { w: 1.2, d: 2.4, kind: 'border', a: 'tomato', b: 'cream2' } },
    { p: 'in_r013_4_tulips', at: [-2.05, 0, 1.05], deg: 90 },
    { p: 'in_r013_4_tiles', wall: ['back', 1.72, 2.15] },
    { p: 'in_pendant', at: [1.5, 0, 1.0], o: { kind: 'teacup', drop: 0.75, skin: 'denim', power: 1.4 } },
    { p: 'in_floor_lamp', at: [-2.1, 0, -0.3], o: { kind: 'globe', skin: 'tomato' } },
    { p: 'in_doormat', at: [1.3, 0, -3.65] },
    { nook: 'pet', at: [-1.25, 0.02, 0.7], deg: 20 },
    { nook: 'two', at: [0.24, 0, -2.14] },
  ],
};
export default room;

import { steam } from '../../../kit/shelves/insideHome';
import { count, piece, size } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, board, lathe, p, pipe, soft, v } from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  around,
  asleep,
  bx,
  disc,
  egg,
  eyes,
  facing2,
  flat,
  matt,
  plate,
  ring,
  rod,
  satin,
  shiny,
  SIDES,
  warp,
} from './_shed';

/** The coffee roaster's: we are in the mill's own drawer, and it has been coming down all morning. */

/** A coffee bean, `r` long, lying with its crease up. */
function bean(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  r: number,
  deg = 0,
  c = 'coffee',
  tip = 0,
): void {
  m.at({ at: [x, y, z], deg, tip }, () => {
    m.part(c, (t) => egg(t, 0, 0, 0, r, r * 0.5, r * 0.68, 12, 7), { gloss: 0.7 });
    m.part('cocoa', (t) =>
      pipe(
        t,
        bend([-r * 0.92, r * 0.18, 0], [0, r * 0.74, r * 0.24], [r * 0.92, r * 0.18, 0], 7).map(
          ([a, b, e], i) => v(a, b, e + (i % 2 ? 0.03 : -0.03) * r),
        ),
        r * 0.05,
        5,
      ),
    );
  });
}

/** A drift of coffee: brown snow, blown up against whatever is there. */
export const drift = piece({
  id: 'in_i002_3_drift',
  name: 'Brown snow',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 2.4, 0.6, 5, 0.1),
    d: size('Depth', 1.4, 0.5, 3, 0.1),
    h: size('Height', 0.5, 0.1, 1.4, 0.05),
    seed: count('Whose', 1, 1, 9),
    beans: count('Beans on it', 3, 0, 8),
  },
  build(o, m) {
    m.part(
      'coffee',
      (t) => {
        egg(t, 0, 0, 0, o.w * 0.42, o.h, o.d * 0.42, 14, 8);
        egg(t, o.w * 0.27, 0, o.d * 0.05, o.w * 0.24, o.h * 0.62, o.d * 0.36, 11, 6);
        egg(t, -o.w * 0.28, 0, -o.d * 0.03, o.w * 0.24, o.h * 0.5, o.d * 0.34, 11, 6);
      },
      matt,
    );
    m.part('coffee+', (t) => egg(t, -0.02, o.h * 0.12, 0.02, o.w * 0.3, o.h * 0.93, o.d * 0.28, 12, 7), matt);
    for (let i = 0; i < o.beans; i++) {
      const [x, z] = [(speck(i, o.seed) - 0.5) * o.w * 0.85, -o.d * (0.18 + speck(i, o.seed + 2) * 0.25)];
      bean(
        m,
        x,
        0.07 + o.h * 0.28 * speck(i, o.seed + 5),
        z,
        0.13,
        speck(i, 4) * 180,
        i % 2 ? 'toast' : 'choc',
        20,
      );
    }
    m.solid(-o.w * 0.36, o.w * 0.36, -o.d * 0.3, o.d * 0.3, o.h * 0.9);
  },
});

/** The handle, and what it does. */
export const mill = piece({
  id: 'in_i002_3_mill',
  name: 'Handle of the mill',
  shelf: 'work',
  zero: 'wall',
  params: {
    w: size('How wide it rains', 3.4, 1, 6, 0.1),
    h: size('From how high', 3.3, 2, 5, 0.1),
    away: size('The handle is off by', 2.6, 0, 5, 0.1),
  },
  build(o, m) {
    // The slot under the grinder, all teeth.
    m.part(
      'tomato',
      (t) => {
        soft(t, -o.w / 2 - 0.2, o.w / 2 + 0.2, o.h - 0.42, o.h, -0.55, 0, 0.05);
        soft(t, -o.w / 2 - 0.05, o.w / 2 + 0.05, o.h - 0.6, o.h - 0.38, -0.44, 0, 0.04);
      },
      { gloss: 0.8 },
    );
    m.part(
      'brass',
      (t) => {
        const n = Math.round(o.w / 0.28);
        for (let i = 0; i < n; i++)
          board(
            t,
            [
              p(-o.w / 2 + (i * o.w) / n, o.h - 0.58),
              p(-o.w / 2 + ((i + 1) * o.w) / n, o.h - 0.58),
              p(-o.w / 2 + ((i + 0.5) * o.w) / n, o.h - 0.8),
            ],
            -0.4,
            0.3,
            0.01,
          );
        soft(t, -o.w / 2 - 0.22, o.w / 2 + 0.22, o.h - 0.07, o.h + 0.02, -0.58, 0, 0.02);
      },
      shiny,
    );
    m.toy(
      {
        name: 'handle',
        kind: 'once',
        secs: 4.5,
        sound: 'belt',
        says: [
          'Cruncha cruncha cruncha.',
          'Umbrellas up!',
          'Outlook: brown, with a chance of breakfast.',
          'One more turn. No! That was one too many.',
        ],
      },
      () => {
        m.at({ at: [-o.away, 1.55, 0] }, () => {
          m.part('brass', (t) => plate(t, 0, 0, 0, 0.34, 0.1, 18), shiny);
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.9 }, () => {
            m.part(
              'iron',
              (t) => pipe(t, [v(0, 0, -0.1), v(0, 0, -0.24), v(0.62, 0.32, -0.28)], [0.09, 0.08, 0.055], 8),
              satin,
            );
            m.part(
              'tomato',
              (t) => {
                rod(t, v(0.62, 0.32, -0.28), v(0.62, 0.32, -0.46), 0.045, 7);
                ball(t, 0.62, 0.32, -0.56, 0.15, 1, 12, 7);
              },
              shiny,
            );
          });
        });
        appears(m, [0, o.h - 0.6, -0.3], () => {
          for (let i = 0; i < 20; i++) {
            const x = (speck(i, 2) - 0.5) * o.w;
            m.move(
              {
                k: 'ride',
                way: [0, 0.4 - o.h, -0.35 - speck(i, 7) * 0.5],
                every: 0.9 + speck(i, 9) * 0.3,
                phase: speck(i, 5),
              },
              () =>
                m.part(
                  i % 3 ? 'coffee' : 'toast',
                  (t) => egg(t, x, o.h - 0.62, -0.2, 0.11, 0.07, 0.08, 7, 4),
                  { gloss: 0.7 },
                ),
            );
          }
        });
      },
    );
  },
});

/** A snowman, in the local snow. */
export const man = piece({
  id: 'in_i002_3_man',
  name: 'Coffeeman',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'coffee',
      (t) => {
        egg(t, 0, 0.36, 0, 0.5, 0.42, 0.48, 14, 8);
        ball(t, 0, 0.92, 0, 0.35, 0.94, 13, 8);
        ball(t, 0, 1.38, 0, 0.26, 0.96, 13, 8);
        egg(t, 0, 0, 0, 0.72, 0.12, 0.66, 14, 4);
      },
      matt,
    );
    m.part('snow', (t) => {
      for (const y of [0.78, 0.94, 1.1]) bx(t, 0, y - 0.04, y > 1 ? -0.3 : -0.355, 0.085, 0.085, 0.06, 0.015);
    });
    m.part(
      'ink',
      (t) => {
        for (const s of SIDES) ball(t, s * 0.09, 1.44, -0.235, 0.034, 1.1, 7, 4);
      },
      shiny,
    );
    m.part('crust', (t) => pipe(t, [v(0, 1.36, -0.24), v(0.02, 1.34, -0.5)], [0.045, 0.03], 7), satin);
    m.part('cream', (t) =>
      pipe(t, bend([-0.1, 1.29, -0.225], [0, 1.22, -0.27], [0.1, 1.29, -0.225], 5), 0.016, 4),
    );
    // Teaspoons for arms, and a cup for best.
    m.part(
      'chrome',
      (t) => {
        for (const s of SIDES) {
          rod(t, v(s * 0.3, 1.0, 0), v(s * 0.72, 1.28, -0.05), 0.022, 5);
          egg(t, s * 0.8, 1.34, -0.06, 0.1, 0.075, 0.03, 8, 4);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'coffeeman',
        kind: 'once',
        secs: 2.6,
        sound: 'pop',
        says: [
          'He doesn’t melt. He dissolves. He tries not to think about it.',
          'Two sugars down the front. Very smart.',
          'Good morning! Always. All day.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.22, 0], every: 0.65 }, () => {
          m.part(
            'lagoon',
            (t) => {
              lathe(t, [p(0.3, 1.52), p(0.3, 1.6), p(0.17, 1.86), p(0, 1.88)], 16);
              pipe(t, bend([0.27, 1.6, 0], [0.52, 1.66, 0], [0.22, 1.79, 0], 6), 0.03, 6);
            },
            shiny,
          );
          m.part('snow', (t) => lathe(t, [p(0.303, 1.545), p(0.308, 1.56), p(0.296, 1.61)], 16), shiny);
        });
      },
    );
  },
});

/** A tortoise who had one sip. */
export const tortoise = piece({
  id: 'in_i002_3_tortoise',
  name: 'Tortoise who had a sip',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How far round', 1.2, 0.4, 2.4, 0.05) },
  build(o, m) {
    m.part('coffee-', (t) => ring(t, 0, 0.006, 0, o.r - 0.17, o.r + 0.17, 30), flat);
    m.toy(
      {
        name: 'tortoise',
        kind: 'once',
        secs: 4,
        sound: 'whee',
        says: [
          'He had one sip.',
          'Neeeeeeoooooow.',
          'Third lap. He’s waving at himself.',
          'It used to take him till Thursday.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.85 }, () =>
          m.at({ at: [0, 0, -o.r], deg: 90 }, () => {
            m.part('leaf', (t) => egg(t, 0, 0.27, 0, 0.27, 0.21, 0.33, 12, 7), satin);
            m.part(
              'honey',
              (t) => {
                egg(t, 0, 0.2, 0, 0.29, 0.07, 0.35, 12, 4);
                for (const [x, z] of [
                  [0, 0],
                  [0.14, 0.13],
                  [-0.14, 0.13],
                  [0.14, -0.13],
                  [-0.14, -0.13],
                ] as const)
                  egg(t, x, 0.42 - (x ? 0.06 : -0.035), z, 0.06, 0.03, 0.07, 6, 4);
              },
              satin,
            );
            m.part('meadow', (t) => {
              pipe(t, [v(0, 0.22, -0.28), v(0, 0.36, -0.42)], [0.08, 0.075], 7);
              ball(t, 0, 0.43, -0.46, 0.125, 0.95, 11, 7);
              egg(t, 0, 0.18, 0.38, 0.03, 0.03, 0.09, 6, 4);
            });
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.18, 0], by: 0.5, every: 0.18 }, () =>
              m.part('meadow', (t) => {
                for (const s of SIDES)
                  for (const z of SIDES)
                    pipe(t, [v(s * 0.2, 0.18, z * 0.2), v(s * 0.24, 0.02, z * 0.24)], [0.065, 0.07], 6);
              }),
            );
            eyes(m, 0, 0.47, -0.55, 0.06, 0.05);
            m.part('tomato', (t) => {
              lathe(t, [p(0.125, 0.47), p(0.133, 0.5), p(0.122, 0.53)], 12, 0, -0.46);
              facing2(t, [v(0, 0.52, -0.34), v(0, 0.47, -0.34), v(0.02, 0.42, -0.12), v(0.02, 0.5, -0.1)]);
            });
          }),
        ),
    );
  },
});

/** The house cup. Somebody is in it. */
export const bath = piece({
  id: 'in_i002_3_bath',
  name: 'House cup, taken',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.95, 0.5, 1.4, 0.05) },
  build(o, m) {
    m.at({ scale: o.r / 0.95 }, () => {
      m.part(
        'snow',
        (t) => lathe(t, [p(0, 0.02), p(0.7, 0.02), p(1.25, 0.12), p(1.28, 0.17), p(0.7, 0.1), p(0, 0.1)], 24),
        shiny,
      );
      m.part(
        'lagoon',
        (t) => {
          lathe(
            t,
            [p(0, 0.08), p(0.45, 0.08), p(0.72, 0.3), p(0.93, 0.95), p(0.87, 0.97), p(0.82, 0.8), p(0, 0.78)],
            24,
          );
          pipe(t, bend([0.82, 0.78, 0], [1.42, 0.86, 0], [0.7, 0.34, 0], 8), 0.075, 8);
        },
        shiny,
      );
      m.part(
        'sunflower',
        (t) =>
          around(8, (c, s, i) => {
            if (s < 0.4) ball(t, c * 0.81, 0.55 + (i % 2) * 0.05, s * 0.81, 0.075, 1, 7, 4);
          }),
        satin,
      );
      m.part('crema', (t) => disc(t, 0, 0.86, 0, 0.88, 24), satin);
      m.part(
        'snow',
        (t) =>
          around(10, (c, s, i) => egg(t, c * 0.68, 0.87, s * 0.68, 0.17 + (i % 3) * 0.04, 0.09, 0.16, 8, 4)),
        matt,
      );
      m.toy(
        {
          name: 'house cup',
          kind: 'once',
          secs: 3.2,
          sound: 'bubbles',
          says: [
            'Do you mind? It’s occupied.',
            'Extra shot, extra bubbles.',
            'He went in for a quick one in 1987.',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 1.3 }, () => {
            // A hippo, enormously content.
            m.part(
              'mauve',
              (t) => {
                egg(t, 0, 0.98, 0.1, 0.42, 0.34, 0.4, 13, 7);
                egg(t, 0, 1.4, -0.08, 0.27, 0.23, 0.26, 12, 7);
                egg(t, 0, 1.3, -0.32, 0.25, 0.17, 0.2, 12, 7);
                for (const s of SIDES) {
                  ball(t, s * 0.18, 1.6, -0.02, 0.06, 1, 7, 4);
                  egg(t, s * 0.62, 1.0, -0.12, 0.13, 0.09, 0.12, 8, 5);
                }
              },
              { gloss: 0.5 },
            );
            m.at({ at: [0, 1.46, -0.31] }, () => asleep(m, 0, 0, 0.11, 0.05));
            m.part('plum', (t) => {
              for (const s of SIDES) ball(t, s * 0.09, 1.39, -0.49, 0.028, 0.8, 6, 3);
            });
            m.part('snow', (t) => {
              for (const s of SIDES) bx(t, s * 0.08, 1.12, -0.49, 0.055, 0.075, 0.04, 0.015);
            });
            m.part(
              'sunflower',
              (t) => {
                egg(t, 0.02, 1.67, -0.05, 0.2, 0.11, 0.2, 10, 5);
                around(4, (c, s) => egg(t, c * 0.14, 1.72, -0.05 + s * 0.14, 0.05, 0.05, 0.05, 6, 4));
              },
              { gloss: 0.8 },
            );
          });
          appears(m, [0, 0.95, 0], () => steam(m, 0.5, 1, -0.4, 4, 'snow', 2.4));
        },
      );
      steam(m, -0.45, 0.95, -0.2, 2, 'snow', 1.8);
    });
    m.solidRound(0, 0, 1.15 * (o.r / 0.95), 1.2);
  },
});

/** Beans to climb on: they came down before the grinder was sharpened. */
export const climb = piece({
  id: 'in_i002_3_climb',
  name: 'Beans to sit on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    bean(m, 0, 0.27, 0, 0.62, 18, 'toast');
    m.solidRound(0, 0, 0.5, 0.52);
    m.place([0.08, 0.52, -0.1], 'rest', 'sit', 10);
    bean(m, 1.0, 0.17, -0.35, 0.4, -40, 'coffee', 12);
    m.solidRound(1.0, -0.35, 0.32, 0.34);
    m.toy(
      {
        name: 'wobbly bean',
        kind: 'once',
        secs: 1.4,
        sound: 'thump',
        tread: true,
        says: ['That one’s a wobbler.', 'It’s decaf. No, it isn’t.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.95, 0, -0.4], by: 0.16, every: 0.5 }, () =>
          bean(m, -0.95, 0.15, -0.4, 0.34, 60, 'toast'),
        ),
    );
  },
});

/** A sledge that was a teaspoon. */
export const sledge = piece({
  id: 'in_i002_3_sledge',
  name: 'Teaspoon sledge',
  shelf: 'fun',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'teaspoon',
        kind: 'once',
        secs: 2.4,
        sound: 'slide',
        says: [
          'Down the big one! Mind the sugar!',
          'Best spoon in the drawer. It’s the only one that steers.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0, -0.55], time: 0.5 }, () => {
          m.part(
            'chrome',
            (t) => {
              warp(
                t,
                (q) => egg(q, 0, 0, 0, 0.36, 0.17, 0.52, 14, 6),
                (x, y, z) => v(x, y > 0 ? y * -0.35 + 0.17 : y + 0.17, z),
              );
              pipe(
                t,
                [v(0, 0.16, 0.45), v(0, 0.34, 0.75), v(0, 0.3, 1.3), v(0, 0.36, 1.55)],
                [0.055, 0.04, 0.05, 0.075],
                7,
              );
            },
            shiny,
          );
          m.part('tomato', (t) => egg(t, 0, 0.16, 0.08, 0.24, 0.07, 0.24, 10, 5), matt);
          m.part('sunflower', (t) =>
            pipe(t, bend([-0.24, 0.2, -0.38], [0, 0.55, -0.75], [0.24, 0.2, -0.38], 6), 0.016, 4),
          );
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I002-3',
  name: 'Coffee roaster',
  w: 10.2,
  d: 6.4,
  h: 3.5,
  floor: 'boards',
  paper: 'planks',
  dim: 0.12,
  paint: {
    floor: 'crema',
    floor2: 'crust',
    wall: 'larch',
    wall2: 'larch',
    trim: 'lagoon',
    wood: 'walnut',
    one: 'lagoon',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'Morning! Morning! Is it? Morning!',
    'I’ve had nine. I can hear colours.',
    'We don’t sweep it. We ski it.',
    'Shut the drawer, there’s a draught.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.4, w: 1.4, h: 2.4, c: 'navy' },
    { kind: 'window', wall: 'front', along: -2.6, w: 1.8, h: 1.4, up: 1.1 },
    { kind: 'window', wall: 'left', along: 0.1, w: 1.7, h: 1.7, up: 1.15, top: 'round', c: 'brass' },
    { kind: 'window', wall: 'right', along: 0.2, w: 1.5, h: 1.4, up: 1.1, c: 'lagoon' },
  ],
  pieces: [
    { p: 'in_i002_3_mill', wall: ['back', 0.35], o: { w: 3.6, h: 3.45, away: 2.75 } },
    { p: 'in_i002_3_drift', at: [-0.3, 0, 2.45], o: { w: 5, d: 1.6, h: 0.95, seed: 2, beans: 5 } },
    { p: 'in_i002_3_bath', at: [3.45, 0, 1.35], o: { r: 0.98 } },
    { p: 'in_i002_3_man', at: [-0.35, 0, -0.2], deg: -8 },
    { p: 'in_i002_3_tortoise', at: [-0.35, 0, -0.2], o: { r: 1.25 } },
    { p: 'in_i002_3_climb', at: [3.05, 0, -1.3], deg: 20 },
    { p: 'in_i002_3_sledge', at: [-3.0, 0, 1.1], deg: -26 },
    { p: 'in_counter', wall: ['right', 0.75], o: { w: 1.8, skin: 'lagoon', has: 'plain', on: false } },
    { p: 'in_coffee_machine', at: [-4.75, 0.88, -0.75], deg: -90, o: { skin: 'tomato' } },
    { p: 'in_pallet', at: [-4.2, 0, -2.45], deg: 14, o: { n: 5, shape: 'sacks', skin: 'straw' } },
    { p: 'in_i002_3_drift', at: [4.35, 0, -2.45], o: { w: 1.6, d: 1.1, h: 0.3, seed: 5, beans: 2 } },
    { p: 'in_pendant', at: [-2.6, 0, -0.9], o: { kind: 'teacup', skin: 'sunflower', drop: 1.0 } },
    { p: 'in_pendant', at: [1.7, 0, 0.5], o: { kind: 'teacup', skin: 'tomato', drop: 0.95 } },
    { p: 'in_doormat', at: [1.4, 0, -2.8], o: { w: 1.2 } },
  ],
};
export default room;

import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  drum,
  facing,
  heart,
  hoop,
  lathe,
  pipe,
  p,
  soft,
  v,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { steam, boots, flowersOn } from '../../../kit/shelves/insideHome';
import { shiny, flat, rope, cloth } from './_small';

/** The table. It was built where it stands, and the house was put round it afterwards. */
export const table_ = piece({
  id: 'in_r012_table',
  name: 'Very long table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 5, 3, 7, 0.1) },
  build(o, m) {
    const [w, y, d] = [o.w / 2, 0.74, 0.55];
    m.solid(-w + 0.1, w - 0.1, -d + 0.1, d - 0.1, y);
    m.part(
      'oak',
      (t) => {
        for (let i = 0; i < 5; i++)
          soft(t, -w, w, y - 0.07, y, -d + i * 0.22 + 0.004, -d + (i + 1) * 0.22 - 0.004, 0.012);
        soft(t, -w + 0.12, w - 0.12, y - 0.18, y - 0.07, -d + 0.1, d - 0.1, 0.015);
      },
      { gloss: 0.4 },
    );
    m.part(
      'snow',
      (t) => {
        for (const x of [-w + 0.3, 0, w - 0.3])
          for (const z of [-0.38, 0.38])
            lathe(
              t,
              [
                p(0, 0),
                p(0.055, 0),
                p(0.075, 0.1),
                p(0.05, 0.16),
                p(0.085, 0.34),
                p(0.05, 0.5),
                p(0.07, 0.6),
                p(0, 0.6),
              ],
              9,
              x,
              z,
            );
      },
      { gloss: 0.5 },
    );
    m.part('one', (t) => soft(t, -w - 0.01, w + 0.01, y, y + 0.012, -0.17, 0.17, 0.005), { gloss: 0 });
    m.part(
      'cream2',
      (t) => {
        for (const s of [-1, 1]) box(t, -w, w, y + 0.012, y + 0.015, s * 0.13 - 0.012, s * 0.13 + 0.012);
      },
      flat,
    );
    // A pie at each end: there was an argument, once, about the middle.
    for (const s of [-1, 1])
      m.toy(
        {
          name: s < 0 ? 'blackberry pie' : 'pumpkin pie',
          on: true,
          sound: 'bubbles',
          says:
            s < 0
              ? ['Blackberry. This end’s.', 'Hands off until the bell.']
              : ['Pumpkin. That end’s.', 'There’s cream. The goat had the cream.'],
        },
        () => {
          const x = s * (w - 0.42);
          m.part(
            'powder',
            (t) => lathe(t, [p(0, y + 0.02), p(0.17, y + 0.02), p(0.25, y + 0.1), p(0.27, y + 0.1)], 18, x),
            shiny,
          );
          m.part(s < 0 ? 'wine' : 'marigold', (t) => drum(t, x, 0, y + 0.03, y + 0.105, 0.225, 18, 0.01), {
            gloss: 0.8,
          });
          m.part(
            'bread',
            (t) => {
              hoop(t, x, y + 0.11, 0, 0.23, 0.035, 18, 6);
              for (const k of [-0.13, -0.045, 0.045, 0.13]) {
                const l = Math.sqrt(0.0484 - k * k);
                soft(t, x + k - 0.018, x + k + 0.018, y + 0.1, y + 0.125, -l, l, 0.008);
                soft(t, x - l, x + l, y + 0.108, y + 0.132, k - 0.018, k + 0.018, 0.008);
              }
            },
            { gloss: 0.5 },
          );
          steam(m, x, y + 0.14, 0, 3, 'snow', 1.5);
        },
      );
    // Milk, bread, and flowers out of the ditch.
    m.at({ at: [0, y + 0.012, 0] }, () => flowersOn(m, 'two', 1.35));
    m.at({ at: [-0.75, y + 0.01, 0.05], deg: 30, scale: 1.7 }, () => good(m, 'bread', 1));
    m.part(
      'snow',
      (t) => {
        lathe(
          t,
          [
            p(0, y + 0.01),
            p(0.08, y + 0.01),
            p(0.11, y + 0.1),
            p(0.065, y + 0.24),
            p(0.085, y + 0.31),
            p(0.07, y + 0.31),
            p(0, y + 0.2),
          ],
          14,
          0.8,
          0,
        );
        pipe(t, bend([0.88, y + 0.25, 0], [1.06, y + 0.22, 0], [0.9, y + 0.07, 0], 6), 0.014, 5);
      },
      shiny,
    );
    m.part('lagoon', (t) => hoop(t, 0.8, y + 0.1, 0, 0.108, 0.01, 14, 4), shiny);
    const n = 5;
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        const x = -w + 0.95 + (i * (o.w - 1.9)) / (n - 1);
        m.part(
          (i + s) % 2 ? 'snow' : 'powder',
          (t) => drum(t, x, s * 0.36, y, y + 0.018, 0.09, 12, 0.008, 0.125),
          shiny,
        );
        if ((i * 2 + s) % 3)
          m.part(
            ['tomato', 'teal', 'sunflower', 'plum'][(i * 2 + s + 4) % 4]!,
            (t) =>
              lathe(
                t,
                [
                  p(0, y + 0.004),
                  p(0.032, y + 0.004),
                  p(0.038, y + 0.1),
                  p(0.032, y + 0.1),
                  p(0.028, y + 0.02),
                  p(0, y + 0.02),
                ],
                9,
                x + 0.2,
                s * 0.27,
              ),
            shiny,
          );
      }
  },
});

/** The iron triangle by the stove. When it goes, everybody in two fields hears it, and so does the goat. */
export const triangle = piece({
  id: 'in_r012_triangle',
  name: 'Dinner triangle',
  shelf: 'fun',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 1.1, 0.4, 2, 0.05) },
  build(o, m) {
    const y = -o.drop;
    rope(m, [v(0, 0, 0), v(0, y, 0)], 'larch', 0.013);
    m.toy(
      {
        name: 'dinner triangle',
        kind: 'once',
        secs: 2.6,
        sound: 'bell',
        says: [
          'DINNER!',
          'Ting-a-ling-a-ling. Wash your hands.',
          'Twelve people and a goat are on their way.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, y, 0], by: 0.16, every: 0.7 }, () =>
          m.part(
            'iron',
            (t) =>
              pipe(
                t,
                [
                  v(0.09, y - 0.44, 0),
                  v(0.29, y - 0.44, 0),
                  v(0.02, y, 0),
                  v(-0.29, y - 0.44, 0),
                  v(0.02, y - 0.44, 0),
                ],
                0.022,
                7,
              ),
            shiny,
          ),
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.4, y - 0.05, 0], by: 0.5, every: 0.22 }, () => {
          m.part('steel', (t) => pipe(t, [v(0.4, y - 0.05, 0.02), v(0.3, y - 0.36, 0.02)], 0.013, 5), shiny);
          m.part('tomato', (t) => ball(t, 0.4, y - 0.04, 0.02, 0.03, 1, 7, 4));
        });
      },
    );
  },
});

/** Boots by the door, largest to smallest: Grandfather, everybody, and the doll. */
export const bootRow = piece({
  id: 'in_r012_boots',
  name: 'Boots in every size',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: {},
  build(_o, m) {
    const cs = ['moss', 'navy', 'tomato', 'plum', 'sunflower', 'teal', 'coral', 'lagoon', 'poppy'];
    let x = -1.05;
    let size_ = 1.75;
    m.part('larch', (t) => soft(t, -1.15, 1.0, 0, 0.05, -0.42, -0.03, 0.015), { gloss: 0.2 });
    cs.forEach((c, i) => {
      const s = size_;
      size_ *= 0.8;
      x += s * 0.115;
      m.at({ at: [x, 0.05, -0.2], scale: s, deg: i === 4 ? 14 : 0 }, () =>
        boots(m, 0, 0, c, i % 2 ? 'snow' : 'crema'),
      );
      x += s * 0.125;
    });
    m.solid(-1.15, 1, -0.42, 0, 0.4);
  },
});

/** She has a perfectly good shed. */
export const goat = piece({
  id: 'in_r012_goat',
  name: 'Goat',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('linen'), eats: skin('one', 'What it is eating') },
  build(o, m) {
    m.solid(-0.2, 0.2, -0.35, 0.5, 0.9);
    m.toy(
      {
        name: 'goat',
        kind: 'once',
        secs: 3.4,
        sound: 'woof',
        says: [
          'Meh.',
          'The goat is not supposed to be in. The goat knows.',
          'That was the good tablecloth.',
          'Meh-eh-eh.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            ball(t, 0, 0.62, 0.12, 0.24, 1.0, 12, 7);
            ball(t, 0, 0.62, 0.34, 0.225, 1.0, 12, 7);
            for (const s of [-1, 1])
              for (const z of [-0.0, 0.42])
                pipe(
                  t,
                  [v(s * 0.12, 0.5, z), v(s * 0.125, 0.28, z + 0.01), v(s * 0.12, 0.06, z)],
                  [0.07, 0.045, 0.04],
                  7,
                );
            pipe(
              t,
              bend([0, 0.7, 0], [0, 0.82, -0.2], [0, 1.02, -0.24], 5),
              [0.15, 0.13, 0.11, 0.1, 0.09],
              9,
            );
            pipe(t, [v(0, 0.76, 0.5), v(0, 0.92, 0.6)], [0.05, 0.015], 6);
          },
          { gloss: 0.1 },
        );
        m.part(
          'coal',
          (t) => {
            for (const s of [-1, 1])
              for (const z of [0.0, 0.42]) drum(t, s * 0.12, z, 0, 0.09, 0.048, 8, 0.01);
          },
          { gloss: 0.6 },
        );
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.0, -0.22], by: 0.13, every: 0.42 }, () => {
          m.part(
            o.skin,
            (t) => {
              pipe(t, [v(0, 1.1, -0.2), v(0, 1.05, -0.36), v(0, 0.98, -0.5)], [0.12, 0.1, 0.075], 9);
              ball(t, 0, 1.11, -0.2, 0.12, 1, 10, 6);
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(s * 0.1, 1.12, -0.18), v(s * 0.22, 1.09, -0.17), v(s * 0.29, 1.03, -0.18)],
                  [0.03, 0.045, 0.012],
                  6,
                );
              pipe(t, [v(0, 0.94, -0.44), v(0, 0.78, -0.45)], [0.045, 0.005], 6);
            },
            { gloss: 0.1 },
          );
          m.part(
            'crema',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend([s * 0.05, 1.2, -0.18], [s * 0.08, 1.4, -0.14], [s * 0.13, 1.42, 0.04], 5),
                  [0.035, 0.03, 0.024, 0.018, 0.012, 0.006],
                  6,
                );
            },
            { gloss: 0.7 },
          );
          m.part(
            'sunflower',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.095, 1.12, -0.29, 0.028, 1, 8, 4);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) {
                box(t, s * 0.118 - 0.006, s * 0.118 + 0.006, 1.112, 1.128, -0.312, -0.282);
                ball(t, s * 0.03, 1.0, -0.565, 0.011, 1, 5, 3);
              }
            },
            flat,
          );
          // A corner of something that was on the table.
          m.part(
            o.eats,
            (t) =>
              cloth(t, [
                [v(-0.09, 0.95, -0.53), v(0.07, 0.95, -0.54)],
                [v(-0.14, 0.82, -0.58), v(0.1, 0.8, -0.56)],
                [v(-0.1, 0.66, -0.55), v(0.15, 0.7, -0.57)],
              ]),
            { gloss: 0 },
          );
        });
        m.part('tomato', (t) => hoop(t, 0, 0.9, -0.215, 0.115, 0.022, 14, 5), { gloss: 0.4 });
        m.part('brass', (t) => lathe(t, [p(0.045, 0.75), p(0.035, 0.82), p(0, 0.84)], 9, 0, -0.35), shiny);
      },
    );
  },
});

/** The range: black, warm, and as wide as a cow. */
export const range = piece({
  id: 'in_r012_range',
  name: 'Big range',
  shelf: 'kitchen',
  zero: 'back',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.95, 0.95, 0.08, 0.86, -0.66, -0.02, 0.03);
        soft(t, -0.8, 0.8, 1.72, 1.86, -0.6, 0, 0.03);
        facing(
          t,
          [v(-0.8, 1.86, -0.58), v(0.8, 1.86, -0.58), v(0.3, 2.35, -0.3), v(-0.3, 2.35, -0.3)],
          [0, 1, -1],
        );
        facing(t, [v(0.8, 1.86, -0.58), v(0.8, 1.86, 0), v(0.3, 2.35, 0), v(0.3, 2.35, -0.3)], [1, 1, 0]);
        facing(
          t,
          [v(-0.8, 1.86, -0.58), v(-0.8, 1.86, 0), v(-0.3, 2.35, 0), v(-0.3, 2.35, -0.3)],
          [-1, 1, 0],
        );
        box(t, -0.3, 0.3, 2.35, m.high, -0.3, 0, ['z+', 'y-']);
      },
      { gloss: 0.8 },
    );
    m.part(
      'ink',
      (t) => {
        soft(t, -0.98, 0.98, 0.86, 0.92, -0.69, 0, 0.015);
        box(t, -0.9, 0.9, 0, 0.09, -0.6, -0.02);
        for (const x of [-0.5, 0, 0.5]) drum(t, x, -0.36, 0.92, 0.935, 0.17, 16, 0.005);
      },
      { gloss: 0.8 },
    );
    m.part(
      'brass',
      (t) => {
        pipe(t, [v(-0.95, 0.8, -0.74), v(0.95, 0.8, -0.74)], 0.02, 6);
        pipe(t, [v(-0.74, 1.66, -0.56), v(0.74, 1.66, -0.56)], 0.014, 5);
        for (const x of [-0.6, 0.1]) soft(t, x - 0.02, x + 0.24, 0.6, 0.63, -0.71, -0.66, 0.01);
      },
      shiny,
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (const [a, b] of [
          [-0.88, -0.16],
          [-0.1, 0.42],
        ] as const)
          soft(t, a, b, 0.16, 0.72, -0.685, -0.64, 0.03);
      },
      { gloss: 0.8 },
    );
    m.toy(
      {
        name: 'range',
        on: true,
        sound: 'fire',
        says: ['Lit in 1911. Nobody has dared since.', 'Three pots of soup, all leek.'],
      },
      () => {
        m.part(
          'flame',
          (t) => {
            for (let i = 0; i < 4; i++)
              soft(t, 0.54, 0.86, 0.2 + i * 0.11, 0.27 + i * 0.11, -0.672, -0.662, 0.008);
          },
          { glow: 1, casts: false },
        );
        m.lamp([0.7, 0.4, -1.1], 'flame', 0.8, 3);
        for (const [x, c, s] of [
          [-0.5, 'tomato', 0.17],
          [0, 'snow', 0.14],
          [0.5, 'copper', 0.19],
        ] as const) {
          m.part(
            c,
            (t) => {
              lathe(
                t,
                [p(0, 0.94), p(s, 0.94), p(s * 1.04, 0.96), p(s, 1.16), p(s * 0.8, 1.21), p(0, 1.23)],
                14,
                x,
                -0.36,
              );
              pipe(t, [v(x - s * 1.25, 1.1, -0.36), v(x + s * 1.25, 1.1, -0.36)], 0.02, 5);
            },
            shiny,
          );
          m.move({ k: 'bob', way: [0, 0.03, 0], every: 0.4 + s }, () =>
            m.part('ink', (t) => ball(t, x, 1.25, -0.36, 0.026, 1, 7, 4), shiny),
          );
          steam(m, x, 1.24, -0.36, 2, 'snow', 1.2);
        }
      },
    );
    // Ladles.
    m.part(
      'copper',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const x = -0.6 + i * 0.3;
          pipe(t, [v(x, 1.65, -0.56), v(x, 1.4, -0.56)], 0.01, 4);
          drum(t, x, -0.56, 1.3, 1.4, 0.05 + (i % 2) * 0.02, 9, 0.02);
        }
      },
      shiny,
    );
    m.place([-0.3, 0, -1.05], 'cook', 'work', 180);
  },
});

/** A chair for whoever comes thirteenth. */
export const odd = piece({
  id: 'in_r012_seat',
  name: 'Something to sit on',
  shelf: 'seats',
  zero: 'middle',
  params: {
    kind: {
      kind: 'pick',
      name: 'What',
      of: ['churn', 'high chair', 'throne', 'bucket', 'tyre'],
      def: 'churn',
    },
    skin: skin('two'),
  },
  build(o, m) {
    let y = 0.5;
    if (o.kind === 'churn') {
      m.part(
        'steel',
        (t) => lathe(t, [p(0, 0), p(0.18, 0), p(0.18, 0.3), p(0.12, 0.38), p(0.14, 0.44), p(0, 0.44)], 14),
        shiny,
      );
      m.part(o.skin, (t) => drum(t, 0, 0, 0.43, 0.52, 0.19, 14, 0.035));
    } else if (o.kind === 'bucket') {
      y = 0.44;
      m.part(
        o.skin,
        (t) => {
          lathe(t, [p(0.22, 0), p(0.165, 0.42), p(0, 0.43)], 14);
          hoop(t, 0, 0.02, 0, 0.22, 0.015, 14, 5);
        },
        shiny,
      );
    } else if (o.kind === 'tyre') {
      y = 0.47;
      m.part('coal', (t) => {
        for (const q of [0.1, 0.28]) hoop(t, 0, q, 0, 0.2, 0.095, 16, 7);
      });
      m.part(o.skin, (t) => drum(t, 0, 0, 0.36, 0.46, 0.2, 14, 0.04));
    } else if (o.kind === 'high chair') {
      y = 0.66;
      m.part(
        o.skin,
        (t) => {
          for (const sx of [-1, 1])
            for (const z of [-0.17, 0.17])
              pipe(t, [v(sx * 0.24, 0, z * 1.2), v(sx * 0.17, 0.64, z)], 0.022, 6);
          soft(t, -0.2, 0.2, 0.62, 0.66, -0.2, 0.2, 0.015);
          soft(t, -0.2, 0.2, 0.7, 1.05, 0.17, 0.21, 0.02);
          for (const s of [-1, 1]) soft(t, s * 0.2 - 0.02, s * 0.2 + 0.02, 0.66, 0.84, -0.2, 0.2, 0.015);
          soft(t, -0.18, 0.18, 0.26, 0.29, -0.27, -0.13, 0.01);
        },
        { gloss: 0.5 },
      );
      m.part('snow', (t) => board(t, heart(0.16, 0, 0.89), 0.165, 0.01));
    } else {
      y = 0.56;
      m.part(
        o.skin,
        (t) => {
          soft(t, -0.27, 0.27, 0.2, 0.46, -0.25, 0.25, 0.03);
          soft(t, -0.27, 0.27, 0.46, 1.45, 0.2, 0.28, 0.03);
          for (const s of [-1, 1])
            soft(t, s * 0.26 - 0.045, s * 0.26 + 0.045, 0.44, 0.74, -0.25, 0.25, 0.025);
        },
        { gloss: 0.5 },
      );
      m.part(
        'gold',
        (t) => {
          for (const x of [-0.24, 0, 0.24]) ball(t, x, 1.5 + (x ? 0 : 0.05), 0.24, 0.055, 1, 8, 5);
          for (const sx of [-1, 1]) for (const z of [-0.2, 0.2]) ball(t, sx * 0.22, 0.1, z, 0.1, 1, 8, 5);
        },
        shiny,
      );
      m.part('poppy', (t) => soft(t, -0.21, 0.21, 0.45, 0.56, -0.24, 0.18, 0.04));
    }
    m.place([0, y, 0], 'eat', 'sit');
  },
});

/** The porch-all-round farmhouse: everybody is in the kitchen, and more are coming. */
const room: RoomRecipe = {
  v: 1,
  id: 'R012',
  name: 'Porch-all-round farmhouse',
  w: 9.4,
  d: 6.4,
  h: 3,
  floor: 'check',
  paper: 'dado',
  paint: { floor: 'cream2', floor2: 'sage', wood: 'oak' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.3, h: 2.25, glass: true, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 2.4, w: 1.3, h: 1.5 },
    { kind: 'window', wall: 'front', along: -2.4, w: 1.3, h: 1.5 },
    { kind: 'window', wall: 'left', along: -1.1, w: 1.3, h: 1.5 },
    { kind: 'window', wall: 'left', along: 1.55, w: 1.3, h: 1.5 },
    { kind: 'window', wall: 'back', along: 0, w: 1.3, h: 1.4, up: 1.05 },
    { kind: 'window', wall: 'back', along: 3.3, w: 1.3, h: 1.4, up: 1.05 },
  ],
  pieces: [
    { p: 'in_r012_table', at: [0.7, 0, -0.35] },
    // Along the front of it, then the back, then the ends.
    { p: 'in_chair', at: [2.35, 0, -1.2], deg: 180, o: { skin: 'tomato', seat: 'cream2', back: 'heart' } },
    { p: 'in_r012_seat', at: [1.45, 0, -1.15], deg: 180, o: { kind: 'churn', skin: 'sunflower' } },
    { p: 'in_chair', at: [0.6, 0, -1.2], deg: 180, o: { skin: 'larch', seat: 'two', back: 'round' } },
    { p: 'in_r012_seat', at: [-0.25, 0, -1.15], deg: 180, o: { kind: 'tyre', skin: 'lagoon' } },
    { p: 'in_stool', at: [-1.1, 0, -1.15], deg: 180, o: { skin: 'plum' } },
    { p: 'in_chair', at: [2.3, 0, 0.5], o: { skin: 'snow', seat: 'one', back: 'plain' } },
    { p: 'in_r012_seat', at: [1.45, 0, 0.5], o: { kind: 'high chair', skin: 'teal' } },
    { p: 'in_chair', at: [0.6, 0, 0.5], o: { skin: 'walnut', seat: 'honey', back: 'slats' } },
    { p: 'in_r012_seat', at: [-0.25, 0, 0.45], o: { kind: 'bucket', skin: 'pool' } },
    { p: 'in_chair', at: [-1.1, 0, 0.5], o: { skin: 'sunflower', seat: 'three', back: 'round' } },
    { p: 'in_r012_seat', at: [3.5, 0, -0.35], deg: 90, o: { kind: 'throne', skin: 'plum' } },
    { p: 'in_r012_range', wall: ['back', -1.6], o: { skin: 'one' } },
    { p: 'in_dresser', wall: ['back', 1.6], o: { skin: 'three', w: 1.6 } },
    { p: 'in_counter', wall: ['left', 1.45], o: { w: 1.9, skin: 'two', has: 'sink' } },
    { p: 'in_r012_triangle', at: [-0.95, 0, 1.6], o: { drop: 0.95 } },
    { p: 'in_r012_boots', wall: ['left', -1.75] },
    { p: 'in_r012_goat', at: [-2.25, 0, -0.3], deg: -88 },
    { p: 'in_pendant', at: [1.7, 0, -0.35], o: { kind: 'cone', drop: 1.05, skin: 'one' } },
    { p: 'in_pendant', at: [-0.5, 0, -0.35], o: { kind: 'cone', drop: 1.05, skin: 'one' } },
    { p: 'in_bed', wall: ['back', 3.5], o: { w: 1.5, l: 1.9, pattern: 'patch', head: 'bars' } },
    { nook: 'bed', wall: ['right', 1.95] },
    { nook: 'fond', wall: ['right', -0.35] },
    { p: 'in_doormat', at: [0, 0, -2.75] },
  ],
};
export default room;

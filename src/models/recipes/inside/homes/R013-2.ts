import type { RoomRecipe } from '../../../../inside/recipe';
import { count, piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  hoop,
  lathe,
  pipe,
  p,
  round,
  sin,
  soft,
  star,
  tri,
  v,
  prismY,
  prismX,
} from '../../../../inside/shapes';
import { catSitting, steam, legs, fire } from '../../../kit/shelves/insideHome';
import { shiny, flat, show, disc, curled } from './_small';

/** The cauldron. It is only soup. It has been only soup since about 1700. */
export const cauldron = piece({
  id: 'in_r013_2_cauldron',
  name: 'Cauldron of soup',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { brew: skin('neongreen', 'Soup') },
  build(o, m) {
    m.solidRound(0, 0, 0.62, 1);
    m.part(
      'stone',
      (t) => {
        for (let i = 0; i < 11; i++)
          ball(t, cos(i * 0.571) * 0.62, 0.06, sin(i * 0.571) * 0.62, 0.115, 0.75, 7, 4);
      },
      { gloss: 0.1 },
    );
    m.part(
      'coal',
      (t) => {
        lathe(
          t,
          [
            p(0, 0.3),
            p(0.26, 0.32),
            p(0.47, 0.5),
            p(0.53, 0.72),
            p(0.46, 0.93),
            p(0.52, 1.0),
            p(0.5, 1.03),
            p(0.43, 1.0),
            p(0.43, 0.9),
            p(0, 0.9),
          ],
          18,
        );
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [
              v(cos(i * 2.094 + 0.5) * 0.36, 0.42, sin(i * 2.094 + 0.5) * 0.36),
              v(cos(i * 2.094 + 0.5) * 0.45, 0.1, sin(i * 2.094 + 0.5) * 0.45),
            ],
            0.045,
            6,
          );
        for (const s of [-1, 1])
          pipe(t, bend([s * 0.5, 0.88, -0.09], [s * 0.7, 0.86, 0], [s * 0.5, 0.88, 0.09], 5), 0.025, 5);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'cauldron',
        on: true,
        sound: 'bubbles',
        says: [
          'Leek and potato. And one eye. Of a potato.',
          'It’s been simmering since before the bus.',
          'Stir it the OTHER way, the last guest is a frog.',
        ],
      },
      () => {
        m.part(o.brew, (t) => disc(t, 0, 0.945, 0, 0.44, 18), { glow: 0.55, casts: false, gloss: 1 });
        for (let i = 0; i < 7; i++) {
          const [x, z] = [cos(i * 2.4) * 0.3 * ((i % 3) / 3 + 0.4), sin(i * 2.4) * 0.3 * ((i % 3) / 3 + 0.4)];
          m.move({ k: 'flicker', at: [x, 0.94, z], by: 0.6, rate: 0.8 + i * 0.13 }, () =>
            m.part(`${o.brew}+`, (t) => ball(t, x, 0.95, z, 0.055 + (i % 3) * 0.015, 1, 8, 4), {
              glow: 0.4,
              casts: false,
              gloss: 1,
            }),
          );
        }
        steam(m, 0, 1.0, 0, 4, o.brew, 2.6);
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.22 }, () =>
          m.part(
            'larch',
            (t) => {
              pipe(t, [v(0.18, 0.86, 0), v(0.36, 1.62, 0.02)], 0.024, 6);
              ball(t, 0.37, 1.65, 0.02, 0.04, 1, 7, 4);
            },
            { gloss: 0.3 },
          ),
        );
        m.at({ at: [0, 0.02, 0], scale: 0.95 }, () => fire(m, 0, 0, 0, true, 1.15));
        m.lamp([0, 1.35, -0.2], o.brew, 1.2, 4.5);
      },
    );
  },
});

/** A broom that gets on with it. */
export const broom = piece({
  id: 'in_r013_2_broom',
  name: 'Broom, sweeping',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { l: size('How far it goes', 1.6, 0.6, 4, 0.1) },
  build(o, m) {
    // Where it has been is cleaner than where it hasn't.
    m.part(
      'mauve',
      (t) =>
        prismY(
          t,
          round(20, 0.5).map(([x, z]) => p(x * (o.l / 2 + 0.42) * 2 * 0.98, z * 0.86)),
          0.001,
          0.004,
        ),
      { ...flat, gloss: 0.6 },
    );
    m.toy(
      {
        name: 'broom',
        on: true,
        sound: 'scratch',
        says: [
          'It does the stairs on Thursdays, and Norway on Fridays.',
          'Lift your feet.',
          'It isn’t magic. It’s house-proud.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [o.l / 2, 0, 0], every: 6.4 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.5, 0], by: 0.24, every: 1.28 }, () => {
            m.part(
              'walnut',
              (t) => pipe(t, [v(0.02, 0.34, 0), v(-0.03, 0.95, 0.02), v(0.03, 1.55, 0)], 0.026, 6),
              { gloss: 0.4 },
            );
            m.part(
              'honey',
              (t) => {
                for (let i = 0; i < 11; i++) {
                  const a = i * 0.571;
                  const r = i % 2 ? 1 : 0.6;
                  pipe(
                    t,
                    [
                      v(0.02 + cos(a) * 0.035, 0.42, sin(a) * 0.035),
                      v(cos(a) * 0.09 * r, 0.22, sin(a) * 0.075 * r),
                      v(cos(a) * 0.17 * r, 0.02, sin(a) * 0.12 * r),
                    ],
                    [0.03, 0.035, 0.022],
                    5,
                  );
                }
              },
              { gloss: 0 },
            );
            m.part('tomato', (t) => hoop(t, 0.02, 0.37, 0, 0.055, 0.022, 10, 5));
          }),
        ),
    );
  },
});

/** A tall thing, with a cat on it. There is no tall thing in this house without one. */
export const perch = piece({
  id: 'in_r013_2_cat',
  name: 'Cat on top',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {
    skin: skin('black', 'Fur'),
    pose: { kind: 'pick', name: 'Doing', of: ['watching', 'asleep'], def: 'watching' },
    s: size('How big', 1.35, 0.7, 2.5, 0.05),
  },
  build(o, m) {
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2.6,
        sound: 'meow',
        says: [
          'There are six. There may be seven.',
          'That one is somebody’s aunt.',
          'Mrrp.',
          'She sees you.',
        ],
      },
      () => {
        if (o.pose === 'asleep') curled(m, o.skin, o.s);
        else m.at({ scale: o.s }, () => catSitting(m, o.skin));
      },
    );
    if (o.pose === 'watching')
      m.toy({ name: 'eyes', dusk: true, sound: 'meow', says: ['Blink.'] }, () =>
        show(m, [0, 0.31 * o.s, -0.1 * o.s], () =>
          m.part(
            'neonyellow',
            (t) => {
              for (const s of [-1, 1])
                ball(t, s * 0.034 * o.s, 0.315 * o.s, -0.108 * o.s, 0.017 * o.s, 1, 7, 4);
            },
            { glow: 1, casts: false },
          ),
        ),
      );
  },
});

/** The book, on its stand, open at pancakes; and the pancake. */
export const book = piece({
  id: 'in_r013_2_book',
  name: 'Spell book',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            bend(
              [0, 0.26, 0],
              [cos(i * 2.094 + 0.5) * 0.12, 0.16, sin(i * 2.094 + 0.5) * 0.12],
              [cos(i * 2.094 + 0.5) * 0.27, 0.01, sin(i * 2.094 + 0.5) * 0.27],
              4,
            ),
            0.028,
            6,
          );
        pipe(t, [v(0, 0.24, 0), v(0, 0.98, 0)], [0.035, 0.03], 7);
        ball(t, 0, 0.6, 0, 0.055, 1, 8, 5);
      },
      shiny,
    );
    m.at({ at: [0, 1.04, 0], lean: 58 }, () => {
      m.part('plum', (t) => soft(t, -0.36, 0.36, -0.26, 0.26, 0.0, 0.05, 0.02), { gloss: 0.4 });
      m.part(
        'cream2',
        (t) => {
          for (const s of [-1, 1])
            prismY(
              t,
              [p(0, -0.01), p(s * 0.09, -0.045), p(s * 0.33, -0.03), p(s * 0.33, 0.0), p(0, 0.0)],
              -0.23,
              0.23,
            );
        },
        { gloss: 0.1 },
      );
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 6; i++)
            box(t, -0.29, -0.07 - (i % 3) * 0.04, 0.16 - i * 0.06, 0.175 - i * 0.06, -0.05, -0.043);
        },
        flat,
      );
      // The picture, for those who go straight to it.
      m.part(
        'crema',
        (t) => {
          for (let i = 0; i < 3; i++)
            board(t, round(14, 0.095, 0.2, -0.04 + i * 0.05, 0.34), -0.055 - i * 0.003, 0.012);
        },
        flat,
      );
      m.part('jam', (t) => board(t, round(9, 0.035, 0.2, 0.085, 0.5), -0.068, 0.01), flat);
    });
    m.toy(
      {
        name: 'spell book',
        kind: 'once',
        secs: 3.2,
        sound: 'chime',
        says: [
          'Abracada-batter!',
          'Page 212: Pancakes. The rest is just turning people into things.',
          'Toss twice. Say please.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0.5, 0], time: 0.6 }, () =>
          m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 1.34, -0.1], rate: 1.1 }, () =>
            show(m, [0, 1.34, -0.1], () => {
              m.part('crema', (t) => drum(t, 0, -0.1, 1.325, 1.355, 0.17, 16, 0.012), { gloss: 0.4 });
              m.part('butter', (t) => soft(t, -0.035, 0.035, 1.355, 1.385, -0.135, -0.065, 0.01), shiny);
            }),
          ),
        );
        for (let i = 0; i < 6; i++)
          show(m, [0, 1.2, 0], () =>
            m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.7 + i * 0.1, phase: i / 6 }, () =>
              m.part(
                'neonyellow',
                (t) =>
                  board(
                    t,
                    star(4, 0.05, 0.016, cos(i * 1.047) * 0.42, 1.5 + sin(i * 1.047) * 0.3),
                    -0.1,
                    0.012,
                  ),
                { glow: 1, casts: false },
              ),
            ),
          );
      },
    );
  },
});

/** Candles that have been told to wait up there until it gets dark. */
export const candles = piece({
  id: 'in_r013_2_candles',
  name: 'Candles in the air',
  shelf: 'lights',
  zero: 'middle',
  solid: 'none',
  params: {
    n: count('How many', 9, 3, 14),
    w: size('How far apart', 4.6, 1, 9, 0.1),
    d: size('How deep', 2.4, 0.5, 6, 0.1),
  },
  build(o, m) {
    m.toy(
      {
        name: 'candles',
        dusk: true,
        sound: 'match',
        says: ['No strings.', 'They come down on birthdays.', 'Drip. Sorry.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = (((i * 0.618) % 1) - 0.5) * o.w;
          const z = (((i * 0.414 + 0.2) % 1) - 0.5) * o.d;
          const y = 2.25 + ((i * 0.733) % 1) * 0.55;
          m.move(
            { k: 'bob', way: [0, 0.06, 0], every: 3 + (i % 4) * 0.6, phase: i / o.n },
            () => {
              m.part(
                'cream2',
                (t) => {
                  pipe(t, [v(x, y, z), v(x, y + 0.2 + (i % 3) * 0.05, z)], 0.032, 7);
                  ball(t, x + 0.03, y + 0.05, z, 0.016, 1.8, 5, 3);
                },
                { casts: false },
              );
              const Y = y + 0.21 + (i % 3) * 0.05;
              m.move({ k: 'flicker', at: [x, Y, z], by: 0.2, rate: 1 + i * 0.07 }, () =>
                m.part('flame', (t) => lathe(t, [p(0, Y), p(0.024, Y + 0.035), p(0, Y + 0.11)], 6, x, z), {
                  glow: 1,
                  casts: false,
                }),
              );
            },
            false,
          );
        }
        m.lamp([-o.w * 0.28, 2.1, 0], 'bulb', 1.1, 5);
        m.lamp([o.w * 0.28, 2.1, 0], 'bulb', 1.1, 5);
      },
    );
  },
});

/** Bottles of this and that. The labels fell off, which has made for some interesting breakfasts. */
export const potions = piece({
  id: 'in_r013_2_potions',
  name: 'Potion shelves',
  shelf: 'storage',
  zero: 'wall',
  params: { w: size('Width', 1.5, 0.6, 3, 0.1), n: count('Shelves', 2, 1, 3) },
  build(o, m) {
    const w = o.w / 2;
    const cs = ['neonpink', 'neonblue', 'neongreen', 'neonyellow', 'plum+', 'tomato'];
    m.part(
      'wood',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          soft(t, -w, w, i * 0.46 - 0.05, i * 0.46, -0.26, -0.01, 0.012);
          for (const s of [-1, 1])
            prismX(
              t,
              [p(-0.24, i * 0.46 - 0.05), p(-0.01, i * 0.46 - 0.05), p(-0.01, i * 0.46 - 0.24)],
              s * (w - 0.12) - 0.02,
              s * (w - 0.12) + 0.02,
            );
        }
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'potions',
        dusk: true,
        sound: 'bubbles',
        says: [
          'Pink: hiccups. Blue: the opposite of hiccups.',
          'Don’t mix the green. That’s washing-up liquid.',
          'One of these is just juice.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const k = Math.floor(o.w / 0.25);
          for (let j = 0; j < k; j++) {
            const x = -w + 0.17 + j * ((o.w - 0.34) / Math.max(1, k - 1));
            const y = i * 0.46;
            const c = cs[(i * 3 + j * 5) % cs.length]!;
            const kind = (i + j * 2) % 3;
            m.part(
              c,
              (t) => {
                if (kind === 0)
                  lathe(
                    t,
                    [
                      p(0, y + 0.004),
                      p(0.06, y + 0.01),
                      p(0.085, y + 0.08),
                      p(0.05, y + 0.15),
                      p(0, y + 0.155),
                    ],
                    10,
                    x,
                    -0.13,
                  );
                else if (kind === 1)
                  lathe(
                    t,
                    [p(0, y + 0.004), p(0.085, y + 0.01), p(0.03, y + 0.17), p(0, y + 0.17)],
                    10,
                    x,
                    -0.13,
                  );
                else soft(t, x - 0.055, x + 0.055, y + 0.004, y + 0.19, -0.18, -0.07, 0.02);
              },
              { glow: 0.6, casts: false, gloss: 1 },
            );
            m.part('crema', (t) =>
              pipe(t, [v(x, y + 0.15, -0.13), v(x, y + (kind === 2 ? 0.26 : 0.25), -0.13)], 0.022, 6),
            );
          }
        }
        m.lamp([0, 0.3, -0.5], 'neonpink', 0.6, 2.6);
      },
    );
  },
});

/** The hat itself, on its own chair. It is thinking. */
export const thinking = piece({
  id: 'in_r013_2_hat',
  name: 'Witch’s hat',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('plum') },
  build(o, m) {
    m.solidRound(0, 0, 0.33, 1.3);
    m.part('tomato', (t) => soft(t, -0.27, 0.27, 0.44, 0.56, -0.27, 0.27, 0.05), { gloss: 0.1 });
    m.part(
      'gold',
      (t) => {
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            ball(t, sx * 0.29, 0.5, sz * 0.29, 0.035, 1, 6, 4);
          }
      },
      shiny,
    );
    m.part('walnut', (t) => legs(t, 0.5, 0.5, 0.45), { gloss: 0.4 });
    m.toy(
      {
        name: 'witch’s hat',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: [
          'Hmm. Kitchen. You’d do well in kitchen.',
          'It’s thinking. Come back at ten.',
          'She took it off to do the soup.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.35, every: 1.4 }, () => {
          m.part(
            o.skin,
            (t) => {
              lathe(t, [p(0, 0.57), p(0.36, 0.55), p(0.39, 0.575), p(0.36, 0.595), p(0.19, 0.61)], 18);
              pipe(
                t,
                [
                  v(0, 0.58, 0),
                  v(0, 0.75, 0),
                  v(0.01, 0.94, 0),
                  v(0.06, 1.1, 0.02),
                  v(0.16, 1.2, 0.03),
                  v(0.25, 1.17, 0.03),
                ],
                [0.2, 0.17, 0.12, 0.075, 0.045, 0.012],
                12,
              );
            },
            { gloss: 0.2 },
          );
          m.part(
            'sunflower',
            (t) => {
              lathe(t, [p(0.203, 0.61), p(0.187, 0.7), p(0.177, 0.7)], 14);
            },
            { gloss: 0.4 },
          );
          m.part(
            'brass',
            (t) =>
              board(t, [p(-0.05, 0.61), p(0.05, 0.61), p(0.05, 0.71), p(-0.05, 0.71)], -0.215, 0.03, 0.01),
            shiny,
          );
        }),
    );
  },
});

/** Somebody who came about the drains, on a cushion, in a crown. */
export const prince = piece({
  id: 'in_r013_2_frog',
  name: 'Frog on a cushion',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.part('lilac', (t) => soft(t, -0.27, 0.27, 0, 0.17, -0.25, 0.25, 0.08), { gloss: 0 });
    m.part(
      'gold',
      (t) => {
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) ball(t, sx * 0.26, 0.085, sz * 0.24, 0.035, 1.2, 7, 4);
      },
      shiny,
    );
    m.toy(
      {
        name: 'frog',
        kind: 'once',
        secs: 1.7,
        sound: 'boing',
        says: ['He came about the drains.', 'Ribbit. I mean, good afternoon.', 'No kissing. He’s married.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.32, 0], every: 0.8 }, () =>
          m.at({ at: [0, 0.16, 0], scale: 1.25 }, () => {
            m.part(
              'leaf',
              (t) => {
                ball(t, 0, 0.1, 0.02, 0.125, 0.85, 12, 6);
                ball(t, 0, 0.18, -0.06, 0.1, 0.72, 11, 6);
                for (const s of [-1, 1]) {
                  ball(t, s * 0.06, 0.25, -0.05, 0.036, 1, 8, 5);
                  ball(t, s * 0.12, 0.06, 0.05, 0.065, 0.9, 8, 5);
                  ball(t, s * 0.08, 0.015, -0.13, 0.04, 0.4, 7, 3);
                }
              },
              { gloss: 0.7 },
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.062, 0.258, -0.074, 0.024, 1, 7, 4);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.063, 0.26, -0.092, 0.012, 1, 6, 3);
                pipe(t, bend([-0.07, 0.175, -0.13], [0, 0.145, -0.17], [0.07, 0.175, -0.13], 5), 0.006, 4);
              },
              flat,
            );
            m.part(
              'gold',
              (t) => {
                for (let i = 0; i < 5; i++) {
                  const a = i * 1.257;
                  tri(
                    t,
                    v(cos(a - 0.5) * 0.05, 0.265, sin(a - 0.5) * 0.05),
                    v(cos(a) * 0.055, 0.34, sin(a) * 0.055),
                    v(cos(a + 0.5) * 0.05, 0.265, sin(a + 0.5) * 0.05),
                  );
                  tri(
                    t,
                    v(cos(a + 0.5) * 0.05, 0.265, sin(a + 0.5) * 0.05),
                    v(cos(a) * 0.055, 0.34, sin(a) * 0.055),
                    v(cos(a - 0.5) * 0.05, 0.265, sin(a - 0.5) * 0.05),
                  );
                }
                lathe(t, [p(0.052, 0.25), p(0.052, 0.285)], 10);
              },
              shiny,
            );
          }),
        ),
    );
  },
});

/** The turret house. She answers the door herself, and it is quite all right. */
const room: RoomRecipe = {
  v: 1,
  id: 'R013-2',
  name: 'Turret house',
  w: 8.2,
  d: 6.6,
  h: 3.2,
  shape: 'eight',
  floor: 'boards',
  paper: 'dado',
  dim: 0.35,
  paint: {
    floor: 'plum',
    floor2: 'plum',
    wood: 'walnut',
    wall: 'periwinkle',
    wall2: 'lilac',
    trim: 'cream2',
  },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.25, h: 2.25, c: 'teal' },
    { kind: 'window', wall: 3, along: 0.1, w: 0.85, h: 1.75, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 4, along: -0.05, w: 0.85, h: 1.75, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 5, along: 0, w: 0.85, h: 1.75, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 6, along: 0, w: 1.1, h: 1.3, up: 1.1, top: 'arch' },
  ],
  pieces: [
    { p: 'in_r013_2_cauldron', at: [0.3, 0, 0.75], o: { brew: 'neongreen' } },
    { p: 'in_r013_2_broom', at: [0.5, 0, -0.75], o: { l: 1.8 } },
    { p: 'in_r013_2_candles', at: [0, 0, 0.7], o: { n: 9, w: 5, d: 2.2 } },
    { p: 'in_wardrobe', wall: [4, -1], o: { skin: 'plum', who: 'cat' } },
    { p: 'in_r013_2_cat', at: [1, 2.05, 3.0], deg: 20 },
    { p: 'in_bookcase', wall: [4, 0.98], o: { w: 1, h: 2, skin: 'wood' } },
    { p: 'in_r013_2_cat', at: [-0.98, 2.05, 3.12], deg: -10, o: { skin: 'ginger', pose: 'asleep' } },
    { p: 'in_r013_2_potions', wall: [6, -0.05, 1.55], o: { w: 1.7, n: 1 } },
    { p: 'in_counter', wall: [6, 0], o: { w: 1.9, skin: 'three', has: 'both' } },
    { p: 'in_fridge', wall: [5, 0.65], o: { skin: 'lilac' } },
    { p: 'in_r013_2_cat', at: [2.95, 1.5, 2.15], deg: 45, o: { skin: 'steel', s: 1.2 } },
    { p: 'in_r013_2_book', at: [1.55, 0, 1.5], deg: 20 },
    {
      p: 'in_bed',
      wall: [3, -0.15],
      o: { w: 1.4, l: 1.8, quilt: 'plum', pattern: 'patch', head: 'round', skin: 'wood' },
    },
    { p: 'in_r013_2_hat', at: [-2.35, 0, -1.95], deg: -25 },
    { p: 'in_r013_2_frog', at: [-0.75, 0, 1.75], deg: -25 },
    { nook: 'table', at: [2.05, 0, -1.25] },
    { nook: 'bed', wall: [2, 0.5] },
    { nook: 'fond', at: [-1.5, 0, 0.25], deg: -10 },
    { p: 'in_r013_2_cat', at: [0.95, 0, -2.6], deg: -25, o: { skin: 'snow', s: 1.3 } },
    { nook: 'two', at: [-1.2, 0, -1.25], deg: -10 },
  ],
};
export default room;

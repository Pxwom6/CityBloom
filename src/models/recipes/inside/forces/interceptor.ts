import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, board, cos, drum, hoop, lathe, p, pipe, sin, star, v } from '../../../../inside/shapes';
import {
  TAU,
  appears,
  around,
  blot,
  bobbleHat,
  bx,
  chip,
  critter,
  dozing,
  egg,
  eyes,
  flat,
  fowl,
  half,
  lit,
  matt,
  rod,
  shiny,
  warp,
} from './_toys';

/** The firework crate: six rockets packed in straw, in bobble hats, so that they don't go off early or catch cold. */

/** A rocket with a face, and what it keeps for special occasions. */
export const rocket = piece({
  id: 'in_interceptor_rocket',
  name: 'Rocket in a bobble hat',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('Height', 2, 1.2, 2.6, 0.1),
    a: skin('poppy'),
    b: skin('snow', 'And'),
    hat: skin('blue', 'Hat'),
    i: count('Which', 0, 0, 12),
  },
  build(o, m) {
    const k = o.h / 2;
    m.toy(
      {
        name: 'rocket',
        kind: 'once',
        secs: 3.2,
        note: [0, 2, 4, 7, 9, 12][o.i % 6]!,
        sound: 'whee',
        says: [
          ['Whee! …It’s only the small one.', 'That’s what he sounds like when he’s happy.'],
          ['Ooooh.', 'And back in the straw.'],
          ['Aaaah.', 'He does a chrysanthemum.'],
          ['Is it New Year? No. Night night.'],
        ][o.i % 4]!,
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.5, 0], every: 1.6 }, () =>
          m.at({ scale: k }, () => {
            const r = 0.32;
            for (let j = 0; j < 5; j++)
              m.part(j % 2 ? o.b : o.a, (t) => lathe(t, [p(r, 0.36 + j * 0.24), p(r, 0.6 + j * 0.24)], 16), {
                gloss: 0.7,
                crease: 60,
              });
            m.part(
              'gold',
              (t) => {
                lathe(t, [p(0, 0.2), p(0.2, 0.2), p(0.24, 0.36), p(r, 0.36)], 16);
              },
              shiny,
            );
            m.part(
              o.a,
              (t) => {
                for (let q = 0; q < 4; q++) {
                  const a = q * 1.5708 + 0.785;
                  warp(
                    t,
                    (u) =>
                      board(
                        u,
                        [p(0.28, 0.34), p(0.62, 0.1), p(0.62, 0.36), p(0.28, 0.85)],
                        -0.035,
                        0.07,
                        0.015,
                      ),
                    (x, y, z) => [cos(a) * x - sin(a) * z, y, sin(a) * x + cos(a) * z],
                  );
                }
              },
              { gloss: 0.7 },
            );
            m.part(o.b, (t) => lathe(t, [p(r, 1.56), p(0.22, 1.82), p(0, 2.0)], 16), shiny);
            // A little window where its face is.
            m.part('butter', (t) => egg(t, [0, 1.17, -0.2], 0.24, 0.22, 0.16, 14, 7), half);
            if (o.i % 3 === 1) eyes(m, 1.2, -0.345, 0.085, 0.03);
            else dozing(m, 1.2, -0.35, 0.09, 0.042);
            m.part('coral', (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.15, 1.1, -0.31, 0.03, 0.7, 6, 3);
            });
            m.part(
              'umber',
              (t) => pipe(t, bend([-0.04, 1.1, -0.36], [0, 1.06, -0.37], [0.04, 1.1, -0.36], 3), 0.01, 3),
              flat,
            );
            m.at({ at: [0, 1.52, 0] }, () => bobbleHat(m, 0.33, o.hat, 'snow', 0.42));
          }),
        );
        // Its best thing, up where the ceiling is.
        appears(m, [0, o.h + 0.95, 0], () => {
          const y = o.h + 1.05;
          for (const [n, r, s, c] of [
            [9, 0.5, 0.15, o.a],
            [6, 0.24, 0.12, 'neonyellow'],
            [11, 0.78, 0.1, o.hat],
          ] as const)
            m.part(
              c === 'snow' ? 'bulb' : c,
              (t) => {
                for (let q = 0; q < n; q++) {
                  const a = (q / n) * TAU + r;
                  const [x, z] = [cos(a) * r, sin(a) * r * 0.8];
                  board(t, star(5, s, s * 0.45, x, y + z * 0.75), z * 0.4, 0.03);
                }
              },
              { glow: 1.1, casts: false },
            );
          m.lamp([0, y, -0.4], o.a === 'snow' ? 'bulb' : o.a, 1.6, 4.5);
        });
      },
    );
  },
});

/** The crate: planks, a stencil or two, and a lid somebody has got off with a spoon. */
export const lid = piece({
  id: 'in_interceptor_lid',
  name: 'Lid of the crate',
  shelf: 'walls',
  zero: 'back',
  params: { w: size('Width', 2.6, 1, 4, 0.1), h: size('Height', 2.3, 1, 3, 0.1), skin: skin('larch') },
  build(o, m) {
    const x = o.w / 2;
    m.at({ at: [0, 0, -0.5], lean: 11 }, () => {
      m.part(
        o.skin,
        (t) => {
          for (let i = 0; i < 4; i++)
            bx(t, -x + (i + 0.5) * (o.w / 4), 0, 0, o.w / 4 - 0.02, o.h, 0.06, 0.015);
        },
        half,
      );
      m.part(
        `${o.skin}-`,
        (t) => {
          for (const y of [0.18, o.h - 0.38]) bx(t, 0, y, -0.06, o.w, 0.2, 0.06, 0.015);
        },
        half,
      );
      // This way up. It is upside down.
      m.part(
        'poppy',
        (t) => {
          for (const s of [-1, 1])
            board(
              t,
              [
                p(s * 0.62 - 0.1, 1.5),
                p(s * 0.62 + 0.1, 1.5),
                p(s * 0.62 + 0.1, 1.0),
                p(s * 0.62 + 0.24, 1.0),
                p(s * 0.62, 0.66),
                p(s * 0.62 - 0.24, 1.0),
                p(s * 0.62 - 0.1, 1.0),
              ],
              -0.035,
              0.012,
            );
          chip(t, 0, 1.6, -0.036, 1.7, 0.05);
        },
        flat,
      );
      m.part(
        'navy',
        (t) => {
          board(
            t,
            [
              p(-0.13, 1.5),
              p(0.13, 1.5),
              p(0.06, 1.2),
              p(0.02, 1.12),
              p(0.02, 0.86),
              p(0.1, 0.82),
              p(-0.1, 0.82),
              p(-0.02, 0.86),
              p(-0.02, 1.12),
              p(-0.06, 1.2),
            ],
            -0.035,
            0.012,
          );
        },
        flat,
      );
    });
  },
});

/** Straw: a heap, and whoever is in it. */
export const straw = piece({
  id: 'in_interceptor_straw',
  name: 'Straw',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.4, 0.4, 4, 0.1), i: count('Which', 0, 0, 9), skin: skin('honey') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        blot(t, 0, 0.012 + o.i * 0.001, 0, o.r, o.i, 20, 0.82);
      },
      { ...flat, gloss: 0 },
    );
    for (const [q, c] of ['sunflower', 'butter', 'crust'].entries())
      m.part(
        c,
        (t) => {
          for (let k = 0; k < 9; k++) {
            const a = (k * 2.4 + q * 0.8 + o.i) % TAU;
            const r = o.r * (0.2 + ((k * 37 + q * 13) % 80) / 100);
            const b = a * 3 + q;
            const [x, z] = [cos(a) * r, sin(a) * r * 0.82];
            rod(t, v(x, 0.03, z), v(x + cos(b) * 0.3, 0.045 + (k % 3) * 0.03, z + sin(b) * 0.3), 0.012, 3);
          }
        },
        matt,
      );
  },
});

/** A hen, on an egg that isn't. She has been told. */
export const hen = piece({
  id: 'in_interceptor_hen',
  name: 'Hen on a rocket',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('snow') },
  build(o, m) {
    m.part(
      'waffle',
      (t) => {
        lathe(t, [p(0.4, 0), p(0.5, 0.14), p(0.4, 0.26), p(0.22, 0.17), p(0, 0.13)], 16);
      },
      { gloss: 0, crease: 25 },
    );
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          rod(
            t,
            v(cos(a) * 0.4, 0.08 + (i % 3) * 0.05, sin(a) * 0.4),
            v(cos(a + 0.7) * 0.55, 0.13 + (i % 2) * 0.09, sin(a + 0.7) * 0.55),
            0.014,
            3,
          );
        }
      },
      matt,
    );
    m.at({ at: [0.14, 0.2, -0.1], tip: -52, deg: 20 }, () => {
      m.part('teal', (t) => drum(t, 0, 0, 0, 0.3, 0.1, 10, 0.01), half);
      m.part('poppy', (t) => lathe(t, [p(0.13, 0.28), p(0, 0.48)], 10), half);
    });
    m.toy(
      {
        name: 'hen',
        kind: 'once',
        secs: 2,
        sound: 'cluck',
        says: [
          'She’s sure it’ll hatch. We’re sure it won’t. We’ve moved the hay.',
          '“It’s warm, it’s round at one end. It’s mine.”',
          'Day forty.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.5 }, () =>
          m.at({ at: [-0.04, 0.14, 0.04], deg: -18, scale: 1.7 }, () =>
            fowl(m, {
              c: o.skin,
              wing: 'ivory',
              legs: 0.02,
              neck: 0.05,
              head: () => {
                m.part(
                  'poppy',
                  (t) => {
                    for (const z of [-0.05, 0, 0.05]) ball(t, 0, 0.1, z, 0.032, 1.2, 6, 4);
                    ball(t, 0, -0.07, -0.09, 0.028, 1.3, 6, 4);
                  },
                  half,
                );
              },
            }),
          ),
        ),
    );
  },
});

/** A taper, on a very, very long pole; at this end, somebody holding it at arm's length as well. */
export const taper = piece({
  id: 'in_interceptor_taper',
  name: 'Taper on a long pole',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 4.6, 2, 7, 0.1) },
  build(o, m) {
    const x = o.l / 2;
    m.part(
      'larch',
      (t) => {
        rod(t, v(-x, 0.92, 0), v(x, 0.98, 0), 0.035, 7);
        for (const s of [-1, 1]) {
          rod(t, v(s * x * 0.62 - 0.2, 0, 0), v(s * x * 0.62 + 0.09, 1.08, 0), 0.03, 5);
          rod(t, v(s * x * 0.62 + 0.2, 0, 0), v(s * x * 0.62 - 0.09, 1.08, 0), 0.03, 5);
        }
      },
      half,
    );
    m.part('ivory', (t) => rod(t, v(x - 0.05, 0.98, 0), v(x + 0.32, 0.985, 0), 0.05, 8), half);
    m.toy(
      {
        name: 'taper',
        on: true,
        sound: 'match',
        says: [
          'Light blue touch paper. Retire to the next town.',
          'It’s only for the birthday cake.',
          'Longer. It could always be longer.',
        ],
      },
      () => {
        m.move({ k: 'flicker', at: [x + 0.34, 1.02, 0], by: 0.2, rate: 1.4 }, () =>
          m.part('flame', (t) => ball(t, x + 0.34, 1.1, 0, 0.06, 1.7, 8, 6), lit),
        );
        m.lamp([x + 0.34, 1.3, -0.2], 'flame', 1.6, 3.6);
      },
    );
    // The cake it is really for: a sponge, a cream, a sponge, and candles all round.
    m.at({ at: [x + 0.62, 0, 0.62] }, () => {
      m.part(
        'blue',
        (t) => {
          drum(t, 0, 0, 0, 0.5, 0.56, 22, 0.03, 0.5);
        },
        matt,
      );
      m.part('snow', (t) => around(10, 0.52, (a, b) => ball(t, a, 0.46, b, 0.06, 0.6, 6, 4)), matt);
      m.part(
        'flamingo',
        (t) => {
          drum(t, 0, 0, 0.5, 0.76, 0.42, 22, 0.05);
          drum(t, 0, 0, 0.76, 0.96, 0.27, 18, 0.04);
        },
        half,
      );
      m.part(
        'snow',
        (t) => {
          hoop(t, 0, 0.76, 0, 0.36, 0.05, 20, 5);
          around(9, 0.42, (a, b) => ball(t, a, 0.54, b, 0.05, 1, 6, 4));
        },
        half,
      );
      m.toy(
        {
          name: 'candles',
          on: true,
          sound: 'match',
          says: [
            'Make a wish. Quietly. The dog’s asleep.',
            'It relights itself. So does everything in here.',
          ],
        },
        () => {
          m.part(
            'sunflower',
            (t) => around(6, 0.19, (a, b) => rod(t, v(a, 0.95, b), v(a, 1.12, b), 0.02, 5)),
            half,
          );
          m.move({ k: 'flicker', at: [0, 1.13, 0], by: 0.12, rate: 1.6 }, () =>
            m.part('flame', (t) => around(6, 0.19, (a, b) => ball(t, a, 1.17, b, 0.03, 1.7, 6, 4)), lit),
          );
          m.lamp([0, 1.5, -0.3], 'flame', 1.6, 4);
        },
      );
      m.solidRound(0, 0, 0.56, 1);
    });
    m.solid(-x, x, -0.12, 0.12, 1.1);
    m.place([-x - 0.42, 0, 0], 'work', 'work', -90);
  },
});

/** Under a blanket, in ear muffs, on a very good cushion: the bravest dog in the battery. */
export const dog = piece({
  id: 'in_interceptor_dog',
  name: 'Dog in ear muffs',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('ginger') },
  build(o, m) {
    m.part(
      'teal',
      (t) => {
        drum(t, 0, 0, 0, 0.16, 0.62, 22, 0.07);
      },
      matt,
    );
    m.toy(
      {
        name: 'dog in ear muffs',
        kind: 'once',
        secs: 2,
        sound: 'woof',
        says: [
          'Pardon?',
          'He loves the colours. He’s against the bang. So we don’t do the bang.',
          'He knitted the hats. Most of the hats.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.1, every: 0.5 }, () =>
          m.at({ at: [0, 0.13, 0.06], scale: 1.05 }, () =>
            critter(m, {
              c: o.skin,
              belly: 'ivory',
              muzzle: 'ivory',
              ear: 'floppy',
              sit: true,
              arms: 'front',
              head: () => {
                m.part(
                  'ink',
                  (t) =>
                    warp(
                      t,
                      (q) => {
                        const w = Array.from({ length: 9 }, (_, i) =>
                          v(cos((i / 8) * 3.1416) * 0.25, 0, sin((i / 8) * 3.1416) * 0.26),
                        );
                        pipe(q, w, 0.022, 5);
                      },
                      (x, y, z) => [x, z, y],
                    ),
                  half,
                );
                m.part(
                  'flamingo',
                  (t) => {
                    for (const s of [-1, 1]) egg(t, [s * 0.26, -0.02, -0.01], 0.075, 0.13, 0.13, 9, 6);
                  },
                  matt,
                );
              },
            }),
          ),
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'interceptor',
  name: 'Firework crate',
  w: 11.4,
  d: 7.8,
  h: 3.4,
  floor: 'boards',
  paper: 'planks',
  paint: { wall: 'larch', floor: 'crust', floor2: 'honey', trim: 'crust', wood: 'larch' },
  says: [
    'They’re not cold. They’re just easier to talk to in hats.',
    'We point them at the sky and say please.',
    'No bangs. The dog’s asked.',
    'Ooooh. Sorry. Habit.',
    'We’re saving them for somebody’s birthday. When’s yours?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -1.9, w: 1.5, h: 2.3, c: 'poppy' },
    { kind: 'window', wall: 'back', along: 3.7, w: 1.5, h: 1.2, up: 1.6, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 0.9, w: 1.7, h: 1.2, up: 1.6, bars: 'grid' },
  ],
  pieces: [
    { p: 'in_interceptor_straw', at: [1.5, 0, 1.7], o: { r: 2.9, i: 1 } },
    { p: 'in_interceptor_straw', at: [-3.2, 0, 1.4], o: { r: 1.5, i: 4 } },
    {
      p: 'in_interceptor_rocket',
      at: [4.0, 0, 2.3],
      deg: -14,
      o: { i: 0, a: 'poppy', b: 'snow', hat: 'blue', h: 2.1 },
    },
    {
      p: 'in_interceptor_rocket',
      at: [2.4, 0, 2.75],
      deg: -8,
      o: { i: 1, a: 'blue', b: 'sunflower', hat: 'poppy', h: 2.3 },
    },
    {
      p: 'in_interceptor_rocket',
      at: [0.8, 0, 2.75],
      deg: -4,
      o: { i: 2, a: 'plum', b: 'butter', hat: 'sunflower', h: 2.1 },
    },
    {
      p: 'in_interceptor_rocket',
      at: [3.2, 0, 1.0],
      deg: -10,
      o: { i: 3, a: 'leaf', b: 'snow', hat: 'flamingo', h: 1.7 },
    },
    {
      p: 'in_interceptor_rocket',
      at: [1.6, 0, 1.25],
      deg: -4,
      o: { i: 4, a: 'marigold', b: 'snow', hat: 'teal', h: 1.8 },
    },
    {
      p: 'in_interceptor_rocket',
      at: [0.05, 0, 1.15],
      deg: 6,
      o: { i: 5, a: 'teal', b: 'icing', hat: 'plum', h: 1.6 },
    },
    { p: 'in_interceptor_lid', wall: ['back', 1.45] },
    { p: 'in_interceptor_hen', at: [-3.3, 0, 1.5], deg: 10 },
    { p: 'in_interceptor_taper', at: [0.75, 0, -1.7], deg: 3, o: { l: 4.6 } },
    { p: 'in_interceptor_dog', at: [-3.9, 0, -1.0], deg: 25 },
    { p: 'in_toys_hats', wall: ['back', 4.1, 1.9], o: { n: 4, s: 0.2 } },
    { p: 'in_toys_lantern', at: [1.6, 0, 0.1], o: { drop: 0.1, skin: 'poppy', power: 2.1, s: 1.5 } },
    { p: 'in_toys_lantern', at: [-3.0, 0, 0.4], o: { drop: 0.35, skin: 'poppy', power: 1.9, s: 1.5 } },
    { p: 'in_doormat', at: [-1.9, 0, -3.5], o: { w: 1.2, skin: 'poppy' } },
  ],
};
export default room;

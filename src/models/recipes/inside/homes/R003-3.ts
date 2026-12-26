import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  lathe,
  pipe,
  p,
  round,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { shiny, flat, show, rope, disc } from './_small';

/** The porch, with its boards, its rail and its lights; it is nearly all of the house. */
export const porch = piece({
  id: 'in_r003_3_porch',
  name: 'Porch',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 7.9, 4, 10, 0.1), d: size('Depth', 1.75, 1.2, 3, 0.05) },
  build(o, m) {
    const [w, d, h] = [o.w / 2, o.d, 0.26];
    const n = Math.round(o.w / 0.34);
    for (let i = 0; i < n; i++) {
      const x = -w + (i * o.w) / n;
      m.part(
        i % 5 === 2 ? 'larch' : i % 3 ? 'birch' : 'birch-',
        (t) => box(t, x + 0.006, x + o.w / n - 0.006, h - 0.05, h, -d, 0, ['z+', 'y-']),
        { gloss: 0.3, crease: 0 },
      );
    }
    m.part(
      'snow',
      (t) => {
        soft(t, -w, w, 0, h - 0.05, -d + 0.02, -d + 0.08, 0.01);
        // Posts, and a beam with a scalloped edge.
        for (const x of [-w + 0.12, -0.75, 0.75, w - 0.12]) {
          soft(t, x - 0.06, x + 0.06, h, 2.72, -d + 0.02, -d + 0.14, 0.02);
          soft(t, x - 0.09, x + 0.09, 2.5, 2.6, -d - 0.01, -d + 0.17, 0.02);
        }
        soft(t, -w, w, 2.7, 2.82, -d, -d + 0.16, 0.02);
        for (let i = 0; i < 24; i++)
          board(
            t,
            round(8, 0.15, -w + 0.165 + (i * (o.w - 0.33)) / 23, 2.7).filter(([, y]) => y <= 2.701),
            -d + 0.05,
            0.05,
          );
        // The rail, with a way through in the middle.
        for (const [a, b] of [
          [-w + 0.12, -0.75],
          [0.75, w - 0.12],
        ] as const) {
          soft(t, a, b, h + 0.62, h + 0.69, -d + 0.04, -d + 0.12, 0.015);
          soft(t, a, b, h + 0.1, h + 0.15, -d + 0.05, -d + 0.11, 0.01);
          const k = Math.round((b - a) / 0.24);
          for (let i = 1; i < k; i++)
            box(
              t,
              a + ((b - a) * i) / k - 0.018,
              a + ((b - a) * i) / k + 0.018,
              h + 0.15,
              h + 0.62,
              -d + 0.065,
              -d + 0.095,
              ['y-', 'y+'],
            );
        }
      },
      { gloss: 0.35 },
    );
    for (const [a, b] of [
      [-w + 0.12, -0.75],
      [0.75, w - 0.12],
    ] as const)
      m.solid(a, b, -d + 0.02, -d + 0.14, h + 0.69);
    m.step(-w, w, -d, 0, h);
    m.part('stone', (t) => soft(t, -0.62, 0.62, 0, 0.13, -d - 0.34, -d + 0.01, 0.03));
    m.step(-0.62, 0.62, -d - 0.34, -d, 0.13);
    m.toy({ name: 'porch lights', dusk: true, sound: 'click', says: ['Moths, please form a queue.'] }, () => {
      const at = (k: number): V3 => {
        const s = (k * 5) % 1;
        return v(-w + 0.15 + k * (o.w - 0.3), 2.56 - 0.62 * s * (1 - s), -d - 0.03);
      };
      m.part(
        'moss',
        (t) =>
          pipe(
            t,
            Array.from({ length: 41 }, (_, i) => at(Math.min(0.9999, i / 40))),
            0.008,
            3,
          ),
        { casts: false },
      );
      ['neonyellow', 'neonpink', 'neonblue'].forEach((c, q) =>
        m.part(
          c,
          (t) => {
            for (let i = q; i < 20; i += 3) {
              const [x, y, z] = at((i + 0.5) / 20);
              ball(t, x, y - 0.06, z, 0.05, 1.25, 7, 4);
            }
          },
          { glow: 1, casts: false },
        ),
      );
      for (const x of [-w * 0.55, 0, w * 0.55]) m.lamp([x, 2.3, -d - 0.2], 'bulb', 0.8, 4.4);
    });
  },
});

/** A bench on chains. Everybody in the house was asked something important on it. */
export const swingSeat = piece({
  id: 'in_r003_3_swing',
  name: 'Swing seat',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('two', 'Cushions') },
  build(o, m) {
    const top = 2.42;
    m.solid(-0.8, 0.8, -0.35, 0.35, 0.8);
    m.toy(
      {
        name: 'swing seat',
        on: true,
        sound: 'creak',
        says: ['Creak. Creak. Creak. Lovely.', 'It goes better with lemonade.'],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, top, 0], by: 0.09, every: 2.7 }, () => {
          m.part(
            'snow',
            (t) => {
              soft(t, -0.8, 0.8, 0.34, 0.4, -0.32, 0.26, 0.02);
              for (let i = 0; i < 9; i++)
                soft(t, -0.76 + i * 0.182, -0.68 + i * 0.182, 0.44, 0.92, 0.24, 0.28, 0.015);
              soft(t, -0.8, 0.8, 0.88, 0.96, 0.22, 0.3, 0.025);
              for (const s of [-1, 1])
                soft(t, s * 0.77 - 0.035, s * 0.77 + 0.035, 0.4, 0.66, -0.3, 0.28, 0.02);
            },
            { gloss: 0.35 },
          );
          m.part(o.skin, (t) => soft(t, -0.72, 0.72, 0.39, 0.5, -0.31, 0.2, 0.05));
          m.at({ at: [-0.5, 0.48, 0.1], lean: 16, tip: 8 }, () =>
            m.part('three', (t) => soft(t, -0.17, 0.17, 0, 0.32, -0.06, 0.06, 0.055)),
          );
          for (const s of [-1, 1]) {
            rope(m, [v(s * 0.77, 0.64, -0.26), v(s * 0.79, 1.5, 0), v(s * 0.79, top, 0)], 'steel', 0.014);
            rope(m, [v(s * 0.77, 0.94, 0.26), v(s * 0.79, 1.5, 0)], 'steel', 0.014);
          }
        }),
    );
    for (const x of [-0.36, 0.36]) m.place([x, 0.5, -0.06], 'rest', 'sit');
  },
});

/** The lawn, mown in stripes, and the sprinkler on it. */
export const lawn = piece({
  id: 'in_r003_3_lawn',
  name: 'Lawn and sprinkler',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 5, 2, 9, 0.1),
    d: size('Depth', 3, 1.5, 5, 0.1),
    x: size('Sprinkler, along', 0, -3, 3, 0.1),
  },
  build(o, m) {
    const n = Math.round(o.w / 0.55);
    for (let i = 0; i < n; i++) {
      const [a, b] = [-o.w / 2 + (i * o.w) / n, -o.w / 2 + ((i + 1) * o.w) / n];
      m.part(
        i % 2 ? 'meadow' : 'meadow-',
        (t) => box(t, a, b, 0, 0.03, -o.d / 2 + (i % 2) * 0.04, o.d / 2 - (i % 2) * 0.05, ['y-']),
        { gloss: 0, crease: 0, casts: false },
      );
    }
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 26; i++) {
          const [x, z] = [(((i * 0.618) % 1) - 0.5) * o.w * 0.94, (((i * 0.413) % 1) - 0.5) * o.d * 0.9];
          for (const s of [-0.03, 0.02]) lathe(t, [p(0.014, 0.02), p(0, 0.12 + s)], 3, x + s, z);
        }
      },
      { casts: false },
    );
    m.solidRound(o.x, 0, 0.12, 0.35);
    m.part(
      'sunflower',
      (t) => {
        drum(t, o.x, 0, 0.03, 0.1, 0.12, 12, 0.02);
        drum(t, o.x, 0, 0.1, 0.28, 0.035, 8, 0.01);
      },
      { gloss: 0.8 },
    );
    m.part(
      'poppy',
      (t) =>
        pipe(
          t,
          bend([o.x - 0.1, 0.05, 0.02], [o.x - 0.9, 0.05, 0.9], [o.x - 1.3, 0.05, o.d / 2 - 0.1], 6),
          0.028,
          5,
        ),
      { gloss: 0.5 },
    );
    m.toy(
      {
        name: 'sprinkler',
        sound: 'water',
        says: [
          'Only the carpet’s real. No, wait. It isn’t either.',
          'Mind the post!',
          'Rain, but on purpose.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [o.x, 0, 0], rate: 0.32 }, () => {
          m.part(
            'steel+',
            (t) => pipe(t, [v(o.x - 0.17, 0.36, 0), v(o.x, 0.29, 0), v(o.x + 0.17, 0.36, 0)], 0.02, 6),
            shiny,
          );
          for (const s of [-1, 1])
            for (let i = 0; i < 6; i++) {
              const k = (i + 1) / 6;
              const [r, y] = [0.2 + k * 0.95, 0.36 + k * 1.3 - k * k * 1.62];
              show(m, [o.x + s * 0.17, 0.36, 0], () =>
                m.part('ice', (t) => ball(t, o.x + s * r, y, s * k * k * -0.32, 0.055 + k * 0.02, 1, 7, 4), {
                  clear: true,
                  casts: false,
                  gloss: 1,
                }),
              );
            }
        }),
    );
  },
});

/** The mower, parked by the sink. */
export const mower = piece({
  id: 'in_r003_3_mower',
  name: 'Mower',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.toy(
      {
        name: 'mower',
        kind: 'once',
        secs: 3,
        sound: 'roar',
        says: ['It does the lounge on Sundays.', 'Brrrm. Sorry.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.02, every: 0.09 }, () => {
          m.part(
            o.skin,
            (t) => {
              soft(t, -0.27, 0.27, 0.12, 0.34, -0.36, 0.26, 0.06);
              soft(t, -0.15, 0.15, 0.32, 0.5, -0.22, 0.12, 0.05);
            },
            { gloss: 0.8 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                for (const z of [-0.26, 0.17])
                  pipe(t, [v(s * 0.25, 0.11, z), v(s * 0.34, 0.11, z)], 0.11, 12);
              drum(t, 0, -0.05, 0.5, 0.55, 0.06, 10, 0.015);
            },
            { gloss: 0.7 },
          );
          m.part('snow', (t) => {
            for (const s of [-1, 1])
              for (const z of [-0.26, 0.17])
                pipe(t, [v(s * 0.34, 0.11, z), v(s * 0.345, 0.11, z)], 0.055, 10);
          });
          m.part(
            'steel',
            (t) =>
              pipe(
                t,
                [v(-0.2, 0.28, 0.24), v(-0.22, 0.85, 0.72), v(0.22, 0.85, 0.72), v(0.2, 0.28, 0.24)],
                0.02,
                6,
              ),
            shiny,
          );
          m.part('sage', (t) => soft(t, -0.2, 0.2, 0.16, 0.5, 0.26, 0.6, 0.08), { gloss: 0 });
        }),
    );
  },
});

/** Vegetables in a row, where another house would have a bookcase. */
export const plot = piece({
  id: 'in_r003_3_plot',
  name: 'Vegetable bed',
  shelf: 'fun',
  zero: 'middle',
  params: { w: size('Length', 2, 1, 3, 0.1) },
  build(o, m) {
    const w = o.w / 2;
    m.part(
      'wood',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, -w, w, 0, 0.24, s * 0.4 - 0.03, s * 0.4 + 0.03, 0.015);
          soft(t, s * w - 0.03, s * w + 0.03, 0, 0.24, -0.4, 0.4, 0.015);
        }
      },
      { gloss: 0.1 },
    );
    m.part('cocoa', (t) => box(t, -w + 0.02, w - 0.02, 0.05, 0.19, -0.38, 0.38, ['y-']), { gloss: 0 });
    const n = Math.round(o.w / 0.36);
    for (let i = 0; i < n; i++) {
      const x = -w + 0.22 + (i * (o.w - 0.44)) / (n - 1);
      m.at({ at: [x, 0.19, 0.2] }, () => {
        m.part(
          'lettuce',
          (t) => {
            ball(t, 0, 0.07, 0, 0.11, 0.8, 8, 4);
            for (let k = 0; k < 5; k++)
              ball(t, cos(k * 1.257) * 0.09, 0.04, sin(k * 1.257) * 0.09, 0.07, 0.7, 6, 4);
          },
          { crease: 25 },
        );
      });
      if (i !== 2)
        m.at({ at: [x + 0.08, 0.19, -0.18] }, () => {
          m.part('marigold', (t) => lathe(t, [p(0, -0.02), p(0.05, 0), p(0.045, 0.05), p(0, 0.06)], 8), {
            gloss: 0.4,
          });
          m.part('leaf', (t) => {
            for (let k = 0; k < 4; k++)
              pipe(t, [v(0, 0.05, 0), v(cos(k * 1.57) * 0.08, 0.26, sin(k * 1.57) * 0.08)], [0.012, 0.02], 4);
          });
        });
    }
    // The third carrot belongs to somebody.
    const x = -w + 0.22 + (2 * (o.w - 0.44)) / (n - 1) + 0.08;
    m.toy(
      {
        name: 'third carrot',
        kind: 'once',
        secs: 3,
        sound: 'pop',
        says: ['Ears. They weren’t carrots, they were ears.', 'He says he is a carrot.'],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.26, 0] }, () =>
          m.at({ at: [x, 0.02, -0.18] }, () => {
            m.part('crema', (t) => {
              ball(t, 0, 0.06, 0, 0.11, 1.1, 10, 6);
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(s * 0.045, 0.14, 0), v(s * 0.06, 0.27, 0.01), v(s * 0.085, 0.4, 0.03)],
                  [0.034, 0.042, 0.014],
                  6,
                );
            });
            m.part('icing', (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(s * 0.05, 0.18, -0.03), v(s * 0.075, 0.35, -0.008)], [0.018, 0.012], 5);
              ball(t, 0, 0.06, -0.115, 0.016, 1, 6, 3);
            });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.045, 0.095, -0.1, 0.015, 1, 6, 3);
              },
              shiny,
            );
          }),
        ),
    );
  },
});

/** Somebody small with a rod. He has never caught anything; there is nothing in there. */
export const gnome = piece({
  id: 'in_r003_3_gnome',
  name: 'Gnome and pool',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solidRound(0, 0, 0.6, 0.3);
    m.part(
      'pool+',
      (t) =>
        lathe(
          t,
          [p(0.55, 0.02), p(0.63, 0.08), p(0.63, 0.14), p(0.55, 0.2), p(0.49, 0.14), p(0.5, 0.03)],
          20,
        ),
      { gloss: 0.8 },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 10; i++)
          ball(t, cos(i * 0.628) * 0.59, 0.165, sin(i * 0.628) * 0.59, 0.045, 0.5, 6, 3);
      },
      { gloss: 0.8 },
    );
    m.part('lagoon+', (t) => disc(t, 0, 0.1, 0, 0.54, 20), { gloss: 1, casts: false });
    m.toy(
      {
        name: 'gnome',
        kind: 'once',
        secs: 3.2,
        sound: 'splash',
        says: ['A bite! No. A bath toy.', 'Shh, you’ll frighten the water.'],
      },
      () => {
        m.at({ at: [0.52, 0.18, 0.18], deg: 70 }, () => {
          m.part('denim', (t) => {
            lathe(t, [p(0, 0), p(0.13, 0), p(0.14, 0.1), p(0.09, 0.26), p(0, 0.28)], 12);
            for (const s of [-1, 1]) pipe(t, [v(s * 0.06, 0.05, -0.06), v(s * 0.07, 0.04, -0.24)], 0.045, 7);
          });
          m.part('shell-', (t) => {
            ball(t, 0, 0.36, -0.01, 0.09, 1, 10, 6);
            ball(t, 0, 0.35, -0.1, 0.028, 1, 6, 4);
          });
          m.part('snow', (t) =>
            lathe(t, [p(0.02, 0.12), p(0.075, 0.24), p(0.09, 0.33), p(0, 0.34)], 9, 0, -0.045),
          );
          m.part('poppy', (t) =>
            pipe(t, [v(0, 0.39, 0), v(0, 0.56, 0.02), v(0.02, 0.74, 0.06)], [0.115, 0.06, 0.008], 10),
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.036, 0.385, -0.088, 0.011, 1, 5, 3);
              for (const s of [-1, 1]) ball(t, s * 0.07, 0.04, -0.28, 0.05, 0.9, 7, 4);
            },
            { gloss: 0.7 },
          );
          m.part('wood', (t) => pipe(t, [v(0.1, 0.18, -0.1), v(0.02, 0.62, -0.58)], [0.014, 0.006], 5));
          m.part('snow', (t) => pipe(t, [v(0.02, 0.62, -0.58), v(0.02, -0.06, -0.58)], 0.004, 3), flat);
        });
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.5 }, () =>
          m.at({ at: [0.02, 0.1, 0.38 - 0.18], scale: 1.4 }, () => good(m, 'ducks', 0)),
        );
      },
    );
  },
});

/** The double-decker porch: they live on the porch and keep the garden indoors, where it is warm. */
const room: RoomRecipe = {
  v: 1,
  id: 'R003-3',
  name: 'Double-decker porch',
  w: 8,
  d: 5.9,
  h: 3,
  floor: 'stone',
  paper: 'planks',
  paint: { floor: 'stone', wood: 'oak' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.25, h: 2.25, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 2.2, w: 1.25, h: 1.5, up: 0.8 },
    { kind: 'window', wall: 'front', along: -2.2, w: 1.25, h: 1.5, up: 0.8 },
    { kind: 'window', wall: 'back', along: -2, w: 1.25, h: 1.35, up: 1.1 },
    { kind: 'window', wall: 'back', along: 2, w: 1.25, h: 1.35, up: 1.1 },
    { kind: 'door', wall: 'back', along: 0, w: 1.15, h: 2.1, up: 0.26, glass: true, c: 'tomato' },
    { kind: 'window', wall: 'left', along: -0.9, w: 1.25, h: 1.2 },
  ],
  pieces: [
    { p: 'in_r003_3_porch', wall: ['back', 0], o: { w: 7.9 } },
    { p: 'in_r003_3_swing', at: [2.3, 0.26, 2.05] },
    { p: 'in_rocker', at: [-1.45, 0.26, 2.05], deg: 15, o: { pillow: 'three' } },
    { p: 'in_pendant', at: [0.95, 0, 2.3], o: { kind: 'ball', drop: 0.8, skin: 'marigold', power: 1.3 } },
    { p: 'in_pendant', at: [-0.95, 0, 2.3], o: { kind: 'ball', drop: 0.8, skin: 'marigold', power: 1.3 } },
    { p: 'in_side_table', at: [-2.2, 0.26, 2.2], o: { on: 'tea' } },
    { p: 'in_plant', at: [3.55, 0.26, 2.5], o: { h: 0.8, kind: 2 } },
    { p: 'in_plant', at: [-3.55, 0.26, 2.5], o: { h: 0.9, kind: 9 } },
    { p: 'in_cat', at: [0.75, 0.26, 2.45], deg: -20, o: { pose: 'sitting', skin: 'ginger' } },
    { p: 'in_r003_3_lawn', at: [-0.15, 0, -0.95], o: { w: 4.7, d: 3, x: -0.55 } },
    { p: 'in_counter', wall: ['left', -0.9], o: { w: 2, skin: 'three', has: 'both' } },
    { p: 'in_r003_3_mower', at: [2.95, 0, -2.4], deg: 100 },
    { nook: 'table', at: [1.9, 0, 0.3] },
    { p: 'in_parasol', at: [1.9, 0.72, 0.3], o: { h: 2.2, r: 1.1, skin: 'one' } },
    { p: 'in_r003_3_plot', at: [-1.35, 0, 0.35], o: { w: 1.9 } },
    { p: 'in_r003_3_gnome', at: [-1.55, 0, -2.05], deg: 20 },
    { p: 'in_bed', wall: ['right', 1.8], o: { w: 1.4, l: 1.8, pattern: 'dots', head: 'bars' } },
    { nook: 'bed', wall: ['right', 0.1] },
    { nook: 'two', at: [0.32, 0.035, -1.05] },
  ],
};
export default room;

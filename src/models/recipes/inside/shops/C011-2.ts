import { candle, flatOutline, steam } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import { outline } from '../../../../inside/plan';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
  type Tris,
} from '../../../../inside/shapes';

/** The corner café is a cup; this is the inside of it, with the coffee still in. */

const shiny = { gloss: 1 };
const flat = { crease: 0, casts: false, gloss: 0.8 };

/** A heart, `s` across, as smooth as it was poured. */
const heart = (s: number, y0: number): P2[] =>
  Array.from({ length: 44 }, (_, i) => {
    const a = (i / 44) * 6.28318;
    const n = sin(a);
    const y = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a);
    return p((16 * n * n * n * s) / 32, y0 + (y * s) / 32);
  });

/** A flat ring between two outlines of as many corners. */
function ring(t: Tris, a: readonly P2[], b: readonly P2[], y: number): void {
  a.forEach((q, i) => {
    const k = (i + 1) % a.length;
    facing(
      t,
      [v(q[0], y, q[1]), v(a[k]![0], y, a[k]![1]), v(b[k]![0], y, b[k]![1]), v(b[i]![0], y, b[i]![1])],
      [0, 1, 0],
    );
  });
}

/** What the floor is: coffee, darker at the rim, with a heart poured into it. */
export const latte = piece({
  id: 'in_c011_2_latte',
  name: 'Coffee, with a heart in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Across', 8, 4, 14, 0.1),
    d: size('Back', 7, 4, 12, 0.1),
    s: size('Heart', 2.6, 1, 5, 0.1),
  },
  build(o, m) {
    const round = (k: number) => outline('round', o.w - k, o.d - k);
    m.part('coffee', (t) => ring(t, round(0.04), round(0.75), 0.006), flat);
    m.part('coffee+', (t) => ring(t, round(0.75), round(1.15), 0.006), flat);
    // The tide mark, and the froth along it.
    m.part(
      'coffee',
      (t) => {
        const a = round(0.03);
        a.forEach((q, i) => {
          const b = a[(i + 1) % a.length]!;
          facing(
            t,
            [v(q[0], 0, q[1]), v(b[0], 0, b[1]), v(b[0], 0.2, b[1]), v(q[0], 0.2, q[1])],
            [-q[0] - b[0], 0, -q[1] - b[1]],
          );
        });
      },
      { gloss: 0.9, casts: false },
    );
    m.part('cream2', (t) => {
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * 6.28318;
        const r = 0.05 + ((i * 7) % 5) * 0.014;
        ball(t, cos(a) * (o.w / 2 - 0.1), 0.17, sin(a) * (o.d / 2 - 0.1), r, 0.7, 8, 4);
      }
    });
    m.toy(
      {
        name: 'coffee',
        kind: 'once',
        secs: 3,
        sound: 'glug',
        tread: true,
        says: ['It’s only a floor. It only looks warm.', 'Poured by hand. It took a very tall ladder.'],
      },
      () => {
        for (const [i, k] of [1.34, 1].entries())
          m.part(i ? 'milk' : 'crema+', (t) => flatOutline(t, heart(o.s * k, -0.7), 0.012 + i * 0.006), flat);
        // Rings go out over it when it is trodden on.
        for (let i = 0; i < 3; i++)
          m.move({ k: 'flicker', at: [0, 0, -0.8], by: 0.12, rate: 1 + i * 0.4 }, () =>
            m.part('crema', (t) => hoop(t, 0, 0.02, -0.8, 0.3 + i * 0.34, 0.022, 26, 3), flat),
          );
      },
    );
  },
});

/** One lump, for sitting on. */
export const sugar = piece({
  id: 'in_c011_2_sugar',
  name: 'Sugar lump',
  shelf: 'seats',
  zero: 'middle',
  params: { s: size('How big', 0.46, 0.3, 0.8, 0.02), skin: skin('snow'), n: count('Lumps', 1, 1, 3) },
  build(o, m) {
    const s = o.s / 2;
    for (let i = 0; i < o.n; i++)
      m.at({ at: [i * 0.05, i * o.s, 0], deg: i * 24 }, () => {
        m.part(o.skin, (t) => soft(t, -s, s, 0, o.s, -s, s, 0.05), { gloss: 0.5 });
        m.part(
          `${o.skin}-`,
          (t) => {
            for (let k = 0; k < 9; k++) box9(t, k, s, o.s);
          },
          { casts: false },
        );
      });
    m.place([0, o.n * o.s, 0], 'eat', 'sit');
  },
});
/** Grains, sticking out of it here and there. */
function box9(t: Tris, k: number, s: number, h: number): void {
  const [a, b] = [((k * 5) % 9) / 9 - 0.44, ((k * 7) % 9) / 9];
  const y = 0.05 + b * (h - 0.1);
  if (k % 3 === 0) soft(t, a * s * 1.7, a * s * 1.7 + 0.04, y, y + 0.04, -s - 0.012, -s + 0.01, 0.006);
  else if (k % 3 === 1) soft(t, s - 0.01, s + 0.012, y, y + 0.04, a * s * 1.7, a * s * 1.7 + 0.04, 0.006);
  else
    soft(
      t,
      a * s * 1.7,
      a * s * 1.7 + 0.04,
      h - 0.01,
      h + 0.012,
      (b - 0.5) * s * 1.6,
      (b - 0.5) * s * 1.6 + 0.04,
      0.006,
    );
}

/** A cup the wrong way up, its saucer on its head for a table, and two small ones on that, the right way up. */
export const table = piece({
  id: 'in_c011_2_table',
  name: 'Cup table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('two') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [p(0, 0), p(0.36, 0), p(0.38, 0.03), p(0.33, 0.36), p(0.2, 0.6), p(0.2, 0.66), p(0, 0.66)],
          18,
        );
        pipe(t, bend([0.34, 0.16, 0], [0.62, 0.28, 0], [0.28, 0.5, 0], 6), 0.035, 7);
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => lathe(t, [p(0.369, 0.1), p(0.374, 0.13), p(0.358, 0.24), p(0.345, 0.27)], 18),
      shiny,
    );
    m.part(
      'snow',
      (t) =>
        lathe(t, [p(0.18, 0.66), p(0.42, 0.68), p(0.54, 0.74), p(0.55, 0.76), p(0.42, 0.71), p(0, 0.7)], 20),
      shiny,
    );
    for (const s of [1, -1])
      m.at({ at: [s * 0.2, 0.715, s * 0.08], deg: s * 60, scale: 1.3 }, () => {
        m.part(
          s > 0 ? 'one' : 'three',
          (t) => {
            lathe(
              t,
              [p(0.03, 0), p(0.055, 0.02), p(0.07, 0.08), p(0.062, 0.08), p(0.05, 0.03), p(0, 0.02)],
              12,
            );
            pipe(t, bend([0.065, 0.065, 0], [0.12, 0.05, 0], [0.056, 0.025, 0], 4), 0.009, 5);
          },
          shiny,
        );
        m.part('coffee', (t) => drum(t, 0, 0, 0.055, 0.062, 0.06, 12, 0), shiny);
        steam(m, 0, 0.1, 0, 1, 'snow', 0.8);
      });
    candle(m, 0, 0.7, -0.24, 0.2, 0.75);
  },
});

/** A teaspoon on a string with its bowl turned up, and a light in it. */
export const spoonLamp = piece({
  id: 'in_c011_2_lamp',
  name: 'Teaspoon lamp',
  shelf: 'lights',
  zero: 'ceiling',
  params: { drop: size('Hangs down', 0.7, 0.2, 2, 0.1) },
  build(o, m) {
    m.part('iron', (t) => pipe(t, [v(0, 0, 0), v(0, -o.drop, 0)], 0.009, 4), { casts: false });
    m.at({ at: [0, -o.drop, 0], tip: 18 }, () =>
      m.toy(
        {
          name: 'teaspoon',
          on: true,
          dusk: true,
          sound: 'chime',
          says: ['Stirred, not shaken.', 'Somebody has to dry these.'],
        },
        () => {
          m.part(
            'chrome',
            (t) => {
              lathe(
                t,
                [
                  p(0.05, -0.2),
                  p(0.13, -0.16),
                  p(0.17, -0.06),
                  p(0.175, 0),
                  p(0.16, -0.02),
                  p(0.1, -0.13),
                  p(0, -0.17),
                ],
                14,
                0,
                0,
              );
              pipe(t, [v(0.16, -0.01, 0), v(0.42, 0.06, 0), v(0.78, 0.08, 0)], [0.022, 0.018, 0.034], 6);
            },
            shiny,
          );
          m.part('bulb', (t) => ball(t, 0, -0.03, 0, 0.1, 1, 10, 6), { glow: 1 });
          m.lamp([0, -0.15, 0], 'amber', 1.15, 4.5);
        },
      ),
    );
  },
});

/** The spoon somebody left in. Tapped, it goes round once and rings on the rim. */
export const spoon = piece({
  id: 'in_c011_2_spoon',
  name: 'The spoon that was left in',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { h: size('Height', 3.6, 2, 5, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'spoon',
        kind: 'once',
        secs: 3,
        sound: 'ring',
        says: ['Ting. Everybody goes quiet for a speech.', 'It is holding the café up. Probably.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, -0.75], by: 0.05, every: 0.5 }, () =>
          m.at({ at: [0, 0, -0.78], lean: 12 }, () =>
            m.part(
              'chrome',
              (t) => {
                pipe(
                  t,
                  [v(0, -0.05, 0), v(0, o.h * 0.5, 0), v(0, o.h * 0.86, 0), v(0, o.h, 0)],
                  [0.07, 0.055, 0.1, 0.13],
                  9,
                );
              },
              shiny,
            ),
          ),
        ),
    );
    m.part('coffee+', (t) => hoop(t, 0, 0.012, -0.78, 0.2, 0.014, 14, 4), flat);
    m.solidRound(0, -0.72, 0.14, 2);
  },
});

/** A biscuit as big as a door, half way into the coffee. */
export const dunked = piece({
  id: 'in_c011_2_biscuit',
  name: 'Biscuit, dunked',
  shelf: 'show',
  zero: 'middle',
  params: { r: size('How big', 0.95, 0.5, 1.6, 0.05) },
  build(o, m) {
    const r = o.r;
    m.toy(
      {
        name: 'biscuit',
        kind: 'once',
        secs: 2.6,
        sound: 'splash',
        says: ['One second. Two seconds. Out!', 'Four seconds is too long. We have lost good biscuits.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.26, 0], every: 2.6 }, () =>
          m.at({ at: [0, r * 0.42, 0], lean: -10, tip: 8 }, () => {
            m.part(
              'bread',
              (t) => {
                const q: P2[] = Array.from({ length: 28 }, (_, i) => {
                  const a = (i / 28) * 6.28318;
                  const k = r * (i % 2 ? 0.965 : 1.02);
                  return p(cos(a) * k, sin(a) * k);
                });
                flatDisc(t, q, 0.13);
              },
              { gloss: 0.2 },
            );
            m.part('toast', (t) => {
              for (const [x, y] of [
                [-0.4, 0.2],
                [0, 0.42],
                [0.42, 0.22],
                [-0.2, -0.05],
                [0.24, -0.08],
                [0, 0.72],
                [-0.52, 0.55],
                [0.5, 0.58],
              ] as const)
                ball(t, x * r, y * r, -0.075, 0.05 * r + 0.01, 1, 7, 4);
            });
            m.part(
              'coffee',
              (t) => {
                const q: P2[] = [];
                for (let i = 0; i <= 14; i++) {
                  const a = 3.35 + (i / 14) * 2.72;
                  q.push(p(cos(a) * r * 1.0, sin(a) * r * 1.0));
                }
                for (let i = 0; i <= 6; i++) q.push(p(r * (0.96 - i * 0.32), r * (-0.2 + (i % 2) * 0.07)));
                flatDisc(t, q, 0.142);
              },
              { gloss: 0.7 },
            );
          }),
        ),
    );
    m.part('coffee', (t) => hoop(t, 0, 0.012, 0, r * 0.98, 0.03, 20, 4), flat);
  },
});
/** An outline stood up, its middle at z 0. */
function flatDisc(t: Tris, q: readonly P2[], thick: number): void {
  const n = q.length;
  const z = thick / 2;
  for (const s of [-1, 1])
    for (let i = 1; i + 1 < n; i++)
      facing(
        t,
        [v(q[0]![0], q[0]![1], s * z), v(q[i]![0], q[i]![1], s * z), v(q[i + 1]![0], q[i + 1]![1], s * z)],
        [0, 0, s],
      );
  q.forEach((a, i) => {
    const b = q[(i + 1) % n]!;
    facing(
      t,
      [v(a[0], a[1], -z), v(b[0], b[1], -z), v(b[0], b[1], z), v(a[0], a[1], z)],
      [a[0] + b[0], a[1] + b[1], 0],
    );
  });
}

/** Two marshmallows and a half, afloat. */
export const marshmallows = piece({
  id: 'in_c011_2_marshmallow',
  name: 'Marshmallow',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('icing'), s: size('How big', 0.42, 0.3, 0.8, 0.02) },
  build(o, m) {
    const r = o.s;
    m.toy(
      {
        name: 'marshmallow',
        kind: 'once',
        secs: 1.6,
        sound: 'boing',
        says: ['Boing.', 'It’s very hard to get out of.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.5 }, () =>
          m.part(
            o.skin,
            (t) =>
              lathe(
                t,
                [
                  p(0, 0),
                  p(r * 0.86, 0),
                  p(r, r * 0.22),
                  p(r, r * 0.8),
                  p(r * 0.86, r * 1.02),
                  p(0, r * 0.98),
                ],
                16,
              ),
            { gloss: 0.15 },
          ),
        ),
    );
    m.part('cream2', (t) => hoop(t, 0, 0.014, 0, r * 1.06, 0.035, 16, 4), flat);
    m.place([0, r * 0.98, 0], 'rest', 'sit');
  },
});

/** The sugar bowl, which is taken. */
export const mouse = piece({
  id: 'in_c011_2_mouse',
  name: 'Mouse in the sugar',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.part(
      'three',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.09, 0), p(0.17, 0.08), p(0.18, 0.17), p(0.165, 0.17), p(0.14, 0.1), p(0, 0.1)],
          14,
        ),
      shiny,
    );
    m.part('snow', (t) => drum(t, 0, 0, 0.1, 0.13, 0.155, 12, 0.02), { gloss: 0.2 });
    m.toy(
      {
        name: 'mouse',
        kind: 'once',
        secs: 2,
        sound: 'squeak',
        says: ['Decaf.', 'It only came in for one lump. That was in March.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.2 }, () => {
          m.part(
            'mist',
            (t) => {
              ball(t, 0, 0.17, 0, 0.085, 0.8, 9, 5);
              ball(t, 0, 0.23, -0.07, 0.06, 0.95, 8, 5);
              for (const s of [-1, 1]) ball(t, s * 0.05, 0.285, -0.055, 0.034, 1, 7, 4);
            },
            { gloss: 0.2 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.022, 0.245, -0.122, 0.009, 1, 5, 3);
            },
            shiny,
          );
          m.part('icing', (t) => {
            ball(t, 0, 0.225, -0.132, 0.011, 1, 5, 3);
            pipe(t, bend([0, 0.15, 0.07], [0.14, 0.13, 0.16], [0.16, 0.22, 0.05], 5), 0.009, 4);
          });
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C011-2',
  name: 'Corner café',
  w: 8.6,
  d: 7.4,
  h: 3.1,
  shape: 'round',
  floor: 'carpet',
  paper: 'half',
  paint: {
    floor: 'crema',
    floor2: 'crema',
    wall: 'snow',
    wall2: 'mintice',
    one: 'verdigris',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'We fill the floor up every Monday.',
    'Table for two? Mind the milk.',
    'The spoon was here when we moved in.',
    'Yes, it’s real coffee. Yes, all of it.',
    'Please don’t dunk the furniture.',
  ],
  openings: [
    { kind: 'door', wall: 0, w: 1.25, h: 2.3, top: 'arch', glass: true, c: 'teal' },
    { kind: 'window', wall: 12, w: 1.2, h: 1.3, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 10, w: 1.25, h: 1.35, up: 0.95, top: 'arch' },
    { kind: 'window', wall: 9, w: 1.25, h: 1.35, up: 0.95, top: 'arch' },
    { kind: 'window', wall: 4, w: 1.25, h: 1.35, up: 0.95, top: 'arch' },
    { kind: 'window', wall: 2, w: 1.2, h: 1.3, up: 0.9, top: 'arch' },
  ],
  pieces: [
    { p: 'in_c011_2_latte', at: [0, 0, 0], o: { w: 8.6, d: 7.4, s: 2.7 } },
    // The counter, and what goes on behind it.
    { p: 'in_till', at: [-0.95, 0, 1.55], deg: 12, o: { w: 1.6, skin: 'one', front: 'dots' } },
    { p: 'in_coffee_machine', at: [-1.2, 0.98, 1.62], deg: 12, o: { skin: 'two', w: 1 } },
    {
      p: 'in_glass_case',
      at: [0.95, 0, 1.5],
      deg: -10,
      o: { w: 1.9, of: 'cake', and: 'doughnuts', skin: 'one' },
    },
    { p: 'in_c011_2_mouse', at: [0.35, 1.08, 1.45] },
    { p: 'in_shelf', wall: [7, 0, 1.35], o: { w: 1.5, of: 'cups', n: 2 } },
    { p: 'in_menu', wall: [8, 0, 1.75], o: { w: 1.45, h: 0.95, of: 'cups' } },
    { p: 'in_menu', wall: [6, 0, 1.75], o: { w: 1.45, h: 0.95, of: 'cake' } },
    { p: 'in_c011_2_lamp', at: [-1.1, 0, 0.9], deg: 20 },
    { p: 'in_c011_2_lamp', at: [0.9, 0, 0.9], deg: 150, o: { drop: 0.9 } },
    // Round the rim: the spoon, the biscuit and what floats.
    { p: 'in_c011_2_spoon', wall: [5, 0.1] },
    { p: 'in_c011_2_biscuit', at: [3.1, 0, 1.0], deg: 22, o: { r: 0.95 } },
    { p: 'in_c011_2_marshmallow', at: [-3.35, 0, 0.35], o: { skin: 'icing' } },
    { p: 'in_c011_2_marshmallow', at: [-3.05, 0, -0.65], o: { skin: 'milk', s: 0.36 } },
    // Tables.
    { p: 'in_c011_2_table', at: [2.35, 0, -1.05], o: { skin: 'two' } },
    { p: 'in_c011_2_sugar', at: [1.55, 0, -1.25], deg: 80 },
    { p: 'in_c011_2_sugar', at: [3.05, 0, -0.7], deg: 20, o: { skin: 'crema' } },
    { p: 'in_c011_2_sugar', at: [2.5, 0, -1.9], deg: 170 },
    { p: 'in_c011_2_table', at: [-1.85, 0, -1.45], deg: 160, o: { skin: 'three' } },
    { p: 'in_c011_2_sugar', at: [-1.05, 0, -1.35], deg: 95 },
    { p: 'in_c011_2_sugar', at: [-2.45, 0, -1.95], deg: -130, o: { skin: 'crema' } },
  ],
};
export default room;

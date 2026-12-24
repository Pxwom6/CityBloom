import { catSitting } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';

/** The firehouse: beds upstairs, a pole down, boots that can't wait, and one candle being taken very seriously. */

const shiny = { gloss: 1 };

/** Boots with the trousers already in them, so that you can jump straight in. They would rather not wait for you. */
export const boots = piece({
  id: 'in_firestation_boots',
  name: 'Boots, ready to jump into',
  shelf: 'storage',
  zero: 'back',
  params: { n: count('Pairs', 5, 1, 8), skin: skin('sunflower') },
  build(o, m) {
    const w = o.n * 0.62;
    m.part('wood', (t) => soft(t, -w / 2, w / 2, 0, 0.1, -0.6, -0.02, 0.02), { gloss: 0.4 });
    m.toy(
      {
        name: 'boots',
        kind: 'once',
        secs: 2.4,
        sound: 'thump',
        says: ['Left, right, left, right. Nobody’s in them.', 'They always get to the engine first.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = (i - (o.n - 1) / 2) * 0.62;
          for (const s of [-1, 1])
            m.move(
              { k: 'bob', way: [0, 0.12, -0.03], every: 0.6, phase: (s > 0 ? 0 : 0.5) + i * 0.09 },
              () => {
                m.part(
                  'ink',
                  (t) => {
                    soft(t, x + s * 0.12 - 0.085, x + s * 0.12 + 0.085, 0.1, 0.24, -0.52, -0.14, 0.05);
                    drum(t, x + s * 0.12, -0.24, 0.2, 0.42, 0.1, 10, 0.02);
                  },
                  { gloss: 0.9 },
                );
                m.part('neonyellow', (t) => drum(t, x + s * 0.12, -0.24, 0.36, 0.41, 0.104, 10, 0.006), {
                  gloss: 0.5,
                });
                // Trousers, let down round them.
                m.part(
                  o.skin,
                  (t) => {
                    for (let k = 0; k < 3; k++)
                      drum(
                        t,
                        x + s * 0.12,
                        -0.24,
                        0.41 + k * 0.07,
                        0.5 + k * 0.07,
                        0.135 - (k % 2) * 0.02,
                        10,
                        0.035,
                      );
                  },
                  { gloss: 0.1 },
                );
              },
            );
        }
        m.part(
          'tomato',
          (t) => {
            for (let i = 0; i < o.n; i++) {
              const x = (i - (o.n - 1) / 2) * 0.62;
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend([x + s * 0.17, 0.62, -0.22], [x + s * 0.3, 0.5, -0.36], [x + s * 0.1, 0.44, -0.4], 4),
                  0.016,
                  4,
                );
            }
          },
          { gloss: 0.2 },
        );
      },
    );
  },
});

/** A tree in a tub, for practice, and the cat who runs the course. */
export const cat = piece({
  id: 'in_firestation_cat',
  name: 'Cat up a practice tree',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.3, 1.4, 3.2, 0.1), skin: skin('ginger') },
  build(o, m) {
    const { h } = o;
    m.part(
      'tomato',
      (t) => lathe(t, [p(0, 0), p(0.3, 0), p(0.38, 0.4), p(0.33, 0.4), p(0.3, 0.32), p(0, 0.32)], 14),
      { gloss: 0.6 },
    );
    m.part('oak', (t) => {
      pipe(t, [v(0, 0.3, 0), v(0.03, h * 0.5, 0), v(0, h * 0.8, 0)], [0.09, 0.075, 0.06], 8);
      pipe(t, [v(0.02, h * 0.5, 0), v(-0.5, h * 0.66, -0.06)], [0.06, 0.045], 6);
    });
    m.part(
      'leaf',
      (t) => {
        ball(t, 0.08, h * 0.88, 0.05, 0.42, 0.8, 10, 6);
        ball(t, 0.36, h * 0.74, -0.04, 0.3, 0.8, 9, 5);
        ball(t, -0.18, h * 0.99, 0, 0.28, 0.8, 9, 5);
      },
      { gloss: 0.05 },
    );
    // The ladder, which is not needed.
    m.part(
      'butter',
      (t) => {
        for (const s of [-1, 1])
          pipe(t, [v(-0.72 + s * 0.13, 0, -0.62), v(-0.52 + s * 0.13, h * 0.64, -0.12)], 0.024, 5);
        for (let i = 1; i < 6; i++) {
          const k = i / 6;
          pipe(
            t,
            [
              v(-0.85 + k * 0.2, h * 0.64 * k, -0.62 + k * 0.5),
              v(-0.59 + k * 0.2, h * 0.64 * k, -0.62 + k * 0.5),
            ],
            0.018,
            5,
          );
        }
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 3.4,
        sound: 'meow',
        says: [
          'She gets down by herself. Then she goes back up. It’s good practice.',
          'Rescued nine hundred times. Undefeated.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [-0.36, -h * 0.62, -0.42], time: 1.1 }, () =>
          m.at({ at: [-0.4, h * 0.67, -0.08], deg: 20, scale: 1.25 }, () => catSitting(m, o.skin)),
        ),
    );
    m.place([-0.4, 0, -1.25], 'watch', 'stand', 180);
  },
});

/** Hoses hung up to dry from the tower, and one sock. The last of the water goes to a duck. */
export const hoses = piece({
  id: 'in_firestation_hoses',
  name: 'Hoses, drying',
  shelf: 'civic',
  zero: 'ceiling',
  params: { n: count('How many', 5, 2, 8), long: size('How long', 2.7, 1, 4, 0.1) },
  build(o, m) {
    const w = o.n * 0.3;
    m.part('metal', (t) => pipe(t, [v(-w / 2 - 0.15, -0.14, 0), v(w / 2 + 0.15, -0.14, 0)], 0.045, 7), shiny);
    m.toy(
      {
        name: 'hoses',
        kind: 'once',
        secs: 3,
        sound: 'glug',
        says: ['Spaghetti night.', 'One of these is a sock. It’s been to more fires than you have.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = (i - (o.n - 1) / 2) * 0.3;
          const l = o.long * (0.82 + ((i * 3) % 4) * 0.06);
          m.move(
            {
              k: 'swing',
              axis: [0, 0, 1],
              at: [x, -0.14, 0],
              by: 0.05,
              every: 1.7 + i * 0.12,
              phase: i * 0.2,
            },
            () => {
              if (i === 1) {
                m.part(
                  'neongreen',
                  (t) => {
                    pipe(
                      t,
                      [v(x, -0.14, 0), v(x, -0.62, 0), v(x + 0.05, -0.7, -0.02), v(x + 0.18, -0.72, -0.02)],
                      [0.075, 0.07, 0.075, 0.06],
                      8,
                    );
                  },
                  { gloss: 0 },
                );
                return;
              }
              m.part(
                i % 2 ? 'linen' : 'one',
                (t) =>
                  pipe(
                    t,
                    [
                      v(x - 0.06, -l * 0.6, 0.05),
                      v(x - 0.05, -0.12, 0.03),
                      v(x, -0.06, 0),
                      v(x + 0.05, -0.12, -0.03),
                      v(x + 0.05, -l, -0.03),
                    ],
                    0.05,
                    7,
                  ),
                { gloss: 0.2 },
              );
              m.part(
                'brass',
                (t) =>
                  pipe(
                    t,
                    [
                      v(x + 0.05, -l + 0.02, -0.03),
                      v(x + 0.05, -l - 0.12, -0.03),
                      v(x + 0.05, -l - 0.26, -0.03),
                    ],
                    [0.066, 0.055, 0.035],
                    8,
                  ),
                shiny,
              );
            },
          );
        }
      },
    );
  },
});

/** One small cake with one candle, on a stool; three hoses are trained on it, and a bucket stands by. */
export const candleWatch = piece({
  id: 'in_firestation_candle',
  name: 'One candle, watched',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('snow') },
  build(o, m) {
    m.part(
      'wood',
      (t) => {
        drum(t, 0, 0, 0.5, 0.57, 0.34, 16, 0.02);
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [
              v(cos(i * 2.09) * 0.2, 0.52, sin(i * 2.09) * 0.2),
              v(cos(i * 2.09) * 0.29, 0, sin(i * 2.09) * 0.29),
            ],
            0.03,
            5,
          );
      },
      { gloss: 0.4 },
    );
    m.part(o.skin, (t) => drum(t, 0, 0, 0.57, 0.6, 0.27, 18, 0.01), shiny);
    m.part('toast', (t) => drum(t, 0, 0, 0.6, 0.76, 0.2, 16, 0.02));
    m.part(
      'icing',
      (t) => {
        drum(t, 0, 0, 0.75, 0.82, 0.21, 16, 0.03);
        for (let i = 0; i < 8; i++)
          ball(t, cos(i * 0.785) * 0.18, 0.745, sin(i * 0.785) * 0.18, 0.045, 1, 6, 4);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'candle',
        on: true,
        sound: 'match',
        says: ['Everybody ready? …Happy birthday.', 'Stand back. We’re professionals.'],
      },
      () => {
        m.part('icing-', (t) => drum(t, 0, 0, 0.81, 1.0, 0.03, 8, 0.006));
        m.move({ k: 'flicker', at: [0, 1.01, 0], by: 0.2, rate: 7 }, () =>
          m.part('flame', (t) => ball(t, 0, 1.07, 0, 0.045, 1.6, 8, 6), { glow: 1, casts: false }),
        );
        m.lamp([0, 1.15, 0], 'flame', 0.7, 3);
      },
    );
    for (const a of [0.5, 2.3, 4.2]) {
      const [c, s] = [cos(a), sin(a)];
      const from: V3 = v(c * 1.0, 0.42, s * 1.0);
      m.part(
        'tomato',
        (t) => {
          drum(t, c * 1.06, s * 1.06, 0, 0.36, 0.1, 10, 0.03);
        },
        { gloss: 0.9 },
      );
      m.part(
        'ink',
        (t) => {
          drum(t, c * 1.06, s * 1.06, 0.36, 0.43, 0.045, 8, 0.01);
          pipe(t, [from, v(c * 0.78, 0.6, s * 0.78)], [0.022, 0.05], 7);
        },
        { gloss: 0.8 },
      );
    }
  },
});

/** A white line and a chequered mat for the engine to stop on, with a tennis ball on a string to tell it when. */
export const bay = piece({
  id: 'in_firestation_bay',
  name: 'The engine’s place',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 3, 1.6, 5, 0.1), d: size('Length', 5.6, 2, 8, 0.1) },
  build(o, m) {
    const flat = { crease: 0, casts: false, gloss: 0.3 };
    m.part(
      'sunflower',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 9; i++) {
            const [z0, z1] = [-o.d / 2 + (i * o.d) / 9, -o.d / 2 + ((i + 0.62) * o.d) / 9];
            const x = s * o.w * 0.5;
            facing(
              t,
              [
                v(x - 0.08, 0.008, z0),
                v(x + 0.08, 0.008, z0 + 0.12),
                v(x + 0.08, 0.008, z1 + 0.12),
                v(x - 0.08, 0.008, z1),
              ],
              [0, 1, 0],
            );
          }
      },
      flat,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'firestation',
  name: 'Hose-tower firehouse',
  w: 13,
  d: 8,
  h: 4.1,
  floor: 'concrete',
  paper: 'half',
  paint: {
    floor: 'concrete',
    floor2: 'gravel',
    wall2: 'tomato',
    two: 'lagoon',
    three: 'sunflower',
    trim: 'ivory',
  },
  says: [
    'Forty-one seconds, sock to siren.',
    'It was only toast. It’s always toast.',
    'I’ve never used the stairs. Are there stairs?',
    'We water the park on quiet days. Quite hard.',
    'Mind the dog. She outranks you.',
  ],
  openings: [
    { kind: 'gap', wall: 'front', along: 3.4, w: 3.4, h: 3.2 },
    { kind: 'door', wall: 'front', along: 1.6, w: 1.2, h: 2.2, c: 'tomato' },
    { kind: 'window', wall: 'back', along: -4.7, w: 1.4, h: 1.9, up: 1.5, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'back', along: 1.6, w: 1.2, h: 1, up: 2.65, top: 'arch' },
    { kind: 'window', wall: 'back', along: 4.6, w: 1.2, h: 1, up: 2.65, top: 'arch' },
    { kind: 'window', wall: 'left', along: 1.7, w: 1.4, h: 1.9, up: 1.5, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.7, w: 1.4, h: 1.9, up: 1.5, top: 'arch', bars: 'grid' },
  ],
  pieces: [
    // The engine in its bay.
    { p: 'in_firestation_bay', at: [3.4, 0, -1.1], o: { w: 3.1, d: 5.6 } },
    { p: 'in_fire_engine', at: [3.4, 0, -0.95], o: { l: 5, of: 'ladder', skin: 'tomato' } },
    { p: 'in_firestation_hoses', at: [5.2, 0, 2.7], o: { n: 5, long: 2.6 } },
    { p: 'in_pond', at: [5.2, 0, 2.75], o: { w: 1.3, d: 0.9, who: 'duck', edge: 'brass', n: 1 } },
    { p: 'in_neon', wall: ['left', 0, 2.9], o: { of: 'bolt', s: 0.9, c: 'neonyellow', c2: 'neonpink' } },
    // Upstairs: two beds, still warm. The way down is quicker than the way up.
    {
      p: 'in_platform',
      wall: ['back', 3.1],
      o: { w: 6.6, d: 2.9, h: 2.1, up: 'stairs left', hole: true, skin: 'larch', fence: 'tomato' },
    },
    { p: 'in_pole', at: [-0.42, 0, 1.72], o: { h: 4.1 } },
    {
      p: 'in_bed',
      wall: ['back', 3.25, 2.1],
      o: { w: 1, l: 1.7, quilt: 'two', pattern: 'stripes', head: 'bars', skin: 'metal' },
    },
    {
      p: 'in_bed',
      wall: ['back', 4.75, 2.1],
      o: { w: 1, l: 1.7, quilt: 'three', pattern: 'stripes', head: 'bars', skin: 'metal' },
    },
    { p: 'in_side_table', at: [-4, 2.1, 3.65], o: { on: 'lamp' } },
    // Under it: dinner, which has gone cold since Tuesday.
    { p: 'in_counter', wall: ['back', 4.3], o: { w: 2.4, skin: 'two', has: 'hob' } },
    { p: 'in_fridge', wall: ['back', 2.5], o: { who: 'cat', skin: 'three' } },
    { p: 'in_table', at: [-3.6, 0, 1.45], o: { w: 2, laid: 'dinner', places: 4 } },
    // Ready to go.
    { p: 'in_firestation_boots', wall: ['right', 1.5], o: { n: 5 } },
    { p: 'in_panel', at: [0.75, 0, -0.35], deg: 18, o: { w: 1, kind: 'one red button', skin: 'three' } },
    { p: 'in_firestation_candle', at: [-3.3, 0, -1.7] },
    { p: 'in_firestation_cat', at: [1.45, 0, 1.75], o: { h: 2.2 } },
    { p: 'in_dog', at: [0.9, 0, -2.15], deg: 15, o: { spots: true, skin: 'dalmatian' } },
    { p: 'in_bell', at: [1.45, 0, 0.3], o: { r: 0.26, drop: 0.7, rope: 1.6 } },
    { p: 'in_pendant', at: [-3.4, 1.98, 1.6], o: { drop: 0.35, skin: 'tomato' } },
    { p: 'in_pendant', at: [3.4, 0, 0], o: { drop: 0.7, skin: 'three' } },
    { p: 'in_doormat', at: [1.6, 0, -3.6], o: { w: 1.1 } },
  ],
};
export default room;

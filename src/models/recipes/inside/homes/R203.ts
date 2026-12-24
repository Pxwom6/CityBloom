import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  box,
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
import { around, bedding, disc, flat, hedge, leaf, lit, matt, satin, shiny } from './_tower';

/** The lawn, mown in stripes, with the daisies left standing. */
export const lawn = piece({
  id: 'in_r203_lawn',
  name: 'Lawn in stripes',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 9, 2, 14, 0.1), d: size('Depth', 6, 2, 9, 0.1) },
  build(o, m) {
    const n = Math.round(o.w / 0.62);
    m.part(
      'lettuce+',
      (t) => {
        for (let i = 0; i < n; i += 2) {
          const [a, b] = [-o.w / 2 + (i * o.w) / n, -o.w / 2 + ((i + 1) * o.w) / n];
          facing(
            t,
            [v(a, 0.008, -o.d / 2), v(b, 0.008, -o.d / 2), v(b, 0.008, o.d / 2), v(a, 0.008, o.d / 2)],
            [0, 1, 0],
          );
        }
      },
      { ...flat, gloss: 0 },
    );
    const spots = Array.from({ length: 18 }, (_, i): [number, number] => [
      (((i * 0.618) % 1) - 0.5) * o.w * 0.92,
      (((i * 0.37 + 0.2) % 1) - 0.5) * o.d * 0.9,
    ]);
    m.part('snow', (t) => spots.forEach(([x, z]) => disc(t, x, 0.035, z, 0.065, 7)), flat);
    m.part('sunflower', (t) => spots.forEach(([x, z]) => disc(t, x, 0.042, z, 0.028, 6)), flat);
  },
});

/** The hill: three steps of it with a hedge round each, as outside, and at the top somebody's bed. */
export const hill = piece({
  id: 'in_r203_hill',
  name: 'Hill with a bed on it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { quilt: skin('two', 'Quilt') },
  build(o, m) {
    // (From the back left corner: x is to the left, z to the back.)
    const steps: [number, number, number][] = [
      [-3.75, -2.95, 0.3],
      [-3.1, -2.5, 0.6],
      [-2.45, -2.05, 0.9],
    ];
    const gap = [-1.35, -0.55] as const;
    steps.forEach(([x0, z0, y], i) => {
      m.part('wood', (t) => soft(t, x0, 0, y - 0.3, y - 0.05, z0, 0, 0.03, true), { gloss: 0.2 });
      m.part(
        i % 2 ? 'lettuce+' : 'lettuce',
        (t) => soft(t, x0 - 0.03, 0, y - 0.08, y, z0 - 0.03, 0, 0.03),
        matt,
      );
      m.step(x0, 0, z0, 0, y);
      const h = 0.24;
      hedge(m, x0, gap[0], y, h, z0, z0 + 0.17);
      hedge(m, gap[1], -0.02, y, h, z0, z0 + 0.17);
      hedge(m, x0, x0 + 0.17, y, h, z0 + 0.17, -0.02);
      m.solid(x0, gap[0], z0, z0 + 0.17, y + 0.42, y);
      m.solid(gap[1], -0.02, z0, z0 + 0.17, y + 0.42, y);
      m.solid(x0, x0 + 0.17, z0 + 0.17, -0.02, y + 0.42, y);
    });
    // The bed, with a hedge at its head.
    m.at({ at: [-1.12, 0.9, -0.24] }, () => {
      m.part('wood', (t) => soft(t, -0.8, 0.8, 0, 0.16, -1.7, 0, 0.03), { gloss: 0.3 });
      bedding(m, 1.5, 1.66, 0.14, o.quilt, { kind: 'dots', c2: 'snow' });
      m.solid(-0.8, 0.8, -1.7, 0.2, 0.6);
    });
    hedge(m, -2.0, -0.24, 0.9, 1.0, -0.22, -0.02);
    m.part(
      'two',
      (t) => {
        for (let i = 0; i < 8; i++)
          ball(t, -1.86 + i * 0.21, 1.3 + 0.22 * ((i * 3) % 3), -0.23, 0.05, 1, 7, 4);
      },
      matt,
    );
  },
});

/** A gate for a bedroom door. Shut it, or the sheep get in. */
export const gate = piece({
  id: 'in_r203_gate',
  name: 'Garden gate',
  shelf: 'civic',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 0.8, 0.5, 1.6, 0.05), skin: skin('snow') },
  build(o, m) {
    const w = o.w / 2;
    m.part(
      'wood',
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, s * (w + 0.06) - 0.05, s * (w + 0.06) + 0.05, 0, 0.92, -0.05, 0.05, 0.02);
          ball(t, s * (w + 0.06), 0.96, 0, 0.055, 1, 8, 5);
        }
      },
      satin,
    );
    m.toy(
      {
        name: 'gate',
        sound: 'creak',
        on: true,
        says: ['Please shut it, or the sheep gets in.', 'The sheep has its own key.'],
      },
      () =>
        m.move({ k: 'open', axis: [0, 1, 0], at: [w, 0, 0], by: 1.75 }, () =>
          m.part(
            o.skin,
            (t) => {
              for (let i = 0; i < 5; i++) {
                const x = -w + 0.07 + (i * (o.w - 0.14)) / 4;
                soft(
                  t,
                  x - 0.045,
                  x + 0.045,
                  0.1,
                  0.7 + 0.12 * (1 - Math.abs(i - 2) / 2),
                  -0.025,
                  0.025,
                  0.02,
                );
              }
              for (const y of [0.24, 0.56])
                soft(t, -w + 0.02, w - 0.02, y - 0.035, y + 0.035, -0.045, -0.02, 0.012);
            },
            satin,
          ),
        ),
    );
  },
});

/** The sheep who mows. It has eaten there, too, but that was before it had the job. */
export const sheep = piece({
  id: 'in_r203_sheep',
  name: 'Sheep with a mower',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How wide it goes round', 0.95, 0.6, 1.8, 0.05), skin: skin('tomato', 'Mower') },
  build(o, m) {
    m.toy(
      {
        name: 'sheep',
        on: true,
        sound: 'whirr',
        says: [
          'Baa. (It’s on a break.)',
          'It does the edges with its teeth.',
          'It counts people to get to sleep.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.055 }, () =>
          m.at({ at: [-o.r, 0, 0], scale: 1.15 }, () => {
            // (It goes towards −z.)
            m.move({ k: 'bob', way: [0, 0.035, 0], every: 0.42 }, () => {
              m.part(
                'milk',
                (t) => {
                  ball(t, 0, 0.46, 0.12, 0.27, 0.88, 11, 7);
                  around(9, (c, s, i) =>
                    ball(t, c * 0.2, 0.5 + 0.13 * ((i % 3) - 1), 0.12 + s * 0.26, 0.125, 1, 7, 4),
                  );
                  ball(t, 0, 0.7, 0.05, 0.13, 0.8, 8, 4);
                  ball(t, 0, 0.78, -0.16, 0.1, 0.75, 8, 4);
                  ball(t, 0, 0.5, 0.42, 0.075, 1, 7, 4);
                },
                matt,
              );
              m.part(
                'slate',
                (t) => {
                  pipe(t, [v(0, 0.68, -0.13), v(0, 0.6, -0.31)], [0.11, 0.075], 9);
                  for (const s of [-1, 1])
                    pipe(t, [v(s * 0.09, 0.7, -0.16), v(s * 0.2, 0.66, -0.13)], [0.035, 0.02], 6);
                },
                matt,
              );
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.06, 0.705, -0.24, 0.038, 1, 7, 5);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.058, 0.702, -0.269, 0.019, 1, 6, 4);
                },
                shiny,
              );
              m.part('leaf', (t) =>
                pipe(t, bend([0.05, 0.57, -0.36], [0.14, 0.52, -0.42], [0.2, 0.58, -0.42], 3), 0.01, 4),
              );
            });
            for (const [x, z, ph] of [
              [-0.13, -0.05, 0],
              [0.13, -0.05, 0.5],
              [-0.13, 0.3, 0.5],
              [0.13, 0.3, 0],
            ] as const)
              m.move({ k: 'swing', axis: [1, 0, 0], at: [x, 0.3, z], by: 0.32, every: 0.84, phase: ph }, () =>
                m.part('slate', (t) => pipe(t, [v(x, 0.32, z), v(x, 0.02, z)], [0.045, 0.04], 6), matt),
              );
            // The mower, before it.
            m.part(
              'steel',
              (t) => {
                for (const s of [-1, 1])
                  pipe(t, [v(s * 0.13, 0.55, -0.36), v(s * 0.15, 0.16, -0.72)], 0.018, 5);
                pipe(t, [v(-0.17, 0.55, -0.36), v(0.17, 0.55, -0.36)], 0.024, 6);
              },
              shiny,
            );
            m.part(
              o.skin,
              (t) => {
                soft(t, -0.24, 0.24, 0.12, 0.27, -0.95, -0.62, 0.05);
                pipe(t, [v(-0.12, 0.27, -0.78), v(0.12, 0.27, -0.78)], 0.075, 8);
              },
              shiny,
            );
            for (const s of [-1, 1])
              m.move({ k: 'spin', axis: [1, 0, 0], at: [s * 0.27, 0.12, -0.8], rate: -0.7 }, () => {
                m.part('ink', (t) => pipe(t, [v(s * 0.25, 0.12, -0.8), v(s * 0.31, 0.12, -0.8)], 0.12, 12), {
                  gloss: 0.4,
                });
                m.part('snow', (t) => box(t, s * 0.315 - 0.004, s * 0.315 + 0.004, 0.05, 0.19, -0.82, -0.78));
              });
            for (let i = 0; i < 4; i++)
              m.move({ k: 'ride', way: [0.1 * (i % 2 ? 1 : -1), 0.34, 0.24], every: 0.7, phase: i / 4 }, () =>
                m.part('leaf', (t) => ball(t, -0.12 + i * 0.08, 0.3, -0.7, 0.03, 0.6, 5, 3)),
              );
          }),
        ),
    );
  },
});

/** The picnic that never ends: sausages out of a basket, and the ants' share on its way home. */
export const basket = piece({
  id: 'in_r203_picnic',
  name: 'Picnic basket',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { ants: count('Ants', 6, 0, 12) },
  build(o, m) {
    m.solid(-0.36, 0.36, -0.24, 0.24, 0.5);
    m.part(
      'crust',
      (t) => {
        soft(t, -0.34, 0.34, 0, 0.3, -0.22, 0.22, 0.04);
        pipe(t, bend([-0.32, 0.28, 0], [0, 0.92, 0], [0.32, 0.28, 0], 8), 0.028, 6);
      },
      matt,
    );
    m.part(
      'crust-',
      (t) => {
        for (const y of [0.08, 0.18, 0.28]) {
          box(t, -0.35, 0.35, y - 0.012, y + 0.012, -0.232, -0.215);
          box(t, -0.352, -0.335, y - 0.012, y + 0.012, -0.22, 0.22);
        }
      },
      flat,
    );
    m.part(
      'tomato',
      (t) => {
        soft(t, -0.3, 0.12, 0.28, 0.33, -0.18, 0.18, 0.02);
        facing(t, [v(-0.26, 0.31, -0.235), v(0.02, 0.31, -0.235), v(-0.12, 0.08, -0.245)], [0, 0, -1]);
      },
      matt,
    );
    m.toy(
      {
        name: 'picnic basket',
        sound: 'pop',
        says: [
          'There’s always one more.',
          'It’s been the same picnic since May.',
          'Sausages, sausages, sausages, and a plum.',
        ],
      },
      () =>
        // (A string of them, climbing out.)
        m.move({ k: 'open', way: [0, 0.85, 0] }, () =>
          m.part(
            'terracotta',
            (t) => {
              for (let i = 0; i < 6; i++) {
                const y = 0.2 - i * 0.16;
                const x = 0.2 + 0.03 * sin(i * 1.3);
                pipe(
                  t,
                  [
                    v(x, y + 0.085, 0),
                    v(x + 0.012, y + 0.055, -0.01),
                    v(x + 0.012, y - 0.045, -0.01),
                    v(x, y - 0.075, 0),
                  ],
                  [0.02, 0.062, 0.062, 0.02],
                  8,
                );
              }
            },
            shiny,
          ),
        ),
    );
    m.part('bread', (t) => pipe(t, [v(-0.16, 0.3, 0.06), v(-0.24, 0.62, 0.1)], [0.05, 0.04], 7), matt);
    m.part(
      'sage',
      (t) =>
        pipe(
          t,
          [v(0.02, 0.26, 0.1), v(0.02, 0.5, 0.1), v(0.02, 0.56, 0.1), v(0.02, 0.66, 0.1)],
          [0.05, 0.05, 0.022, 0.022],
          8,
        ),
      shiny,
    );
    // The ants, in a row, with the crumbs, and one with the cake.
    const L = 2.2;
    for (let i = 0; i < o.ants; i++)
      m.move(
        { k: 'ride', way: [-L, 0, -0.35], every: 11, phase: i / Math.max(1, o.ants) },
        () =>
          m.at({ at: [L - 0.9, 0, -0.42], deg: 81, scale: 1.5 }, () => {
            m.part(
              'choc-',
              (t) => {
                for (const [y, z, r] of [
                  [0.05, 0, 0.026],
                  [0.055, 0.055, 0.034],
                  [0.06, -0.05, 0.026],
                ] as const)
                  ball(t, 0, y, z, r, 1, 6, 4);
                for (const s of [-1, 1])
                  for (const z of [-0.02, 0.03]) pipe(t, [v(0, 0.05, z), v(s * 0.05, 0.005, z)], 0.006, 3);
              },
              satin,
            );
            if (i === 2) {
              m.part('icing', (t) => drum(t, 0, 0, 0.09, 0.19, 0.1, 10, 0.02), satin);
              m.part('jam', (t) => ball(t, 0, 0.21, 0, 0.03, 1, 6, 4), shiny);
            } else if (i % 2 === 0)
              m.part(i % 4 ? 'cheese' : 'bread', (t) => drum(t, 0, 0, 0.09, 0.12, 0.07, 9, 0.01), satin);
          }),
        false,
      );
  },
});

/** Fireflies in a jar, who may go home whenever they like. */
export const jar = piece({
  id: 'in_r203_jar',
  name: 'Jar of fireflies',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part('oak', (t) => drum(t, 0, 0, 0, 0.42, 0.24, 12, 0.03, 0.22), matt);
    m.part('larch', (t) => disc(t, 0, 0.424, 0, 0.2, 12), flat);
    m.at({ at: [0, 0.42, 0], scale: 1.3 }, () => {
      m.part(
        'ice',
        (t) =>
          lathe(
            t,
            [p(0, 0.01), p(0.15, 0.01), p(0.17, 0.08), p(0.17, 0.32), p(0.11, 0.4), p(0.12, 0.44)],
            14,
          ),
        { clear: true, gloss: 1 },
      );
      m.toy(
        {
          name: 'fireflies',
          sound: 'chime',
          dusk: true,
          says: ['The lid’s off. They just like it.', 'They blink good night, each to each.'],
        },
        () => {
          for (let i = 0; i < 9; i++) {
            const [x, y, z] = [cos(i * 2.4) * 0.09, 0.1 + ((i * 3) % 7) * 0.045, sin(i * 2.4) * 0.09];
            const out: V3 =
              i > 4 ? [cos(i * 1.9) * 0.55, 0.45, sin(i * 1.9) * 0.5] : [0.05 * (i % 2 ? 1 : -1), 0.08, 0.04];
            m.move({ k: 'bob', way: out, every: 2.4 + i * 0.35, phase: i / 7 }, () =>
              m.part('neonyellow', (t) => ball(t, x, y, z, 0.034, 1, 6, 4), lit),
            );
          }
          m.lamp([0, 0.45, -0.1], 'neonyellow', 1, 4.4);
        },
      );
    });
  },
});

/** A sunflower that is a street lamp for the hill. */
export const flower = piece({
  id: 'in_r203_sunflower',
  name: 'Sunflower lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How tall', 1.9, 0.8, 3, 0.1) },
  build(o, m) {
    const h = o.h;
    m.part(
      'leaf-',
      (t) => pipe(t, bend([0, 0, 0], [0.05, h * 0.6, 0.1], [0, h, -0.02], 7), [0.045, 0.04, 0.035], 7),
      matt,
    );
    m.part(
      'leaf',
      (t) => {
        for (const [y, s] of [
          [0.35, 1],
          [0.55, -1],
        ] as const)
          leaf(
            t,
            bend([0, h * y, 0.05], [s * 0.2, h * y + 0.2, 0], [s * 0.44, h * y + 0.05, -0.04], 5),
            0.24,
            [0, 0.2, 1],
          );
      },
      matt,
    );
    m.toy(
      {
        name: 'sunflower',
        sound: 'click',
        dusk: true,
        says: ['It turns to face the fridge.', 'Lights-out is when it says.'],
      },
      () =>
        m.at({ at: [0, h, -0.03], lean: 28, scale: 1.15 }, () => {
          m.part(
            'sunflower',
            (t) =>
              around(14, (c, s) =>
                leaf(
                  t,
                  [v(c * 0.13, s * 0.13, 0), v(c * 0.24, s * 0.24, -0.03), v(c * 0.35, s * 0.35, 0.01)],
                  0.14,
                  [-s, c, 0],
                  0,
                ),
              ),
            { glow: 0.45, casts: false },
          );
          m.part('choc', (t) => pipe(t, [v(0, 0, 0.05), v(0, 0, -0.05)], 0.17, 16), matt);
          m.part('bulb', (t) => around(8, (c, s) => ball(t, c * 0.09, s * 0.09, -0.06, 0.028, 1, 6, 4)), lit);
          m.lamp([0, 0, -0.35], 'bulb', 1.2, 5.2);
        }),
    );
  },
});

/** The green hill of homes: the garden came in one spring and was no trouble, so it stayed. */
const room: RoomRecipe = {
  v: 1,
  id: 'R203',
  name: 'Green hill of homes',
  w: 9.4,
  d: 6.4,
  h: 3.5,
  floor: 'carpet',
  paper: 'plain',
  paint: { floor: 'lettuce', floor2: 'lettuce', wood: 'larch', trim: 'snow' },
  openings: [
    { kind: 'door', wall: 'front', along: 0.2, w: 1.1, h: 2.3, top: 'arch', c: 'red' },
    { kind: 'window', wall: 'front', along: 3, w: 1.8, h: 1.3 },
    { kind: 'window', wall: 'back', along: -0.4, w: 2.1, h: 1.9, up: 0.9, bars: 'middle' },
    { kind: 'window', wall: 'back', along: 2.6, w: 1.9, h: 1.7, up: 1.1, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -1.5, w: 1.4, h: 1.2, up: 1.3, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r203_lawn', at: [0, 0, 0], o: { w: 9.4, d: 6.4 } },
    { p: 'in_r203_hill', at: [4.7, 0, 3.2], o: { quilt: 'two' } },
    { p: 'in_r203_gate', at: [3.75, 0.3, 0.33] },
    { p: 'in_r203_sheep', at: [-1.35, 0, -0.75], o: { r: 0.95 } },
    { p: 'in_rug', at: [2.1, 0, -1.55], o: { w: 2.7, d: 2.3, kind: 'check', a: 'tomato', b: 'snow' } },
    { nook: 'table', at: [2.1, 0, -1.55] },
    { p: 'in_pendant', at: [2.1, 0, -1.55], o: { kind: 'paper', drop: 1.5, skin: 'bulb', power: 1.1 } },
    { p: 'in_r203_picnic', at: [0.45, 0, -0.35], deg: 0 },
    { p: 'in_tree', at: [-3.75, 0, 2.3], o: { h: 2.5, kind: 'round', tub: false } },
    { p: 'in_r203_jar', at: [-0.3, 0, 1.75] },
    { p: 'in_r203_sunflower', at: [0.55, 0, 2.75], o: { h: 2 } },
    { p: 'in_counter', wall: ['left', -2], o: { w: 1.7, skin: 'tomato', has: 'both' } },
    { nook: 'fond', at: [-1.75, 0, 2.35], deg: 10 },
    { nook: 'bed', wall: ['right', -0.55] },
    { nook: 'bed', wall: ['right', 2.05] },
    { p: 'in_doormat', at: [0.2, 0, -2.8] },
  ],
};
export default room;

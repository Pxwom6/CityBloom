import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  lathe,
  pipe,
  p,
  rad,
  round,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { cog } from '../../../kit/shelves/insideWork';
import { teddy } from '../../../kit/shelves/insideCivic';
import { laid } from '../../../kit/shelves/insideHome';
import { shiny, flat, rope, disc, curled, sheaf } from './_small';

/** Turns a second: the great post's, and everything else goes by its teeth. */
const SLOW = 0.035;

/** The mill, coming down through the ceiling and going out through the floor, with the housework geared to it. */
export const works = piece({
  id: 'in_r003_works',
  name: 'Mill works',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { stool: skin('one', 'Stools') },
  build(o, m) {
    const up: [number, number, number] = [0, 1, 0];
    m.solidRound(0, 0, 0.9, 0.74);
    m.part('stone-', (t) => drum(t, 0, 0, 0, 0.5, 0.42, 12, 0.04, 0.34), { gloss: 0.05 });
    m.toy(
      {
        name: 'mill',
        on: true,
        sound: 'creak',
        says: [
          'Tap to stop the wind.',
          'If you want the jam, wait. It’s coming round.',
          'Grandad set it going. Nobody has found the stop.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: up, at: [0, 0, 0], rate: SLOW }, () => {
          // The post, eight-sided, a red ribbon of paint up it.
          m.part('wood', (t) => lathe(t, [p(0, 0.7), p(0.15, 0.7), p(0.15, 3.34), p(0, 3.34)], 8), {
            crease: 20,
            gloss: 0.3,
          });
          m.part(
            'tomato',
            (t) => {
              for (let i = 0; i < 16; i++) {
                const [a, b] = [i * 0.7854, (i + 1) * 0.7854];
                const [y, z] = [0.85 + i * 0.13, 0.85 + (i + 1) * 0.13];
                const r = 0.158;
                facing(
                  t,
                  [
                    v(cos(a) * r, y, sin(a) * r),
                    v(cos(b) * r, z, sin(b) * r),
                    v(cos(b) * r, z + 0.09, sin(b) * r),
                    v(cos(a) * r, y + 0.09, sin(a) * r),
                  ],
                  [cos(a), 0, sin(a)],
                );
              }
            },
            flat,
          );
          m.part(
            'iron',
            (t) => {
              for (const y of [0.8, 2.6]) drum(t, 0, 0, y, y + 0.07, 0.175, 8, 0.01);
            },
            { gloss: 0.7 },
          );
          // A millstone for a table: it goes round, and dinner with it.
          m.part('stone', (t) => drum(t, 0, 0, 0.5, 0.72, 0.92, 26, 0.035), { gloss: 0.1 });
          m.part(
            'stone--',
            (t) => {
              for (let i = 0; i < 8; i++) {
                const a = i * 0.7854;
                const [c, s] = [cos(a), sin(a)];
                facing(
                  t,
                  [
                    v(c * 0.2 - s * 0.02, 0.722, s * 0.2 + c * 0.02),
                    v(c * 0.2 + s * 0.02, 0.722, s * 0.2 - c * 0.02),
                    v(c * 0.86 + s * 0.012, 0.722, s * 0.86 - c * 0.012),
                    v(c * 0.86 - s * 0.012, 0.722, s * 0.86 + c * 0.012),
                  ],
                  [0, 1, 0],
                );
              }
            },
            flat,
          );
          laid(m, 'dinner', 2, 2, 0.72, 5, true);
          for (const [a, c] of [
            [0.9, 'jam'],
            [3, 'honey'],
            [5, 'leaf'],
          ] as const)
            m.part(c, (t) => drum(t, cos(a) * 0.32, sin(a) * 0.32, 0.72, 0.86, 0.06, 10, 0.012), shiny);
          // The great wheel, up under the roof.
          m.at({ at: [0, 2.86, 0], lean: 90 }, () => cog(m, 'larch', 0.68, 16, 0.07));
        });
        // The wheel that takes it off to the left, along a shaft, to the cradle and the whisk.
        const [x0, y] = [0.86, 2.5];
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, y, 0], rate: SLOW * 2 }, () => {
          m.at({ at: [x0, y, 0], deg: 90 }, () => cog(m, 'marigold', 0.32, 9, 0.06));
          m.part('wood', (t) => pipe(t, [v(x0, y, 0), v(3.5, y, 0)], 0.05, 6), { crease: 20, gloss: 0.3 });
          for (const [x, c] of [
            [2, 'tomato'],
            [3.42, 'teal'],
          ] as const)
            m.part(c, (t) => pipe(t, [v(x - 0.06, y, 0), v(x + 0.06, y, 0)], 0.2, 12), { gloss: 0.5 });
          m.part('brass', (t) => pipe(t, [v(1.9, y + 0.13, 0), v(2.1, y + 0.13, 0)], 0.035, 7), shiny);
        });
        // And one to the right, for the cat.
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, y, 0], rate: -SLOW * 2 }, () => {
          m.at({ at: [-x0, y, 0], deg: 90 }, () => cog(m, 'marigold', 0.32, 9, 0.06));
          m.part('wood', (t) => pipe(t, [v(-x0, y, 0), v(-2.1, y, 0)], 0.05, 6), { crease: 20, gloss: 0.3 });
          m.part('pool', (t) => pipe(t, [v(-1.96, y, 0), v(-1.84, y, 0)], 0.2, 12), { gloss: 0.5 });
        });
        // The cradle, rocked by the wind.
        m.move({ k: 'swing', axis: [0, 0, 1], at: [2, 0.05, 0], by: 0.16, every: 3.4 }, () =>
          m.at({ at: [2, 0, 0] }, () => {
            rope(m, [v(0.02, 0.86, 0.4), v(0, y - 0.1, 0.02)], 'linen-', 0.014);
            m.part(
              'wood',
              (t) => {
                for (const z of [-0.36, 0.36])
                  pipe(t, bend([-0.36, 0.14, z], [0, -0.06, z], [0.36, 0.14, z], 6), 0.032, 6);
                for (const s of [-1, 1])
                  soft(t, s * 0.27 - 0.03, s * 0.27 + 0.03, 0.16, 0.5, -0.5, 0.5, 0.025);
                soft(t, -0.28, 0.28, 0.12, 0.2, -0.5, 0.5, 0.03);
                soft(t, -0.29, 0.29, 0.16, 0.48, -0.53, -0.47, 0.03);
                soft(t, -0.29, 0.29, 0.16, 0.8, 0.46, 0.53, 0.03);
              },
              { gloss: 0.4 },
            );
            m.part('two', (t) => pipe(t, [v(0, 0.52, 0.18), v(0, 0.54, 0.5)], 0.29, 12), { gloss: 0.2 });
            m.part('snow', (t) => soft(t, -0.22, 0.22, 0.2, 0.36, -0.44, 0.3, 0.05));
            m.part('three', (t) => soft(t, -0.24, 0.24, 0.3, 0.46, -0.46, 0.0, 0.06));
          }),
        );
        // The whisk, which never stops, over a bowl nobody dares move.
        const wx = 3.42;
        m.part('iron', (t) => pipe(t, [v(wx, y - 0.1, 0), v(wx, 1.3, 0)], 0.02, 6), { gloss: 0.7 });
        m.move({ k: 'spin', axis: up, at: [wx, 0, 0], rate: 0.8 }, () => {
          m.part(
            'steel+',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const [c, s] = [cos(i * 0.7854), sin(i * 0.7854)];
                pipe(
                  t,
                  [
                    v(wx, 1.32, 0),
                    v(wx + c * 0.085, 1.16, s * 0.085),
                    v(wx, 1.0, 0),
                    v(wx - c * 0.085, 1.16, -s * 0.085),
                    v(wx, 1.32, 0),
                  ],
                  0.01,
                  4,
                );
              }
            },
            shiny,
          );
        });
        m.part(
          'one',
          (t) =>
            lathe(
              t,
              [p(0, 0.88), p(0.1, 0.88), p(0.22, 1.08), p(0.2, 1.08), p(0.12, 0.96), p(0, 0.96)],
              14,
              wx,
              0,
            ),
          shiny,
        );
        m.part('icing', (t) => disc(t, wx, 1.05, 0, 0.18, 12), { gloss: 0.6, casts: false });
        // The cat's bed goes up. The cat's bed comes down. The cat has no opinion.
        m.move({ k: 'bob', way: [0, 0.42, 0], every: 9 }, () => {
          m.part('crust', (t) =>
            lathe(
              t,
              [p(0, 0.5), p(0.28, 0.5), p(0.36, 0.64), p(0.32, 0.65), p(0.26, 0.54), p(0, 0.54)],
              16,
              -1.9,
              0,
            ),
          );
          m.part('two', (t) => drum(t, -1.9, 0, 0.53, 0.59, 0.27, 14, 0.025));
          for (let i = 0; i < 3; i++)
            rope(
              m,
              [
                v(-1.9 + cos(i * 2.1) * 0.33, 0.64, sin(i * 2.1) * 0.33),
                v(-1.9, 1.35, 0),
                v(-1.9, y - 0.05, 0),
              ],
              'linen-',
              0.012,
            );
          m.at({ at: [-1.9, 0.58, 0], deg: 30 }, () => curled(m, 'ginger', 1.15));
        });
      },
    );
    m.at({ at: [2, 0.36, 0.22], deg: 180, scale: 0.9, lean: 0 }, () =>
      m.at({ deg: 180, lean: 60 }, () => teddy(m)),
    );
    m.solid(1.64, 2.36, -0.56, 0.56, 0.9);
    m.solidRound(-1.9, 0, 0.36, 1);
    for (let i = 0; i < 5; i++) {
      const a = rad(-54 + i * 72);
      const [x, z] = [cos(a) * 1.22, sin(a) * 1.22];
      m.part(
        i % 2 ? 'cream2' : 'linen',
        (t) => {
          soft(t, x - 0.19, x + 0.19, 0, 0.43, z - 0.17, z + 0.17, 0.1);
          for (const s of [-1, 1])
            pipe(t, [v(x + s * 0.12, 0.4, z), v(x + s * 0.2, 0.48, z)], [0.05, 0.02], 5);
        },
        { gloss: 0 },
      );
      m.part(o.stool, (t) => soft(t, x - 0.18, x + 0.18, 0.41, 0.46, z - 0.16, z + 0.16, 0.02), { gloss: 0 });
      m.solidRound(x, z, 0.2, 0.45);
      m.place([x, 0.46, z], 'eat', 'sit', 90 - (i * 72 - 54));
    }
  },
});

/** Flour, and who has been through it: boots one way, paws the other, and something with three toes. */
export const prints = piece({
  id: 'in_r003_prints',
  name: 'Footprints in flour',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.part(
      'milk',
      (t) => {
        const blot = (x: number, z: number, r: number, y: number) =>
          facing(
            t,
            Array.from({ length: 13 }, (_, i) => {
              const k = r * (0.8 + 0.25 * sin(i * 2.7 + x));
              return v(x + cos(i * 0.4833) * k, y, z + sin(i * 0.4833) * k * 0.75);
            }),
            [0, 1, 0],
          );
        blot(0, 0, 0.55, 0.006);
        blot(0.5, 0.18, 0.3, 0.007);
        blot(-0.45, -0.2, 0.26, 0.008);
        // Out of it, somebody's slippers…
        for (let i = 0; i < 6; i++) {
          const [x, z] = [0.7 + i * 0.3, 0.12 + (i % 2) * 0.17 - i * 0.12];
          facing(
            t,
            Array.from({ length: 8 }, (_, k) =>
              v(x + cos(k * 0.785) * 0.1, 0.009, z + sin(k * 0.785) * 0.048),
            ),
            [0, 1, 0],
          );
          disc(t, x - 0.14, 0.009, z, 0.04, 7);
        }
        // …and the cat's.
        for (let i = 0; i < 9; i++) {
          const [x, z] = [-0.55 - i * 0.17, -0.2 + (i % 2) * 0.12 + i * 0.07];
          disc(t, x, 0.009, z, 0.035, 7);
          for (const k of [-1, 0, 1]) disc(t, x - 0.045, 0.009, z + k * 0.028, 0.013, 5);
        }
      },
      { ...flat, gloss: 0 },
    );
  },
});

/** A sack that is still filling, from a chute that comes in at the ceiling. */
export const chute = piece({
  id: 'in_r003_chute',
  name: 'Flour chute',
  shelf: 'kitchen',
  zero: 'back',
  params: {},
  build(_o, m) {
    m.part(
      'larch',
      (t) => {
        pipe(t, [v(0, 3.25, -0.25), v(0, 2.2, -0.3), v(0, 1.35, -0.5)], [0.26, 0.19, 0.12], 4);
      },
      { crease: 20, gloss: 0.3 },
    );
    m.toy(
      {
        name: 'flour chute',
        kind: 'once',
        secs: 4.6,
        sound: 'swish',
        then: [
          ['thump', 1.1],
          ['squeak', 2.2],
        ],
        says: [
          'Say when. WHEN! Oh dear.',
          'Self-raising. So is the baby.',
          'It was a brown mouse this morning.',
        ],
      },
      () => {
        // Too much of it: POOF.
        m.far(() => {
          for (let i = 0; i < 15; i++) {
            const a = 0.25 + (i / 14) * 2.65;
            const k = 0.7 + ((i * 5) % 4) * 0.3;
            m.passes(
              [cos(a) * k * 1.3, 0.1 + (i % 3) * 0.3, -0.2 - sin(a) * k],
              () =>
                m.part('snow', (t) => ball(t, 0, 0.75, -0.5, 0.15 + (i % 4) * 0.045, 0.9, 8, 5), {
                  casts: false,
                  gloss: 0,
                }),
              { after: 1.1 + (i % 3) * 0.08, lasts: 1 + (i % 4) * 0.2, up: 0.45 },
            );
          }
          // … and when it settles, somebody has been in there all along.
          m.appear(
            [0, 0.6, -0.5],
            () =>
              m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5 }, () => {
                m.part(
                  'milk',
                  (t) => {
                    ball(t, 0, 0.88, -0.5, 0.24, 1, 12, 7);
                    for (const s of [-1, 1]) ball(t, s * 0.21, 1.1, -0.47, 0.13, 1, 9, 5);
                  },
                  { gloss: 0 },
                );
                m.part('flamingo', (t) => ball(t, 0, 0.86, -0.745, 0.04, 1, 7, 4), { gloss: 0.6 });
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.09, 0.95, -0.71, 0.03, 1.2, 7, 4);
                  },
                  { gloss: 1 },
                );
              }),
            { after: 1.7, lasts: 2.6 },
          );
        });
        for (let i = 0; i < 4; i++)
          m.move({ k: 'ride', way: [0, -0.62, 0], every: 0.5, phase: i / 4 }, () =>
            m.move({ k: 'flicker', at: [0, 1.28, -0.5], by: 0.2, rate: 1.4 }, () =>
              m.part('milk', (t) => ball(t, 0, 1.28, -0.5, 0.08, 1.2, 7, 4), { casts: false }),
            ),
          );
      },
    );
    m.part(
      'linen',
      (t) => {
        soft(t, -0.3, 0.3, 0, 0.6, -0.78, -0.24, 0.16);
        lathe(t, [p(0.24, 0.52), p(0.2, 0.68), p(0.27, 0.76), p(0.23, 0.76), p(0.17, 0.68)], 12, 0, -0.5);
        soft(t, 0.36, 0.86, 0, 0.42, -0.62, -0.14, 0.14);
        soft(t, 0.4, 0.84, 0.36, 0.74, -0.58, -0.16, 0.14);
      },
      { gloss: 0 },
    );
    m.part(
      'milk',
      (t) => {
        lathe(t, [p(0.2, 0.66), p(0.1, 0.74), p(0, 0.76)], 12, 0, -0.5);
      },
      { gloss: 0 },
    );
    m.part('tomato', (t) => {
      soft(t, -0.1, 0.1, 0.2, 0.4, -0.785, -0.7, 0.02);
      for (const x of [0.48, 0.74]) soft(t, x - 0.06, x + 0.02, 0.38, 0.5, -0.61, -0.5, 0.02);
    });
  },
});

/** Spoons for a very large bowl, a sieve, and wheat hung up to dry. */
export const tools = piece({
  id: 'in_r003_tools',
  name: 'Miller’s tools',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_o, m) {
    m.part('wood', (t) => soft(t, -1.25, 1.25, 0.56, 0.64, -0.08, 0, 0.02), { gloss: 0.3 });
    m.part(
      'larch',
      (t) => {
        pipe(t, [v(0.95, 0.5, -0.06), v(0.95, -0.35, -0.06)], [0.03, 0.04], 6);
        ball(t, 0.95, -0.52, -0.08, 0.14, 1.35, 10, 5);
        board(t, round(20, 0.34, 0.35, -0.02), -0.13, 0.13, 0.02);
        pipe(t, [v(-0.32, 0.3, -0.07), v(-0.32, -0.42, -0.07)], 0.09, 10);
        pipe(t, [v(-0.32, 0.46, -0.07), v(-0.32, -0.58, -0.07)], 0.035, 7);
      },
      { gloss: 0.3 },
    );
    m.part('cream2', (t) => board(t, round(18, 0.28, 0.35, -0.02), -0.135, 0.02), { gloss: 0.1 });
    m.part(
      'larch-',
      (t) => {
        for (const q of [-0.14, 0, 0.14]) {
          box(t, 0.35 + q - 0.006, 0.35 + q + 0.006, -0.26, 0.22, -0.142, -0.134);
          box(t, 0.11, 0.59, -0.02 + q - 0.006, -0.02 + q + 0.006, -0.142, -0.134);
        }
      },
      flat,
    );
    sheaf(m, -0.75, 0.56, -0.04, 'honey', 'tomato', 1.05);
    sheaf(m, -1.12, 0.56, -0.04, 'honey', 'teal', 0.9);
  },
});

/** The windmill home: the wind does the housework, and has done since Grandad's time. */
const room: RoomRecipe = {
  v: 1,
  id: 'R003',
  name: 'Windmill home',
  w: 8,
  d: 6.7,
  h: 3.2,
  shape: 'eight',
  floor: 'tiles',
  paper: 'half',
  paint: { floor: 'terracotta', floor2: 'terracotta', wood: 'larch' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.4, h: 2.4, top: 'arch', c: 'teal' },
    { kind: 'window', wall: 1, along: 0, w: 1.1, h: 1.3 },
    { kind: 'window', wall: 7, along: 0, w: 1.1, h: 1.3 },
    { kind: 'window', wall: 'left', along: -0.2, w: 1.1, h: 1.15, up: 1.15, top: 'arch' },
    { kind: 'window', wall: 'back', along: 0.1, w: 1.4, h: 1.35, up: 1, top: 'arch' },
  ],
  pieces: [
    { p: 'in_doormat', at: [0, 0, -3.1] },
    { p: 'in_r003_works', at: [0, 0, 0.1] },
    { p: 'in_counter', wall: ['left', 0], o: { w: 2.4, skin: 'one', has: 'both', on: false } },
    { p: 'in_r003_chute', wall: [5, 0.35] },
    { p: 'in_r003_prints', at: [1.4, 0, 1.75], deg: 200 },
    { p: 'in_r003_prints', at: [0.1, 0, -2.05], deg: 160 },
    { p: 'in_pendant', at: [-1.7, 0, 1.3], o: { kind: 'paper', drop: 1 } },
    { p: 'in_shelf', wall: [5, -1.05, 1.5], o: { w: 0.7, of: 'jars', n: 2 } },
    { nook: 'fond', wall: ['back', 0] },
    { p: 'in_bed', wall: [3, -0.5], o: { w: 1.5, l: 1.9, pattern: 'dots', quilt: 'two' } },
    { nook: 'bed', wall: ['right', 0.55] },
    { p: 'in_r003_tools', wall: [3, -0.15, 1.75] },
    { p: 'in_floor_lamp', at: [2, 0, -1.75], o: { skin: 'two' } },
    { nook: 'pet', at: [-1.3, 0.02, -2], deg: 30 },
  ],
};
export default room;

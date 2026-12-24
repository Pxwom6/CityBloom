import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  cos,
  dome,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { cup } from '../../../kit/shelves/insideHome';
import { beltOf, flat, folk, mouse, muffs, patch, shiny, someone, TAU } from './_works-one';

/** The drum works, inside the drum: the floor is the skin, and wherever you tread it booms and the coffee jumps. */

const CS = ['tomato', 'sunflower', 'pool', 'leaf', 'plum', 'marigold', 'flamingo'];
/** A drum standing up: its shell, two hoops, its lacing in zigzag, and its skin. */
function drumOn(m: RoomMaker, r: number, h: number, c: string, hoops = 'sunflower', n = 8, sides = 22): void {
  m.part(c, (t) => lathe(t, [p(0, 0), p(r * 0.97, 0), p(r * 0.97, h * 0.96)], sides), { gloss: 0.8 });
  m.part(
    hoops,
    (t) => {
      for (const y of [h * 0.07, h * 0.93])
        lathe(
          t,
          [
            p(r * 0.96, y - h * 0.07),
            p(r * 1.05, y - h * 0.07),
            p(r * 1.05, y + h * 0.07),
            p(r * 0.92, y + h * 0.07),
          ],
          sides,
        );
    },
    { gloss: 0.7 },
  );
  m.part(
    'snow',
    (t) => {
      for (let i = 0; i < n; i++) {
        const [a, b, d] = [(i / n) * TAU, ((i + 0.5) / n) * TAU, ((i + 1) / n) * TAU];
        const k = r * 1.0;
        pipe(
          t,
          [
            v(cos(a) * k, h * 0.14, sin(a) * k),
            v(cos(b) * k, h * 0.86, sin(b) * k),
            v(cos(d) * k, h * 0.14, sin(d) * k),
          ],
          r * 0.022,
          4,
        );
      }
    },
    { gloss: 0.3 },
  );
  m.part('cream2', (t) => lathe(t, [p(r * 0.93, h * 0.985), p(r * 0.9, h * 1.0), p(0, h * 1.0)], sides), {
    gloss: 0.4,
  });
}
/** A drumstick along y, its bead at the top. */
const stickOn = (m: RoomMaker, l: number, r: number, c = 'birch'): void =>
  m.part(
    c,
    (t) => {
      pipe(t, [v(0, 0, 0), v(0, l * 0.6, 0), v(0, l * 0.92, 0)], [r, r * 0.9, r * 0.5], 9);
      ball(t, 0, l * 0.96, 0, r * 1.05, 1.25, 10, 6);
    },
    { gloss: 0.4 },
  );

/** The lacing, as it looks from in here: zigzag, all round, between two hoops. */
export const lacing = piece({
  id: 'in_i112_3_lacing',
  name: 'Lacing, from inside',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 12.6, 8, 14, 0.1),
    d: size('Depth', 7.8, 6, 9, 0.1),
    h: size('Height', 4, 2, 6, 0.1),
    skin: skin('sunflower'),
  },
  build(o, m) {
    const [a, d] = [o.w / 2 - 0.06, o.d / 2 - 0.06];
    const n = 14;
    const k = 1 / cos(TAU / n / 2);
    const corner = (i: number): P2 => {
      const g = ((i + 0.5) / n) * TAU;
      return p(sin(g) * a * k, cos(g) * d * k);
    };
    const at = (i: number, y: number, off: number) => {
      const j = Math.floor(i);
      const f = i - j;
      const [q, e] = [corner(j), corner(j + 1)];
      const [x, z] = [q[0] + (e[0] - q[0]) * f, q[1] + (e[1] - q[1]) * f];
      const s = Math.sqrt(x * x + z * z) || 1;
      return v(x - (x / s) * off, y, z - (z / s) * off);
    };
    const [i0, i1] = [-4, 4];
    for (const [y0, y1] of [
      [o.h - 0.42, o.h],
      [0, 0.34],
    ] as const)
      m.part(
        o.skin,
        (t) => {
          for (let i = i0; i < i1; i++) {
            const mid = at(i + 0.5, 0, 0);
            const q = [at(i, y0, 0.12), at(i + 1, y0, 0.12), at(i + 1, y1, 0.12), at(i, y1, 0.12)];
            facing(t, q, [-mid[0], 0, -mid[2]]);
            facing(t, [at(i, y1, 0.12), at(i + 1, y1, 0.12), at(i + 1, y1, 0), at(i, y1, 0)], [0, 1, 0]);
            facing(t, [at(i, y0, 0.12), at(i + 1, y0, 0.12), at(i + 1, y0, 0), at(i, y0, 0)], [0, -1, 0]);
          }
        },
        { gloss: 0.6, casts: false },
      );
    m.part(
      'snow',
      (t) => {
        for (let i = i0; i < i1; i++)
          for (const h of [0, 0.5]) {
            pipe(t, [at(i + h, 0.3, 0.1), at(i + h + 0.25, o.h - 0.38, 0.1)], 0.05, 6);
            pipe(t, [at(i + h + 0.25, o.h - 0.38, 0.1), at(i + h + 0.5, 0.3, 0.1)], 0.05, 6);
          }
      },
      { gloss: 0.4, casts: false },
    );
    m.part(
      'waffle',
      (t) => {
        for (let i = i0; i < i1; i++)
          for (const h of [0.25, 0.75]) {
            const q = at(i + h, o.h - 0.62, 0.12);
            ball(t, q[0], q[1], q[2], 0.1, 1.5, 7, 5);
          }
      },
      { gloss: 0.3, casts: false },
    );
  },
});

/** A round of the floor that is tighter than the rest, and somebody's coffee, standing on it. */
export const pad = piece({
  id: 'in_i112_3_pad',
  name: 'Floor that booms',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How big', 0.85, 0.4, 1.6, 0.05),
    note: count('How high it is', 5, 0, 12),
    skin: skin('tomato'),
    has: count('What jumps', 0, 0, 5),
  },
  build(o, m) {
    const { r } = o;
    m.part(
      o.skin,
      (t) => {
        hoop(t, 0, 0.012, 0, r, 0.045, 32, 5);
      },
      { gloss: 0.6, casts: false },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 14; i++) {
          const g = (i / 14) * TAU;
          ball(t, cos(g) * r, 0.045, sin(g) * r, 0.03, 0.7, 6, 3);
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'boom',
        kind: 'once',
        secs: 0.9,
        sound: 'drum',
        note: o.note - 5,
        tread: true,
        says: ['Boom.', 'Boom. (Mind the coffee.)', 'Boom boom.', 'Walk normally. You can’t, can you?'],
      },
      () => {
        m.move({ k: 'bob', way: [0, -0.03, 0], every: 0.15 }, () =>
          m.part(
            'milk',
            (t) => {
              patch(t, round(26, r * 0.97), 0.036);
            },
            { ...flat, gloss: 0.4 },
          ),
        );
        m.move({ k: 'flicker', at: [0, 0.05, 0], by: 0.5, rate: 2 }, () =>
          m.part(
            `${o.skin}+`,
            (t) => {
              hoop(t, 0, 0.05, 0, r * 0.62, 0.018, 26, 4);
              hoop(t, 0, 0.05, 0, r * 0.32, 0.014, 20, 4);
            },
            flat,
          ),
        );
        const jump = (y: number, turn: number, f: () => void) =>
          m.move({ k: 'bob', way: [0, y, 0], every: 0.45 }, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: turn, every: 0.22 }, f),
          );
        const z = r * 0.55;
        if (o.has === 1)
          jump(0.55, 0.2, () => m.at({ at: [r * 0.4, 0.04, z], scale: 2.4 }, () => cup(m, 0, 0, 0, 'pool')));
        if (o.has === 2)
          jump(0.5, 0.3, () =>
            m.at({ at: [-r * 0.4, 0.04, z] }, () => {
              m.part(
                'gunmetal',
                (t) => {
                  lathe(t, [p(0, 0), p(0.2, 0), p(0.27, 0.08), p(0.25, 0.08), p(0, 0.02)], 16);
                  pipe(t, [v(0.25, 0.06, 0), v(0.62, 0.1, 0)], 0.028, 6);
                },
                shiny,
              );
              m.part('snow', (t) => dome(t, 0, 0.03, 0, 0.17, 0.03, 12, 2), shiny);
              m.part('sunflower', (t) => dome(t, 0.02, 0.05, 0, 0.075, 0.06, 9, 3), shiny);
            }),
          );
        if (o.has === 3)
          jump(0.7, 0.4, () =>
            m.at({ at: [r * 0.35, 0.04, z], deg: -20, scale: 1.1 }, () => mouse(m, 'mist', 'tie')),
          );
        if (o.has === 4)
          jump(0.6, 0.2, () =>
            m.at({ at: [-r * 0.35, 0.04, z] }, () => {
              m.part(
                'sunflower',
                (t) => {
                  drum(t, 0, 0, 0, 0.32, 0.15, 13, 0.02);
                },
                { gloss: 0.7 },
              );
              m.part('biscuit', (t) => {
                for (let i = 0; i < 3; i++)
                  drum(t, 0.05 * (i - 1), 0.02 * i, 0.3 + i * 0.05, 0.345 + i * 0.05, 0.11, 11, 0.012);
              });
            }),
          );
      },
    );
  },
});

/** The big one, on its side, and the machine that hits it, on the beat, near enough. */
export const bass = piece({
  id: 'in_i112_3_bass',
  name: 'The big drum',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.5, 0.9, 1.9, 0.05), skin: skin('pool') },
  build(o, m) {
    const { r } = o;
    const y = r + 0.32;
    m.part('oak', (t) => {
      for (const s of [-1, 1]) {
        pipe(t, [v(s * r * 0.72, y - r * 0.68, -0.45), v(s * r * 1.05, 0, -0.75)], 0.07, 7);
        pipe(t, [v(s * r * 0.72, y - r * 0.68, 0.45), v(s * r * 1.05, 0, 0.75)], 0.07, 7);
      }
    });
    m.toy(
      {
        name: 'the big drum',
        kind: 'once',
        secs: 2.4,
        sound: 'gong',
        note: -8,
        says: [
          'BOOOOOOOM. That’s the tea bell.',
          'It’s for the Tuesday parade. It IS the Tuesday parade.',
          'The mallet’s name is Colin.',
          'You feel it in your socks.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0, 0.05], every: 0.13 }, () =>
          m.at({ at: [0, y, -0.6], lean: 90 }, () => {
            m.at({ at: [0, 0, 0], lean: 180 }, () =>
              m.at({ at: [0, -1.2, 0] }, () => {
                drumOn(m, r, 1.2, o.skin, 'sunflower', 10, 30);
              }),
            );
          }),
        );
        // A star on its skin, and a face: it can't help it.
        m.part(
          'tomato',
          (t) => {
            for (let i = 0; i < 5; i++) {
              const g = (i / 5) * TAU;
              board(
                t,
                [
                  p(sin(g) * r * 0.55, y + cos(g) * r * 0.55),
                  p(sin(g + 0.63) * r * 0.23, y + cos(g + 0.63) * r * 0.23),
                  p(0, y),
                  p(sin(g - 0.63) * r * 0.23, y + cos(g - 0.63) * r * 0.23),
                ],
                -0.625,
                0.02,
              );
            }
          },
          flat,
        );
        // Colin.
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.2, -1.75], by: -0.5, every: 0.6 }, () => {
          m.at({ at: [0, 0.2, -1.75], lean: -16 }, () => {
            m.part('larch', (t) => pipe(t, [v(0, 0, 0), v(0, y - 0.35, 0)], 0.055, 7));
            m.part('flamingo', (t) => ball(t, 0, y - 0.15, 0, 0.32, 0.95, 14, 8), { gloss: 0.05 });
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 9; i++)
                  ball(
                    t,
                    cos(i * 2.4) * 0.27,
                    y - 0.15 + ((i % 5) - 2) * 0.09,
                    sin(i * 2.4) * 0.27,
                    0.05,
                    1,
                    5,
                    3,
                  );
              },
              { gloss: 0.05 },
            );
          });
        });
      },
    );
    m.part(
      'gunmetal',
      (t) => {
        soft(t, -0.35, 0.35, 0, 0.12, -2.0, -1.5, 0.03);
        pipe(t, [v(-0.25, 0.2, -1.75), v(0.25, 0.2, -1.75)], 0.09, 9);
      },
      { gloss: 0.7 },
    );
    m.solid(-r, r, -0.65, 0.75, y + r);
    m.solid(-0.36, 0.36, -2.0, -1.45, 1.9);
  },
});

/** A pile of them, and on it the only one here who is not a drummer. His moment comes at the very end. */
export const triangle = piece({
  id: 'in_i112_3_triangle',
  name: 'Mouse on the triangle',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.at({ deg: 14 }, () => drumOn(m, 0.72, 0.85, 'leaf', 'sunflower', 9));
    m.at({ at: [0.04, 0.85, 0.02], deg: -8 }, () => drumOn(m, 0.56, 0.7, 'plum', 'snow', 8, 18));
    m.at({ at: [0, 1.55, 0] }, () => {
      m.toy(
        {
          name: 'triangle',
          kind: 'once',
          secs: 2.6,
          sound: 'chime',
          note: 7,
          says: [
            'Ting.',
            'He’s waited four hundred and twelve bars for that.',
            '“…Did I come in too early?”',
            'Best bit of the whole parade.',
          ],
        },
        () => {
          m.at({ at: [-0.14, 0, -0.05], deg: -24, scale: 1.25 }, () => mouse(m, 'mist', 'tie'));
          m.part(
            'gold',
            (t) => {
              pipe(t, [v(0.34, 0, 0), v(0.34, 1.02, 0), v(0.2, 1.1, -0.05), v(0.08, 1.05, -0.1)], 0.018, 6);
              drum(t, 0.34, 0, 0, 0.03, 0.13, 11, 0.008);
            },
            shiny,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.08, 1.05, -0.1], by: 0.2, every: 0.14 }, () =>
            m.part(
              'chrome',
              (t) =>
                pipe(
                  t,
                  [v(0.0, 0.62, -0.1), v(0.24, 0.62, -0.1), v(0.08, 0.96, -0.1), v(-0.07, 0.66, -0.1)],
                  0.026,
                  6,
                ),
              shiny,
            ),
          );
        },
      );
      m.lamp([0, 1.5, -0.5], 'bulb', 1.2, 2.2);
    });
    m.place([0.2, 0, -1.4], 'watch', 'stand', 180);
  },
});

/** Somebody at the biggest snare, with sticks as long as she is, and muffs. */
export const drummer = piece({
  id: 'in_i112_3_drummer',
  name: 'Drum tester',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('marigold') },
  build(o, m) {
    m.at({ at: [0, 0, -0.62] }, () => drumOn(m, 0.66, 0.72, o.skin, 'snow', 9));
    m.part(
      'three',
      (t) => {
        drum(t, 0, 0.42, 0, 0.42, 0.26, 14, 0.04);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'drum tester',
        on: true,
        sound: 'drum',
        says: [
          '“PARDON?”',
          'Rat-a-tat-tat. Pass. Rat-a-tat-tat. Pass.',
          'She’s done it since she was two. On saucepans, then.',
          'One of the sticks is a chicken’s. Don’t look.',
        ],
      },
      () => {
        m.at({ at: [0, 0.0, 0.42] }, () => {
          someone(m, folk(2, 'none'), { armL: [-62, 10], armR: [-62, -10], head: [-8, 0] }, ['legL', 'legR']);
          muffs(m, 1.27, 0.26, 'tomato');
        });
        m.part(
          'denim',
          (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                [v(s * 0.1, 0.46, 0.4), v(s * 0.34, 0.45, 0.08), v(s * 0.4, 0.08, 0.02)],
                [0.1, 0.09, 0.075],
                7,
              );
          },
          { gloss: 0.1 },
        );
        for (const s of [-1, 1])
          m.move(
            {
              k: 'swing',
              axis: [1, 0, 0],
              at: [s * 0.24, 0.92, 0.08],
              by: 0.36,
              every: 0.21,
              phase: s > 0 ? 0 : 0.5,
            },
            () =>
              m.at({ at: [s * 0.24, 0.92, 0.1], lean: 74, deg: s * 14 }, () => {
                if (s < 0) {
                  stickOn(m, 0.85, 0.035);
                  return;
                }
                m.part(
                  'toast',
                  (t) => {
                    lathe(
                      t,
                      [p(0.03, 0.2), p(0.05, 0.3), p(0.15, 0.55), p(0.14, 0.75), p(0.07, 0.86), p(0, 0.87)],
                      11,
                    );
                  },
                  { gloss: 0.5 },
                );
                m.part(
                  'snow',
                  (t) => {
                    pipe(t, [v(0, 0, 0), v(0, 0.3, 0)], 0.032, 6);
                    for (const q of [-1, 1]) ball(t, q * 0.035, -0.02, 0, 0.045, 1, 7, 4);
                  },
                  { gloss: 0.4 },
                );
              }),
          );
      },
    );
    m.solidRound(0, -0.62, 0.68, 0.8);
    m.solidRound(0, 0.42, 0.3, 1.3);
  },
});

/** Drums go by. One is a birthday cake. */
export const line = piece({
  id: 'in_i112_3_belt',
  name: 'Drums, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 4.4, 2, 8, 0.1), skin: skin('two') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 5,
        slow: 16,
        d: 0.72,
        skin: o.skin,
        sound: 'drum',
        says: [
          'Boom. Boom. Boom. Squelch.',
          'Somebody’s birthday’s gone out with the snares again.',
          'Don’t lick the third one. Do lick the fourth.',
        ],
      },
      (i) => {
        if (i !== 3)
          return drumOn(m, 0.27, 0.3 + (i % 2) * 0.1, CS[(i * 2) % 7]!, i % 2 ? 'snow' : 'sunflower', 7, 15);
        m.part('icing', (t) => drum(t, 0, 0, 0, 0.26, 0.26, 18, 0.03), { gloss: 0.6 });
        m.part(
          'snow',
          (t) => {
            for (let k = 0; k < 10; k++) {
              const g = (k / 10) * TAU;
              ball(t, cos(g) * 0.23, 0.265, sin(g) * 0.23, 0.045, 0.9, 6, 4);
              ball(t, cos(g) * 0.26, 0.03, sin(g) * 0.26, 0.04, 0.8, 6, 3);
            }
          },
          { gloss: 0.5 },
        );
        m.part('pool', (t) => {
          for (const x of [-0.08, 0.08]) pipe(t, [v(x, 0.25, 0), v(x, 0.42, 0)], 0.016, 5);
        });
        m.move({ k: 'flicker', at: [0, 0.43, 0], by: 0.3, rate: 2 }, () =>
          m.part(
            'flame',
            (t) => {
              for (const x of [-0.08, 0.08]) ball(t, x, 0.46, 0, 0.022, 1.7, 5, 4);
            },
            { glow: 1, casts: false },
          ),
        );
      },
    );
    m.place([0.3, 0, 0.82], 'work', 'work', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I112-3',
  name: 'Drum works',
  w: 12.8,
  d: 8,
  h: 4,
  shape: 'round',
  floor: 'concrete',
  paper: 'plain',
  paint: { floor: 'cream', floor2: 'peach' },
  says: [
    'WHAT? Oh. Boom.',
    'I drink it cold. It’s safer in the air.',
    'Tiptoe. It’s the night shift’s nap.',
    'It’s got a good beat, this job.',
    'Quiet, please! …That was a joke. We do that one a lot.',
  ],
  openings: [{ kind: 'door', wall: 'front', along: 0, w: 1.4, h: 2.4, c: 'sunflower' }],
  pieces: [
    { p: 'in_i112_3_lacing', at: [0, 0, 0], o: { w: 12.8, d: 8, h: 4 } },
    { p: 'in_i112_3_bass', at: [2.7, 0, 2.45], deg: 4, o: { r: 1.5 } },
    { p: 'in_i112_3_triangle', at: [-0.9, 0, 2.9] },
    { p: 'in_i112_3_belt', at: [-3.2, 0, 1.3], deg: -14, o: { w: 3.8 } },
    { p: 'in_i112_3_drummer', at: [4.6, 0, -0.3], deg: -12 },
    { p: 'in_i112_3_pad', at: [1.0, 0, -0.75], o: { r: 1.05, note: 0, skin: 'tomato', has: 3 } },
    { p: 'in_i112_3_pad', at: [-1.2, 0, 0.1], o: { r: 0.8, note: 4, skin: 'pool', has: 1 } },
    { p: 'in_i112_3_pad', at: [2.9, 0, -1.9], o: { r: 0.8, note: 5, skin: 'leaf', has: 4 } },
    { p: 'in_i112_3_pad', at: [-1.1, 0, -2.0], o: { r: 0.95, note: 2, skin: 'plum', has: 2 } },
    { p: 'in_i112_3_pad', at: [-3.3, 0, -0.9], o: { r: 0.8, note: 7, skin: 'marigold', has: 1 } },
    { p: 'in_i112_3_pad', at: [1.0, 0, -2.9], o: { r: 0.6, note: 9, skin: 'flamingo' } },
    { p: 'in_i112_3_pad', at: [-2.9, 0, -2.4], o: { r: 0.55, note: 12, skin: 'teal' } },
    { p: 'in_w1_lunch', at: [-4.9, 0, -0.9], deg: 34, o: { skin: 'tomato', s: 1.5 } },
    { p: 'in_w1_lamp', at: [2.3, 0, -1.4], o: { drop: 0.9, skin: 'sunflower' } },
    { p: 'in_w1_lamp', at: [-1.9, 0, -1.4], o: { drop: 0.9, skin: 'sunflower' } },
  ],
};
export default room;

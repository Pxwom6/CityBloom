import { piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { TAU, around, bx, egg, folk, lit, matt, plate, rod, satin, shiny } from './_tall';

/** The crystal tower: they came up through the carpet over a bank holiday, and everybody has moved their desk a bit. */

/** One crystal: six sides, a point, and a way it leans. */
function shard(t: Tris, x: number, z: number, h: number, r: number, lx = 0, lz = 0, turn = 0): void {
  const at = (i: number, y: number, k: number): V3 => {
    const a = (i / 6) * TAU + turn;
    return [x + lx * y + cos(a) * r * k, y, z + lz * y + sin(a) * r * k];
  };
  const [neck, tip] = [h * 0.78, v(x + lx * h, h, z + lz * h)];
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * TAU + turn;
    const n: V3 = [cos(a), 0, sin(a)];
    facing(t, [at(i, 0, 0.82), at(i + 1, 0, 0.82), at(i + 1, neck, 1), at(i, neck, 1)], n);
    facing(t, [at(i, neck, 1), at(i + 1, neck, 1), tip], [n[0], 0.6, n[2]]);
  }
}

/** The carpet where one came through: torn, and turned back. */
function torn(t: Tris, r: number, seed: number): void {
  const n = 11;
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    const m = (a + b) / 2;
    const out = r * (1.28 + 0.16 * ((i * 5 + seed) % 3));
    const q = (k: number, w: number, y: number): V3 => [cos(w) * k, y, sin(w) * k];
    facing(t, [q(r * 0.95, a, 0.14), q(r * 0.95, b, 0.14), q(out, m, 0.012)], [cos(m), 0.7, sin(m)]);
    facing(t, [q(r * 0.95, a, 0.14), q(r * 1.12, a, 0.01), q(out, m, 0.012)], [0, 1, 0]);
    facing(t, [q(r * 0.95, b, 0.14), q(r * 1.12, b, 0.01), q(out, m, 0.012)], [0, 1, 0]);
  }
}

const RING = [
  'Ting.',
  'Tinggg. That’s a D. Or it’s the pipes.',
  'It’s warm. Don’t tell the mole.',
  'It’s grown since lunch.',
  'Play them all and the lift comes.',
];

/** A cluster. Touch it: it has a note of its own, and a light. */
export const cluster = piece({
  id: 'in_c223_3_cluster',
  name: 'Crystals through the carpet',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('How tall', 1.3, 0.4, 3.4, 0.05),
    n: { kind: 'count', name: 'How many', min: 1, max: 9, def: 5 },
    skin: skin('ice'),
    two: skin('lilac'),
    note: { kind: 'count', name: 'Its note', min: 0, max: 24, def: 0 },
    chair: yes('A chair on top', false),
  },
  build(o, m) {
    const r = 0.1 + o.h * 0.115;
    m.part('plum', (t) => torn(t, r * (o.n > 2 ? 2 : 1.3), o.n), matt);
    m.toy({ name: 'crystal', sound: 'chime', dusk: true, note: o.note, says: RING.slice(o.n % 3) }, () => {
      for (const q of [0, 1])
        m.part(
          q ? o.two : o.skin,
          (t) => {
            if (!q) shard(t, 0, 0, o.h, r, 0.02, 0.02, 0.3);
            for (let i = q; i < o.n - 1; i += 2) {
              const a = (i / Math.max(1, o.n - 1)) * TAU + 0.5;
              const k = o.h * (0.42 + 0.13 * ((i * 7) % 4));
              const w = r * (0.5 + 0.09 * ((i * 5) % 4));
              const out = r * 1.25;
              shard(t, cos(a) * out, sin(a) * out, k, w, cos(a) * 0.42, sin(a) * 0.42, a);
            }
          },
          { glow: 0.62, gloss: 1, crease: 0 },
        );
      m.lamp([0, o.h * 0.6, -r * 2.2], q2(o.two), 0.8 + o.h * 0.22, 2.6 + o.h * 0.6);
    });
    if (o.chair)
      m.toy(
        {
          name: 'chair',
          sound: 'creak',
          says: [
            'That’s Barry’s chair. Barry’s taking the stairs.',
            'He says the view’s lovely.',
            'It was under the desk on Friday.',
          ],
        },
        () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0.05, 0, 0.05], rate: 0.12 }, () =>
            m.at({ at: [0.05, o.h - 0.12, 0.05], tip: 9 }, () => {
              m.part(
                'tomato',
                (t) => {
                  bx(t, 0, 0, 0, 0.56, 0.12, 0.54, 0.05);
                  bx(t, 0, 0.16, 0.26, 0.5, 0.56, 0.1, 0.05);
                },
                matt,
              );
              m.part(
                'ink',
                (t) => {
                  rod(t, v(0, -0.12, 0), v(0, 0.02, 0), 0.04, 6);
                  rod(t, v(0, 0, 0.26), v(0, 0.3, 0.32), 0.03, 5);
                  around(5, (c, s) => {
                    rod(t, v(0, -0.12, 0), v(c * 0.3, -0.18, s * 0.3), 0.025, 5);
                    ball(t, c * 0.3, -0.23, s * 0.3, 0.05, 1, 6, 4);
                  });
                },
                satin,
              );
              m.at({ at: [0.1, 0.12, -0.08], scale: 1.4 }, () => good(m, 'cups', 2));
            }),
          ),
      );
    m.solidRound(0, 0, r * (o.n > 2 ? 2 : 1.2), o.h);
  },
});
const q2 = (c: string): string => (c === 'lilac' ? 'periwinkle+' : c);

/** A desk with one through the middle of it. The paperwork has been moved to the slopes. */
export const through = piece({
  id: 'in_c223_3_desk',
  name: 'Desk with a crystal through it',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {
    skin: skin('birch'),
    note: { kind: 'count', name: 'Its note', min: 0, max: 24, def: 4 },
    glow: skin('aqua'),
  },
  build(o, m) {
    m.at({ at: [0, 0.06, 0], tip: 4 }, () => {
      m.part(
        o.skin,
        (t) => {
          bx(t, 0, 0.7, 0, 1.9, 0.07, 0.84, 0.02);
          for (const s of [-1, 1]) bx(t, s * 0.86, -0.02, 0, 0.09, 0.73, 0.76, 0.02);
        },
        satin,
      );
      m.part(
        `${o.skin}-`,
        (t) =>
          around(9, (c, s, i) =>
            facing(
              t,
              [
                v(0.12 + c * 0.24, 0.772, s * 0.24),
                v(0.12 + cos((i / 9) * TAU + 0.7) * 0.24, 0.772, sin((i / 9) * TAU + 0.7) * 0.24),
                v(
                  0.12 + cos((i / 9) * TAU + 0.35) * (0.3 + (i % 3) * 0.05),
                  0.79 + (i % 2) * 0.04,
                  sin((i / 9) * TAU + 0.35) * (0.3 + (i % 3) * 0.05),
                ),
              ],
              [0, 1, 0],
            ),
          ),
        matt,
      );
      m.at({ at: [0.62, 0.77, 0.05], deg: 172, scale: 1.4 }, () => good(m, 'screens', 1));
      m.at({ at: [-0.72, 0.77, -0.12], scale: 1.4 }, () => good(m, 'cups', 1));
      m.part(
        'paper',
        (t) => {
          for (let i = 0; i < 4; i++)
            bx(t, -0.5 + i * 0.012, 0.77 + i * 0.011, 0.12, 0.28, 0.01, 0.36, 0.003);
        },
        matt,
      );
    });
    m.toy(
      {
        name: 'crystal',
        sound: 'chime',
        dusk: true,
        note: o.note,
        says: [
          'Tinnng. That’s my alarm.',
          'It came up through “L to P”.',
          'It’s very good for ideas. It’s no good for elbows.',
        ],
      },
      () => {
        m.part(
          o.glow,
          (t) => {
            shard(t, 0.1, 0, 1.75, 0.2, 0.03, 0, 0.2);
            shard(t, -0.06, -0.16, 1.18, 0.12, -0.2, -0.16, 0.9);
            shard(t, 0.3, 0.14, 1.3, 0.13, 0.16, 0.08, 0.5);
          },
          { glow: 0.62, gloss: 1, crease: 0 },
        );
        m.lamp([0.1, 1.3, -0.45], o.glow, 1, 3.4);
      },
    );
    // The mind-your-head hat, on the tip.
    m.part(
      'sunflower',
      (t) => {
        lathe(t, [p(0.24, 1.6), p(0.17, 1.62), p(0.16, 1.7), p(0.1, 1.8), p(0, 1.83)], 14, 0.15, 0);
        bx(t, 0.15, 1.72, 0, 0.05, 0.12, 0.27, 0.02);
      },
      shiny,
    );
    m.part(
      'plum',
      (t) => {
        drum(t, -0.35, 0.8, 0.36, 0.46, 0.25, 14, 0.03);
        drum(t, -0.35, 0.8, 0, 0.36, 0.05, 8, 0.01, 0.05);
        drum(t, -0.35, 0.8, 0, 0.05, 0.24, 12, 0.015);
      },
      satin,
    );
    m.solid(-0.98, 0.98, -0.45, 0.45, 1.2);
    m.place([-0.35, 0, 0.8], 'desk', 'sit', 0);
    m.place([0.4, 0, -0.95], 'watch', 'stand', 180);
  },
});

/** The geologist. He is whispering, because they are asleep, or listening. */
export const mole = piece({
  id: 'in_c223_3_mole',
  name: 'Whispering geologist',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    // His square of string, and what is under the carpet.
    m.part(
      'cocoa',
      (t) =>
        facing(
          t,
          [v(-0.75, 0.014, -0.75), v(0.75, 0.014, -0.75), v(0.75, 0.014, 0.5), v(-0.75, 0.014, 0.5)],
          [0, 1, 0],
        ),
      { crease: 0, casts: false, gloss: 0 },
    );
    m.part(
      'umber',
      (t) => {
        for (const [x, z, r] of [
          [-0.4, -0.3, 0.09],
          [0.32, 0.18, 0.07],
          [0.5, -0.5, 0.1],
          [-0.55, 0.3, 0.06],
        ] as const)
          egg(t, x, 0.02, z, r, r * 0.6, r, 7, 4);
      },
      matt,
    );
    m.part(
      'snow',
      (t) => {
        for (const [a, b] of [
          [-0.75, -0.75],
          [0.75, -0.75],
          [0.75, 0.5],
          [-0.75, 0.5],
        ] as const)
          rod(t, v(a, 0, b), v(a, 0.26, b), 0.022, 5);
        for (const y of [0.2]) {
          for (const z of [-0.75, 0.5]) rod(t, v(-0.75, y, z), v(0.75, y, z), 0.009, 3);
          for (const x of [-0.75, 0.75]) rod(t, v(x, y, -0.75), v(x, y, 0.5), 0.009, 3);
        }
      },
      matt,
    );
    for (const [i, c] of ['tomato', 'sunflower', 'lagoon'].entries())
      m.part(
        c,
        (t) => {
          const [x, z] = [
            [-0.15, -0.6],
            [0.6, -0.1],
            [-0.62, -0.05],
          ][i]! as [number, number];
          rod(t, v(x, 0, z), v(x, 0.36, z), 0.008, 3);
          board(t, [p(x, 0.36), p(x + 0.15, 0.3), p(x, 0.24)], z - 0.006, 0.012);
        },
        matt,
      );
    m.toy(
      {
        name: 'small crystal',
        sound: 'chime',
        dusk: true,
        note: 19,
        says: ['tink', '“That’s the baby,” whispers the mole.'],
      },
      () => {
        m.part(
          'blush',
          (t) => {
            shard(t, 0.1, -0.35, 0.34, 0.07, 0.1, -0.05, 0.4);
            shard(t, 0.0, -0.4, 0.2, 0.05, -0.3, -0.1, 0.1);
          },
          { glow: 0.7, gloss: 1, crease: 0 },
        );
        m.lamp([0.1, 0.4, -0.5], 'blush', 0.8, 2.4);
      },
    );
    m.toy(
      {
        name: 'geologist',
        kind: 'once',
        secs: 3,
        sound: 'scratch',
        says: [
          '“Shhh. They’re growing.”',
          '“This one’s four hundred million years old. It got here Monday.”',
          '“Don’t clap. We think that’s how they breed.”',
          '“That one said *ting*.”'.replace(/\*/g, ''),
        ],
      },
      () =>
        m.at({ at: [0.05, 0, 0.12], scale: 1.35 }, () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0], by: 0.12, every: 1.4 }, () =>
            folk(m, {
              c: 'slate',
              ear: 'none',
              muzzle: 'blush',
              nose: 'flamingo',
              fat: 1.15,
              arms: 'front',
              sit: false,
              feet: 'blush',
              body: () => {
                m.part(
                  'biscuit',
                  (t) => lathe(t, [p(0.255, 0.07), p(0.262, 0.17), p(0.24, 0.33), p(0.165, 0.49)], 13),
                  matt,
                );
                m.part(
                  'crust',
                  (t) => {
                    for (const s of [-1, 1]) bx(t, s * 0.11, 0.18, -0.24, 0.11, 0.1, 0.05, 0.015);
                  },
                  matt,
                );
              },
              head: () => {
                m.part(
                  'tomato',
                  (t) => {
                    egg(t, 0, 0.09, 0.01, 0.222, 0.16, 0.222, 12, 6);
                    drum(t, 0, 0, 0.055, 0.075, 0.26, 14, 0.008);
                  },
                  shiny,
                );
                m.part('gold', (t) => plate(t, 0, 0.15, -0.19, 0.06, 0.05, 12), shiny);
                // Glasses as thick as the bottoms of two jars.
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) board(t, round(12, 0.072, s * 0.082, 0.04), -0.226, 0.02);
                  },
                  shiny,
                );
                m.part(
                  'ice',
                  (t) => {
                    for (const s of [-1, 1]) board(t, round(12, 0.055, s * 0.082, 0.04), -0.238, 0.014);
                  },
                  { gloss: 1, glow: 0.2 },
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.075, 0.035, -0.242, 0.018, 1, 6, 4);
                  },
                  shiny,
                );
              },
            }),
          ),
        ),
    );
    m.toy(
      {
        name: 'head lamp',
        sound: 'click',
        dusk: true,
        says: ['Click. He finds it easier in the dark. He’s a mole.'],
      },
      () => {
        m.part('bulb', (t) => plate(t, 0.05, 1.12, -0.16, 0.075, 0.03, 12), lit);
        m.lamp([0.05, 1.05, -0.55], 'bulb', 1.2, 3.2);
      },
    );
    m.solid(-0.78, 0.78, -0.78, 0.5, 0.5);
    m.solidRound(0.05, 0.12, 0.32, 1.3);
  },
});

/** The tuning fork. He told them not to. Everything in the building sings, and the lights stop to listen. */
export const fork = piece({
  id: 'in_c223_3_fork',
  name: 'Tuning fork as high as a door',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How tall', 1.9, 1, 2.6, 0.05), far: size('How far it is heard', 4.2, 1, 5, 0.1) },
  build(o, m) {
    const { h, far } = o;
    m.part('plum', (t) => {
      drum(t, 0, 0, 0, 0.16, 0.42, 18, 0.05);
      drum(t, 0, 0, 0.16, 0.3, 0.26, 16, 0.05);
    });
    const TUNE = [0, 4, 7, 12, 7, 11, 14, 19];
    const CS = ['aqua', 'flamingo', 'periwinkle', 'sunflower'];
    m.toy(
      {
        name: 'tuning fork',
        kind: 'once',
        secs: 9,
        sound: 'gong',
        hush: 0.94,
        then: TUNE.map((n, i): ['chime', number, number] => ['chime', 0.9 + i * 0.62, n]),
        says: [
          'Don’t. Touch. The… oh.',
          'Sssh. They’re doing the second verse.',
          'That’s the lights off and the choir on.',
          'It’s an A. It’s a very big A.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.3, 0], by: 0.035, every: 0.09 }, () => {
          m.part(
            'chrome',
            (t) => {
              const w = h * 0.13;
              pipe(t, [v(0, 0.24, 0), v(0, h * 0.42, 0)], 0.055, 10);
              pipe(
                t,
                [
                  v(-w, h, 0),
                  v(-w, h * 0.62, 0),
                  v(-w * 0.8, h * 0.5, 0),
                  v(-w * 0.3, h * 0.43, 0),
                  v(w * 0.3, h * 0.43, 0),
                  v(w * 0.8, h * 0.5, 0),
                  v(w, h * 0.62, 0),
                  v(w, h, 0),
                ],
                0.062,
                10,
              );
            },
            shiny,
          );
        });
        m.far(() => {
          // Rings go out over the carpet, one for every note, and little lights go up out of them.
          TUNE.forEach((_, i) => {
            const c = CS[i % 4]!;
            const r = 0.6 + (far * (i + 1)) / TUNE.length;
            m.cue({ after: 0.9 + i * 0.62, lasts: 1.9 }, () => {
              m.move({ k: 'show', at: [0, 0.03, 0] }, () => {
                m.part(
                  c,
                  (t) => {
                    const n = 40;
                    for (let k = 0; k < n; k++) {
                      const q = (e: number, w: number): V3 => [
                        cos(((k + e) / n) * TAU) * w,
                        0.035,
                        sin(((k + e) / n) * TAU) * w,
                      ];
                      // (Only as far as the floor goes.)
                      if (q(0.5, r)[2] > -2.35 && Math.abs(q(0.5, r)[0] + 0.95) < 5)
                        facing(t, [q(0, r - 0.07), q(1, r - 0.07), q(1, r), q(0, r)], [0, 1, 0]);
                    }
                  },
                  { ...lit, crease: 0 },
                );
              });
            });
            around(5, (x, z, k) => {
              if (z * r < -2.2) return;
              m.passes(
                [0, 2.6, 0],
                () => m.part(c, (t) => shard(t, x * r, z * r, 0.24, 0.045, 0, 0, k), { ...lit, crease: 0 }),
                { after: 0.9 + i * 0.62 + k * 0.07, lasts: 2.2 },
              );
            });
            if (i % 2) return;
            m.cue({ after: 0.9 + i * 0.62 }, () =>
              m.lamp([cos(i * 1.3) * r * 0.7, 1.1, sin(i * 1.3) * r * 0.5 + 0.4], c, 1.5, 4.5),
            );
          });
        });
      },
    );
    m.solidRound(0, 0, 0.4, h);
  },
});

/** The filing cabinet has gone up in the world, on the slant. */
export const files = piece({
  id: 'in_c223_3_files',
  name: 'Cabinet on a crystal',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { note: { kind: 'count', name: 'Its note', min: 0, max: 24, def: 9 }, glow: skin('periwinkle') },
  build(o, m) {
    m.part('plum', (t) => torn(t, 0.34, 2), matt);
    m.toy(
      {
        name: 'crystal',
        sound: 'chime',
        dusk: true,
        note: o.note,
        says: ['Ting. Everything from “M” is on the floor.', 'It’s filing itself.'],
      },
      () => {
        m.part(
          o.glow,
          (t) => {
            shard(t, 0.16, 0, 0.74, 0.2, -0.1, 0, 0.2);
            shard(t, -0.24, -0.1, 0.36, 0.13, -0.3, -0.2, 0.5);
            shard(t, 0.46, -0.16, 0.55, 0.12, 0.35, -0.2, 0.9);
          },
          { glow: 0.62, gloss: 1, crease: 0 },
        );
        m.lamp([0, 0.6, -0.6], o.glow, 0.9, 3.2);
      },
    );
    m.at({ at: [-0.02, 0.36, 0.12], tip: 14 }, () => {
      m.part('sunflower', (t) => bx(t, 0, 0, 0, 0.62, 1.2, 0.56, 0.03), satin);
      m.part(
        'sunflower+',
        (t) => {
          for (const y of [0.05, 0.81]) bx(t, 0, y, -0.29, 0.54, 0.33, 0.03, 0.01);
        },
        satin,
      );
      m.toy(
        {
          name: 'drawer',
          sound: 'slide',
          says: ['Slide. …Slide. Clunk.', 'It’s opened itself at “C”, for “crystal”.'],
        },
        () =>
          m.move({ k: 'open', way: [0, 0, -0.34] }, () => {
            m.part(
              'sunflower+',
              (t) => {
                bx(t, 0, 0.43, -0.29, 0.54, 0.33, 0.03, 0.01);
                bx(t, 0, 0.45, -0.05, 0.5, 0.2, 0.46, 0.01);
              },
              satin,
            );
            m.part(
              'paper',
              (t) => {
                for (let i = 0; i < 5; i++)
                  bx(t, ((i * 3) % 4) * 0.012, 0.5, -0.22 + i * 0.08, 0.42, 0.24, 0.012, 0.003);
              },
              matt,
            );
          }),
      );
      m.part(
        'chrome',
        (t) => {
          for (const y of [0.22, 0.6, 0.98]) bx(t, 0, y, -0.33, 0.18, 0.03, 0.03, 0.01);
        },
        shiny,
      );
    });
    m.part(
      'paper',
      (t) => {
        for (const [x, z, a] of [
          [-0.75, -0.5, 0.4],
          [-0.95, -0.2, 1.2],
          [-0.62, -0.85, 2],
          [0.7, -0.6, 0.8],
        ] as const) {
          const [c, s] = [cos(a), sin(a)];
          const q = (u: number, w: number): V3 => [x + u * c - w * s, 0.014, z + u * s + w * c];
          facing(t, [q(-0.1, -0.14), q(0.1, -0.14), q(0.1, 0.14), q(-0.1, 0.14)], [0, 1, 0]);
        }
      },
      { crease: 0, casts: false, gloss: 0 },
    );
    m.solid(-0.42, 0.6, -0.4, 0.45, 1.5);
  },
});

/** One that came in through the ceiling. */
export const hanging = piece({
  id: 'in_c223_3_hanging',
  name: 'Crystals from above',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    h: size('How long', 0.9, 0.3, 1.6, 0.05),
    skin: skin('ice'),
    note: { kind: 'count', name: 'Its note', min: 0, max: 24, def: 12 },
  },
  build(o, m) {
    m.toy(
      {
        name: 'crystal',
        sound: 'chime',
        dusk: true,
        note: o.note,
        says: ['That isn’t ours. Upstairs have got them too.', 'Tingggg.'],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            const q: Tris = [];
            shard(q, 0, 0, o.h, 0.17, 0.05, 0, 0.3);
            shard(q, 0.2, 0.05, o.h * 0.6, 0.11, 0.25, 0.1, 0.7);
            shard(q, -0.18, -0.06, o.h * 0.72, 0.12, -0.18, -0.1, 0.1);
            shard(q, 0.02, -0.2, o.h * 0.45, 0.09, 0, -0.3, 0.5);
            // (Upside down: about x, so that what faced out still does.)
            for (let i = 0; i < q.length; i += 3) t.push(q[i]!, -q[i + 1]!, -q[i + 2]!);
          },
          { glow: 0.62, gloss: 1, crease: 0, casts: false },
        );
        m.lamp([0, -o.h, 0], o.skin, 1.1, 4.2);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C223-3',
  name: 'Crystal tower',
  w: 10.8,
  d: 7.4,
  h: 4,
  shape: 'cut',
  floor: 'carpet',
  paper: 'half',
  paint: {
    floor: 'violet',
    floor2: 'violet',
    wall: 'mauve',
    wall2: 'plum',
    trim: 'snow',
    one: 'plum',
    two: 'lagoon',
    three: 'sunflower',
    wood: 'birch',
  },
  dim: 0.44,
  says: [
    'We’ve asked for a new carpet. They’ve asked for a word with the carpet.',
    'I sit by the F sharp.',
    'It’s quiet here. It’s so the mole can hear.',
    'Facilities say it’s “just the building growing”.',
    'Mind the points. That one’s got a hat on. It didn’t help Sue.',
    'If you hum, they hum back.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.8, h: 2.5, glass: true, c: 'plum' },
    { kind: 'window', wall: 'front', along: 3, w: 1.6, h: 1.7, up: 0.8 },
    { kind: 'window', wall: 'front', along: -3, w: 1.6, h: 1.7, up: 0.8 },
    { kind: 'window', wall: 'left', along: 0.4, w: 1.2, h: 2.2, up: 1.1 },
    { kind: 'window', wall: 'right', along: 0.4, w: 1.2, h: 2.2, up: 1.1 },
  ],
  pieces: [
    {
      p: 'in_c223_3_cluster',
      at: [0.75, 0, 2.2],
      o: { h: 2.35, n: 8, note: 0, chair: true, skin: 'aqua', two: 'ice' },
    },
    {
      p: 'in_c223_3_cluster',
      at: [-1.35, 0, 2.75],
      o: { h: 1.6, n: 6, note: 2, skin: 'flamingo', two: 'blush' },
    },
    {
      p: 'in_c223_3_cluster',
      at: [2.9, 0, 2.7],
      o: { h: 1.3, n: 5, note: 4, skin: 'periwinkle', two: 'aqua' },
    },
    { p: 'in_c223_3_cluster', at: [-0.6, 0, 0.5], o: { h: 0.6, n: 4, note: 14, skin: 'aqua', two: 'ice' } },
    {
      p: 'in_c223_3_cluster',
      at: [4.5, 0, -1.9],
      o: { h: 0.9, n: 5, note: 12, skin: 'flamingo', two: 'blush' },
    },
    { p: 'in_c223_3_desk', at: [-3.3, 0, -0.9], deg: 14, o: { note: 7 } },
    { p: 'in_c223_3_fork', at: [0.95, 0, -1.15], o: { far: 3.4 } },
    { p: 'in_c223_3_mole', at: [2.6, 0, -0.6], deg: -14 },
    { p: 'in_c223_3_files', at: [-3.6, 0, 1.95], deg: 18 },
    { p: 'in_desk', at: [4.15, 0, 0.75], deg: 24, o: { skin: 'birch', seat: 'lagoon' } },
    { p: 'in_c223_3_hanging', at: [-2.2, 0, 1.6] },
    { p: 'in_doormat', at: [0, 0, -3.2], o: { w: 1.6, skin: 'plum' } },
  ],
};
export default room;

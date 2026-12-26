import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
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
import { around, bedding, bird, disc, eyes, flat, leaf, lit, matt, satin, shiny } from './_tower';

/** A box wider at the top than at the bottom, both ways: half widths `a` below and `b` above. */
function wedge(
  t: number[],
  y0: number,
  y1: number,
  a: number,
  b: number,
  z0: number,
  z1: number,
  lean = 0,
  x = 0,
): void {
  // (`lean`: how much further out its front is at the top.)
  const q = (s: number, up: boolean, front: boolean): V3 =>
    v(x + s * (up ? b : a), up ? y1 : y0, front ? z0 - (up ? lean : 0) : z1);
  facing(t, [q(-1, false, true), q(1, false, true), q(1, true, true), q(-1, true, true)], [0, 0, -1]);
  facing(t, [q(-1, false, false), q(1, false, false), q(1, true, false), q(-1, true, false)], [0, 0, 1]);
  for (const s of [-1, 1])
    facing(t, [q(s, false, true), q(s, false, false), q(s, true, false), q(s, true, true)], [s, 0, 0]);
  facing(t, [q(-1, true, true), q(1, true, true), q(1, true, false), q(-1, true, false)], [0, 1, 0]);
}

/** The cupboard. It has been to the gym. */
export const cupboard = piece({
  id: 'in_r222_2_cupboard',
  name: 'Broad cupboard',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: {
    h: size('How tall', 2.2, 1, 3, 0.1),
    a: size('Foot', 0.75, 0.4, 2, 0.05),
    b: size('Shoulders', 1.75, 0.6, 3, 0.05),
    skin: skin('two'),
  },
  build(o, m) {
    const [h, a, b] = [o.h, o.a / 2, o.b / 2];
    m.solid(-a - 0.15, a + 0.15, -0.5, 0, h);
    m.part(
      o.skin,
      (t) => {
        wedge(t, 0.1, h, a, b, -0.42, 0, 0.12);
      },
      { ...satin, crease: 0 },
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -b - 0.05, b + 0.05, h, h + 0.08, -0.6, 0, 0.03);
        soft(t, -a - 0.03, a + 0.03, 0, 0.11, -0.44, 0, 0.02);
      },
      satin,
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        for (const s of [-1, 1]) {
          const at = (k: number, e: number): V3 => {
            const y = 0.2 + k * (h - 0.32);
            const w = a + (b - a) * ((y - 0.1) / (h - 0.1));
            return v(s * (e ? w - 0.07 : 0.03), y, -0.432 - 0.12 * ((y - 0.1) / (h - 0.1)));
          };
          facing(t, [at(0, 0), at(0, 1), at(1, 1), at(1, 0)], [0, 0, -1]);
        }
      },
      { ...satin, casts: false, crease: 0 },
    );
    m.part(
      'brass',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.09, h * 0.5, -0.52, 0.035, 1, 8, 5);
      },
      shiny,
    );
    // On top, a cup it won.
    m.part(
      'gold',
      (t) => {
        lathe(
          t,
          [
            p(0, h + 0.08),
            p(0.1, h + 0.08),
            p(0.08, h + 0.13),
            p(0.025, h + 0.18),
            p(0.035, h + 0.23),
            p(0.12, h + 0.32),
            p(0.13, h + 0.46),
            p(0.115, h + 0.46),
            p(0, h + 0.36),
          ],
          12,
          0,
          -0.28,
        );
        for (const s of [-1, 1])
          pipe(
            t,
            bend([s * 0.12, h + 0.43, -0.28], [s * 0.26, h + 0.4, -0.28], [s * 0.09, h + 0.27, -0.28], 5),
            0.013,
            5,
          );
      },
      shiny,
    );
  },
});

/** An armchair with the shoulders of a wardrobe and very small feet. */
export const chair = piece({
  id: 'in_r222_2_chair',
  name: 'Broad armchair',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato'), pillow: skin('three', 'Cushion') },
  build(o, m) {
    m.solid(-0.55, 0.55, -0.42, 0.45, 1.2);
    m.part(
      'oak',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-0.2, 0.22])
            lathe(t, [p(0, 0), p(0.025, 0), p(0.055, 0.14), p(0, 0.14)], 8, s * 0.2, z);
      },
      { gloss: 0.4 },
    );
    m.part(
      o.skin,
      (t) => {
        wedge(t, 0.13, 0.46, 0.3, 0.46, -0.32, 0.36, 0.1);
        // The back: up and out, up and out.
        const q = (y: number, w: number, z: number, d: number): V3[] => [
          v(-w, y, z - d),
          v(w, y, z - d),
          v(w, y, z + d),
          v(-w, y, z + d),
        ];
        const rows = [
          q(0.42, 0.42, 0.3, 0.1),
          q(0.85, 0.62, 0.34, 0.11),
          q(1.18, 0.82, 0.38, 0.12),
          q(1.28, 0.76, 0.39, 0.09),
        ];
        for (let i = 0; i < 3; i++)
          for (let k = 0; k < 4; k++)
            facing(
              t,
              [rows[i]![k]!, rows[i]![(k + 1) % 4]!, rows[i + 1]![(k + 1) % 4]!, rows[i + 1]![k]!],
              k === 0 ? [0, 0, -1] : k === 1 ? [1, 0, 0] : k === 2 ? [0, 0, 1] : [-1, 0, 0],
            );
        facing(t, rows[3]!, [0, 1, 0]);
        for (const s of [-1, 1]) wedge(t, 0.35, 0.72, 0.07, 0.13, -0.34, 0.3, 0.1, s * 0.5);
      },
      { ...matt, crease: 0 },
    );
    m.part(o.pillow, (t) => soft(t, -0.36, 0.36, 0.44, 0.56, -0.38, 0.2, 0.05), matt);
    m.place([0, 0.55, -0.04], 'rest', 'sit');
  },
});

/** The lifter. He is a mouse, and he is lifting two geraniums. */
export const lifter = piece({
  id: 'in_r222_2_lifter',
  name: 'Mouse who lifts',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('mist') },
  build(o, m) {
    m.solid(-0.55, 0.55, -0.45, 0.45, 0.3);
    // Three steps for the winner; he is all three.
    m.part(
      'snow',
      (t) => {
        wedge(t, 0, 0.3, 0.42, 0.55, -0.36, 0.42, 0.06);
      },
      { ...satin, crease: 0 },
    );
    m.part(
      'sunflower',
      (t) => {
        disc(t, 0, 0.306, 0.02, 0.33, 18);
      },
      flat,
    );
    m.toy(
      {
        name: 'weight lifter',
        sound: 'cheer',
        says: [
          'Hup! …And the geraniums live to see another day.',
          'He’s lifting for two.',
          'It’s all in the whiskers.',
        ],
      },
      () => {
        const r = 'peach';
        m.at({ at: [0, 0.3, 0], scale: 1.15 }, () => {
          // Broad at the top, of course. In a striped vest.
          m.part(
            o.skin,
            (t) => {
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.07, 0.02, 0), v(s * 0.05, 0.2, 0.01)], [0.045, 0.05], 7);
                ball(t, s * 0.075, 0.025, -0.04, 0.045, 0.6, 7, 4);
              }
              ball(t, 0, 0.68, -0.03, 0.12, 1, 12, 7);
              for (const s of [-1, 1]) ball(t, s * 0.12, 0.8, 0.01, 0.075, 1, 9, 5);
              pipe(t, bend([0, 0.2, 0.08], [0.1, 0.1, 0.34], [0.26, 0.24, 0.3], 6), 0.013, 5);
            },
            matt,
          );
          for (const q of [0, 1])
            m.part(
              q ? 'snow' : 'tomato',
              (t) => {
                for (let i = q; i < 6; i += 2) {
                  const k = i / 6;
                  drum(
                    t,
                    0,
                    0,
                    0.18 + i * 0.065,
                    0.247 + i * 0.065,
                    0.09 + 0.1 * (k + 1 / 6),
                    12,
                    0.006,
                    0.09 + 0.1 * k,
                  );
                }
              },
              matt,
            );
          m.part(
            'icing',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.12, 0.8, -0.045, 0.045, 1, 7, 4);
              ball(t, 0, 0.665, -0.155, 0.025, 1, 7, 4);
            },
            matt,
          );
          eyes(m, 0.045, 0.71, -0.135, 0.02);
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend([0, 0.635, -0.15], [s * 0.06, 0.6, -0.16], [s * 0.11, 0.66, -0.13], 4),
                  [0.018, 0.016, 0.012, 0.008, 0.004],
                  5,
                );
            },
            satin,
          );
          m.move({ k: 'open', way: [0, 0.52, 0] }, () => {
            m.part(
              r,
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.27, 0.52, -0.12, 0.035, 1, 7, 4);
              },
              matt,
            );
            m.part('chrome', (t) => pipe(t, [v(-0.72, 0.52, -0.12), v(0.72, 0.52, -0.12)], 0.02, 7), shiny);
            for (const s of [-1, 1])
              m.at({ at: [s * 0.66, 0.52, -0.12] }, () => weight(m, s > 0 ? 'icing' : 'tomato', 1));
          });
          // Arms: down by the bar, or up with it.
          m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.52, 0], by: 0.95 }, () =>
            m.part(
              o.skin,
              (t) => {
                for (const s of [-1, 1])
                  pipe(t, [v(s * 0.18, 0.54, 0), v(s * 0.25, 0.53, -0.09)], [0.05, 0.035], 7);
              },
              matt,
            ),
          );
        });
      },
    );
  },
});
/** A weight: a flower pot either side of its own rim, with what grows in it. */
function weight(m: RoomMaker, c: string, k: number): void {
  m.at({ scale: k }, () => {
    m.part(
      'terracotta',
      (t) =>
        lathe(
          t,
          [p(0, -0.2), p(0.13, -0.2), p(0.18, 0.02), p(0.21, 0.02), p(0.21, 0.09), p(0.17, 0.09), p(0, 0.05)],
          14,
        ),
      matt,
    );
    m.part(
      'leaf',
      (t) =>
        around(6, (x, z) =>
          leaf(t, bend([0, 0.05, 0], [x * 0.09, 0.22, z * 0.09], [x * 0.2, 0.18, z * 0.2], 4), 0.12, [
            -z,
            0,
            x,
          ]),
        ),
      matt,
    );
    m.part(
      c,
      (t) => {
        around(5, (x, z, i) => ball(t, x * 0.09, 0.24 + 0.03 * (i % 2), z * 0.09, 0.06, 0.9, 7, 4));
        ball(t, 0, 0.3, 0, 0.065, 0.9, 7, 4);
      },
      matt,
    );
  });
}

/** The rack: barbells by size, each with something growing at both ends. */
export const rack = piece({
  id: 'in_r222_2_rack',
  name: 'Rack of flower-pot weights',
  shelf: 'fun',
  zero: 'back',
  params: { n: count('Barbells', 3, 1, 4) },
  build(o, m) {
    m.part(
      'navy',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * 0.4, 0, -0.5), v(s * 0.55, 0.35 + o.n * 0.42, -0.1)], 0.045, 7);
          pipe(t, [v(s * 0.4, 0, -0.06), v(s * 0.55, 0.35 + o.n * 0.42, -0.1)], 0.035, 6);
        }
      },
      satin,
    );
    m.toy(
      {
        name: 'barbells',
        kind: 'once',
        secs: 2,
        sound: 'clunk',
        says: [
          'Light: daisies. Medium: tulips. Heavy: a tree.',
          'Water before lifting.',
          'Three sets of ten petals.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const [y, z] = [0.42 + i * 0.42, -0.5 + i * 0.13];
          const w = 0.72 + i * 0.12;
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5, phase: i / 3 }, () => {
            m.part('chrome', (t) => pipe(t, [v(-w, y, z), v(w, y, z)], 0.022, 7), shiny);
            for (const s of [-1, 1])
              m.at({ at: [s * (w - 0.05), y, z] }, () =>
                weight(m, ['snow', 'icing', 'sunflower', 'tomato'][i]!, 0.72 + i * 0.16),
              );
          });
        }
      },
    );
    m.part(
      'navy',
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (const s of [-1, 1])
            pipe(
              t,
              [
                v(s * (0.42 + i * 0.05), 0.36 + i * 0.42, -0.4 + i * 0.13),
                v(s * (0.42 + i * 0.05), 0.385 + i * 0.42, -0.58 + i * 0.13),
              ],
              0.02,
              5,
            );
      },
      satin,
    );
  },
});

/** Try your strength: a mallet, a tower of lamps, and a bell at the top that only the mouse has ever rung. */
export const striker = piece({
  id: 'in_r222_2_striker',
  name: 'Try-your-strength tower',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How high', 2.55, 1.6, 3.4, 0.05), skin: skin('navy') },
  build(o, m) {
    const { h } = o;
    const n = 7;
    const at = (i: number) => 0.5 + (i * (h - 0.95)) / (n - 1);
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.42, 0.42, 0, 0.16, -0.62, 0.2, 0.04);
        soft(t, -0.17, 0.17, 0.16, h - 0.28, 0, 0.12, 0.04);
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -0.06, 0.06, 0.2, h - 0.34, -0.012, 0.01, 0.005);
        for (let i = 0; i < n; i++) for (const s of [-1, 1]) ball(t, s * 0.115, at(i), 0, 0.034, 1, 7, 4);
      },
      satin,
    );
    m.toy(
      {
        name: 'try your strength',
        kind: 'once',
        secs: 7,
        sound: 'swish',
        then: [
          ['thump', 0.42],
          ...Array.from({ length: n }, (_, i): ['tick', number, number] => ['tick', 0.52 + i * 0.13, i * 2]),
          ['bell', 1.5, 5],
          ['cheer', 1.75],
          ['cluck', 3.6],
        ],
        says: [
          'DING. You’re stronger than the wardrobe.',
          'It’s not muscles. It’s how you hold the biscuit.',
          'First prize: one chicken.',
          'The mouse did it with one paw. He was on the telephone.',
        ],
      },
      () => {
        // The mallet, on its own two feet.
        m.vanish([0.62, 0.1, -0.35], () => mallet(m, [-0.56, 0.02, -0.2], 0), {
          after: 0,
          flat: true,
          lasts: 1.1,
        });
        m.appear(
          [0, 0, 0],
          () => {
            m.cue({ after: 0.12, lasts: 0.95 }, () =>
              m.move({ k: 'show', at: [0, 0, 0], flat: true }, () =>
                m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.12, -1.25], by: 1.38 }, () =>
                  m.at({ at: [0, 0.12, -1.25] }, () => mallet(m, [0, 0, 0], 0)),
                ),
              ),
            );
          },
          { flat: true },
        );
        m.cue({ after: 0.42, lasts: 0.25 }, () =>
          m.move({ k: 'open', way: [0, -0.05, 0] }, () =>
            m.part('tomato', (t) => drum(t, 0, -0.38, 0.16, 0.25, 0.17, 16, 0.03), shiny),
          ),
        );
        // The puck, and a lamp for every stone.
        m.cue({ after: 0.42, lasts: 3.4 }, () =>
          m.move({ k: 'open', way: [0, h - 0.72, 0] }, () =>
            m.part('chrome', (t) => soft(t, -0.1, 0.1, 0.24, 0.33, -0.05, -0.015, 0.012), shiny),
          ),
        );
        for (let i = 0; i < n; i++)
          m.cue({ after: 0.52 + i * 0.13 }, () =>
            m.move({ k: 'show', at: [0, at(i), 0], flat: true }, () =>
              m.part(
                ['leaf', 'leaf', 'sunflower', 'sunflower', 'marigold', 'tomato', 'tomato'][i]!,
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.115, at(i), -0.004, 0.044, 1, 8, 5);
                },
                lit,
              ),
            ),
          );
        m.cue({ after: 1.45 }, () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, h, 0], by: 0.22, every: 0.16 }, () =>
            m.part(
              'gold',
              (t) =>
                lathe(
                  t,
                  [p(0.2, h - 0.26), p(0.17, h - 0.2), p(0.13, h - 0.06), p(0.05, h), p(0, h)],
                  16,
                  0,
                  0.02,
                ),
              shiny,
            ),
          );
          m.lamp([0, h - 0.3, -0.7], 'bulb', 2.2, 4);
        });
        for (let k = 0; k < 16; k++)
          m.passes(
            [cos(k * 0.72) * (0.5 + 0.12 * (k % 4)), -0.9, sin(k * 0.72) * 0.6 - 0.4],
            () =>
              m.part(
                ['tomato', 'sunflower', 'lagoon', 'snow'][k % 4]!,
                (t) => soft(t, -0.03, 0.03, h - 0.05, h + 0.01, -0.03, -0.015, 0.002),
                {
                  casts: false,
                },
              ),
            { after: 1.5 + 0.04 * (k % 5), lasts: 1.4, up: 0.35 },
          );
        // First prize. She'd rather have been second.
        m.appear(
          [0.7, 0, -0.3],
          () =>
            m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.5 }, () =>
              m.at({ at: [0.7, 0, -0.3], deg: 18, scale: 1.25 }, () => {
                m.part(
                  'snow',
                  (t) => {
                    ball(t, 0, 0.2, 0, 0.17, 0.95, 11, 7);
                    ball(t, 0, 0.4, -0.08, 0.09, 1.1, 9, 6);
                    lathe(t, [p(0, 0.2), p(0.06, 0.24), p(0, 0.42)], 6, 0, 0.15);
                  },
                  { gloss: 0.1 },
                );
                m.part('tomato', (t) => {
                  for (const k of [-0.03, 0.02, 0.07]) ball(t, 0, 0.51 - k * 0.2, -0.1 + k, 0.026, 1.2, 6, 4);
                  ball(t, 0, 0.34, -0.165, 0.02, 1.4, 6, 4);
                });
                m.part('marigold', (t) => {
                  lathe(t, [p(0, 0), p(0.02, 0), p(0.014, 0.08), p(0, 0.08)], 5, 0.06, 0);
                  lathe(t, [p(0, 0), p(0.02, 0), p(0.014, 0.08), p(0, 0.08)], 5, -0.06, 0);
                  ball(t, 0, 0.4, -0.17, 0.026, 0.6, 6, 3);
                });
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.045, 0.43, -0.145, 0.013, 1.2, 5, 3);
                  },
                  shiny,
                );
                // Her rosette.
                m.part('sunflower', (t) =>
                  around(8, (c, s) => ball(t, c * 0.05 + 0.02, 0.24 + s * 0.05, -0.165, 0.022, 1, 5, 3)),
                );
                m.part('lagoon', (t) => ball(t, 0.02, 0.24, -0.18, 0.035, 0.9, 8, 4), shiny);
              }),
            ),
          { after: 2.3 },
        );
      },
    );
    m.solid(-0.42, 0.42, -0.62, 0.2, h);
  },
});
/** Its foot at `at`, standing on its head's end, `deg` round. */
function mallet(m: RoomMaker, at: V3, deg: number): void {
  m.at({ at, deg }, () => {
    m.part('oak', (t) => pipe(t, [v(0, 0, 0), v(0, 0.95, 0)], 0.03, 7), satin);
    m.part('tomato', (t) => pipe(t, [v(0, 0.86, -0.2), v(0, 0.86, 0.2)], 0.13, 12), shiny);
    m.part(
      'gold',
      (t) => {
        for (const z of [-0.17, 0.17]) pipe(t, [v(0, 0.86, z - 0.02), v(0, 0.86, z + 0.02)], 0.136, 12);
      },
      shiny,
    );
  });
}

/** A tiny cup of tea on a very large table, brought by a crane, with ceremony. */
export const tea = piece({
  id: 'in_r222_2_tea',
  name: 'Tiny cup of tea',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('two') },
  build(o, m) {
    m.solid(-0.62, 0.62, -0.42, 0.42, 0.56);
    m.part(
      o.skin,
      (t) => {
        wedge(t, 0, 0.44, 0.22, 0.55, -0.16, 0.16, 0.18);
        wedge(t, 0.42, 0.56, 0.62, 0.72, -0.4, 0.42, 0.05);
      },
      { ...satin, crease: 0 },
    );
    m.toy(
      {
        name: 'cup of tea',
        kind: 'once',
        secs: 2.8,
        sound: 'chime',
        says: [
          'Pinkie out. That’s the hard part.',
          'Eighty kilos: easy. The cup: careful, careful…',
          'One lump. A small one.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.22, 0], every: 2.8 }, () => {
          m.part(
            'snow',
            (t) => {
              lathe(t, [p(0, 0.56), p(0.05, 0.56), p(0.09, 0.575), p(0, 0.57)], 12);
              lathe(
                t,
                [p(0, 0.575), p(0.02, 0.575), p(0.045, 0.6), p(0.05, 0.64), p(0.044, 0.64), p(0, 0.6)],
                12,
              );
              pipe(t, bend([-0.045, 0.63, 0], [-0.085, 0.62, 0], [-0.04, 0.6, 0], 4), 0.006, 4);
            },
            shiny,
          );
          m.part(
            'tomato',
            (t) => around(5, (c, s) => ball(t, c * 0.047, 0.615, s * 0.047, 0.008, 1, 5, 3)),
            flat,
          );
          m.part('coffee', (t) => disc(t, 0, 0.632, 0, 0.042, 9), shiny);
          m.move({ k: 'flicker', at: [0, 0.68, 0], by: 0, rate: 0.6, rise: 0.25 }, () =>
            m.part('snow', (t) => ball(t, 0, 0.69, 0, 0.022, 1.3, 6, 4), { gloss: 0, casts: false }),
          );
        }),
    );
    // A cushion under it, for safety.
    m.part(
      'snow',
      (t) => {
        soft(t, 0.24, 0.5, 0.56, 0.575, -0.2, 0.1, 0.005);
      },
      matt,
    );
  },
});

/** A bed broader at the head than at the foot. */
export const bed = piece({
  id: 'in_r222_2_bed',
  name: 'Broad bed',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('oak'), quilt: skin('two', 'Quilt') },
  build(o, m) {
    m.solid(-0.9, 0.9, -2.05, 0, 0.7);
    m.part(
      o.skin,
      (t) => {
        wedge(t, 0.05, 1.5, 0.75, 1.3, -0.12, 0, 0.04);
        wedge(t, 0.05, 0.62, 0.7, 0.88, -2.06, -1.94, 0.03);
        wedge(t, 0.08, 0.34, 0.7, 0.8, -1.98, -0.1, 0);
      },
      { gloss: 0.4, crease: 0 },
    );
    m.part(
      'three',
      (t) => {
        for (const s of [-1, 0, 1]) ball(t, s * 0.62, 1.12, -0.15, 0.075, 0.9, 9, 5);
      },
      satin,
    );
    m.at({ at: [0, 0, -0.14] }, () =>
      bedding(m, 1.55, 1.82, 0.32, o.quilt, { kind: 'stripes', c2: 'cream' }),
    );
  },
});

/** Lamps, each a good deal wider at the top. */
export const lamp = piece({
  id: 'in_r222_2_lamp',
  name: 'Broad lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How tall', 1.7, 0.6, 2.4, 0.1), skin: skin('three', 'Shade') },
  build(o, m) {
    const h = o.h;
    m.part(
      'navy',
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.12, 0),
            p(0.13, 0.03),
            p(0.025, 0.07),
            p(0.02, h * 0.5),
            p(0.05, h - 0.5),
            p(0, h - 0.48),
          ],
          12,
        );
      },
      satin,
    );
    m.toy(
      {
        name: 'broad lamp',
        sound: 'click',
        dusk: true,
        says: ['It’s been working on its shoulders.', 'Click. Phew. Click. Phew.'],
      },
      () => {
        m.part(o.skin, (t) => lathe(t, [p(0.07, h - 0.52), p(0.42, h), p(0.4, h), p(0.05, h - 0.5)], 18), {
          glow: 0.55,
          casts: false,
        });
        m.part(
          'bulb',
          (t) => {
            disc(t, 0, h - 0.03, 0, 0.39, 18);
            ball(t, 0, h, 0, 0.13, 0.9, 10, 6);
          },
          lit,
        );
        m.lamp([0, h + 0.15, -0.35], 'bulb', 1.3, 5);
      },
    );
  },
});

/** The struts that hold the shoulders up, coming in through the wall as they do. */
export const struts = piece({
  id: 'in_r222_2_struts',
  name: 'Slanting struts',
  shelf: 'show',
  zero: 'wall',
  params: {
    w: size('How far out', 0.75, 0.3, 1.5, 0.05),
    h: size('How tall', 3.1, 1, 4, 0.1),
    skin: skin('navy'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        pipe(t, [v(0, 0.02, -0.05), v(0, o.h, -o.w)], 0.085, 8);
        pipe(t, [v(0, o.h - 0.06, 0), v(0, o.h - 0.06, -o.w - 0.05)], 0.07, 7);
      },
      satin,
    );
    m.part(
      'brass',
      (t) => {
        for (const k of [0.06, 0.94]) ball(t, 0, o.h * k, -0.05 - (o.w - 0.05) * k, 0.11, 1, 9, 6);
      },
      shiny,
    );
  },
});

/** The crane who brings the tea: thin at the top, for a change. */
export const waiter = piece({
  id: 'in_r222_2_bird',
  name: 'Gull with a towel',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'trainer',
        kind: 'once',
        secs: 2,
        sound: 'honk',
        says: ['“And one! And two! And biscuit!”', 'She’s never lifted anything. She lifts spirits.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.5 }, () =>
          m.at({ deg: 0, scale: 1.9 }, () => {
            bird(m, 'snow', { belly: 'snow', wing: 'steel', tail: 'ink', beak: 'sunflower' });
            m.part(
              'tomato',
              (t) => {
                pipe(
                  t,
                  Array.from({ length: 11 }, (_, i) =>
                    v(cos(i * 0.6283) * 0.075, 0.27 + 0.02 * sin(i), -0.02 + sin(i * 0.6283) * 0.07),
                  ),
                  0.022,
                  5,
                );
              },
              matt,
            );
            m.part('chrome', (t) => pipe(t, [v(0.02, 0.33, -0.17), v(0.05, 0.31, -0.22)], 0.02, 6), shiny);
          }),
        ),
    );
  },
});

/** Broad shoulders: narrow at the bottom, wide at the top, and very gentle with the china. */
const room: RoomRecipe = {
  v: 1,
  id: 'R222-2',
  name: 'Broad shoulders',
  w: 9.2,
  d: 6.4,
  h: 3.3,
  floor: 'boards',
  paper: 'stripes',
  paint: {
    wall: 'powder',
    floor: 'birch',
    floor2: 'larch',
    trim: 'snow',
    wood: 'oak',
    one: 'navy',
    two: 'lagoon',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.6, w: 1.3, h: 2.4, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.6, h: 1.3 },
    { kind: 'window', wall: 'back', along: -0.75, w: 1.9, h: 1.6, up: 1.1, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.4, h: 1.2, up: 1.3, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r222_2_struts', wall: ['back', -2.05, 0] },
    { p: 'in_r222_2_struts', wall: ['back', 0.55, 0] },
    { p: 'in_r222_2_cupboard', wall: ['back', -3.35], o: { h: 2.2, a: 0.8, b: 1.85 } },
    { p: 'in_r222_2_rack', wall: ['back', -0.75], o: { n: 3 } },
    { p: 'in_r222_2_bed', wall: ['back', 2.7], o: { quilt: 'lagoon' } },
    { p: 'in_rug', at: [-0.95, 0, 0.3], o: { w: 2.9, d: 2, kind: 'border', a: 'navy', b: 'three' } },
    { p: 'in_r222_2_lifter', at: [-0.75, 0, 0.35], deg: -8 },
    { p: 'in_r222_2_bird', at: [-1.75, 0, 0.35], deg: -60 },
    { p: 'in_r222_2_chair', at: [2.2, 0, 1.05], deg: 12 },
    { p: 'in_r222_2_tea', at: [2.15, 0, 0.05], deg: 8 },
    { p: 'in_r222_2_lamp', at: [1.05, 0, 1.55], o: { h: 1.75 } },
    { p: 'in_r222_2_lamp', at: [-3.95, 0, 0.85], o: { h: 1.2 } },
    { p: 'in_counter', wall: ['left', -0.95], o: { w: 1.7, skin: 'two', has: 'both' } },
    { p: 'in_r222_2_striker', at: [-3.1, 0, -1.72], deg: 26 },
    { nook: 'table', at: [2.35, 0, -1.75] },
    { p: 'in_pendant', at: [2.35, 0, -1.75], o: { kind: 'ball', drop: 1.4, skin: 'bulb', power: 1.1 } },
    { nook: 'bed', wall: ['right', 0.65] },
    { nook: 'fond', at: [-1.3, 0, -1.5], deg: 12 },
    { nook: 'pet', at: [0.55, 0, -1.0], deg: 15 },
    { p: 'in_doormat', at: [0.6, 0, -2.75] },
  ],
};
export default room;

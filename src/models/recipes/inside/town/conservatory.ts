import { piece, size, skin } from '../../../../inside/furniture';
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
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  appears,
  around,
  bird,
  bx,
  chip,
  egg,
  facing2,
  flat,
  folk,
  lit,
  matt,
  ring,
  rod,
  sag,
  satin,
  shiny,
} from './_out';

/** Under the glass: hot, green, and with somebody in it who only came in for a minute. */

/** A long leaf, from its stalk to its tip, folded down the middle. */
function leaf(t: Tris, way: readonly V3[], wide: number, droop = 0.05): void {
  const n = way.length - 1;
  for (let i = 0; i < n; i++) {
    const [a, b] = [way[i]!, way[i + 1]!];
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const l = Math.sqrt(dx * dx + dz * dz) || 1;
    const [sx, sz] = [-dz / l, dx / l];
    const w = (k: number) => wide * sin((0.12 + (k / n) * 0.86) * Math.PI);
    for (const s of [-1, 1])
      facing2(t, [
        v(a[0], a[1], a[2]),
        v(b[0], b[1], b[2]),
        v(b[0] + s * sx * w(i + 1), b[1] - droop, b[2] + s * sz * w(i + 1)),
        v(a[0] + s * sx * w(i), a[1] - droop, a[2] + s * sz * w(i)),
      ]);
  }
}

/** The palm. It was in a pot, once. It goes out through the top of the picture, and nobody has been to look. */
export const palm = piece({
  id: 'in_conservatory_palm',
  name: 'Palm that goes on up',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How high', 5.4, 3, 7, 0.1) },
  build(o, m) {
    m.part(
      'ivory',
      (t) => {
        const n = 8;
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * TAU + 0.39, ((i + 1) / n) * TAU + 0.39];
          const q = (r: number, w: number, y: number): V3 => [cos(w) * r, y, sin(w) * r];
          facing(
            t,
            [q(1.15, a, 0), q(1.15, b, 0), q(1.15, b, 0.42), q(1.15, a, 0.42)],
            [cos((a + b) / 2), 0, sin((a + b) / 2)],
          );
          facing(
            t,
            [q(1.24, a, 0.42), q(1.24, b, 0.42), q(1.24, b, 0.52), q(1.24, a, 0.52)],
            [cos((a + b) / 2), 0, sin((a + b) / 2)],
          );
          facing(t, [q(1.24, a, 0.52), q(1.24, b, 0.52), q(0.96, b, 0.52), q(0.96, a, 0.52)], [0, 1, 0]);
          facing(
            t,
            [q(0.96, a, 0.52), q(0.96, b, 0.52), q(0.96, b, 0.4), q(0.96, a, 0.4)],
            [-cos((a + b) / 2), 0, -sin((a + b) / 2)],
          );
        }
      },
      satin,
    );
    m.part('choc', (t) => ring(t, 0, 0.44, 0, 0, 1.05, 16), matt);
    m.part(
      'oak',
      (t) => {
        const way = bend([0, 0.3, 0], [0.26, o.h * 0.5, 0.1], [0.12, o.h, 0.2], 7);
        pipe(t, way, [0.34, 0.27, 0.24, 0.23, 0.22, 0.21, 0.2, 0.19], 11);
      },
      matt,
    );
    m.part(
      'walnut',
      (t) => {
        const way = bend([0, 0.3, 0], [0.26, o.h * 0.5, 0.1], [0.12, o.h, 0.2], 13);
        for (let i = 1; i < 13; i++) {
          const r = i < 3 ? 0.31 - i * 0.015 : 0.265 - i * 0.004;
          lathe(
            t,
            [p(r - 0.03, way[i]![1] - 0.05), p(r + 0.02, way[i]![1] + 0.02), p(r - 0.03, way[i]![1] + 0.03)],
            11,
            way[i]![0],
            way[i]![2],
          );
        }
      },
      matt,
    );
    // What grows about its feet.
    for (const [q, c] of [
      [0, 'leaf'],
      [1, 'meadow-'],
      [2, 'teal'],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = q; i < 15; i += 3) {
            const a = (i / 15) * TAU;
            const l = 0.62 + (i % 4) * 0.1;
            leaf(
              t,
              bend(
                [cos(a) * 0.55, 0.44, sin(a) * 0.55],
                [cos(a) * 0.8, 0.44 + l * 1.3, sin(a) * 0.8],
                [cos(a) * (0.75 + l * 0.75), 0.42 + l * 0.35, sin(a) * (0.75 + l * 0.75)],
                4,
              ),
              0.13,
            );
          }
        },
        { gloss: 0.5, crease: 0 },
      );
    m.part(
      'coral',
      (t) => {
        for (const [a, r, y] of [
          [4.2, 0.95, 0.72],
          [5.4, 0.9, 0.66],
          [3.3, 0.95, 0.68],
          [0.5, 0.95, 0.7],
        ] as const)
          around(6, (c, s) =>
            egg(t, cos(a) * r + c * 0.06, y, sin(a) * r + s * 0.06, 0.05, 0.025, 0.05, 6, 3),
          );
      },
      matt,
    );
    m.part(
      'sunflower',
      (t) => {
        for (const [a, r, y] of [
          [4.2, 0.95, 0.74],
          [5.4, 0.9, 0.68],
          [3.3, 0.95, 0.7],
          [0.5, 0.95, 0.72],
        ] as const)
          ball(t, cos(a) * r, y, sin(a) * r, 0.035, 1, 6, 4);
      },
      matt,
    );
    // Somebody has put lights on it, as far as the ladder went.
    m.toy(
      {
        name: 'tree lights',
        sound: 'click',
        dusk: true,
        says: ['We ran out of ladder.', 'It’s the only tree with a night shift.'],
      },
      () => {
        const way = bend([0, 0.3, 0], [0.26, o.h * 0.5, 0.1], [0.12, o.h, 0.2], 40);
        m.part(
          'bulb',
          (t) => {
            for (let i = 5; i < 22; i++) {
              const a = i * 0.72;
              ball(t, way[i]![0] + cos(a) * 0.3, way[i]![1], way[i]![2] + sin(a) * 0.3, 0.05, 1, 6, 4);
            }
          },
          lit,
        );
        m.lamp([-0.1, 1.5, -1.1], 'bulb', 2.2, 5.6);
      },
    );
    // Something up there drops things. (It is only the one coconut.)
    m.toy(
      {
        name: 'palm',
        kind: 'once',
        secs: 1.4,
        sound: 'thump',
        says: [
          'Bonk. There’s somebody up there.',
          'It was in a pot on the windowsill, once.',
          'Does it stop? We’ve not found the top yet.',
          'Look out bel— Bonk.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, -2.35, 0] }, () => {
          m.part('chestnut', (t) => ball(t, -0.52, 3.05, -0.52, 0.15, 1, 11, 7), matt);
          m.part(
            'ink',
            (t) => {
              for (const [x, y] of [
                [-0.05, 0.03],
                [0.05, 0.03],
                [0, -0.05],
              ] as const)
                ball(t, -0.52 + x, 3.05 + y, -0.655, 0.02, 1, 6, 4);
            },
            flat,
          );
        });
      },
    );
    m.solidRound(0, 0, 1.24, 0.6);
    m.solidRound(0.1, 0, 0.36, o.h);
  },
});

/** The explorer. He came in out of the rain in spring. He has found four new plants and no door. */
export const explorer = piece({
  id: 'in_conservatory_explorer',
  name: 'Explorer’s camp',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('sunflower') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        const [k, h] = [0.85, 1.35];
        for (const s of [-1, 1]) {
          facing2(t, [v(0, h, -0.1), v(0, h, 1.4), v(s * k, 0, 1.45), v(s * k, 0, -0.15)]);
          // The flaps, tied back.
          facing2(t, [v(0, h, -0.1), v(s * k, 0, -0.15), v(s * k * 0.75, 0, -0.5), v(s * 0.3, 0.72, -0.24)]);
        }
        facing2(t, [v(-k, 0, 1.45), v(k, 0, 1.45), v(0, h, 1.4)]);
      },
      { gloss: 0, crease: 0 },
    );
    m.part(
      'birch',
      (t) => {
        rod(t, v(0, 0, -0.08), v(0, 1.5, -0.08), 0.03, 6);
        rod(t, v(0, 0, 1.38), v(0, 1.42, 1.38), 0.03, 6);
      },
      matt,
    );
    m.part(
      'tomato',
      (t) => {
        facing2(t, [v(0, 1.72, -0.08), v(0.34, 1.62, -0.08), v(0, 1.5, -0.08)]);
        rod(t, v(0, 1.4, -0.08), v(0, 1.74, -0.08), 0.014, 4);
      },
      matt,
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.02, 1.33, 0), v(s * 1.1, 0.02, -0.05), 0.009, 3);
          rod(t, v(s * 0.02, 1.33, 1.35), v(s * 1.1, 0.02, 1.4), 0.009, 3);
        }
      },
      matt,
    );
    // The days, scratched on a slate: a lot of fives.
    m.at({ at: [-0.98, 0, -0.75], deg: 22, lean: 14 }, () => {
      m.part('walnut', (t) => soft(t, -0.3, 0.3, 0, 0.62, -0.03, 0.02, 0.015), satin);
      m.part('slateboard', (t) => chip(t, 0, 0.05, -0.036, 0.52, 0.52), flat);
      m.part(
        'chalk',
        (t) => {
          for (let j = 0; j < 4; j++)
            for (let i = 0; i < 3 - (j === 3 ? 1 : 0); i++) {
              const [x, y] = [-0.17 + i * 0.17, 0.46 - j * 0.12];
              for (let q = 0; q < 4; q++)
                rod(
                  t,
                  v(x - 0.045 + q * 0.025, y, -0.04),
                  v(x - 0.045 + q * 0.025, y + 0.075, -0.04),
                  0.0055,
                  3,
                );
              rod(t, v(x - 0.06, y + 0.01, -0.042), v(x + 0.045, y + 0.065, -0.042), 0.0055, 3);
            }
        },
        flat,
      );
    });
    m.toy(
      {
        name: 'explorer',
        kind: 'once',
        secs: 2.6,
        sound: 'whirr',
        says: [
          '“Day ninety-one. Still no sign of the gift shop.”',
          '“I only came in for a minute. What year is it?”',
          '“I’ve named this one Keith.”',
          '“I’ve found something! …It’s the door. Don’t tell anyone.”',
        ],
      },
      () => {
        m.at({ at: [0.05, 0.0, -0.62], deg: 12, scale: 1.28 }, () => {
          // An otter, with a beard he did not have when he came in.
          folk(m, {
            c: 'chestnut',
            belly: 'biscuit',
            ear: 'small',
            muzzle: 'cream',
            arms: 'front',
            sit: true,
            tail: 'long',
            nods: { k: 'swing', axis: [0, 1, 0], at: [0, 0.7, 0], by: 0.5, every: 2.6 },
            body: () => {
              m.part(
                'sand',
                (t) => lathe(t, [p(0.212, 0.06), p(0.216, 0.17), p(0.2, 0.33), p(0.14, 0.47)], 13),
                matt,
              );
              m.part(
                'snow',
                (t) => {
                  // The beard. It has a flower in it.
                  pipe(
                    t,
                    [v(0, 0.63, -0.15), v(0, 0.46, -0.24), v(0.01, 0.28, -0.27), v(0.04, 0.14, -0.29)],
                    [0.13, 0.15, 0.1, 0.015],
                    9,
                  );
                },
                matt,
              );
              m.part(
                'flamingo',
                (t) =>
                  around(5, (c, s) =>
                    egg(t, -0.07 + c * 0.03, 0.42 + s * 0.03, -0.385, 0.022, 0.022, 0.012, 6, 3),
                  ),
                matt,
              );
              m.part('sunflower', (t) => ball(t, -0.07, 0.42, -0.4, 0.018, 1, 5, 3), matt);
              m.part(
                'brass',
                (t) =>
                  pipe(
                    t,
                    [v(0.1, 0.24, -0.3), v(0.12, 0.33, -0.44), v(0.14, 0.4, -0.55)],
                    [0.045, 0.036, 0.028],
                    8,
                  ),
                shiny,
              );
            },
            head: () => {
              m.part(
                'ivory',
                (t) => {
                  lathe(
                    t,
                    [p(0.31, 0.09), p(0.24, 0.12), p(0.215, 0.13), p(0.205, 0.24), p(0.12, 0.32), p(0, 0.34)],
                    16,
                  );
                  lathe(t, [p(0.31, 0.09), p(0.2, 0.1)], 16);
                  ball(t, 0, 0.345, 0, 0.03, 1, 6, 4);
                },
                matt,
              );
              m.part('leaf', (t) => lathe(t, [p(0.222, 0.115), p(0.222, 0.165)], 16), satin);
            },
          });
        });
      },
    );
    // The fire that is not allowed: a lantern, and a kettle on it anyway.
    m.at({ at: [0.98, 0, -0.75] }, () => {
      m.part(
        'ink',
        (t) => {
          drum(t, 0, 0, 0, 0.05, 0.15, 12, 0.01);
          drum(t, 0, 0, 0.3, 0.36, 0.14, 12, 0.02);
          around(4, (c, s) => rod(t, v(c * 0.12, 0.05, s * 0.12), v(c * 0.12, 0.31, s * 0.12), 0.012, 4));
        },
        satin,
      );
      m.toy(
        {
          name: 'camp lantern',
          dusk: true,
          sound: 'click',
          says: ['It keeps the tigers off. It’s working, too.', 'There’s soup. It’s mostly leaf.'],
        },
        () => {
          m.part('flame', (t) => drum(t, 0, 0, 0.06, 0.3, 0.1, 10, 0.03), lit);
          m.lamp([0, 0.6, -0.15], 'flame', 2, 4.6);
        },
      );
      m.part(
        'steel',
        (t) => {
          lathe(t, [p(0, 0.36), p(0.14, 0.37), p(0.15, 0.46), p(0.08, 0.55), p(0, 0.57)], 13);
          pipe(t, [v(0.12, 0.42, 0), v(0.22, 0.5, 0), v(0.24, 0.55, 0)], [0.03, 0.022, 0.02], 6);
          pipe(t, bend([-0.11, 0.5, 0], [0, 0.78, 0], [0.09, 0.53, 0], 6), 0.012, 4);
        },
        shiny,
      );
    });
    m.solid(-0.9, 0.9, -0.2, 1.45, 1.3);
    m.solid(-0.4, 0.5, -1.05, -0.2, 0.9);
    m.solidRound(0.98, -0.75, 0.18, 0.5);
    m.place([-0.45, 0, -1.45], 'learn', 'stand', 165);
  },
});

/** Plants that eat flies, and one that has just had its dinner. */
export const pitchers = piece({
  id: 'in_conservatory_pitchers',
  name: 'Plant that burps',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'verdigris',
      (t) => {
        soft(t, -0.72, 0.72, 0, 0.42, -0.4, 0.4, 0.05);
        bx(t, 0, 0.4, 0, 1.54, 0.08, 0.9, 0.02);
      },
      satin,
    );
    m.part(
      'choc',
      (t) =>
        facing(
          t,
          [v(-0.68, 0.485, -0.36), v(0.68, 0.485, -0.36), v(0.68, 0.485, 0.36), v(-0.68, 0.485, 0.36)],
          [0, 1, 0],
        ),
      matt,
    );
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * TAU;
          const x = (i % 3) * 0.45 - 0.45;
          leaf(
            t,
            bend(
              [x, 0.48, 0],
              [x + cos(a) * 0.2, 0.85, sin(a) * 0.2],
              [x + cos(a) * 0.5, 0.62, sin(a) * 0.42],
              3,
            ),
            0.09,
          );
        }
      },
      { gloss: 0.5, crease: 0 },
    );
    const jug = (x: number, z: number, s: number, lid: boolean, c: string) =>
      m.at({ at: [x, 0.48, z], scale: s }, () => {
        m.part(
          c,
          (t) =>
            lathe(t, [p(0.02, 0), p(0.15, 0.1), p(0.2, 0.3), p(0.16, 0.55), p(0.17, 0.72), p(0.23, 0.8)], 14),
          { gloss: 0.6 },
        );
        m.part(
          'tomato',
          (t) => {
            lathe(t, [p(0.22, 0.77), p(0.27, 0.8), p(0.25, 0.85), p(0.19, 0.84), p(0.16, 0.7)], 14);
          },
          shiny,
        );
        m.part(
          'plum',
          (t) => {
            ring(t, 0, 0.72, 0, 0, 0.17, 12);
            for (const [a, y] of [
              [4.4, 0.35],
              [4.9, 0.22],
              [5.3, 0.42],
              [3.9, 0.24],
              [4.7, 0.52],
            ] as const)
              egg(t, cos(a) * 0.185, y, sin(a) * 0.185, 0.032, 0.04, 0.032, 6, 4);
          },
          satin,
        );
        if (lid)
          m.part(
            c,
            (t) => {
              pipe(
                t,
                bend([0, 0.8, 0.2], [0, 1.06, 0.28], [0, 1.06, -0.05], 4),
                [0.03, 0.025, 0.02, 0.02, 0.02],
                5,
              );
              egg(t, 0, 1.05, -0.05, 0.24, 0.03, 0.2, 12, 4);
            },
            { gloss: 0.6 },
          );
      });
    jug(-0.47, -0.04, 0.72, true, 'lime');
    jug(0.52, 0.08, 0.62, true, 'lime');
    m.toy(
      {
        name: 'pitcher plant',
        kind: 'once',
        secs: 1.8,
        sound: 'horn',
        says: [
          'BUUUUURP. “Pardon.”',
          'It’s had a wasp, two flies and somebody’s hat.',
          'That’s a compliment, where it comes from.',
          '“Got any more hats?”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.03, 0.48, 0], by: 0.12, every: 0.3 }, () => {
          jug(0.03, -0.05, 1.15, false, 'pistachio');
          m.at({ at: [0.03, 0.48, -0.05], scale: 1.15 }, () => {
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, s * 0.075, 0.53, -0.16, 0.024, 1.2, 7, 5);
                }
                pipe(t, [v(-0.05, 0.42, -0.19), v(0, 0.395, -0.2), v(0.05, 0.42, -0.19)], 0.009, 4);
              },
              shiny,
            );
            // Whatever was in the hat, it is not in it now.
            m.part(
              'navy',
              (t) => {
                drum(t, 0.1, -0.06, 0.8, 0.815, 0.15, 12, 0.004);
                drum(t, 0.1, -0.06, 0.81, 0.95, 0.09, 12, 0.01);
              },
              matt,
            );
          });
          m.move({ k: 'open', axis: [1, 0, 0], at: [0.03, 1.42, 0.2], by: -0.7 }, () =>
            m.at({ at: [0.03, 0.48, -0.05], scale: 1.15 }, () =>
              m.part(
                'pistachio',
                (t) => {
                  pipe(
                    t,
                    bend([0, 0.8, 0.2], [0, 1.12, 0.3], [0, 1.14, -0.05], 4),
                    [0.03, 0.025, 0.02, 0.02, 0.02],
                    5,
                  );
                  egg(t, 0, 1.13, -0.05, 0.25, 0.03, 0.21, 12, 4);
                },
                { gloss: 0.6 },
              ),
            ),
          );
        });
        for (let i = 0; i < 4; i++)
          appears(m, [0.0, 1.7, -0.2], () =>
            m.part(
              'lime',
              (t) => ball(t, -0.1 + (i % 2) * 0.2, 1.72 + i * 0.13, -0.25, 0.06 + i * 0.015, 1, 8, 5),
              { clear: true, gloss: 1, casts: false },
            ),
          );
      },
    );
    m.solid(-0.78, 0.78, -0.45, 0.45, 1);
    m.place([0.2, 0, -0.95], 'work', 'stand', 180);
  },
});

/** A pool with lilies in it, and a log. Mind the log. */
export const pool = piece({
  id: 'in_conservatory_pool',
  name: 'Lily pool with a log in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 3.2, 2, 4.4, 0.1), d: size('Depth', 1.9, 1.3, 3, 0.1) },
  build(o, m) {
    const [k, q] = [o.w / 2, o.d / 2];
    const oval = (r: number, y: number, i: number, n: number): V3 => [
      cos((i / n) * TAU) * (k - r),
      y,
      sin((i / n) * TAU) * (q - r),
    ];
    m.part(
      'ivory',
      (t) => {
        const n = 26;
        for (let i = 0; i < n; i++) {
          const out: V3 = [cos(((i + 0.5) / n) * TAU), 0, sin(((i + 0.5) / n) * TAU)];
          facing(
            t,
            [oval(0, 0, i, n), oval(0, 0, i + 1, n), oval(0, 0.3, i + 1, n), oval(0, 0.3, i, n)],
            out,
          );
          facing(
            t,
            [oval(0, 0.3, i, n), oval(0, 0.3, i + 1, n), oval(0.17, 0.3, i + 1, n), oval(0.17, 0.3, i, n)],
            [0, 1, 0],
          );
          facing(
            t,
            [
              oval(0.17, 0.3, i, n),
              oval(0.17, 0.3, i + 1, n),
              oval(0.17, 0.16, i + 1, n),
              oval(0.17, 0.16, i, n),
            ],
            [-out[0], 0, -out[2]],
          );
        }
      },
      { gloss: 0.6, crease: 30 },
    );
    m.part(
      'lagoon',
      (t) =>
        facing(
          t,
          Array.from({ length: 26 }, (_, i) => oval(0.16, 0.2, i, 26)),
          [0, 1, 0],
        ),
      { gloss: 1, crease: 0 },
    );
    m.part(
      'leaf',
      (t) => {
        for (const [x, z, r, a] of [
          [-0.75, 0.42, 0.22, 0],
          [-0.98, -0.12, 0.17, 2],
          [0.8, 0.45, 0.25, 4],
          [1.05, -0.05, 0.16, 1],
          [-0.45, -0.55, 0.2, 3],
          [0.15, 0.62, 0.17, 5],
        ] as const) {
          const pts = Array.from({ length: 13 }, (_, i) =>
            v(
              (x * k) / 1.6 + cos(a + 0.25 + (i / 12) * 5.8) * r,
              0.215,
              (z * q) / 0.95 + sin(a + 0.25 + (i / 12) * 5.8) * r,
            ),
          );
          facing(t, [v((x * k) / 1.6, 0.215, (z * q) / 0.95), ...pts], [0, 1, 0]);
        }
      },
      satin,
    );
    m.part(
      'flamingo',
      (t) => {
        for (const [x, z] of [
          [-0.75, 0.42],
          [0.8, 0.45],
        ] as const)
          for (const r of [0, 1])
            around(
              6,
              (c, s) =>
                egg(
                  t,
                  (x * k) / 1.6 + c * (0.07 - r * 0.03),
                  0.25 + r * 0.03,
                  (z * q) / 0.95 + s * (0.07 - r * 0.03),
                  0.045,
                  0.03 + r * 0.02,
                  0.045,
                  6,
                  4,
                ),
              r * 0.5,
              r * 0.5 + TAU,
            );
      },
      matt,
    );
    m.toy(
      { name: 'lilies', sound: 'chime', dusk: true, says: ['They shut at lunch and open for the disco.'] },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (const [x, z] of [
              [-0.75, 0.42],
              [0.8, 0.45],
            ] as const)
              ball(t, (x * k) / 1.6, 0.29, (z * q) / 0.95, 0.05, 1.2, 7, 4);
          },
          lit,
        );
        m.lamp([0, 0.75, -0.2], 'bulb', 1.7, 4.4);
      },
    );
    m.toy(
      {
        name: 'log',
        kind: 'once',
        secs: 3.2,
        sound: 'splash',
        says: [
          '“I’m a log,” says the log.',
          '“Do go on. Paddle. It’s lovely.”',
          'He’s been on a diet of ankles, but he’s given it up.',
          '“Is it lunch?” It’s always lunch.',
          'That’s not his hat. That’s a lily.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.2, 0], every: 1.6 }, () =>
          m.at({ at: [0.1, 0.12, -0.08], deg: 78 }, () => {
            // A crocodile, in a lily for a hat, being a log.
            m.part(
              'leaf-',
              (t) => {
                egg(t, 0, 0.05, 0.2, 0.2, 0.13, 0.52, 12, 7);
                pipe(t, [v(0, 0.06, 0.6), v(0.08, 0.05, 0.85), v(0.2, 0.05, 1.02)], [0.12, 0.07, 0.015], 7);
                egg(t, 0, 0.11, -0.32, 0.17, 0.12, 0.2, 11, 7);
                egg(t, 0, 0.08, -0.6, 0.13, 0.075, 0.26, 11, 6);
                for (const s of [-1, 1]) {
                  ball(t, s * 0.09, 0.215, -0.34, 0.07, 1, 8, 5);
                  ball(t, s * 0.05, 0.15, -0.82, 0.035, 1, 7, 4);
                }
                for (let i = 0; i < 5; i++)
                  for (const s of [-1, 1])
                    lathe(t, [p(0.04, 0.14), p(0, 0.235)], 4, s * 0.07, -0.06 + i * 0.13);
              },
              satin,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, s * 0.095, 0.24, -0.375, 0.045, 1, 8, 5);
                  for (let i = 0; i < 5; i++)
                    lathe(t, [p(0, 0.045), p(0.02, 0.09)], 4, s * (0.115 - i * 0.004), -0.5 - i * 0.065);
                }
              },
              satin,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.1, 0.245, -0.41, 0.021, 1.3, 6, 4);
              },
              shiny,
            );
            m.part('meadow', (t) => drum(t, 0, -0.24, 0.255, 0.275, 0.17, 12, 0.004), satin);
            m.part(
              'flamingo',
              (t) => around(6, (c, s) => egg(t, c * 0.05, 0.31, -0.24 + s * 0.05, 0.035, 0.045, 0.035, 6, 4)),
              matt,
            );
          }),
        );
      },
    );
    m.solid(-k, k, -q, q, 0.32);
    m.place([-k - 0.4, 0, 0.1], 'work', 'stand', -90);
  },
});

/** The parrot. He has been here longer than the glass. */
export const parrot = piece({
  id: 'in_conservatory_parrot',
  name: 'Parrot on a perch',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'gold',
      (t) => {
        drum(t, 0, 0, 0, 0.05, 0.27, 16, 0.02);
        rod(t, v(0, 0.04, 0), v(0, 1.2, 0), 0.028, 7);
        pipe(
          t,
          Array.from({ length: 22 }, (_, i) =>
            v(cos(-1.57 + (i / 21) * TAU) * 0.44, 1.64 + sin(-1.57 + (i / 21) * TAU) * 0.44, 0),
          ),
          0.026,
          6,
        );
      },
      shiny,
    );
    m.part('oak', (t) => rod(t, v(-0.34, 1.36, 0), v(0.34, 1.36, 0), 0.03, 6), matt);
    m.toy(
      {
        name: 'parrot',
        kind: 'once',
        secs: 2,
        sound: 'tweet',
        says: [
          '“Who’s a pretty boy?” You are. “I KNOW.”',
          '“Exit’s behind the fern. Exit’s behind the fern.” He won’t listen.',
          '“Pieces of… cake!”',
          '“That’s not a log.”',
          '“Mind the log! Mind the log! …Told you.”',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.36, 0], by: 0.3, every: 0.66 }, () =>
          m.at({ at: [0, 1.33, 0], scale: 1.05 }, () => {
            bird(m, { c: 'tomato', wing: 'blue', belly: 'tomato', beak: 'ink', legs: 0.05, tail: 0.04 });
            m.part(
              'sunflower',
              (t) => {
                for (const s of [-1, 1]) egg(t, s * 0.15, 0.27, 0.0, 0.03, 0.06, 0.09, 7, 4);
              },
              satin,
            );
            m.part(
              'blue',
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(s * 0.04, 0.12, 0.16), v(s * 0.05, -0.2, 0.22), v(s * 0.03, -0.48, 0.24)],
                    [0.045, 0.04, 0.01],
                    5,
                  );
              },
              satin,
            );
          }),
        ),
    );
  },
});

/** A hammock between two of the ribs. There is a hat in it, and a snore, and possibly a gardener. */
export const hammock = piece({
  id: 'in_conservatory_hammock',
  name: 'Hammock',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 2.7, 2, 3.6, 0.1), skin: skin('coral'), two: skin('snow') },
  build(o, m) {
    const k = o.w / 2;
    m.part(
      'verdigris',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * k, 0, 0), v(s * k, 1.0, 0), v(s * (k - 0.08), 1.5, 0)], 0.05, 8);
          drum(t, s * k, 0, 0, 0.05, 0.24, 14, 0.02);
          ball(t, s * (k - 0.08), 1.53, 0, 0.075, 1, 8, 5);
        }
      },
      satin,
    );
    m.move(
      { k: 'swing', axis: [1, 0, 0], at: [0, 1.45, 0], by: 0.1, every: 3 },
      () => {
        const n = 10;
        const at = (i: number, j: number): V3 => {
          const u = i / n - 0.5;
          const s = (j / 4 - 0.5) * 2;
          const wide = 0.42 * (1 - Math.pow(Math.abs(u) * 2, 3));
          return [u * (o.w - 0.72), 0.62 + u * u * 2.2 + s * s * 0.17 * (1 - Math.abs(u)), s * wide];
        };
        for (const c of [0, 1])
          m.part(
            c ? o.two : o.skin,
            (t) => {
              for (let i = 0; i < n; i++)
                if (i % 2 === c)
                  for (let j = 0; j < 4; j++)
                    facing2(t, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
            },
            { gloss: 0, crease: 50 },
          );
        m.part(
          'birch',
          (t) => {
            for (const s of [-1, 1])
              for (const j of [-1, 0, 1])
                rod(t, v(s * (k - 0.36), 1.17, j * 0.02), v(s * (k - 0.08), 1.46, 0), 0.012, 4);
          },
          matt,
        );
      },
      false,
    );
    m.toy(
      {
        name: 'gardener',
        kind: 'once',
        secs: 3,
        sound: 'hum',
        says: [
          'Zzz. “I’m watching it grow.” Zzz.',
          'He’s talking to the plants. In his sleep. They’ve asked him to stop.',
          '“Water the… zzz… the log.”',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 1.5 }, () => {
          m.part(
            'denim',
            (t) => {
              egg(t, 0.05, 0.86, 0, 0.42, 0.2, 0.23, 13, 7);
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(0.36, 0.86, s * 0.08), v(0.66, 0.96, s * 0.09), v(0.88, 1.1, s * 0.1)],
                  [0.11, 0.09, 0.08],
                  8,
                );
            },
            matt,
          );
          m.part(
            'leaf',
            (t) => {
              for (const s of [-1, 1]) egg(t, 0.94, 1.2, s * 0.1, 0.07, 0.14, 0.07, 8, 5);
            },
            shiny,
          );
          m.part(
            'mist',
            (t) => {
              ball(t, -0.5, 1.02, 0, 0.2, 0.95, 12, 8);
              for (const s of [-1, 1]) egg(t, -0.42, 0.98, s * 0.2, 0.13, 0.03, 0.1, 9, 5);
              pipe(
                t,
                bend([-0.42, 1.12, -0.05], [-0.25, 1.36, -0.1], [-0.02, 1.13, -0.14], 6),
                [0.075, 0.065, 0.055, 0.05, 0.045, 0.04, 0.04],
                8,
              );
            },
            matt,
          );
          m.part(
            'honey+',
            (t) => {
              m0(t);
            },
            matt,
          );
        }),
    );
    m.solid(-k - 0.1, k + 0.1, -0.42, 0.42, 1.2);
  },
});
/** A straw hat, over the eyes. */
function m0(t: Tris): void {
  const q: Tris = [];
  lathe(q, [p(0.3, 0), p(0.17, 0.03), p(0.15, 0.14), p(0, 0.17)], 14);
  for (let i = 0; i < q.length; i += 3) {
    // Tipped forward over the face.
    const [x, y, z] = [q[i]!, q[i + 1]!, q[i + 2]!];
    t.push(-0.52 - y * 0.75 + x * 0.62, 1.12 + y * 0.66 + x * 0.75, z);
  }
}

/** The panes: a lattice of white over lagoon glass, with green pressed up against it from the outside. */
export const panes = piece({
  id: 'in_conservatory_panes',
  name: 'Wall of glass',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.8, 1, 6, 0.1), h: size('Height', 3.6, 1.6, 5, 0.1), fern: skin('leaf') },
  build(o, m) {
    const [k, h] = [o.w / 2, o.h];
    m.part('aqua', (t) => chip(t, 0, 0.02, -0.004, o.w - 0.06, h - 0.04), {
      gloss: 1,
      glow: 0.12,
      casts: false,
      crease: 0,
    });
    m.part(
      'pistachio',
      (t) => {
        // Leaves outside, trying to get in with the rest.
        for (let i = 0; i < 5; i++) {
          const x = -k + 0.3 + (i * (o.w - 0.6)) / 4;
          const l = h * (0.2 + ((i * 37) % 5) * 0.05);
          facing(
            t,
            [
              v(x - 0.13, 0.03, -0.007),
              v(x + 0.13, 0.03, -0.007),
              v(x + 0.2, l * 0.6, -0.007),
              v(x + 0.05, l, -0.007),
              v(x - 0.16, l * 0.55, -0.007),
            ],
            [0, 0, -1],
          );
        }
      },
      { ...flat, gloss: 0.8 },
    );
    m.part(
      'snow',
      (t) => {
        const [nx, ny] = [Math.max(2, Math.round(o.w / 0.7)), Math.max(2, Math.round(h / 0.75))];
        for (let i = 0; i <= nx; i++)
          bx(t, -k + (i * o.w) / nx, 0, -0.03, i % nx ? 0.04 : 0.09, h, 0.05, 0.006);
        for (let j = 0; j <= ny; j++) bx(t, 0, (j * h) / ny - 0.02, -0.03, o.w, 0.04, 0.05, 0.006);
      },
      satin,
    );
  },
});

/** A bed along the wall, with everything in it that would not fit anywhere else. */
export const bed = piece({
  id: 'in_conservatory_bed',
  name: 'Bed of ferns',
  shelf: 'fun',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('How long', 2.8, 1, 5, 0.1),
    kind: { kind: 'count', name: 'What grows', min: 1, max: 3, def: 1 },
  },
  build(o, m) {
    const k = o.w / 2;
    m.part(
      'verdigris',
      (t) => {
        soft(t, -k, k, 0, 0.34, -0.62, -0.02, 0.04);
        bx(t, 0, 0.33, -0.32, o.w + 0.08, 0.06, 0.68, 0.015);
      },
      satin,
    );
    m.part(
      'choc',
      (t) =>
        facing(
          t,
          [
            v(-k + 0.06, 0.4, -0.58),
            v(k - 0.06, 0.4, -0.58),
            v(k - 0.06, 0.4, -0.08),
            v(-k + 0.06, 0.4, -0.08),
          ],
          [0, 1, 0],
        ),
      matt,
    );
    const n = Math.round(o.w / 0.2);
    for (const [q, c] of (o.kind === 1
      ? ['leaf', 'lime', 'teal']
      : o.kind === 2
        ? ['meadow', 'verdigris', 'leaf']
        : ['teal', 'meadow', 'lime']
    ).entries())
      m.part(
        c,
        (t) => {
          for (let i = q; i < n; i += 3) {
            const x = -k + 0.12 + (i / (n - 1)) * (o.w - 0.24);
            const l = 0.55 + (((i * 7 + o.kind * 3) % 5) / 5) * (q === 1 ? 1.1 : 0.6);
            const side = (((i * 11 + o.kind) % 7) / 7 - 0.45) * 0.7;
            leaf(
              t,
              bend(
                [x, 0.38, -0.3],
                [x + side * 0.3, 0.4 + l * 1.15, -0.3],
                [Math.min(k, Math.max(-k, x + side)), 0.42 + l * 0.62, -0.42 - (i % 3) * 0.12],
                4,
              ),
              q === 1 ? 0.09 : 0.15,
              0.02,
            );
          }
        },
        { gloss: 0.5, crease: 0 },
      );
    m.part(
      ['coral', 'flamingo', 'sunflower'][o.kind - 1]!,
      (t) => {
        for (let i = 0; i < Math.round(o.w * 2); i++) {
          const [x, y, z] = [-k + 0.22 + i * 0.5, 0.62 + ((i * 5) % 3) * 0.16, -0.55 - (i % 2) * 0.05];
          around(5, (c, s) => egg(t, x + c * 0.065, y + s * 0.065, z, 0.055, 0.055, 0.03, 6, 3));
        }
      },
      matt,
    );
    m.part(
      'butter',
      (t) => {
        for (let i = 0; i < Math.round(o.w * 2); i++)
          ball(t, -k + 0.22 + i * 0.5, 0.62 + ((i * 5) % 3) * 0.16, -0.585 - (i % 2) * 0.05, 0.035, 1, 6, 4);
      },
      matt,
    );
    m.solid(-k, k, -0.65, 0, 0.9);
  },
});

/** Steam, up through a grating, with a pipe that is pleased with itself. */
export const steam = piece({
  id: 'in_conservatory_steam',
  name: 'Steam pipe',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'verdigris',
      (t) => {
        pipe(
          t,
          [v(0, 0, 0.12), v(0, 0.42, 0.12), v(0, 0.55, 0.0), v(0, 0.5, -0.14)],
          [0.09, 0.09, 0.09, 0.12],
          10,
        );
        drum(t, 0, 0.12, 0, 0.05, 0.17, 14, 0.015);
        drum(t, 0, 0.12, 0.22, 0.28, 0.12, 12, 0.012);
      },
      satin,
    );
    m.toy(
      {
        name: 'steam',
        sound: 'steam',
        on: true,
        says: [
          'Hisssss. That’s summer, that is. We make it here.',
          'Your glasses have gone. Everybody’s glasses have gone.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0.36, -0.02], rate: 0.25 }, () =>
          m.part(
            'tomato',
            (t) => {
              around(5, (c, s) => rod(t, v(0, 0.36, -0.03), v(c * 0.11, 0.36 + s * 0.11, -0.03), 0.014, 4));
              pipe(
                t,
                Array.from({ length: 13 }, (_, i) =>
                  v(cos((i / 12) * TAU) * 0.12, 0.36 + sin((i / 12) * TAU) * 0.12, -0.03),
                ),
                0.018,
                5,
              );
            },
            satin,
          ),
        );
        for (let i = 0; i < 6; i++)
          m.move({ k: 'flicker', at: [0, 0.6, -0.2], by: 0.25, rate: 0.32 + i * 0.05, rise: 1.5 }, () =>
            m.part(
              'snow',
              (t) =>
                ball(
                  t,
                  sin(i * 2.4) * 0.12,
                  0.62 + i * 0.05,
                  -0.22 - (i % 2) * 0.08,
                  0.13 + (i % 3) * 0.04,
                  0.9,
                  9,
                  5,
                ),
              { clear: true, gloss: 0, casts: false },
            ),
          );
      },
    );
  },
});

/** Bananas. One of them is ringing. */
export const bananas = piece({
  id: 'in_conservatory_bananas',
  name: 'Banana plant with a telephone',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 1.7, 1.2, 2.4, 0.1) },
  build(o, m) {
    const h = o.h;
    m.part(
      'terracotta',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.22, 0), p(0.3, 0.34), p(0.33, 0.34), p(0.33, 0.42), p(0.27, 0.42), p(0, 0.36)],
          16,
        ),
      matt,
    );
    m.part(
      'lime',
      (t) => pipe(t, [v(0, 0.35, 0), v(0.02, h * 0.6, 0), v(0, h, 0)], [0.11, 0.09, 0.06], 9),
      satin,
    );
    for (const c of [0, 1])
      m.part(
        c ? 'meadow' : 'leaf',
        (t) => {
          for (let i = c; i < 7; i += 2) {
            const a = (i / 7) * TAU + 0.5;
            leaf(
              t,
              bend(
                [0, h - 0.05, 0],
                [cos(a) * 0.45, h + 0.6, sin(a) * 0.45],
                [cos(a) * 1.0, h + 0.02, sin(a) * 1.0],
                5,
              ),
              0.19,
              0.06,
            );
          }
        },
        { gloss: 0.6, crease: 0 },
      );
    const nana = (t: Tris, x: number, y: number, z: number, a: number) =>
      pipe(
        t,
        bend(
          [x, y, z],
          [x + cos(a) * 0.18, y + 0.02, z + sin(a) * 0.18],
          [x + cos(a) * 0.2, y + 0.2, z + sin(a) * 0.2],
          4,
        ),
        [0.022, 0.04, 0.044, 0.036, 0.014],
        7,
      );
    m.part(
      'sunflower',
      (t) => {
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 6; i++)
            nana(t, 0, h * 0.62 - j * 0.12, -0.08, Math.PI * (1.0 + i * 0.2) + j * 0.1);
      },
      satin,
    );
    m.toy(
      {
        name: 'telephone',
        kind: 'once',
        secs: 1.8,
        sound: 'bell',
        says: [
          'Ring ring! It’s for you. It’s a monkey.',
          '“Hello? No, this is a banana.”',
          'Wrong number. Right fruit.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.32, h * 0.55, -0.3], by: 0.3, every: 0.18 }, () => {
          m.part(
            'sunflower',
            (t) =>
              pipe(
                t,
                bend(
                  [-0.42, h * 0.55 + 0.16, -0.34],
                  [-0.62, h * 0.55, -0.36],
                  [-0.42, h * 0.55 - 0.16, -0.34],
                  6,
                ),
                [0.035, 0.055, 0.06, 0.062, 0.06, 0.055, 0.035],
                8,
              ),
            satin,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, -0.41, h * 0.55 + s * 0.16, -0.34, 0.034, 1, 7, 4);
              pipe(t, sag([-0.41, h * 0.55 - 0.18, -0.34], [-0.05, 0.42, -0.12], 0.12, 8), 0.011, 4);
            },
            satin,
          );
        }),
    );
  },
});

/** Bulbs in jars, on a long wire, for the evening, when it is all moths and saxophones. */
export const jars = piece({
  id: 'in_conservatory_jars',
  name: 'Lamps in jars',
  shelf: 'lights',
  zero: 'wall',
  params: { w: size('Width', 2.6, 1, 5, 0.1) },
  build(o, m) {
    const way = sag([-o.w / 2, 0, -0.12], [o.w / 2, 0, -0.12], 0.32, 8);
    m.part('ink', (t) => pipe(t, way, 0.012, 4), matt);
    m.toy(
      { name: 'jar lamps', sound: 'click', dusk: true, says: ['One’s a firefly. He’s on nights.'] },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (const i of [1, 3, 5, 7]) ball(t, way[i]![0], way[i]![1] - 0.17, -0.14, 0.065, 1.2, 8, 5);
          },
          lit,
        );
        m.part(
          'ice',
          (t) => {
            for (const i of [1, 3, 5, 7])
              lathe(
                t,
                [
                  p(0, way[i]![1] - 0.29),
                  p(0.1, way[i]![1] - 0.28),
                  p(0.1, way[i]![1] - 0.09),
                  p(0.06, way[i]![1] - 0.05),
                ],
                10,
                way[i]![0],
                -0.14,
              );
          },
          { clear: true, gloss: 1, casts: false },
        );
        m.lamp([0, -0.4, -0.6], 'bulb', 1.8, 4.8);
      },
    );
    m.part(
      'gold',
      (t) => {
        for (const i of [1, 3, 5, 7])
          drum(t, way[i]![0], -0.14, way[i]![1] - 0.05, way[i]![1] + 0.01, 0.065, 10, 0.008);
      },
      shiny,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'conservatory',
  name: 'Palm house',
  w: 12,
  d: 9,
  h: 4,
  shape: 'eight',
  floor: 'check',
  paper: 'plain',
  paint: {
    floor: 'ivory',
    floor2: 'pistachio',
    wall: 'mint',
    wall2: 'verdigris',
    trim: 'verdigris',
    one: 'verdigris',
    two: 'coral',
    three: 'sunflower',
    metal: 'gold',
    wood: 'larch',
  },
  dim: 0.26,
  says: [
    'It’s like a hot flannel, isn’t it? A lovely green one.',
    'I’ve lost my glasses. They’re on. They’ve steamed up.',
    'That’s a nice log.',
    'Something burped, and it wasn’t me.',
    'Is he real? He’s got a kettle.',
    'You can hear it growing. It’s mostly crunching.',
  ],
  openings: [{ kind: 'door', wall: 0, along: 0, w: 1.9, h: 2.7, top: 'arch', glass: true, c: 'verdigris' }],
  pieces: [
    ...[2, 3, 4, 5, 6].map((wall) => ({
      p: 'in_conservatory_panes',
      wall: [wall, 0, 0.35] as [number, number, number],
      o: { w: 3, h: 3.4 },
    })),
    { p: 'in_conservatory_palm', at: [0.2, 0, 1.1] },
    { p: 'in_conservatory_explorer', at: [3.0, 0, 0.9], deg: -34 },
    { p: 'in_conservatory_pool', at: [2.0, 0, -2.2], deg: -8 },
    { p: 'in_conservatory_hammock', at: [-3.15, 0, 1.3], deg: 42 },
    { p: 'in_conservatory_pitchers', at: [-3.4, 0, -1.7], deg: 28 },
    { p: 'in_conservatory_parrot', at: [-1.7, 0, -0.35], deg: 12 },
    { p: 'in_conservatory_steam', at: [4.7, 0, -1.7], deg: -50 },
    { p: 'in_conservatory_bananas', at: [-1.6, 0, 3.0], o: { h: 1.6 } },
    { p: 'in_conservatory_jars', wall: [4, 0, 3.5], o: { w: 3 } },
    { p: 'in_conservatory_jars', wall: [5, 0, 3.5], o: { w: 3 } },
    { p: 'in_conservatory_bed', wall: [3, 0], o: { w: 2.9, kind: 1 } },
    { p: 'in_conservatory_bed', wall: [5, 0.1], o: { w: 2.7, kind: 2 } },
    { p: 'in_conservatory_bed', wall: [6, 0], o: { w: 3.0, kind: 3 } },
    { p: 'in_doormat', at: [0, 0, -3.9], o: { w: 1.6, skin: 'verdigris' } },
  ],
};
export default room;

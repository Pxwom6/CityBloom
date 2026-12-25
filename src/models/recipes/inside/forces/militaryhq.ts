import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  v,
} from '../../../../inside/shapes';
import {
  TAU,
  badge,
  bx,
  critter,
  disc,
  egg,
  flat,
  half,
  lit,
  matt,
  rod,
  shiny,
  snores,
  strip,
  warp,
} from './_toys';

/** Headquarters: a round table with the whole town on it, and every little flag at the bakery. */

/** The town in wood on a round table, and nine flags, all of them in one place. */
export const table = piece({
  id: 'in_militaryhq_table',
  name: 'Map table',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 1.45, 0.9, 2.2, 0.05), skin: skin('chestnut') },
  build(o, m) {
    const k = o.r / 1.45;
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0.62, 0.78, o.r, 40, 0.04);
        lathe(t, [p(0.62, 0), p(0.56, 0.1), p(0.2, 0.2), p(0.24, 0.62)], 18);
      },
      { gloss: 0.8 },
    );
    m.part('gold', (t) => hoop(t, 0, 0.7, 0, o.r + 0.005, 0.03, 40, 5), shiny);
    m.at({ at: [0, 0.78, 0], scale: k }, () => {
      m.part('leaf', (t) => disc(t, 0, 0.012, 0, 1.33, 36), { ...flat, gloss: 0.1 });
      m.part(
        'pool',
        (t) =>
          strip(t, [v(-1.25, 0.02, 0.35), v(-0.75, 0.02, 0.2), v(-0.35, 0.02, 0.5), v(0.05, 0.02, 1.3)], 0.2),
        { ...flat, gloss: 0.9 },
      );
      m.part(
        'mist',
        (t) => {
          strip(t, [v(-1.3, 0.024, -0.2), v(1.3, 0.024, -0.2)], 0.1);
          strip(t, [v(0.35, 0.024, -1.25), v(0.35, 0.024, 1.25)], 0.1);
          strip(t, [v(-0.45, 0.024, -1.2), v(-0.45, 0.024, 0.1)], 0.08);
        },
        flat,
      );
      // Houses and trees; then the bakery, which is twice the size of anything, as it is in life.
      const roofs = ['poppy', 'teal', 'plum'];
      const homes = [
        [-0.95, -0.55],
        [-0.72, -0.8],
        [-0.95, 0.0],
        [-0.2, -0.95],
        [0.05, -0.62],
        [0.95, 0.35],
        [0.75, 0.75],
        [1.05, 0.0],
        [-0.05, 0.25],
        [0.6, 0.12],
      ] as const;
      m.part('ivory', (t) => {
        for (const [x, z] of homes) bx(t, x, 0.012, z, 0.17, 0.12, 0.15, 0.008);
      });
      for (const [i, c] of roofs.entries())
        m.part(
          c,
          (t) => {
            for (const [q, [x, z]] of homes.entries())
              if (q % 3 === i)
                for (const s of [-1, 1]) {
                  facing(
                    t,
                    [
                      v(x - 0.1, 0.24, z),
                      v(x + 0.1, 0.24, z),
                      v(x + 0.1, 0.125, z + s * 0.1),
                      v(x - 0.1, 0.125, z + s * 0.1),
                    ],
                    [0, 1, s],
                  );
                  facing(
                    t,
                    [
                      v(x + s * 0.09, 0.13, z - 0.09),
                      v(x + s * 0.09, 0.13, z + 0.09),
                      v(x + s * 0.09, 0.24, z),
                    ],
                    [s, 0, 0],
                  );
                }
          },
          { crease: 0, gloss: 0.3 },
        );
      m.part(
        'meadow-',
        (t) => {
          for (const [x, z] of [
            [-0.9, 0.75],
            [-0.65, 0.85],
            [-0.75, 0.62],
            [0.95, -0.55],
            [1.05, -0.38],
            [0.2, 0.9],
            [-1.15, -0.32],
          ] as const)
            lathe(t, [p(0.085, 0.03), p(0, 0.27)], 7, x, z);
        },
        half,
      );
      m.part(
        'butter',
        (t) => {
          bx(t, 0.72, 0.012, -0.72, 0.36, 0.26, 0.3, 0.015);
        },
        half,
      );
      m.part(
        'waffle',
        (t) => {
          egg(t, [0.72, 0.35, -0.72], 0.24, 0.1, 0.13, 12, 7);
        },
        half,
      );
      m.part(
        'flamingo',
        (t) => {
          for (let i = 0; i < 4; i++) bx(t, 0.59 + i * 0.087, 0.16, -0.9, 0.05, 0.03, 0.09, 0.006);
        },
        half,
      );
      m.toy(
        {
          name: 'little flags',
          kind: 'once',
          secs: 3,
          sound: 'brass',
          says: [
            'All units: to the bakery. Again.',
            'It’s a strong position. It’s warm, and there are buns.',
            'We did send one to the library. It came back for a bun.',
          ],
        },
        () => {
          for (let i = 0; i < 9; i++) {
            const a = i * 0.72 + 2.2;
            const [x, z] = [
              0.72 + cos(a) * (0.3 + (i % 3) * 0.075),
              -0.72 + sin(a) * (0.27 + (i % 3) * 0.07),
            ];
            m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.5, phase: (i % 5) / 5 }, () => {
              m.part('ink', (t) => rod(t, v(x, 0.02, z), v(x, 0.42, z), 0.009, 4), half);
              m.part(
                ['poppy', 'blue', 'sunflower'][i % 3]!,
                (t) => {
                  for (const f of [1, -1])
                    facing(t, [v(x, 0.42, z), v(x, 0.28, z), v(x + 0.17, 0.35, z)], [0, 0, f]);
                },
                flat,
              );
            });
          }
        },
      );
    });
    m.solidRound(0, 0, o.r, 0.9);
    m.place([-0.95 * k, 0, 1.5 * k], 'work', 'work', 30);
    m.place([o.r + 0.4, 0, 0.3], 'desk', 'work', 90);
  },
});

/** The general's hat, on its stand; the general, under it, who has only shut his eyes to think. */
export const hat = piece({
  id: 'in_militaryhq_hat',
  name: 'The general’s hat, and the general',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('poppy') },
  build(o, m) {
    m.part(
      'walnut',
      (t) => {
        drum(t, 0, 0.05, 0, 0.2, 0.92, 30, 0.04);
      },
      { gloss: 0.7 },
    );
    m.part('poppy', (t) => drum(t, 0, 0.05, 0.2, 0.36, 0.74, 28, 0.08), matt);
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 0.1, 0.05, 0.925, 0.025, 30, 5);
        for (const s of [-1, 1]) {
          pipe(t, bend([s * 0.78, 0.2, 0.3], [s * 1.0, 1.0, 0.3], [s * 0.6, 1.52, 0.2], 5), 0.035, 6);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'general',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'Shh. The general’s planning. He plans with his mouth open.',
          '“Two buns,” said the general, in his sleep. “Advance.”',
          'Nobody’s ever seen him and the hat awake at the same time.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 2 }, () =>
          m.at({ at: [0, 0.32, 0.02], scale: 1.12 }, () => {
            m.at({ lean: 0 }, () =>
              critter(m, {
                c: 'mist',
                belly: 'ivory',
                muzzle: 'snow',
                ear: 'none',
                sit: true,
                arms: 'front',
                asleep: true,
                fat: 1.35,
                body: () => {
                  m.part(
                    'blue',
                    (t) => lathe(t, [p(0.293, 0.1), p(0.295, 0.17), p(0.265, 0.35), p(0.17, 0.52)], 14),
                    half,
                  );
                  m.part(
                    'gold',
                    (t) => {
                      for (const s of [-1, 1]) {
                        ball(t, s * 0.26, 0.47, 0, 0.1, 0.45, 9, 4);
                        for (let i = 0; i < 3; i++)
                          ball(t, s * 0.08, 0.2 + i * 0.09, -0.28 + i * 0.022, 0.022, 1, 6, 4);
                      }
                      badge(t, 0.15, 0.36, -0.275, 0.12, 0.02);
                    },
                    shiny,
                  );
                },
                head: () =>
                  m.part(
                    'snow',
                    (t) => {
                      for (const s of [-1, 1])
                        pipe(
                          t,
                          bend([0, -0.05, -0.24], [s * 0.18, -0.08, -0.24], [s * 0.33, 0.04, -0.16], 4),
                          [0.055, 0.05, 0.04, 0.03, 0.012],
                          7,
                        );
                    },
                    matt,
                  ),
              }),
            );
          }),
        );
        // The hat: a cocked one, a yard and a half across, that has come down over his ears.
        m.move({ k: 'bob', way: [0, 0.16, 0], every: 2 }, () =>
          m.at({ at: [0, 1.28, 0.05] }, () => {
            m.part(
              o.skin,
              (t) => {
                dome(t, 0, -0.02, 0, 0.4, 0.42, 18, 6);
                board(
                  t,
                  [
                    p(-0.98, 0.04),
                    p(-0.7, -0.1),
                    p(-0.3, -0.12),
                    p(0.3, -0.12),
                    p(0.7, -0.1),
                    p(0.98, 0.04),
                    p(0.62, 0.32),
                    p(0.3, 0.62),
                    p(0, 0.72),
                    p(-0.3, 0.62),
                    p(-0.62, 0.32),
                  ],
                  -0.4,
                  0.1,
                  0.03,
                );
                board(
                  t,
                  [
                    p(-0.98, 0.04),
                    p(-0.7, -0.1),
                    p(-0.3, -0.12),
                    p(0.3, -0.12),
                    p(0.7, -0.1),
                    p(0.98, 0.04),
                    p(0.62, 0.32),
                    p(0.3, 0.62),
                    p(0, 0.72),
                    p(-0.3, 0.62),
                    p(-0.62, 0.32),
                  ],
                  0.28,
                  0.1,
                  0.03,
                );
              },
              { gloss: 0.3 },
            );
            m.part(
              'gold',
              (t) => {
                pipe(
                  t,
                  [
                    v(-0.98, 0.05, -0.36),
                    v(-0.62, 0.33, -0.36),
                    v(-0.3, 0.63, -0.36),
                    v(0, 0.73, -0.36),
                    v(0.3, 0.63, -0.36),
                    v(0.62, 0.33, -0.36),
                    v(0.98, 0.05, -0.36),
                  ],
                  0.045,
                  7,
                );
                badge(t, 0, 0.28, -0.4, 0.42, 0.04);
                for (const s of [-1, 1]) ball(t, s * 0.98, 0.0, -0.36, 0.09, 1.3, 9, 5);
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                pipe(
                  t,
                  bend([0, 0.66, -0.1], [0.05, 1.25, 0], [0.5, 1.1, 0.1], 6),
                  [0.05, 0.1, 0.13, 0.14, 0.13, 0.1, 0.03],
                  9,
                );
              },
              matt,
            );
          }),
        );
        snores(m, 0.5, 1.75, -0.4, 1.5, 'butter');
      },
    );
    m.solidRound(0, 0.05, 0.95, 1.9);
  },
});

/** The big red telephone. It is the bakery. */
export const phone = piece({
  id: 'in_militaryhq_phone',
  name: 'Big red telephone',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05), skin: skin('poppy') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'ivory',
        (t) => {
          lathe(
            t,
            [
              p(0.42, 0),
              p(0.42, 0.08),
              p(0.3, 0.14),
              p(0.27, 0.62),
              p(0.36, 0.68),
              p(0.38, 0.76),
              p(0, 0.76),
            ],
            20,
          );
        },
        { gloss: 0.5, crease: 40 },
      );
      m.part(
        o.skin,
        (t) => {
          warp(
            t,
            (q) => bx(q, 0, 0, 0, 0.66, 0.36, 0.56, 0.07),
            (x, y, z) => [x * (1 - y * 0.75), 0.76 + y, z * (1 - y * 0.7) + y * 0.16],
          );
        },
        shiny,
      );
      m.part(
        'ivory',
        (t) =>
          warp(
            t,
            (q) => drum(q, 0, 0, 0, 0.03, 0.17, 20, 0.008),
            (x, y, z) => [x, 0.92 + z * 0.8 + y * 0.4, -0.235 + z * 0.42 - y],
          ),
        half,
      );
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 8; i++) {
            const a = (i / 10) * TAU + 1.9;
            const [x, z] = [cos(a) * 0.12, sin(a) * 0.12];
            ball(t, x, 0.93 + z * 0.8, -0.262 + z * 0.42, 0.024, 1, 6, 3);
          }
        },
        flat,
      );
      m.toy(
        {
          name: 'telephone',
          kind: 'once',
          secs: 3,
          sound: 'ring',
          says: [
            'It’s the bakery. It’s always the bakery.',
            '“Six with icing, over.” “Six with icing. Over.”',
            'Straight through to the top. The top shelf. With the buns.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.3 }, () =>
            m.part(
              o.skin,
              (t) => {
                pipe(
                  t,
                  [v(-0.34, 1.2, 0.08), v(-0.24, 1.27, 0.08), v(0.24, 1.27, 0.08), v(0.34, 1.2, 0.08)],
                  0.058,
                  9,
                );
                for (const s of [-1, 1]) ball(t, s * 0.36, 1.18, 0.08, 0.115, 0.8, 11, 6);
              },
              shiny,
            ),
          ),
      );
    });
  },
});

/** The chandelier is a crown, and the candles are candles. */
export const crown = piece({
  id: 'in_militaryhq_crown',
  name: 'Crown chandelier',
  shelf: 'lights',
  zero: 'ceiling',
  params: {
    r: size('How big', 0.8, 0.4, 1.6, 0.05),
    drop: size('How far down', 0.5, 0, 2, 0.05),
    power: size('How bright', 2.2, 0.5, 2.5, 0.1),
  },
  build(o, m) {
    const y = -o.drop - 0.4;
    m.toy(
      {
        name: 'chandelier',
        on: true,
        dusk: true,
        sound: 'chime',
        says: ['Fit for a king. He’s asked for it back.'],
      },
      () => {
        m.part(
          'gold',
          (t) => {
            rod(t, v(0, 0, 0), v(0, y + 0.7, 0), 0.016, 5);
            lathe(t, [p(o.r, y), p(o.r * 1.06, y + 0.2), p(o.r, y + 0.2), p(o.r * 0.94, y)], 24);
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * TAU;
              const [c, s] = [cos(a) * o.r, sin(a) * o.r];
              pipe(t, bend([c, y + 0.15, s], [c * 0.95, y + 0.68, s * 0.95], [0, y + 0.72, 0], 5), 0.026, 5);
            }
            ball(t, 0, y + 0.78, 0, 0.09, 1, 9, 5);
          },
          { gloss: 1, crease: 40, casts: false },
        );
        m.part(
          'poppy',
          (t) => {
            for (let i = 0; i < 6; i++) {
              const a = ((i + 0.5) / 6) * TAU;
              ball(t, cos(a) * o.r * 1.06, y + 0.1, sin(a) * o.r * 1.06, 0.05, 1, 7, 4);
            }
          },
          { gloss: 1, casts: false },
        );
        m.part(
          'ivory',
          (t) => {
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * TAU;
              rod(
                t,
                v(cos(a) * o.r, y + 0.18, sin(a) * o.r),
                v(cos(a) * o.r, y + 0.4, sin(a) * o.r),
                0.035,
                7,
              );
            }
          },
          { casts: false },
        );
        m.part(
          'flame',
          (t) => {
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * TAU;
              ball(t, cos(a) * o.r, y + 0.47, sin(a) * o.r, 0.04, 1.8, 7, 5);
            }
          },
          lit,
        );
        m.lamp([0, y - 0.1, 0], 'bulb', o.power, 6);
      },
    );
  },
});

/** A sentry box with a teddy in it, on his toes. */
export const sentry = piece({
  id: 'in_militaryhq_sentry',
  name: 'Sentry bear',
  shelf: 'pets',
  zero: 'middle',
  params: { a: skin('poppy'), b: skin('snow', 'And') },
  build(o, m) {
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        m.part(i % 2 ? o.b : o.a, (t) => bx(t, s * 0.5, i * 0.4, 0.12, 0.08, 0.4, 0.7, 0.01), half);
    for (let i = 0; i < 5; i++)
      m.part(i % 2 ? o.b : o.a, (t) => bx(t, 0, i * 0.4, 0.44, 1.0, 0.4, 0.07, 0.01), half);
    m.part(
      'navy',
      (t) => {
        lathe(t, [p(0.86, 1.98), p(0.86, 2.06), p(0.08, 2.55), p(0, 2.56)], 4, 0, 0.1);
      },
      { gloss: 0.5, crease: 20 },
    );
    m.part('gold', (t) => ball(t, 0, 2.62, 0.1, 0.09, 1, 9, 5), shiny);
    m.toy(
      {
        name: 'sentry',
        kind: 'once',
        secs: 2,
        sound: 'squeak',
        says: [
          '“Who goes there? Is it buns?”',
          'He hasn’t moved all day. He’s stuffed.',
          'He salutes everybody. It’s how he’s sewn.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 1 }, () =>
          m.at({ at: [0, 0, 0.02], scale: 1.28 }, () =>
            critter(m, {
              c: 'ginger',
              belly: 'butter',
              muzzle: 'butter',
              arms: 'wave',
              head: () =>
                m.at({ at: [0, 0.13, 0] }, () => {
                  m.part(
                    'ink',
                    (t) => {
                      egg(t, [0, 0.16, 0], 0.2, 0.24, 0.19, 12, 7);
                    },
                    matt,
                  );
                  m.part('gold', (t) => badge(t, 0, 0.1, -0.19, 0.13, 0.02), shiny);
                }),
            }),
          ),
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'militaryhq',
  name: 'Headquarters of the hat',
  w: 11.4,
  d: 9,
  h: 3.4,
  shape: 'eight',
  floor: 'check',
  paper: 'half',
  paint: { wall: 'navy', wall2: 'blue', floor: 'butter', floor2: 'honey', trim: 'gold', wood: 'chestnut' },
  says: [
    'Sir, the bakery is surrounded. By us.',
    'The plan is buns. The other plan is more buns.',
    'Don’t wake the general. He outranks everybody, asleep.',
    'We’ve never lost a battle. We’ve never been to one.',
    'Hats off in the map room. Not that hat.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, top: 'arch', c: 'poppy' },
    { kind: 'window', wall: 3, along: 0, w: 1.4, h: 1.7, up: 1.0, top: 'arch', c: 'gold' },
    { kind: 'window', wall: 5, along: 0, w: 1.4, h: 1.7, up: 1.0, top: 'arch', c: 'gold' },
  ],
  pieces: [
    { p: 'in_toys_rug', at: [0.9, 0, -0.6], o: { r: 2.5, a: 'poppy', b: 'gold', kind: 'rings' } },
    { p: 'in_militaryhq_table', at: [0.9, 0, -0.6] },
    { p: 'in_militaryhq_hat', at: [-1.15, 0, 2.75], deg: 6 },
    { p: 'in_militaryhq_phone', at: [-2.7, 0, -1.6], deg: 22 },
    { p: 'in_militaryhq_sentry', at: [-3.75, 0, 1.0], deg: 40 },
    { p: 'in_toys_star', wall: [6, 0, 2.0], o: { s: 1.3 } },
    { p: 'in_militaryhq_crown', at: [0.9, 0, 0.3], o: { drop: 0 } },
    { p: 'in_toys_lantern', at: [-2.8, 0, 0.2], o: { drop: 0.2, skin: 'gold', power: 1.7, s: 1.4 } },
    { p: 'in_doormat', at: [0, 0, -4.05], o: { w: 1.3, skin: 'poppy' } },
  ],
};
export default room;

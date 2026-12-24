import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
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
  type Tris,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bod,
  bx,
  carOf,
  disc,
  eyes,
  flat,
  folk,
  HAIRS,
  lit,
  matt,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  TAU,
} from './_works-two';

/** The scrap works: in goes a car, out comes a cube, and in goes the cube. */

/** What a car is afterwards. */
function cube(m: RoomMaker, c: string, s: number, y = 0): void {
  m.part(
    c,
    (t) => {
      const h = s / 2;
      const k = (a: number, b: number) => ((((a * 13 + b * 29) % 7) - 3) / 3) * s * 0.035;
      for (const [q, axis] of [
        [1, 0],
        [-1, 0],
        [1, 1],
        [1, 2],
        [-1, 2],
      ] as const)
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3; j++) {
            const at = (a: number, b: number) => {
              const [e, f] = [-h + (a / 3) * s, -h + (b / 3) * s];
              const d = q * h + (a % 3 && b % 3 ? k(a + axis, b) : 0);
              return axis === 0 ? v(d, y + h + e, f) : axis === 1 ? v(e, y + h + d, f) : v(e, y + h + f, d);
            };
            const out: [number, number, number] = axis === 0 ? [q, 0, 0] : axis === 1 ? [0, q, 0] : [0, 0, q];
            facing(t, [at(i, j), at(i + 1, j), at(i + 1, j + 1)], out);
            facing(t, [at(i, j), at(i + 1, j + 1), at(i, j + 1)], out);
          }
    },
    { gloss: 0.8, crease: 5 },
  );
  m.part(
    'chrome',
    (t) => {
      soft(t, -s * 0.52, s * 0.3, y + s * 0.2, y + s * 0.32, -s * 0.54, -s * 0.46, s * 0.02);
      pipe(t, [v(s * 0.22, y + s * 0.68, -s * 0.48), v(s * 0.22, y + s * 0.68, -s * 0.54)], s * 0.12, 10);
    },
    shiny,
  );
  m.part(
    'cream2',
    (t) =>
      pipe(t, [v(s * 0.22, y + s * 0.68, -s * 0.52), v(s * 0.22, y + s * 0.68, -s * 0.555)], s * 0.09, 10),
    { glow: 0.5, casts: false },
  );
}

/** It has only the one trick, but it can do it to anything. */
export const muncher = piece({
  id: 'in_i203_3_muncher',
  name: 'Machine that makes cubes',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('sunflower'), car: skin('tomato', 'Car') },
  build(o, m) {
    // The belt it all goes by on.
    m.part(
      'teal',
      (t) => {
        for (const s of SIDES) soft(t, -4.6, 3.9, 0.34, 0.5, s * 0.78 - 0.07, s * 0.78 + 0.07, 0.03);
        for (const x of [-4.4, -2.6, 2.0, 3.7])
          for (const s of SIDES) soft(t, x - 0.09, x + 0.09, 0, 0.36, s * 0.76 - 0.08, s * 0.76 + 0.08, 0.02);
      },
      satin,
    );
    m.part('rubber', (t) => soft(t, -4.58, 3.88, 0.38, 0.46, -0.72, 0.72, 0.03), { gloss: 0.2 });
    m.solid(-4.65, 3.95, -0.9, 0.9, 1.6);
    m.toy(
      {
        name: 'machine that makes cubes',
        kind: 'once',
        secs: 7,
        sound: 'clunk',
        says: [
          'In goes a car. Out comes a cube. In goes a cube…',
          'Nom. Nom nom. (Burp.) Pardon.',
          '…out comes a slightly smaller cube.',
          'It’s not rubbish. It’s square.',
          'Has anybody seen my car?',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.4, 0.4, 0], by: 0.03, every: 0.35 }, () => {
          m.part(
            o.skin,
            (t) => {
              soft(t, -0.75, 1.55, 0.5, 1.02, -1.02, 1.02, 0.08);
              for (const s of SIDES) soft(t, -0.62, 1.42, 0.9, 2.1, s * 0.94 - 0.09, s * 0.94 + 0.09, 0.06);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (let i = 0; i < 6; i++)
                facing(
                  t,
                  [
                    v(-0.72 + i * 0.4, 0.58, -1.03),
                    v(-0.52 + i * 0.4, 0.58, -1.03),
                    v(-0.34 + i * 0.4, 0.94, -1.03),
                    v(-0.54 + i * 0.4, 0.94, -1.03),
                  ],
                  [0, 0, -1],
                );
            },
            flat,
          );
          // Bottom teeth.
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 6; i++) drum(t, -0.44 + i * 0.34, -0.86, 1.0, 1.2, 0.13, 4, 0, 0.02);
            },
            shiny,
          );
          m.part('poppy', (t) => soft(t, -0.55, 1.35, 1.0, 1.1, -0.72, 0.8, 0.04), { glow: 0.3 });
        });
        // The top jaw, which is most of its face.
        m.move({ k: 'bob', way: [0, -0.32, 0], every: 0.875 }, () => {
          m.part(o.skin, (t) => soft(t, -0.72, 1.52, 1.75, 2.95, -1.0, 1.0, 0.14), shiny);
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 6; i++)
                lathe(t, [p(0, 1.5), p(0.13, 1.76), p(0, 1.76)], 4, -0.44 + i * 0.34, -0.86);
            },
            shiny,
          );
          eyes(m, 0.4, 2.42, -1.0, 0.44, 0.27);
          m.part(
            'tomato',
            (t) => {
              drum(t, 0.4, 0.2, 2.92, 3.0, 0.3, 16, 0.02);
              drum(t, 0.4, 0.2, 2.98, 3.2, 0.18, 14, 0.06);
            },
            shiny,
          );
        });
        m.lamp([0.4, 1.6, -1.7], 'flame', 1.5, 4);
        // In: the car, still smiling.
        m.move({ k: 'bob', way: [-1.55, 0, 0], every: 7 }, () =>
          m.at({ at: [2.75, 0.46, 0], deg: 180 }, () => carOf(m, o.car, 1.95, { n: 13, roof: 'snow' })),
        );
        // Out: cubes, and each of them has been round again.
        let x = -1.35;
        [0.92, 0.68, 0.5, 0.35, 0.24].forEach((s, i) => {
          x -= s / 2;
          m.move({ k: 'bob', way: [0, 0.32 - i * 0.03, 0], every: 0.875, phase: i * 0.2 }, () =>
            m.at({ at: [x, 0.46, 0], deg: i * 9 - 14 }, () =>
              cube(m, [o.car, 'lagoon', 'sunflower', 'plum', 'meadow'][i]!, s),
            ),
          );
          x -= s / 2 + 0.2;
        });
        for (let i = 0; i < 4; i++)
          m.move({ k: 'ride', way: [(i - 1.5) * 0.5, 0.9, -0.3], every: 1.1, phase: i / 4 }, () =>
            appears(m, [0.4, 1.4, -1.0], () =>
              m.part(
                i % 2 ? 'neonyellow' : 'flame',
                (t) => ball(t, 0.4 + (i - 1.5) * 0.2, 1.4, -1.05, 0.05, 1, 5, 3),
                lit,
              ),
            ),
          );
      },
    );
    m.place([2.6, 0, -1.55], 'work', 'work', 180);
  },
});

/** The last of it: she sells them by the carat. */
export const jeweller = piece({
  id: 'in_i203_3_jeweller',
  name: 'Jeweller',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('plum') },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        soft(t, -0.6, 0.6, 0.66, 0.74, -0.38, 0.38, 0.02);
        for (const s of SIDES)
          for (const z of SIDES)
            soft(t, s * 0.5 - 0.045, s * 0.5 + 0.045, 0, 0.67, z * 0.3 - 0.045, z * 0.3 + 0.045, 0.01);
      },
      satin,
    );
    m.solid(-0.6, 0.6, -0.38, 0.95, 0.9);
    m.part(
      'poppy',
      (t) => {
        soft(t, -0.22, 0.22, 0.74, 0.86, -0.26, 0.06, 0.055);
        for (const s of SIDES) for (const z of [-0.26, 0.06]) ball(t, s * 0.22, 0.8, z, 0.035, 1, 6, 4);
      },
      matt,
    );
    m.toy(
      {
        name: 'smallest cube',
        kind: 'once',
        secs: 3,
        sound: 'chime',
        says: [
          'It was a bus. Try it on.',
          'Half a carat. Three doors.',
          'She said yes! It still beeps when it goes backwards.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.32, 0], every: 1.5 }, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, -0.1], rate: 0.6 }, () =>
            m.at({ at: [0, 0.87, -0.1] }, () => {
              m.part('tomato', (t) => bx(t, 0, 0, 0, 0.12, 0.12, 0.12, 0.012), { gloss: 1, glow: 0.25 });
            }),
          ),
        );
        for (let i = 0; i < 4; i++)
          m.move(
            { k: 'flicker', at: [cos(i * 1.6) * 0.22, 1.1 + (i % 2) * 0.16, -0.12], by: 0.6, rate: 1.4 },
            () =>
              m.part(
                'neonyellow',
                (t) => {
                  const [x, y] = [cos(i * 1.6) * 0.22, 1.1 + (i % 2) * 0.16];
                  pipe(
                    t,
                    [v(x, y - 0.07, -0.12), v(x, y, -0.12), v(x, y + 0.07, -0.12)],
                    [0.002, 0.018, 0.002],
                    4,
                  );
                  pipe(
                    t,
                    [v(x - 0.07, y, -0.12), v(x, y, -0.12), v(x + 0.07, y, -0.12)],
                    [0.002, 0.018, 0.002],
                    4,
                  );
                },
                lit,
              ),
          );
        m.at({ at: [0, 0, 0.66] }, () =>
          bod(m, {
            shirt: o.skin,
            skin: SKINTONES[0],
            hair: HAIRS[3],
            cut: 'bun',
            left: [66, -10],
            right: [104, -16],
            nod: 14,
            holds: {},
            head: () => {
              m.part(
                'ink',
                (t) => pipe(t, [v(-0.09, 0.03, -0.22), v(-0.09, 0.0, -0.36)], [0.055, 0.07], 11),
                satin,
              );
              m.part('ice', (t) => pipe(t, [v(-0.09, 0.0, -0.355), v(-0.09, -0.003, -0.37)], 0.055, 10), {
                gloss: 1,
                glow: 0.2,
              });
            },
            body: () =>
              m.part(
                'snow',
                (t) => around(12, (c, s) => ball(t, c * 0.13, 0.98 - s * 0.03, s * 0.13, 0.026, 1, 5, 3)),
                shiny,
              ),
          }),
        );
      },
    );
    m.part(
      'gold',
      (t) => {
        // Her scales.
        rod(t, v(0.42, 0.74, 0.02), v(0.42, 1.08, 0.02), 0.014, 5);
        rod(t, v(0.28, 1.06, 0.02), v(0.56, 1.06, 0.02), 0.011, 4);
        for (const s of SIDES) drum(t, 0.42 + s * 0.13, 0.02, 0.88, 0.9, 0.07, 9, 0);
        for (const s of SIDES)
          rod(t, v(0.42 + s * 0.13, 0.9, 0.02), v(0.42 + s * 0.13, 1.06, 0.02), 0.005, 3);
      },
      shiny,
    );
    m.lamp([0, 1.7, -0.4], 'bulb', 1.2, 2.6);
  },
});

/** The boss's sofa. It indicates when he gets up. */
export const sofa = piece({
  id: 'in_i203_3_sofa',
  name: 'Sofa made of a car',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('lagoon') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -1.2, 1.2, 0.2, 0.46, -0.45, 0.6, 0.06);
        soft(t, -1.2, 1.2, 0.4, 1.18, 0.32, 0.62, 0.1);
        for (const s of SIDES) soft(t, s * 1.12 - 0.14, s * 1.12 + 0.14, 0.2, 0.84, -0.5, 0.62, 0.11);
      },
      shiny,
    );
    m.part(
      'oak',
      (t) => {
        for (const s of SIDES) soft(t, s * 0.5 - 0.47, s * 0.5 + 0.47, 0.44, 0.58, -0.44, 0.34, 0.05);
      },
      { gloss: 0.5 },
    );
    m.part(
      'chrome',
      (t) => {
        soft(t, -1.28, 1.28, 0.1, 0.22, -0.62, -0.44, 0.03);
        for (let i = 0; i < 9; i++) slab(t, -0.6 + i * 0.15, 0.24, -0.46, 0.03, 0.18, 0.03);
        for (const s of SIDES) drum(t, s * 1.12, -0.52, 0.0, 0.1, 0.05, 6, 0);
        // The lady off the front, on the back.
        pipe(t, [v(0, 1.17, 0.46), v(0, 1.3, 0.44), v(0, 1.38, 0.36)], [0.05, 0.03, 0.02], 6);
        for (const s of SIDES)
          facing(t, [v(0, 1.36, 0.42), v(s * 0.16, 1.42, 0.56), v(0, 1.26, 0.48)], [0, 0, -1]);
        for (const s of SIDES)
          facing(t, [v(0, 1.36, 0.42), v(s * 0.16, 1.42, 0.56), v(0, 1.26, 0.48)], [0, 0, 1]);
      },
      shiny,
    );
    m.part('ivory', (t) => slab(t, 0, 0.1, -0.63, 0.5, 0.12, 0.012), satin);
    m.part('ink', (t) => {
      for (let i = 0; i < 4; i++) slab(t, -0.15 + i * 0.1, 0.13, -0.638, 0.06, 0.07, 0.006);
    });
    m.toy(
      {
        name: 'headlamps',
        dusk: true,
        sound: 'click',
        says: [
          'Full beam. I’m reading.',
          'It does nought to nap in four seconds.',
          'One careful owner, one careful sitter.',
        ],
      },
      () => {
        m.part(
          'neonyellow',
          (t) => {
            for (const s of SIDES) pipe(t, [v(s * 1.12, 0.56, -0.5), v(s * 1.12, 0.56, -0.55)], 0.1, 13);
          },
          lit,
        );
        for (const s of SIDES) m.lamp([s * 1.12, 0.6, -0.9], 'bulb', 1.3, 3.2);
      },
    );
    m.part(
      'chrome',
      (t) => {
        for (const s of SIDES) pipe(t, [v(s * 1.12, 0.56, -0.46), v(s * 1.12, 0.56, -0.53)], 0.13, 14);
      },
      shiny,
    );
    m.part(
      'cream2',
      (t) => {
        for (const s of SIDES) pipe(t, [v(s * 1.12, 0.56, -0.5), v(s * 1.12, 0.56, -0.54)], 0.1, 13);
      },
      { glow: 0.2, casts: false },
    );
    m.solid(-1.28, 1.28, -0.6, 0.64, 1.2);
    m.place([-0.5, 0.58, -0.1], 'rest', 'sit', 0);
    m.place([0.5, 0.58, -0.1], 'rest', 'sit', 0);
  },
});

/** He owns the heap. The heap is not for sale. */
export const king = piece({
  id: 'in_i203_3_king',
  name: 'King of the heap',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('steel') },
  build(o, m) {
    m.solidRound(0, 0, 1.0, 1.6);
    // A heap you can name things in.
    m.part(
      'iron',
      (t) => {
        lathe(t, [p(1.15, 0), p(0.95, 0.28), p(0.62, 0.62), p(0.42, 0.84), p(0, 0.86)], 11);
      },
      { gloss: 0.3, crease: 5 },
    );
    m.part(
      'rubber',
      (t) => {
        for (const [x, y, z, r] of [
          [-0.75, 0.3, -0.55, 0.3],
          [0.62, 0.42, -0.5, 0.26],
        ] as const)
          hoop(t, x, y, z, r, 0.1, 15, 6);
      },
      matt,
    );
    m.part(
      'snow',
      (t) => {
        // A washing machine door side up, and the kettle.
        const q: Tris = [];
        soft(q, -0.32, 0.32, 0, 0.6, -0.28, 0.28, 0.05);
        const [c, s] = [cos(0.35), sin(0.35)];
        for (let i = 0; i < q.length; i += 3)
          t.push(q[i]! * c - q[i + 1]! * s + 0.2, q[i]! * s + q[i + 1]! * c + 0.12, q[i + 2]! - 0.72);
      },
      shiny,
    );
    m.part('navy', (t) => plate(t, 0.13, 0.42, -1.0, 0.18, 0.02, 14), shiny);
    m.part(
      'chrome',
      (t) =>
        pipe(
          t,
          Array.from({ length: 15 }, (_, i) =>
            v(0.13 + cos((i / 14) * TAU) * 0.2, 0.42 + sin((i / 14) * TAU) * 0.2, -1.02),
          ),
          0.03,
          5,
        ),
      shiny,
    );
    m.part(
      'coral',
      (t) => {
        ball(t, -0.35, 0.62, -0.6, 0.17, 0.9, 11, 6);
        pipe(t, [v(-0.48, 0.62, -0.68), v(-0.62, 0.76, -0.76)], [0.05, 0.03], 6);
        pipe(t, bend([-0.42, 0.75, -0.6], [-0.35, 0.96, -0.6], [-0.24, 0.75, -0.58], 4), 0.02, 5);
      },
      shiny,
    );
    m.part(
      'gold',
      (t) => {
        pipe(t, [v(0.72, 0.5, 0.0), v(0.95, 0.95, -0.1), v(1.02, 1.1, -0.12)], [0.04, 0.05, 0.16], 10);
      },
      shiny,
    );
    m.toy(
      {
        name: 'king of the heap',
        kind: 'once',
        secs: 3,
        sound: 'gong',
        says: [
          '“Bow. Lower. You’re standing on my kettle.”',
          'He came with the washing machine.',
          '“One day, all this will be cubes.”',
          'He takes his crown off to strain the peas.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.75 }, () =>
          m.at({ at: [0, 0.86, 0], scale: 1.05 }, () =>
            folk(m, {
              c: o.skin,
              belly: 'mist',
              muzzle: 'snow',
              ear: 'round',
              inner: 'ink',
              tail: 'none',
              arms: 'wave',
              fat: 1.15,
              head: () => {
                // The mask, the colander.
                m.part(
                  'coal',
                  (t) => {
                    for (const s of SIDES) ball(t, s * 0.09, 0.02, -0.15, 0.085, 0.75, 9, 5);
                  },
                  matt,
                );
                m.part(
                  'snow',
                  (t) => {
                    for (const s of SIDES) ball(t, s * 0.08, 0.035, -0.215, 0.034, 1, 7, 4);
                  },
                  shiny,
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const s of SIDES) ball(t, s * 0.08, 0.035, -0.24, 0.018, 1, 6, 3);
                  },
                  shiny,
                );
                m.part(
                  'chrome',
                  (t) => {
                    lathe(t, [p(0.19, 0.12), p(0.24, 0.14), p(0.22, 0.24), p(0.12, 0.33), p(0, 0.34)], 14);
                    for (const s of SIDES)
                      pipe(
                        t,
                        bend([s * 0.22, 0.16, -0.05], [s * 0.36, 0.16, 0], [s * 0.22, 0.16, 0.05], 4),
                        0.016,
                        4,
                      );
                  },
                  shiny,
                );
                m.part('ink', (t) => around(7, (c, s) => ball(t, c * 0.225, 0.2, s * 0.225, 0.014, 1, 5, 3)));
              },
              body: () =>
                m.part(
                  'poppy',
                  (t) => {
                    facing(
                      t,
                      [v(-0.17, 0.52, 0.12), v(0.17, 0.52, 0.12), v(0.38, 0.04, 0.42), v(-0.38, 0.04, 0.42)],
                      [0, 0, 1],
                    );
                    facing(
                      t,
                      [v(-0.17, 0.52, 0.12), v(0.17, 0.52, 0.12), v(0.38, 0.04, 0.42), v(-0.38, 0.04, 0.42)],
                      [0, 0, -1],
                    );
                  },
                  matt,
                ),
            }),
          ),
        );
        // The sceptre is a plunger.
        m.part('larch', (t) => rod(t, v(-0.42, 0.95, -0.28), v(-0.48, 1.6, -0.3), 0.022, 5));
        m.part(
          'tomato',
          (t) => lathe(t, [p(0.13, 1.6), p(0.12, 1.68), p(0.03, 1.76), p(0, 1.76)], 11, -0.48, -0.3),
          satin,
        );
      },
    );
  },
});

/** Forty tonnes of crane, and she does the milk. */
export const crane = piece({
  id: 'in_i203_3_crane',
  name: 'Crane pouring the tea',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 1.9, 1, 3, 0.1), h: size('Ceiling at', 3.9, 2.6, 5, 0.1) },
  build(o, m) {
    const y = -o.drop;
    m.toy(
      {
        name: 'crane pouring the tea',
        kind: 'once',
        secs: 4,
        sound: 'glug',
        says: [
          'Say when. SAY WHEN. …When.',
          'She can lift a bus. She can’t do biscuits. Yet.',
          'Forty tonnes, and not a drop in the saucer.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, -0.22, 0], every: 4 }, () => {
          m.part('ink', (t) => rod(t, v(0, 0, 0), v(0, y + 0.55, 0), 0.03, 5), { casts: false });
          m.part('sunflower', (t) => soft(t, -0.3, 0.3, y + 0.3, y + 0.62, -0.22, 0.22, 0.05), shiny);
          m.part(
            'steel',
            (t) => {
              for (const s of SIDES) {
                pipe(
                  t,
                  [
                    v(s * 0.22, y + 0.34, 0),
                    v(s * 0.52, y + 0.08, 0),
                    v(s * 0.44, y - 0.22, 0),
                    v(s * 0.1, y - 0.16, 0),
                  ],
                  [0.07, 0.085, 0.07, 0.03],
                  7,
                );
                pipe(
                  t,
                  [v(0, y + 0.32, s * 0.16), v(0, y + 0.1, s * 0.4), v(0, y - 0.1, s * 0.32)],
                  [0.06, 0.07, 0.03],
                  7,
                );
              }
            },
            satin,
          );
          // The smallest teapot they had.
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, y - 0.05, 0], by: 0.5, every: 8 }, () => {
            m.part(
              'icing',
              (t) => {
                ball(t, 0, y - 0.18, 0, 0.15, 0.85, 12, 7);
                ball(t, 0, y - 0.03, 0, 0.03, 1, 6, 4);
                pipe(
                  t,
                  [v(0.11, y - 0.2, 0), v(0.2, y - 0.14, 0), v(0.25, y - 0.06, 0)],
                  [0.04, 0.026, 0.02],
                  6,
                );
                pipe(t, bend([-0.12, y - 0.1, 0], [-0.27, y - 0.16, 0], [-0.12, y - 0.25, 0], 4), 0.016, 5);
              },
              shiny,
            );
            m.part('tomato', (t) =>
              around(5, (c, s) => ball(t, c * 0.05, y - 0.18 + s * 0.05, -0.145, 0.022, 1, 5, 3)),
            );
          });
          appears(m, [0.3, y - 0.2, 0], () =>
            m.part(
              'coffee',
              (t) => pipe(t, [v(0.27, y - 0.14, 0), v(0.31, y - 0.35, 0), v(0.32, -o.h + 0.98, 0)], 0.014, 5),
              { gloss: 1, casts: false },
            ),
          );
        }),
    );
    // Its cup, on an oil drum.
    const f = -o.h;
    m.part('meadow', (t) => drum(t, 0.32, 0, f, f + 0.78, 0.32, 16, 0.02), satin);
    m.part(
      'teal',
      (t) => {
        for (const k of [0.24, 0.52]) hoop(t, 0.32, f + k, 0, 0.32, 0.02, 18, 4);
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        drum(t, 0.32, 0, f + 0.78, f + 0.8, 0.15, 13, 0.004);
        drum(t, 0.32, 0, f + 0.8, f + 0.93, 0.085, 11, 0.01, 0.06);
      },
      shiny,
    );
    m.part('coffee', (t) => disc(t, 0.32, f + 0.932, 0, 0.07, 9), flat);
    m.solidRound(0.32, 0, 0.32, 1);
  },
});

/** It isn't scrap. It's Barbara. */
export const flamingo = piece({
  id: 'in_i203_3_flamingo',
  name: 'Flamingo made of things',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('flamingo') },
  build(o, m) {
    m.toy(
      {
        name: 'flamingo made of things',
        kind: 'once',
        secs: 2.6,
        sound: 'squeak',
        says: [
          'It isn’t scrap. It’s Barbara.',
          'Two brooms, a bath tap and a mudguard. And FEELING.',
          'She squeaks when it rains.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 1.3 }, () => {
          m.part(
            'chrome',
            (t) => {
              rod(t, v(0.04, 0.08, 0), v(0.04, 1.05, 0), 0.028, 6);
              pipe(t, [v(-0.08, 1.05, 0), v(-0.14, 0.72, -0.02), v(0.03, 0.62, -0.02)], 0.026, 6);
              for (const y of [0.35, 0.72]) pipe(t, [v(0.04, y - 0.03, 0), v(0.04, y + 0.03, 0)], 0.05, 7);
            },
            shiny,
          );
          m.part('sunflower', (t) => drum(t, 0.04, 0, 0, 0.09, 0.26, 7, 0.02), shiny);
          // A mudguard, a watering can, spoons for feathers.
          m.part(
            o.skin,
            (t) => {
              pipe(
                t,
                [v(-0.4, 1.18, 0), v(-0.12, 1.2, 0), v(0.18, 1.18, 0), v(0.34, 1.24, 0)],
                [0.09, 0.24, 0.22, 0.08],
                11,
              );
              pipe(
                t,
                [
                  v(0.28, 1.26, 0),
                  v(0.52, 1.36, 0),
                  v(0.56, 1.62, 0),
                  v(0.36, 1.82, 0),
                  v(0.4, 2.06, 0),
                  v(0.56, 2.12, 0),
                ],
                [0.075, 0.062, 0.058, 0.055, 0.055, 0.06],
                8,
              );
              ball(t, 0.62, 2.1, 0, 0.115, 0.9, 10, 6);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              pipe(t, [v(0.7, 2.08, 0), v(0.84, 2.0, 0), v(0.86, 1.9, 0)], [0.055, 0.045, 0.015], 7);
              for (const s of SIDES) ball(t, 0.64, 2.13, s * 0.1, 0.02, 1, 6, 3);
            },
            shiny,
          );
          m.part(
            'chrome',
            (t) => {
              for (const s of SIDES)
                for (let i = 0; i < 4; i++) {
                  const x = 0.1 - i * 0.13;
                  rod(t, v(x + 0.08, 1.26, s * 0.22), v(x - 0.1, 1.16 - i * 0.01, s * 0.25), 0.012, 4);
                  ball(t, x - 0.14, 1.14 - i * 0.01, s * 0.25, 0.05, 0.6, 7, 4);
                }
              for (let i = 0; i < 3; i++)
                rod(t, v(-0.38, 1.18, (i - 1) * 0.05), v(-0.6, 1.28 - i * 0.05, (i - 1) * 0.1), 0.014, 4);
            },
            shiny,
          );
        }),
    );
    m.solidRound(0.04, 0, 0.26, 1.5);
  },
});

/** Three colours of lamp, all out of the same junction. */
export const signal = piece({
  id: 'in_i203_3_signal',
  name: 'Standard lamp, was a crossing',
  shelf: 'lights',
  zero: 'middle',
  params: { n: count('Lamps', 3, 1, 3) },
  build(o, m) {
    m.part(
      'coal',
      (t) => {
        drum(t, 0, 0, 0, 0.1, 0.24, 12, 0.02);
        rod(t, v(0, 0.05, 0), v(0, 1.3, 0), 0.05, 7);
        soft(t, -0.19, 0.19, 1.25, 1.35 + o.n * 0.32, -0.12, 0.14, 0.05);
      },
      satin,
    );
    const cs = ['neongreen', 'flame', 'poppy'];
    m.toy(
      {
        name: 'standard lamp',
        dusk: true,
        sound: 'click',
        says: [
          'Red’s for telly. Amber’s for reading. Green’s for bed.',
          'You have to wait for it to change to turn a page.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++)
          m.part(cs[i]!, (t) => plate(t, 0, 1.46 + i * 0.32, -0.12, 0.115, 0.03, 14), {
            glow: 1,
            casts: false,
          });
        m.lamp([0, 1.7, -0.5], 'flame', 1.5, 3.8);
      },
    );
    m.solidRound(0, 0, 0.24, 1.5);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I203-3',
  name: 'Scrap works',
  w: 13.4,
  d: 8.4,
  h: 3.9,
  floor: 'concrete',
  paper: 'half',
  paint: {
    wall: 'mist',
    wall2: 'teal',
    trim: 'slime',
    floor: 'slate',
    floor2: 'steel',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'I came in on a bus. I’m going home on a cube.',
    'One man’s rubbish is another man’s sofa.',
    'Mind the kettle. It’s the King’s.',
    'It was like that when we squashed it.',
    'We don’t throw anything away. Look at Keith.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.4, w: 1.7, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 4.6, w: 2.2, h: 1.4, up: 1.75, bars: 'grid' },
    { kind: 'window', wall: 'back', along: -4.2, w: 2.2, h: 1.4, up: 1.75, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -0.4, w: 2.2, h: 1.4, up: 1.75, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4.2, w: 1.8, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4.4, w: 1.8, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i203_3_muncher', at: [1.6, 0, 2.5] },
    { p: 'in_i203_3_jeweller', at: [-4.7, 0, 1.6], deg: -26 },
    { p: 'in_i203_3_king', at: [4.6, 0, -0.6], deg: 28 },
    { p: 'in_i203_3_sofa', at: [-1.8, 0, -0.5], deg: -14 },
    { p: 'in_i203_3_signal', at: [-0.2, 0, -0.1], deg: -6 },
    { p: 'in_i203_3_crane', at: [2.5, 0, -2.0], o: { h: 3.9, drop: 1.9 } },
    { p: 'in_i203_3_flamingo', at: [-5.0, 0, -1.4], deg: 6 },
    { p: 'in_w2_lunch', at: [-2.7, 0, -3.1], deg: -16, o: { skin: 'two' } },
    { p: 'in_w2_lamp', at: [4.6, 0, -1.9], o: { drop: 0.9, skin: 'slime' } },
    { p: 'in_w2_lamp', at: [-4.2, 0, -0.8], o: { drop: 0.9, skin: 'slime' } },
    { p: 'in_doormat', at: [-0.4, 0, -3.85], o: { w: 1.4 } },
  ],
};
export default room;

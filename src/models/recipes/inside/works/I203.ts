import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, drum, facing, pipe, sin, soft, v, type V3 } from '../../../../inside/shapes';
import {
  bod,
  bx,
  eyes,
  facing2,
  flatCap,
  HAIRS,
  matt,
  mouse,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  TAU,
} from './_works-two';

/** The shipyard: half of her is a ship and half of her is still ribs, and the mice have already found their cabins. */

/** Her lines: how far out she is at `u` (0 stern, 1 bow) and `k` (0 keel, 1 deck), and how high there. */
function hull(l: number, u: number, k: number, s: number): V3 {
  const full = Math.sqrt(
    Math.max(0, 1 - Math.abs((u - 0.42) / 0.6) * Math.abs((u - 0.42) / 0.6) * Math.abs((u - 0.42) / 0.6)),
  );
  const up = Math.max(0, (u - 0.62) / 0.38);
  const out = 1.35 * full * (0.08 + 0.92 * Math.sqrt(sin(Math.min(1, k * 1.25) * 1.5708))) * (1 + k * 0.08);
  const rake = up * up * k * 0.95;
  return v(
    (u - 0.5) * l + rake,
    0.95 + up * up * 0.5 * (1 - k) + k * (2.35 + up * up * 0.7),
    s * Math.max(0.03, out),
  );
}

/** Her, on the blocks: tomato below, white between, teal above; ribs from the middle back. */
export const ship = piece({
  id: 'in_i203_ship',
  name: 'Ship, half of her',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 9.4, 6, 12, 0.2), low: skin('tomato', 'Below'), top: skin('teal', 'Above') },
  build(o, m) {
    const from = 0.46;
    const nu = 12;
    const bands: [string, number, number][] = [
      [o.low, 0, 0.5],
      ['white', 0.5, 0.58],
      [o.top, 0.58, 1],
    ];
    for (const [c, a, b] of bands)
      m.part(
        c,
        (t) => {
          const nk = b - a > 0.2 ? 4 : 1;
          for (const s of SIDES)
            for (let i = 0; i < nu; i++)
              for (let j = 0; j < nk; j++) {
                const [u0, u1] = [from + ((1 - from) * i) / nu, from + ((1 - from) * (i + 1)) / nu];
                const [k0, k1] = [a + ((b - a) * j) / nk, a + ((b - a) * (j + 1)) / nk];
                const q = [
                  hull(o.l, u0, k0, s),
                  hull(o.l, u1, k0, s),
                  hull(o.l, u1, k1, s),
                  hull(o.l, u0, k1, s),
                ];
                facing(t, [q[0]!, q[1]!, q[2]!], [u0 > 0.8 ? 0.5 : 0, k0 < 0.3 ? -0.5 : 0, s]);
                facing(t, [q[0]!, q[2]!, q[3]!], [u0 > 0.8 ? 0.5 : 0, k0 < 0.3 ? -0.5 : 0, s]);
              }
        },
        { gloss: 0.8, crease: 50 },
      );
    // The edge of what is done, the deck, the rail.
    m.part(
      'honey',
      (t) => {
        for (let i = 0; i < nu; i++) {
          const [u0, u1] = [from + ((1 - from) * i) / nu, from + ((1 - from) * (i + 1)) / nu];
          facing(
            t,
            [
              hull(o.l, u0, 0.94, 1),
              hull(o.l, u1, 0.94, 1),
              hull(o.l, u1, 0.94, -1),
              hull(o.l, u0, 0.94, -1),
            ],
            [0, 1, 0],
          );
        }
      },
      satin,
    );
    m.part(
      'white',
      (t) => {
        for (const s of SIDES)
          pipe(
            t,
            Array.from({ length: 11 }, (_, i) => hull(o.l, from + ((1 - from) * i) / 10, 1, s)),
            0.055,
            6,
          );
      },
      shiny,
    );
    // Ribs, keel, and the long planks waiting.
    m.part(
      'larch',
      (t) => {
        for (let i = 0; i < 6; i++) {
          const u = 0.06 + i * 0.075;
          const rib = [
            ...Array.from({ length: 7 }, (_, k) => hull(o.l, u, 1 - k / 6, 1)),
            ...Array.from({ length: 7 }, (_, k) => hull(o.l, u, k / 6, -1)),
          ];
          pipe(t, rib, 0.075, 6);
        }
        for (const s of SIDES)
          for (const k of [0.34, 0.72, 1])
            pipe(
              t,
              Array.from({ length: 6 }, (_, i) => hull(o.l, 0.04 + i * 0.09, k, s)),
              0.045,
              5,
            );
        soft(t, -o.l * 0.47, o.l * 0.34, 0.8, 1.02, -0.09, 0.09, 0.02);
      },
      satin,
    );
    // The blocks, and shores to hold her.
    m.part(
      'oak',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const x = -o.l * 0.42 + i * o.l * 0.19;
          for (let j = 0; j < 3; j++)
            bx(t, x, j * 0.27, 0, j % 2 ? 0.34 : 0.42, 0.26, j % 2 ? 0.62 : 0.8, 0.02);
        }
        for (const s of SIDES)
          for (const x of [-0.32, 0.02, 0.24])
            rod(t, v(x * o.l, 1.95, s * 1.2), v(x * o.l, 0, s * 1.75), 0.06, 6);
      },
      satin,
    );
    m.solid(-o.l * 0.46, o.l * 0.42, -0.5, 0.5, 1);
    for (const x of [-0.32, 0.02, 0.24]) m.solidRound(x * o.l, -1.7, 0.12, 1.6);
    // Portholes, with somebody in already; an eye on the bow, because she likes to see.
    m.part(
      'brass',
      (t) => {
        for (const u of [0.54, 0.64, 0.74])
          for (const s of SIDES) {
            const c = hull(o.l, u, 0.78, s);
            pipe(
              t,
              Array.from({ length: 13 }, (_, i) =>
                v(c[0] + cos((i / 12) * TAU) * 0.17, c[1] + sin((i / 12) * TAU) * 0.17, c[2] + s * 0.03),
              ),
              0.035,
              5,
            );
          }
      },
      shiny,
    );
    m.part(
      'bulb',
      (t) => {
        for (const u of [0.54, 0.64, 0.74])
          for (const s of SIDES) {
            const c = hull(o.l, u, 0.78, s);
            facing(
              t,
              Array.from({ length: 12 }, (_, i) =>
                v(c[0] + cos((i / 12) * TAU) * 0.16, c[1] + sin((i / 12) * TAU) * 0.16, c[2] + s * 0.04),
              ),
              [0, 0, s],
            );
          }
      },
      { glow: 0.9, casts: false },
    );
    const e = hull(o.l, 0.9, 0.76, -1);
    m.at({ at: [e[0], e[1], e[2]], deg: -34 }, () => {
      m.part('snow', (t) => plate(t, 0, 0, 0.02, 0.26, 0.06, 18), shiny);
      m.part('ink', (t) => plate(t, 0.06, 0.01, -0.03, 0.14, 0.03, 14), shiny);
      m.part('snow', (t) => plate(t, 0.02, 0.07, -0.06, 0.045, 0.01, 8), { gloss: 1 });
    });
    m.lamp([0.2 * o.l, 2.4, -1.9], 'bulb', 1.5, 4);
  },
});

/** Third bottle. She won't have it. */
export const bottle = piece({
  id: 'in_i203_bottle',
  name: 'Bottle on a ribbon',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How long', 2.6, 1, 4, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'bottle',
        kind: 'once',
        secs: 5,
        sound: 'boing',
        says: [
          'I name this ship — (boing) — I name this SHIP — (boing).',
          'It’s plastic. It’s lemonade. It’s safer.',
          'She’s not launching till somebody says please.',
          'Duck! …Duck again.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.42, every: 1.25 }, () => {
          m.part(
            'tomato',
            (t) => {
              rod(t, v(0, 0, 0), v(0, -o.drop + 0.3, 0), 0.018, 4);
              for (const s of SIDES) ball(t, s * 0.12, -o.drop + 0.28, 0, 0.11, 0.65, 8, 4);
            },
            satin,
          );
          m.part(
            'leaf',
            (t) =>
              pipe(
                t,
                [
                  v(0, -o.drop - 0.5, 0),
                  v(0, -o.drop - 0.12, 0),
                  v(0, -o.drop + 0.02, 0),
                  v(0, -o.drop + 0.24, 0),
                ],
                [0.15, 0.155, 0.06, 0.05],
                12,
              ),
            shiny,
          );
          m.part(
            'gold',
            (t) => {
              pipe(t, [v(0, -o.drop + 0.12, 0), v(0, -o.drop + 0.28, 0)], 0.063, 10);
              pipe(t, [v(0, -o.drop - 0.42, 0), v(0, -o.drop - 0.2, 0)], 0.161, 12);
            },
            shiny,
          );
        }),
    );
  },
});

/** Two by two, with one case between them. They have the cabin with the balcony. */
export const mice = piece({
  id: 'in_i203_mice',
  name: 'Mice going aboard',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {
    l: size('Gangplank', 3.0, 1.5, 5, 0.1),
    up: size('How high', 1.95, 0.5, 3, 0.05),
    n: count('Pairs', 3, 1, 5),
  },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        facing2(t, [
          v(-0.32, 0.03, -o.l / 2),
          v(0.32, 0.03, -o.l / 2),
          v(0.32, o.up, o.l / 2),
          v(-0.32, o.up, o.l / 2),
        ]);
        facing2(t, [
          v(-0.32, -0.03, -o.l / 2),
          v(0.32, -0.03, -o.l / 2),
          v(0.32, o.up - 0.08, o.l / 2),
          v(-0.32, o.up - 0.08, o.l / 2),
        ]);
        for (const s of SIDES)
          facing2(t, [
            v(s * 0.32, -0.03, -o.l / 2),
            v(s * 0.32, 0.03, -o.l / 2),
            v(s * 0.32, o.up, o.l / 2),
            v(s * 0.32, o.up - 0.08, o.l / 2),
          ]);
        for (let i = 0; i < 9; i++) {
          const k = (i + 0.5) / 9;
          slab(t, 0, o.up * k + 0.01, -o.l / 2 + o.l * k, 0.6, 0.03, 0.05);
        }
      },
      satin,
    );
    m.part(
      'straw',
      (t) => {
        for (const s of SIDES)
          pipe(
            t,
            bend(
              [s * 0.34, 0.6, -o.l / 2 + 0.1],
              [s * 0.34, o.up * 0.5 + 0.25, 0],
              [s * 0.34, o.up + 0.55, o.l / 2],
              6,
            ),
            0.022,
            5,
          );
      },
      matt,
    );
    m.part(
      'tomato',
      (t) => {
        for (const s of SIDES)
          for (const k of [0.04, 0.5, 0.98])
            rod(
              t,
              v(s * 0.34, o.up * k, -o.l / 2 + o.l * k),
              v(s * 0.34, o.up * k + 0.56, -o.l / 2 + o.l * k),
              0.026,
              5,
            );
      },
      satin,
    );
    m.solid(-0.4, 0.4, -o.l / 2 + 0.3, o.l / 2, 1.4);
    m.toy(
      {
        name: 'mice going aboard',
        on: true,
        sound: 'squeak',
        says: [
          '“Have you got the tickets?” “I ATE the tickets.”',
          'Mr and Mrs Mouse. Mr and Mrs Mouse. Mr and Mrs…',
          '“Is there cheese?” “It’s a CRUISE, Brian.”',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++)
          m.move({ k: 'ride', way: [0, o.up, o.l], every: 15, phase: i / o.n }, () =>
            m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.45, phase: i * 0.3 }, () => {
              for (const s of SIDES)
                m.at({ at: [s * 0.15, 0.04, -o.l / 2 - 0.1], deg: 180 }, () =>
                  mouse(m, s > 0 ? 'mist' : 'sand', 1.55),
                );
              m.part(
                (['tomato', 'lagoon', 'sunflower', 'plum', 'coral'] as const)[i]!,
                (t) => bx(t, 0, 0.06, -o.l / 2 - 0.12, 0.1, 0.13, 0.2, 0.02),
                satin,
              );
            }),
          );
      },
    );
  },
});

/** Eight arms, eight hammers, paid by the hour. */
export const riveter = piece({
  id: 'in_i203_octopus',
  name: 'Riveter',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('plum') },
  build(o, m) {
    m.solidRound(0, 0, 0.6, 1.6);
    m.toy(
      {
        name: 'riveter',
        kind: 'once',
        secs: 3.4,
        sound: 'drum',
        says: [
          'He does the work of four. He’s paid the work of two. He’s cross about it.',
          'Best riveter in the yard. Nightmare to shake hands with.',
          'He’s got a hammer for every day, and one for Christmas.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.42 }, () => {
          m.part(
            o.skin,
            (t) => {
              pipe(
                t,
                [v(0, 0.24, 0), v(0, 0.55, 0), v(0, 0.95, 0.03), v(0, 1.3, 0.1), v(0, 1.5, 0.14)],
                [0.36, 0.3, 0.42, 0.36, 0.16],
                16,
              );
            },
            { gloss: 0.7 },
          );
          eyes(m, 0, 0.98, -0.36, 0.28, 0.15);
          m.part('ink', (t) =>
            pipe(t, bend([-0.13, 0.74, -0.33], [0, 0.68, -0.36], [0.13, 0.74, -0.33], 4), 0.018, 4),
          );
          m.at({ at: [0, 1.32, 0.08], lean: -12, scale: 1.35 }, () => flatCap(m, 'navy', 0.24, 0.06));
        });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + TAU / 16;
          const up = i % 2 === 0;
          const [c, s] = [cos(a), sin(a)];
          const make = () => {
            m.part(
              o.skin,
              (t) =>
                pipe(
                  t,
                  up
                    ? bend(
                        [c * 0.22, 0.42, s * 0.22],
                        [c * 0.85, 0.3, s * 0.85],
                        [c * 0.72, 0.95, s * 0.72],
                        6,
                      )
                    : [
                        ...bend(
                          [c * 0.22, 0.28, s * 0.22],
                          [c * 0.6, 0.12, s * 0.6],
                          [c * 0.92, 0.07, s * 0.92],
                          5,
                        ),
                        v(c * 1.0, 0.16, s * 1.0),
                      ],
                  up
                    ? [0.13, 0.12, 0.11, 0.1, 0.085, 0.07, 0.06]
                    : [0.15, 0.13, 0.11, 0.09, 0.07, 0.05, 0.03],
                  8,
                ),
              { gloss: 0.7 },
            );
            if (up) {
              m.part('larch', (t) =>
                rod(t, v(c * 0.72, 0.84, s * 0.72), v(c * 0.78, 1.28, s * 0.78), 0.022, 5),
              );
              m.part(
                'chrome',
                (t) => pipe(t, [v(c * 0.64, 1.26, s * 0.64), v(c * 0.96, 1.26, s * 0.96)], 0.065, 8),
                shiny,
              );
            }
          };
          if (up)
            m.move(
              {
                k: 'swing',
                axis: [s, 0, -c],
                at: [c * 0.3, 0.45, s * 0.3],
                by: 0.35,
                every: 0.42,
                phase: i * 0.11,
              },
              make,
            );
          else make();
        }
      },
    );
  },
});

/** He was asked to do the waterline. */
export const painter = piece({
  id: 'in_i203_painter',
  name: 'Painter on a cradle',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 3.05, 1, 4, 0.05), skin: skin('sunflower') },
  build(o, m) {
    const y = -o.drop;
    m.toy(
      {
        name: 'painter',
        kind: 'once',
        secs: 4,
        sound: 'swish',
        says: [
          'Waterline. Water — line. There. She’s smiling.',
          'Down a bit, Dave. DAVE. Not — up a bit, Dave.',
          'It’s two coats. One’s mine.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.3, 0], every: 4 }, () =>
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.03, every: 3 },
            () => {
              m.part(
                'straw',
                (t) => {
                  for (const s of SIDES) rod(t, v(s * 0.72, y, 0), v(s * 0.72, 0, 0), 0.018, 4);
                },
                { casts: false },
              );
              m.part('larch', (t) => soft(t, -0.9, 0.9, y - 0.08, y, -0.24, 0.24, 0.02), satin);
              m.at({ at: [0.1, y, 0], deg: 176 }, () =>
                bod(m, {
                  shirt: 'white',
                  skin: SKINTONES[1],
                  hair: HAIRS[1],
                  cut: 'short',
                  wear: 'overalls',
                  left: [112, 8],
                  right: [20, 6],
                  waves: { arm: 'left', by: 0.35, every: 0.8, side: true },
                  head: () => flatCap(m, 'snow'),
                  holds: {
                    left: () => {
                      m.part('larch', (t) => rod(t, v(0, 0.02, 0), v(0, -0.28, 0), 0.02, 5));
                      m.part('tomato', (t) => bx(t, 0, -0.42, 0, 0.15, 0.15, 0.05, 0.02), satin);
                    },
                  },
                }),
              );
              m.part('steel', (t) => drum(t, -0.62, 0, y, y + 0.26, 0.14, 12, 0.01, 0.16), shiny);
              m.part(
                'tomato',
                (t) => {
                  drum(t, -0.62, 0, y + 0.2, y + 0.27, 0.15, 12, 0.01);
                  pipe(
                    t,
                    [v(-0.76, y + 0.24, -0.06), v(-0.78, y + 0.1, -0.07), v(-0.78, y - 0.04, -0.07)],
                    [0.03, 0.03, 0.045],
                    5,
                  );
                },
                shiny,
              );
            },
            false,
          ),
        ),
    );
  },
});

/** Give it a push. Hold on to your hat first. */
export const propeller = piece({
  id: 'in_i203_propeller',
  name: 'Propeller',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.95, 0.5, 1.4, 0.05) },
  build(o, m) {
    const y = o.r + 0.25;
    m.part(
      'oak',
      (t) => {
        for (const s of SIDES)
          facing2(t, [
            v(-0.5, 0, 0.12 + s * 0.12),
            v(0.5, 0, 0.12 + s * 0.12),
            v(0.12, y + 0.1, 0.12 + s * 0.12),
            v(-0.12, y + 0.1, 0.12 + s * 0.12),
          ]);
        soft(t, -0.62, 0.62, 0, 0.12, -0.3, 0.42, 0.02);
      },
      satin,
    );
    m.solid(-0.62, 0.62, -0.3, 0.42, 1.6);
    m.place([0.3, 0, -1.15], 'work', 'work', 180);
    m.toy(
      {
        name: 'propeller',
        kind: 'once',
        secs: 3,
        sound: 'whirr',
        says: [
          'Anyone seen my hat? Or Kevin?',
          'It’s the shop’s fan, in summer.',
          'That’s forwards. That’s backwards. That’s Tuesday’s post.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, y, 0], rate: 0.8 }, () => {
          m.part(
            'brass',
            (t) => {
              pipe(t, [v(0, y, 0.1), v(0, y, -0.1), v(0, y, -0.34)], [0.2, 0.2, 0.06], 14);
              for (let i = 0; i < 4; i++) {
                const a = (i / 4) * TAU + 0.4;
                const blade = (f: number, w: number, tw: number) => {
                  const [c, s] = [cos(a + w), sin(a + w)];
                  return v(c * f * o.r, y + s * f * o.r, tw);
                };
                const q = [
                  blade(0.16, -0.5, -0.05),
                  blade(0.6, -0.36, -0.14),
                  blade(0.95, -0.2, -0.12),
                  blade(1.0, 0.06, -0.04),
                  blade(0.86, 0.32, 0.03),
                  blade(0.45, 0.42, 0.05),
                  blade(0.16, 0.5, 0.05),
                ];
                const mid = blade(0.55, 0, -0.06);
                q.forEach((p0, k) => k + 1 < q.length && facing2(t, [mid, p0, q[k + 1]!]));
              }
            },
            { gloss: 1, crease: 30 },
          );
        }),
    );
  },
});

/** She has come to see how big she will be. */
export const tug = piece({
  id: 'in_i203_tug',
  name: 'Little tug',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('lagoon') },
  build(o, m) {
    m.solid(-0.42, 0.42, -0.85, 0.75, 1.2);
    m.place([-0.95, 0, -0.5], 'watch', 'stand', -70);
    m.toy(
      {
        name: 'little tug',
        kind: 'once',
        secs: 2.6,
        sound: 'horn',
        says: [
          '“Will I be THAT big?” Finish your oil.',
          'Toot! (She’s been practising.)',
          '“Is that my mum?” It’s a cousin, love.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.2, 0], by: 0.09, every: 0.9 }, () => {
          const ring = (y: number, w: number, a: number, b: number) => [
            v(0, y, a),
            v(w * 0.75, y, a + 0.3),
            v(w, y, 0),
            v(w * 0.85, y, b - 0.08),
            v(w * 0.6, y, b),
            v(-w * 0.6, y, b),
            v(-w * 0.85, y, b - 0.08),
            v(-w, y, 0),
            v(-w * 0.75, y, a + 0.3),
          ];
          const rows = [
            ring(0.22, 0.24, -0.55, 0.52),
            ring(0.42, 0.4, -0.76, 0.66),
            ring(0.52, 0.42, -0.82, 0.68),
            ring(0.74, 0.44, -0.92, 0.7),
          ];
          const out = (i: number): V3 => {
            const [a, b] = [rows[3]![i]!, rows[3]![(i + 1) % 9]!];
            return v(a[0] + b[0], 0, a[2] + b[2]);
          };
          (['tomato', 'white', o.skin] as const).forEach((c, j) =>
            m.part(
              c,
              (t) => {
                for (let i = 0; i < 9; i++)
                  facing(
                    t,
                    [rows[j]![i]!, rows[j]![(i + 1) % 9]!, rows[j + 1]![(i + 1) % 9]!, rows[j + 1]![i]!],
                    out(i),
                  );
              },
              { gloss: 0.8, crease: 40 },
            ),
          );
          m.part('honey', (t) => facing(t, ring(0.7, 0.42, -0.88, 0.68), [0, 1, 0]), satin);
          m.part(
            'ink',
            (t) => {
              const q = rows[3]!;
              q.forEach((a, i) => {
                const b = q[(i + 1) % 9]!;
                rod(t, a, b, 0.05, 6);
              });
            },
            matt,
          );
          m.part('white', (t) => soft(t, -0.27, 0.27, 0.7, 1.18, -0.28, 0.32, 0.05), shiny);
          m.part(
            'tomato',
            (t) => {
              soft(t, -0.33, 0.33, 1.16, 1.24, -0.36, 0.38, 0.03);
              drum(t, 0, 0.14, 1.22, 1.62, 0.13, 12, 0.02);
            },
            shiny,
          );
          m.part('ink', (t) => drum(t, 0, 0.14, 1.52, 1.64, 0.14, 12, 0.01), matt);
          eyes(m, 0, 0.98, -0.29, 0.22, 0.12);
          m.part('ink', (t) =>
            pipe(t, bend([-0.13, 0.62, -0.83], [0, 0.55, -0.93], [0.13, 0.62, -0.83], 4), 0.018, 4),
          );
          m.move({ k: 'ride', way: [0.1, 0.7, 0], every: 1.3, phase: 0 }, () =>
            m.move({ k: 'flicker', at: [0, 1.75, 0.14], by: 0, rate: 0.01, rise: 0 }, () =>
              m.part(
                'snow',
                (t) => {
                  ball(t, 0, 1.76, 0.14, 0.13, 0.9, 8, 5);
                  ball(t, 0.12, 1.88, 0.14, 0.09, 0.9, 7, 4);
                },
                { gloss: 0, casts: false },
              ),
            ),
          );
        }),
    );
    // Her trolley.
    m.part(
      'steel',
      (t) => {
        soft(t, -0.34, 0.34, 0.12, 0.2, -0.5, 0.5, 0.02);
      },
      satin,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of SIDES)
          for (const z of [-0.38, 0.38]) pipe(t, [v(s * 0.34, 0.1, z), v(s * 0.42, 0.1, z)], 0.1, 10);
      },
      matt,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I203',
  name: 'Shipyard',
  w: 14,
  d: 8.6,
  h: 4.4,
  floor: 'boards',
  paper: 'half',
  paint: {
    wall: 'periwinkle',
    wall2: 'ivory',
    trim: 'teal',
    floor: 'larch',
    floor2: 'honey',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'She’s ready! Front half!',
    'We build them in here. The door? …Oh.',
    'She floats lovely. In my head.',
    'Port’s left. Lunch is right.',
    'I’ve painted the bottom. I’ll never get thanked.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 0, w: 5, h: 1.8, up: 2.1, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 0.6, w: 2.4, h: 1.7, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4.4, w: 1.9, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4.4, w: 1.9, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i203_ship', at: [-0.6, 0, 2.1], o: { l: 9.4 } },
    { p: 'in_i203_bottle', at: [5.6, 0, 1.7], o: { drop: 1.9 } },
    { p: 'in_i203_painter', at: [3.0, 0, 0.35], deg: -14, o: { drop: 2.95 } },
    { p: 'in_i203_mice', at: [0.35, 0, -0.6], o: { l: 2.9, up: 2.2 } },
    { p: 'in_i203_octopus', at: [-2.0, 0, -1.2], deg: 10 },
    { p: 'in_i203_propeller', at: [-4.6, 0, -0.7], deg: -30 },
    { p: 'in_i203_tug', at: [2.6, 0, -1.9], deg: 30 },
    { p: 'in_pallet', at: [5.6, 0, -1.2], deg: 74, o: { n: 4, of: 'none' } },
    { p: 'in_w2_lunch', at: [-5.7, 0, -3.1], deg: -16, o: { skin: 'two' } },
    { p: 'in_w2_lamp', at: [-3.2, 0, -1.4], o: { drop: 1.4, skin: 'teal' } },
    { p: 'in_w2_lamp', at: [2.2, 0, -2.2], o: { drop: 1.4, skin: 'teal' } },
    { p: 'in_doormat', at: [0, 0, -3.95], o: { w: 1.4 } },
  ],
};
export default room;

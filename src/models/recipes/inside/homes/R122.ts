import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type Tris,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  rod,
  laidOut,
  mat,
  blot,
  lamp,
  eyes,
  vine,
  flower,
  block,
  sheet,
} from './_terraces';

/** A sofa, grown from two cuttings and a great deal of patience. It wants a haircut in June. */
export const hedgeSofa = piece({
  id: 'in_r122_sofa',
  name: 'Hedge sofa',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.3, 1.4, 3.4, 0.1), skin: skin('leaf') },
  build(o, m) {
    const w = o.w / 2;
    m.solid(-w, w, -0.45, 0.45, 1);
    const box1 = (t: Tris, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
      soft(t, x0, x1, y0, y1, z0, z1, 0.07);
    m.part(
      o.skin,
      (t) => {
        box1(t, -w, w, 0.04, 0.42, -0.42, 0.42);
        box1(t, -w, w, 0.3, 1.02, 0.14, 0.45);
        for (const s of [-1, 1]) {
          box1(t, s > 0 ? w - 0.28 : -w, s > 0 ? w : -w + 0.28, 0.1, 0.72, -0.44, 0.42);
          ball(t, s * (w - 0.14), 0.86, -0.28, 0.18, 1, 9, 6);
        }
      },
      { gloss: 0, crease: 20 },
    );
    // Leaves, for as far as anybody will count them.
    for (const [c, k] of [
      [`${o.skin}+`, 0],
      ['meadow', 1],
      [`${o.skin}-`, 2],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = k; i < 54; i += 3) {
            const x = -w + 0.06 + ((i * 0.618) % 1) * (o.w - 0.12);
            const f = i % 4;
            const [y, z] =
              f === 0
                ? [0.12 + ((i * 0.37) % 0.24), -0.43]
                : f === 1
                  ? [0.52 + ((i * 0.29) % 0.44), 0.13]
                  : f === 2
                    ? [1.03, 0.2 + ((i * 0.41) % 0.2)]
                    : [0.43, -0.36 + ((i * 0.31) % 0.4)];
            const s = 0.05;
            if (f === 0 || f === 1)
              facing(
                t,
                [
                  v(x - s, y, z - 0.012),
                  v(x, y - s * 0.6, z - 0.02),
                  v(x + s, y, z - 0.012),
                  v(x, y + s * 0.6, z - 0.02),
                ],
                [0, 0, -1],
              );
            else
              facing(
                t,
                [v(x - s, y, z), v(x, y + 0.012, z + s * 0.6), v(x + s, y, z), v(x, y + 0.012, z - s * 0.6)],
                [0, 1, 0],
              );
          }
        },
        flat,
      );
    m.part(
      'flamingo',
      (t) => {
        for (const [x, y, z] of [
          [-w + 0.1, 0.74, -0.44],
          [w - 0.4, 1.05, 0.28],
          [0.1, 1.05, 0.34],
          [-0.4, 0.2, -0.45],
        ] as const)
          board(t, flower(5, 0.055, x, y), z - 0.015, 0.02);
      },
      satin,
    );
    m.part(
      'cream2',
      (t) => {
        m.at({}, () => undefined);
        soft(t, -0.62, -0.26, 0.42, 0.74, -0.02, 0.12, 0.05);
      },
      matt,
    );
    m.part('coral', (t) => soft(t, 0.24, 0.6, 0.42, 0.72, -0.04, 0.1, 0.05), matt);
    for (const x of [-0.5, 0.5]) m.place([x, 0.42, -0.16], 'rest', 'sit');
    // The postman went in for a shortcut. On Tuesday.
    m.toy(
      {
        name: 'hand in the hedge',
        kind: 'once',
        secs: 2.8,
        sound: 'scratch',
        says: [
          '“Parcel. …And could somebody ring my wife?”',
          '“I’ll need a signature. And a sandwich.”',
          'That’s the postman. He took the short cut on Tuesday.',
          '“It’s quite nice in here, actually.”',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.3, 0], time: 0.35 }, () =>
          m.at({ at: [0.02, 0.88, 0.3] }, () => {
            m.part(
              'navy',
              (t) => {
                drum(t, 0, 0, 0.1, 0.22, 0.145, 13, 0.03);
                soft(t, -0.1, 0.1, 0.09, 0.115, -0.22, -0.06, 0.01);
              },
              satin,
            );
            m.part('tomato', (t) => lathe(t, [p(0.148, 0.12), p(0.148, 0.155)], 13), matt);
            m.part('shell', (t) => ball(t, 0, 0.02, 0, 0.135, 0.95, 11, 6), satin);
            eyes(m, 0, 0.04, -0.12, 0.05, 0.03);
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0.24, -0.1, 0], by: 0.25, every: 0.5 }, () => {
              m.part(
                'navy',
                (t) => pipe(t, [v(0.22, -0.14, 0), v(0.28, 0.12, -0.02)], [0.055, 0.045], 7),
                matt,
              );
              m.part('shell', (t) => ball(t, 0.285, 0.17, -0.02, 0.05, 1, 8, 5), satin);
              m.part(
                'snow',
                (t) => board(t, [p(0.2, 0.17), p(0.46, 0.21), p(0.44, 0.37), p(0.18, 0.33)], -0.08, 0.016),
                flat,
              );
              m.part('tomato', (t) => board(t, round(7, 0.026, 0.4, 0.33), -0.09, 0.012), flat);
            });
          }),
        ),
    );
  },
});

/** A standard lamp that has been watered by mistake since the spring. */
export const tomatoes = piece({
  id: 'in_r122_lamp',
  name: 'Tomatoes up the standard lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.75, 1.2, 2.4, 0.05), skin: skin('butter', 'Shade') },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.24, h);
    m.part(
      'terracotta',
      (t) => lathe(t, [p(0, 0), p(0.2, 0), p(0.27, 0.26), p(0.29, 0.26), p(0.29, 0.34), p(0, 0.31)], 14),
      { gloss: 0.1 },
    );
    m.part('oak', (t) => rod(t, v(0, 0.3, 0), v(0, h - 0.16, 0), 0.024, 6), satin);
    m.part(
      'leaf',
      (t) => {
        pipe(
          t,
          Array.from({ length: 22 }, (_, i) => {
            const a = i * 0.62;
            const y = 0.3 + (i * (h - 0.4)) / 21;
            return v(cos(a) * 0.075, y, sin(a) * 0.075);
          }),
          0.017,
          5,
        );
        for (let i = 0; i < 11; i++) {
          const a = i * 1.1;
          const y = 0.45 + (i * (h - 0.6)) / 10;
          const [c, s] = [cos(a), sin(a)];
          sheet(t, [
            v(c * 0.08, y, s * 0.08),
            v(c * 0.2 - s * 0.08, y + 0.05, s * 0.2 + c * 0.08),
            v(c * 0.32, y + 0.02, s * 0.32),
            v(c * 0.2 + s * 0.08, y + 0.05, s * 0.2 - c * 0.08),
          ]);
        }
      },
      matt,
    );
    m.toy(
      {
        name: 'tomatoes',
        kind: 'once',
        secs: 1.4,
        sound: 'pop',
        says: [
          'Pop. Ripe. Watch out for the bulb.',
          'It’s been in the lamp all week, it’s practically soup.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, -0.03, 0], every: 0.35 }, () => {
          m.part(
            'tomato',
            (t) => {
              for (let i = 0; i < 8; i++) {
                const a = 3.6 + i * 0.75;
                const y = 0.55 + (i * (h - 0.85)) / 7;
                ball(t, cos(a) * 0.13, y, sin(a) * 0.13, 0.062, 0.92, 9, 5);
              }
            },
            shiny,
          );
          m.part(
            'leaf-',
            (t) => {
              for (let i = 0; i < 8; i++) {
                const a = 3.6 + i * 0.75;
                const y = 0.55 + (i * (h - 0.85)) / 7;
                ball(t, cos(a) * 0.13, y + 0.055, sin(a) * 0.13, 0.028, 0.5, 5, 3);
              }
            },
            flat,
          );
        }),
    );
    lamp(
      m,
      {
        name: 'standard lamp',
        at: [0, h - 0.18, -0.36],
        c: 'flame',
        power: 1.5,
        reach: 5,
        says: ['Click. They think it’s August.', 'Best tomatoes in the street. All at the top.'],
      },
      () =>
        m.part(o.skin, (t) => lathe(t, [p(0.27, h - 0.22), p(0.17, h + 0.08), p(0.16, h + 0.08)], 16), {
          glow: 0.65,
          casts: false,
        }),
    );
  },
});

/** It's behind the fern. It's always behind the fern. */
export const television = piece({
  id: 'in_r122_television',
  name: 'Television behind the fern',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('coral') },
  build(o, m) {
    m.solid(-0.62, 0.62, -0.88, 0, 1.1);
    m.part(
      'oak',
      (t) => {
        soft(t, -0.62, 0.62, 0.3, 0.38, -0.46, -0.04, 0.012);
        for (const x of [-0.54, 0.54])
          for (const z of [-0.4, -0.1]) rod(t, v(x, 0, z), v(x, 0.32, z), 0.025, 5);
      },
      satin,
    );
    m.toy(
      {
        name: 'television',
        sound: 'click',
        dusk: true,
        says: [
          'Found it! It’s a programme about ferns.',
          'It’s been on since we lost it.',
          '“And now, the weather, in here.”',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            soft(t, -0.5, 0.5, 0.38, 1.12, -0.42, -0.06, 0.07);
          },
          { gloss: 0.7 },
        );
        m.part(
          'slate',
          (t) => board(t, [p(-0.42, 0.48), p(0.24, 0.48), p(0.24, 1.03), p(-0.42, 1.03)], -0.432, 0.02, 0.01),
          { gloss: 1 },
        );
        m.part(
          'screen',
          (t) => board(t, [p(-0.4, 0.5), p(0.22, 0.5), p(0.22, 1.01), p(-0.4, 1.01)], -0.438, 0.01),
          { glow: 0.95, casts: false },
        );
        m.part(
          'neongreen',
          (t) => {
            for (let i = 0; i < 5; i++) {
              const a = 0.5 + i * 0.53;
              board(
                t,
                [
                  p(-0.1, 0.56),
                  p(-0.1 + cos(a) * 0.13 - 0.02, 0.56 + sin(a) * 0.16),
                  p(-0.1 + cos(a) * 0.26, 0.56 + sin(a) * 0.34),
                  p(-0.1 + cos(a) * 0.13 + 0.03, 0.56 + sin(a) * 0.16),
                ],
                -0.446,
                0.008,
              );
            }
          },
          { glow: 0.9, casts: false },
        );
        m.lamp([0, 0.8, -0.9], 'screen', 0.7, 3);
        m.part(
          'brass',
          (t) => {
            for (const y of [0.92, 0.76]) {
              const q: Tris = [];
              board(q, round(9, 0.045, 0.36, y), -0.46, 0.04, 0.008);
              t.push(...q);
            }
            for (const s of [-1, 1]) {
              rod(t, v(0, 1.12, -0.22), v(s * 0.26, 1.5, -0.2), 0.011, 4);
              ball(t, s * 0.26, 1.51, -0.2, 0.026, 1, 6, 4);
            }
          },
          shiny,
        );
        // The fern, which leans over to look at whoever has found it.
        m.move({ k: 'open', axis: [0, 0, 1], at: [-0.42, 0, -0.66], by: 0.55, time: 0.4 }, () => {
          m.part(
            'lagoon',
            (t) => lathe(t, [p(0, 0), p(0.16, 0), p(0.22, 0.24), p(0.2, 0.24), p(0, 0.2)], 12, -0.34, -0.68),
            satin,
          );
          for (const [c, k] of [
            ['leaf', 0],
            ['meadow', 1],
          ] as const)
            m.part(
              c,
              (t) => {
                for (let i = k; i < 12; i += 2) {
                  const a = i * 0.55 + 0.2;
                  const [x, z] = [cos(a), sin(a) * 0.55];
                  const l = 0.72 + (i % 3) * 0.12;
                  const way = bend(
                    [-0.34, 0.22, -0.68],
                    [-0.34 + x * l * 0.35, 0.3 + l, -0.68 + z * l * 0.3],
                    [-0.34 + x * l * 0.85, 0.28 + l * 0.5, -0.68 + z * l * 0.8],
                    6,
                  );
                  pipe(t, way, [0.012, 0.012, 0.01, 0.009, 0.007, 0.005, 0.003], 3);
                  for (let j = 1; j < way.length; j++) {
                    const [q, r] = [way[j - 1]!, way[j]!];
                    const w2 = 0.13 * (1 - j / 8);
                    const [dx, dz] = [z * w2, -x * w2];
                    sheet(t, [q, v(r[0] + dx, r[1] - 0.05, r[2] + dz), r]);
                    sheet(t, [q, v(r[0] - dx, r[1] - 0.05, r[2] - dz), r]);
                  }
                }
              },
              { crease: 0, gloss: 0 },
            );
        });
      },
    );
  },
});

/** The tap broke in March. It was decided to keep it. */
export const waterfall = piece({
  id: 'in_r122_waterfall',
  name: 'Waterfall into the sink',
  shelf: 'kitchen',
  zero: 'back',
  solid: 'own',
  params: { h: size('Height', 2.3, 1.6, 3.2, 0.05), skin: skin('leaf') },
  build(o, m) {
    const h = o.h;
    m.solid(-0.85, 0.85, -0.64, 0, 0.9);
    m.part(
      'stone',
      (t) => {
        for (const [x, y, z, w1, h1, d] of [
          [-0.62, 0, -0.3, 0.44, 1.35, 0.56],
          [0.64, 0, -0.28, 0.4, 1.15, 0.52],
          [-0.4, 1.2, -0.2, 0.62, 0.62, 0.36],
          [0.42, 1.05, -0.2, 0.58, 0.7, 0.36],
          [0, 1.6, -0.18, 0.95, h - 1.6, 0.32],
          [-0.3, h - 0.34, -0.22, 0.5, 0.3, 0.4],
          [0.36, h - 0.42, -0.2, 0.44, 0.34, 0.36],
        ] as const)
          block(t, x, y, z, w1, h1, d, 0.07);
      },
      { gloss: 0.15, crease: 30 },
    );
    m.part(
      'stone-',
      (t) => {
        for (const [x, y, z, s] of [
          [-0.72, 1.36, -0.34, 0.2],
          [0.7, 1.16, -0.32, 0.22],
          [0.2, h - 0.12, -0.24, 0.24],
        ] as const)
          block(t, x, y, z, s * 1.6, s, s * 1.3, 0.04);
      },
      { gloss: 0.15, crease: 30 },
    );
    m.part('oak', (t) => soft(t, -0.44, 0.44, 0.0, 0.72, -0.6, -0.02, 0.02), satin);
    m.part(
      'snow',
      (t) => {
        soft(t, -0.5, 0.5, 0.7, 0.88, -0.66, 0, 0.05);
      },
      shiny,
    );
    m.part('pool', (t) => mat(t, -0.4, 0.4, -0.58, -0.32, 0.884), { gloss: 1, crease: 0, casts: false });
    m.toy(
      {
        name: 'waterfall',
        on: true,
        sound: 'water',
        says: [
          'Off. The fish would like it back on.',
          'On. It does the dishes, if you’re not in a hurry.',
          'There’s a trout in the teapot.',
        ],
      },
      () => {
        m.part(
          'aqua',
          (t) => {
            for (let i = 0; i < 4; i++) {
              const x = -0.16 + i * 0.107;
              pipe(
                t,
                [
                  v(x, h - 0.06, -0.3),
                  v(x * 1.05, h - 0.12, -0.43),
                  v(x * 1.15, 1.5, -0.45),
                  v(x * 1.3, 0.9, -0.46),
                ],
                [0.04, 0.055, 0.058, 0.066],
                6,
              );
            }
          },
          { gloss: 1, casts: false, glow: 0.08 },
        );
        for (let i = 0; i < 9; i++) {
          const x = -0.18 + (i % 3) * 0.17;
          m.move({ k: 'ride', way: [x * 0.25, -(h - 1.0), -0.02], every: 0.8, phase: i / 9 }, () =>
            m.part('snow', (t) => ball(t, x, h - 0.14, -0.5, 0.026, 3.4, 5, 4), { gloss: 1, casts: false }),
          );
        }
        for (let i = 0; i < 5; i++)
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.35 + i * 0.05, phase: i * 0.3 }, () =>
            m.part('snow', (t) => ball(t, -0.26 + i * 0.13, 0.89, -0.47, 0.07, 0.8, 7, 4), {
              gloss: 0.8,
              casts: false,
            }),
          );
      },
    );
    m.toy(
      {
        name: 'trout',
        kind: 'once',
        secs: 1.5,
        sound: 'splash',
        says: ['Hup!', 'Every evening, at bath time.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.62, 0], every: 1.5 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.28, 0.8, -0.5], by: 0.4, every: 0.5 }, () =>
            m.at({ at: [0.28, 0.72, -0.5], deg: 90, lean: -50 }, () => {
              m.part(
                'salmon',
                (t) => {
                  ball(t, 0, 0, 0, 0.075, 0.85, 8, 5);
                  pipe(t, [v(0, 0, -0.1), v(0, 0, 0.1), v(0, 0.01, 0.17)], [0.035, 0.05, 0.02], 7);
                  pipe(t, [v(0, 0.01, 0.16), v(0, 0.02, 0.25)], [0.02, 0.06], 5);
                },
                shiny,
              );
              eyes(m, 0, 0.02, -0.08, 0.035, 0.014);
            }),
          ),
        ),
    );
    m.part(
      o.skin,
      (t) => {
        for (const [x, y, z, r] of [
          [-0.66, 1.42, -0.42, 0.17],
          [0.7, 1.22, -0.44, 0.18],
          [-0.42, h - 0.02, -0.26, 0.2],
          [0.48, h - 0.06, -0.22, 0.17],
          [-0.84, 0.1, -0.5, 0.16],
        ] as const)
          ball(t, x, y, z, r, 0.75, 8, 4);
      },
      { gloss: 0, crease: 20 },
    );
    for (const [x, y, k] of [
      [-0.55, 1.2, 1],
      [0.6, 1.0, 2],
      [-0.3, h - 0.1, 3],
      [0.55, h - 0.15, 4],
    ] as const)
      vine(m, v(x, y, -0.5 + (k > 2 ? 0.1 : 0)), 0.6, 'meadow', -0.02, k);
  },
});

/** Everything overhead that isn't the ceiling. */
export const canopy = piece({
  id: 'in_r122_canopy',
  name: 'Leaves along the ceiling',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 4, 1, 10, 0.1), drop: size('How far they hang', 0.9, 0.2, 2, 0.05) },
  build(o, m) {
    const n = Math.round(o.w / 0.42);
    const w = o.w / 2;
    for (const [c, k] of [
      ['leaf', 0],
      ['meadow-', 1],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = k; i < n; i += 2)
            ball(t, -w + ((i + 0.5) * o.w) / n, -0.02 - ((i * 7) % 4) * 0.03, -0.14, 0.27, 0.62, 8, 4);
        },
        { gloss: 0, crease: 20 },
      );
    for (let i = 0; i < n; i++)
      vine(
        m,
        v(-w + ((i + 0.5) * o.w) / n, -0.1, -0.16),
        o.drop * (0.45 + ((i * 5) % 7) * 0.09),
        ['leaf', 'meadow', 'leaf+'][i % 3]!,
        -0.04,
        i,
      );
    m.part(
      'flamingo',
      (t) => {
        for (let i = 1; i < n; i += 3)
          board(t, flower(5, 0.085, -w + ((i + 0.5) * o.w) / n + 0.08, -0.16), -0.42, 0.02);
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        for (let i = 1; i < n; i += 3)
          ball(t, -w + ((i + 0.5) * o.w) / n + 0.08, -0.16, -0.43, 0.028, 1, 6, 3);
      },
      satin,
    );
  },
});

/** Lights in glass drops, hung where the birds can't reach. */
export const drops = piece({
  id: 'in_r122_drops',
  name: 'Glass drops with lights in',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 1, 0.4, 2.4, 0.05) },
  build(o, m) {
    const at = [
      [0, 0, 0],
      [0.24, -0.22, 0.1],
      [-0.2, -0.32, -0.08],
    ] as const;
    m.part(
      'oak',
      (t) => {
        for (const [x, y, z] of at) rod(t, v(x, 0, z), v(x, -o.drop + 0.36 + y, z), 0.008, 3);
      },
      flat,
    );
    lamp(
      m,
      {
        name: 'glass drops',
        at: [0, -o.drop - 0.3, -0.1],
        c: 'butter',
        power: 1.3,
        reach: 5,
        says: ['Plink. Fireflies. (They’re bulbs. Don’t tell them.)', 'One of them really is a firefly.'],
      },
      () =>
        m.part(
          'bulb',
          (t) => {
            for (const [x, y, z] of at) ball(t, x, -o.drop + y + 0.06, z, 0.055, 1.1, 8, 5);
          },
          lit,
        ),
    );
    m.part(
      'mintice',
      (t) => {
        for (const [x, y, z] of at)
          lathe(
            t,
            [
              p(0, -o.drop + y - 0.13),
              p(0.11, -o.drop + y - 0.06),
              p(0.13, -o.drop + y + 0.06),
              p(0.06, -o.drop + y + 0.28),
              p(0.03, -o.drop + y + 0.36),
              p(0, -o.drop + y + 0.36),
            ],
            11,
            x,
            z,
          );
      },
      { clear: true, casts: false, gloss: 1 },
    );
  },
});

/** Paving, with things coming up between. */
export const path = piece({
  id: 'in_r122_path',
  name: 'Stepping stones in the moss',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.5, 0.6, 3, 0.1) },
  build(o, m) {
    m.part('moss', (t) => laidOut(t, blot(o.r, 0, 0, 3, 28, 0.7), 0.009), flat);
    m.part('meadow', (t) => laidOut(t, blot(o.r * 0.8, 0.1, 0.02, 5, 26, 0.68), 0.0105), flat);
    m.part(
      'pebble',
      (t) => {
        for (const [x, z, r, s] of [
          [-0.62, 0.3, 0.2, 1],
          [-0.22, 0.02, 0.22, 2],
          [0.24, -0.12, 0.19, 3],
          [0.62, 0.12, 0.21, 4],
        ] as const)
          laidOut(t, blot(r * o.r * 0.9, x * o.r, z * o.r, s, 11), 0.013);
      },
      { ...flat, gloss: 0.2 },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 9; i++)
          laidOut(
            t,
            flower(5, 0.04, cos(i * 2.4) * o.r * (0.3 + (i % 3) * 0.2), sin(i * 2.4) * o.r * 0.5),
            0.016,
          );
      },
      flat,
    );
  },
});

/** The hanging gardens. It began with one fern, on the television, to brighten the place up. */
const room: RoomRecipe = {
  v: 1,
  id: 'R122',
  name: 'Hanging gardens',
  w: 9,
  d: 6,
  h: 3.5,
  yaw: -0.22,
  floor: 'boards',
  dim: 0.42,
  paint: { floor: 'larch', floor2: 'oak', wood: 'oak', trim: 'snow', wall: 'cream2' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.3, h: 2.3, c: 'oak' },
    { kind: 'window', wall: 'front', along: -2.4, w: 1.4, h: 1.6, up: 0.8 },
    { kind: 'window', wall: 'back', along: -0.45, w: 2.6, h: 1.7, up: 0.95, bars: 'middle' },
    { kind: 'window', wall: 'right', along: 0.45, w: 1.4, h: 1.5, up: 1.1, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r122_canopy', wall: ['back', 0, 3.3], o: { w: 8.6, drop: 0.95 } },
    { p: 'in_r122_canopy', wall: ['right', -0.1, 3.3], o: { w: 5.4, drop: 0.85 } },
    { p: 'in_r122_waterfall', wall: ['back', 2.35], o: { h: 2.35 } },
    { p: 'in_r122_sofa', at: [0, 0, 1.95], deg: -6 },
    { p: 'in_r122_path', at: [-0.1, 0, 0.35], o: { r: 1.5 } },
    { p: 'in_r122_television', wall: ['back', -2.3] },
    { p: 'in_r122_lamp', at: [-1.5, 0, 1.9] },
    { p: 'in_r122_lamp', at: [-4.05, 0, 1.75], o: { h: 1.6, skin: 'peach' } },
    { p: 'in_r122_drops', at: [-2.0, 0, -0.35], o: { drop: 0.9 } },
    { p: 'in_counter', wall: ['right', 0.55], o: { w: 2, skin: 'leaf', has: 'hob' } },
    { nook: 'table', at: [-2.0, 0, -1.35] },
    {
      p: 'in_bed',
      wall: ['left', 1.35],
      o: { w: 1.5, l: 1.9, quilt: 'leaf', pattern: 'dots', head: 'round', skin: 'oak' },
    },
    { nook: 'bed', wall: ['left', -0.85] },
    { p: 'in_plant', at: [4.1, 0, 2.6], o: { h: 1.5, kind: 3 } },
    { nook: 'fond', at: [1.75, 0, -1.9], deg: 55 },
    { p: 'in_doormat', at: [0, 0, -2.6], o: { skin: 'moss' } },
  ],
};
export default room;

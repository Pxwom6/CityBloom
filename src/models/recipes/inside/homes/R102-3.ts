import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type Tris,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  show,
  rod,
  rope,
  disc,
  laidOut,
  ring,
  blot,
  lamp,
  eyes,
  garment,
  roundWalls,
  type Garment,
} from './_terraces';

/** The pot's own rim, as thick as a doorstep, along the top of one wall. */
export const rim = piece({
  id: 'in_r102_3_rim',
  name: 'Rim of the pot',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 1.9, 0.5, 4, 0.01), skin: skin('terracotta') },
  build(o, m) {
    const w = o.w / 2 + 0.03;
    m.part(o.skin, (t) => soft(t, -w, w, 0, 0.52, -0.16, 0, 0.03), { gloss: 0.1, casts: false });
    m.part(`${o.skin}-`, (t) => box(t, -w, w, -0.05, 0.01, -0.09, 0, ['z+']), {
      crease: 0,
      casts: false,
      gloss: 0,
    });
    // Somebody's lawn over the top of it, as seen by a worm.
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const x = -w + 0.2 + (i * (o.w - 0.36)) / 4;
          pipe(
            t,
            bend(
              [x, 0.5, -0.1],
              [x, 0.72, -0.12],
              [x + (i % 2 ? 0.1 : -0.09), 0.72 + (i % 3) * 0.06, -0.16],
              3,
            ),
            [0.03, 0.024, 0.004],
            4,
          );
        }
      },
      matt,
    );
  },
});

/** A pane in the floor, and through it the people downstairs, who are ants, and who are having a quiet evening. */
export const below = piece({
  id: 'in_r102_3_below',
  name: 'Glass over the neighbours',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.7, 1, 2.6, 0.05) },
  build(o, m) {
    const k = o.r / 1.7;
    const R = o.r;
    m.part('snow', (t) => ring(t, 0, 0.022, 0, R, R + 0.12, 32), { ...flat, gloss: 0.7 });
    m.part('bark', (t) => disc(t, 0, 0.006, 0, R, 32), { ...flat, gloss: 0.6 });
    m.part(
      'umber',
      (t) => {
        for (const [x, z, r, s] of [
          [-1.05, 0.95, 0.24, 1],
          [1.2, -0.55, 0.2, 2],
          [0.1, -1.35, 0.22, 4],
          [-1.35, -0.45, 0.17, 6],
          [0.95, 1.1, 0.15, 3],
        ] as const)
          laidOut(t, blot(r * k, x * k, z * k, s, 10), 0.009);
      },
      { ...flat, gloss: 0.6 },
    );
    m.part(
      'stone',
      (t) => {
        for (const [x, z, r] of [
          [1.35, 0.35, 0.12],
          [-0.35, 1.4, 0.1],
          [-1.4, 0.35, 0.09],
          [0.85, -1.2, 0.11],
          [-0.75, -1.25, 0.13],
        ] as const)
          disc(t, x * k, 0.011, z * k, r, 9, 0.75);
      },
      { ...flat, gloss: 0.6 },
    );
    // Four rooms and the passages between them.
    const rooms: P2[] = [p(0.68, 0.62), p(-0.62, 0.66), p(-0.7, -0.58), p(0.6, -0.6)];
    m.toy(
      {
        name: 'neighbours downstairs',
        dusk: true,
        sound: 'click',
        says: [
          'The ants are in.',
          'They can hear your slippers, you know.',
          'Four rooms and a bath. They dug it themselves.',
          'Goodnight, all nine thousand of you.',
        ],
      },
      () => {
        m.part(
          'butter',
          (t) => {
            for (const [x, z] of rooms) laidOut(t, blot(0.56 * k, x * k, z * k, x * 7, 14), 0.014);
            for (const [a, b] of [
              [0, 1],
              [1, 2],
              [2, 3],
              [3, 0],
            ] as const) {
              const [q, w] = [rooms[a]!, rooms[b]!];
              const [dx, dz] = [w[0] - q[0], w[1] - q[1]];
              const l = Math.sqrt(dx * dx + dz * dz);
              const [nx, nz] = [(-dz / l) * 0.08, (dx / l) * 0.08];
              laidOut(
                t,
                (
                  [
                    [q, 1],
                    [w, 1],
                    [w, -1],
                    [q, -1],
                  ] as const
                ).map(([c, s]) => p((c[0] + nx * s) * k, (c[1] + nz * s) * k)),
                0.013,
              );
            }
            laidOut(
              t,
              [p(0.55 * k, 0.6 * k), p(0.68 * k, 0.6 * k), p(0.86 * k, 1.42 * k), p(0.76 * k, 1.45 * k)],
              0.013,
            );
          },
          { crease: 0, casts: false, glow: 0.42, gloss: 0.5 },
        );
        m.lamp([0, 0.5, -0.2], 'butter', 0.6, 2.8);
      },
    );
    m.at({ at: [0, 0.02, 0], lean: 90, scale: k }, () => {
      const at = (i: number, make: () => void) =>
        m.at({ at: [rooms[i]![0], rooms[i]![1], 0], scale: 1.3 }, make);
      const pic = (c: string, make: (t: Tris) => void) => m.part(c, make, { ...flat, gloss: 0.4 });
      const oblong = (t: Tris, x0: number, x1: number, y0: number, y1: number, z = -0.002) =>
        board(t, [p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1)], z, 0.002);
      const ant = (x: number, y: number, s = 1, lying = false) =>
        pic('ink', (t) => {
          const [dx, dy] = lying ? [0.06 * s, 0] : [0, 0.07 * s];
          board(t, round(8, 0.045 * s, x, y), -0.006, 0.002);
          board(t, round(7, 0.034 * s, x + dx, y + dy), -0.006, 0.002);
          board(t, round(8, 0.042 * s, x + dx * 2, y + dy * 2), -0.006, 0.002);
          if (!lying)
            for (const q of [-1, 1]) {
              rod(
                t,
                v(x + q * 0.02, y + 0.16 * s, -0.005),
                v(x + q * 0.055 * s, y + 0.24 * s, -0.005),
                0.006,
                3,
              );
              rod(
                t,
                v(x + q * 0.03 * s, y + 0.07 * s, -0.005),
                v(x + q * 0.09 * s, y + 0.03 * s, -0.005),
                0.007,
                3,
              );
              rod(t, v(x + q * 0.03 * s, y, -0.005), v(x + q * 0.07 * s, y - 0.07 * s, -0.005), 0.007, 3);
            }
        });
      at(0, () => {
        // In bed, with the light on.
        pic('oak', (t) => {
          oblong(t, -0.24, 0.24, -0.16, -0.1);
          oblong(t, -0.26, -0.2, -0.2, 0.06);
        });
        pic('snow', (t) => oblong(t, -0.2, -0.08, -0.1, -0.02, -0.003));
        ant(-0.14, 0.0, 0.9, true);
        pic('tomato', (t) => oblong(t, -0.04, 0.24, -0.1, 0.04, -0.009));
      });
      at(1, () => {
        // At dinner: one crumb, nine ways.
        pic('oak', (t) => {
          oblong(t, -0.17, 0.17, -0.06, -0.02);
          oblong(t, -0.14, -0.1, -0.18, -0.06);
          oblong(t, 0.1, 0.14, -0.18, -0.06);
        });
        pic('crust', (t) => board(t, round(7, 0.08, 0, 0.05), -0.004, 0.002));
        ant(-0.25, -0.08, 0.95);
        ant(0.25, -0.08, 0.95);
      });
      at(2, () => {
        // In the bath.
        ant(0.02, 0.0, 1);
        pic('snow', (t) =>
          board(t, [p(-0.22, 0.02), p(0.24, 0.02), p(0.17, -0.17), p(-0.15, -0.17)], -0.009, 0.002),
        );
        pic('pool', (t) => {
          for (const [x, y] of [
            [-0.12, 0.05],
            [0.0, 0.03],
            [0.14, 0.05],
          ] as const)
            board(t, round(7, 0.045, x, y), -0.012, 0.002);
        });
      });
      at(3, () => {
        // And one who is watching the football.
        pic('coal', (t) => {
          oblong(t, 0.04, 0.28, -0.08, 0.12);
          oblong(t, 0.14, 0.18, -0.18, -0.08);
        });
        pic('meadow', (t) => oblong(t, 0.06, 0.26, -0.06, 0.1, -0.005));
        pic('snow', (t) => board(t, round(6, 0.024, 0.16, 0.02), -0.008, 0.002));
        pic('plum', (t) => {
          oblong(t, -0.26, -0.04, -0.18, -0.08);
          oblong(t, -0.28, -0.22, -0.18, 0.06);
        });
        ant(-0.14, -0.08, 0.95);
      });
    });
  },
});

/** Mr Pottinger, who comes through the ceiling at about six, dressed for it. */
export const worm = piece({
  id: 'in_r102_3_worm',
  name: 'Worm in a bow tie',
  shelf: 'pets',
  zero: 'ceiling',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.part(
      'choc',
      (t) => lathe(t, [p(0, -0.06), p(0.2, -0.05), p(0.26, 0), p(0.24, 0.1), p(0, 0.12)], 11),
      matt,
    );
    m.toy(
      {
        name: 'worm',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'Good evening. Is this still Tuesday?',
          'I appear to have come down.',
          'Lovely roots you’ve got.',
          'Don’t get up. I can’t either.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, -0.42, 0], time: 0.6 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.13, every: 1.7 }, () => {
            m.part(
              'salmon',
              (t) =>
                pipe(
                  t,
                  [
                    v(0, 0.4, 0),
                    v(0.02, 0, 0),
                    v(-0.05, -0.22, 0),
                    v(0.04, -0.46, -0.02),
                    v(0.0, -0.68, -0.08),
                    v(0.0, -0.76, -0.17),
                  ],
                  [0.1, 0.1, 0.105, 0.105, 0.125, 0.1],
                  11,
                ),
              { gloss: 0.7 },
            );
            m.part(
              'rose',
              (t) => {
                for (const [x, y] of [
                  [-0.02, -0.12],
                  [-0.045, -0.2],
                  [-0.03, -0.28],
                ] as const)
                  lathe(t, [p(0.103, y - 0.02), p(0.115, y), p(0.103, y + 0.02)], 10, x, 0);
              },
              { gloss: 0.7 },
            );
            m.part(
              'lagoon',
              (t) => {
                for (const s of [-1, 1])
                  pipe(t, [v(0, -0.54, -0.14), v(s * 0.19, -0.54, -0.13)], [0.03, 0.105], 5);
              },
              satin,
            );
            m.part('lagoon-', (t) => ball(t, 0, -0.54, -0.155, 0.042, 1, 7, 4), satin);
            eyes(m, 0, -0.69, -0.22, 0.055, 0.04);
            m.part(
              'ink',
              (t) =>
                pipe(t, bend([-0.05, -0.78, -0.26], [0, -0.82, -0.28], [0.05, -0.78, -0.26], 4), 0.008, 3),
              flat,
            );
          }),
        ),
    );
  },
});

/** Next year's dinner, coming through from the allotment. At night it is the best lamp in the house. */
export const carrot = piece({
  id: 'in_r102_3_carrot',
  name: 'Somebody’s carrot',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {
    l: size('How far through', 1.25, 0.4, 2, 0.05),
    r: size('How fat', 0.32, 0.08, 0.5, 0.01),
    skin: skin('tangerine'),
  },
  build(o, m) {
    const { l, r } = o;
    const big = r > 0.2;
    m.part(
      'choc',
      (t) => lathe(t, [p(0, -0.05), p(r + 0.12, -0.04), p(r + 0.2, 0.02), p(r + 0.1, 0.1), p(0, 0.12)], 14),
      matt,
    );
    lamp(
      m,
      {
        name: big ? 'carrot' : 'radish',
        at: [0, -l * 0.6, -r - 0.15],
        c: big ? 'flame' : 'flamingo',
        power: big ? 1.7 : 0.8,
        reach: big ? 5.4 : 3.4,
        says: [
          'Don’t pull it. It’s somebody’s Sunday.',
          'It gets longer every week.',
          'It’s good for seeing in the dark.',
        ],
      },
      () => {
        const line: P2[] = [];
        for (let i = 0; i <= 9; i++)
          line.push(p(r * Math.sqrt(i / 9) * (0.9 + 0.12 * sin((i / 9) * 19)), -l + (i / 9) * l));
        m.part(o.skin, (t) => lathe(t, line, 14), { glow: 0.55, gloss: 0.3, casts: false, crease: 60 });
      },
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (const [a, k] of [
          [3.6, 0.8],
          [4.6, 0.62],
          [5.4, 0.86],
          [4.1, 0.45],
          [5.0, 0.35],
        ] as const) {
          const q = r * Math.sqrt(k) * 0.98;
          const at = (d: number, f = 1) => v(cos(a + d) * q * f, -l + k * l, sin(a + d) * q * f);
          pipe(t, [at(-0.35), at(0, 1.03), at(0.35)], 0.011, 3);
        }
      },
      flat,
    );
    m.part(
      'tangerine-',
      (t) =>
        pipe(t, [v(0, -l, 0), v(0.03, -l - 0.12, 0.01), v(-0.01, -l - 0.25, 0)], [0.02, 0.012, 0.003], 4),
      matt,
    );
  },
});

/** A root of something large, down the wall. It is where the coats go. */
export const roots = piece({
  id: 'in_r102_3_roots',
  name: 'Roots down the wall',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 1.4, 0.6, 3, 0.1), l: size('Length', 1.6, 0.6, 3, 0.1) },
  build(o, m) {
    m.part(
      'oak',
      (t) => {
        for (let i = 0; i < 4; i++) {
          const x = -o.w / 2 + ((i + 0.5) * o.w) / 4;
          const y = -o.l * (0.72 + ((i * 37) % 28) / 100);
          pipe(
            t,
            [
              v(x * 0.4, 0.1, -0.06),
              v(x * 0.8, -0.35, -0.12),
              v(x * 0.9 + 0.08, y * 0.6, -0.08),
              v(x + 0.02, y * 0.85, -0.13),
              v(x * 1.05, y, -0.06),
            ],
            [0.1, 0.075, 0.052, 0.034, 0.008],
            6,
          );
        }
        pipe(t, [v(-0.1, -0.5, -0.1), v(-0.32, -0.75, -0.22), v(-0.36, -0.7, -0.3)], [0.05, 0.034, 0.024], 5);
      },
      matt,
    );
    m.at({ at: [-0.36, -0.72, -0.24] }, () => garment(m, 'shirt', 'sunflower', 'tomato', 0.75));
  },
});

/** A shower for one, who should be potted up. */
export const can = piece({
  id: 'in_r102_3_can',
  name: 'Watering-can shower',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('lagoon') },
  build(o, m) {
    m.solidRound(0, 0, 0.55, 2);
    m.part(
      'terracotta',
      (t) => {
        lathe(t, [p(0, 0), p(0.5, 0), p(0.62, 0.12), p(0.58, 0.14), p(0.5, 0.05), p(0, 0.05)], 20);
        rod(t, v(0, 0.05, 0.46), v(0, 1.75, 0.46), 0.05, 8);
      },
      satin,
    );
    m.part('pool', (t) => disc(t, 0, 0.075, 0, 0.53, 18), { gloss: 1, crease: 0, casts: false });
    m.toy(
      {
        name: 'watering-can shower',
        kind: 'once',
        secs: 3.4,
        sound: 'water',
        says: [
          'Ten minutes, or until you flower.',
          'Behind the ears. And the leaves.',
          'It’s cold. It’s always cold. You’re a plant.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 1.8, 0.46], by: -0.42, time: 0.3 }, () =>
          m.at({ at: [0, 1.7, 0.46] }, () => {
            m.part(
              o.skin,
              (t) => {
                lathe(t, [p(0, 0), p(0.3, 0), p(0.27, 0.5), p(0.2, 0.56), p(0.18, 0.52), p(0, 0.44)], 14);
                pipe(t, [v(0, 0.1, -0.24), v(0, 0.3, -0.5), v(0, 0.52, -0.66)], [0.09, 0.055, 0.045], 8);
              },
              shiny,
            );
            m.part(
              'sunflower',
              (t) => pipe(t, [v(0, 0.5, -0.64), v(0, 0.56, -0.74)], [0.05, 0.17], 12),
              shiny,
            );
            m.part(
              `${o.skin}-`,
              (t) => {
                pipe(t, bend([0, 0.52, -0.16], [0, 0.96, 0], [0, 0.5, 0.18], 6), 0.026, 6);
                pipe(t, bend([0, 0.48, 0.24], [0, 0.4, 0.5], [0, 0.1, 0.27], 6), 0.026, 6);
              },
              shiny,
            );
          }),
        );
        for (let i = 0; i < 12; i++) {
          const [x, z] = [cos(i * 2.4) * 0.04 * (i % 6), sin(i * 2.4) * 0.04 * (i % 6) - 0.18];
          m.move({ k: 'ride', way: [x * 1.6, -1.7, 0.05], every: 0.5, phase: i / 12 }, () =>
            show(m, [x, 1.86, z], () =>
              m.part('aqua', (t) => ball(t, x, 1.86, z, 0.03, 2.2, 5, 4), { gloss: 1, casts: false }),
            ),
          );
        }
      },
    );
    m.at({ at: [0.2, 0.075, -0.24], deg: 30, scale: 0.8 }, () => {
      m.part(
        'sunflower',
        (t) => {
          ball(t, 0, 0.08, 0.02, 0.13, 0.75, 10, 5);
          ball(t, 0, 0.22, -0.07, 0.085, 1, 9, 5);
        },
        shiny,
      );
      m.part('marigold', (t) => pipe(t, [v(0, 0.21, -0.14), v(0, 0.2, -0.2)], [0.032, 0.02], 6), shiny);
      eyes(m, 0, 0.245, -0.14, 0.035, 0.012, false);
    });
  },
});

/** The washing, right across the middle, as it is on the roof. */
export const washing = piece({
  id: 'in_r102_3_washing',
  name: 'Washing across the middle',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 5, 2, 9, 0.1), y: size('How high', 2.7, 1.8, 4, 0.05) },
  build(o, m) {
    const at = (k: number) => v(-o.w / 2 + k * o.w, o.y - 0.9 * k * (1 - k), 0);
    rope(
      m,
      Array.from({ length: 13 }, (_, i) => at(i / 12)),
      'snow',
      0.012,
    );
    const of: [Garment, string, string, number][] = [
      ['sock', 'tomato', 'snow', 1],
      ['sock', 'sunflower', 'tomato', 0.9],
      ['vest', 'lagoon', 'snow', 0.72],
      ['bloomers', 'snow', 'flamingo', 0.6],
      ['trousers', 'periwinkle', 'navy', 0.66],
      ['dress', 'sunflower', 'tomato', 0.7],
      ['sock', 'leaf', 'butter', 0.95],
    ];
    of.forEach(([kind, c, c2, s], i) => {
      const [x, y] = at(0.13 + (i * 0.76) / (of.length - 1));
      m.move({ k: 'swing', axis: [1, 0, 0], at: [x, y, 0], by: 0.07, every: 2.6, phase: i * 0.21 }, () =>
        m.at({ at: [x, y, 0] }, () => garment(m, kind, c, c2, s)),
      );
    });
  },
});

/** A ladybird, to sit on. She says she doesn't mind. */
export const ladybird = piece({
  id: 'in_r102_3_ladybird',
  name: 'Ladybird stool',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('poppy') },
  build(o, m) {
    m.solidRound(0, 0, 0.33, 0.47);
    m.toy(
      {
        name: 'ladybird',
        kind: 'once',
        secs: 1.8,
        sound: 'boing',
        says: ['Off you get, I’ve a bus to catch.', 'Seven spots. One’s a button.', 'She was sleeping.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.45 }, () => {
          m.part(
            'ink',
            (t) => {
              ball(t, 0, 0.24, -0.27, 0.14, 0.9, 10, 5);
              for (const s of [-1, 1]) {
                for (const z of [-0.12, 0.05, 0.2])
                  pipe(t, [v(s * 0.25, 0.14, z), v(s * 0.37, 0.1, z), v(s * 0.4, 0, z)], 0.02, 4);
                pipe(t, [v(s * 0.05, 0.34, -0.32), v(s * 0.1, 0.46, -0.38)], [0.012, 0.022], 5);
              }
            },
            satin,
          );
          m.part(
            o.skin,
            (t) => lathe(t, [p(0.3, 0.1), p(0.34, 0.2), p(0.28, 0.36), p(0.14, 0.45), p(0, 0.47)], 14),
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const [x, z, y] of [
                [0.14, -0.12, 0.415],
                [-0.14, -0.12, 0.415],
                [0.17, 0.1, 0.39],
                [-0.17, 0.1, 0.39],
                [0.1, -0.24, 0.35],
                [-0.1, -0.24, 0.35],
                [0, 0.02, 0.46],
              ] as const)
                ball(t, x, y, z, 0.055, 0.35, 7, 3);
            },
            shiny,
          );
          eyes(m, 0, 0.28, -0.38, 0.055, 0.032);
        }),
    );
    m.place([0, 0.44, 0], 'rest', 'sit');
  },
});

const [W, D] = [8.8, 6.8];
/** The village in a flower pot: the lawn is upstairs, the carrots are through, and the ants have the flat below. */
const room: RoomRecipe = {
  v: 1,
  id: 'R102-3',
  name: 'Village in a flower pot',
  w: W,
  d: D,
  h: 3.2,
  shape: 'round',
  floor: 'stone',
  dim: 0.42,
  paint: { floor: 'peach', floor2: 'biscuit', wood: 'larch', trim: 'cream2', wall: 'apricot' },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.45, h: 2.3, top: 'arch', c: 'teal' },
    { kind: 'window', wall: 7, along: 0, w: 1.15, h: 1.15, up: 1.05, top: 'arch' },
    { kind: 'window', wall: 10, along: 0, w: 0.95, h: 1.05, up: 1.2, top: 'arch' },
  ],
  pieces: [
    ...roundWalls(W, D).map(({ i, l }) => ({
      p: 'in_r102_3_rim',
      wall: [i, 0, 2.68] as [number, number, number],
      o: { w: Math.round(l * 100) / 100 },
    })),
    { p: 'in_r102_3_below', at: [-0.15, 0, -0.1], o: { r: 1.55 } },
    { p: 'in_r102_3_washing', at: [0, 0, 2.05], o: { w: 5.6, y: 2.75 } },
    { p: 'in_r102_3_carrot', at: [1.75, 0, 1.1], o: { l: 1.2, r: 0.3 } },
    { p: 'in_r102_3_carrot', at: [-2.5, 0, 0.3], o: { l: 0.6, r: 0.17, skin: 'bubblegum' } },
    { p: 'in_r102_3_worm', at: [-1.05, 0, 0.35], deg: 15 },
    { p: 'in_r102_3_roots', wall: [6, 0, 2.7], o: { w: 1.3, l: 1.5 } },
    { p: 'in_r102_3_can', at: [1.85, 0, 2.2], deg: 25 },
    { p: 'in_counter', wall: [11, 0], o: { w: 1.7, skin: 'leaf', has: 'both' } },
    { p: 'in_fridge', wall: [9, 0.1], o: { skin: 'sunflower', who: 'food' } },
    { nook: 'table', at: [2.35, 0, -0.95], deg: 18 },
    {
      p: 'in_bed',
      wall: [5, 0.05],
      o: { w: 1.5, l: 1.85, quilt: 'leaf', pattern: 'dots', head: 'round', skin: 'larch' },
    },
    { nook: 'bed', wall: [3, 0.1] },
    { p: 'in_r102_3_ladybird', at: [0.65, 0, 1.85], deg: -20 },
    { nook: 'fond', at: [-0.75, 0, 2.1], deg: -30 },
    { p: 'in_doormat', at: [0, 0, -2.95], o: { skin: 'moss' } },
    { nook: 'two', at: [-2.15, 0, -1.4] },
  ],
};
export default room;

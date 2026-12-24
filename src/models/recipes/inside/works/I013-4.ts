import { count, piece, size, yes } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  facing,
  heart,
  lathe,
  p,
  type P2,
  pipe,
  sin,
  v,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  around,
  bx,
  egg,
  eyes,
  facing2,
  lit,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  strip,
  TAU,
} from './_shed';

/** The strawberry farm: under the white tunnel, one strawberry, six to push it and one to eat it. */

/** A strawberry on its side or its end, `r` round, pointing down. */
function berry(m: RoomMaker, r: number, pips = 26): void {
  const at = (h: number): number =>
    h < 0.16 ? h * 4.2 : h < 0.75 ? 0.67 + (h - 0.16) * 0.56 : 1 - (h - 0.75) * (h - 0.75) * 3.4;
  m.part(
    'poppy',
    (t) =>
      lathe(
        t,
        [0, 0.05, 0.13, 0.25, 0.42, 0.6, 0.76, 0.9, 1.0]
          .map((h) => p(h === 0 ? 0 : at(h) * r, h * r * 2.05))
          .concat([p(0, r * 2.08)]),
        20,
      ),
    { gloss: 0.9 },
  );
  m.part('butter', (t) => {
    for (let i = 0; i < pips; i++) {
      const h = 0.12 + ((i + 0.5) / pips) * 0.78;
      const a = i * 2.4;
      const q = at(h) * r;
      egg(t, cos(a) * q, h * r * 2.05, sin(a) * q, r * 0.035, r * 0.055, r * 0.035, 5, 3);
    }
  });
  m.part(
    'leaf',
    (t) => {
      around(8, (c, s) => {
        facing2(t, [
          v(c * r * 0.1 - s * r * 0.1, r * 2.12, s * r * 0.1 + c * r * 0.1),
          v(c * r * 0.6 - s * r * 0.17, r * 2.14, s * r * 0.6 + c * r * 0.17),
          v(c * r * 1.02, r * 1.84, s * r * 1.02),
          v(c * r * 0.6 + s * r * 0.17, r * 2.14, s * r * 0.6 - c * r * 0.17),
          v(c * r * 0.1 + s * r * 0.1, r * 2.12, s * r * 0.1 - c * r * 0.1),
        ]);
      });
      pipe(
        t,
        [v(0, r * 2.05, 0), v(r * 0.05, r * 2.35, 0), v(r * 0.2, r * 2.5, 0)],
        [r * 0.1, r * 0.07, r * 0.08],
        6,
      );
    },
    { gloss: 0.3 },
  );
}

/** An ant, `s` big, facing the street: a helmet on, unless it's lunch. */
function ant(m: RoomMaker, s: number, hatted: string | null, arms: 'push' | 'eat' = 'push'): void {
  m.at({ scale: s }, () => {
    m.part(
      'wine',
      (t) => {
        egg(t, 0, 0.36, 0.44, 0.17, 0.16, 0.24, 10, 6);
        egg(t, 0, 0.46, 0.12, 0.11, 0.12, 0.13, 9, 5);
        ball(t, 0, 0.72, -0.05, 0.185, 0.92, 12, 7);
        for (const q of SIDES) {
          for (const [z, d] of [
            [0.2, 0.18],
            [0.1, -0.02],
          ] as const)
            pipe(t, [v(q * 0.08, 0.42, z), v(q * 0.26, 0.5, d + 0.08), v(q * 0.28, 0.02, d)], 0.022, 5);
          if (arms === 'push')
            pipe(t, [v(q * 0.08, 0.5, 0.04), v(q * 0.22, 0.52, -0.1), v(q * 0.16, 0.58, -0.36)], 0.024, 5);
          else
            pipe(t, [v(q * 0.08, 0.5, 0.04), v(q * 0.22, 0.46, -0.06), v(q * 0.14, 0.52, -0.22)], 0.024, 5);
          pipe(t, bend([q * 0.06, 0.86, -0.1], [q * 0.1, 1.06, -0.12], [q * 0.22, 1.06, -0.2], 4), 0.014, 4);
        }
      },
      { gloss: 0.7 },
    );
    eyes(m, 0, 0.76, -0.215, 0.08, 0.05);
    if (hatted)
      m.part(
        hatted,
        (t) => {
          lathe(t, [p(0.24, 0.8), p(0.24, 0.83), p(0.19, 0.84), p(0.16, 0.95), p(0, 1.0)], 14, 0, -0.05);
        },
        shiny,
      );
  });
}

/** The load. */
export const sledge = piece({
  id: 'in_i013_4_sledge',
  name: 'Strawberry on a sledge',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.95, 0.5, 1.4, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part(
      'teal',
      (t) => {
        for (const s of SIDES)
          pipe(
            t,
            bend([-r * 1.5, 0.05, s * 0.62], [r * 1.45, 0.03, s * 0.62], [r * 1.75, 0.55, s * 0.62], 9),
            0.055,
            6,
          );
        for (let i = 0; i < 5; i++) bx(t, -r * 1.1 + i * r * 0.55, 0.2, 0, 0.2, 0.07, 1.4, 0.02);
        for (const x of [-0.9, 0.7])
          for (const s of SIDES) rod(t, v(x * r, 0.05, s * 0.62), v(x * r, 0.22, s * 0.6), 0.04, 5);
      },
      satin,
    );
    m.toy(
      {
        name: 'strawberry',
        kind: 'once',
        secs: 3.4,
        sound: 'squeak',
        says: [
          'HEAVE! …It moved! No, that was us.',
          '“Two, three, PUSH. Who’s that chewing?”',
          'It’s lighter every day. Nobody can think why.',
          '“Is this the way to the jam?” “SHHH.”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-r * 0.2, 0.25, 0], by: 0.05, every: 0.55 }, () => {
          // (Nose first, a little up, with a bite out of the top.)
          m.at({ at: [r * 1.15, 0.2 + r * 0.93, 0], tip: 84 }, () =>
            m.at({ deg: 40 }, () => berry(m, r, 34)),
          );
          m.part(
            'shell',
            (t) => {
              for (const [x, z, q] of [
                [-0.12, -0.18, 0.3],
                [0.2, -0.05, 0.27],
                [0.02, 0.2, 0.28],
              ] as const)
                egg(t, (x - 0.15) * r, 0.2 + r * 1.86, z * r, q * r, 0.09, q * r, 11, 4);
            },
            satin,
          );
          // One eating.
          m.at({ at: [-r * 0.16, 0.22 + r * 1.9, 0.05], deg: 18 }, () => {
            ant(m, 0.95, null, 'eat');
            m.part(
              'snow',
              (t) => {
                facing2(t, [v(-0.13, 0.57, -0.13), v(0.13, 0.57, -0.13), v(0.0, 0.3, -0.2)]);
                lathe(t, [p(0, 0.02), p(0.14, 0.02), p(0.17, 0.14), p(0, 0.13)], 10, 0.42, 0);
                for (const [a, b] of [
                  [0, 0],
                  [0.06, 0.03],
                  [-0.05, 0.02],
                ] as const)
                  ball(t, 0.42 + a, 0.17 + b, a, 0.075, 0.9, 7, 4);
              },
              matt,
            );
            m.part(
              'chrome',
              (t) => {
                rod(t, v(-0.14, 0.5, -0.2), v(-0.3, 0.78, -0.3), 0.014, 4);
                egg(t, -0.33, 0.84, -0.32, 0.045, 0.065, 0.02, 7, 4);
              },
              shiny,
            );
          });
        });
        const hats = ['sunflower', 'pool', 'sunflower', 'snow', 'sunflower', 'coral'];
        for (let i = 0; i < 6; i++) {
          const [x, z] = [
            -r * 1.45 - (i % 2) * 0.72 - (i > 3 ? 0.1 : 0),
            [-0.62, -0.62, 0, 0, 0.62, 0.62][i]!,
          ];
          m.move({ k: 'bob', way: [0.07, 0.03, 0], every: 0.4, phase: i * 0.17 }, () =>
            m.at({ at: [x, 0, z], deg: -78 }, () => ant(m, 0.9, hats[i]!)),
          );
        }
      },
    );
    m.solid(-r * 1.3, r * 1.75, -0.7, 0.7, 1.5);
    m.solid(-r * 1.45 - 1.05, -r * 1.3, -0.8, 0.8, 0.8);
  },
});

/** The tunnel: hoops, and white over them. */
export const tunnel = piece({
  id: 'in_i013_4_tunnel',
  name: 'White tunnel',
  shelf: 'walls',
  zero: 'back',
  solid: 'none',
  params: {
    w: size('Along', 10, 4, 14, 0.1),
    h: size('How high', 3.5, 2, 5, 0.1),
    out: size('How far over', 1.7, 0.5, 4, 0.1),
    n: count('Hoops', 6, 2, 12),
  },
  build(o, m) {
    const at = (k: number): P2 =>
      p(o.h * (0.42 + 0.58 * sin((k * TAU) / 4)), -o.out * (1 - cos((k * TAU) / 4)) - 0.06);
    m.part(
      'snow',
      (t) => {
        const w = o.w / 2;
        for (let i = 0; i < 6; i++) {
          const [a, b] = [at(i / 7), at((i + 1) / 7)];
          for (let q = 0; q < o.n - 1; q++) {
            const [x0, x1] = [-w + (q * o.w) / (o.n - 1), -w + ((q + 1) * o.w) / (o.n - 1)];
            facing(
              t,
              [v(x0, a[0], a[1]), v(x1, a[0], a[1]), v(x1, b[0], b[1]), v(x0, b[0], b[1])],
              [0, -0.4, -1],
            );
          }
        }
      },
      { gloss: 0.15, casts: false, glow: 0.12 },
    );
    m.part(
      'teal',
      (t) => {
        for (let q = 0; q < o.n; q++) {
          const x = -o.w / 2 + 0.06 + (q * (o.w - 0.12)) / (o.n - 1);
          pipe(
            t,
            [
              v(x, 0, -0.08),
              ...Array.from({ length: 8 }, (_, i) => {
                const [y, z] = at(i / 7);
                return v(x, y, z - 0.03);
              }),
            ],
            0.04,
            5,
          );
        }
      },
      satin,
    );
  },
});

/** A bed of plants with a warm lamp over it. */
export const bed = piece({
  id: 'in_i013_4_bed',
  name: 'Strawberry bed',
  shelf: 'plants',
  zero: 'middle',
  solid: 'own',
  params: {
    n: count('Plants', 4, 1, 9),
    lamp: yes('Warm lamp', true),
    h: size('Lamp at', 1.55, 1, 2.5, 0.05),
    seed: count('Whose', 1, 1, 9),
  },
  build(o, m) {
    const w = o.n * 0.62 + 0.1;
    m.part(
      'tomato',
      (t) => {
        bx(t, 0, 0.32, 0, w, 0.3, 0.72, 0.05);
        for (const s of SIDES)
          for (const z of SIDES)
            rod(t, v(s * (w / 2 - 0.12), 0.34, z * 0.22), v(s * (w / 2 - 0.1), 0, z * 0.3), 0.04, 5);
      },
      satin,
    );
    m.part('cocoa', (t) => bx(t, 0, 0.58, 0, w - 0.12, 0.06, 0.6, 0.02), matt);
    m.part(
      'meadow',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const x = -w / 2 + 0.36 + i * 0.62;
          around(
            6,
            (c, s, k) => egg(t, x + c * 0.18, 0.8 + (k % 3) * 0.05, s * 0.18, 0.13, 0.04, 0.12, 7, 3),
            i,
            i + TAU,
          );
          around(5, (c, s) => rod(t, v(x, 0.62, 0), v(x + c * 0.16, 0.8, s * 0.16), 0.012, 3), i, i + TAU);
        }
      },
      { gloss: 0.2 },
    );
    m.part(
      'poppy',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const x = -w / 2 + 0.36 + i * 0.62;
          for (let k = 0; k < 3; k++) {
            const a = speck(i * 3 + k, o.seed) * 2 - 1;
            lathe(
              t,
              [p(0, 0.5 + k * 0.02), p(0.05, 0.56), p(0.072, 0.64), p(0.045, 0.69), p(0, 0.69)],
              8,
              x + a * 0.24,
              -0.4 - k * 0.01,
            );
          }
        }
      },
      shiny,
    );
    m.part('snow', (t) => {
      for (let i = 0; i < o.n; i++) {
        const x = -w / 2 + 0.36 + i * 0.62;
        around(5, (c, s) => ball(t, x + 0.1 + c * 0.045, 0.93, -0.12 + s * 0.045, 0.032, 0.6, 5, 3));
      }
    });
    if (o.lamp)
      m.toy(
        {
          name: 'warm lamp',
          dusk: true,
          sound: 'hum',
          says: ['Sunny all night. They never get any sleep.', 'They think it’s June.'],
        },
        () => {
          m.part('flamingo', (t) => bx(t, 0, o.h, 0, w * 0.8, 0.05, 0.16, 0.02), lit);
          m.lamp([0, o.h - 0.1, -0.3], 'neonpink', 1.05, 4);
          m.lamp([0, o.h - 0.1, -0.2], 'bulb', 0.6, 3.4);
        },
      );
    if (o.lamp)
      m.part(
        'snow',
        (t) => {
          bx(t, 0, o.h + 0.04, 0, w * 0.86, 0.07, 0.26, 0.03);
          for (const s of SIDES)
            rod(t, v(s * w * 0.42, 0.6, 0.3), v(s * w * 0.4, o.h + 0.06, 0.06), 0.022, 5);
        },
        satin,
      );
    m.solid(-w / 2, w / 2, -0.4, 0.4, 0.9);
    m.place([0, 0, -0.85], 'work', 'work', 180);
  },
});

/** The slug, caught. He's written a note. */
export const slug = piece({
  id: 'in_i013_4_slug',
  name: 'Slug, very sorry',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'ice',
      (t) => {
        const way = Array.from({ length: 12 }, (_, i) => v(-0.1 + i * 0.17, 0.008, 0.1 + sin(i * 0.8) * 0.2));
        strip(t, way, 0.24);
      },
      { gloss: 1, casts: false },
    );
    m.toy(
      {
        name: 'slug',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          '“I am so, so sorry.” (Burp.)',
          'He’s written a card. It’s a bit sticky.',
          '“It was only the one. Row. The one row.”',
          'We can’t stay cross with that face.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.06, every: 1.0 }, () => {
          m.part(
            'ginger',
            (t) => {
              pipe(
                t,
                [
                  v(0.95, 0.05, 0.12),
                  v(0.6, 0.18, 0.1),
                  v(0.2, 0.26, 0.02),
                  v(-0.08, 0.32, -0.04),
                  v(-0.16, 0.6, -0.08),
                  v(-0.14, 0.8, -0.12),
                ],
                [0.03, 0.17, 0.27, 0.27, 0.2, 0.17],
                12,
              );
              ball(t, -0.14, 0.86, -0.13, 0.19, 0.92, 12, 7);
              for (const s of SIDES)
                rod(t, v(-0.14 + s * 0.09, 0.98, -0.14), v(-0.14 + s * 0.15, 1.24, -0.18), 0.035, 6);
            },
            { gloss: 0.9 },
          );
          m.part('apricot', (t) => egg(t, -0.12, 0.42, -0.22, 0.17, 0.26, 0.12, 10, 6), { gloss: 0.9 });
          // Eyes on stalks, brows right up in the middle.
          m.part(
            'snow',
            (t) => {
              for (const s of SIDES) ball(t, -0.14 + s * 0.155, 1.29, -0.2, 0.085, 1.05, 10, 6);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) {
                ball(t, -0.14 + s * 0.145, 1.27, -0.27, 0.042, 1.1, 8, 5);
                rod(t, v(-0.14 + s * 0.09, 1.45, -0.23), v(-0.14 + s * 0.23, 1.38, -0.23), 0.016, 4);
              }
              pipe(t, bend([-0.23, 0.78, -0.305], [-0.14, 0.87, -0.33], [-0.05, 0.78, -0.305], 5), 0.014, 4);
            },
            shiny,
          );
          // The evidence.
          m.part('poppy', (t) => {
            egg(t, -0.03, 0.82, -0.31, 0.05, 0.03, 0.015, 7, 3);
            egg(t, -0.21, 0.55, -0.32, 0.04, 0.025, 0.015, 7, 3);
            egg(t, -0.1, 0.45, -0.345, 0.03, 0.03, 0.015, 7, 3);
          });
          m.at({ at: [-0.4, 0.42, -0.28], tip: 8 }, () => {
            m.part('snow', (t) => bx(t, 0, 0, 0, 0.36, 0.28, 0.02, 0.005));
            m.part('tomato', (t) => board(t, heart(0.15, 0, 0.15), -0.016, 0.006));
          });
        });
      },
    );
  },
});

/** Punnets, and cream standing by. */
export const cream = piece({
  id: 'in_i013_4_cream',
  name: 'Cream, on tap',
  shelf: 'cook',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'pool',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.46, 0), p(0.5, 0.06), p(0.5, 0.85), p(0.32, 1.1), p(0.3, 1.24), p(0, 1.24)],
          20,
        ),
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        lathe(t, [p(0.505, 0.3), p(0.515, 0.33), p(0.515, 0.62), p(0.505, 0.65)], 20);
        for (let i = 0; i < 4; i++)
          lathe(
            t,
            [
              p(0, 1.2 + i * 0.1),
              p(0.3 - i * 0.07, 1.22 + i * 0.11),
              p(0.24 - i * 0.07, 1.33 + i * 0.1),
              p(0, 1.36 + i * 0.1),
            ],
            14,
          );
      },
      satin,
    );
    m.at({ at: [0, 0.47, -0.52] }, () => {
      eyes(m, 0, 0.05, 0, 0.12, 0.05);
      smile(m, 0, -0.08, -0.005, 0.14, 0.013);
    });
    m.toy(
      {
        name: 'cream',
        kind: 'once',
        secs: 2.6,
        sound: 'pop',
        says: ['Pfffffffft! Say when.', 'Nobody ever says when.'],
      },
      () =>
        appears(m, [0, 1.7, 0], () => {
          for (let i = 0; i < 7; i++)
            m.move(
              {
                k: 'ride',
                way: [cos(i * 0.9) * 0.9, 0.5 - (i % 3) * 0.3, sin(i * 0.9) * 0.9],
                every: 0.8,
                phase: i / 7,
              },
              () => m.part('snow', (t) => ball(t, 0, 1.75, 0, 0.12, 0.9, 7, 4), { gloss: 0, casts: false }),
            );
        }),
    );
    m.solidRound(0, 0, 0.5, 1.6);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I013-4',
  name: 'Strawberry farm',
  w: 10.4,
  d: 6.6,
  h: 3.7,
  floor: 'boards',
  paper: 'plain',
  dim: 0.12,
  paint: {
    floor: 'mintice',
    floor2: 'snow',
    wall: 'snow',
    wall2: 'icing',
    trim: 'teal',
    wood: 'larch',
    one: 'tomato',
    two: 'teal',
    three: 'sunflower',
  },
  says: [
    'Weigh yourself in. Weigh yourself out.',
    'He said sorry. He says it every day.',
    'It’s eighty paces to the jam. We’ve done four.',
    'One for the box. One for me. One for me.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2.2, h: 2.6, style: 'barn', c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.5, h: 1.3, up: 1.1 },
    { kind: 'window', wall: 'front', along: -3.2, w: 1.5, h: 1.3, up: 1.1 },
    { kind: 'window', wall: 'left', along: -0.4, w: 2, h: 1.8, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 'right', along: 0, w: 2, h: 1.6, up: 0.9, top: 'arch' },
  ],
  pieces: [
    { p: 'in_i013_4_tunnel', wall: ['back', 0], o: { w: 10.2, h: 3.55, out: 1.5, n: 7 } },
    { p: 'in_i013_4_bed', at: [3.2, 0, 2.25], o: { n: 4, seed: 1 } },
    { p: 'in_i013_4_bed', at: [0, 0, 2.25], o: { n: 4, seed: 2 } },
    { p: 'in_i013_4_bed', at: [-3.2, 0, 2.25], o: { n: 4, seed: 3 } },
    { p: 'in_i013_4_sledge', at: [0.85, 0, -0.15], deg: 6, o: { r: 0.95 } },
    { p: 'in_i013_4_slug', at: [-3.55, 0, -0.75], deg: -14 },
    { p: 'in_i013_4_cream', at: [4.4, 0, -0.35], deg: 38 },
    { p: 'in_pallet', at: [4.2, 0, -2.4], deg: 16, o: { n: 6, skin: 'larch' } },
    { p: 'in_pendant', at: [0.4, 0, -1.6], o: { skin: 'butter', drop: 0.9, kind: 'ball' } },
    { p: 'in_doormat', at: [0, 0, -2.9], o: { w: 1.7 } },
  ],
};
export default room;

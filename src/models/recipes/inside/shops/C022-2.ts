import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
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
  type P2,
} from '../../../../inside/shapes';
import { disc, eyes, fish, flat, folk, hat, matt, satin, shiny, splat } from './_folk';

/** The gallery. One of the pictures has leaked, one has a visitor, and one is asleep underneath itself. */

/** A gold frame round a picture `w` × `h` about its middle, on the wall. */
function gilt(m: RoomMaker, w: number, h: number, k = 0.13): void {
  m.part(
    'gold',
    (t) => {
      for (const s of [-1, 1]) {
        soft(
          t,
          -w / 2 - k,
          w / 2 + k,
          s * (h / 2 + k / 2) - k / 2,
          s * (h / 2 + k / 2) + k / 2,
          -0.12,
          0,
          k * 0.3,
        );
        soft(
          t,
          s * (w / 2 + k / 2) - k / 2,
          s * (w / 2 + k / 2) + k / 2,
          -h / 2 - k,
          h / 2 + k,
          -0.12,
          0,
          k * 0.3,
        );
      }
      for (const x of [-1, 1])
        for (const y of [-1, 1]) ball(t, x * (w / 2 + k / 2), y * (h / 2 + k / 2), -0.1, k * 0.72, 1, 8, 5);
    },
    shiny,
  );
  m.part(
    'gold+',
    (t) => {
      for (const s of [-1, 1]) {
        pipe(t, [v(-w / 2, s * (h / 2 + 0.02), -0.12), v(w / 2, s * (h / 2 + 0.02), -0.12)], 0.018, 5);
        pipe(t, [v(s * (w / 2 + 0.02), -h / 2, -0.12), v(s * (w / 2 + 0.02), h / 2, -0.12)], 0.018, 5);
      }
    },
    shiny,
  );
}
/** The card beside it, which explains. */
function card(m: RoomMaker, x: number, y: number): void {
  m.part('snow', (t) => soft(t, x - 0.12, x + 0.12, y - 0.08, y + 0.08, -0.02, 0, 0.004), matt);
  m.part(
    'ink',
    (t) => {
      for (let i = 0; i < 3; i++)
        soft(
          t,
          x - 0.085,
          x + 0.085 - i * 0.03,
          y + 0.03 - i * 0.035,
          y + 0.042 - i * 0.035,
          -0.023,
          -0.015,
          0.001,
        );
    },
    flat,
  );
}

/** “The Sea”. It has got out. */
export const sea = piece({
  id: 'in_c022_2_sea',
  name: 'Sea that leaked',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width of the picture', 2.7, 1.6, 4, 0.1),
    h: size('Height', 1.5, 1, 2.6, 0.1),
    up: size('Up from the floor', 1.05, 0.6, 2, 0.05),
    out: size('How far it got', 2.6, 1.4, 4, 0.1),
  },
  build(o, m) {
    const { w, h, up, out } = o;
    const y0 = up;
    m.at({ at: [0, up + h / 2, 0] }, () => gilt(m, w, h, 0.17));
    const at = (x: number, y: number): P2 => p((x * w) / 2, y0 + y * h);
    m.part('screen', (t) => board(t, [at(-1, 0.4), at(1, 0.4), at(1, 1), at(-1, 1)], -0.03, 0.02), flat);
    m.part(
      'snow',
      (t) => {
        for (const [x, y, r] of [
          [-0.6, 0.8, 0.12],
          [-0.48, 0.84, 0.16],
          [-0.34, 0.8, 0.12],
        ] as const)
          board(t, round(11, r, ...(at(x, y) as [number, number])), -0.036, 0.01);
      },
      flat,
    );
    m.part(
      'sunflower',
      (t) => board(t, round(16, 0.16, ...(at(0.62, 0.78) as [number, number])), -0.036, 0.01),
      { glow: 0.4 },
    );
    m.part('blue', (t) => board(t, [at(-1, 0), at(1, 0), at(1, 0.5), at(-1, 0.5)], -0.045, 0.02), shiny);
    m.toy(
      {
        name: 'sea',
        on: true,
        sound: 'splash',
        says: [
          'It’s called “The Sea”. It’s called it twice.',
          'Would you mind lifting your feet?',
          'Best viewed from a boat.',
          'High tide’s at four. The café floats.',
        ],
      },
      () => {
        // Waves in the picture, over the frame, and down.
        [
          ['lagoon', 0.5, 0],
          ['sky', 0.34, 0.4],
          ['blue+', 0.17, 0.7],
        ].forEach(([c, y, f], i) =>
          m.move({ k: 'bob', way: [0.12, 0.03, 0], every: 2 + i * 0.5, phase: f as number }, () =>
            m.part(
              c as string,
              (t) => {
                const n = 12;
                const q = Array.from({ length: n * 2 + 1 }, (_, k) =>
                  p((k / (n * 2) - 0.5) * w * 0.93, y0 + h * (y as number) + (k % 2 ? 0.055 : -0.02)),
                );
                board(
                  t,
                  [...q, p(w * 0.465, y0 + 0.02), p(-w * 0.465, y0 + 0.02)],
                  -0.07 - i * 0.03,
                  0.03,
                  0.006,
                );
              },
              shiny,
            ),
          ),
        );
        m.part(
          'lagoon',
          (t) => {
            const xs = [-0.44, -0.3, -0.14, 0.02, 0.18, 0.32, 0.45];
            const row = (y: number, z: number, k: number) =>
              xs.map((x, i) => v(x * w * k, y, z - (i % 2) * 0.05));
            const rows = [
              row(y0 + 0.16, -0.16, 1),
              row(y0 + 0.03, -0.27, 1),
              row(y0 - 0.25, -0.33, 0.96),
              row(y0 * 0.3, -0.38, 1),
              row(0.03, -0.55, 1.1),
            ];
            for (let j = 0; j + 1 < rows.length; j++)
              for (let i = 0; i + 1 < xs.length; i++)
                facing(
                  t,
                  [rows[j]![i]!, rows[j]![i + 1]!, rows[j + 1]![i + 1]!, rows[j + 1]![i]!],
                  [0, 0.4, -1],
                );
          },
          { gloss: 1, crease: 60 },
        );
        for (let i = 0; i < 6; i++)
          m.move({ k: 'ride', way: [0, -(y0 - 0.12), -0.12], every: 1.3, phase: i / 6 }, () =>
            m.part(
              i % 2 ? 'mintice' : 'sky',
              (t) => {
                const x = (speck(i, 2) - 0.5) * w * 0.78;
                pipe(
                  t,
                  [v(x, y0 - 0.02, -0.33), v(x + 0.02, y0 - 0.14, -0.35), v(x, y0 - 0.3, -0.34)],
                  [0.008, 0.045, 0.012],
                  6,
                );
              },
              { gloss: 1, casts: false },
            ),
          );
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 13; i++)
              ball(
                t,
                (i / 12 - 0.5) * w * 1.05,
                0.05,
                -0.62 - speck(i, 4) * 0.14,
                0.09 + speck(i, 5) * 0.06,
                0.7,
                7,
                4,
              );
          },
          { gloss: 0.5 },
        );
        // Out over the parquet.
        m.part('sky', (t) => splat(t, 0, 0.009, -out * 0.72, out * 0.84, 6, 44, -0.02), {
          ...flat,
          gloss: 1,
        });
        m.part('lagoon', (t) => splat(t, 0.05, 0.015, -out * 0.66, out * 0.68, 6, 40, -0.02), {
          ...flat,
          gloss: 1,
        });
        for (let i = 0; i < 5; i++)
          m.move({ k: 'bob', way: [0.16, 0, 0], every: 1.8 + i * 0.35, phase: i * 0.3 }, () =>
            m.part(
              'snow',
              (t) => {
                const [x, z] = [(speck(i, 11) - 0.5) * out * 0.9, -out * (0.32 + speck(i, 13) * 0.72)];
                pipe(
                  t,
                  [
                    v(x - 0.2, 0.02, z),
                    v(x - 0.08, 0.02, z - 0.06),
                    v(x + 0.06, 0.02, z),
                    v(x + 0.2, 0.02, z - 0.06),
                  ],
                  0.018,
                  4,
                );
              },
              flat,
            ),
          );
        // The boat has been out since Tuesday.
        m.at({ at: [-0.35, 0.03, -out * 0.92], deg: -20 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 1.3 }, () => {
            m.part(
              'tomato',
              (t) => {
                const r = (k: number, y: number) =>
                  [
                    p(-0.52 * k, 0),
                    p(-0.3 * k, -0.2 * k),
                    p(0.34 * k, -0.2 * k),
                    p(0.42 * k, 0),
                    p(0.34 * k, 0.2 * k),
                    p(-0.3 * k, 0.2 * k),
                  ].map(([x, z]) => v(x, y, z));
                const [a, b] = [r(0.72, 0), r(1, 0.24)];
                for (let i = 0; i < 6; i++) {
                  const j = (i + 1) % 6;
                  const mx = (b[i]![0] + b[j]![0]) / 2;
                  const mz = (b[i]![2] + b[j]![2]) / 2;
                  facing(t, [a[i]!, a[j]!, b[j]!, b[i]!], [mx, -0.1, mz]);
                }
                facing(t, r(0.86, 0.17), [0, 1, 0]);
                pipe(t, [...b, b[0]!], 0.026, 5);
              },
              { gloss: 0.8, crease: 30 },
            );
            m.part(
              'walnut',
              (t) => {
                pipe(t, [v(0.02, 0.15, 0), v(0.02, 1.02, 0)], 0.02, 6);
              },
              satin,
            );
            m.part(
              'snow',
              (t) => {
                board(t, [p(0.06, 0.34), p(0.44, 0.34), p(0.06, 0.96)], -0.01, 0.02);
                board(t, [p(-0.02, 0.38), p(-0.3, 0.38), p(-0.02, 0.86)], -0.01, 0.02);
              },
              matt,
            );
            m.part(
              'sunflower',
              (t) => board(t, [p(0.02, 1.02), p(0.02, 0.92), p(-0.16, 0.97)], -0.01, 0.02),
              matt,
            );
            m.at({ at: [-0.18, 0.17, 0.02], deg: 70, scale: 0.42 }, () =>
              folk(m, {
                c: 'mist',
                belly: 'snow',
                ear: 'cat',
                muzzle: 'snow',
                arms: 'wave',
                head: () => hat(m, 'navy', 'gold', 0.13, 0.2, 0.12, 0.15),
              }),
            );
          }),
        );
        // And somebody it brought with it.
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0.75, -0.25, -out * 0.66], rate: 0.16 }, () =>
          m.at({ at: [0.75, 0.32, -out * 0.66] }, () => fish(m, 'marigold', 'butter', 0.46, 0.22, 'snow')),
        );
      },
    );
    card(m, -w / 2 - 0.42, up + 0.2);
    m.solid(-w * 0.52, w * 0.52, -0.7, 0, 1);
    m.solidRound(-0.35, -out * 0.92, 0.42, 1);
    m.place([0.35, 0, -out * 1.62], 'shop', 'stand', 180);
  },
});

/** Two pictures. The cat belongs to the first one. */
export const cats = piece({
  id: 'in_c022_2_cats',
  name: 'Cat in the next picture',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_o, m) {
    const D = 1.42;
    for (const s of [-1, 1]) m.at({ at: [(s * D) / 2, 0, 0] }, () => gilt(m, 1.05, 0.85, 0.09));
    const on = (c: string, x: number, q: readonly P2[], z = -0.03) =>
      m.part(
        c,
        (t) =>
          board(
            t,
            q.map(([a, b]) => p(a + x, b)),
            z,
            0.01,
          ),
        flat,
      );
    const box4 = (x0: number, x1: number, y0: number, y1: number): P2[] => [
      p(x0, y0),
      p(x1, y0),
      p(x1, y1),
      p(x0, y1),
    ];
    // “Cat on a cushion”: the cushion, and where the cat was.
    const A = D / 2;
    on('wine', A, box4(-0.53, 0.53, -0.43, 0.43));
    on(
      'sunflower',
      A,
      [p(-0.4, -0.32), p(0.4, -0.32), p(0.46, -0.2), p(0.38, -0.06), p(-0.38, -0.06), p(-0.46, -0.2)],
      -0.036,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * 6.28318;
          const [x, y] = [A + cos(a) * 0.27, 0.08 + sin(a) * 0.2];
          board(t, round(5, 0.014, x, y), -0.042, 0.008);
        }
      },
      flat,
    );
    // “The Mountains”: very quiet, usually.
    const B = -D / 2;
    on('sky', B, box4(-0.53, 0.53, -0.43, 0.43));
    on('dusk', B, [p(-0.53, -0.2), p(-0.3, 0.2), p(-0.12, -0.02), p(0.14, 0.32), p(0.53, -0.16)], -0.035);
    on(
      'snow',
      B,
      [p(0.02, 0.17), p(0.14, 0.32), p(0.27, 0.17), p(0.19, 0.13), p(0.13, 0.18), p(0.08, 0.12)],
      -0.04,
    );
    on('meadow', B, box4(-0.53, 0.53, -0.43, -0.16), -0.04);
    m.toy(
      {
        name: 'cat',
        kind: 'switch',
        sound: 'meow',
        says: [
          'She prefers the view.',
          'It’s called “Cat on a Cushion”. It’s out of date.',
          'We’ve written to the artist. She’s written to the cat.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [D, 0.12, 0], time: 1 }, () => {
          m.at({ at: [B, -0.13, -0.05], scale: 1.05 }, () => {
            const part = (c: string, q: readonly P2[], z: number) =>
              m.part(c, (t) => board(t, q, z, 0.03, 0.006), matt);
            part(
              'ginger',
              Array.from({ length: 16 }, (_, i) =>
                p(cos((i / 16) * 6.28318) * 0.27 + 0.04, sin((i / 16) * 6.28318) * 0.145),
              ),
              -0.01,
            );
            part('ginger', round(14, 0.12, -0.2, 0.07), -0.03);
            for (const s of [-1, 1])
              part(
                'ginger',
                [p(-0.2 + s * 0.03, 0.15), p(-0.2 + s * 0.11, 0.13), p(-0.2 + s * 0.095, 0.25)],
                -0.03,
              );
            part('ginger-', [p(0.06, 0.13), p(0.1, 0.13), p(0.1, 0.02), p(0.07, 0.0)], -0.024);
            part('ginger-', [p(0.17, 0.115), p(0.21, 0.1), p(0.19, 0.0), p(0.17, 0.0)], -0.024);
            m.part(
              'ginger',
              (t) =>
                pipe(t, bend([0.28, -0.04, -0.01], [0.36, -0.2, -0.02], [-0.02, -0.15, -0.04], 6), 0.034, 6),
              matt,
            );
            part('snow', round(10, 0.055, -0.2, 0.03), -0.045);
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1])
                  soft(
                    t,
                    -0.2 + s * 0.05 - 0.022,
                    -0.2 + s * 0.05 + 0.022,
                    0.085,
                    0.094,
                    -0.046,
                    -0.028,
                    0.002,
                  );
              },
              flat,
            );
            part('flamingo', round(6, 0.014, -0.2, 0.05), -0.055);
          });
        }),
    );
    card(m, A, -0.68);
    card(m, B, -0.68);
  },
});

/** The guard, on duty; and over him, “Man Asleep”, which is thought to be a likeness. */
export const guard = piece({
  id: 'in_c022_2_guard',
  name: 'Guard, asleep under “Asleep”',
  shelf: 'show',
  zero: 'back',
  params: {},
  build(_o, m) {
    const sleeper = () => {
      folk(m, {
        c: 'coffee',
        ear: 'none',
        muzzle: 'crema',
        sit: true,
        asleep: true,
        arms: 'front',
        fat: 1.22,
        body: () => {
          m.part(
            'navy',
            (t) => lathe(t, [p(0.27, 0.06), p(0.275, 0.2), p(0.25, 0.36), p(0.16, 0.51), p(0, 0.55)], 14),
            satin,
          );
          m.part(
            'gold',
            (t) => {
              for (let i = 0; i < 3; i++) ball(t, 0, 0.2 + i * 0.1, -0.275 + i * 0.03, 0.02, 1, 6, 4);
            },
            shiny,
          );
        },
        head: () => {
          m.part(
            'navy',
            (t) => {
              lathe(t, [p(0.18, 0.12), p(0.24, 0.22), p(0.16, 0.26), p(0, 0.26)], 14);
              soft(t, -0.14, 0.14, 0.1, 0.13, -0.3, -0.13, 0.01);
            },
            satin,
          );
          m.part('gold', (t) => ball(t, 0, 0.18, -0.21, 0.03, 1, 7, 4), shiny);
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(s * 0.05, -0.1, -0.23), v(s * 0.06, -0.26, -0.24)], [0.024, 0.008], 6);
            },
            shiny,
          );
          m.part(
            'birch',
            (t) => {
              for (const s of [-1, 1])
                for (let i = 0; i < 3; i++)
                  pipe(
                    t,
                    bend(
                      [s * 0.02, -0.06, -0.24],
                      [s * 0.12, -0.04 - i * 0.02, -0.27],
                      [s * 0.2, -0.13 - i * 0.03, -0.2],
                      3,
                    ),
                    [0.024, 0.02, 0.01],
                    5,
                  );
            },
            matt,
          );
        },
      });
    };
    // His chair.
    m.part(
      'red',
      (t) => {
        soft(t, -0.36, 0.36, 0.38, 0.5, -0.82, -0.18, 0.05);
        soft(t, -0.36, 0.36, 0.48, 1.2, -0.26, -0.14, 0.06);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        for (const x of [-1, 1])
          for (const z of [-0.76, -0.2])
            lathe(t, [p(0, 0), p(0.03, 0.02), p(0.045, 0.38), p(0, 0.38)], 8, x * 0.3, z);
      },
      shiny,
    );
    m.toy(
      {
        name: 'guard',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'Hnnnk— NO FLASH! …zzz.',
          'He’s guarding with his eyes shut. It’s harder.',
          'He’s part of the exhibition. Since lunch.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.5, -0.5], by: 0.05, every: 2.4 }, () =>
          m.at({ at: [0, 0.5, -0.5], scale: 1.12 }, () => sleeper()),
        );
        for (let i = 0; i < 3; i++)
          m.move(
            { k: 'ride', way: [0.34, 0.6, 0], every: 3, phase: i / 3 },
            () =>
              m.part(
                'sky',
                (t) => {
                  const [x, y, s] = [0.28, 1.42, 0.075];
                  board(
                    t,
                    [
                      p(x - s, y + s),
                      p(x + s, y + s),
                      p(x + s, y + s * 0.5),
                      p(x - s * 0.25, y - s * 0.5),
                      p(x + s, y - s * 0.5),
                      p(x + s, y - s),
                      p(x - s, y - s),
                      p(x - s, y - s * 0.5),
                      p(x + s * 0.25, y + s * 0.5),
                      p(x - s, y + s * 0.5),
                    ],
                    -0.62,
                    0.02,
                  );
                },
                { glow: 0.5, casts: false },
              ),
            false,
          );
      },
    );
    // The painting.
    m.at({ at: [0, 2.55, 0] }, () => {
      gilt(m, 1.15, 1.25, 0.12);
      m.part(
        'moss',
        (t) => board(t, [p(-0.58, -0.63), p(0.58, -0.63), p(0.58, 0.63), p(-0.58, 0.63)], -0.03, 0.02),
        flat,
      );
      m.at({ at: [0, -0.62, -0.04] }, () => {
        const P = (c: string, q: readonly P2[], z: number) =>
          m.part(c, (t) => board(t, q, z, 0.01, 0.002), flat);
        P('red', [p(-0.36, 0.02), p(0.36, 0.02), p(0.34, 0.75), p(-0.34, 0.75)], 0);
        P(
          'navy',
          [p(-0.3, 0.02), p(0.3, 0.02), p(0.3, 0.3), p(0.18, 0.52), p(-0.18, 0.52), p(-0.3, 0.3)],
          -0.008,
        );
        P('coffee', round(16, 0.24, 0, 0.7), -0.014);
        P('crema', round(12, 0.12, 0, 0.62), -0.02);
        P('birch', [p(0, 0.66), p(0.24, 0.6), p(0.2, 0.5), p(0, 0.6), p(-0.2, 0.5), p(-0.24, 0.6)], -0.026);
        P('navy', [p(-0.25, 0.82), p(0.25, 0.82), p(0.22, 0.98), p(-0.22, 0.98)], -0.022);
        P('ink', [p(-0.13, 0.735), p(-0.05, 0.735), p(-0.05, 0.75), p(-0.13, 0.75)], -0.026);
        P('ink', [p(0.05, 0.735), p(0.13, 0.735), p(0.13, 0.75), p(0.05, 0.75)], -0.026);
        P('gold', round(7, 0.03, 0, 0.9), -0.03);
      });
    });
  },
});

/** A mop and a bucket, on a plinth, with a rope round. It is worth a great deal. Or it is a mop. */
export const mop = piece({
  id: 'in_c022_2_mop',
  name: '“Mop, With Bucket”',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'snow',
      (t) => {
        soft(t, -0.42, 0.42, 0, 0.6, -0.42, 0.42, 0.02);
        soft(t, -0.47, 0.47, 0.58, 0.66, -0.47, 0.47, 0.02);
      },
      satin,
    );
    m.at({ at: [0, 0.34, -0.42] }, () => card(m, 0, 0));
    m.toy(
      {
        name: 'mop',
        kind: 'once',
        secs: 2.6,
        sound: 'splash',
        says: [
          '“Mop, With Bucket.” Four million.',
          'It’s about loneliness. And the leak.',
          'Has anyone seen the mop? …Ah.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.1, 0.66, 0], by: 0.08, every: 0.6 }, () => {
          m.part(
            'sunflower',
            (t) =>
              lathe(
                t,
                [
                  p(0, 0.66),
                  p(0.2, 0.66),
                  p(0.27, 1.0),
                  p(0.28, 1.02),
                  p(0.25, 1.02),
                  p(0.23, 0.92),
                  p(0, 0.92),
                ],
                16,
                0.08,
                0,
              ),
            satin,
          );
          m.part('pool', (t) => disc(t, 0.08, 0.95, 0, 0.235, 14), shiny);
          m.part('larch', (t) => pipe(t, [v(0.02, 0.9, 0), v(-0.34, 1.95, 0.05)], 0.024, 6), satin);
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 9; i++) {
                const a = i * 0.7;
                pipe(
                  t,
                  bend(
                    [-0.33, 1.9, 0.05],
                    [-0.38 + cos(a) * 0.16, 2.06, 0.05 + sin(a) * 0.14],
                    [-0.38 + cos(a) * 0.2, 1.74 + (i % 3) * 0.04, 0.05 + sin(a) * 0.17],
                    4,
                  ),
                  [0.03, 0.036, 0.034, 0.02],
                  5,
                );
              }
            },
            matt,
          );
          m.part('tomato', (t) => ball(t, -0.33, 1.92, 0.05, 0.06, 0.8, 8, 4), satin);
        }),
    );
    m.place([-0.85, 0, -0.55], 'shop', 'stand', -130);
  },
});

/** The statue. It has never moved. Ask anybody who was looking at it. */
export const statue = piece({
  id: 'in_c022_2_statue',
  name: 'Statue that was sitting down',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'cream2',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.42, 20, 0.02);
        drum(t, 0, 0, 0.12, 0.6, 0.32, 20, 0.01);
        drum(t, 0, 0, 0.6, 0.72, 0.4, 20, 0.02);
      },
      satin,
    );
    const S = 'mist';
    m.toy(
      {
        name: 'statue',
        kind: 'once',
        secs: 2.2,
        sound: 'boing',
        says: ['…', 'I didn’t move. You moved.', 'Shh. I’m Roman.'],
      },
      () =>
        m.at({ at: [0, 0.72, 0], scale: 1.15 }, () =>
          m.move({ k: 'open', way: [0, 0.1, 0], time: 0.15 }, () => {
            m.part(
              S,
              (t) => {
                // A hen, noble, in a toga and laurels.
                ball(t, 0, 0.36, 0.03, 0.24, 1.1, 14, 8);
                pipe(t, [v(0, 0.5, -0.02), v(0, 0.78, -0.06)], [0.17, 0.12], 11);
                ball(t, 0, 0.86, -0.07, 0.15, 1, 12, 7);
                for (let i = 0; i < 3; i++)
                  ball(t, 0, 1.0 + (i === 1 ? 0.03 : 0), -0.13 + i * 0.07, 0.05, 1.2, 7, 4);
                for (const s of [-1, 1]) {
                  drum(t, s * 0.09, 0, 0, 0.16, 0.03, 7, 0.006);
                  soft(t, s * 0.09 - 0.05, s * 0.09 + 0.05, 0, 0.03, -0.12, 0.05, 0.01);
                }
                for (let i = 0; i < 4; i++)
                  pipe(
                    t,
                    bend(
                      [-0.17, 0.62 - i * 0.07, -0.08],
                      [0, 0.5 - i * 0.085, -0.26],
                      [0.22, 0.42 - i * 0.08, -0.1],
                      5,
                    ),
                    0.032,
                    6,
                  );
                pipe(
                  t,
                  bend([0.2, 0.46, 0], [0.42, 0.5, -0.06], [0.42, 0.82, -0.12], 5),
                  [0.08, 0.075, 0.065, 0.05, 0.04, 0.02],
                  8,
                );
              },
              { gloss: 0.7 },
            );
            m.at({ at: [0, 0.85, -0.2], lean: -90 }, () =>
              m.part('mist', (t) => lathe(t, [p(0.05, 0), p(0, 0.12)], 7), satin),
            );
            m.part(
              'gold',
              (t) => {
                for (const s of [-1, 1])
                  for (let i = 0; i < 4; i++)
                    ball(t, s * (0.06 + i * 0.03), 0.99 - i * 0.03, -0.15 + i * 0.05, 0.034, 0.6, 6, 3);
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.065, 0.89, -0.19, 0.034, 1, 7, 4);
              },
              satin,
            );
            m.move({ k: 'flicker', at: [0.0, 0.89, -0.2], by: 0, rate: 0 }, () =>
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.066, 0.888, -0.217, 0.016, 1, 6, 3);
                },
                shiny,
              ),
            );
          }),
        ),
    );
    m.place([0.85, 0, -0.5], 'shop', 'stand', 120);
  },
});

/** “Nearly”. It took nine years, and the snail was not in the plans. */
export const nearly = piece({
  id: 'in_c022_2_nearly',
  name: 'Something nearly falling over',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0, 0.1, 0.66, 24, 0.02);
        drum(t, 0, 0, 0.1, 0.18, 0.56, 24, 0.02);
      },
      satin,
    );
    m.toy(
      {
        name: 'the balancing one',
        kind: 'once',
        secs: 3.2,
        sound: 'boing',
        says: ['Nobody breathe.', 'It’s called “Nearly”.', 'It took nine years. The snail took ten.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.18, 0], by: 0.09, every: 0.8 }, () => {
          m.part('blue', (t) => ball(t, 0, 0.5, 0, 0.33, 1, 18, 10), shiny);
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.83, 0], by: -0.16, every: 0.8 }, () => {
            m.at({ at: [0, 0.82, 0], deg: 14, tip: 4 }, () => {
              m.part('sunflower', (t) => soft(t, -0.72, 0.62, 0, 0.13, -0.2, 0.2, 0.03), satin);
              // The snail, on the long end, which is why it stays up.
              m.at({ at: [-0.56, 0.13, 0] }, () => {
                m.part(
                  'lime',
                  (t) => {
                    pipe(t, [v(0.16, 0.03, 0), v(-0.06, 0.04, 0), v(-0.14, 0.13, 0)], [0.02, 0.045, 0.05], 7);
                    for (const z of [-0.03, 0.03])
                      pipe(t, [v(-0.14, 0.15, z), v(-0.18, 0.25, z * 1.6)], 0.012, 4);
                  },
                  satin,
                );
                m.part('flamingo', (t) => ball(t, 0.05, 0.15, 0, 0.12, 1, 12, 7), shiny);
                m.part(
                  'ink',
                  (t) => {
                    for (const z of [-0.048, 0.048]) ball(t, -0.182, 0.26, z, 0.024, 1, 6, 4);
                  },
                  shiny,
                );
              });
            });
            m.at({ at: [0.1, 0.96, 0], deg: 32, tip: 5 }, () => {
              m.part('red', (t) => soft(t, -0.22, 0.22, 0, 0.44, -0.22, 0.22, 0.04), satin);
              m.at({ at: [-0.02, 0.44, 0], tip: -7 }, () => {
                m.part(
                  'teal',
                  (t) => lathe(t, [p(0, 0), p(0.24, 0), p(0.24, 0.03), p(0.02, 0.5), p(0, 0.5)], 18),
                  satin,
                );
                m.part('marigold', (t) => ball(t, 0, 0.58, 0, 0.11, 1, 12, 7), shiny);
              });
            });
          });
        }),
    );
    m.place([0.35, 0, -1.05], 'shop', 'stand', 165);
  },
});

/** Shapes, on wires. They mean whatever you had for breakfast. */
export const mobile = piece({
  id: 'in_c022_2_mobile',
  name: 'Mobile',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How low', 0.5, 0.2, 2, 0.1), s: size('How big', 1, 0.5, 2, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'mobile',
        on: true,
        sound: 'chime',
        says: ['It’s untitled. It’s also unfinished. It’s also an egg.', 'Blow on it. Everybody does.'],
      },
      () => {
        const y = -o.drop;
        m.part('ink', (t) => pipe(t, [v(0, 0, 0), v(0, y, 0)], 0.008, 4));
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.05 }, () => {
          m.part(
            'ink',
            (t) => {
              pipe(
                t,
                bend([-0.95 * o.s, y - 0.1, 0], [0, y + 0.14, 0], [0.8 * o.s, y - 0.05, 0], 6),
                0.012,
                5,
              );
              pipe(t, [v(-0.95 * o.s, y - 0.1, 0), v(-0.95 * o.s, y - 0.4, 0)], 0.007, 3);
              pipe(t, [v(0.8 * o.s, y - 0.05, 0), v(0.8 * o.s, y - 0.45, 0)], 0.007, 3);
            },
            shiny,
          );
          m.part(
            'tomato',
            (t) => board(t, round(18, 0.27 * o.s, -0.95 * o.s, y - 0.64), -0.02, 0.04, 0.01),
            satin,
          );
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0.8 * o.s, 0, 0], rate: -0.13 }, () => {
            const X = 0.8 * o.s;
            m.part(
              'ink',
              (t) => {
                pipe(
                  t,
                  [v(X - 0.42 * o.s, y - 0.5, 0), v(X, y - 0.42, 0), v(X + 0.42 * o.s, y - 0.5, 0)],
                  0.011,
                  5,
                );
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [
                      v(X + s * 0.42 * o.s, y - 0.5, 0),
                      v(X + s * 0.42 * o.s, y - 0.66 - (s > 0 ? 0.16 : 0), 0),
                    ],
                    0.007,
                    3,
                  );
              },
              shiny,
            );
            m.part(
              'sunflower',
              (t) =>
                board(
                  t,
                  [p(X - 0.62 * o.s, y - 0.98), p(X - 0.24 * o.s, y - 0.92), p(X - 0.42 * o.s, y - 0.62)],
                  -0.02,
                  0.04,
                  0.01,
                ),
              satin,
            );
            m.part('blue', (t) => ball(t, X + 0.42 * o.s, y - 0.98, 0, 0.13 * o.s, 1.35, 11, 7), shiny);
          });
        });
      },
    );
  },
});

/** A picture of anything, properly framed, with its card. */
export const picture = piece({
  id: 'in_c022_2_picture',
  name: 'Gilt picture',
  shelf: 'walls',
  zero: 'wall',
  params: {
    k: count('Which', 0, 0, 2),
    w: size('Width', 1.1, 0.5, 2.4, 0.05),
    h: size('Height', 1.1, 0.5, 2.4, 0.05),
    c: skin('butter'),
  },
  build(o, m) {
    const { w, h } = o;
    gilt(m, w, h, 0.09);
    m.part(
      o.c,
      (t) => board(t, [p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2), p(-w / 2, h / 2)], -0.03, 0.02),
      flat,
    );
    const on = (c: string, q: readonly P2[], z = -0.04) =>
      m.part(
        c,
        (t) =>
          board(
            t,
            q.map(([x, y]) => p((x * w) / 2, (y * h) / 2)),
            z,
            0.012,
          ),
        flat,
      );
    if (o.k === 0) {
      // Squares and stripes, all very sure of themselves.
      on('tomato', [p(-0.9, 0.1), p(-0.1, 0.1), p(-0.1, 0.9), p(-0.9, 0.9)]);
      on('blue', [p(0.35, -0.9), p(0.9, -0.9), p(0.9, -0.3), p(0.35, -0.3)]);
      on('sunflower', [p(-0.9, -0.9), p(-0.45, -0.9), p(-0.45, -0.5), p(-0.9, -0.5)]);
      on('ink', [p(-0.04, -1), p(0.06, -1), p(0.06, 1), p(-0.04, 1)], -0.044);
      on('ink', [p(-1, -0.05), p(1, -0.05), p(1, 0.05), p(-1, 0.05)], -0.046);
      on('ink', [p(0.24, -1), p(0.31, -1), p(0.31, 0), p(0.24, 0)], -0.045);
    } else if (o.k === 1) {
      // A sausage, by a master.
      m.part(
        'tomato',
        (t) =>
          pipe(
            t,
            bend([-w * 0.3, h * 0.1, -0.05], [0, -h * 0.28, -0.05], [w * 0.3, h * 0.1, -0.05], 7),
            h * 0.09,
            7,
          ),
        satin,
      );
      m.part(
        'snow',
        (t) => pipe(t, bend([-w * 0.2, 0, -0.09], [0, -h * 0.2, -0.12], [w * 0.2, 0, -0.09], 5), 0.012, 4),
        shiny,
      );
    } else if (o.k === 2) {
      // Three eyes and a nose: a portrait.
      on('flamingo', round(14, 0.72));
      on('teal', [p(-0.1, 0.72), p(0.72, 0.4), p(0.72, -0.4), p(0.1, -0.72), p(0.2, 0)], -0.045);
      on('marigold', [p(-0.06, 0.3), p(0.34, -0.2), p(-0.06, -0.2)], -0.05);
      m.at({ at: [0, 0, -0.045] }, () => {
        eyes(m, -w * 0.02, h * 0.14, 0, w * 0.15, w * 0.07);
        eyes(m, w * 0.28, h * 0.02, 0, 0.001, w * 0.05);
      });
      on('red', [p(-0.4, -0.45), p(0.2, -0.38), p(-0.05, -0.55)], -0.05);
    }
    card(m, w / 2 + 0.32, -h / 2 + 0.05);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C022-2',
  name: 'Gallery',
  w: 9.4,
  d: 6.6,
  h: 4,
  floor: 'parquet',
  paper: 'plain',
  paint: {
    floor: 'larch',
    floor2: 'oak',
    wall: 'milk',
    wall2: 'milk',
    trim: 'gold',
    one: 'navy',
    two: 'red',
    three: 'sunflower',
    wood: 'walnut',
    metal: 'gold',
  },
  says: [
    'I don’t know much about art, but my socks are wet.',
    'Is that part of it? Are we part of it?',
    'He painted it in an afternoon. It took a week to stop.',
    'Please do not feed the statue.',
    'Shh. The guard’s asleep. He’s very lifelike.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -2.9, w: 1.5, h: 2.7, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 1.1, w: 3.8, h: 2.2, up: 0.6, c: 'gold' },
  ],
  pieces: [
    { p: 'in_c022_2_sea', wall: ['back', -1.6], o: { w: 2.8, h: 1.6, up: 1.1, out: 2.5 } },
    { p: 'in_c022_2_guard', wall: ['back', 1.35] },
    { p: 'in_c022_2_cats', wall: ['left', 0.6, 2.35] },
    { p: 'in_c022_2_picture', wall: ['left', -1.85, 2.2], o: { k: 0, w: 1.2, h: 1.5, c: 'snow' } },
    { p: 'in_c022_2_picture', wall: ['back', 3.45, 2.6], o: { k: 2, w: 1.1, h: 1.35, c: 'butter' } },
    { p: 'in_c022_2_mop', at: [3.65, 0, -0.55], deg: -24 },
    { p: 'in_c022_2_statue', at: [-3.55, 0, 0.35], deg: 20 },
    { p: 'in_c022_2_nearly', at: [-0.7, 0, -1.2], deg: -8 },
    { p: 'in_bench', at: [2.6, 0, -2.1], deg: 180, o: { w: 1.7, skin: 'red' } },
    {
      p: 'in_till',
      at: [-3.65, 0, -1.75],
      deg: 62,
      o: { w: 1.2, skin: 'navy', top: 'gold', kind: 'old', front: 'star' },
    },
    { p: 'in_c022_2_mobile', at: [2.9, 0, -0.5], o: { drop: 0.4, s: 1 } },
    { p: 'in_pendant', at: [1.6, 0, 1.3], o: { kind: 'cone', skin: 'ink', drop: 0.5, power: 1.2 } },
    { p: 'in_pendant', at: [-1.35, 0, 1.3], o: { kind: 'cone', skin: 'ink', drop: 0.5, power: 1.2 } },
    { p: 'in_pendant', at: [-2.9, 0, -0.4], o: { kind: 'cone', skin: 'ink', drop: 0.5, power: 1 } },
  ],
};
export default room;

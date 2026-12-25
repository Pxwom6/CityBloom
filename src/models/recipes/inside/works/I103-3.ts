import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { steam } from '../../../kit/shelves/insideHome';
import { appears, beltOf, flat, folk, lit, patch, shiny, someone, TAU } from './_works-one';

/** The foundry: rivers of orange, daisies and keys and gnomes to pour them into, and toast on a very long fork. */

/** A garden gnome, a metre tall at 1: all one metal, or in his best. */
function gnomeOn(m: RoomMaker, c: string, painted = false): void {
  const g = { gloss: painted ? 0.5 : 1 };
  m.part(
    painted ? 'pool' : c,
    (t) => lathe(t, [p(0, 0.06), p(0.24, 0.08), p(0.25, 0.2), p(0.18, 0.42), p(0.1, 0.5), p(0, 0.52)], 14),
    g,
  );
  m.part(
    painted ? 'walnut' : c,
    (t) => {
      for (const s of [-1, 1]) soft(t, s * 0.11 - 0.08, s * 0.11 + 0.08, 0, 0.12, -0.24, 0.02, 0.04);
      lathe(t, [p(0.255, 0.2), p(0.262, 0.23), p(0.24, 0.27)], 14);
    },
    g,
  );
  m.part(
    painted ? 'peach' : c,
    (t) => {
      ball(t, 0, 0.58, -0.02, 0.135, 0.95, 11, 7);
      ball(t, 0, 0.56, -0.16, 0.042, 1, 7, 4);
      for (const s of [-1, 1]) ball(t, s * 0.235, 0.26, -0.1, 0.05, 1, 7, 4);
    },
    g,
  );
  m.part(
    painted ? 'pool' : c,
    (t) => {
      for (const s of [-1, 1])
        pipe(t, [v(s * 0.13, 0.44, 0), v(s * 0.24, 0.34, -0.02), v(s * 0.235, 0.28, -0.08)], 0.055, 7);
    },
    g,
  );
  m.part(
    painted ? 'snow' : c,
    (t) => {
      ball(t, 0, 0.44, -0.1, 0.13, 1.2, 10, 6);
      pipe(t, [v(0, 0.42, -0.14), v(0, 0.22, -0.2)], [0.1, 0.01], 8);
    },
    g,
  );
  m.part(
    painted ? 'tomato' : `${c}+`,
    (t) => {
      lathe(t, [p(0, 0.63), p(0.155, 0.63), p(0.15, 0.68), p(0.08, 0.86), p(0, 1.03)], 14, 0, 0);
    },
    g,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.05, 0.605, -0.142, 0.016, 1.2, 6, 4);
    },
    shiny,
  );
}

const daisy = (r: number): P2[] =>
  Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * TAU;
    const k = r * (0.72 + 0.28 * cos(a * 8));
    return p(cos(a) * k, sin(a) * k);
  });
const key = (t: Tris, s: number, y: number): void => {
  patch(t, round(14, s * 0.24, -s * 0.3, 0), y);
  patch(t, [p(-s * 0.1, -s * 0.07), p(s * 0.52, -s * 0.07), p(s * 0.52, s * 0.07), p(-s * 0.1, s * 0.07)], y);
  patch(t, [p(s * 0.36, s * 0.05), p(s * 0.52, s * 0.05), p(s * 0.52, s * 0.24), p(s * 0.36, s * 0.24)], y);
  patch(t, [p(s * 0.16, s * 0.05), p(s * 0.26, s * 0.05), p(s * 0.26, s * 0.19), p(s * 0.16, s * 0.19)], y);
};
const gnomeFlat = (t: Tris, s: number, y: number): void => {
  patch(t, [p(0, -s * 0.52), p(s * 0.17, -s * 0.14), p(-s * 0.17, -s * 0.14)], y);
  patch(t, round(12, s * 0.15, 0, -s * 0.06), y);
  patch(t, [p(-s * 0.14, 0), p(s * 0.14, 0), p(s * 0.24, s * 0.42), p(-s * 0.24, s * 0.42)], y);
};

/** The furnace's mouth, the river out of it, and what it is let into: daisy, key, gnome, daisy. */
export const river = piece({
  id: 'in_i103_3_river',
  name: 'Furnace and its river',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 6.2, 3, 8, 0.1), skin: skin('slate') },
  build(o, m) {
    const { l } = o;
    const [R, y] = [1.55, 0.86];
    // A great soot-black pot-belly of a furnace, its mouth to the front left of the river.
    m.part(
      'soot',
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(R * 1.02, 0),
            p(R * 1.05, 0.3),
            p(R, 1.2),
            p(R * 0.86, 2.0),
            p(R * 0.5, 2.55),
            p(R * 0.34, 2.75),
            p(R * 0.34, 4.1),
            p(0, 4.1),
          ],
          24,
        );
      },
      { gloss: 0.5 },
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const [h, k] of [
          [0.3, 1.055],
          [1.35, 0.99],
          [2.12, 0.84],
        ] as const)
          hoop(t, 0, h, 0, R * k, 0.055, 24, 6);
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * TAU;
          ball(t, cos(a) * R * 1.05, 0.42, sin(a) * R * 1.05, 0.05, 1, 6, 4);
        }
      },
      shiny,
    );
    const mouthOf = (k: number): P2[] => [
      p(-0.78 * k, y - 0.1),
      ...Array.from({ length: 11 }, (_, i) =>
        p(-cos((i / 10) * Math.PI) * 0.78 * k, y + 0.42 + sin((i / 10) * Math.PI) * 0.62 * k),
      ),
      p(0.78 * k, y - 0.1),
    ];
    m.part('brick', (t) => board(t, mouthOf(1.28), -R - 0.16, 0.7, 0.04), { gloss: 0.15 });
    m.part('tangerine', (t) => board(t, mouthOf(1), -R - 0.18, 0.05), { ...flat, glow: 0.8 });
    m.move({ k: 'flicker', at: [0, y, -R - 0.2], by: 0.1, rate: 0.35 }, () =>
      m.part('neonyellow', (t) => board(t, mouthOf(0.68), -R - 0.2, 0.03), { ...flat, glow: 1 }),
    );
    // Its teeth, and two round windows over them: it can't help its face.
    m.part(
      'gunmetal',
      (t) => {
        for (const s of [-1, 1]) board(t, round(16, 0.24, s * 0.52, 2.0), -R * 0.86 - 0.1, 0.2, 0.03);
      },
      shiny,
    );
    m.part(
      'flame',
      (t) => {
        for (const s of [-1, 1]) board(t, round(14, 0.16, s * 0.52, 2.0), -R * 0.86 - 0.12, 0.03);
      },
      { ...flat, glow: 1 },
    );
    m.lamp([0.2, y + 0.4, -R - 1.1], 'flame', 2.2, 7);
    m.solidRound(0, 0, R * 1.05, 2.6);
    // The river, in a stone gutter on legs.
    const z = -R - 0.75;
    const way: V3[] = [
      v(0, y, -R - 0.1),
      v(-0.1, y - 0.02, -R - 0.45),
      v(-0.7, y - 0.06, z),
      v(-l, y - 0.22, z),
    ];
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i + 1 < way.length; i++)
          for (const s of [-1, 1]) {
            const [a, b] = [way[i]!, way[i + 1]!];
            const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
            const q = Math.sqrt(dx * dx + dz * dz) || 1;
            const [nx, nz] = [(-dz / q) * 0.27 * s, (dx / q) * 0.27 * s];
            pipe(t, [v(a[0] + nx, a[1] + 0.02, a[2] + nz), v(b[0] + nx, b[1] + 0.02, b[2] + nz)], 0.085, 6);
          }
        for (let i = 0; i < 4; i++) {
          const x = -1 - (i * (l - 1.3)) / 3;
          soft(t, x - 0.1, x + 0.1, 0, y - 0.18 - (i * 0.16) / 3, z - 0.26, z + 0.26, 0.03, true);
        }
        soft(t, -l - 0.06, -0.55, y - 0.36, y - 0.24, z - 0.3, z + 0.3, 0.03);
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'river',
        on: true,
        sound: 'bubbles',
        says: [
          'It’s the only river you can iron with.',
          'No fishing. We’ve had to say it.',
          'It’s like custard, only the other way about.',
        ],
      },
      () => {
        m.part(
          'flame',
          (t) => {
            for (let i = 0; i + 1 < way.length; i++) {
              const [a, b] = [way[i]!, way[i + 1]!];
              const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
              const q = Math.sqrt(dx * dx + dz * dz) || 1;
              const [nx, nz] = [(-dz / q) * 0.25, (dx / q) * 0.25];
              facing(
                t,
                [
                  v(a[0] + nx, a[1] + 0.03, a[2] + nz),
                  v(b[0] + nx, b[1] + 0.03, b[2] + nz),
                  v(b[0] - nx, b[1] + 0.03, b[2] - nz),
                  v(a[0] - nx, a[1] + 0.03, a[2] - nz),
                ],
                [0, 1, 0],
              );
            }
          },
          { ...flat, glow: 1 },
        );
        for (let i = 0; i < 7; i++)
          m.move({ k: 'ride', way: [-(l - 0.95), -0.155, 0], every: 5, phase: i / 7 }, () =>
            m.part(
              i % 2 ? 'neonyellow' : 'butter',
              (t) =>
                patch(
                  t,
                  round(9, 0.13, -0.8, z + ((i * 3) % 5) * 0.06 - 0.12).map(([a, b]) =>
                    p((a + 0.8) * 1.9 - 0.8, b),
                  ),
                  y - 0.02,
                ),
              { ...flat, glow: 1 },
            ),
          );
        m.lamp([-l * 0.72, y + 0.45, z - 0.3], 'flame', 1.5, 4.6);
      },
    );
    m.solid(-l - 0.1, 0.4, z - 0.32, z + 0.32, y);
    // The moulds before it, and the gate over each.
    const n = 4;
    for (let i = 0; i < n; i++) {
      const x = -1.35 - (i * (l - 2)) / (n - 1);
      const h = 0.42;
      const zz = z - 0.95;
      m.part(
        'oak',
        (t) => {
          for (const s of [-1, 1]) {
            soft(t, x - 0.6, x + 0.6, 0, h + 0.06, zz + s * 0.5 - 0.05, zz + s * 0.5 + 0.05, 0.02);
            soft(t, x + s * 0.56 - 0.05, x + s * 0.56 + 0.05, 0, h + 0.06, zz - 0.5, zz + 0.5, 0.02);
          }
        },
        { gloss: 0.3 },
      );
      m.part('straw', (t) => box(t, x - 0.55, x + 0.55, 0.05, h, zz - 0.48, zz + 0.48, ['y-']), flat);
      const draw = (t: Tris, up: number, k: number) =>
        m.at({}, () => {
          const q: Tris = [];
          if (i % 3 === 0) patch(q, daisy(0.4 * k), up);
          else if (i === 1) key(q, 0.8 * k, up);
          else gnomeFlat(q, 0.84 * k, up);
          for (let j = 0; j < q.length; j += 3) t.push(q[j]! + x, q[j + 1]!, q[j + 2]! + zz);
        });
      m.part('soot', (t) => draw(t, h + 0.012, 1.08), flat);
      m.toy(
        {
          name: ['daisy mould', 'key mould', 'gnome mould', 'daisy mould'][i]!,
          kind: 'once',
          secs: 5,
          sound: 'sizzle',
          note: i * 2,
          says: [
            ['Pour! …and that’s a daisy.', 'He loves me. He loves me not. Clang.'],
            ['It’s the key to the key cupboard.', 'Careful. It opens something.'],
            ['One gnome, coming up. Head first.', 'He’ll want a fishing rod.'],
            ['Another daisy. It’s a daisy sort of day.', 'You can’t press these. They press you.'],
          ][i],
        },
        () => {
          m.move({ k: 'open', way: [0, 0.32, 0] }, () =>
            m.part(
              'chrome',
              (t) => {
                soft(t, x - 0.14, x + 0.14, y - 0.3, y + 0.16, z - 0.38, z - 0.33, 0.02);
                pipe(t, [v(x, y + 0.14, z - 0.355), v(x, y + 0.36, z - 0.355)], 0.022, 5);
                ball(t, x, y + 0.4, z - 0.355, 0.055, 1, 7, 4);
              },
              shiny,
            ),
          );
          appears(m, [x, y - 0.1, z - 0.3], () =>
            m.part(
              'flame',
              (t) =>
                pipe(
                  t,
                  bend([x, y - 0.06, z - 0.3], [x, y - 0.04, z - 0.62], [x, h + 0.02, z - 0.68], 5),
                  0.07,
                  7,
                ),
              lit,
            ),
          );
          m.at({ at: [x, h, zz] }, () =>
            appears(m, [0, 0.03, 0], () =>
              m.part(
                'flame',
                (t) => {
                  const q: Tris = [];
                  if (i % 3 === 0) patch(q, daisy(0.4), 0.035);
                  else if (i === 1) key(q, 0.8, 0.035);
                  else gnomeFlat(q, 0.84, 0.035);
                  t.push(...q);
                },
                { ...flat, glow: 1 },
              ),
            ),
          );
          steam(m, x, h + 0.1, zz, 3, 'snow', 2.2);
        },
      );
      m.solid(x - 0.62, x + 0.62, zz - 0.56, zz + 0.5, h);
    }
    m.place([-1.4 - (l - 2) / 3, 0, z - 2.0], 'work', 'work', 180);
    m.place([-1.35, 0, z - 2.0], 'work', 'work', 180);
    m.place([-l + 0.1, 0, z - 2.0], 'watch', 'stand', 180);
  },
});

/** Toast, the way it's done here: from a sensible distance. */
export const toast = piece({
  id: 'in_i103_3_toast',
  name: 'Toast on a very long fork',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 2.9, 1.5, 4, 0.1) },
  build(o, m) {
    m.part(
      'oak',
      (t) => {
        drum(t, 0, 0.1, 0, 0.42, 0.26, 13, 0.03);
      },
      { gloss: 0.2 },
    );
    m.toy(
      {
        name: 'toast',
        kind: 'once',
        secs: 3,
        sound: 'pop',
        says: [
          'Golden. Golden. Golden. Black.',
          'Four seconds a side.',
          'The fork’s regulation length. The slice isn’t.',
        ],
      },
      () => {
        m.at({ at: [0, 0.0, 0.1] }, () => {
          someone(m, folk(1, 'apron'), { armL: [-78, 4], armR: [-70, -8], head: [0, 0] }, ['legL', 'legR']);
        });
        m.part(
          '#6b5442',
          (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                [v(s * 0.1, 0.46, 0.06), v(s * 0.12, 0.44, -0.3), v(s * 0.13, 0.08, -0.36)],
                [0.09, 0.085, 0.07],
                7,
              );
          },
          { gloss: 0.2 },
        );
        m.part(
          '#4a3a34',
          (t) => {
            for (const s of [-1, 1]) soft(t, s * 0.13 - 0.07, s * 0.13 + 0.07, 0, 0.1, -0.52, -0.28, 0.03);
          },
          { gloss: 0.4 },
        );
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.86, -0.2], by: 0.07, every: 1.5 }, () => {
          const e = v(0, 1.12, -o.l);
          m.part(
            'chrome',
            (t) => {
              pipe(t, [v(0, 0.84, -0.12), e], [0.03, 0.022], 6);
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(0, 1.1, -o.l + 0.08), v(s * 0.09, 1.13, -o.l), v(s * 0.09, 1.16, -o.l - 0.24)],
                  0.016,
                  5,
                );
            },
            shiny,
          );
          m.part('birch', (t) => pipe(t, [v(0, 0.83, 0.0), v(0, 0.86, -0.42)], 0.045, 7));
          m.at({ at: [0, 1.0, -o.l - 0.12], lean: 8 }, () => {
            m.part('toast', (t) => soft(t, -0.27, 0.27, 0, 0.46, -0.05, 0.05, 0.04), { gloss: 0.2 });
            m.part(
              'bread',
              (t) => {
                box(t, -0.22, 0.22, 0.05, 0.4, -0.056, -0.05, ['z+']);
                box(t, -0.22, 0.22, 0.05, 0.4, 0.05, 0.056, ['z-']);
              },
              flat,
            );
          });
        });
      },
    );
    m.at({ at: [0.62, 0, 0.1] }, () => {
      m.part('snow', (t) => drum(t, 0, 0, 0, 0.03, 0.24, 14, 0.01), shiny);
      m.part(
        'toast',
        (t) => {
          for (let i = 0; i < 5; i++)
            soft(
              t,
              -0.15 + (i % 2) * 0.03,
              0.15 + (i % 2) * 0.03,
              0.03 + i * 0.06,
              0.085 + i * 0.06,
              -0.14,
              0.14,
              0.02,
            );
        },
        { gloss: 0.2 },
      );
      m.part('butter', (t) => soft(t, -0.06, 0.06, 0.33, 0.38, -0.05, 0.05, 0.015), { gloss: 0.6 });
    });
    m.solidRound(0, 0, 0.42, 1.2);
  },
});

/** A cat who likes it warm, up where it is warmest, in dark glasses. */
export const cat = piece({
  id: 'in_i103_3_cat',
  name: 'Cat who likes it warm',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1.9, 0.8, 3, 0.1), skin: skin('cream') },
  build(o, m) {
    const c = o.skin;
    // Her stove: she had it put in.
    const h = 1.35;
    m.part(
      'brickred',
      (t) => {
        soft(t, -1.0, 1.0, 0, h - 0.1, -0.45, 0.45, 0.03, true);
      },
      { gloss: 0.1 },
    );
    m.part(
      'brickred-',
      (t) => {
        for (let i = 0; i < 12; i++)
          box(
            t,
            -0.92 + ((i * 5) % 12) * 0.15,
            -0.68 + ((i * 5) % 12) * 0.15,
            0.1 + (i % 4) * 0.27,
            0.22 + (i % 4) * 0.27,
            -0.456,
            -0.45,
          );
      },
      flat,
    );
    m.part('slate', (t) => soft(t, -1.08, 1.08, h - 0.12, h, -0.52, 0.5, 0.03), { gloss: 0.4 });
    const arch = (k: number): P2[] => [
      p(-0.42 * k, 0.12),
      ...Array.from({ length: 9 }, (_, i) =>
        p(-cos((i / 8) * Math.PI) * 0.42 * k, 0.52 + sin((i / 8) * Math.PI) * 0.42 * k),
      ),
      p(0.42 * k, 0.12),
    ];
    m.part('gunmetal', (t) => board(t, arch(1.14), -0.47, 0.06, 0.02), { gloss: 0.7 });
    m.part('tangerine', (t) => board(t, arch(0.95), -0.485, 0.03), { ...flat, glow: 0.8 });
    m.move({ k: 'flicker', at: [0, 0.14, -0.49], by: 0.16, rate: 0.6 }, () =>
      m.part('neonyellow', (t) => board(t, arch(0.6), -0.495, 0.015), { ...flat, glow: 1 }),
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const x of [-0.2, 0, 0.2]) pipe(t, [v(x, 0.12, -0.51), v(x, 0.88, -0.51)], 0.02, 5);
      },
      { gloss: 0.7 },
    );
    m.lamp([0, 0.6, -1.2], 'flame', 1.1, 3);
    m.solid(-1.05, 1.05, -0.5, 0.5, h + 0.4);
    m.part('sunflower', (t) => soft(t, -0.88, 0.75, h - 0.01, h + 0.07, -0.36, 0.36, 0.03), { gloss: 0.05 });
    m.at({ at: [0, h + 0.05, 0], scale: o.s }, () =>
      m.toy(
        {
          name: 'cat',
          kind: 'once',
          secs: 2,
          sound: 'meow',
          says: [
            '“Mrrp. Could somebody turn it up?”',
            'She’s medium rare.',
            'The only one here who asks for more.',
          ],
        },
        () => {
          m.part(
            c,
            (t) => {
              soft(t, -0.32, 0.2, 0.01, 0.17, -0.12, 0.12, 0.075);
              ball(t, 0.29, 0.15, -0.02, 0.115, 0.9, 11, 7);
              for (const s of [-1, 1]) lathe(t, [p(0.042, 0.23), p(0, 0.32)], 6, 0.28, -0.02 + s * 0.068);
              for (const z of [-0.08, 0.08]) pipe(t, [v(0.12, 0.05, z), v(0.46, 0.04, z)], [0.045, 0.038], 6);
            },
            { gloss: 0.1 },
          );
          m.part(
            'soot',
            (t) => {
              for (const s of [-1, 1]) board(t, round(9, 0.045, 0.29 + s * 0.05, 0.175), -0.137, 0.02);
              soft(t, 0.24, 0.34, 0.185, 0.2, -0.13, -0.12, 0.003);
            },
            shiny,
          );
          m.move({ k: 'swing', axis: [1, 0, 0], at: [-0.34, 0.08, 0], by: 0.7, every: 2 }, () =>
            m.part(`${c}-`, (t) =>
              pipe(
                t,
                bend([-0.3, 0.08, 0], [-0.5, 0.08, 0], [-0.6, -0.12, -0.05], 5),
                [0.045, 0.04, 0.034, 0.026],
                6,
              ),
            ),
          );
        },
      ),
    );
  },
});

/** The big gnome: bronze to the belt, and best clothes from there up. */
export const gnome = piece({
  id: 'in_i103_3_gnome',
  name: 'Gnome, half painted',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 2.3, 1, 3, 0.1) },
  build(o, m) {
    m.part(
      'oak',
      (t) => {
        soft(t, -0.72, 0.72, 0, 0.16, -0.72, 0.62, 0.03, true);
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'gnome',
        kind: 'once',
        secs: 2.4,
        sound: 'gong',
        note: 7,
        says: [
          'Dong. He’s hollow. Don’t tell him.',
          'For a very big garden. Or a very bold small one.',
          'He’s seen things. Mostly slugs.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.16, 0], by: 0.04, every: 0.25 }, () =>
          m.at({ at: [0, 0.16, 0.05], scale: o.s }, () => gnomeOn(m, 'copper', true)),
        ),
    );
    // His paint, and a brush left in the pot.
    m.at({ at: [0.98, 0, -0.55] }, () => {
      for (const [x, z, c] of [
        [0, 0, 'tomato'],
        [0.3, 0.16, 'pool'],
      ] as const) {
        m.part('chrome', (t) => drum(t, x, z, 0, 0.24, 0.13, 13, 0.01), shiny);
        m.part(c, (t) => patch(t, round(12, 0.115, x, z), 0.245), { ...flat, gloss: 1 });
      }
      m.part('birch', (t) => pipe(t, [v(0.02, 0.2, 0), v(0.16, 0.55, -0.06)], 0.02, 5));
    });
  },
});

/** Little gnomes go by; one flamingo, who is in the wrong queue and knows it. */
export const line = piece({
  id: 'in_i103_3_belt',
  name: 'Gnomes, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 3.8, 2, 7, 0.1), skin: skin('marigold') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 5,
        slow: 15,
        h: 0.56,
        skin: o.skin,
        says: [
          'Gnome. Gnome. Gnome. Flamingo. Say nothing.',
          'They’re off to a garden centre. They think it’s a holiday.',
        ],
      },
      (i) => {
        if (i === 2) {
          m.part(
            'flamingo',
            (t) => {
              ball(t, 0, 0.36, 0.02, 0.13, 0.8, 10, 6);
              pipe(t, bend([0, 0.4, -0.08], [0, 0.55, -0.26], [0, 0.66, -0.1], 6), 0.034, 6);
              ball(t, 0, 0.67, -0.12, 0.052, 1, 8, 5);
              pipe(t, [v(0, 0.38, 0.12), v(0, 0.42, 0.22)], [0.06, 0.02], 6);
            },
            { gloss: 0.6 },
          );
          m.part('soot', (t) => {
            pipe(t, [v(0, 0.66, -0.165), v(0, 0.61, -0.22)], [0.026, 0.01], 5);
            for (const x of [-0.04, 0.04]) pipe(t, [v(x, 0.28, 0), v(x, 0, 0)], 0.012, 4);
          });
        } else m.at({ scale: 0.66 }, () => gnomeOn(m, i % 2 ? 'copper' : 'brass'));
      },
    );
    m.place([0, 0, 0.8], 'work', 'work', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I103-3',
  name: 'Foundry',
  w: 13,
  d: 8,
  h: 4.2,
  dim: 0.38,
  floor: 'stone',
  paper: 'brick',
  paint: { floor: 'dusk', floor2: 'slate', wall: 'dusk', one: 'red', two: 'tomato' },
  says: [
    'It’s a dry heat.',
    'I brought a cardigan. I don’t know why.',
    'Gnome? I hardly know ’im.',
    'We don’t do “lukewarm”.',
    'The cat’s the only one who’s never complained.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.8, w: 2.1, h: 2.9, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 0.6, w: 1.6, h: 1.2, up: 2.4, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 3.2, w: 1.6, h: 1.2, up: 2.4, bars: 'grid' },
    { kind: 'window', wall: 'front', along: -3.8, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i103_3_river', at: [3.5, 0, 2.15], o: { l: 6.9 } },
    { p: 'in_i103_3_cat', at: [-1.3, 0, 3.1], o: { s: 1.8 } },
    { p: 'in_i103_3_toast', at: [5.0, 0, -2.5], deg: 157, o: { l: 2.8 } },
    { p: 'in_i103_3_gnome', at: [-5.2, 0, 2.55], deg: 14, o: { s: 2.3 } },
    { p: 'in_i103_3_belt', at: [-5.45, 0, -1.2], deg: 76, o: { w: 3.8 } },
    { p: 'in_w1_lamp', at: [1, 0, -2.6], o: { drop: 0.9, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-4.6, 0, 0.6], o: { drop: 0.9, skin: 'one' } },
    { p: 'in_doormat', at: [1.8, 0, -3.6], o: { w: 1.6 } },
  ],
};
export default room;

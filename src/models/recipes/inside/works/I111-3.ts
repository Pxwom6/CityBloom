import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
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
import { steam } from '../../../kit/shelves/insideHome';
import { beltOf, eyes, flat, folk, mouth, pupils, shiny, someone, TAU } from './_works-one';

/** The jam works, inside the jar: a lake of it, a spoon for a jetty, and at reception, hoping, a wasp in a tie. */

/** A strawberry with its point at the bottom, `r` across half of it. */
function berry(m: RoomMaker, r: number, c = 'tomato'): void {
  m.part(
    c,
    (t) =>
      lathe(
        t,
        [
          p(0, 0),
          p(r * 0.42, r * 0.24),
          p(r * 0.86, r * 1.0),
          p(r, r * 1.5),
          p(r * 0.82, r * 1.95),
          p(r * 0.4, r * 2.08),
          p(0, r * 2.05),
        ],
        16,
      ),
    shiny,
  );
  m.part(
    'butter',
    (t) => {
      for (let i = 0; i < 22; i++) {
        const g = i * 2.4;
        const y = 0.42 + ((i * 7) % 11) * 0.13;
        const q = y < 1 ? 0.42 + (y - 0.24) * 0.58 : y < 1.5 ? 0.86 + (y - 1) * 0.28 : 1 - (y - 1.5) * 0.4;
        ball(t, cos(g) * q * r * 0.985, y * r, sin(g) * q * r * 0.985, r * 0.05, 1.5, 5, 3);
      }
    },
    { gloss: 0.4 },
  );
  m.part(
    'leaf',
    (t) => {
      for (let i = 0; i < 7; i++) {
        const g = (i / 7) * TAU;
        pipe(
          t,
          [
            v(0, r * 2.1, 0),
            v(cos(g) * r * 0.45, r * 2.14, sin(g) * r * 0.45),
            v(cos(g) * r * 0.85, r * 1.88, sin(g) * r * 0.85),
          ],
          [r * 0.1, r * 0.16, r * 0.02],
          5,
        );
      }
      pipe(t, [v(0, r * 2.05, 0), v(r * 0.12, r * 2.5, 0)], r * 0.08, 6);
    },
    { gloss: 0.3 },
  );
}

/** The lake: a pan of it as big as a pond, hot, slow, and full of ideas. */
export const lake = piece({
  id: 'in_i111_3_lake',
  name: 'Jam lake',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 5.4, 3, 7, 0.1), d: size('Depth', 3.2, 2, 5, 0.1), skin: skin('copper') },
  build(o, m) {
    const [a, d] = [o.w / 2, o.d / 2];
    const N = 30;
    const at = (k: number, i: number): P2 => p(cos((i / N) * TAU) * a * k, sin((i / N) * TAU) * d * k);
    const ring = (k0: number, y0: number, k1: number, y1: number, c: string, up: number) =>
      m.part(
        c,
        (t) => {
          for (let i = 0; i < N; i++) {
            const [q, e, f, g] = [at(k0, i), at(k0, i + 1), at(k1, i + 1), at(k1, i)];
            const c1 = cos(((i + 0.5) / N) * TAU);
            const s1 = sin(((i + 0.5) / N) * TAU);
            facing(
              t,
              [v(q[0], y0, q[1]), v(e[0], y0, e[1]), v(f[0], y1, f[1]), v(g[0], y1, g[1])],
              [c1, up, s1],
            );
          }
        },
        { gloss: 1, crease: 30 },
      );
    ring(0.96, 0, 1, 0.55, o.skin, 0);
    ring(1, 0.55, 1.05, 0.6, `${o.skin}+`, 0.4);
    ring(1.05, 0.6, 0.97, 0.63, `${o.skin}+`, 3);
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            bend([s * a * 1.02, 0.5, -0.4], [s * (a + 0.42), 0.62, 0], [s * a * 1.02, 0.5, 0.4], 7),
            0.065,
            7,
          );
      },
      shiny,
    );
    const y = 0.5;
    m.toy(
      {
        name: 'jam lake',
        on: true,
        sound: 'bubbles',
        says: [
          'It’s warm, it’s sticky, and we’ve lost two shoes.',
          'Swimming’s not banned. It’s just very, very slow.',
          'Stir it once a day. It takes all day.',
        ],
      },
      () => {
        m.part(
          'jam',
          (t) =>
            facing(
              t,
              Array.from({ length: N }, (_, i) => {
                const [x, z] = at(0.98, i);
                return v(x, y, z);
              }),
              [0, 1, 0],
            ),
          { gloss: 1, crease: 0 },
        );
        m.part(
          'jam+',
          (t) => {
            for (const [x, z, r, k] of [
              [-0.9, 0.5, 0.75, 0.1],
              [0.4, -0.7, 0.55, 0.09],
              [1.2, 0.35, 0.6, 0.09],
            ] as const)
              for (let j = 0; j < 2; j++) {
                const q = Array.from({ length: 21 }, (_, i) =>
                  v(
                    x + cos((i / 20) * TAU) * r * (1 + j * 0.45),
                    y + 0.004,
                    z + sin((i / 20) * TAU) * r * 0.55 * (1 + j * 0.45),
                  ),
                );
                pipe(t, q, k * 0.26, 4);
              }
          },
          { gloss: 1, casts: false },
        );
        m.part(
          'butter',
          (t) => {
            for (let i = 0; i < 40; i++) {
              const g = i * 2.4;
              const k = Math.sqrt((i + 0.5) / 40) * 0.92;
              ball(t, cos(g) * k * a, y + 0.005, sin(g) * k * d, 0.028, 0.6, 5, 3);
            }
          },
          flat,
        );
        for (let i = 0; i < 6; i++) {
          const [x, z] = [cos(i * 2.2) * a * 0.6, sin(i * 2.2) * d * 0.55];
          m.move({ k: 'flicker', at: [x, y, z], by: 0.12, rate: 0.28 + (i % 3) * 0.07 }, () =>
            m.part('jam+', (t) => dome(t, x, y - 0.01, z, 0.17, 0.13, 10, 4), shiny),
          );
        }
        m.lamp([0.3, 1.6, -0.2], 'tomato', 0.9, 4);
      },
    );
    // The big one. It takes its time; it has somebody in it.
    m.toy(
      {
        name: 'bubble',
        kind: 'once',
        secs: 5,
        sound: 'pop',
        says: [
          'Bloooooooop.',
          'There it is. That’s the ten o’clock.',
          'Pip pip!',
          'He rides one down every lunch. Ask him why. He’s a pip.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 1.75, 0], every: 5 }, () =>
          m.at({ at: [0.55, y - 1.1, 0.1] }, () => {
            m.part('jam+', (t) => ball(t, 0, 0.6, 0, 0.62, 1, 20, 11), {
              gloss: 1,
              clear: true,
              casts: false,
            });
            m.part('snow', (t) => ball(t, -0.24, 0.92, -0.46, 0.07, 1.4, 7, 4), flat);
            m.part(
              'butter',
              (t) => lathe(t, [p(0, 0.2), p(0.16, 0.3), p(0.2, 0.5), p(0.12, 0.78), p(0, 0.92)], 12),
              { gloss: 0.5 },
            );
            eyes(m, 0, 0.55, -0.175, 0.06, 0.15);
            m.part('ink', (t) => mouth(t, 0, 0.42, -0.2, 0.09, 1, 0.012), flat);
          }),
        );
      },
    );
    steam(m, -0.8, y + 0.2, 0.3, 3, 'icing', 2.4);
    for (const [x, z, w, e] of [
      [0, 0, 0.72, 0.72],
      [0, 0, 0.94, 0.4],
      [0, 0, 0.42, 0.93],
    ] as const)
      m.solid(x - a * w, x + a * w, z - d * e, z + d * e, 0.6);
    m.place([-1.2, 0, -d - 0.6], 'work', 'work', 180);
    m.place([1.1, 0, -d - 0.55], 'watch', 'stand', 180);
  },
});

/** A spoon as a jetty, and at the end of it somebody fishing for the big strawberry. */
export const spoon = piece({
  id: 'in_i111_3_spoon',
  name: 'Spoon jetty',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { l: size('How long', 3.2, 2, 5, 0.1) },
  build(o, m) {
    const { l } = o;
    m.part(
      'chrome',
      (t) => {
        pipe(
          t,
          [v(l * 0.62, 0.62, 0), v(l * 0.3, 0.74, 0), v(0, 0.68, 0), v(-l * 0.2, 0.6, 0)],
          [0.15, 0.11, 0.085, 0.1],
          10,
        );
        const at = (i: number, k: number): P2 =>
          p(-l * 0.42 + cos((i / 20) * TAU) * 0.82 * k, sin((i / 20) * TAU) * 0.56 * k);
        for (let i = 0; i < 20; i++)
          for (const [k0, y0, k1, y1] of [
            [1, 0.66, 0.72, 0.58],
            [0.72, 0.58, 0, 0.56],
          ] as const) {
            const q = [at(i, k0), at(i + 1, k0), at(i + 1, k1), at(i, k1)].map(([x, z], j) =>
              v(x, j < 2 ? y0 : y1, z),
            );
            facing(t, q, [0, 1, 0]);
          }
        pipe(
          t,
          Array.from({ length: 21 }, (_, i) => {
            const [x, z] = at(i, 1);
            return v(x, 0.655, z);
          }),
          0.035,
          6,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'jam fisher',
        kind: 'once',
        secs: 3.6,
        sound: 'splash',
        says: [
          '“They’re not biting.” “They’re strawberries.”',
          '“It was THIS big.” (It was. It’s behind you.)',
          '“Shh. You’ll frighten the pips.”',
        ],
      },
      () => {
        m.at({ at: [-l * 0.42, 0.42, 0.02], deg: 78 }, () => {
          someone(m, folk(2, 'none', 60), { armL: [-60, 6], armR: [-52, -10], head: [4, 0] }, [
            'legL',
            'legR',
          ]);
          m.part(
            'straw',
            (t) => {
              drum(t, 0, 0, 1.36, 1.39, 0.42, 16, 0.01);
              dome(t, 0, 1.38, 0, 0.25, 0.17, 13, 4);
            },
            { gloss: 0.1 },
          );
          m.part(
            'leaf',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(s * 0.1, 0.46, 0), v(s * 0.13, 0.4, -0.34), v(s * 0.13, 0.16, -0.42)],
                  [0.09, 0.085, 0.08],
                  7,
                );
            },
            { gloss: 0.4 },
          );
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.86, -0.3], by: 0.36, every: 1.2 }, () => {
            m.part('birch', (t) => pipe(t, [v(0, 0.8, -0.26), v(0, 1.75, -1.25)], [0.03, 0.012], 6));
            m.part('snow', (t) => pipe(t, [v(0, 1.75, -1.25), v(0, 0.62, -1.3)], 0.007, 3), { casts: false });
            m.at({ at: [0, 0.3, -1.3] }, () => berry(m, 0.15));
          });
        });
      },
    );
  },
});

/** He has an appointment. He has a briefcase. In the briefcase is a small spoon. */
export const wasp = piece({
  id: 'in_i111_3_wasp',
  name: 'Wasp, in a tie',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.35, 0.8, 2, 0.05) },
  build(o, m) {
    m.part(
      'teal',
      (t) => {
        soft(t, -0.42, 0.42, 0.36, 0.5, -0.32, 0.36, 0.05);
        soft(t, -0.42, 0.42, 0.44, 1.12, 0.28, 0.42, 0.06);
        for (const x of [-0.34, 0.34])
          for (const z of [-0.24, 0.32]) pipe(t, [v(x, 0, z), v(x, 0.4, z)], 0.035, 6);
      },
      { gloss: 0.2 },
    );
    m.toy(
      {
        name: 'wasp',
        kind: 'once',
        secs: 2.8,
        sound: 'buzz',
        says: [
          '“I’m here about the job.” “Which job?” “…Any job.”',
          'References: a picnic, another picnic, a bin.',
          'He’s been hoping since May.',
          '“I see it as more of a calling. Bzz.”',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.32, 0], every: 1.4 }, () =>
          m.at({ at: [0, 0.5, 0.02], scale: o.s }, () => {
            // Striped, tail first; a suit collar; a head all eyes.
            const body: [number, number, string][] = [
              [0.0, 0.05, 'soot'],
              [0.09, 0.15, 'sunflower'],
              [0.19, 0.2, 'soot'],
              [0.29, 0.215, 'sunflower'],
              [0.39, 0.19, 'soot'],
              [0.48, 0.15, 'sunflower'],
            ];
            body.forEach(([y, r, c], i) => {
              const nx = body[i + 1] ?? [0.56, 0.1, ''];
              m.part(c, (t) => lathe(t, [p(r, y), p(nx[1], nx[0] + 0.004)], 14), { gloss: 0.6, crease: 60 });
            });
            m.part('sunflower', (t) => ball(t, 0, 0.72, -0.02, 0.2, 0.95, 13, 8), { gloss: 0.5 });
            m.part('soot', (t) => {
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  bend([s * 0.06, 0.88, -0.05], [s * 0.1, 1.12, -0.1], [s * 0.24, 1.08, -0.16], 5),
                  0.013,
                  5,
                );
                ball(t, s * 0.24, 1.08, -0.16, 0.034, 1, 7, 4);
                pipe(
                  t,
                  [v(s * 0.14, 0.44, -0.05), v(s * 0.26, 0.3, -0.16), v(s * 0.07, 0.26, -0.27)],
                  0.03,
                  6,
                );
                pipe(
                  t,
                  [v(s * 0.09, 0.1, -0.1), v(s * 0.11, 0.05, -0.3), v(s * 0.11, -0.2, -0.33)],
                  0.032,
                  6,
                );
              }
            });
            eyes(m, 0, 0.75, -0.18, 0.075, 0.17, [0.5, -0.1]);
            m.part('ink', (t) => mouth(t, 0, 0.63, -0.205, 0.12, 1, 0.012), flat);
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1])
                  board(t, [p(0, 0.54), p(s * 0.11, 0.56), p(s * 0.09, 0.47)], -0.175, 0.02);
              },
              flat,
            );
            m.part(
              'tomato',
              (t) => {
                board(t, [p(-0.035, 0.52), p(0.035, 0.52), p(0.025, 0.47), p(-0.025, 0.47)], -0.2, 0.03);
                board(
                  t,
                  [p(-0.025, 0.47), p(0.025, 0.47), p(0.05, 0.27), p(0, 0.21), p(-0.05, 0.27)],
                  -0.225,
                  0.02,
                );
              },
              { gloss: 0.4 },
            );
            for (const s of [-1, 1])
              m.move(
                { k: 'swing', axis: [0, 0, 1], at: [s * 0.08, 0.5, 0.12], by: s * 0.5, every: 0.09 },
                () =>
                  m.part(
                    'ice',
                    (t) => {
                      const q = round(12, 1).map(([x, y]) =>
                        v(s * (0.3 + x * 0.24), 0.6 + y * 0.13 + x * 0.06, 0.16),
                      );
                      facing(t, q, [0, 0, -1]);
                      facing(t, q, [0, 0, 1]);
                    },
                    { gloss: 1, clear: true, casts: false },
                  ),
              );
            m.at({ at: [0, 0.16, -0.36] }, () => {
              m.part('mahogany', (t) => soft(t, -0.2, 0.2, 0, 0.26, -0.05, 0.05, 0.02), { gloss: 0.6 });
              m.part(
                'gold',
                (t) => {
                  for (const s of [-1, 1])
                    soft(t, s * 0.12 - 0.02, s * 0.12 + 0.02, 0.17, 0.21, -0.062, -0.048, 0.004);
                  pipe(t, bend([-0.06, 0.26, 0], [0, 0.33, 0], [0.06, 0.26, 0], 5), 0.012, 5);
                },
                shiny,
              );
            });
          }),
        );
      },
    );
  },
});

/** Reception, with a bell, a plant that is a strawberry, and a picture of exactly who may not come in. */
export const desk = piece({
  id: 'in_i111_3_desk',
  name: 'Reception, for jam',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 1.9, 1.2, 3, 0.1), skin: skin('pistachio') },
  build(o, m) {
    const a = o.w / 2;
    m.part(o.skin, (t) => soft(t, -a, a, 0, 0.95, -0.3, 0.3, 0.05), { gloss: 0.4 });
    m.part(
      'snow',
      (t) => {
        soft(t, -a - 0.05, a + 0.05, 0.93, 1.02, -0.36, 0.36, 0.03);
      },
      { gloss: 0.6 },
    );
    m.part('snow', (t) => board(t, round(20, 0.31, 0, 0.5), -0.315, 0.03), flat);
    // A wasp, and a line through him.
    for (const [x, c] of [
      [-0.1, 'sunflower'],
      [-0.04, 'soot'],
      [0.02, 'sunflower'],
      [0.08, 'soot'],
      [0.14, 'sunflower'],
    ] as const)
      m.part(
        c,
        (t) =>
          board(
            t,
            [
              p(x - 0.03, 0.5 - 0.1 + Math.abs(x) * 0.25),
              p(x + 0.03, 0.5 - 0.1 + Math.abs(x) * 0.25),
              p(x + 0.03, 0.5 + 0.1 - Math.abs(x) * 0.25),
              p(x - 0.03, 0.5 + 0.1 - Math.abs(x) * 0.25),
            ],
            -0.33,
            0.02,
          ),
        flat,
      );
    m.part(
      'tomato',
      (t) => {
        pipe(
          t,
          Array.from({ length: 21 }, (_, i) =>
            v(cos((i / 20) * TAU) * 0.29, 0.5 + sin((i / 20) * TAU) * 0.29, -0.33),
          ),
          0.035,
          6,
        );
        pipe(t, [v(-0.2, 0.7, -0.35), v(0.2, 0.3, -0.35)], 0.032, 6);
      },
      { gloss: 0.5 },
    );
    m.toy(
      {
        name: 'bell',
        kind: 'once',
        secs: 1,
        sound: 'ring',
        says: ['Ding! “We don’t need anybody, thank you.”', 'Ding! “It’s the wasp again.”'],
      },
      () =>
        m.move({ k: 'bob', way: [0, -0.02, 0], every: 0.12 }, () => {
          m.part(
            'gold',
            (t) => {
              dome(t, a - 0.4, 1.03, -0.1, 0.12, 0.1, 12, 4);
              ball(t, a - 0.4, 1.15, -0.1, 0.025, 1, 6, 4);
            },
            shiny,
          );
        }),
    );
    m.at({ at: [-a + 0.35, 1.02, 0] }, () => {
      m.part('terracotta', (t) => lathe(t, [p(0, 0), p(0.13, 0), p(0.17, 0.2), p(0, 0.19)], 11));
      m.part('leaf', (t) => {
        for (let i = 0; i < 6; i++) {
          const g = i * 1.05;
          pipe(
            t,
            bend([0, 0.18, 0], [cos(g) * 0.12, 0.5, sin(g) * 0.12], [cos(g) * 0.3, 0.32, sin(g) * 0.3], 4),
            [0.02, 0.05, 0.06, 0.03, 0.01],
            5,
          );
        }
      });
      for (const g of [3.6, 5.2])
        m.at({ at: [cos(g) * 0.24, 0.24, sin(g) * 0.24], lean: 180 }, () =>
          m.at({ at: [0, -0.02, 0] }, () => berry(m, 0.06)),
        );
    });
    m.solid(-a, a, -0.34, 0.34, 1);
    m.place([0, 0, 0.75], 'desk', 'work', 0);
  },
});

/** Down it comes, buttered. Down it goes. Up it comes, better. */
export const toast = piece({
  id: 'in_i111_3_toast',
  name: 'Toast, by crane',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('Height', 3.8, 2.5, 5, 0.1),
    reach: size('Reach', 2, 1, 3.5, 0.1),
    skin: skin('sunflower'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.4, 0.4, 0, 0.2, -0.4, 0.4, 0.04);
        soft(t, -0.13, 0.13, 0.15, o.h, -0.13, 0.13, 0.03);
        soft(t, -o.reach - 0.25, 0.6, o.h - 0.2, o.h, -0.11, 0.11, 0.03);
        for (const s of [-1, 1])
          pipe(t, [v(0, o.h - 0.95, 0), v(s < 0 ? -0.8 : 0.5, o.h - 0.15, 0)], 0.055, 6);
      },
      { gloss: 0.7 },
    );
    m.part(
      'gunmetal',
      (t) => {
        soft(t, 0.3, 0.75, o.h - 0.55, o.h - 0.1, -0.2, 0.2, 0.03);
        drum(t, -o.reach, 0, o.h - 0.32, o.h - 0.16, 0.13, 12, 0.02);
      },
      { gloss: 0.7 },
    );
    m.toy(
      {
        name: 'toast',
        kind: 'once',
        secs: 5.5,
        sound: 'creak',
        says: [
          'Dunk.',
          'It always lands jam side down. We put the jam underneath.',
          'Down a bit. Down a bit. SPLODGE. Up a bit.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, -1.42, 0], every: 5.5 }, () => {
          const y = 1.95;
          m.part('birch', (t) => {
            pipe(t, [v(-o.reach, o.h + 0.9, 0), v(-o.reach, y + 1.0, 0)], 0.022, 5);
            for (const s of [-1, 1])
              pipe(t, [v(-o.reach, y + 1.0, 0), v(-o.reach + s * 0.5, y + 0.86, 0)], 0.02, 4);
          });
          m.part(
            'toast',
            (t) => {
              board(
                t,
                slice(1.0, 0.95).map(([a, b]) => p(a - o.reach, b + y)),
                -0.1,
                0.2,
                0.03,
              );
            },
            { gloss: 0.15 },
          );
          m.part(
            'bread',
            (t) => {
              board(
                t,
                slice(0.84, 0.79).map(([a, b]) => p(a - o.reach, b + y + 0.07)),
                -0.115,
                0.23,
                0.01,
              );
            },
            { gloss: 0.1 },
          );
          m.part(
            'butter',
            (t) => {
              soft(t, -o.reach - 0.14, -o.reach + 0.16, y + 0.35, y + 0.58, -0.17, -0.1, 0.03);
            },
            shiny,
          );
        }),
    );
    m.solid(-0.42, 0.42, -0.42, 0.42, 3);
  },
});
/** The shape of a slice, `w` by `h`, its foot at 0. */
const slice = (w: number, h: number): P2[] => [
  p(-w * 0.42, 0),
  p(w * 0.42, 0),
  p(w * 0.42, h * 0.55),
  p(w * 0.5, h * 0.68),
  p(w * 0.48, h * 0.88),
  p(w * 0.32, h),
  p(-w * 0.32, h),
  p(-w * 0.48, h * 0.88),
  p(-w * 0.5, h * 0.68),
  p(-w * 0.42, h * 0.55),
];

/** The cloth on the jar, from inside: checked, with a frill, round as much of the room as has walls. */
export const cloth = piece({
  id: 'in_i111_3_cloth',
  name: 'Gingham frill',
  shelf: 'walls',
  zero: 'ceiling',
  solid: 'none',
  params: {
    w: size('Width', 12, 8, 14, 0.1),
    d: size('Depth', 7.8, 6, 9, 0.1),
    drop: size('How deep', 0.62, 0.3, 1, 0.02),
    skin: skin('tomato'),
  },
  build(o, m) {
    const [a, d] = [o.w / 2 - 0.07, o.d / 2 - 0.07];
    // (Fourteen walls, the first across the back, and only those the eye can see.)
    const n = 14;
    const corner = (i: number): P2 => {
      const g = ((i + 0.5) / n) * TAU;
      const k = 1 / cos(TAU / n / 2);
      return p(sin(g) * a * k, cos(g) * d * k);
    };
    for (let i = -4; i <= 4; i++) {
      const [q, e] = [corner(i - 1), corner(i)];
      const len = Math.sqrt((q[0] - e[0]) * (q[0] - e[0]) + (q[1] - e[1]) * (q[1] - e[1]));
      const c = Math.max(4, Math.round(len / 0.24));
      const at = (f: number, y: number, off = 0) => {
        const x = q[0] + (e[0] - q[0]) * f;
        const z = q[1] + (e[1] - q[1]) * f;
        const s = Math.sqrt(x * x + z * z) || 1;
        return v(x - (x / s) * (0.06 + off), y, z - (z / s) * (0.06 + off));
      };
      for (let j = 0; j < c; j++)
        for (let k = 0; k < 3; k++) {
          const [f0, f1] = [j / c, (j + 1) / c];
          const [y0, y1] = [(-k * o.drop) / 3, (-(k + 1) * o.drop) / 3];
          const wave = k === 2 ? 0.07 : 0.03 * k;
          const both = ((j + k) % 2 === 0 ? 1 : 0) + (k === 1 ? 1 : 0);
          m.part(
            both === 2 ? o.skin : both === 1 ? `rose` : 'snow',
            (t) =>
              facing(
                t,
                [
                  at(f0, y0, (j % 2) * wave * 0.6),
                  at(f1, y0, ((j + 1) % 2) * wave * 0.6),
                  at(f1, y1, ((j + 1) % 2) * wave),
                  at(f0, y1, (j % 2) * wave),
                ],
                [-(q[0] + e[0]), 0, -(q[1] + e[1])],
              ),
            { gloss: 0.05, casts: false },
          );
        }
      m.part('leaf', (t) => pipe(t, [at(0, -0.06, 0.03), at(1, -0.06, 0.03)], 0.045, 6), { gloss: 0.5 });
    }
  },
});

/** Jars go by in their hats. One is marmalade, in disguise. */
export const line = piece({
  id: 'in_i111_3_belt',
  name: 'Jars, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 4, 2, 8, 0.1), skin: skin('one') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 6,
        slow: 15,
        skin: o.skin,
        says: [
          'Strawberry. Raspberry. Plum. …Marmalade?',
          'That one’s wearing a moustache.',
          'Lids on, hats on, off you go.',
        ],
      },
      (i) => {
        const c = ['jam', 'plum', 'jam', 'marigold', 'tomato', 'wine'][i]!;
        m.part(
          c,
          (t) => lathe(t, [p(0, 0), p(0.15, 0), p(0.17, 0.04), p(0.17, 0.28), p(0.13, 0.34), p(0, 0.34)], 14),
          shiny,
        );
        m.part(
          i % 2 ? 'pool' : 'tomato',
          (t) => {
            dome(t, 0, 0.36, 0, 0.17, 0.07, 14, 3);
            lathe(t, [p(0.13, 0.35), p(0.215, 0.27)], 14);
          },
          { gloss: 0.05 },
        );
        m.part(
          'snow',
          (t) => {
            for (let k = 0; k < 7; k++) {
              const g = (k / 7) * TAU;
              ball(t, cos(g) * 0.14, 0.385, sin(g) * 0.14, 0.02, 0.6, 5, 3);
            }
            board(t, round(12, 0.085, 0, 0.16), -0.185, 0.03);
          },
          flat,
        );
        if (i === 3) {
          pupils(m, 0, 0.19, -0.2, 0.022, 0.07);
          m.part('soot', (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                bend([0, 0.145, -0.2], [s * 0.05, 0.17, -0.2], [s * 0.1, 0.13, -0.19], 4),
                [0.02, 0.022, 0.018, 0.012, 0.005],
                5,
              );
          });
        }
      },
    );
    m.place([0, 0, 0.8], 'work', 'work', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I111-3',
  name: 'Jam works',
  w: 12.8,
  d: 8,
  h: 4,
  shape: 'round',
  dim: 0.12,
  floor: 'tiles',
  paper: 'plain',
  paint: { wall: 'salmon', floor: 'shell', floor2: 'icing', one: 'pistachio', two: 'leaf' },
  says: [
    'Don’t lean on anything.',
    'It’s jam today. It’s jam every day.',
    'I came in with two shoes.',
    'He’s very polite. For a wasp.',
    'Somebody’s brought marmalade. We’re not to talk about it.',
  ],
  openings: [{ kind: 'door', wall: 'front', along: 0, w: 1.4, h: 2.4, c: 'leaf' }],
  pieces: [
    { p: 'in_i111_3_lake', at: [1.9, 0, 0.75], o: { w: 5.6, d: 3.3 } },
    { p: 'in_i111_3_spoon', at: [-0.4, 0, 0.35], deg: 6, flip: true, o: { l: 3.4 } },
    { p: 'in_i111_3_toast', at: [4.5, 0, 1.98], deg: -8, o: { reach: 1.7, h: 3.7 } },
    { p: 'in_i111_3_cloth', at: [0, 0, 0], o: { w: 12.8, d: 8 } },
    { p: 'in_i111_3_desk', at: [-3.4, 0, 2.2], deg: 16 },
    { p: 'in_i111_3_wasp', at: [-4.7, 0, 0.45], deg: 8 },
    { p: 'in_i111_3_belt', at: [-2.4, 0, -2.0], deg: 8, o: { w: 3.8 } },
    { p: 'in_w1_lamp', at: [2.2, 0, -1.6], o: { drop: 0.9, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-3.6, 0, -0.6], o: { drop: 0.9, skin: 'one' } },
  ],
};
export default room;

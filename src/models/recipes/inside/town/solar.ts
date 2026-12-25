import { count, piece, size, skin } from '../../../../inside/furniture';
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
  star,
  v,
  type P2,
  type Tris,
} from '../../../../inside/shapes';
import { TAU, bx, disc, egg, eyes, flat, glass, half, matt, rod, shiny, warp } from './_rest';

/** The shepherd's hut: the sheep are plugged in overnight, and they hum. */

/** A sheep. `on`: whether her wool lights up; she is a metre and a bit long, and faces −z. */
function sheep(m: RoomMaker, c: string, face: string, glow: boolean, glasses = false): void {
  const fleece = (t: Tris) => {
    egg(t, [0, 0.55, 0.05], 0.33, 0.29, 0.44, 12, 7);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      ball(t, cos(a) * 0.27, 0.56 + (i % 2) * 0.09, 0.05 + sin(a) * 0.37, 0.155, 1, 8, 5);
    }
    for (const z of [-0.22, 0.05, 0.3]) ball(t, 0, 0.77, z, 0.17, 0.9, 8, 5);
  };
  m.part(c, fleece, glow ? { glow: 0.45, casts: true, gloss: 0 } : { gloss: 0, crease: 70 });
  m.part(
    face,
    (t) => {
      for (const s of [-1, 1])
        for (const z of [-0.18, 0.28]) pipe(t, [v(s * 0.17, 0.36, z), v(s * 0.17, 0.02, z)], 0.052, 7);
      egg(t, [0, 0.72, -0.47], 0.135, 0.155, 0.19, 12, 7);
      for (const s of [-1, 1]) egg(t, [s * 0.2, 0.76, -0.41], 0.11, 0.045, 0.06, 8, 4);
    },
    half,
  );
  m.part(
    c,
    (t) => {
      ball(t, 0, 0.89, -0.4, 0.105, 0.85, 8, 5);
      for (const s of [-1, 1]) ball(t, s * 0.08, 0.87, -0.38, 0.08, 0.9, 7, 4);
    },
    { gloss: 0, crease: 70 },
  );
  if (glasses)
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) board(t, round(12, 0.07, s * 0.08, 0.77), -0.65, 0.03, 0.008);
        rod(t, v(-0.02, 0.78, -0.64), v(0.02, 0.78, -0.64), 0.012, 4);
      },
      shiny,
    );
  else {
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.075, 0.77, -0.6, 0.042, 1.1, 8, 5);
      },
      half,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.072, 0.765, -0.635, 0.021, 1.1, 6, 4);
      },
      shiny,
    );
  }
  m.part('icing', (t) => ball(t, 0, 0.67, -0.655, 0.03, 0.7, 7, 4), half);
}

/** A sheep, a cable and a plug: at night she is the lamp. */
export const plugged = piece({
  id: 'in_solar_sheep',
  name: 'Sheep, plugged in',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: {
    c: skin('snow'),
    light: skin('bulb', 'Light'),
    note: count('Note', 0, 0, 14),
    power: size('How bright', 1.5, 0.3, 2.5, 0.1),
    s: size('How big', 1.25, 0.6, 1.6, 0.05),
  },
  build(o, m) {
    m.toy(
      {
        name: 'sheep',
        on: true,
        dusk: true,
        note: o.note,
        sound: 'hum',
        says: [
          ['Mmmmmmm.', 'Eight hours on the hill, and she does the whole of Elm Street.'],
          ['Mmm-baa.', 'Don’t count them. We’ve lost three electricians.'],
          ['Mmmmm. (That’s a G.)', 'She’s only on standby. Look at her little face.'],
        ][o.note % 3]!,
      },
      () => {
        m.at({ scale: o.s }, () => sheep(m, o.c, 'umber', true));
        m.lamp([0, 1.35, -0.3], o.light, o.power, 4.2);
      },
    );
    // The cable, from where a tail would be.
    m.part(
      'poppy',
      (t) =>
        pipe(
          t,
          [
            v(0, 0.6 * o.s, 0.48 * o.s),
            v(0.05, 0.42, 0.72),
            v(0.12, 0.05, 0.75),
            v(0.3, 0.03, 0.95),
            v(0.15, 0.03, 1.2),
          ],
          0.022,
          5,
        ),
      half,
    );
    m.part(
      'snow',
      (t) => {
        bx(t, 0.13, 0.0, 1.28, 0.16, 0.09, 0.18, 0.03);
      },
      half,
    );
    m.solid(-0.34 * o.s, 0.34 * o.s, -0.6 * o.s, 0.5 * o.s, 1);
  },
});

/** A row of sockets, shaped like noses, with a switch for each and one for "all together". */
export const sockets = piece({
  id: 'in_solar_sockets',
  name: 'Sockets for sheep',
  shelf: 'walls',
  zero: 'wall',
  params: { n: count('How many', 4, 2, 7), skin: skin('sunflower') },
  build(o, m) {
    const w = o.n * 0.62 + 0.2;
    m.part(
      o.skin,
      (t) =>
        board(t, [p(-w / 2, -0.24), p(w / 2, -0.24), p(w / 2, 0.24), p(-w / 2, 0.24)], -0.07, 0.07, 0.02),
      half,
    );
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * 0.62;
      m.part(
        'snow',
        (t) => {
          board(t, round(18, 0.19, x, 0), -0.1, 0.04, 0.012);
          for (const s of [-1, 1]) egg(t, [x + s * 0.2, 0.08, -0.08], 0.09, 0.035, 0.03, 7, 4);
        },
        half,
      );
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1]) {
            board(t, round(8, 0.026, x + s * 0.06, -0.05), -0.112, 0.012, 0);
            ball(t, x + s * 0.07, 0.07, -0.105, 0.022, 1, 6, 3);
          }
        },
        flat,
      );
    }
  },
});

/** One very big flower off the hill, in for a dusting: its petals are panels. */
export const flower = piece({
  id: 'in_solar_flower',
  name: 'Sun flower, being dusted',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 2.3, 1.4, 3.2, 0.1), skin: skin('blue') },
  build(o, m) {
    m.part(
      'terracotta',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.36, 0),
            p(0.46, 0.42),
            p(0.54, 0.42),
            p(0.54, 0.56),
            p(0.44, 0.56),
            p(0.42, 0.46),
            p(0, 0.46),
          ],
          22,
        ),
      { gloss: 0.3, crease: 35 },
    );
    m.part('soot', (t) => disc(t, 0, 0.48, 0, 0.43, 18), flat);
    m.part(
      'leaf',
      (t) => {
        pipe(t, [v(0, 0.46, 0), v(0.05, 1.0, 0.05), v(0, o.h - 0.1, 0)], 0.07, 8);
        for (const s of [-1, 1])
          for (const f of [-1, 1])
            facing(
              t,
              [
                v(0.03, 0.85, 0.02),
                v(s * 0.3, 1.18, -0.08),
                v(s * 0.62, 1.08, -0.12),
                v(s * 0.34, 0.9, -0.08),
              ],
              [0, f, -0.4 * f],
            );
      },
      half,
    );
    m.toy(
      {
        name: 'sun flower',
        kind: 'once',
        secs: 4,
        sound: 'swish',
        says: [
          'She turns to the sun. At night she turns to the kettle.',
          'A bit left. Dust. A bit left. Dust.',
          'Achoo. That’s pollen. It’s about four volts.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, o.h, 0], by: 0.4, every: 4 }, () =>
          m.at({ at: [0, o.h, -0.06], lean: 26 }, () => {
            m.part(
              o.skin,
              (t) => {
                for (let i = 0; i < 10; i++) {
                  const a = (i / 10) * TAU;
                  const at = (r: number, q: number): P2 =>
                    p(cos(a) * r - sin(a) * q, sin(a) * r + cos(a) * q);
                  board(
                    t,
                    [
                      at(0.3, -0.12),
                      at(0.62, -0.21),
                      at(0.98, -0.16),
                      at(1.08, 0),
                      at(0.98, 0.16),
                      at(0.62, 0.21),
                      at(0.3, 0.12),
                    ],
                    -0.03,
                    0.05,
                    0.012,
                  );
                }
              },
              { gloss: 1 },
            );
            m.part(
              'ice',
              (t) => {
                for (let i = 0; i < 10; i++) {
                  const a = (i / 10) * TAU;
                  const at = (r: number, q: number) =>
                    v(cos(a) * r - sin(a) * q, sin(a) * r + cos(a) * q, -0.034);
                  for (const r of [0.52, 0.72, 0.9])
                    facing(
                      t,
                      [at(r, -0.16), at(r + 0.018, -0.16), at(r + 0.018, 0.16), at(r, 0.16)],
                      [0, 0, -1],
                    );
                  facing(t, [at(0.38, -0.009), at(1.0, -0.009), at(1.0, 0.009), at(0.38, 0.009)], [0, 0, -1]);
                }
              },
              flat,
            );
            m.part(
              'sunflower',
              (t) => {
                warp(
                  t,
                  (q) => dome(q, 0, 0, 0, 0.36, 0.16, 20, 5),
                  (x, y, z) => [x, z, -0.03 - y],
                );
              },
              half,
            );
            m.at({ at: [0, 0, 0.02] }, () => {
              eyes(m, 0.06, -0.19, 0.12, 0.034);
              m.part('coral', (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.2, -0.05, -0.16, 0.04, 0.7, 7, 4);
              });
              m.part(
                'umber',
                (t) =>
                  pipe(t, bend([-0.09, -0.06, -0.21], [0, -0.14, -0.21], [0.09, -0.06, -0.21], 4), 0.014, 4),
                flat,
              );
            });
          }),
        ),
    );
    m.solidRound(0, 0, 0.55, 1.6);
    m.place([-1.0, 0, -0.25], 'work', 'work', -70);
  },
});

/** Sun cream, by the bucket, factor fifty thousand; with a mop. */
export const cream = piece({
  id: 'in_solar_cream',
  name: 'Sun cream by the bucket',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('marigold') },
  build(o, m) {
    // The bottle, as tall as a person.
    m.part(
      o.skin,
      (t) => {
        warp(
          t,
          (q) =>
            lathe(
              q,
              [p(0, 0), p(0.36, 0), p(0.4, 0.08), p(0.4, 1.0), p(0.3, 1.2), p(0.16, 1.26), p(0, 1.26)],
              22,
            ),
          (x, y, z) => [x, y, z * 0.68],
        );
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 1.26, 1.46, 0.15, 14, 0.03);
        warp(
          t,
          (q) => lathe(q, [p(0.405, 0.3), p(0.405, 0.88)], 22),
          (x, y, z) => [x, y, z * 0.68],
        );
      },
      shiny,
    );
    m.part(
      'sunflower',
      (t) => {
        board(t, round(16, 0.13, 0, 0.6), -0.3, 0.03, 0.008);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          board(
            t,
            [
              p(cos(a - 0.2) * 0.17, 0.6 + sin(a - 0.2) * 0.17),
              p(cos(a + 0.2) * 0.17, 0.6 + sin(a + 0.2) * 0.17),
              p(cos(a) * 0.25, 0.6 + sin(a) * 0.25),
            ],
            -0.29,
            0.025,
            0,
          );
        }
      },
      half,
    );
    m.toy(
      {
        name: 'sun cream',
        kind: 'once',
        secs: 2,
        sound: 'squeak',
        says: ['Splodge. Behind the ears, girls. All eight.', 'Factor fifty thousand. They work outdoors.'],
      },
      () => {
        m.part(
          'steel',
          (t) => {
            lathe(
              t,
              [p(0, 0), p(0.25, 0), p(0.33, 0.44), p(0.35, 0.46), p(0.31, 0.46), p(0.29, 0.36), p(0, 0.36)],
              18,
              -0.85,
              -0.12,
            );
          },
          { gloss: 1, crease: 35 },
        );
        m.part(
          'ivory',
          (t) => {
            dome(t, -0.85, 0.37, -0.12, 0.3, 0.16, 16, 4);
            ball(t, -0.85, 0.56, -0.12, 0.1, 0.8, 9, 5);
          },
          { gloss: 0.8 },
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.85, 0.4, -0.12], by: 0.18, every: 1 }, () => {
          m.part('larch', (t) => rod(t, v(-0.85, 0.4, -0.12), v(-1.12, 1.5, -0.05), 0.026, 6), half);
        });
      },
    );
    m.solid(-0.4, 0.4, -0.28, 0.28, 1.4);
    m.solidRound(-0.85, -0.12, 0.35, 0.6);
  },
});

/** The black one. She runs on moonlight: her own lamp, and it is a moon. */
export const black = piece({
  id: 'in_solar_moon',
  name: 'Sheep who runs on moonlight',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('navy') },
  build(o, m) {
    m.part(
      'violet',
      (t) => {
        warp(
          t,
          (q) => drum(q, 0, 0.0, 0, 0.12, 0.95, 28, 0.05),
          (x, y, z) => [x, y, z * 0.85],
        );
      },
      matt,
    );
    m.part(
      'butter',
      (t) => {
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          const q = star(5, 0.08, 0.034).map(([x, z]) => v(cos(a) * 0.75 + x, 0.126, sin(a) * 0.62 + z));
          for (let k = 0; k < q.length; k++)
            facing(t, [v(cos(a) * 0.75, 0.126, sin(a) * 0.62), q[k]!, q[(k + 1) % q.length]!], [0, 1, 0]);
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'night sheep',
        kind: 'once',
        secs: 3,
        sound: 'musicbox',
        says: [
          'She does nights.',
          'She’s on a different tariff.',
          '“Baa,” she said, in the dark, and the street lamps came on.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.08, 0], every: 1 }, () =>
          m.at({ at: [0.1, 0.1, 0.05], deg: 26 }, () => sheep(m, o.skin, 'ink', false, true)),
        ),
    );
    m.toy(
      {
        name: 'moon lamp',
        on: true,
        sound: 'click',
        says: ['It’s only a small moon. She’s only a small sheep.'],
      },
      () => {
        m.part(
          'gold',
          (t) =>
            pipe(
              t,
              [v(-0.7, 0.1, 0.35), v(-0.76, 1.2, 0.4), v(-0.6, 1.75, 0.3), v(-0.2, 1.86, 0.12)],
              0.028,
              6,
            ),
          shiny,
        );
        m.part(
          'butter',
          (t) => {
            board(
              t,
              [
                ...round(20, 0.27, 0, 1.56).filter(([x]) => x <= 0.1),
                p(0.1, 1.81),
                p(-0.04, 1.7),
                p(-0.08, 1.56),
                p(-0.04, 1.42),
                p(0.1, 1.31),
              ]
                .slice(0, 0)
                .concat(moon(0, 1.56, 0.27)),
              0.04,
              0.09,
              0.02,
            );
          },
          { glow: 1, casts: false },
        );
        m.lamp([0, 1.5, -0.35], 'neonblue', 1.3, 3.4);
      },
    );
    m.solid(-0.85, 0.85, -0.72, 0.72, 1.1);
  },
});
/** A crescent, open to the right of the picture. */
function moon(x: number, y: number, r: number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = 1.05 + (i / 14) * (TAU - 2.1);
    out.push(p(x + cos(a) * r, y + sin(a) * r));
  }
  for (let i = 1; i < 9; i++) {
    const a = -1.25 - (i / 9) * (TAU - 2.5);
    out.push(p(x + r * 0.42 + cos(a) * r * 0.72, y + sin(a) * r * 0.86));
  }
  return out;
}

/** A deckchair for one, and it is taken: she is on her break. */
export const sunbather = piece({
  id: 'in_solar_deckchair',
  name: 'Sheep on her break',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { a: skin('poppy'), b: skin('snow', 'And') },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.42, 0.02, -0.55), v(s * 0.42, 1.2, 0.62), 0.032, 6);
          rod(t, v(s * 0.36, 0.02, 0.5), v(s * 0.36, 0.75, -0.42), 0.032, 6);
        }
        rod(t, v(-0.42, 1.2, 0.62), v(0.42, 1.2, 0.62), 0.032, 6);
        rod(t, v(-0.42, 0.42, -0.5), v(0.42, 0.42, -0.5), 0.032, 6);
      },
      half,
    );
    const way = [v(0, 0.44, -0.5), v(0, 0.3, -0.2), v(0, 0.36, 0.1), v(0, 0.75, 0.4), v(0, 1.2, 0.62)];
    for (const odd of [0, 1])
      m.part(
        odd ? o.b : o.a,
        (t) => {
          for (let k = odd; k < 6; k += 2) {
            const x0 = -0.37 + k * 0.1233;
            for (let i = 0; i + 1 < way.length; i++)
              for (const f of [1, -1])
                facing(
                  t,
                  [
                    v(x0, way[i]![1], way[i]![2]),
                    v(x0 + 0.1233, way[i]![1], way[i]![2]),
                    v(x0 + 0.1233, way[i + 1]![1], way[i + 1]![2]),
                    v(x0, way[i + 1]![1], way[i + 1]![2]),
                  ],
                  [0, f, -f],
                );
          }
        },
        matt,
      );
    m.toy(
      {
        name: 'sheep on her break',
        kind: 'once',
        secs: 2,
        sound: 'glug',
        says: [
          '“I’m not asleep, I’m charging.”',
          'Ten minutes each side.',
          'She’s a hundred per cent wool and forty per cent charged.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 1 }, () => {
          m.at({ at: [0, 0.18, 0.2], lean: -52 }, () =>
            m.at({ at: [0, -0.2, 0] }, () => sheep(m, 'cream', 'umber', false, true)),
          );
        }),
    );
    m.part(
      'teal',
      (t) => {
        drum(t, 0.78, -0.1, 0, 0.42, 0.2, 14, 0.03);
      },
      half,
    );
    m.part('glass', (t) => drum(t, 0.78, -0.1, 0.42, 0.66, 0.075, 10, 0.005), glass);
    m.part('marigold', (t) => drum(t, 0.78, -0.1, 0.43, 0.6, 0.066, 10, 0.003), shiny);
    m.part(
      'flamingo',
      (t) => {
        rod(t, v(0.78, 0.5, -0.1), v(0.84, 0.8, -0.1), 0.01, 4);
      },
      half,
    );
    m.solid(-0.46, 0.46, -0.6, 0.66, 1);
    m.solidRound(0.78, -0.1, 0.21, 0.6);
  },
});

/** Hay on a table: the staff canteen. */
export const canteen = piece({
  id: 'in_solar_hay',
  name: 'Hay, neatly',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('honey') },
  build(o, m) {
    const bale = (x: number, y: number, z: number, c: string) => {
      m.part(c, (t) => bx(t, x, y, z, 1.0, 0.44, 0.56, 0.06), { gloss: 0 });
      m.part(
        'poppy',
        (t) => {
          for (const s of [-1, 1]) bx(t, x + s * 0.27, y - 0.003, z, 0.04, 0.45, 0.572, 0.02);
        },
        half,
      );
      m.part(
        'butter',
        (t) => {
          for (let i = 0; i < 7; i++)
            rod(
              t,
              v(x - 0.42 + i * 0.14, y + 0.43, z - 0.2 + (i % 3) * 0.16),
              v(x - 0.36 + i * 0.12, y + 0.52, z - 0.26 + (i % 2) * 0.2),
              0.01,
              3,
            );
        },
        matt,
      );
    };
    bale(-0.55, 0, -0.32, o.skin);
    bale(0.55, 0, -0.32, `${o.skin}-`);
    bale(0.05, 0.44, -0.32, o.skin);
    m.solid(-1.1, 1.1, -0.62, 0, 0.9);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'solar',
  name: 'Shepherd’s hut',
  w: 12.4,
  d: 7.8,
  h: 3.2,
  floor: 'boards',
  paper: 'planks',
  paint: { wall: 'verdigris', floor: 'larch', floor2: 'waffle', trim: 'snow', wood: 'larch' },
  says: [
    'In for the night, girls. Plugs in.',
    'If you can’t sleep, count them. If you can’t see, plug one in.',
    'Lovely sunny day. They’re absolutely full.',
    'Dolly’s flat again. It’s a hill thing.',
    'Don’t rub them. You’ll be all day getting a jumper off.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.5, h: 2.3, c: 'leaf' },
    { kind: 'window', wall: 'back', along: -3.2, w: 1.7, h: 1.4, up: 1.2, bars: 'cross' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.7, h: 1.4, up: 1.2, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_solar_sockets', wall: ['back', -1.8, 0.8], o: { n: 5 } },
    { p: 'in_solar_sheep', at: [3.6, 0, 1.75], deg: -16, o: { note: 0 } },
    {
      p: 'in_solar_sheep',
      at: [1.8, 0, 1.9],
      deg: -4,
      o: { note: 4, c: 'cream', light: 'flame', power: 1.2 },
    },
    { p: 'in_solar_sheep', at: [0.0, 0, 1.95], deg: 6, o: { note: 7 } },
    { p: 'in_solar_hay', wall: ['left', 1.8] },
    { p: 'in_solar_flower', at: [-3.3, 0, 1.7], deg: 14 },
    { p: 'in_solar_cream', at: [4.3, 0, -1.7], deg: -18 },
    { p: 'in_solar_moon', at: [-3.9, 0, -1.5], deg: 0 },
    { p: 'in_solar_deckchair', at: [1.7, 0, -1.5], deg: -14 },
    { p: 'in_rest_lantern', at: [1.8, 0, 0.0], o: { drop: 0, skin: 'poppy', power: 1.9, s: 1.5 } },
    { p: 'in_rest_lantern', at: [-2.6, 0, 0.0], o: { drop: 0, skin: 'poppy', power: 1.7, s: 1.5 } },
    { p: 'in_doormat', at: [0.4, 0, -3.5], o: { w: 1.3, skin: 'leaf' } },
  ],
};
export default room;

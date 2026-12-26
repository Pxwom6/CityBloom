import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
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
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { appears, beltOf, flat, mouse, sandwich, shiny, TAU } from './_works-one';

/** The pencil mill: a sharpener you could lose a tree in, shavings like autumn, and one pencil that is a giraffe. */

/** A pencil standing up, `h` to its point: six sides, a scalloped cut, a lead, and a rubber at its foot. */
function pencilOn(m: RoomMaker, r: number, h: number, c = 'sunflower', rubber = true): void {
  const six = (y: number, k: number): V3[] =>
    Array.from({ length: 6 }, (_, i) => v(cos((i / 6) * TAU) * k, y, sin((i / 6) * TAU) * k));
  const y0 = rubber ? r * 1.5 : 0;
  const y1 = h - r * 3.4;
  m.part(
    c,
    (t) => {
      const [a, b] = [six(y0, r), six(y1, r)];
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6;
        const n: V3 = [a[i]![0] + a[j]![0], 0, a[i]![2] + a[j]![2]];
        facing(t, [a[i]!, a[j]!, b[j]!, b[i]!], n);
        if (!rubber) facing(t, [a[i]!, a[j]!, v(0, y0, 0)], [0, -1, 0]);
      }
    },
    { gloss: 0.8, crease: 20 },
  );
  m.part(
    'birch',
    (t) => lathe(t, [p(r * 0.92, y1 - r * 0.1), p(r * 0.3, h - r * 1.05), p(0, h - r * 1.05)], 12),
    { gloss: 0.1 },
  );
  m.part(
    `${c}-`,
    (t) => {
      const a = six(y1, r);
      for (let i = 0; i < 6; i++) {
        const [q, j] = [a[i]!, a[(i + 1) % 6]!];
        const mid: V3 = [((q[0] + j[0]) / 2) * 0.86, y1 + r * 0.62, ((q[2] + j[2]) / 2) * 0.86];
        facing(t, [q, j, mid], [mid[0], r * 0.4, mid[2]]);
      }
    },
    { gloss: 0.8, crease: 20 },
  );
  m.part('ink', (t) => lathe(t, [p(r * 0.32, h - r * 1.15), p(r * 0.06, h), p(0, h)], 9), { gloss: 0.6 });
  if (rubber) {
    m.part(
      'silver',
      (t) =>
        lathe(
          t,
          [
            p(r * 1.02, r * 0.75),
            p(r * 1.06, r * 0.9),
            p(r * 1.0, r * 1.1),
            p(r * 1.06, r * 1.3),
            p(r * 1.02, r * 1.55),
          ],
          12,
        ),
      shiny,
    );
    m.part(
      'flamingo',
      (t) => lathe(t, [p(0, 0), p(r * 0.8, 0), p(r * 0.95, r * 0.2), p(r * 0.95, r * 0.78)], 12),
      { gloss: 0.2 },
    );
  }
}

/** One long curl off a pencil: wood, with a wavy edge of paint. It winds up from y = 0. */
function shaving(m: RoomMaker, r: number, turns: number, c = 'sunflower', rise = 0.34): void {
  const n = Math.round(turns * 13);
  const at = (i: number, k: number): V3 => {
    const g = (i / 13) * TAU;
    const q = r * (1 - (i / n) * 0.25) * k;
    return v(cos(g) * q, (i / 13) * r * rise * 2 + (1 - k) * r * 0.75, sin(g) * q);
  };
  const strip = (t: Tris, a: (i: number) => number, b: (i: number) => number) => {
    for (let i = 0; i < n; i++) {
      const q = [at(i, a(i)), at(i + 1, a(i + 1)), at(i + 1, b(i + 1)), at(i, b(i))];
      const g = ((i + 0.5) / 13) * TAU;
      facing(t, q, [cos(g), 1.2, sin(g)]);
      facing(
        t,
        q.map(([x, y, z]) => v(x, y - 0.008, z)),
        [-cos(g), -1.2, -sin(g)],
      );
    }
  };
  m.part(
    'birch',
    (t) =>
      strip(
        t,
        () => 0.25,
        () => 0.88,
      ),
    { gloss: 0.1, crease: 40 },
  );
  m.part(
    c,
    (t) =>
      strip(
        t,
        () => 0.88,
        (i) => (i % 2 ? 1.06 : 0.97),
      ),
    { gloss: 0.6, crease: 40 },
  );
}

/** The sharpener, and in it a pencil as long as a boat. */
export const sharpener = piece({
  id: 'in_i111_2_sharpener',
  name: 'The big sharpener',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    l: size('The pencil', 4.4, 2.5, 6, 0.1),
    skin: skin('tomato'),
    pencil: skin('sunflower', 'Pencil'),
  },
  build(o, m) {
    const y = 1.3;
    const r = 0.52;
    // Its block is a wedge, as they are: high at the back, a blade across the top.
    m.part(
      o.skin,
      (t) => {
        const [a, b] = [1.0, 0.92];
        const f: V3[] = [v(-a, 0, -b), v(a, 0, -b), v(a, 1.95, -b), v(-a, 2.35, -b)];
        const k = f.map(([x, h, z]) => v(x, h, -z));
        facing(t, f, [0, 0, -1]);
        facing(t, k, [0, 0, 1]);
        facing(t, [f[2]!, f[3]!, k[3]!, k[2]!], [0.2, 1, 0]);
        facing(t, [f[0]!, f[3]!, k[3]!, k[0]!], [-1, 0, 0]);
        facing(t, [f[1]!, f[2]!, k[2]!, k[1]!], [1, 0, 0]);
      },
      { gloss: 0.8 },
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 0; i < 6; i++)
          soft(t, -0.72 + i * 0.29, -0.6 + i * 0.29, 0.25, 1.65, -0.955, -0.9, 0.02);
      },
      { gloss: 0.6 },
    );
    m.at({ at: [-1.0, y, 0], deg: 90 }, () => {
      m.part('soot', (t) => board(t, round(22, r * 1.12), -0.01, 0.02), flat);
    });
    m.at({ at: [0, 2.17, 0.06], tip: 11.3 }, () => {
      m.part('chrome', (t) => soft(t, -0.78, 0.7, 0, 0.06, -0.5, 0.52, 0.01), shiny);
      m.part(
        'gunmetal',
        (t) => {
          drum(t, 0, 0, 0.05, 0.13, 0.17, 12, 0.02);
        },
        shiny,
      );
      m.part('chrome', (t) => soft(t, -0.13, 0.13, 0.12, 0.145, -0.022, 0.022, 0.004), flat);
    });
    m.toy(
      {
        name: 'sharpener',
        on: true,
        sound: 'whirr',
        says: [
          'Rrrrrrrrrrrrrrip. Lovely.',
          'It started out as long as the street.',
          'It’s a very good point. That’s what we’re here to make.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, y, 0], rate: 0.22 }, () =>
          m.at({ at: [-1.0 - o.l + 0.3, y, 0], tip: 90 }, () =>
            m.at({ at: [0, 0, 0], tip: 180 }, () => {
              pencilOn(m, r, o.l, o.pencil);
            }),
          ),
        );
        // What comes out of the top, and goes on coming.
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0.12, 0, -0.05], rate: 0.16 }, () =>
          m.at({ at: [0.12, 2.3, -0.05] }, () => shaving(m, 0.66, 2.1, o.pencil, 0.36)),
        );
      },
    );
    // Two trestles for the rest of the pencil.
    m.part(
      'oak',
      (t) => {
        for (const x of [-1.9, -0.55 - o.l]) {
          soft(t, x - 0.08, x + 0.08, y - r - 0.13, y - r - 0.01, -0.5, 0.5, 0.02);
          for (const s of [-1, 1]) {
            pipe(t, [v(x, y - r - 0.1, s * 0.4), v(x, 0, s * 0.62)], 0.055, 6);
            pipe(t, [v(x, y - r - 0.05, s * 0.44), v(x, y - r + 0.26, s * 0.56)], 0.055, 6);
          }
        }
      },
      { gloss: 0.3 },
    );
    m.solid(-1.0, 1.0, -0.94, 0.94, 2.4);
    m.solid(-o.l - 0.75, -1, -0.62, 0.62, 1.9);
    m.place([0.1, 0, -1.55], 'work', 'work', 180);
    m.place([-2.9, 0, -1.25], 'work', 'work', 180);
  },
});

/** A heap of curls to jump in, as in a park. Somebody has. */
export const leaves = piece({
  id: 'in_i111_2_heap',
  name: 'Heap of shavings',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How wide', 1.15, 0.5, 2, 0.05),
    n: count('Curls', 12, 4, 26),
    seed: count('Which', 0, 0, 9),
  },
  build(o, m) {
    const cs = ['sunflower', 'marigold', 'tomato', 'honey'];
    for (let i = 0; i < o.n; i++) {
      const g = i * 2.39996 + o.seed;
      const k = Math.sqrt((i + 0.3) / o.n);
      m.at(
        {
          at: [cos(g) * k * o.r, (1 - k) * 0.4 + 0.03, sin(g) * k * o.r],
          deg: i * 71,
          lean: ((i * 41) % 60) - 20,
          tip: ((i * 29) % 50) - 25,
        },
        () => shaving(m, 0.24 + ((i * 3) % 4) * 0.05, 0.9 + (i % 3) * 0.3, cs[(i + o.seed) % 4]!, 0.3),
      );
    }
  },
});
export const jumper = piece({
  id: 'in_i111_2_jumper',
  name: 'Somebody in the shavings',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'heap of shavings',
        kind: 'once',
        secs: 2.6,
        sound: 'swish',
        says: [
          'WHEEEE. Flump.',
          'Every autumn. Every Tuesday. Every time you turn your back.',
          'It’s in my jumper. It IS my jumper.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.5, 0], every: 0.65 }, () => {
          // Two boots, up in the air.
          m.part(
            'denim',
            (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(s * 0.12, 0.2, 0), v(s * 0.2, 0.72, -0.04)], [0.1, 0.09], 8);
            },
            { gloss: 0.1 },
          );
          m.part(
            'tomato',
            (t) => {
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.2, 0.66, -0.04), v(s * 0.23, 0.92, -0.05)], 0.105, 9);
                pipe(t, [v(s * 0.23, 0.93, 0.0), v(s * 0.25, 0.95, -0.2)], [0.1, 0.095], 8);
              }
            },
            { gloss: 0.5 },
          );
        });
        for (let i = 0; i < 6; i++)
          m.move({ k: 'bob', way: [cos(i) * 0.5, 0.7 + (i % 3) * 0.2, sin(i) * 0.5], every: 1.3 }, () =>
            m.at({ at: [cos(i) * 0.4, 0.22, sin(i) * 0.4], deg: i * 60, lean: 20 }, () =>
              shaving(m, 0.17, 0.9, i % 2 ? 'sunflower' : 'tomato'),
            ),
          );
      },
    );
  },
});

/** The good ones, drawn up in a row. One of them has a view. */
export const row = piece({
  id: 'in_i111_2_row',
  name: 'Yellow, yellow, yellow, giraffe',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    n: count('How many', 7, 4, 10),
    giraffe: count('Which one is a giraffe', 3, 1, 9),
    h: size('How tall', 2.6, 1.4, 3.4, 0.1),
    skin: skin('leaf'),
  },
  build(o, m) {
    const gap = 0.62;
    const w = o.n * gap + 0.2;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0, 0.5, -0.72, -0.04, 0.04);
      },
      { gloss: 0.6 },
    );
    m.part(
      'gold',
      (t) => {
        soft(t, -w / 2 - 0.03, w / 2 + 0.03, 0.44, 0.54, -0.75, -0.02, 0.03);
      },
      shiny,
    );
    for (let i = 0; i < o.n; i++) {
      const x = w / 2 - 0.1 - gap / 2 - i * gap;
      if (i !== o.giraffe) {
        m.at({ at: [x, 0.3, -0.38], deg: i * 11 }, () =>
          pencilOn(m, 0.2, o.h - 0.3 - ((i * 5) % 3) * 0.08, 'sunflower', false),
        );
        continue;
      }
      m.toy(
        {
          name: 'giraffe',
          kind: 'once',
          secs: 2.8,
          sound: 'squeak',
          says: [
            'Yellow, yellow, yellow, giraffe.',
            'She’s HB. Honestly a Bit tall.',
            '“Shh. I’m a 2B.” “To be what?” “Not to be found.”',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0.5, -0.38], by: 0.07, every: 1.4 }, () =>
            m.at({ at: [x, 0, -0.38], deg: 16 }, () => {
              const y = o.h + 0.12;
              m.part(
                'sunflower',
                (t) => {
                  pipe(t, [v(0, 0.4, 0), v(0, y * 0.6, 0.01), v(0, y, -0.02)], [0.2, 0.16, 0.13], 10);
                  ball(t, 0, y + 0.09, -0.06, 0.18, 0.95, 11, 7);
                  pipe(t, [v(0, y + 0.06, -0.14), v(0, y - 0.03, -0.34)], [0.13, 0.115], 9);
                  for (const s of [-1, 1])
                    pipe(t, [v(s * 0.12, y + 0.17, 0), v(s * 0.3, y + 0.2, 0.0)], [0.05, 0.02], 6);
                },
                { gloss: 0.3 },
              );
              m.part('coffee', (t) => {
                for (let i = 0; i < 9; i++) {
                  const g = i * 2.2 - 1.8;
                  const yy = 0.75 + i * ((y - 1) / 9);
                  const q = 0.2 - (yy / y) * 0.055;
                  ball(t, cos(g) * q * 0.86, yy, -Math.abs(sin(g)) * q * 0.86, 0.062, 1.1, 7, 4);
                }
                for (const s of [-1, 1]) {
                  pipe(t, [v(s * 0.07, y + 0.2, 0), v(s * 0.08, y + 0.4, 0.02)], 0.022, 5);
                  ball(t, s * 0.08, y + 0.42, 0.02, 0.045, 1, 7, 4);
                }
              });
              m.part('cream2', (t) => ball(t, 0, y - 0.04, -0.35, 0.12, 0.85, 9, 6));
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) {
                    ball(t, s * 0.13, y + 0.14, -0.18, 0.032, 1.15, 7, 4);
                    ball(t, s * 0.045, y + 0.0, -0.46, 0.014, 1, 5, 3);
                  }
                  pipe(
                    t,
                    bend([-0.06, y - 0.07, -0.455], [0, y - 0.11, -0.47], [0.06, y - 0.07, -0.455], 4),
                    0.01,
                    4,
                  );
                },
                shiny,
              );
            }),
          ),
      );
    }
    m.solid(-w / 2, w / 2, -0.72, 0, 2.4);
    m.place([0.6, 0, -1.4], 'watch', 'stand', 180);
  },
});

/** The founder, on the wall, and a pencil on a string beside him: they were asking for it. */
export const founder = piece({
  id: 'in_i111_2_founder',
  name: 'The founder',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1.5, 0.8, 2.2, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'gold',
        (t) => {
          for (const s of [-1, 1]) {
            soft(t, -0.5, 0.5, s * 0.6 - 0.05, s * 0.6 + 0.05, -0.08, 0, 0.02);
            soft(t, s * 0.47 - 0.05, s * 0.47 + 0.05, -0.62, 0.62, -0.08, 0, 0.02);
          }
        },
        shiny,
      );
      m.part(
        'sage',
        (t) => board(t, [p(-0.44, -0.57), p(0.44, -0.57), p(0.44, 0.57), p(-0.44, 0.57)], -0.02, 0.02),
        flat,
      );
      m.part(
        'navy',
        (t) =>
          board(
            t,
            [p(-0.38, -0.56), p(0.38, -0.56), p(0.3, -0.24), p(0.12, -0.16), p(-0.12, -0.16), p(-0.3, -0.24)],
            -0.035,
            0.02,
          ),
        flat,
      );
      m.part('snow', (t) => board(t, [p(-0.08, -0.18), p(0.08, -0.18), p(0, -0.42)], -0.045, 0.02), flat);
      m.part(
        'peach',
        (t) => {
          board(t, round(18, 0.26, 0, 0.1), -0.05, 0.02);
          for (const s of [-1, 1]) board(t, round(8, 0.06, s * 0.26, 0.08), -0.045, 0.02);
        },
        flat,
      );
      m.part(
        'mist',
        (t) => {
          for (const s of [-1, 1]) board(t, round(8, 0.075, s * 0.24, 0.22), -0.06, 0.02);
        },
        flat,
      );
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1]) board(t, round(8, 0.024, s * 0.09, 0.12), -0.07, 0.012);
          pipe(t, bend([-0.06, -0.03, -0.062], [0, -0.045, -0.062], [0.06, -0.03, -0.062], 4), 0.009, 4);
        },
        flat,
      );
      m.toy(
        {
          name: 'the founder',
          kind: 'switch',
          sound: 'scratch',
          says: [
            'Much better.',
            'It was the apprentice. It’s always the apprentice.',
            'He’d have wanted it. (He wouldn’t.)',
            'It rubs out! …It doesn’t rub out.',
          ],
        },
        () => {
          appears(m, [0, 0.05, -0.07], () => {
            m.part('ink', (t) => {
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  bend([s * 0.01, 0.02, -0.075], [s * 0.16, 0.08, -0.075], [s * 0.3, 0.14, -0.075], 5),
                  0.014,
                  5,
                );
                pipe(
                  t,
                  bend([s * 0.01, 0.0, -0.075], [s * 0.18, -0.04, -0.075], [s * 0.3, 0.14, -0.075], 5),
                  0.014,
                  5,
                );
                pipe(
                  t,
                  Array.from({ length: 13 }, (_, i) =>
                    v(s * 0.1 + cos((i / 12) * TAU) * 0.085, 0.12 + sin((i / 12) * TAU) * 0.08, -0.078),
                  ),
                  0.012,
                  5,
                );
                pipe(
                  t,
                  [v(s * 0.1, 0.33, -0.075), v(s * 0.22, 0.56, -0.075), v(s * 0.24, 0.28, -0.075)],
                  0.014,
                  5,
                );
              }
            });
          });
        },
      );
      m.at({ at: [-0.72, -0.1, -0.05], tip: 6 }, () => {
        m.part('snow', (t) => pipe(t, [v(0, 0.5, 0), v(0, 0.2, 0)], 0.008, 4));
        m.at({ at: [0, 0.22, 0], tip: 180 }, () => pencilOn(m, 0.04, 0.5, 'tomato'));
      });
    });
  },
});

/** Pencils by, side by side; the last has been at work, and somebody is on his second. */
export const line = piece({
  id: 'in_i111_2_belt',
  name: 'Pencils, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 4.4, 2, 8, 0.1), skin: skin('two') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 6,
        slow: 16,
        d: 0.8,
        skin: o.skin,
        says: [
          'Every tenth one’s chewed. That’s Dave.',
          'HB. HB. HB. HB. Carrot.',
          'Point left. POINT left. That’s right. Left.',
        ],
      },
      (i) => {
        if (i === 4) {
          m.at({ at: [0, 0.12, 0.3], lean: 90 }, () =>
            m.at({ at: [0, -0.62, 0] }, () => {
              m.part(
                'marigold',
                (t) => lathe(t, [p(0, 0), p(0.02, 0.02), p(0.11, 0.5), p(0.09, 0.62), p(0, 0.64)], 10),
                { gloss: 0.4 },
              );
              m.part('leaf', (t) => {
                for (const k of [-1, 0, 1]) pipe(t, [v(0, 0.6, 0), v(k * 0.07, 0.8, 0.02)], [0.03, 0.012], 5);
              });
            }),
          );
          return;
        }
        for (const x of [-0.17, 0.17])
          m.at({ at: [x, 0.075, 0.36], lean: 90 }, () =>
            m.at({ at: [0, -0.72, 0] }, () => pencilOn(m, 0.072, 0.72, i % 3 === 1 ? 'tomato' : 'sunflower')),
          );
        if (i === 1) m.at({ at: [0, 0.14, 0.06], scale: 0.62 }, () => mouse(m, 'mist', 'tie'));
      },
    );
    m.place([0.3, 0, 0.85], 'work', 'work', 0);
  },
});

/** Lunch, in a pencil case. It has a zip, a ruler, and a cheese one. */
export const tin = piece({
  id: 'in_i111_2_lunch',
  name: 'Lunch in a pencil case',
  shelf: 'work',
  zero: 'middle',
  params: { s: size('How big', 1.5, 0.8, 2.2, 0.1), skin: skin('pool') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        o.skin,
        (t) => {
          soft(t, -0.42, 0.42, 0, 0.12, -0.17, 0.17, 0.05);
          soft(t, -0.42, 0.42, 0.06, 0.3, 0.14, 0.2, 0.025);
        },
        { gloss: 0.3 },
      );
      m.part(
        'gold',
        (t) => {
          hoop(t, 0, 0.125, 0, 0.01, 0.01, 4, 3);
          pipe(t, [v(-0.4, 0.125, -0.165), v(0.4, 0.125, -0.165)], 0.012, 4);
          pipe(t, [v(0.4, 0.125, -0.165), v(0.47, 0.08, -0.22)], 0.014, 4);
        },
        shiny,
      );
      m.toy(
        {
          name: 'lunch',
          kind: 'once',
          secs: 1.8,
          sound: 'pop',
          says: [
            'Cheese. Rubber. Cheese. Rubber. Oh no.',
            'Sandwich, HB: ham and butter.',
            'He measured it. It’s exactly lunch.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.45 }, () => {
            m.at({ at: [-0.2, 0.1, 0], deg: 20 }, () => sandwich(m, 0.8));
          }),
      );
      m.at({ at: [0.06, 0.14, 0.04], lean: 90, deg: 78 }, () => pencilOn(m, 0.03, 0.4, 'tomato'));
      m.part('honey', (t) => soft(t, 0.0, 0.38, 0.11, 0.13, -0.12, -0.05, 0.004), { gloss: 0.6 });
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I111-2',
  name: 'Pencil mill',
  w: 13,
  d: 7.8,
  h: 4.1,
  floor: 'parquet',
  paper: 'half',
  paint: { floor: 'mint', floor2: 'sage' },
  says: [
    'What’s the point? THAT’S the point.',
    'I’m drawing a blank.',
    'He’s sharp. He started out blunt.',
    'It leaves your nose smelling of school.',
    'Did you see a giraffe? No? Good.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.6, w: 1.9, h: 2.8, top: 'arch', c: 'tomato' },
    { kind: 'window', wall: 'back', along: 3.8, w: 1.5, h: 1.9, up: 1.2, top: 'arch', bars: 'cross' },
    { kind: 'window', wall: 'back', along: 1.4, w: 1.5, h: 1.9, up: 1.2, top: 'arch', bars: 'cross' },
    { kind: 'window', wall: 'left', along: -1.6, w: 1.7, h: 1.7, up: 1.3, top: 'arch', bars: 'cross' },
    { kind: 'window', wall: 'front', along: 3.8, w: 1.8, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -4.2, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i111_2_sharpener', at: [4.4, 0, 0.7], deg: -4, o: { l: 4.6 } },
    { p: 'in_i111_2_row', wall: ['back', -3.4, 0], o: { n: 8, giraffe: 4, h: 2.7 } },
    { p: 'in_i111_2_founder', wall: ['left', 1.6, 2.35] },
    { p: 'in_i111_2_heap', at: [4.4, 0, -1.85], o: { r: 1.1, n: 13 } },
    { p: 'in_i111_2_jumper', at: [4.4, 0, -1.85], deg: 15 },
    { p: 'in_i111_2_heap', at: [1.5, 0, -1.7], o: { r: 0.5, n: 5, seed: 3 } },
    { p: 'in_i111_2_belt', at: [-3.7, 0, -1.4], deg: 5, o: { w: 4.4 } },
    { p: 'in_i111_2_lunch', at: [-0.4, 0, -1.9], deg: -20 },
    { p: 'in_w1_lamp', at: [4.0, 0, -1.2], o: { drop: 0.7, skin: 'two' } },
    { p: 'in_w1_lamp', at: [0.2, 0, -0.9], o: { drop: 0.7, skin: 'two' } },
    { p: 'in_w1_lamp', at: [-4.2, 0, -0.4], o: { drop: 0.7, skin: 'two' } },
  ],
};
export default room;

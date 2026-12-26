import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  around,
  asleep,
  bx,
  chip,
  disc,
  egg,
  flat,
  lit,
  matt,
  mouse,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  slab,
  smile,
  squiggle,
} from './_shed';

/** The hop farm: green clouds up in the rafters, a round kiln to dance in, and a sack that breathes. */

/** One hop: a small green cone of leaves, hanging. */
function hop(m: RoomMaker, x: number, y: number, z: number, s = 1): void {
  m.part(
    'pistachio',
    (t) =>
      lathe(
        t,
        [p(0, y - 0.3 * s), p(0.09 * s, y - 0.2 * s), p(0.11 * s, y - 0.08 * s), p(0.05 * s, y), p(0, y)],
        7,
        x,
        z,
      ),
    { gloss: 0.2, crease: 10 },
  );
}

/** Clouds of hops on their bines, slung between the beams. */
export const clouds = piece({
  id: 'in_i001_3_clouds',
  name: 'Hops in the rafters',
  shelf: 'show',
  zero: 'ceiling',
  params: { w: size('Width', 5, 1.5, 9, 0.1), n: count('Clouds', 6, 2, 12), seed: count('Whose', 1, 1, 9) },
  build(o, m) {
    m.part('walnut', (t) => bx(t, 0, -0.16, 0, o.w + 0.5, 0.16, 0.18, 0.02));
    m.toy(
      {
        name: 'hops',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: [
          'Rustle. That’s Friday’s.',
          'Smells of grass and bread and a nap.',
          'It’s raining leaves. It’s forecast.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = -o.w / 2 + ((i + 0.5) / o.n) * o.w;
          const y = -0.42 - speck(i, o.seed) * 0.2;
          const r = 0.36 + speck(i, o.seed + 2) * 0.16;
          m.move({ k: 'swing', axis: [1, 0, 0], at: [x, 0, 0], by: 0.12, every: 1.5 + (i % 3) * 0.2 }, () => {
            m.part(
              i % 2 ? 'leaf' : 'meadow',
              (t) => {
                egg(t, x, y, 0, r, r * 0.62, r * 0.75, 9, 6);
                egg(t, x + r * 0.55, y + 0.1, 0.1, r * 0.55, r * 0.45, r * 0.5, 8, 5);
                egg(t, x - r * 0.6, y + 0.06, -0.08, r * 0.5, r * 0.42, r * 0.5, 8, 5);
              },
              { gloss: 0.1, crease: 12 },
            );
            for (let k = 0; k < 4; k++)
              hop(m, x + (k - 1.5) * r * 0.5, y - r * 0.3 - (k % 2) * 0.08, -r * 0.45 + (k % 3) * 0.2, 1.15);
          });
        }
        appears(m, [0, -1, 0], () => {
          for (let i = 0; i < 10; i++) {
            const x = (speck(i, 5) - 0.5) * o.w;
            m.move({ k: 'ride', way: [0.3, -1.9, 0], every: 2.6, phase: i / 10 }, () =>
              m.part(i % 2 ? 'meadow' : 'pistachio', (t) =>
                egg(t, x, -0.8, (speck(i, 9) - 0.5) * 0.7, 0.07, 0.012, 0.04, 6, 3),
              ),
            );
          }
        });
      },
    );
  },
});

/** The kiln: a round brick room with a tall hat, warm inside, big enough for two and a gramophone. */
export const kiln = piece({
  id: 'in_i001_3_kiln',
  name: 'Kiln with a dance in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How wide', 1.35, 1, 1.8, 0.05), h: size('Up to', 3.6, 3, 5, 0.1) },
  build(o, m) {
    const { r, h } = o;
    // Three quarters of a round wall, its open side to the street; the hat over it cut away the same.
    const [from, to] = [0.12, 3.02];
    const N = 14;
    const at = (i: number, R: number): [number, number] => {
      const a = from + ((to - from) * i) / N;
      return [cos(a) * R, sin(a) * R];
    };
    const y1 = 1.9;
    {
      for (let i = 0; i < N; i++) {
        const [a, b] = [at(i, r), at(i + 1, r)];
        const mid = at(i + 0.5, r);
        const l = Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]));
        const deg = 90 - ((from + ((to - from) * (i + 0.5)) / N) * 180) / 3.14159;
        m.at({ at: [mid[0], 0, mid[1]], deg }, () =>
          m.part(
            i % 2 ? 'brickred' : 'brick',
            (q) => box(q, -l / 2 - 0.03, l / 2 + 0.03, 0, y1, -0.09, 0.09),
            { gloss: 0.1 },
          ),
        );
      }
    }
    m.part('brick-', (t) => {
      for (const s of [0, N]) {
        const e = at(s, r);
        soft(t, e[0] - 0.16, e[0] + 0.16, 0, y1 + 0.08, e[1] - 0.16, e[1] + 0.16, 0.04);
      }
    });
    m.part('cream', (t) => {
      const way = Array.from({ length: N + 1 }, (_, i) => v(at(i, r)[0], y1 + 0.03, at(i, r)[1]));
      pipe(t, way, 0.11, 6);
    });
    // The hat, tile upon tile: only its back half.
    const row = 5;
    for (let k = 0; k < row; k++) {
      const [f0, f1] = [k / row, (k + 1) / row];
      const [R0, R1] = [(r + 0.12) * (1 - f0 * 0.72), (r + 0.12) * (1 - f1 * 0.72)];
      const [Y0, Y1] = [y1 + 0.06 + (h - y1) * f0, y1 + 0.06 + (h - y1) * f1];
      m.part(
        k % 2 ? 'terracotta' : 'terracotta+',
        (t) => {
          for (let i = 0; i < N; i++) {
            const [a, b, c, d] = [at(i, R0 + 0.04), at(i + 1, R0 + 0.04), at(i + 1, R1), at(i, R1)];
            const q = [v(a[0], Y0, a[1]), v(b[0], Y0, b[1]), v(c[0], Y1, c[1]), v(d[0], Y1, d[1])];
            for (const [i0, i1, i2] of [
              [0, 1, 2],
              [0, 2, 3],
            ] as const) {
              t.push(...q[i0]!, ...q[i1]!, ...q[i2]!, ...q[i0]!, ...q[i2]!, ...q[i1]!);
            }
          }
        },
        { crease: 0 },
      );
    }
    // The floor: slats with a glow under them, and hops spread out to dry round the edge.
    m.part('marigold', (t) => disc(t, 0, 0.02, 0, r * 0.98, 20), { glow: 0.55, casts: false });
    m.part('larch', (t) => {
      for (let i = -4; i <= 4; i++) {
        const x = (i * r) / 4.7;
        const d = Math.sqrt(Math.max(0, r * r * 0.9 - x * x));
        box(t, x - 0.09, x + 0.09, 0.03, 0.07, -d, d);
      }
    });
    m.step(-r * 0.7, r * 0.7, -r * 0.7, r * 0.7, 0.07);
    m.part(
      'pistachio',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const q = at(0.8 + i * 1.55, r * 0.8);
          egg(t, q[0], 0.1, q[1], 0.2, 0.1, 0.17, 7, 4);
        }
      },
      { crease: 10 },
    );
    m.toy(
      {
        name: 'kiln',
        kind: 'switch',
        on: true,
        dusk: false,
        sound: 'disco',
        says: [
          'Warm feet! Everybody dances. You have to.',
          'Turn the heat down, the hops are getting ideas.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0.55], rate: 0.12 }, () => {
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * 6.283;
            m.part(
              ['tomato', 'sunflower', 'lagoon', 'flamingo', 'snow'][i]!,
              (t) => ball(t, cos(a) * 0.32, 2.12, 0.55 + sin(a) * 0.32, 0.075, 1, 8, 5),
              lit,
            );
          }
          m.part('brass', (t) => hoop(t, 0, 2.18, 0.55, 0.32, 0.025, 14, 5), shiny);
        });
        m.lamp([0, 1.9, 0.2], 'flame', 1.5, 4.5);
        m.lamp([0, 0.4, -0.7], 'marigold', 0.8, 3);
      },
    );
    m.part('iron', (t) => rod(t, v(0, 2.2, 0.55), v(0, h, 0.55), 0.012, 4));
    // (Walls to walk into, not the open middle.)
    for (let i = 0; i < N; i += 2) {
      const q = at(i + 1, r);
      m.solidRound(q[0], q[1], 0.2, y1);
    }
    m.place([0.35, 0.07, 0.15], 'watch', 'dance', 20);
    m.place([-0.4, 0.07, -0.25], 'watch', 'dance', -160);
  },
});

/** A sack among the sacks. It goes up. It goes down. It has boots. */
export const sack = piece({
  id: 'in_i001_3_sack',
  name: 'Sack that is asleep',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    const plain = (x: number, z: number, h: number, r: number, c: string) => {
      m.part(
        c,
        (t) =>
          lathe(
            t,
            [
              p(0, 0),
              p(r * 0.92, 0),
              p(r * 1.06, h * 0.3),
              p(r * 0.95, h * 0.75),
              p(r * 0.4, h * 0.94),
              p(r * 0.5, h * 1.1),
              p(0, h * 1.02),
            ],
            11,
            x,
            z,
          ),
        matt,
      );
      m.part('tomato', (t) => hoop(t, x, h * 0.94, z, r * 0.4, 0.025, 10, 4));
    };
    plain(0.72, 0.35, 0.95, 0.36, 'straw');
    plain(0.55, -0.42, 0.72, 0.32, 'biscuit');
    m.toy(
      {
        name: 'sack',
        kind: 'once',
        secs: 3.5,
        sound: 'swish',
        says: [
          'Zzzzz. …hops… zzz.',
          'That one’s the farmer.',
          '“Five more minutes,” says the sack.',
          'Best not. He was up at four.',
        ],
      },
      () => {
        m.move(
          { k: 'flicker', at: [-0.12, 0, 0], by: 0.035, rate: 0.13 },
          () => {
            m.part(
              'sand',
              (t) =>
                lathe(
                  t,
                  [p(0, 0), p(0.44, 0), p(0.52, 0.26), p(0.47, 0.66), p(0.27, 0.86), p(0.3, 0.94), p(0, 0.9)],
                  13,
                  -0.12,
                  0,
                ),
              matt,
            );
            m.part('sand-', (t) => {
              for (const [x, y] of [
                [-0.32, 0.5],
                [0.1, 0.62],
                [0.12, 0.2],
              ] as const)
                bx(t, x - 0.02, y - 0.1, -0.47, 0.15, 0.14, 0.03, 0.01);
            });
          },
          false,
        );
        // His boots out at the bottom, his hat on the top, and his nose, just.
        m.part(
          'green',
          (t) => {
            for (const s of SIDES) {
              pipe(t, [v(-0.12 + s * 0.17, 0.1, -0.35), v(-0.12 + s * 0.19, 0.11, -0.62)], [0.1, 0.1], 8);
              egg(t, -0.12 + s * 0.2, 0.19, -0.68, 0.095, 0.17, 0.085, 9, 6);
            }
          },
          satin,
        );
        m.move(
          { k: 'swing', axis: [0, 0, 1], at: [-0.12, 0.9, 0], by: 0.05, every: 5 },
          () => {
            m.at({ at: [-0.12, 1.08, -0.02], lean: 14 }, () => {
              m.part(
                '#e8b98f',
                (t) => {
                  ball(t, 0, 0, 0, 0.23, 0.96, 12, 7);
                  ball(t, 0, -0.03, -0.235, 0.05, 0.9, 7, 4);
                },
                { gloss: 0.3 },
              );
              asleep(m, 0.035, -0.225, 0.09, 0.035);
              m.part('snow', (t) => {
                for (const k of SIDES)
                  pipe(
                    t,
                    bend([0, -0.07, -0.24], [k * 0.12, -0.06, -0.24], [k * 0.19, -0.15, -0.17], 4),
                    [0.045, 0.045, 0.035, 0.015],
                    6,
                  );
              });
              m.part('butter', (t) =>
                lathe(
                  t,
                  [p(0, 0.09), p(0.42, 0.075), p(0.43, 0.095), p(0.24, 0.13), p(0.2, 0.28), p(0, 0.32)],
                  16,
                ),
              );
              m.part('tomato', (t) => lathe(t, [p(0.235, 0.13), p(0.245, 0.14), p(0.228, 0.19)], 16));
            });
          },
          false,
        );
        m.move({ k: 'bob', way: [0.1, 0.5, 0], every: 3.5 }, () => {
          m.part(
            'snow',
            (t) => {
              for (const [x, y, s] of [
                [0.32, 1.72, 0.13],
                [0.52, 1.98, 0.18],
                [0.78, 2.3, 0.24],
              ] as const) {
                box(t, x - s / 2, x + s / 2, y + s * 0.8, y + s, -0.02, 0.02);
                box(t, x - s / 2, x + s / 2, y, y + s * 0.2, -0.02, 0.02);
                pipe(t, [v(x - s * 0.36, y + s * 0.12, 0), v(x + s * 0.36, y + s * 0.88, 0)], s * 0.09, 4);
              }
            },
            { glow: 0.5, casts: false },
          );
        });
      },
    );
  },
});

/** Somebody very small, counting them: a mouse on a stool, with a very long list. */
export const counter = piece({
  id: 'in_i001_3_counter',
  name: 'Mouse who counts the hops',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('larch', (t) => {
      bx(t, 0, 0.62, 0, 0.9, 0.07, 0.6, 0.02);
      for (const x of SIDES)
        for (const z of SIDES) rod(t, v(x * 0.38, 0, z * 0.24), v(x * 0.34, 0.63, z * 0.2), 0.035, 6);
    });
    m.toy(
      {
        name: 'mouse',
        kind: 'once',
        secs: 2.8,
        sound: 'type',
        says: [
          '…nine thousand and six. Nine thousand and— oh, now look.',
          'One. Two. Many.',
          'She has started again. She doesn’t mind.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.04, 0], every: 0.35 }, () => {
          m.at({ at: [0.18, 0.69, 0.05], deg: -25 }, () => mouse(m, 'mist', 1.5));
          m.part('ink', (t) => rod(t, v(0.02, 0.86, -0.12), v(-0.1, 0.72, -0.16), 0.012, 5));
        });
      },
    );
    // The list: over the table, down the front and off across the floor.
    m.part('paper', (t) => {
      slab(t, -0.16, 0.695, -0.08, 0.34, 0.006, 0.44);
      slab(t, -0.16, 0.05, -0.31, 0.34, 0.65, 0.008);
      slab(t, -0.16, 0.012, -0.72, 0.34, 0.008, 0.84);
    });
    m.part('paper', (t) => pipe(t, [v(-0.33, 0.055, -1.14), v(0.01, 0.055, -1.14)], 0.055, 8));
    m.part(
      'navy',
      (t) => {
        for (let i = 0; i < 6; i++) squiggle(t, -0.29, -0.06, 0.58 - i * 0.09, -0.316, 0.035, i);
        for (let i = 0; i < 5; i++) slab(t, -0.18, 0.021, -0.46 - i * 0.12, 0.2, 0.002, 0.02);
      },
      flat,
    );
    m.part(
      'tomato',
      (t) => lathe(t, [p(0, 0.69), p(0.07, 0.69), p(0.08, 0.8), p(0.065, 0.8), p(0, 0.72)], 10, 0.36, -0.18),
      shiny,
    );
  },
});

/** Bales to sit on, with a lantern on the top one. */
export const bales = piece({
  id: 'in_i001_3_bales',
  name: 'Bales and a lantern',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { lamp: skin('tomato', 'Lantern') },
  build(o, m) {
    const bale = (x: number, y: number, z: number, deg: number, c = 'honey') =>
      m.at({ at: [x, y, z], deg }, () => {
        m.part(c, (t) => bx(t, 0, 0, 0, 1.05, 0.44, 0.58, 0.05), { gloss: 0, crease: 10 });
        m.part(
          'honey-',
          (t) => {
            for (let i = 0; i < 9; i++)
              slab(t, (speck(i, 3) - 0.5) * 0.9, 0.06 + speck(i, 6) * 0.32, -0.292, 0.16, 0.014, 0.004);
          },
          flat,
        );
        m.part('tomato', (t) => {
          for (const s of SIDES) bx(t, s * 0.28, -0.004, 0, 0.035, 0.452, 0.596, 0.01);
        });
        m.solid(-0.5, 0.5, -0.28, 0.28, 0.44);
      });
    bale(0.6, 0, 0, 4);
    bale(-0.6, 0, 0.05, -6, 'butter');
    bale(0.05, 0.44, 0.06, 10);
    m.place([-0.75, 0.44, -0.1], 'rest', 'sit', 0);
    m.at({ at: [0.15, 0.88, 0.05] }, () => {
      m.part(
        o.lamp,
        (t) => {
          drum(t, 0, 0, 0, 0.07, 0.13, 10, 0.015);
          lathe(t, [p(0.13, 0.3), p(0.06, 0.38), p(0, 0.4)], 10);
          pipe(t, bend([-0.11, 0.34, 0], [0, 0.66, 0], [0.11, 0.34, 0], 6), 0.012, 4);
          around(4, (c, s) => rod(t, v(c * 0.11, 0.06, s * 0.11), v(c * 0.11, 0.31, s * 0.11), 0.01, 4));
        },
        satin,
      );
      m.toy(
        { name: 'lantern', sound: 'match', dusk: true, says: ['Not too near the straw. It knows.'] },
        () => {
          m.part('flame', (t) => lathe(t, [p(0, 0.08), p(0.05, 0.14), p(0.025, 0.22), p(0, 0.29)], 7), lit);
          m.lamp([0, 0.32, -0.25], 'flame', 1.3, 4.5);
        },
      );
    });
  },
});

/** Hop poles against the wall, with the bines still going up them, and one flower that got mixed in. */
export const poles = piece({
  id: 'in_i001_3_poles',
  name: 'Hop poles',
  shelf: 'walls',
  zero: 'wall',
  params: {
    n: count('Poles', 5, 1, 12),
    h: size('Height', 2.9, 1.5, 4, 0.1),
    apart: size('Apart', 0.62, 0.3, 1.2, 0.02),
  },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * o.apart;
      const h = o.h * (0.88 + speck(i, 2) * 0.12);
      m.part('chestnut', (t) => rod(t, v(x, 0, -0.16), v(x + 0.04, h, -0.1), 0.035, 6));
      m.part('leaf', (t) => {
        pipe(
          t,
          Array.from({ length: 14 }, (_, k) =>
            v(x + cos(k * 1.3) * 0.08, 0.05 + (k / 13) * h * 0.94, -0.16 + sin(k * 1.3) * 0.07),
          ),
          0.018,
          4,
        );
        for (let k = 0; k < 9; k++)
          egg(
            t,
            x + cos(k * 2.1) * 0.17,
            0.2 + (k / 9) * h * 0.86,
            -0.2 - (k % 2) * 0.05,
            0.1,
            0.075,
            0.03,
            6,
            4,
          );
      });
      for (let k = 0; k < 3; k++)
        hop(m, x + (k % 2 ? 0.14 : -0.14), 0.75 + k * 0.72 + (i % 2) * 0.2, -0.24, 0.9);
    }
  },
});

/** Bunting of brown bottles, and the prize for the longest nap. */
export const rosette = piece({
  id: 'in_i001_3_rosette',
  name: 'First prize',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 0.34, 0.15, 0.7, 0.02) },
  build(o, m) {
    m.at({ scale: o.s / 0.34 }, () => {
      m.part('navy', (t) => {
        for (const s of SIDES)
          board(
            t,
            [p(s * 0.02, -0.1), p(s * 0.2, -0.62), p(s * 0.08, -0.56), p(-s * 0.02, -0.66)],
            -0.03 - (s > 0 ? 0.01 : 0),
            0.015,
          );
      });
      m.part(
        'blue',
        (t) => around(12, (c, s) => egg(t, c * 0.25, s * 0.25, -0.05, 0.085, 0.085, 0.03, 7, 4)),
        satin,
      );
      m.part('snow', (t) => plate(t, 0, 0, -0.06, 0.2, 0.03, 18), satin);
      m.at({ at: [0, 0.0, -0.095] }, () => {
        asleep(m, 0.04, 0, 0.07, 0.035);
        smile(m, 0, -0.05, 0, 0.09, 0.009);
      });
      m.part(
        'coral',
        (t) => {
          for (const s of SIDES) chip(t, s * 0.12, -0.03, -0.094, 0.04, 0.03);
        },
        flat,
      );
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I001-3',
  name: 'Hop farm',
  w: 10.4,
  d: 6.4,
  h: 3.7,
  floor: 'boards',
  paper: 'planks',
  dim: 0.25,
  paint: {
    floor: 'butter',
    floor2: 'honey',
    wall: 'redbrick',
    wall2: 'brick',
    trim: 'cream',
    wood: 'walnut',
    one: 'navy',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'Shh. The boss is working.',
    'You only need one dance to dry a hop. We do forty.',
    'I count them jumping over a gate. Then I wake up and it’s lunch.',
    'Mind your head on the clouds.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 2, h: 2.6, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3.6, w: 1.3, h: 1.4, up: 1.1 },
    { kind: 'window', wall: 'back', along: 0.3, w: 1.5, h: 1.3, up: 1.05, c: 'cream' },
    { kind: 'window', wall: 'right', along: 0.4, w: 1.6, h: 1.4, up: 1, c: 'cream' },
  ],
  pieces: [
    { p: 'in_i001_3_kiln', at: [3.0, 0, 1.35], deg: 18, o: { r: 1.45, h: 3.65 } },
    { p: 'in_i001_3_clouds', at: [-1.7, 3.62, 1.7], o: { w: 5.8, n: 8, seed: 2 } },
    { p: 'in_i001_3_sack', at: [-0.05, 0, 0.35], deg: 6 },
    { p: 'in_i001_3_counter', at: [-2.35, 0, 0.35], deg: -14 },
    { p: 'in_i001_3_bales', at: [-3.7, 0, 2.3], deg: -12 },
    { p: 'in_i001_3_poles', wall: ['left', -1.5], o: { n: 5, h: 2.7, apart: 0.58 } },
    { p: 'in_i001_3_poles', wall: ['back', 2.6], o: { n: 3, h: 2.6, apart: 0.62 } },
    { p: 'in_i001_3_rosette', wall: ['back', -0.75, 1.75], o: { s: 0.4 } },
    { p: 'in_vat', at: [-4.1, 0, -1.4], o: { r: 0.7, h: 1.05, skin: 'copper', of: 'honey' } },
    { p: 'in_pallet', at: [4.2, 0, -2.0], deg: 20, o: { n: 5, of: 'greens', skin: 'larch' } },
    {
      p: 'in_rug',
      at: [0.35, 0, -1.3],
      o: { w: 2.3, d: 1.6, round: true, kind: 'rings', a: 'moss', b: 'cream' },
    },
    { p: 'in_cat', at: [0.55, 0.02, -1.2], deg: 30, o: { skin: 'tabby', pose: 'stretched' } },
    { p: 'in_doormat', at: [0.4, 0, -2.8], o: { w: 1.6 } },
  ],
};
export default room;

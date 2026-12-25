import { skin, count, piece, size, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  outward,
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  type P2,
  pipe,
  round,
  sin,
  soft,
  star,
  type Tris,
  v,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  asleep,
  bx,
  egg,
  eyes,
  facing2,
  flat,
  folk,
  lit,
  matt,
  mouse,
  ribbon,
  rod,
  satin,
  shiny,
  SIDES,
  TAU,
  warp,
} from './_shed';

/** The joiner's: one chair, half made, as big as the room; and on its seat, finished, a very small one. */

/** A curl of shaving standing on its edge: `turns` round, `r` across, `w` wide. */
function curl(t: Tris, x: number, y: number, z: number, r: number, w: number, turns = 1.6): void {
  const n = Math.round(turns * 9);
  ribbon(
    t,
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / 9) * TAU;
      const e = r * (0.28 + (0.72 * i) / n);
      return p(x + cos(a) * e, y + r + sin(a) * e);
    }),
    z,
    w,
  );
}

/** The commission. */
export const giant = piece({
  id: 'in_i011_4_giant',
  name: 'Chair, half made',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.5, 1.4, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'larch',
        (t) => {
          for (const s of SIDES) {
            drum(t, s * 1.15, -0.95, 0, 1.55, 0.15, 12, 0.03);
            pipe(
              t,
              [v(s * 1.15, 0, 0.95), v(s * 1.15, 1.6, 0.95), v(s * 1.2, 3.35, 1.25)],
              [0.15, 0.17, 0.12],
              11,
            );
            rod(t, v(s * 1.15, 0.65, -0.95), v(s * 1.15, 0.65, 0.95), 0.08, 8);
          }
          rod(t, v(-1.15, 0.85, 0.95), v(1.15, 0.85, 0.95), 0.08, 8);
        },
        satin,
      );
      m.part(
        'honey',
        (t) => {
          bx(t, 0, 1.5, 0, 2.75, 0.2, 2.4, 0.1);
          for (const [x, h] of [
            [-0.75, 1.5],
            [-0.25, 1.52],
            [0.25, 0.75],
          ] as const)
            pipe(t, [v(x, 1.65, 1.0), v(x * 1.02, 1.65 + h, 1.0 + h * 0.17)], 0.075, 8);
          pipe(
            t,
            bend([-1.2, 3.2, 1.22], [-0.7, 3.62, 1.3], [0.1, 3.48, 1.28], 6),
            [0.16, 0.17, 0.17, 0.16, 0.13],
            9,
          );
        },
        satin,
      );
      // Where it's still pencil: the rest of the back, in dotted lines.
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 7; i++) {
            const k = i / 7;
            rod(
              t,
              v(0.2 + k * 0.95, 3.5 - k * k * 0.28, 1.28),
              v(0.2 + (k + 0.09) * 0.95, 3.5 - (k + 0.09) * (k + 0.09) * 0.28, 1.28),
              0.025,
              4,
            );
            rod(
              t,
              v(0.76, 1.75 + k * 1.6, 1.02 + k * 0.27),
              v(0.76, 1.87 + k * 1.6, 1.04 + k * 0.27),
              0.025,
              4,
            );
          }
        },
        { gloss: 0, glow: 0.3, casts: false },
      );
      // A leg nobody has got to: books.
      m.toy(
        {
          name: 'small chair',
          kind: 'once',
          secs: 3,
          sound: 'squeak',
          says: [
            'That’s the finished one. It’s for a dormouse.',
            'Measure twice, read the order properly once.',
            'He’s very pleased with the small one.',
          ],
        },
        () => {
          m.at({ at: [-0.05, 1.7, -0.45], scale: 1.9 }, () => {
            m.part(
              'tomato',
              (t) => {
                for (const s of SIDES) {
                  rod(t, v(s * 0.12, 0, -0.1), v(s * 0.12, 0.24, -0.1), 0.02, 5);
                  rod(t, v(s * 0.12, 0, 0.12), v(s * 0.13, 0.55, 0.16), 0.02, 5);
                }
                bx(t, 0, 0.23, 0, 0.32, 0.04, 0.3, 0.012);
                bx(t, 0, 0.42, 0.15, 0.27, 0.14, 0.03, 0.012);
              },
              shiny,
            );
            m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.7 }, () =>
              m.at({ at: [0, 0.27, 0], scale: 0.95 }, () => mouse(m, 'crust')),
            );
          });
          appears(m, [-0.05, 2.6, -0.5], () => {
            for (let i = 0; i < 4; i++)
              m.move({ k: 'ride', way: [(i - 1.5) * 0.35, 0.6, -0.1], every: 1.2, phase: i / 4 }, () =>
                m.part(
                  ['neonyellow', 'neonpink', 'neongreen', 'neonblue'][i]!,
                  (t) => board(t, star(5, 0.09, 0.045, (i - 1.5) * 0.1, 2.35), -0.6, 0.03),
                  lit,
                ),
              );
          });
        },
      );
    });
    const k = o.s;
    for (const x of SIDES) for (const z of SIDES) m.solidRound(x * 1.15 * k, z * 0.95 * k, 0.2 * k, 3);
  },
});

/** The steps up to it. */
export const ladder = piece({
  id: 'in_i011_4_ladder',
  name: 'Steps',
  shelf: 'work',
  zero: 'middle',
  params: { h: size('Height', 1.7, 0.8, 3, 0.1) },
  build(o, m) {
    m.part(
      'teal',
      (t) => {
        for (const s of SIDES) {
          rod(t, v(s * 0.34, 0, -0.5), v(s * 0.26, o.h, 0), 0.04, 5);
          rod(t, v(s * 0.34, 0, 0.45), v(s * 0.26, o.h, 0.04), 0.035, 5);
        }
        for (let i = 1; i < 5; i++) bx(t, 0, (i * o.h) / 5, -0.5 + i * 0.1, 0.6, 0.04, 0.16, 0.01);
        bx(t, 0, o.h, 0.02, 0.6, 0.05, 0.3, 0.01);
      },
      satin,
    );
  },
});

/** The plane, and what comes out of it. */
export const plane = piece({
  id: 'in_i011_4_plane',
  name: 'Bench and plane',
  shelf: 'work',
  zero: 'back',
  solid: 'own',
  params: { w: size('Bench', 3.2, 2, 5, 0.1) },
  build(o, m) {
    const w = o.w;
    m.part(
      'walnut',
      (t) => {
        bx(t, 0, 0.74, -0.45, w, 0.14, 0.75, 0.03);
        for (const s of SIDES)
          for (const z of [-0.2, -0.7]) bx(t, s * (w / 2 - 0.2), 0, z, 0.16, 0.76, 0.16, 0.02);
        bx(t, 0, 0.22, -0.45, w - 0.3, 0.07, 0.6, 0.02);
      },
      satin,
    );
    m.part('honey', (t) => bx(t, 0, 0.88, -0.45, w * 0.92, 0.1, 0.34, 0.01));
    m.toy(
      {
        name: 'plane',
        kind: 'once',
        secs: 4.5,
        sound: 'swish',
        says: [
          'Shhhhhhhhhhhhhhhhhhhhhhhhhhhp.',
          'One piece! ONE PIECE! Nobody sneeze.',
          'It goes out of the door. We post the end back.',
          'New record. Ring my mum.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [w * 0.62, 0, 0], time: 1.6 }, () => {
          m.at({ at: [-w * 0.32, 0.98, -0.45] }, () => {
            m.part(
              'blue',
              (t) => {
                bx(t, 0, 0, 0, 0.7, 0.12, 0.24, 0.03);
                pipe(t, bend([0.2, 0.1, 0], [0.34, 0.34, 0], [0.16, 0.34, 0], 4), 0.045, 6);
                ball(t, -0.24, 0.2, 0, 0.07, 1, 8, 5);
              },
              shiny,
            );
            m.part(
              'chrome',
              (t) =>
                m.at({}, () =>
                  facing2(t, [
                    v(-0.02, 0.1, -0.09),
                    v(-0.02, 0.1, 0.09),
                    v(0.12, 0.34, 0.09),
                    v(0.12, 0.34, -0.09),
                  ]),
                ),
              shiny,
            );
          });
        });
        // The curl: it comes off the end and goes for a walk along the ceiling.
        appears(m, [-w * 0.3, 1.15, -0.45], () => {
          const way: P2[] = [];
          for (let i = 0; i <= 96; i++) {
            const k = i / 96;
            const a = k * TAU * 8;
            way.push(
              p(-w * 0.28 + k * (w * 0.5 + 4.6) + sin(a) * 0.22, 1.35 + k * 1.3 + (1 - cos(a)) * 0.24),
            );
          }
          m.part('birch', (t) => ribbon(t, way, -0.55, 0.26), { gloss: 0.3, casts: false });
        });
      },
    );
    m.solid(-w / 2, w / 2, -0.85, 0, 1);
    m.place([-0.3, 0, -1.2], 'work', 'work', 180);
  },
});

/** A heap of curls to jump in. */
export const curls = piece({
  id: 'in_i011_4_curls',
  name: 'Heap of curls',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.1, 0.5, 2, 0.05), who: yes('Somebody in it', true) },
  build(o, m) {
    m.part('birch', (t) => egg(t, 0, 0, 0, o.r * 0.82, 0.3 * o.r, o.r * 0.7, 14, 5), matt);
    m.toy(
      {
        name: 'curls',
        kind: 'once',
        secs: 2,
        sound: 'swish',
        tread: true,
        says: ['Whumpf!', 'Straight from the barber’s.', 'You’ll be finding those in your socks till June.'],
      },
      () => {
        for (let k = 0; k < 3; k++)
          m.move({ k: 'bob', way: [0, 0.2 + k * 0.1, 0], every: 0.5 + k * 0.14, phase: k / 3 }, () =>
            m.part(
              ['birch', 'honey', 'larch'][k]!,
              (t) => {
                for (let i = k; i < 20; i += 3) {
                  const a = i * 2.4;
                  const r = Math.sqrt((i + 0.5) / 20) * o.r * 0.95;
                  m.at({}, () =>
                    curl(
                      t,
                      cos(a) * r,
                      0.34 * o.r * (1 - (r / o.r) * (r / o.r)),
                      sin(a) * r * 0.82,
                      0.15 + speck(i, 3) * 0.13,
                      0.17 + speck(i, 5) * 0.13,
                      1.3 + speck(i, 7),
                    ),
                  );
                }
              },
              { gloss: 0.2, crease: 20 },
            ),
          );
      },
    );
    if (o.who) {
      // Whoever jumped first: boots.
      m.part(
        'tomato',
        (t) => {
          for (const s of SIDES) {
            rod(t, v(s * 0.13, 0.2, 0.08), v(s * 0.17, 0.66, 0.02), 0.085, 8);
            egg(t, s * 0.18, 0.72, -0.07, 0.09, 0.08, 0.16, 9, 5);
          }
        },
        shiny,
      );
    }
  },
});

/** Where each tool goes, painted on the wall. One isn't a tool. */
export const shadows = piece({
  id: 'in_i011_4_shadows',
  name: 'Tools’ shadows',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('snow', (t) => soft(t, -1.75, 1.75, 0, 1.35, -0.05, 0, 0.03));
      const flatOne = (t: Tris, q: readonly P2[]) =>
        facing(
          t,
          q.map(([x, y]) => v(x, y, -0.056)),
          [0, 0, -1],
        );
      // A hammer, a saw, a square; and a cat.
      m.part(
        'lagoon',
        (t) => {
          flatOne(t, [p(1.36, 0.2), p(1.45, 0.2), p(1.44, 0.95), p(1.37, 0.95)]);
          flatOne(t, [p(1.16, 0.92), p(1.6, 0.95), p(1.6, 1.12), p(1.3, 1.12)]);
          flatOne(
            t,
            [p(0.3, 0.38), p(0.98, 0.72), p(0.98, 1.0), p(0.72, 1.02)].map(([x, y]) => p(x, y)),
          );
          flatOne(t, [p(0.1, 0.18), p(0.19, 0.18), p(0.19, 0.95), p(0.1, 0.95)]);
          flatOne(t, [p(-0.35, 0.86), p(0.19, 0.86), p(0.19, 0.95), p(-0.35, 0.95)]);
          flatOne(t, round(18, 0.3, -1.05, 0.44, 1.12));
          flatOne(t, round(16, 0.2, -1.05, 0.9, 0.92));
          for (const s of SIDES)
            flatOne(t, [p(-1.05 + s * 0.185, 0.95), p(-1.05 + s * 0.17, 1.2), p(-1.05 + s * 0.03, 1.07)]);
          flatOne(t, [
            p(-0.8, 0.22),
            p(-0.5, 0.16),
            p(-0.4, 0.4),
            p(-0.48, 0.42),
            p(-0.55, 0.26),
            p(-0.8, 0.32),
          ]);
        },
        flat,
      );
      m.part(
        'tomato',
        (t) => board(t, [p(1.36, 0.2), p(1.45, 0.2), p(1.44, 0.95), p(1.37, 0.95)], -0.13, 0.06, 0.01),
        satin,
      );
      m.part(
        'gunmetal',
        (t) => {
          board(t, [p(1.16, 0.92), p(1.6, 0.95), p(1.6, 1.12), p(1.3, 1.12)], -0.17, 0.12, 0.02);
          board(t, [p(0.3, 0.42), p(0.9, 0.76), p(0.72, 1.02)], -0.1, 0.02);
        },
        shiny,
      );
      m.part('larch', (t) =>
        board(t, [p(0.72, 0.68), p(1.0, 0.72), p(1.0, 1.02), p(0.72, 1.04)], -0.12, 0.05, 0.03),
      );
      m.toy(
        {
          name: 'gap for a cat',
          kind: 'once',
          secs: 2.4,
          sound: 'meow',
          says: [
            'He’s out. He’s always put back by six.',
            'A place for everything, and everything asleep in the sawdust.',
          ],
        },
        () => {
          appears(m, [-1.05, 0.2, -0.1], () =>
            m.at({ at: [-1.05, 0.14, -0.2], scale: 0.98 }, () => {
              m.part('black', (t) => {
                egg(t, 0, 0.3, 0.02, 0.27, 0.32, 0.12, 12, 7);
                ball(t, 0, 0.76, -0.02, 0.19, 0.92, 12, 7);
                for (const s of SIDES) lathe(t, [p(0, 1.06), p(0.07, 0.86), p(0, 0.85)], 5, s * 0.11, -0.02);
              });
              eyes(m, 0, 0.79, -0.19, 0.07, 0.045);
            }),
          );
        },
      );
    });
  },
});

/** The toolbox, and the tool that isn't. */
export const toolbox = piece({
  id: 'in_i011_4_toolbox',
  name: 'Toolbox, occupied',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'coral',
      (t) => {
        bx(t, 0, 0, 0, 1.0, 0.09, 0.55, 0.02);
        for (const z of SIDES) bx(t, 0, 0, z * 0.26, 1.0, 0.3, 0.05, 0.015);
      },
      satin,
    );
    m.part(
      'coral',
      (t) => {
        for (const s of SIDES)
          facing2(t, [
            v(s * 0.5, 0, -0.28),
            v(s * 0.5, 0, 0.28),
            v(s * 0.5, 0.32, 0.28),
            v(s * 0.5, 0.68, 0.05),
            v(s * 0.5, 0.68, -0.05),
            v(s * 0.5, 0.32, -0.28),
          ]);
      },
      satin,
    );
    m.part('larch', (t) => rod(t, v(-0.52, 0.62, 0), v(0.52, 0.62, 0), 0.035, 7));
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2.4,
        sound: 'meow',
        says: ['Mrrp. He’s the spirit level.', 'Prrrr. Do not use as a sander.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.4 }, () => {
          m.part('black', (t) => {
            egg(t, 0.05, 0.27, 0, 0.36, 0.2, 0.2, 13, 7);
            ball(t, -0.32, 0.36, -0.06, 0.155, 0.92, 12, 7);
            for (const s of SIDES)
              lathe(t, [p(0, 0.6), p(0.06, 0.46), p(0, 0.45)], 5, -0.32 + s * 0.09, -0.05);
            pipe(
              t,
              bend([0.38, 0.25, 0], [0.7, 0.4, -0.1], [0.62, 0.05, -0.32], 6),
              [0.05, 0.05, 0.045, 0.04, 0.035, 0.03, 0.02],
              6,
            );
          });
          asleep(m, 0.38, -0.205, 0.06, 0.03, -0.32);
          m.part('icing', (t) => ball(t, -0.32, 0.335, -0.215, 0.014, 1, 5, 3));
        }),
    );
  },
});

/** A log goes in at one end. It is a whole tree's worth of pencil, and there is only one thing to do with it. */
export const sharpener = piece({
  id: 'in_i011_4_sharpener',
  name: 'Sharpener for a tree',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato'), log: skin('sunflower', 'The pencil') },
  build(o, m) {
    const [y, x0] = [0.72, 0.42];
    // The block, the blade, and a box for the curls.
    m.part(
      o.skin,
      (t) => {
        soft(t, -x0, x0, 0.3, 1.14, -0.4, 0.4, 0.08);
        soft(t, -x0 - 0.06, x0 + 0.06, 0, 0.32, -0.46, 0.46, 0.05);
      },
      shiny,
    );
    m.part(
      'chrome',
      (t) => {
        soft(t, -0.3, 0.3, 1.12, 1.17, -0.22, 0.26, 0.012);
        for (const s of SIDES) ball(t, s * 0.16, 1.17, 0.02, 0.045, 0.6, 8, 4);
      },
      shiny,
    );
    m.part('ink', (t) => {
      pipe(t, [v(x0 - 0.02, y, 0), v(x0 + 0.012, y, 0)], 0.26, 18);
      pipe(t, [v(-x0 + 0.02, y, 0), v(-x0 - 0.012, y, 0)], 0.2, 16);
    });
    const pencil = (from: number, to: number, tip: boolean) => {
      // Along x, its point to −x.
      m.part(o.log, (t) => pipe(t, [v(from + (tip ? 0.42 : 0), y, 0), v(to, y, 0)], 0.2, 6), {
        gloss: 0.8,
        crease: 20,
      });
      if (tip) {
        m.part(
          'birch',
          (t) => pipe(t, [v(from + 0.13, y, 0), v(from + 0.43, y, 0)], [0.062, 0.196], 10),
          matt,
        );
        m.part('ink', (t) => pipe(t, [v(from, y, 0), v(from + 0.135, y, 0)], [0.006, 0.064], 9), satin);
      } else m.part('birch', (t) => pipe(t, [v(from - 0.01, y, 0), v(from + 0.01, y, 0)], 0.19, 6), matt);
      m.part('chrome', (t) => pipe(t, [v(to - 0.02, y, 0), v(to + 0.14, y, 0)], 0.215, 12), shiny);
      m.part(
        'blush',
        (t) => pipe(t, [v(to + 0.12, y, 0), v(to + 0.3, y, 0), v(to + 0.34, y, 0)], [0.195, 0.195, 0.15], 12),
        matt,
      );
    };
    const WORK = 3.4;
    m.toy(
      {
        name: 'sharpener',
        kind: 'once',
        secs: 12,
        sound: 'creak',
        then: [
          ['whirr', 0.4],
          ['scratch', 1.2],
          ['scratch', 2.2, 3],
          ['pop', WORK + 0.2],
          ['boing', WORK + 0.9],
          ['scratch', WORK + 1.9, 5],
          ['scratch', WORK + 2.9, 7],
          ['scratch', WORK + 3.9, 5],
          ['giggle', WORK + 5.2],
        ],
        says: [
          'HB. It stands for Humungous Bit of tree.',
          'It’s for the giant. He does the crossword in pen, though.',
          'Oi! Not on the floor! …Oh. That’s quite good.',
          'Mind the point. There is one, for once.',
        ],
      },
      () => {
        // In it goes, turning.
        m.vanish(
          [x0, y, 0],
          () => {
            m.cue({ after: 0.3, lasts: WORK }, () =>
              m.move({ k: 'spin', axis: [1, 0, 0], at: [0, y, 0], rate: 0.9 }, () =>
                pencil(0.2, 1.35, false),
              ),
            );
          },
          { after: 0.3 + WORK, flat: true },
        );
        for (let i = 0; i < 16; i++)
          m.passes(
            [0.45 * sin(i * 2.1) - 0.1, -0.95, -0.75 - 0.3 * ((i * 3) % 4)],
            () =>
              m.part(
                ['birch', 'honey', o.log][i % 3]!,
                (t) => curl(t, 0, 1.16, -0.1, 0.12 + 0.03 * (i % 3), 0.12, 1.4),
                { gloss: 0.2, crease: 20 },
              ),
            { after: 0.7 + i * 0.17, lasts: 0.75, up: 0.55 },
          );
        m.far(() => {
          // Out at the other end, with a point; and up; and then it draws the first thing it thinks of.
          m.passes([-0.7, 0, 0], () => pencil(-1.0, -0.05, true), { after: 0.3 + WORK, lasts: 0.5 });
          const [cx, cz] = [-1.55, -1.75];
          const LINE = 26;
          const spot = (i: number): readonly [number, number] => {
            // A heart, once round.
            const a = (i / LINE) * TAU;
            const s = sin(a);
            const hx = 0.62 * s * s * s;
            const hz = 0.5 * cos(a) - 0.2 * cos(2 * a) - 0.08 * cos(3 * a);
            return [cx + hx, cz + hz];
          };
          const T0 = WORK + 1.5;
          const each = 0.13;
          const upright = (make: () => void) => m.at({ tip: 0 }, make);
          const stand = (at: readonly [number, number]) =>
            m.at({ at: [at[0], 0.02, at[1]], tip: 14, lean: -8 }, () => {
              m.part(o.log, (t) => pipe(t, [v(0, 0.42, 0), v(0, 1.35, 0)], 0.2, 6), {
                gloss: 0.8,
                crease: 20,
              });
              m.part('birch', (t) => pipe(t, [v(0, 0.13, 0), v(0, 0.43, 0)], [0.062, 0.196], 10), matt);
              m.part('ink', (t) => pipe(t, [v(0, 0, 0), v(0, 0.135, 0)], [0.006, 0.064], 9), satin);
              m.part('chrome', (t) => pipe(t, [v(0, 1.33, 0), v(0, 1.49, 0)], 0.215, 12), shiny);
              m.part(
                'blush',
                (t) => pipe(t, [v(0, 1.47, 0), v(0, 1.65, 0), v(0, 1.69, 0)], [0.195, 0.195, 0.15], 12),
                matt,
              );
              m.at({ deg: 180 }, () => eyes(m, 0, 1.05, -0.185, 0.075, 0.045));
            });
          m.passes(
            [cx + 1.6, 0, spot(0)[1]],
            () => m.at({ at: [-1.6, 0, 0] }, () => upright(() => stand([0, 0]))),
            {
              after: WORK + 0.8,
              lasts: 0.7,
              up: 0.7,
            },
          );
          const STEP = 2;
          for (let i = 0; i < LINE; i += STEP) {
            const [a, b] = [spot(i), spot(i + STEP)];
            m.passes([b[0] - a[0], 0, b[1] - a[1]], () => stand(a), {
              after: T0 + i * each,
              lasts: STEP * each,
            });
          }
          for (let i = 0; i < LINE; i++) {
            const [a, b] = [spot(i), spot(i + 1)];
            m.appear(
              [a[0], 0.02, a[1]],
              () =>
                m.part(
                  'tomato',
                  (t) => {
                    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
                    const l = Math.sqrt(dx * dx + dz * dz) || 1;
                    const [nx, nz] = [(-dz / l) * 0.05, (dx / l) * 0.05];
                    const [ex, ez] = [(dx / l) * 0.03, (dz / l) * 0.03];
                    facing(
                      t,
                      [
                        v(a[0] - ex + nx, 0.024, a[1] - ez + nz),
                        v(b[0] + ex + nx, 0.024, b[1] + ez + nz),
                        v(b[0] + ex - nx, 0.024, b[1] + ez - nz),
                        v(a[0] - ex - nx, 0.024, a[1] - ez - nz),
                      ],
                      [0, 1, 0],
                    );
                  },
                  flat,
                ),
              { after: T0 + (i + 1) * each, flat: true },
            );
          }
          m.appear([cx, 0, cz], () => stand([cx, cz - 0.62]), { after: T0 + LINE * each, flat: true });
        });
      },
    );
    m.solid(-x0 - 0.06, x0 + 0.06, -0.46, 0.46, 1.15);
    m.solid(x0, 1.7, -0.2, 0.2, 0.95);
  },
});

/** Planks to be going on with. */
export const planks = piece({
  id: 'in_i011_4_planks',
  name: 'Planks',
  shelf: 'work',
  zero: 'back',
  params: { n: count('How many', 6, 2, 12), h: size('Height', 2.6, 1, 4, 0.1) },
  build(o, m) {
    for (let i = 0; i < o.n; i++)
      m.part(['honey', 'larch', 'crust', 'birch'][i % 4]!, (t) => {
        const [x, h] = [(i - (o.n - 1) / 2) * 0.21, o.h * (0.75 + speck(i, 2) * 0.3)];
        warp(
          t,
          (q) => bx(q, x, 0, 0, 0.18, h, 0.06, 0.01),
          (a, y, z) => v(a + y * 0.02 * (i % 3), y, -0.42 + z + (y / o.h) * 0.34),
        );
      });
  },
});

/** The apprentice. He does the legs. */
export const beaver = piece({
  id: 'in_i011_4_beaver',
  name: 'Beaver, who does the legs',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    // Two posts, and a log across them; the end he's had is a very good chair leg.
    m.part(
      'walnut',
      (t) => {
        for (const x of [-0.85, 0.85]) {
          bx(t, x, 0, -0.35, 0.16, 0.5, 0.3, 0.03);
          bx(t, x, 0, -0.35, 0.3, 0.08, 0.5, 0.02);
        }
      },
      satin,
    );
    m.toy(
      {
        name: 'beaver',
        kind: 'once',
        secs: 3.2,
        sound: 'type',
        says: [
          'Chomp chomp chomp chomp. (Turned oak, by hand. By tooth.)',
          'He’s not allowed near the stairs.',
          'He asked to be paid in stairs.',
          'Best apprentice we’ve had. Eats his mistakes.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.62, -0.35], rate: 1.2 }, () => {
          const along =
            (list: readonly (readonly [number, number])[]) =>
            (t: Tris): void =>
              outward(t, (r) =>
                warp(
                  r,
                  (q) =>
                    lathe(
                      q,
                      list.map(([a, x]) => p(a, x)),
                      14,
                    ),
                  (x, y, z) => v(y, 0.62 + x, -0.35 + z),
                ),
              );
          m.part(
            'chestnut',
            along([
              [0, 0.02],
              [0.2, 0.02],
              [0.21, 0.5],
              [0.2, 0.98],
              [0, 0.98],
            ]),
            matt,
          );
          m.part(
            'bread',
            along([
              [0, 0.975],
              [0.17, 0.975],
              [0.17, 0.985],
              [0, 0.985],
            ]),
            matt,
          );
          m.part(
            'butter',
            along([
              [0, -0.98],
              [0.1, -0.98],
              [0.13, -0.92],
              [0.07, -0.82],
              [0.16, -0.7],
              [0.16, -0.62],
              [0.08, -0.52],
              [0.1, -0.3],
              [0.07, -0.2],
              [0.14, -0.12],
              [0.07, -0.05],
              [0.2, 0.03],
            ]),
            satin,
          );
        });
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0.1, 0.1, 0.25], by: 0.09, every: 0.18 }, () =>
          m.at({ at: [0.1, 0, 0.28], scale: 1.18 }, () => {
            folk(m, {
              c: 'chestnut',
              belly: 'biscuit',
              ear: 'small',
              muzzle: 'biscuit',
              nose: 'ink',
              arms: 'front',
              fat: 1.2,
              body: () => {
                m.part(
                  'teal',
                  (t) =>
                    warp(
                      t,
                      (q) => lathe(q, [p(0.255, 0.12), p(0.262, 0.2), p(0.22, 0.4)], 14),
                      (x, y, z) => v(x, y, z),
                    ),
                  matt,
                );
              },
              head: () => {
                m.part(
                  'snow',
                  (t) => {
                    for (const q of SIDES) bx(t, q * 0.026, -0.2, -0.225, 0.045, 0.1, 0.03, 0.008);
                  },
                  shiny,
                );
                m.part('sunflower', (t) => bx(t, 0.19, 0.03, -0.06, 0.03, 0.035, 0.24, 0.005), satin);
              },
            });
            // A flat tail, for hammering.
            m.part(
              'walnut',
              (t) =>
                m.at({}, () =>
                  warp(
                    t,
                    (q) => egg(q, 0, 0, 0, 0.17, 0.035, 0.3, 14, 5),
                    (x, y, z) => v(x + 0.1, y + 0.05, z + 0.5),
                  ),
                ),
              satin,
            );
          }),
        );
        appears(m, [-0.1, 0.7, -0.4], () => {
          for (let i = 0; i < 9; i++)
            m.move(
              {
                k: 'ride',
                way: [cos(i * 2.4) * 0.6, 0.35 - (i % 3) * 0.3, -0.5 + sin(i * 2.4) * 0.4],
                every: 0.7,
                phase: i / 9,
              },
              () =>
                m.part(i % 2 ? 'butter' : 'bread', (t) => bx(t, -0.05, 0.72, -0.42, 0.07, 0.02, 0.05, 0.004)),
            );
        });
      },
    );
    // What he's done today, in a bucket.
    m.part(
      'tomato',
      (t) => lathe(t, [p(0, 0), p(0.2, 0), p(0.26, 0.4), p(0.23, 0.4), p(0, 0.36)], 14, 1.12, 0.35),
      shiny,
    );
    m.part(
      'butter',
      (t) => {
        for (let i = 0; i < 4; i++) {
          const [dx, dz] = [cos(i * 1.6 + 0.4), sin(i * 1.6 + 0.4)];
          pipe(
            t,
            Array.from({ length: 7 }, (_, k) =>
              v(1.12 + dx * (0.05 + k * 0.03), 0.25 + k * 0.13, 0.35 + dz * (0.05 + k * 0.03)),
            ),
            [0.05, 0.035, 0.06, 0.035, 0.065, 0.035, 0.055],
            7,
          );
        }
      },
      satin,
    );
    m.solid(-0.98, 0.98, -0.6, -0.1, 0.8);
    m.solidRound(0.1, 0.3, 0.3, 1.1);
    m.solidRound(1.12, 0.35, 0.25, 1);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I011-4',
  name: 'Joiner’s shop',
  w: 10.2,
  d: 6.5,
  h: 4.1,
  floor: 'boards',
  paper: 'half',
  dim: 0.3,
  paint: {
    floor: 'larch',
    floor2: 'honey',
    wall: 'pistachio',
    wall2: 'marigold',
    trim: 'larch',
    wood: 'oak',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'He said “a big one”. So.',
    'Whoever it’s for, I hope he’s nice.',
    'Don’t sneeze near the curls.',
    'It’ll be done by Friday. I didn’t say which.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.75, w: 2, h: 2.7, c: 'oak' },
    { kind: 'window', wall: 'front', along: -2.4, w: 1.6, h: 1.4, up: 1.1 },

    { kind: 'window', wall: 'left', along: 0.2, w: 2.2, h: 1.7, up: 1.3 },
    { kind: 'window', wall: 'right', along: 0.9, w: 1.5, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i011_4_giant', at: [0.5, 0, 0.75], deg: 14, o: { s: 1.08 } },
    { p: 'in_i011_4_plane', wall: ['back', 2.75], o: { w: 2.7 } },
    { p: 'in_i011_4_shadows', wall: ['back', 3.05, 1.55], o: { s: 1 } },
    { p: 'in_i011_4_curls', at: [-3.4, 0, -0.55], o: { r: 1.2 } },
    { p: 'in_i011_4_sharpener', at: [-2.9, 0, -2.25], deg: 180 },
    { p: 'in_i011_4_toolbox', at: [-0.15, 0, -2.35], deg: -10 },
    { p: 'in_i011_4_beaver', at: [3.75, 0, -0.75], deg: 34 },
    { p: 'in_i011_4_ladder', at: [2.75, 0, 0.35], deg: -62, o: { h: 1.75 } },
    { p: 'in_i011_4_planks', wall: ['back', -3.6], o: { n: 7, h: 3 } },
    { p: 'in_pendant', at: [-2.6, 0, 0.3], o: { skin: 'sunflower', drop: 1.2, kind: 'ball' } },
    { p: 'in_pendant', at: [3.6, 0, -0.9], o: { skin: 'sunflower', drop: 1.4, kind: 'ball' } },
    { p: 'in_doormat', at: [1.75, 0, -2.85], o: { w: 1.6 } },
  ],
};
export default room;

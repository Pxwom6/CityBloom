import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  facing,
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type Tris,
} from '../../../../inside/shapes';
import { cup, fire } from '../../../kit/shelves/insideHome';
import { folk as animal } from '../../../kit/shelves/insideFolk';
import { beltOf, chain, flat, folk, holeOn, lit, sandwich, shiny, someone, TAU } from './_works-one';

/** The anchor works: one went through the floor, and somebody is down there with it, and is fine. */

/** An anchor hanging by its ring, `s` from ring to arms, its foot at 0. */
function anchorOn(t: Tris, s: number, k = 1): void {
  const r = s * 0.05 * k;
  pipe(t, [v(0, s * 0.06, 0), v(0, s * 0.88, 0)], [r * 1.25, r], 9);
  pipe(
    t,
    Array.from({ length: 13 }, (_, i) =>
      v(cos((i / 12) * TAU) * s * 0.075, s * 0.945 + sin((i / 12) * TAU) * s * 0.075, 0),
    ),
    r * 0.55,
    6,
  );
  pipe(t, [v(-s * 0.25, s * 0.78, 0), v(s * 0.25, s * 0.78, 0)], r * 0.85, 7);
  for (const q of [-1, 1]) {
    ball(t, q * s * 0.25, s * 0.78, 0, r * 1.35, 1, 8, 5);
    pipe(
      t,
      bend([0, s * 0.06, 0], [q * s * 0.3, s * 0.03, 0], [q * s * 0.37, s * 0.32, 0], 6),
      [r * 1.25, r * 1.2, r * 1.1, r, r * 0.9, r * 0.8],
      8,
    );
    board(
      t,
      [p(q * s * 0.27, s * 0.26), p(q * s * 0.47, s * 0.26), p(q * s * 0.4, s * 0.47)],
      -r * 0.9,
      r * 1.8,
      0.01,
    );
  }
}

/** The hole it made, its rope, and a hand that waves. */
export const hole = piece({
  id: 'in_i102_4_hole',
  name: 'Hole, with somebody in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.15, 0.7, 1.7, 0.05), h: size('The rope', 4, 2, 5, 0.1) },
  build(o, m) {
    const { r } = o;
    holeOn(m, r, 'floor-', 1);
    // The anchor's end sticks out, and its rope goes up to the hook.
    m.at({ at: [0.34, 0, 0.44], tip: -16, lean: 6 }, () => {
      m.part(
        'gunmetal',
        (t) => {
          pipe(t, [v(0, -0.5, 0), v(0, 0.86, 0)], 0.13, 10);
          pipe(t, [v(-0.5, 0.52, 0), v(0.5, 0.52, 0)], 0.095, 8);
          for (const s of [-1, 1]) ball(t, s * 0.5, 0.52, 0, 0.15, 1, 9, 6);
          pipe(
            t,
            Array.from({ length: 13 }, (_, i) =>
              v(cos((i / 12) * TAU) * 0.19, 1.02 + sin((i / 12) * TAU) * 0.19, 0),
            ),
            0.06,
            7,
          );
        },
        { gloss: 0.8 },
      );
    });
    m.toy(
      {
        name: 'somebody down there',
        kind: 'once',
        secs: 3.4,
        sound: 'cheer',
        says: [
          '“I’m fine!”',
          '“There’s a cellar! Did we know there’s a cellar?”',
          '“It’s got WINDOWS!”',
          '“Could somebody send down a sandwich? And a chair?”',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.2, 0], every: 0.85 }, () => {
          m.at({ at: [-0.34, -0.6, -0.1], deg: 8 }, () => {
            someone(
              m,
              {
                ...folk(3, 'overalls'),
                face: { skin: 2, hair: 1, cut: 0, hat: 0, shirt: 4, glasses: false },
              },
              { armL: [-172, 14], armR: [-30, 0], head: [8, -6] },
              ['legL', 'legR'],
            );
            m.part(
              'sunflower',
              (t) => {
                dome(t, 0, 1.38, 0.01, 0.27, 0.2, 14, 4);
                drum(t, 0, 0, 1.36, 1.39, 0.33, 16, 0.01);
              },
              shiny,
            );
            m.part('bulb', (t) => ball(t, 0, 1.47, -0.25, 0.06, 1, 8, 5), lit);
          });
        });
      },
    );
    m.lamp([-0.3, 0.35, -0.2], 'butter', 1.1, 2.6);
    // His lunch goes down on a string.
    m.toy(
      {
        name: 'lunch on a string',
        kind: 'once',
        secs: 6,
        sound: 'creak',
        says: ['Down a bit. Down a bit. “Got it!” “No, that’s the string.”', 'Cheese and pickle, express.'],
      },
      () => {
        m.move({ k: 'bob', way: [0, -1.1, 0], every: 6 }, () => {
          m.part('birch', (t) => pipe(t, [v(-0.72, 1.62, 0.3), v(-0.72, o.h, 0.3)], 0.012, 4), {
            casts: false,
          });
          m.part(
            'tomato',
            (t) => {
              soft(t, -0.98, -0.46, 1.1, 1.18, 0.12, 0.48, 0.02);
            },
            { gloss: 0.7 },
          );
          m.part(
            'birch',
            (t) => {
              for (const [x, z] of [
                [-0.96, 0.14],
                [-0.48, 0.14],
                [-0.48, 0.46],
                [-0.96, 0.46],
              ] as const)
                pipe(t, [v(x, 1.16, z), v(-0.72, 1.66, 0.3)], 0.012, 4);
            },
            { casts: false },
          );
          m.at({ at: [-0.8, 1.18, 0.3], scale: 1.3 }, () => sandwich(m));
          m.at({ at: [-0.56, 1.18, 0.3], scale: 1.5 }, () => cup(m, 0, 0, 0, 'pool'));
        });
      },
    );
    m.part('birch', (t) => pipe(t, [v(0.62, 1.05, 0.55), v(0.5, o.h, 0.5)], 0.045, 6), { gloss: 0.1 });
    // Cones, so that nobody else does.
    for (const g of [0.5, 2.1, 3.9])
      m.at({ at: [cos(g) * (r + 0.42), 0, sin(g) * (r + 0.42)] }, () => {
        m.part(
          'tangerine',
          (t) => {
            lathe(t, [p(0, 0.04), p(0.15, 0.04), p(0.05, 0.5), p(0, 0.52)], 12);
            soft(t, -0.2, 0.2, 0, 0.045, -0.2, 0.2, 0.01);
          },
          { gloss: 0.5 },
        );
        m.part('snow', (t) => lathe(t, [p(0.112, 0.22), p(0.12, 0.22), p(0.088, 0.35), p(0.08, 0.35)], 12), {
          gloss: 0.5,
        });
      });
    m.solidRound(0, 0, r * 1.05, 0.9);
    m.place([-0.1, 0, -r - 0.95], 'watch', 'stand', 180);
  },
});

/** The crane, yellow, right across the works, and what hangs on it: it is as big as a boat. */
export const crane = piece({
  id: 'in_i102_4_crane',
  name: 'Crane and anchor',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 12.2, 4, 14, 0.1),
    h: size('Height', 3.9, 2.5, 5, 0.1),
    at: size('Its load', 3, -6, 6, 0.1),
    s: size('How big', 2.75, 1, 3.4, 0.05),
    skin: skin('sunflower'),
  },
  build(o, m) {
    const a = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        for (const y of [o.h - 0.34, o.h - 0.02]) soft(t, -a, a, y, y + 0.1, -0.16, 0.16, 0.02);
        const n = Math.round(o.w / 0.8);
        for (let i = 0; i < n; i++) {
          const [x0, x1] = [-a + (i * o.w) / n, -a + ((i + 1) * o.w) / n];
          pipe(t, [v(x0, o.h - 0.28, 0), v((x0 + x1) / 2, o.h, 0), v(x1, o.h - 0.28, 0)], 0.035, 5);
        }
        for (const s of [-1, 1]) {
          soft(t, s * (a - 0.14) - 0.12, s * (a - 0.14) + 0.12, 0, o.h, -0.12, 0.12, 0.03, true);
        }
      },
      { gloss: 0.7 },
    );
    m.part(
      'tomato',
      (t) => {
        soft(t, o.at - 0.4, o.at + 0.4, o.h - 0.48, o.h - 0.1, -0.24, 0.24, 0.05);
      },
      { gloss: 0.8 },
    );
    m.part('gunmetal', (t) => chain(t, [o.at, o.h - 0.48, 0], [o.at, 0.22 + o.s, 0], 0.085), {
      gloss: 0.8,
    });
    m.toy(
      {
        name: 'anchor',
        kind: 'once',
        secs: 10,
        sound: 'creak',
        then: [
          ['tick', 0.7],
          ['tick', 1.1, 2],
          ['whee', 1.55, -3],
          ['crash', 1.9],
          ['squeak', 3.7],
          ['boing', 4.4],
          ['clunk', 8.6, -4],
        ],
        says: [
          'Up a bit… up a bit… who’s holding the r—',
          'We’ll need another floor.',
          'Number three. The other two are down there with Kev.',
          'Left a bit. Left a bit. LEFT. Your other left.',
          'It’s lighter than it looks. It looks very, very heavy.',
          'This one’s for the ferry. The ferry’s nervous.',
        ],
      },
      () => {
        // What it lands on; and who lives under that.
        m.far(() => {
          m.appear(
            [o.at, 0.02, 0],
            () =>
              m.part(
                'ink',
                (t) => {
                  for (let i = 0; i < 9; i++) {
                    const a = i * 0.698 + 0.2 * (i % 2);
                    const l = o.s * (0.42 + 0.14 * ((i * 5) % 3));
                    let [x, z] = [o.at, 0];
                    for (let k = 1; k < 4; k++) {
                      const b = a + (k % 2 ? 0.28 : -0.3);
                      const [nx, nz] = [o.at + (cos(b) * (l * k)) / 3, (sin(b) * (l * k * 0.8)) / 3];
                      const w = 0.075 * (4 - k) * 0.42;
                      facing(
                        t,
                        [
                          v(x - sin(b) * w * 1.6, 0.016, z + cos(b) * w * 1.6),
                          v(x + sin(b) * w * 1.6, 0.016, z - cos(b) * w * 1.6),
                          v(nx, 0.016, nz),
                        ],
                        [0, 1, 0],
                      );
                      [x, z] = [nx, nz];
                    }
                  }
                },
                flat,
              ),
            { after: 1.88, flat: true },
          );
          for (let i = 0; i < 12; i++)
            m.passes(
              [cos(i * 0.52) * 1.1, 0.2, sin(i * 0.52) * 0.9 - 0.3],
              () =>
                m.part(
                  'oat',
                  (t) =>
                    ball(
                      t,
                      o.at + cos(i * 0.52) * 0.5,
                      0.12,
                      sin(i * 0.52) * 0.3,
                      0.13 + 0.03 * (i % 3),
                      0.8,
                      7,
                      4,
                    ),
                  { casts: false },
                ),
              { after: 1.88 + 0.02 * (i % 4), lasts: 0.8, up: 0.25 },
            );
          for (let i = 0; i < 6; i++)
            m.passes(
              [cos(i * 1.1 + 0.4) * 1.5, 0, sin(i * 1.1 + 0.4) * 1.2 - 0.5],
              () => m.part('honey', (t) => soft(t, o.at - 0.05, o.at + 0.05, 0.02, 0.07, -0.24, 0.12, 0.01)),
              { after: 1.88, lasts: 1.1 + 0.08 * i, up: 1.1 + 0.2 * (i % 3) },
            );
          // Downstairs would like a word.
          m.appear(
            [o.at - 1.15, 0, -1.0],
            () =>
              m.at({ at: [o.at - 1.15, 0, -1.0], deg: 12 }, () => {
                m.part('ink', (t) => drum(t, 0, 0, 0, 0.02, 0.42, 16), flat);
                m.part('waffle', (t) => {
                  for (let i = 0; i < 9; i++)
                    ball(
                      t,
                      cos(i * 0.698) * 0.42,
                      0.02,
                      sin(i * 0.698) * 0.4,
                      0.1 + 0.03 * (i % 3),
                      0.7,
                      6,
                      4,
                    );
                });
                m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.09, every: 0.45 }, () =>
                  m.at({ at: [0, -0.32, 0], scale: 1.25 }, () =>
                    animal(m, {
                      ...{
                        c: 'gunmetal',
                        belly: 'steel',
                        ear: 'none',
                        muzzle: 'blush',
                        nose: 'rose',
                        arms: 'up',
                        fat: 1.1,
                      },
                      head: () => {
                        m.part(
                          'sunflower',
                          (t) => {
                            dome(t, 0, 0.06, 0, 0.235, 0.2, 14, 5);
                            drum(t, 0, -0.06, 0.05, 0.08, 0.27, 16, 0.01);
                          },
                          shiny,
                        );
                        m.part('bulb', (t) => ball(t, 0, 0.17, -0.2, 0.05, 1, 8, 5), lit);
                      },
                    }),
                  ),
                );
              }),
            { after: 3.5, lasts: 5 },
          );
        });
        // Up, slowly; and then down, all at once.
        m.cue({ after: 0.3, lasts: 1.35 }, () =>
          m.move({ k: 'open', way: [0, 0.5, 0] }, () => {
            m.at({ at: [o.at, 0.16, 0] }, () => {
              m.part('navy', (t) => anchorOn(t, o.s, 1.25), { gloss: 0.8 });
              m.part(
                'tomato',
                (t) => {
                  for (const q of [-1, 1]) ball(t, q * o.s * 0.25, o.s * 0.78, 0, o.s * 0.107, 1, 10, 6);
                },
                shiny,
              );
            });
          }),
        );
      },
    );
    for (const s of [-1, 1]) m.solid(s * (a - 0.14) - 0.12, s * (a - 0.14) + 0.12, -0.12, 0.12, o.h);
    m.solid(o.at - o.s * 0.48, o.at + o.s * 0.48, -0.22, 0.22, o.s);
  },
});

/** New ones, learning. They have balloons until they are used to it. */
export const training = piece({
  id: 'in_i102_4_training',
  name: 'Anchors in training',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { n: count('How many', 4, 1, 7), apart: size('Apart', 0.85, 0.5, 1.4, 0.05) },
  build(o, m) {
    const cs = ['tomato', 'sunflower', 'pool', 'flamingo', 'leaf', 'plum', 'marigold'];
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * o.apart;
      const z = i % 2 ? 0.3 : -0.18;
      const s = 0.6 + (i % 3) * 0.09;
      const c = cs[i % 7]!;
      m.toy(
        {
          name: 'small anchor',
          kind: 'once',
          secs: 2.4,
          sound: 'boing',
          note: i * 2,
          says: [
            ['It’s afraid of the deep end.', 'Up is not the way. We’ve told it.'],
            ['Doing ever so well.', 'It sank for four whole seconds on Friday.'],
            ['Loves it up there. That’s the problem.'],
            ['This one’s a natural. At floating.'],
          ][i % 4],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.4, 0], every: 1.2 }, () => {
            m.move(
              { k: 'bob', way: [0.03, 0.16, 0], every: 3 + i * 0.4, phase: i * 0.3 },
              () => {
                m.at({ at: [x, 0.34 + (i % 2) * 0.12, z] }, () => {
                  m.part(i % 2 ? 'teal' : 'navy', (t) => anchorOn(t, s, 1.5), { gloss: 0.8 });
                  m.part('ink', (t) => pipe(t, [v(0, s, 0), v(0.02, s + 0.62, 0)], 0.009, 3), {
                    casts: false,
                  });
                  m.part(
                    c,
                    (t) => {
                      ball(t, 0.02, s + 0.94, 0, 0.27, 1.14, 13, 8);
                      lathe(t, [p(0.05, s + 0.6), p(0.015, s + 0.65)], 7, 0.02, 0);
                    },
                    shiny,
                  );
                  m.part('snow', (t) => ball(t, -0.08, s + 1.04, -0.225, 0.04, 1.3, 6, 4), flat);
                });
              },
              false,
            );
          });
        },
      );
    }
    m.solid((-(o.n - 1) / 2) * o.apart - 0.25, ((o.n - 1) / 2) * o.apart + 0.25, -0.35, 0.5, 1);
    m.place([0, 0, -1.05], 'teach', 'stand', 180);
  },
});

/** Links go by, each through the last. */
export const line = piece({
  id: 'in_i102_4_belt',
  name: 'Chain, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 5, 2, 9, 0.1), skin: skin('two') },
  build(o, m) {
    const n = Math.max(4, Math.round((o.w - 0.5) / 0.42));
    beltOf(
      m,
      {
        w: o.w,
        n,
        slow: 16,
        skin: o.skin,
        sound: 'clunk',
        says: ['The missing link is in the canteen.', 'Clank. Clank. Clank. You get to like it.'],
      },
      (i) => {
        const ring = (up: boolean) => (t: Tris) =>
          pipe(
            t,
            Array.from({ length: 13 }, (_, k) => {
              const [c, s] = [cos((k / 12) * TAU) * 0.27, sin((k / 12) * TAU) * 0.15];
              return up ? v(c, 0.2 + s, 0) : v(c, 0.075, s);
            }),
            0.058,
            7,
          );
        m.part(i === 3 ? 'tomato' : 'steel', ring(i % 2 === 0), shiny);
      },
    );
    m.place([o.w * 0.2, 0, 0.8], 'work', 'work', 0);
    m.place([-o.w * 0.2, 0, 0.8], 'work', 'work', 0);
  },
});

/** The forge: a fire, an anvil, and a hammer that has been told to wait for you. */
export const forge = piece({
  id: 'in_i102_4_forge',
  name: 'Forge',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('brickred') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.75, 0.75, 0, 0.78, -0.45, 0.5, 0.03, true);
        soft(t, -0.75, 0.75, 0.7, 1.1, 0.3, 0.5, 0.03);
      },
      { gloss: 0.1 },
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 0; i < 9; i++)
          box(
            t,
            -0.62 + ((i * 4) % 9) * 0.145,
            -0.38 + ((i * 4) % 9) * 0.145,
            0.1 + (i % 4) * 0.16,
            0.2 + (i % 4) * 0.16,
            -0.456,
            -0.45,
          );
      },
      flat,
    );
    m.part(
      'gunmetal',
      (t) => {
        lathe(
          t,
          [p(0.85, 1.75), p(0.85, 1.85), p(0.3, 2.45), p(0.22, 2.5), p(0.22, 3.6), p(0, 3.6)],
          4,
          0,
          0.05,
        );
      },
      { gloss: 0.4, crease: 20 },
    );
    m.part('iron', (t) => {
      for (const s of [-1, 1]) pipe(t, [v(s * 0.68, 0.76, 0.4), v(s * 0.68, 1.8, 0.4)], 0.04, 6);
    });
    m.at({ at: [0, 0.74, 0] }, () => fire(m, 0, 0, 0, true, 1.2));
    m.solid(-0.75, 0.75, -0.45, 0.5, 2.4);
    m.at({ at: [1.35, 0, -0.35] }, () => {
      m.part('oak', (t) => drum(t, 0, 0, 0, 0.42, 0.3, 14, 0.03), { gloss: 0.2 });
      m.part(
        'iron',
        (t) => {
          soft(t, -0.16, 0.16, 0.42, 0.56, -0.12, 0.12, 0.03);
          soft(t, -0.32, 0.2, 0.54, 0.76, -0.16, 0.16, 0.03);
          pipe(t, [v(0.18, 0.68, 0), v(0.52, 0.72, 0)], [0.1, 0.02], 8);
        },
        { gloss: 0.8 },
      );
      m.toy(
        {
          name: 'hammer',
          kind: 'once',
          secs: 2.4,
          sound: 'clunk',
          says: [
            'Clang! Clang! Tea!',
            'Hit it like it owes you a boat.',
            'It’s a hook, look. For hanging anchors up. It’s very small.',
          ],
        },
        () => {
          m.part(
            'tangerine',
            (t) => pipe(t, bend([-0.18, 0.8, 0], [0.2, 0.8, 0.12], [0.02, 0.8, -0.1], 5), 0.032, 6),
            { glow: 0.8 },
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.95, 0.95, 0], by: 0.55, every: 0.6 }, () =>
            m.at({ at: [-0.05, 1.3, 0], tip: 20 }, () => {
              m.part('birch', (t) => pipe(t, [v(0, 0, 0), v(-0.8, 0, 0)], 0.035, 6));
              m.part('chrome', (t) => soft(t, -0.1, 0.1, -0.17, 0.17, -0.09, 0.09, 0.03), shiny);
            }),
          );
          for (let i = 0; i < 5; i++)
            m.move({ k: 'flicker', at: [0, 0.85, 0], by: 0, rate: 1.7 + i * 0.2, rise: 0.45 }, () =>
              m.part('neonyellow', (t) => ball(t, (i - 2) * 0.1, 0.88, -0.08, 0.026, 1, 5, 3), lit),
            );
        },
      );
      m.solidRound(-0.05, 0, 0.36, 0.8);
      m.place([-0.1, 0, -0.85], 'work', 'work', 180);
    });
  },
});

/** A gull with a helmet, whose crane it says it is. */
export const gull = piece({
  id: 'in_i102_4_gull',
  name: 'Gull in a helmet',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1.6, 0.8, 3, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'gull',
        kind: 'once',
        secs: 2,
        sound: 'quack',
        note: 5,
        says: ['“Mine. Mine. Mine.”', 'Site manager. Self-appointed.', 'He’ll sign for the chips.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.35 }, () =>
          m.at({ scale: o.s }, () => {
            m.part(
              'snow',
              (t) => {
                ball(t, 0, 0.24, 0.02, 0.13, 0.85, 11, 6);
                ball(t, 0, 0.42, -0.09, 0.08, 1, 9, 6);
                pipe(t, [v(0, 0.28, -0.04), v(0, 0.4, -0.08)], [0.09, 0.07], 8);
                pipe(t, [v(0, 0.24, 0.1), v(0, 0.24, 0.28)], [0.08, 0.03], 7);
              },
              { gloss: 0.4 },
            );
            m.part(
              'steel',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.105, 0.26, 0.05, 0.085, 0.8, 8, 5);
              },
              { gloss: 0.4 },
            );
            m.part(
              'marigold',
              (t) => {
                pipe(t, [v(0, 0.41, -0.15), v(0, 0.395, -0.27)], [0.032, 0.012], 6);
                for (const s of [-1, 1]) {
                  pipe(t, [v(s * 0.05, 0.15, 0.02), v(s * 0.05, 0.01, 0)], 0.013, 5);
                  pipe(t, [v(s * 0.05, 0.012, 0), v(s * 0.05, 0.012, -0.08)], [0.012, 0.03], 5);
                }
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.05, 0.44, -0.148, 0.014, 1, 6, 4);
              },
              shiny,
            );
            m.part(
              'tomato',
              (t) => {
                dome(t, 0, 0.455, -0.085, 0.088, 0.075, 11, 4);
                drum(t, 0, -0.095, 0.45, 0.462, 0.115, 12, 0.004);
              },
              shiny,
            );
          }),
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I102-4',
  name: 'Anchor works',
  w: 13,
  d: 7.8,
  h: 4.1,
  floor: 'boards',
  paper: 'planks',
  paint: { floor: 'birch', floor2: 'oat', two: 'marigold' },
  says: [
    'He’s fine. He said so. Twice.',
    'We’re one floor down on yesterday.',
    'Drop it gently. No. GENTLY.',
    'It’s going to hold up the harbour. Or hold it down.',
    'Never stand under one. Or, it turns out, over one.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1, w: 2.4, h: 2.9, c: 'tomato' },
    { kind: 'window', wall: 'back', along: -3.1, w: 1.7, h: 1.7, up: 1.3, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 0.2, w: 1.7, h: 1.7, up: 1.3, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 0.4, w: 1.7, h: 1.7, up: 1.3, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4.4, w: 1.7, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -3.8, w: 1.7, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i102_4_crane', at: [0, 0, 1.0], o: { w: 12.6, at: 3.1, s: 2.7 } },
    { p: 'in_i102_4_gull', at: [-0.6, 4, 1.0], deg: 14 },
    { p: 'in_i102_4_hole', at: [-2.9, 0, -0.8], deg: 0, o: { h: 4 } },
    { p: 'in_i102_4_belt', at: [0.3, 0, 2.75], o: { w: 5.2 } },
    { p: 'in_i102_4_forge', at: [-5, 0, 3], deg: 0 },
    { p: 'in_i102_4_training', at: [4.2, 0, -2.0], deg: 6, o: { n: 4 } },
    { p: 'in_w1_lamp', at: [4.1, 0, -0.9], o: { drop: 0.7, skin: 'two' } },
    { p: 'in_w1_lamp', at: [0.4, 0, -0.9], o: { drop: 0.7, skin: 'two' } },
    { p: 'in_w1_lamp', at: [-4.7, 0, -1.9], o: { drop: 0.7, skin: 'two' } },
    { p: 'in_doormat', at: [1, 0, -3.5], o: { w: 1.9 } },
  ],
};
export default room;

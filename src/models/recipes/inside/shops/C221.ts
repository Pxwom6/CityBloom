import { size, piece, skin, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, board, drum, lathe, p, pipe, round, soft, v, type Tris } from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import {
  appears,
  banker,
  bird,
  bx,
  chip,
  flat,
  folk,
  glasses,
  lit,
  matt,
  mouse,
  rod,
  satin,
  sheep,
  shiny,
  strip,
  warp,
  facing2,
} from './_tall';

/** The abacus office: the back wall is the sum. Counting sheep is on the second desk. */

/** One bead, fat as a cushion, threaded along x. */
const bead = (t: Tris, x: number, y: number, z: number, r: number, wide: number): void =>
  warp(
    t,
    (q) =>
      lathe(
        q,
        [p(0.24 * r, -1), p(0.8 * r, -0.72), p(r, -0.2), p(r, 0.2), p(0.8 * r, 0.72), p(0.24 * r, 1)],
        12,
      ),
    (a, b, c) => [x + b * (wide / 2), y - a, z + c],
  );

/** Their colour, how many never move, their note, and whether they start on the far side. */
const ROWS = [
  ['tomato', 3, 0, true],
  ['sunflower', 5, 2, false],
  ['teal', 4, 4, true],
  ['marigold', 6, 7, false],
  ['blue', 2, 9, true],
] as const;
const BEADS = 9;

/** The great abacus. Each rod slides over when it is pushed, and somebody in accounts is riding the hundreds. */
export const abacus = piece({
  id: 'in_c221_abacus',
  name: 'Great abacus',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('How wide', 8.4, 4, 10, 0.1), skin: skin('oak') },
  build(o, m) {
    const [h, z] = [3.3, -0.34];
    const half = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, s * half - 0.15, s * half + 0.15, 0, h, z - 0.2, z + 0.2, 0.06, true);
          bx(t, s * half, 0, z, 0.5, 0.16, 0.8, 0.05);
          ball(t, s * half, h + 0.13, z, 0.17, 1, 12, 7);
        }
        bx(t, 0, h - 0.24, z, o.w - 0.2, 0.2, 0.26, 0.05);
        bx(t, 0, 0.06, z, o.w - 0.2, 0.18, 0.3, 0.05);
      },
      satin,
    );
    const wide = 0.36;
    ROWS.forEach(([c, stay, note, gone], i) => {
      const y = 0.62 + i * 0.55;
      m.part('brass', (t) => rod(t, v(-half + 0.1, y, z), v(half - 0.1, y, z), 0.035, 7), shiny);
      const far = o.w - 0.36 - BEADS * wide;
      m.part(
        c,
        (t) => {
          for (let k = 0; k < stay; k++) bead(t, half - 0.2 - (k + 0.5) * wide, y, z, 0.245, wide * 0.96);
        },
        { gloss: 0.8 },
      );
      m.toy(
        {
          name: ['ones', 'tens', 'hundreds', 'thousands', 'really big ones'][i]!,
          sound: 'clunk',
          note,
          says:
            i === 2
              ? ['Hold on! He’s holding on.', 'That’s the most fun anybody’s had in accounts.']
              : [
                  'Clack. That’s a lot more now.',
                  'Carry one. Carry it where? Over there.',
                  'It still comes to fish.',
                ],
        },
        () =>
          m.move({ k: 'open', way: [gone ? far : -far, 0, 0] }, () => {
            const from = half - 0.34 - (gone ? far : 0);
            m.part(
              c,
              (t) => {
                for (let k = stay; k < BEADS; k++) bead(t, from - (k + 0.5) * wide, y, z, 0.245, wide * 0.96);
              },
              { gloss: 0.8 },
            );
            if (i === 2)
              m.at({ at: [from - (stay + 1.5) * wide, y + 0.21, z - 0.04], deg: 12, scale: 1.35 }, () => {
                mouse(m, 'mist', 1.35);
                m.part(
                  'tomato',
                  (t) =>
                    board(
                      t,
                      [p(-0.03, 0.2), p(0.03, 0.2), p(0.045, 0.07), p(0, 0.02), p(-0.045, 0.07)],
                      -0.135,
                      0.014,
                    ),
                  matt,
                );
                m.part('ink', (t) => soft(t, -0.14, 0.14, 0.34, 0.36, -0.13, 0.13, 0.01), satin);
                m.part('ink', (t) => drum(t, 0, 0, 0.35, 0.5, 0.085, 10, 0.02), satin);
              });
          }),
      );
    });
    // Two brass lights over it, since it is the thing to look at.
    for (const s of [-1, 1])
      m.at({ at: [(s * o.w) / 4, h - 0.1, z - 0.2] }, () => {
        m.part('brass', (t) => pipe(t, [v(0, 0, 0.1), v(0, 0.24, -0.1), v(0, 0.2, -0.36)], 0.025, 6), shiny);
        m.toy({ name: 'light', sound: 'click', dusk: true, says: ['For seeing the big numbers.'] }, () => {
          m.part('sunflower', (t) => bx(t, 0, 0.12, -0.4, 0.6, 0.1, 0.16, 0.04), { glow: 0.5, casts: false });
          m.part('bulb', (t) => bx(t, 0, 0.09, -0.4, 0.5, 0.04, 0.1, 0.015), lit);
          m.lamp([0, -0.1, -0.6], 'bulb', 1.1, 4.2);
        });
      });
    m.solid(-half - 0.25, half + 0.25, -0.7, 0, 1.6);
    m.place([1.6, 0, -1.15], 'work', 'work', 180);
    m.place([-1.9, 0, -1.2], 'watch', 'stand', 180);
  },
});

/** Accounts, counting sheep: they come round again and again, and he has never got past nine. */
export const nap = piece({
  id: 'in_c221_nap',
  name: 'Desk for counting sheep',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('walnut') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.64, 0, 1.7, 0.09, 0.8, 0.03);
        for (const s of [-1, 1]) bx(t, s * 0.6, 0, 0, 0.42, 0.66, 0.68, 0.03);
        bx(t, 0, 0.2, -0.28, 0.9, 0.46, 0.06, 0.02);
      },
      satin,
    );
    m.part(
      'brass',
      (t) => {
        for (const s of [-1, 1])
          for (const y of [0.14, 0.34, 0.54]) ball(t, s * 0.6, y, -0.36, 0.03, 1, 6, 4);
      },
      shiny,
    );
    m.at({ at: [0.62, 0.73, 0.05] }, () => banker(m, 'leaf', 1.15));
    m.at({ at: [-0.58, 0.73, -0.05], scale: 1.5 }, () => good(m, 'cups', 2));
    // Head on his arms on a heap of paper, which goes up and down.
    m.toy(
      {
        name: 'accounts',
        kind: 'once',
        secs: 3,
        sound: 'hum',
        says: [
          '“…seven… eight… nine… zzzz.”',
          'Every time. He’s never seen ten.',
          'He’s not asleep. He’s counting.',
        ],
      },
      () => {
        m.part('paper', (t) => {
          for (let i = 0; i < 4; i++)
            bx(t, 0.02 * (i % 2), 0.73 + i * 0.022, -0.02, 0.62 - i * 0.03, 0.02, 0.4, 0.004);
        });
        m.move(
          { k: 'bob', way: [0, 0.05, 0], every: 3.6 },
          () =>
            m.at({ at: [0, 0.16, 0.34] }, () =>
              folk(m, {
                c: 'tabby',
                belly: 'cream2',
                muzzle: 'cream2',
                ear: 'round',
                arms: 'front',
                sit: true,
                asleep: true,
                fat: 1.15,
                head: () => {
                  glasses(m, 'gold');
                  m.at({ at: [0, 0.12, 0], tip: 14 }, () => {
                    m.part(
                      'blue',
                      (t) => {
                        lathe(t, [p(0.17, 0.02), p(0.15, 0.1), p(0.09, 0.2), p(0, 0.26)], 10);
                        pipe(
                          t,
                          [v(0, 0.22, 0), v(-0.14, 0.25, 0), v(-0.25, 0.1, -0.02)],
                          [0.06, 0.04, 0.02],
                          6,
                        );
                      },
                      matt,
                    );
                    m.part(
                      'snow',
                      (t) => {
                        ball(t, -0.25, 0.07, -0.02, 0.05, 1, 7, 4);
                        lathe(t, [p(0.175, 0), p(0.185, 0.03), p(0.16, 0.06)], 10);
                      },
                      matt,
                    );
                  });
                },
              }),
            ),
          false,
        );
      },
    );
    m.solid(-0.86, 0.86, -0.42, 0.6, 0.9);
  },
});

/** The sheep themselves: from one hedge to the other, over the gate. */
export const flock = piece({
  id: 'in_c221_flock',
  name: 'Sheep over a gate',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How far', 2.7, 2, 4, 0.1) },
  build(o, m) {
    const k = o.w / 2;
    m.part('meadow', (t) => soft(t, -k - 0.36, k + 0.36, 0, 0.05, -0.44, 0.44, 0.02));
    m.part(
      'leaf',
      (t) => {
        for (const s of [-1, 1]) {
          bx(t, s * (k + 0.02), 0.05, 0, 0.66, 0.62, 0.84, 0.14);
          ball(t, s * (k + 0.1), 0.66, -0.12, 0.24, 0.7, 8, 5);
          ball(t, s * (k - 0.08), 0.64, 0.16, 0.25, 0.7, 8, 5);
        }
      },
      matt,
    );
    m.part(
      'snow',
      (t) => {
        for (const z of [-0.36, 0.36]) bx(t, 0, 0.05, z, 0.09, 0.42, 0.08, 0.02);
        for (const y of [0.18, 0.33]) bx(t, 0, y, 0, 0.05, 0.06, 0.7, 0.015);
      },
      satin,
    );
    m.toy(
      {
        name: 'sheep',
        kind: 'once',
        secs: 4.8,
        sound: 'boing',
        says: ['Nine! …where was I?', 'They get paid by the jump.', 'That one’s been round twice.'],
      },
      () => {
        for (let i = 0; i < 2; i++)
          m.move(
            { k: 'ride', way: [-2 * k, 0, 0], every: 4.4, phase: 0.42 + i * 0.5 },
            () =>
              m.move(
                { k: 'bob', way: [0, 0.62, 0], every: 4.4, phase: 0.42 + i * 0.5 },
                () => m.at({ at: [k, 0.05, 0], deg: 90 }, () => sheep(m, i ? 'cream2' : 'snow')),
                false,
              ),
            false,
          );
      },
    );
    m.solid(-k - 0.36, k + 0.36, -0.44, 0.44, 0.7);
    m.place([-0.2, 0, -0.95], 'watch', 'stand', 180);
  },
});

/** Two ducks and two ducks make five. There is an egg; nobody has said anything about the egg. */
export const board5 = piece({
  id: 'in_c221_board',
  name: 'Sum with ducks',
  shelf: 'school',
  zero: 'wall',
  params: { w: size('Width', 2.7, 2, 4, 0.1) },
  build(o, m) {
    const [k, h] = [o.w / 2, 0.62];
    m.part('oak', (t) => soft(t, -k - 0.07, k + 0.07, -h - 0.07, h + 0.07, -0.07, 0, 0.02), satin);
    m.part('slateboard', (t) => chip(t, 0, -h, -0.075, 2 * k, 2 * h), { crease: 0, gloss: 0.1 });
    m.part('oak', (t) => bx(t, 0, -h - 0.1, -0.12, o.w * 0.9, 0.05, 0.14, 0.015), satin);
    const duck = (x: number, y: number, s = 1) =>
      m.at({ at: [x, y, -0.13], deg: -90, scale: 1.05 * s }, () => good(m, 'ducks', 0));
    // (From the left as you look at it: +x.)
    const at = (i: number) => k - 0.3 - i * ((2 * k - 0.6) / 4);
    for (const y of [-0.44, 0.1]) duck(at(0), y);
    for (const y of [-0.44, 0.1]) duck(at(2), y);
    for (const [dx, y] of [
      [0.16, -0.44],
      [-0.22, -0.44],
      [0.16, 0.1],
      [-0.22, 0.1],
    ] as const)
      duck(at(4) + dx, y, 0.9);
    m.part(
      'chalk',
      (t) => {
        chip(t, at(1), -0.03, -0.08, 0.3, 0.07);
        chip(t, at(1), -0.145, -0.081, 0.07, 0.3);
        for (const y of [-0.1, 0.05]) chip(t, at(3), y, -0.08, 0.3, 0.06);
      },
      flat,
    );
    m.toy(
      {
        name: 'the sum',
        sound: 'quack',
        says: ['There. Five. It was right all along.', 'We checked it twice, and then it hatched.'],
      },
      () => {
        m.part('cream2', (t) => ball(t, -0.0 + at(3) - 0.03, -0.5 + 0.13, -0.13, 0.095, 1.25, 9, 6), shiny);
        appears(m, [at(3) - 0.03, -0.34, -0.14], () => duck(at(3) - 0.03, -0.32, 0.85));
      },
    );
    m.place([0.6, 0, -1.2], 'teach', 'stand', 180);
  },
});

/** An adding machine whose paper has got as far as the door, and round the corner. */
export const machine = piece({
  id: 'in_c221_adder',
  name: 'Desk with an adding machine',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('teal'), roll: yes('Paper out to the door', true) },
  build(o, m) {
    m.part(
      'oak',
      (t) => {
        bx(t, 0, 0.64, 0, 1.6, 0.08, 0.76, 0.03);
        for (const x of [-0.68, 0.68])
          for (const z of [-0.28, 0.28]) rod(t, v(x, 0, z), v(x, 0.66, z), 0.045, 7);
      },
      satin,
    );
    m.toy(
      {
        name: 'adding machine',
        kind: 'once',
        secs: 3,
        sound: 'type',
        says: ['Tikka-tikka-tikka-DING. It’s still going.', 'The answer’s out by the lift, if you want it.'],
      },
      () => {
        m.at({ at: [0, 0.72, 0.02] }, () => {
          m.part(
            o.skin,
            (t) => {
              soft(t, -0.36, 0.36, 0, 0.16, -0.28, 0.26, 0.05);
              soft(t, -0.36, 0.36, 0.08, 0.36, -0.26, 0.02, 0.06);
            },
            satin,
          );
          m.part(
            'cream2',
            (t) => {
              for (let i = 0; i < 5; i++)
                for (let j = 0; j < 3; j++)
                  drum(t, -0.24 + i * 0.12, 0.08 + j * 0.075, 0.15, 0.2, 0.034, 7, 0.01);
            },
            shiny,
          );
          m.move({ k: 'swing', axis: [1, 0, 0], at: [-0.42, 0.2, 0], by: 0.5, every: 0.7 }, () => {
            m.part(
              'chrome',
              (t) => pipe(t, [v(-0.36, 0.2, 0), v(-0.44, 0.2, 0), v(-0.46, 0.55, 0.06)], 0.022, 6),
              shiny,
            );
            m.part('tomato', (t) => ball(t, -0.46, 0.59, 0.07, 0.06, 1, 8, 5), shiny);
          });
          m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.42, -0.16], rate: 1 }, () =>
            m.part(
              'paper',
              (t) =>
                warp(
                  t,
                  (q) => drum(q, 0, 0, -0.13, 0.13, 0.12, 14, 0.01),
                  (a, b, c) => [b, 0.42 - a, -0.16 + c],
                ),
              matt,
            ),
          );
        });
      },
    );
    if (o.roll) {
      // Out over the front, down to the floor, and off.
      const [x0, x1] = [-0.12, 0.12];
      const fall = [
        v(0, 1.12, -0.3),
        v(0, 0.98, -0.44),
        v(0, 0.5, -0.5),
        v(0, 0.12, -0.55),
        v(0, 0.03, -0.72),
      ];
      const wave = Array.from({ length: 16 }, (_, i) =>
        v(
          [0, 0.05, 0.2, 0.42, 0.7, 1.0, 1.3, 1.6, 1.85, 2.0, 2.0, 1.85, 1.75, 1.8, 2.0, 2.3][i]!,
          0.03 + (i % 3 === 1 ? 0.03 : 0),
          -0.72 -
            [0, 0.18, 0.36, 0.52, 0.62, 0.62, 0.54, 0.46, 0.5, 0.68, 0.92, 1.1, 1.3, 1.5, 1.64, 1.7][i]!,
        ),
      );
      m.part(
        'paper',
        (t) => {
          for (let i = 0; i + 1 < fall.length; i++) {
            const [a, b] = [fall[i]!, fall[i + 1]!];
            facing2(t, [v(x0, a[1], a[2]), v(x1, a[1], a[2]), v(x1, b[1], b[2]), v(x0, b[1], b[2])]);
          }
          strip(t, wave, 0.25);
        },
        { crease: 0, gloss: 0, casts: false },
      );
      m.part(
        'steel',
        (t) => {
          for (let i = 1; i + 1 < wave.length; i++)
            for (const k of [0.3, 0.7]) {
              const [a, b] = [wave[i]!, wave[i + 1]!];
              const [x, z] = [a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k];
              strip(
                t,
                [v(x - 0.06, Math.max(a[1], b[1]) + 0.012, z), v(x + 0.06, Math.max(a[1], b[1]) + 0.012, z)],
                0.025,
              );
            }
        },
        flat,
      );
    }
    m.at({ at: [0.62, 0.72, 0.1] }, () => banker(m, 'leaf', 1.1));
    m.at({ at: [-0.62, 0.72, 0.08], scale: 1.2 }, () => good(m, 'pencils', 1));
    m.at({ at: [0, 0, 0.72] }, () => {
      m.part(
        'tomato',
        (t) => {
          drum(t, 0, 0, 0.38, 0.47, 0.22, 14, 0.04);
        },
        satin,
      );
      m.part('metal', (t) => rod(t, v(0, 0, 0), v(0, 0.4, 0), 0.05, 7), shiny);
      m.part('metal', (t) => drum(t, 0, 0, 0, 0.05, 0.2, 12, 0.02), shiny);
    });
    m.solid(-0.8, 0.8, -0.4, 0.36, 0.8);
    m.solidRound(0, 0.72, 0.2, 0.47);
    m.place([0, 0, 0.72], 'desk', 'sit', 0);
  },
});

/** Beads that have come off, to sit on; and one still on its rod with everybody's hats. */
export const stool = piece({
  id: 'in_c221_seat',
  name: 'Bead to sit on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('tomato'), r: size('Size', 0.4, 0.3, 0.7, 0.05) },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(o.r * 0.7, 0),
            p(o.r, 0.13),
            p(o.r, 0.3),
            p(o.r * 0.72, 0.44),
            p(0.1, 0.45),
            p(0.07, 0.36),
            p(0, 0.36),
          ],
          16,
        ),
      { gloss: 0.8 },
    );
    m.place([0, 0, 0], 'rest', 'sit', 0);
  },
});

export const hats = piece({
  id: 'in_c221_hats',
  name: 'Rod with hats',
  shelf: 'storage',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'brass',
      (t) => {
        drum(t, 0, 0, 0, 0.06, 0.34, 16, 0.02);
        rod(t, v(0, 0, 0), v(0, 1.75, 0), 0.035, 7);
        ball(t, 0, 1.78, 0, 0.07, 1, 8, 5);
      },
      shiny,
    );
    ['blue', 'sunflower', 'tomato', 'teal'].forEach((c, i) =>
      m.part(
        c,
        (t) =>
          lathe(
            t,
            [
              p(0.05, 0.08 + i * 0.25),
              p(0.2, 0.1 + i * 0.25),
              p(0.25, 0.2 + i * 0.25),
              p(0.2, 0.3 + i * 0.25),
              p(0.05, 0.32 + i * 0.25),
            ],
            14,
          ),
        { gloss: 0.8 },
      ),
    );
    m.part(
      'ink',
      (t) => {
        for (const [a, y] of [
          [1, 1.45],
          [-1, 1.32],
        ] as const) {
          rod(t, v(0, y, 0), v(a * 0.26, y + 0.08, -0.04), 0.022, 5);
        }
      },
      satin,
    );
    for (const [x, y, c] of [
      [0.27, 1.38, 'gunmetal'],
      [-0.27, 1.25, 'walnut'],
    ] as const)
      m.at({ at: [x, y, -0.05], tip: x > 0 ? -14 : 14 }, () => {
        m.part(
          c,
          (t) => {
            drum(t, 0, 0, 0.0, 0.03, 0.2, 14, 0.01);
            lathe(t, [p(0.13, 0.02), p(0.135, 0.12), p(0.1, 0.18), p(0, 0.19)], 12);
          },
          satin,
        );
      });
    m.toy(
      {
        name: 'pigeon',
        kind: 'once',
        secs: 2,
        sound: 'tweet',
        says: ['It came in for the audit.', 'It’s very good with numbers. Well, crumbs.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.4 }, () =>
          m.at({ at: [0, 1.82, 0], deg: 24, scale: 0.8 }, () =>
            bird(m, { c: 'steel', wing: 'gunmetal', belly: 'mauve', beak: 'coral', legs: 0.05 }),
          ),
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C221',
  name: 'Abacus office',
  w: 10.6,
  d: 6.8,
  h: 3.8,
  floor: 'carpet',
  paper: 'half',
  paint: {
    floor: 'sage',
    floor2: 'sage',
    wall: 'ivory',
    wall2: 'teal',
    trim: 'snow',
    wood: 'oak',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
  },
  dim: 0.12,
  says: [
    'It comes to about a lot.',
    'Two and two is four. Five, if one’s an egg.',
    'We’ve got a computer. It’s for best.',
    'Don’t wake accounts. He’s nearly at ten.',
    'I started on ones. Now they let me do tens.',
    'If you lose count, just say “and the rest”.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.8, h: 2.5, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.2, w: 2, h: 1.8, up: 0.7 },
    { kind: 'window', wall: 'front', along: -3.2, w: 2, h: 1.8, up: 0.7 },
    { kind: 'window', wall: 'left', along: 1.75, w: 1.7, h: 1.7, up: 1.35 },
    { kind: 'window', wall: 'right', along: 0.4, w: 2, h: 1.7, up: 1.2 },
  ],
  pieces: [
    { p: 'in_c221_abacus', wall: ['back', 0] },
    { p: 'in_c221_board', wall: ['left', -1.15, 2.05], o: { w: 2.7 } },
    { p: 'in_c221_nap', at: [3.35, 0, 0.75], deg: -6 },
    { p: 'in_c221_flock', at: [3.2, 0, -1.5], deg: 4 },
    { p: 'in_c221_adder', at: [-2.3, 0, 0.55], deg: 8 },
    { p: 'in_c221_hats', at: [-4.6, 0, 1.6] },
    { p: 'in_c221_seat', at: [-4.35, 0, -0.6], deg: -80, o: { skin: 'tomato' } },
    { p: 'in_c221_seat', at: [-4.3, 0, -1.75], deg: -80, o: { skin: 'sunflower' } },
    { p: 'in_c221_seat', at: [-3.35, 0, -2.5], deg: 0, o: { skin: 'blue', r: 0.45 } },
    { p: 'in_doormat', at: [0, 0, -2.95], o: { w: 1.5, skin: 'teal' } },
    { p: 'in_pendant', at: [0.9, 0, -1.2], o: { kind: 'ball', skin: 'sunflower', drop: 0.6 } },
    { p: 'in_pendant', at: [-3.8, 0, -1.3], o: { kind: 'ball', skin: 'tomato', drop: 0.9 } },
  ],
};
export default room;

import { cup } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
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
  sin,
  v,
  type P2,
} from '../../../../inside/shapes';
import {
  around,
  bx,
  chip,
  critter,
  disc,
  egg,
  flat,
  half,
  matt,
  plate,
  rod,
  shiny,
  snail,
  snores,
  TAU,
} from './_toys';

/** Inside the tortoise: everything takes its time, there is a lettuce, and the hare is still having his nap. */

/** One plate of the shell, from within: six sides, a rim, and the light of a slow afternoon. */
export const plates = piece({
  id: 'in_bunker_plates',
  name: 'Plates of the shell',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 3, 1, 6, 0.1),
    i: count('Which', 0, 0, 10),
    a: skin('olive'),
    b: skin('drill', 'And'),
  },
  build(o, m) {
    const six = (x: number, y: number, r: number): P2[] =>
      Array.from({ length: 6 }, (_, k) => p(x + cos((k / 6) * TAU) * r, y + sin((k / 6) * TAU) * r * 0.92));
    const n = Math.max(1, Math.round(o.w / 0.85));
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - n / 2) * (o.w / n);
      const y = (i + o.i) % 2 ? 1.62 : 2.45;
      m.part(o.b, (t) => board(t, six(x, y, 0.66), -0.07, 0.07, 0.03), half);
      m.part(o.a, (t) => board(t, six(x, y, 0.52), -0.1, 0.06, 0.03), half);
      m.part(`${o.a}+`, (t) => board(t, six(x, y, 0.29), -0.13, 0.05, 0.02), half);
    }
  },
});

/** The tortoise's own neck, come down for a look at us. Touch it, and in it goes. */
export const periscope = piece({
  id: 'in_bunker_periscope',
  name: 'Periscope',
  shelf: 'show',
  zero: 'ceiling',
  params: { drop: size('How far down', 2.2, 1, 3.5, 0.1), skin: skin('meadow') },
  build(o, m) {
    const y = -o.drop;
    m.part(
      'drill',
      (t) => {
        hoop(t, 0, 0.0, 0, 0.62, 0.13, 20, 7);
      },
      shiny,
    );
    m.toy(
      {
        name: 'periscope',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'In he goes. Give him a minute. Give him ten.',
          'He’s shy. He’s been shy since the ice age.',
          'You can look through him, if you ask his chin.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, o.drop - 0.55, 0], time: 0.4 }, () => {
          m.part(
            o.skin,
            (t) => {
              pipe(
                t,
                [v(0, 0.1, 0), v(0, y * 0.55, 0), v(0, y * 0.9, -0.05), v(0, y, -0.3)],
                [0.36, 0.29, 0.29, 0.33],
                14,
              );
              egg(t, [0, y + 0.02, -0.42], 0.42, 0.37, 0.44, 14, 8);
            },
            { gloss: 0.4 },
          );
          m.part(
            `${o.skin}-`,
            (t) => {
              for (const k of [0.25, 0.42, 0.6, 0.76]) hoop(t, 0, y * k, 0, 0.3, 0.03, 14, 4);
            },
            half,
          );
          // Eyes you look out of from the back.
          for (const s of [-1, 1]) {
            m.part('snow', (t) => ball(t, s * 0.24, y + 0.23, -0.62, 0.155, 1, 12, 7), shiny);
            m.part('ink', (t) => ball(t, s * 0.23, y + 0.22, -0.74, 0.068, 1.1, 8, 5), shiny);
          }
          m.part(
            'pine',
            (t) =>
              pipe(
                t,
                bend([-0.24, y - 0.1, -0.72], [0, y - 0.27, -0.9], [0.24, y - 0.1, -0.72], 5),
                0.018,
                4,
              ),
            flat,
          );
          m.part('coral', (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.33, y - 0.04, -0.66, 0.06, 0.7, 6, 3);
          });
          // The handles, for whoever's watch it is.
          m.part(
            'brass',
            (t) => {
              for (const s of [-1, 1]) {
                rod(t, v(s * 0.3, y - 0.2, -0.25), v(s * 0.72, y - 0.2, -0.25), 0.035, 6);
                rod(t, v(s * 0.6, y - 0.2, -0.25), v(s * 0.78, y - 0.2, -0.25), 0.06, 8);
              }
            },
            shiny,
          );
        }),
    );
  },
});

/** The winning post, the ribbon, and the hare, who is well ahead and just resting his eyes. */
export const finish = piece({
  id: 'in_bunker_finish',
  name: 'Finishing line',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.6, 1.6, 4, 0.1) },
  build(o, m) {
    const x = o.w / 2;
    for (const odd of [0, 1])
      m.part(
        odd ? 'ink' : 'snow',
        (t) => {
          const n = 10;
          for (let i = 0; i < n; i++)
            for (const k of [0, 1])
              if ((i + k) % 2 === odd) {
                const a = -x + (i * o.w) / n;
                facing(
                  t,
                  [
                    v(a, 0.012, k * 0.22 - 0.22),
                    v(a + o.w / n, 0.012, k * 0.22 - 0.22),
                    v(a + o.w / n, 0.012, k * 0.22),
                    v(a, 0.012, k * 0.22),
                  ],
                  [0, 1, 0],
                );
              }
        },
        flat,
      );
    m.part(
      'poppy',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * x, 0, 0), v(s * x, 1.5, 0), 0.05, 8);
          ball(t, s * x, 1.55, 0, 0.1, 1, 8, 5);
        }
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          for (let k = 0; k < 3; k++) drum(t, s * x, 0, 0.2 + k * 0.45, 0.4 + k * 0.45, 0.056, 8, 0);
      },
      half,
    );
    m.move(
      { k: 'swing', axis: [1, 0, 0], at: [0, 0.62, 0], by: 0.12, every: 3 },
      () =>
        m.part(
          'flamingo',
          (t) => {
            const q = Array.from({ length: 11 }, (_, i) =>
              p(-x + (i * o.w) / 10, 0.62 - sin((i / 10) * 3.1416) * 0.13),
            );
            board(t, [...q, ...q.map(([a, b]) => p(a, b + 0.09)).reverse()], -0.01, 0.02);
          },
          half,
        ),
      false,
    );
    // Half a metre short of it.
    m.at({ at: [0.2, 0, -0.85], deg: 90 }, () => {
      m.part(
        'poppy',
        (t) => {
          bx(t, 0, 0.2, 0.05, 0.72, 0.05, 1.5, 0.02);
        },
        matt,
      );
      m.part(
        'snow',
        (t) => {
          for (const a of [-0.2, 0.1]) bx(t, a, 0.205, 0.05, 0.14, 0.05, 1.51, 0.02);
        },
        matt,
      );
      m.part(
        'larch',
        (t) => {
          for (const s of [-1, 1])
            for (const b of [-0.55, 0.6]) rod(t, v(s * 0.3, 0, b + 0.1), v(s * 0.34, 0.24, b - 0.1), 0.03, 5);
        },
        half,
      );
      m.toy(
        {
          name: 'hare',
          kind: 'once',
          secs: 4,
          sound: 'creak',
          says: [
            'Zzz. Five minutes. Then I’ll win it.',
            'He’s been well ahead since 1912.',
            'We haven’t the heart to tell him.',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 2 }, () =>
            m.at({ at: [0, 0.4, 0.62], lean: -78, deg: 180 }, () =>
              critter(m, {
                c: 'sand',
                belly: 'ivory',
                ear: 'rabbit',
                asleep: true,
                muzzle: 'ivory',
                tail: 'puff',
                body: () => {
                  m.part(
                    'pool',
                    (t) => lathe(t, [p(0.17, 0.12), p(0.225, 0.17), p(0.21, 0.32), p(0.15, 0.47)], 12),
                    matt,
                  );
                  m.part('snow', (t) => chip(t, 0, 0.2, -0.226, 0.17, 0.17), flat);
                  m.part('ink', (t) => chip(t, 0, 0.215, -0.23, 0.035, 0.14), flat);
                },
              }),
            ),
          );
          m.at({ at: [0, 0, 0], deg: -90 }, () => snores(m, -0.95, 0.85, 0, 1.2));
        },
      );
    });
    for (const s of [-1, 1]) m.solidRound(s * x, 0, 0.1, 1.5);
    m.solid(-0.62, 1.0, -1.25, -0.45, 0.6);
  },
});

/** A jigsaw of a hare, on the floor, one piece to go. It has been one piece to go for some time. */
export const jigsaw = piece({
  id: 'in_bunker_jigsaw',
  name: 'Jigsaw of a hare',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 2.1, 1, 3, 0.1) },
  build(o, m) {
    const k = o.s / 2.1;
    m.at({ scale: k }, () => {
      m.part('chestnut', (t) => bx(t, 0, 0, 0, 2.2, 0.03, 1.66, 0.01), { casts: false });
      const sky = ['powder', 'sky', 'powder-', 'sky-'];
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++) {
          if (i === 3 && j === 1) continue;
          const [x, z] = [(i - 2) * 0.42, (j - 1.5) * 0.39];
          m.part(
            j === 0 ? (i % 2 ? 'meadow' : 'leaf+') : sky[(i * 3 + j) % 4]!,
            (t) => {
              bx(t, x, 0.02, z, 0.41, 0.03, 0.38, 0.008);
              if ((i + j) % 2) {
                if (i < 4 && !(i === 2 && j === 1)) disc(t, x + 0.21, 0.0525, z, 0.055, 9);
                if (i > 0 && !(i === 4 && j === 1)) disc(t, x - 0.21, 0.0525, z, 0.055, 9);
              }
            },
            { casts: false, gloss: 0.6 },
          );
        }
      // The hare himself, flat out across it.
      const y = 0.056;
      const blob = (c: string, x: number, z: number, rx: number, rz: number, n = 14) =>
        m.part(
          c,
          (t) => disc(t, x, y + (c === 'ink' ? 0.006 : c === 'icing' ? 0.004 : 0.002), z, rx, n, rz / rx),
          flat,
        );
      blob('waffle', -0.2, -0.2, 0.42, 0.26, 18);
      blob('waffle', 0.2, 0.06, 0.2, 0.19, 14);
      blob('waffle', 0.12, 0.42, 0.075, 0.26);
      blob('waffle', 0.28, 0.4, 0.075, 0.25);
      blob('icing', 0.12, 0.42, 0.035, 0.18);
      blob('icing', 0.28, 0.4, 0.035, 0.17);
      blob('snow', -0.6, -0.12, 0.1, 0.1);
      blob('waffle', 0.1, -0.44, 0.24, 0.07);
      blob('waffle', -0.4, -0.46, 0.2, 0.07);
      blob('ink', 0.27, 0.09, 0.03, 0.036, 8);
      blob('ink', 0.385, 0.03, 0.02, 0.018, 7);
      m.toy(
        {
          name: 'last piece',
          kind: 'once',
          secs: 3,
          sound: 'click',
          says: [
            'It’s the last bit of sky. It fits! …It doesn’t.',
            'There’s no hurry. There’s never any hurry.',
          ],
        },
        () =>
          m.move({ k: 'open', way: [-0.79, 0.0, 0.51], time: 1 }, () =>
            m.at({ at: [1.21, 0.0, -0.71] }, () =>
              m.part(
                'sky',
                (t) => {
                  bx(t, 0, 0.04, 0, 0.4, 0.04, 0.37, 0.01);
                  disc(t, 0.21, 0.081, 0, 0.055, 9);
                },
                { gloss: 0.6 },
              ),
            ),
          ),
      );
    });
    m.place([0.3 * k, 0, -1.25 * k], 'work', 'stand', 180);
  },
});

/** A clock with one hand, and a snail on the end of the pendulum. */
export const slowClock = piece({
  id: 'in_bunker_clock',
  name: 'Slow clock',
  shelf: 'walls',
  zero: 'back',
  params: { h: size('Height', 2.5, 1.6, 3.2, 0.1), skin: skin('chestnut') },
  build(o, m) {
    const { h } = o;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, -0.27, 0.82, 0.3, 0.52, 0.04);
        bx(t, 0, 0.28, -0.25, 0.6, h - 1.0, 0.42, 0.03);
        bx(t, 0, h - 0.78, -0.27, 0.86, 0.72, 0.5, 0.05);
        lathe(t, [p(0.36, h - 0.08), p(0.3, h + 0.08), p(0, h + 0.18)], 16, 0, -0.27);
      },
      half,
    );
    m.part('soot', (t) => chip(t, 0, 0.36, -0.465, 0.44, h - 1.2), matt);
    m.part('ivory', (t) => plate(t, 0, h - 0.42, -0.52, 0.29, 0.03, 22), half);
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 4; i++)
          chip(t, sin(i * 1.5708) * 0.23, h - 0.44 + cos(i * 1.5708) * 0.23, -0.556, 0.035, 0.04);
      },
      flat,
    );
    m.move(
      { k: 'hand', axis: [0, 0, 1], at: [0, h - 0.42, -0.56], of: 'hour' },
      () =>
        m.part(
          'poppy',
          (t) => board(t, [p(-0.03, h - 0.46), p(0.03, h - 0.46), p(0, h - 0.21)], -0.575, 0.015),
          flat,
        ),
      false,
    );
    m.toy(
      {
        name: 'slow clock',
        on: true,
        sound: 'gong',
        says: [
          'Tick. …Wait for it.',
          'Tock is on Thursdays.',
          'It’s right. It’s just not in a hurry to say so.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, h - 0.8, -0.5], by: 0.16, every: 7 }, () => {
          m.part(
            'brass',
            (t) => {
              rod(t, v(0, h - 0.84, -0.51), v(0, 0.92, -0.51), 0.016, 5);
              plate(t, 0, 0.84, -0.5, 0.15, 0.03, 16);
            },
            shiny,
          );
          m.at({ at: [0, 0.76, -0.56], deg: 90, scale: 0.75 }, () => snail(m, 'coral', 'butter'));
        }),
    );
  },
});

/** Lunch: one lettuce, for one, for a week. */
export const lettuce = piece({
  id: 'in_bunker_lettuce',
  name: 'Lettuce',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('wood') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0.6, 0.7, 0.92, 28, 0.03);
        lathe(t, [p(0.42, 0), p(0.2, 0.12), p(0.16, 0.6)], 14);
      },
      half,
    );
    m.part('snow', (t) => drum(t, 0, 0, 0.7, 0.74, 0.66, 26, 0.015), shiny);
    m.toy(
      {
        name: 'lettuce',
        kind: 'once',
        secs: 2.4,
        sound: 'scratch',
        says: ['Crunch. That’s him until Friday.', 'You may have a leaf. One. Slowly.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.12, every: 0.6 }, () => {
          for (const [c, n, r, h, w] of [
            ['leaf', 7, 0.42, 0.36, 0.3],
            ['meadow', 6, 0.27, 0.5, 0.27],
            ['lettuce', 5, 0.12, 0.6, 0.22],
          ] as const)
            m.part(
              c,
              (t) =>
                around(
                  n,
                  r,
                  (x, z, a) => {
                    const q = Array.from({ length: 7 }, (_, i) => {
                      const u = (i / 6 - 0.5) * 1.5;
                      return v(
                        cos(a + u) * (r + w * 0.75),
                        0.76 + h + (i % 2) * 0.07,
                        sin(a + u) * (r + w * 0.75),
                      );
                    });
                    for (let i = 0; i < 6; i++)
                      for (const s of [1, -1])
                        facing(
                          t,
                          [v(x * 0.35, 0.76, z * 0.35), q[i]!, q[i + 1]!],
                          [cos(a) * s, 0.2 * s, sin(a) * s],
                        );
                  },
                  r,
                ),
              { gloss: 0.4, crease: 10 },
            );
          m.part('lime', (t) => ball(t, 0, 1.08, 0, 0.23, 0.9, 10, 6), { gloss: 0.3 });
        }),
    );
    // A bib, a very small fork, and tea that was hot in the spring.
    m.part(
      'chrome',
      (t) => {
        rod(t, v(0.72, 0.715, -0.26), v(0.78, 0.715, 0.12), 0.014, 4);
      },
      shiny,
    );
    cup(m, -0.72, 0.7, -0.3, 'coral', 'coffee');
    m.solidRound(0, 0, 0.9, 1);
  },
});

/** Slippers: four of them, in a row, and one spare, for if he's ever in a rush. */
export const slippers = piece({
  id: 'in_bunker_slippers',
  name: 'Four slippers',
  shelf: 'storage',
  zero: 'middle',
  solid: 'box',
  params: { skin: skin('coral') },
  build(o, m) {
    for (let i = 0; i < 4; i++)
      m.at({ at: [(i - 1.5) * 0.36, 0, (i % 2) * 0.05] }, () => {
        m.part('crust', (t) => egg(t, [0, 0.03, 0], 0.14, 0.035, 0.24, 10, 4), matt);
        m.part(o.skin, (t) => egg(t, [0, 0.07, -0.08], 0.14, 0.09, 0.16, 10, 5), matt);
        m.part('snow', (t) => ball(t, 0, 0.16, -0.09, 0.05, 1, 7, 4), matt);
      });
  },
});

/** First prize, with the ribbon, polished once a year. */
export const cupWon = piece({
  id: 'in_bunker_cup',
  name: 'First prize',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 1.7, 1, 2.4, 0.1), skin: skin('gold') },
  build(o, m) {
    m.part(
      'ivory',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.4, 20, 0.03);
        drum(t, 0, 0, 0.12, 0.72, 0.29, 18, 0.02);
        drum(t, 0, 0, 0.72, 0.82, 0.36, 20, 0.02);
      },
      half,
    );
    m.toy(
      {
        name: 'first prize',
        kind: 'once',
        secs: 2.6,
        sound: 'cheer',
        says: ['Slow and steady. It says so on the bottom.', 'He won by one afternoon.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.385 }, () => {
          m.part(
            o.skin,
            (t) => {
              lathe(
                t,
                [
                  p(0, 0.82),
                  p(0.2, 0.82),
                  p(0.18, 0.9),
                  p(0.05, 0.98),
                  p(0.06, 1.08),
                  p(0.25, 1.22),
                  p(0.31, 1.62),
                  p(0.28, 1.62),
                  p(0.22, 1.28),
                  p(0, 1.2),
                ],
                18,
              );
              for (const s of [-1, 1])
                pipe(t, bend([s * 0.29, 1.55, 0], [s * 0.62, 1.5, 0], [s * 0.22, 1.2, 0], 6), 0.03, 6);
            },
            shiny,
          );
          m.part('leaf', (t) => egg(t, [0, 1.4, -0.27], 0.12, 0.08, 0.05, 9, 5), shiny);
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'bunker',
  name: 'Tortoise in a helmet',
  w: 11,
  d: 8,
  h: 3.4,
  shape: 'eight',
  floor: 'carpet',
  paint: { wall: 'honey', wall2: 'olive', floor: 'sage', trim: 'olive', wood: 'chestnut' },
  says: [
    'No rush. Have a leaf.',
    'We’ll be ready by spring. Which one, we haven’t said.',
    'It’s the safest place in town. He carries it everywhere.',
    'I ran once. I didn’t care for it.',
    'Don’t wake him. He’s winning.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.3, top: 'arch', c: 'olive' },
    { kind: 'window', wall: 5, along: 0, w: 2.2, h: 0.65, up: 1.75, bars: 'none' },
  ],
  pieces: [
    { p: 'in_bunker_plates', wall: [4, -0.7], o: { w: 2.5, i: 1 } },
    { p: 'in_bunker_plates', wall: [3, 0], o: { w: 3.6 } },
    { p: 'in_bunker_plates', wall: [6, 0], o: { w: 3.2, i: 1 } },
    { p: 'in_bunker_plates', wall: [2, 0], o: { w: 3.2, i: 1 } },
    { p: 'in_bunker_periscope', at: [1.5, 0, 0.7], deg: -10, o: { drop: 1.8 } },
    { p: 'in_bunker_clock', wall: [4, 1.55] },
    { p: 'in_bunker_cup', at: [-3.2, 0, 1.95] },
    { p: 'in_bunker_finish', at: [-2.9, 0, -0.35], deg: 0 },
    { p: 'in_bunker_jigsaw', at: [1.7, 0, -1.75], deg: 8 },
    { p: 'in_bunker_lettuce', at: [3.7, 0, 0.6] },
    { p: 'in_sofa', at: [-0.1, 0, 3.75], deg: 0, o: { w: 2, skin: 'pine', pillow: 'drill' } },
    { p: 'in_floor_lamp', at: [2.95, 0, 2.6], o: { skin: 'marigold' } },
    { p: 'in_floor_lamp', at: [-1.75, 0, 2.2], o: { skin: 'marigold' } },
    { p: 'in_bunker_slippers', at: [-0.8, 0, -3.1], deg: 180 },
    { p: 'in_doormat', at: [0, 0, -3.5], o: { w: 1.2, skin: 'olive' } },
  ],
};
export default room;

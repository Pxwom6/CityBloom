import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  v,
  type P2,
} from '../../../../inside/shapes';
import { around, bx, chip, egg, flat, fowl, half, lit, mat, matt, rod, shiny, warp } from './_toys';

/** Behind the pilot's goggles: paper planes come in to land, one at a time, with permission. */

/** The strap of the goggles, round the walls, with its buckle. */
export const strap = piece({
  id: 'in_airfield_strap',
  name: 'Strap of the goggles',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3, 0.6, 9, 0.1), buckle: count('Buckles', 1, 0, 2), skin: skin('umber') },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        board(
          t,
          [p(-o.w / 2, -0.26), p(o.w / 2, -0.26), p(o.w / 2, 0.26), p(-o.w / 2, 0.26)],
          -0.07,
          0.07,
          0.02,
        ),
      half,
    );
    m.part(
      'waffle',
      (t) => {
        const n = Math.round(o.w / 0.24);
        for (let i = 0; i < n; i++)
          for (const y of [-0.2, 0.185]) chip(t, -o.w / 2 + ((i + 0.5) * o.w) / n, y, -0.073, 0.12, 0.022);
      },
      flat,
    );
    for (let i = 0; i < o.buckle; i++)
      m.part(
        'brass',
        (t) => {
          const x = (i - (o.buckle - 1) / 2) * 1.4;
          for (const s of [-1, 1]) {
            bx(t, x + s * 0.24, -0.36, -0.1, 0.08, 0.72, 0.08, 0.03);
            bx(t, x, s * 0.32 - 0.04, -0.1, 0.52, 0.08, 0.08, 0.03);
          }
          rod(t, v(x - 0.22, 0, -0.14), v(x + 0.26, 0, -0.14), 0.03, 6);
        },
        shiny,
      );
  },
});

/** A goggle, to go round a round window: leather outside, brass inside. */
export const goggle = piece({
  id: 'in_airfield_goggle',
  name: 'Goggle',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 1.05, 0.5, 1.8, 0.05), skin: skin('umber') },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        warp(
          t,
          (q) => hoop(q, 0, 0, 0, o.r + 0.17, 0.17, 30, 7),
          (x, y, z) => [x, z, -0.04 - y * 0.9],
        ),
      half,
    );
    m.part(
      'brass',
      (t) => {
        warp(
          t,
          (q) => hoop(q, 0, 0, 0, o.r + 0.02, 0.07, 30, 6),
          (x, y, z) => [x, z, -0.12 - y],
        );
        around(8, o.r + 0.19, (x, y) => ball(t, x, y, -0.2, 0.045, 1, 6, 4), 0.4);
      },
      shiny,
    );
  },
});

/** A plane, folded from a page of the timetable, its nose to −z. */
function paper(t: number[]): void {
  const n = v(0, 0, -0.42);
  for (const s of [-1, 1])
    for (const f of [1, -1]) {
      facing(t, [n, v(s * 0.03, 0, 0.3), v(s * 0.34, 0.07, 0.3)], [0, f, 0]);
      facing(t, [n, v(s * 0.03, 0, 0.3), v(0, -0.15, 0.26)], [s * f, 0, 0]);
    }
}

/** The runway: a real one, on trestles, with real lights and a real queue. */
export const runway = piece({
  id: 'in_airfield_runway',
  name: 'Runway',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Length', 5.4, 3, 8, 0.1) },
  build(o, m) {
    const [x, h] = [o.l / 2, 0.42];
    m.part('gunmetal', (t) => bx(t, 0, h - 0.12, 0, o.l, 0.12, 1.3, 0.03), half);
    m.part(
      'leaf',
      (t) => {
        bx(t, 0, h - 0.2, 0, o.l + 0.24, 0.1, 1.62, 0.03);
      },
      matt,
    );
    m.part(
      'larch',
      (t) => {
        for (const a of [-1, 0, 1])
          for (const s of [-1, 1])
            rod(t, v(a * (x - 0.35), h - 0.18, s * 0.5), v(a * (x - 0.35), 0, s * 0.66), 0.05, 6);
      },
      half,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 6; i++)
          mat(t, -x + 1.0 + i * ((o.l - 2) / 5.5), -x + 1.45 + i * ((o.l - 2) / 5.5), -0.05, 0.05, h + 0.004);
        for (const s of [-1, 1])
          for (let k = 0; k < 5; k++)
            mat(t, s * (x - 0.5) - 0.24, s * (x - 0.5) + 0.24, -0.5 + k * 0.22, -0.4 + k * 0.22, h + 0.004);
      },
      flat,
    );
    m.toy(
      {
        name: 'runway lights',
        on: true,
        dusk: true,
        sound: 'click',
        says: ['Lit. So they don’t land on the biscuits again.'],
      },
      () => {
        for (const odd of [0, 1])
          m.part(
            odd ? 'neonyellow' : 'neonblue',
            (t) => {
              for (let i = odd; i < 12; i += 2)
                for (const s of [-1, 1])
                  ball(t, -x + 0.2 + (i / 11) * (o.l - 0.4), h + 0.05, s * 0.72, 0.05, 1, 6, 4);
            },
            lit,
          );
        for (const s of [-1, 1]) m.lamp([s * x * 0.55, h + 0.45, -0.2], 'bulb', 0.9, 3);
      },
    );
    m.toy(
      {
        name: 'paper planes',
        kind: 'once',
        secs: 7.5,
        sound: 'swish',
        says: [
          'Papa One, you are clear to land. Mind the jam.',
          'Wait your turn, Papa Three. I said wait. …Lovely landing.',
          'Number two’s made of the gas bill.',
        ],
      },
      () => {
        for (let i = 0; i < 3; i++)
          m.move({ k: 'ride', way: [-o.l - 1.0, -1.75, 0], every: 7.5, phase: 0.66 - i * 0.33 }, () =>
            m.move(
              { k: 'swing', axis: [1, 0, 0], at: [x + 0.6, 2.3, 0], by: 0.08, every: 1.1, phase: i * 0.3 },
              () =>
                m.at({ at: [x + 0.6, 2.35, 0], deg: 90, lean: -7, scale: 1.25 }, () =>
                  m.part(['snow', 'butter', 'powder'][i]!, paper, { crease: 0, gloss: 0.05 }),
                ),
            ),
          );
      },
    );
    m.solid(-x - 0.1, x + 0.1, -0.8, 0.8, 0.7);
  },
});

/** She has never flown. She is not bitter. She has two bats and a hat. */
export const marshal = piece({
  id: 'in_airfield_marshal',
  name: 'Penguin with two bats',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.15, 0.7, 1.8, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'penguin with two bats',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: [
          'Left a bit. Left a bit. Your other left.',
          'She’s never flown herself. She’s heard it’s draughty.',
          'That means “stop”. Or “more tea”.',
        ],
      },
      () =>
        m.at({ scale: o.s }, () => {
          m.part(
            'ink',
            (t) => {
              lathe(
                t,
                [p(0, 0.04), p(0.22, 0.05), p(0.29, 0.25), p(0.25, 0.55), p(0.17, 0.74), p(0, 0.76)],
                14,
              );
              ball(t, 0, 0.86, 0, 0.19, 1, 12, 7);
            },
            half,
          );
          m.part(
            'snow',
            (t) => {
              egg(t, [0, 0.34, -0.1], 0.21, 0.3, 0.205, 12, 7);
              for (const s of [-1, 1]) egg(t, [s * 0.075, 0.88, -0.125], 0.085, 0.1, 0.08, 9, 5);
            },
            half,
          );
          m.part(
            'marigold',
            (t) => {
              pipe(t, [v(0, 0.83, -0.17), v(0, 0.81, -0.32)], [0.05, 0.01], 6);
              for (const s of [-1, 1]) egg(t, [s * 0.11, 0.035, -0.12], 0.1, 0.035, 0.14, 8, 4);
            },
            half,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.07, 0.9, -0.205, 0.024, 1.2, 6, 4);
            },
            shiny,
          );
          // Goggles up on her head, and a scarf that has flown further than she has.
          m.part(
            'umber',
            (t) => {
              warp(
                t,
                (q) => hoop(q, 0, 0, 0, 0.185, 0.026, 16, 5),
                (a, b, c) => [a, 0.98 + b, c],
              );
              for (const s of [-1, 1]) board(t, round(12, 0.07, s * 0.075, 1.01), -0.22, 0.05);
            },
            half,
          );
          m.part(
            'screen',
            (t) => {
              for (const s of [-1, 1]) board(t, round(10, 0.045, s * 0.075, 1.01), -0.228, 0.01);
            },
            shiny,
          );
          m.part(
            'poppy',
            (t) => {
              hoop(t, 0, 0.7, 0, 0.18, 0.055, 14, 6);
              pipe(t, [v(0.1, 0.68, 0.14), v(0.24, 0.62, 0.34), v(0.36, 0.7, 0.52)], [0.05, 0.055, 0.05], 6);
            },
            matt,
          );
          for (const s of [-1, 1])
            m.move({ k: 'swing', axis: [0, 0, 1], at: [s * 0.24, 0.6, 0], by: 0.5 * s, every: 1.5 }, () => {
              m.part(
                'ink',
                (t) =>
                  pipe(
                    t,
                    [v(s * 0.22, 0.6, 0), v(s * 0.42, 0.72, -0.04), v(s * 0.52, 0.86, -0.06)],
                    [0.055, 0.06, 0.035],
                    7,
                  ),
                half,
              );
              m.part(
                'larch',
                (t) => rod(t, v(s * 0.52, 0.84, -0.06), v(s * 0.58, 0.98, -0.06), 0.025, 5),
                half,
              );
              m.part('poppy', (t) => board(t, round(14, 0.15, s * 0.63, 1.11), -0.08, 0.035, 0.01), {
                gloss: 0.6,
                glow: 0.2,
                casts: true,
              });
            });
        }),
    );
  },
});

/** Leather, three seats, two wings and a propeller. It has been refused a licence. */
export const sofa = piece({
  id: 'in_airfield_sofa',
  name: 'Sofa with wings',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('chestnut'), w: size('Width', 2, 1.4, 3, 0.1) },
  build(o, m) {
    const x = o.w / 2;
    m.toy(
      {
        name: 'sofa with wings',
        kind: 'once',
        secs: 3,
        sound: 'whirr',
        says: [
          'It got as far as the garden once. With my uncle.',
          'Fasten your cushions.',
          'It isn’t allowed. It isn’t listening.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.32, 0], every: 1.5 }, () => {
          m.part(
            o.skin,
            (t) => {
              bx(t, 0, 0.14, 0, o.w, 0.26, 0.86, 0.08);
              bx(t, 0, 0.3, 0.36, o.w, 0.72, 0.26, 0.12);
              for (const s of [-1, 1]) bx(t, s * (x - 0.06), 0.2, -0.02, 0.26, 0.52, 0.88, 0.11);
              for (let i = 0; i < 2; i++)
                bx(t, (i - 0.5) * (x - 0.16), 0.36, -0.1, x - 0.2, 0.16, 0.64, 0.06);
            },
            { gloss: 0.6 },
          );
          m.part(
            `${o.skin}-`,
            (t) => {
              for (let i = 0; i < 5; i++)
                for (const y of [0.62, 0.84]) ball(t, (i - 2) * (o.w * 0.17), y, 0.225, 0.028, 1, 5, 3);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                for (const z of [-0.34, 0.34]) ball(t, s * (x - 0.15), 0.08, z, 0.08, 1, 7, 4);
            },
            half,
          );
          for (const s of [-1, 1])
            m.move({ k: 'swing', axis: [0, 0, 1], at: [s * x, 0.62, 0], by: 0.22 * s, every: 0.5 }, () => {
              m.part(
                'ivory',
                (t) => {
                  for (let i = 0; i < 3; i++)
                    warp(
                      t,
                      (q) =>
                        board(
                          q,
                          [
                            p(0, -0.28),
                            p(1.0 - i * 0.18, -0.16),
                            p(1.04 - i * 0.18, 0.02),
                            p(0.95 - i * 0.18, 0.14),
                            p(0, 0.3),
                          ],
                          -0.025,
                          0.05,
                          0.015,
                        ),
                      (a, b, c) => [
                        s * (x - 0.02 + a),
                        0.62 - i * 0.055 + a * 0.2,
                        b * 0.9 + i * 0.1 + c * 0,
                      ],
                    );
                },
                { gloss: 0.3, crease: 20 },
              );
              m.part(
                'poppy',
                (t) => {
                  for (const f of [1, -1])
                    facing(
                      t,
                      round(12, 0.13).map(([a, b]) => v(s * (x + 0.62 + a), 0.76 + a * 0.2, b)),
                      [0, f, 0],
                    );
                },
                flat,
              );
            });
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0.76, 0.52], rate: 3 }, () =>
            m.part(
              'gold',
              (t) => {
                ball(t, 0, 0.76, 0.54, 0.07, 1, 7, 4);
                for (const s of [-1, 1]) bx(t, s * 0.2, 0.7, 0.54, 0.36, 0.11, 0.03, 0.012);
              },
              shiny,
            ),
          );
        }),
    );
    m.solid(-x - 0.1, x + 0.1, -0.44, 0.5, 1);
    m.solid(-x - 0.85, x + 0.85, -0.3, 0.35, 1, 0.55);
    for (const s of [-1, 1]) m.place([s * 0.42, 0, -0.12], 'rest', 'sit');
  },
});

/** Those who fly for themselves, and are queueing to go by plane. */
export const queue = piece({
  id: 'in_airfield_queue',
  name: 'Passengers',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('poppy') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        mat(t, -1.25, 1.25, -0.42, 0.42, 0.01);
      },
      { ...flat, gloss: 0 },
    );
    m.toy(
      {
        name: 'passengers',
        kind: 'once',
        secs: 2,
        sound: 'cluck',
        says: [
          '“Window seat, please.” She’s a hen. She’s brought an egg to sit on.',
          '“I could fly there. But the sandwiches!”',
        ],
      },
      () => {
        const who = [
          { c: 'slate', wing: 'gunmetal', beak: 'sunflower', neck: 0.02, hat: 'umber', x: -0.75 },
          { c: 'snow', wing: 'ivory', beak: 'marigold', neck: 0.06, hat: 'poppy', x: 0.05 },
          { c: 'lemon', wing: 'sunflower', beak: 'poppy', neck: 0, hat: 'blue', x: 0.8 },
        ];
        for (const [i, w] of who.entries())
          m.move({ k: 'bob', way: [0, 0.08, 0], every: 0.5, phase: i * 0.25 }, () =>
            m.at({ at: [w.x, 0, 0], deg: 78, scale: i === 2 ? 1.1 : 1.55 }, () =>
              fowl(m, {
                c: w.c,
                wing: w.wing,
                beak: w.beak,
                neck: w.neck,
                head: () => {
                  if (i === 0) {
                    m.part(
                      'umber',
                      (t) => {
                        ball(t, 0, 0.03, 0.02, 0.1, 0.9, 10, 6);
                        for (const s of [-1, 1]) board(t, round(9, 0.04, s * 0.042, 0.065), -0.1, 0.02);
                      },
                      half,
                    );
                  } else if (i === 1)
                    m.part(
                      w.hat,
                      (t) => {
                        drum(t, 0, 0, 0.07, 0.085, 0.13, 12, 0.004);
                        drum(t, 0, 0, 0.08, 0.15, 0.075, 12, 0.02);
                      },
                      half,
                    );
                  else m.part(w.hat, (t) => ball(t, 0, 0.11, 0, 0.045, 1, 7, 4), matt);
                },
              }),
            ),
          );
      },
    );
    for (const [x, c, s] of [
      [-0.36, 'chestnut', 1],
      [0.46, 'teal', 0.85],
      [1.12, 'flamingo', 0.6],
    ] as const) {
      m.part(c, (t) => bx(t, x, 0, 0.3, 0.42 * s, 0.32 * s, 0.2 * s, 0.03), half);
      m.part(
        'gold',
        (t) =>
          pipe(
            t,
            bend([x - 0.08 * s, 0.32 * s, 0.3], [x, 0.44 * s, 0.3], [x + 0.08 * s, 0.32 * s, 0.3], 4),
            0.016,
            4,
          ),
        shiny,
      );
    }
    m.solid(-1.15, 1.25, -0.25, 0.42, 0.7);
  },
});

/** The tower's desk: a wireless, a big mug and headphones made for a much bigger pilot. */
export const desk = piece({
  id: 'in_airfield_desk',
  name: 'Permission desk',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        board(t, [p(-1.1, 0), p(1.1, 0), p(1.1, 0.78), p(-1.1, 0.78)], -0.3, 0.6, 0.04);
      },
      half,
    );
    m.part('larch', (t) => bx(t, 0, 0.76, 0, 2.36, 0.08, 0.8, 0.03), half);
    // One switch for yes. The other one is also for yes.
    m.toy(
      {
        name: 'permission',
        kind: 'once',
        secs: 2,
        sound: 'beep',
        says: [
          'Permission granted.',
          'Permission granted, with sprinkles.',
          'There’s a “no” button somewhere. We lost it.',
        ],
      },
      () => {
        m.part('gunmetal', (t) => bx(t, 0.55, 0.84, 0, 0.72, 0.4, 0.34, 0.05), half);
        m.part(
          'neongreen',
          (t) => {
            for (let i = 0; i < 3; i++) board(t, round(12, 0.075, 0.33 + i * 0.22, 1.08), -0.19, 0.03);
          },
          { glow: 0.9, casts: false },
        );
        m.part(
          'poppy',
          (t) => {
            rod(t, v(0.82, 1.22, 0.06), v(1.0, 1.75, 0.1), 0.014, 4);
            ball(t, 1.0, 1.78, 0.1, 0.05, 1, 7, 4);
          },
          shiny,
        );
      },
    );
    m.part(
      'ink',
      (t) => {
        warp(
          t,
          (q) => hoop(q, 0, 0, 0, 0.36, 0.045, 18, 6),
          (a, b, c) => [-0.55 + a, 1.2 + Math.max(-0.08, c), b],
        );
      },
      half,
    );
    m.part(
      'poppy',
      (t) => {
        for (const s of [-1, 1])
          warp(
            t,
            (q) => drum(q, 0, 0, -0.08, 0.08, 0.17, 14, 0.04),
            (a, b, c) => [-0.55 + s * 0.36 + b, 1.02 + a, c],
          );
      },
      half,
    );
    m.part(
      'snow',
      (t) => {
        drum(t, -0.02, -0.12, 0.84, 1.02, 0.09, 12, 0.012);
      },
      shiny,
    );
    m.part('coffee', (t) => drum(t, -0.02, -0.12, 1.0, 1.025, 0.075, 12, 0.002), shiny);
    m.place([0.15, 0, 0.82], 'desk', 'work', 0);
  },
});

/** The sock: it tells the wind, and it is a sock. */
export const sock = piece({
  id: 'in_airfield_sock',
  name: 'Wind sock',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.5, 1.5, 3.4, 0.1), a: skin('poppy'), b: skin('snow', 'And') },
  build(o, m) {
    m.part(
      'ivory',
      (t) => {
        rod(t, v(0, 0, 0), v(0, o.h, 0), 0.045, 7);
        drum(t, 0, 0, 0, 0.1, 0.3, 18, 0.03);
      },
      half,
    );
    m.toy(
      {
        name: 'wind sock',
        on: true,
        sound: 'swish',
        says: [
          'Wind from the kitchen. Smells like toast.',
          'There’s a hole in the toe. That’s for the wind to get out.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.22, every: 2.6 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, o.h - 0.15, 0], by: 0.09, every: 1.3 }, () => {
            const at = [
              v(-0.06, o.h - 0.15, 0),
              v(-0.32, o.h - 0.17, 0),
              v(-0.58, o.h - 0.22, 0),
              v(-0.84, o.h - 0.3, 0),
              v(-1.02, o.h - 0.42, 0),
              v(-1.08, o.h - 0.66, 0),
              v(-1.06, o.h - 0.8, 0),
            ];
            const r = [0.19, 0.185, 0.17, 0.165, 0.165, 0.13, 0.07];
            for (let i = 0; i < 6; i++)
              m.part(i % 2 ? o.b : o.a, (t) => pipe(t, [at[i]!, at[i + 1]!], [r[i]!, r[i + 1]!], 10), {
                gloss: 0.03,
                crease: 60,
              });
          }),
        ),
    );
  },
});

const wing: P2 = [2.05, 1.85];
const room: RoomRecipe = {
  v: 1,
  id: 'airfield',
  name: 'Pilot’s-head tower',
  w: 12.4,
  d: 7.6,
  h: 3.5,
  shape: 'cut',
  floor: 'boards',
  paper: 'half',
  paint: { wall: 'sienna', wall2: 'peach', floor: 'larch', floor2: 'waffle', trim: 'umber', wood: 'larch' },
  says: [
    'Permission granted! Whoever you are.',
    'If the sock points at the door, we shut the door.',
    'Paper Three is late. It’s been raining.',
    'Lovely view. It’s like having goggles on.',
    'Chocks away! No, chocks. Not chocs. Put them down.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -1.4, w: 1.5, h: 2.3, top: 'arch', c: 'teal' },
    {
      kind: 'window',
      wall: 'back',
      along: -wing[0] + 0.55,
      w: 2.1,
      h: 2.1,
      up: 0.95,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
    {
      kind: 'window',
      wall: 'back',
      along: wing[0] - 0.55,
      w: 2.1,
      h: 2.1,
      up: 0.95,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
  ],
  pieces: [
    { p: 'in_airfield_goggle', wall: ['back', -1.5, 2.0], o: { r: 1.05 } },
    { p: 'in_airfield_goggle', wall: ['back', 1.5, 2.0], o: { r: 1.05 } },
    { p: 'in_airfield_strap', wall: ['back', 3.55, 2.0], o: { w: 1.5, buckle: 0 } },
    { p: 'in_airfield_strap', wall: ['back', -3.55, 2.0], o: { w: 1.5, buckle: 0 } },
    { p: 'in_airfield_strap', wall: ['back', 0, 2.0], o: { w: 0.6, buckle: 0 } },
    { p: 'in_airfield_strap', wall: [4, 0, 2.0], o: { w: 2.5, buckle: 1 } },
    { p: 'in_airfield_strap', wall: [2, 0, 2.0], o: { w: 2.5, buckle: 1 } },
    { p: 'in_airfield_strap', wall: ['left', 0, 2.0], o: { w: 5.6, buckle: 0 } },
    { p: 'in_airfield_runway', at: [1.9, 0, -1.55], o: { l: 5.6 } },
    { p: 'in_airfield_marshal', at: [-2.2, 0, -1.3], deg: -70 },
    { p: 'in_airfield_sofa', at: [2.6, 0, 1.75], deg: -10 },
    { p: 'in_airfield_desk', at: [-1.5, 0, 1.5], deg: -14 },
    { p: 'in_airfield_queue', at: [-4.3, 0, -0.7], deg: 65 },
    { p: 'in_airfield_sock', at: [-4.3, 0, 1.7], o: { h: 2.6 } },
    { p: 'in_toys_hats', wall: ['left', -1.6, 1.5], o: { n: 3, s: 0.2 } },
    { p: 'in_pendant', at: [-1.4, 0, 1.0], o: { drop: 0.6, skin: 'poppy', power: 1.7 } },
    { p: 'in_pendant', at: [2.6, 0, 1.2], o: { drop: 0.5, skin: 'poppy', power: 1.5 } },
    { p: 'in_doormat', at: [-1.4, 0, -3.4], o: { w: 1.2, skin: 'teal' } },
  ],
};
export default room;

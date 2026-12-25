import { teddy } from '../../../kit/shelves/insideCivic';
import { pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { around, badge, bx, chip, egg, flat, half, key, matt, rod, shiny, snores, tinSoldier } from './_toys';

/** The tin soldiers' dormitory: they sleep in the boxes they came in, with the tissue paper up to their chins. */

/** A box with tissue in it and somebody in the tissue. The lid is stood up behind, for a headboard. */
export const boxBed = piece({
  id: 'in_barracks_box',
  name: 'Bed that is a box',
  shelf: 'beds',
  zero: 'back',
  params: {
    skin: skin('poppy'),
    paper: skin('snow', 'Tissue'),
    who: pick('Who', ['asleep', 'teddy', 'away', 'both'], 'asleep'),
  },
  build(o, m) {
    const [x, d, h] = [0.56, 1.95, 0.46];
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) soft(t, s * x - 0.035, s * x + 0.035, 0, h, -d, -0.1, 0.02, true);
        for (const z of [-d, -0.12]) soft(t, -x, x, 0, h, z - 0.035, z + 0.035, 0.02, true);
        // Its lid, with a round window in it for the shop.
        board(t, [p(-0.66, 0), p(0.66, 0), p(0.66, 1.95), p(-0.66, 1.95)], -0.07, 0.06, 0.02);
      },
      { gloss: 0.6 },
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) chip(t, 0, s > 0 ? 1.82 : 0.6, -0.074, 1.18, 0.035);
        for (const s of [-1, 1]) chip(t, s * 0.575, 0.6, -0.074, 0.035, 1.25);
        badge(t, 0, 0.23, -d - 0.036, 0.34, 0.02);
      },
      { gloss: 0.9, casts: false },
    );
    // The picture on it: what you get, more or less.
    m.part('powder', (t) => board(t, round(18, 0.42, 0, 1.24, 1.15), -0.085, 0.015), flat);
    m.at({ at: [0, 0.8, -0.1], scale: 0.6 }, () => {
      m.part('poppy', (t) => bx(t, 0, 0.36, 0, 0.36, 0.42, 0.04, 0.02), flat);
      m.part('#f4c7a1', (t) => board(t, round(10, 0.13, 0, 0.92), -0.02, 0.03), flat);
      m.part(
        'soot',
        (t) =>
          board(t, [p(-0.15, 0.97), p(0.15, 0.97), p(0.15, 1.24), p(0, 1.32), p(-0.15, 1.24)], -0.025, 0.03),
        flat,
      );
      m.part(
        'snow',
        (t) => {
          pipe(t, [v(-0.16, 0.76, -0.03), v(0.16, 0.38, -0.03)], 0.022, 3);
          pipe(t, [v(0.16, 0.76, -0.03), v(-0.16, 0.38, -0.03)], 0.022, 3);
        },
        flat,
      );
    });
    // Tissue, crumpled by an expert.
    m.part(o.paper, (t) => bx(t, 0, 0.06, -d / 2 - 0.06, x * 2 - 0.06, 0.24, d - 0.2, 0.05), matt);
    const tuck = o.who === 'asleep' || o.who === 'both';
    m.part(
      `${o.paper}-`,
      (t) => {
        for (const [a, b, r] of [
          [-0.42, -1.75, 0.15],
          [0.38, -1.8, 0.17],
          [-0.45, -1.1, 0.13],
          [0.45, -0.95, 0.14],
          [-0.4, -0.35, 0.16],
          [0.42, -0.4, 0.14],
          [0, -1.86, 0.13],
        ] as const)
          egg(t, [a, 0.33, b], r, r * 0.75, r * 1.1, 6, 4);
      },
      { gloss: 0.03, crease: 20 },
    );
    if (tuck)
      m.toy(
        {
          name: 'tin soldier, asleep',
          kind: 'once',
          secs: 3,
          sound: 'squeak',
          says: [
            'Five more minutes. Or years.',
            'He’s dreaming of being a teapot.',
            'Shh. He was up all night, standing.',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 1 }, () =>
            m.at({ at: [0, 0.44, -1.62], lean: 90 }, () =>
              tinSoldier(m, { asleep: true, foot: false, moustache: o.skin === 'navy' }),
            ),
          );
          snores(m, 0.1, 0.85, -0.45, 1);
        },
      );
    if (tuck)
      m.part(
        o.paper,
        (t) => {
          bx(t, 0, 0.36, -1.28, 0.94, 0.27, 0.78, 0.12);
          egg(t, [-0.26, 0.56, -0.98], 0.22, 0.1, 0.17, 6, 4);
          egg(t, [0.2, 0.57, -1.02], 0.24, 0.1, 0.16, 6, 4);
        },
        { gloss: 0.03, crease: 20 },
      );
    if (o.who === 'teddy' || o.who === 'both')
      m.at(
        {
          at: [o.who === 'both' ? 0.38 : 0, 0.42, o.who === 'both' ? -0.62 : -0.5],
          deg: 8,
          lean: 50,
          scale: o.who === 'both' ? 0.75 : 1.1,
        },
        () => teddy(m),
      );
    if (o.who === 'away')
      // Made, with the corners squared, and nobody's idea of comfortable.
      m.part('sunflower', (t) => bx(t, 0, 0.3, -1.05, 1, 0.12, 1.3, 0.03), matt);
    m.solid(-0.62, 0.62, -d - 0.04, 0, 0.6);
  },
});

/** A tin of polish as big as a paddling pool, a brush to match, and whoever is next. */
export const polish = piece({
  id: 'in_barracks_polish',
  name: 'Polish, polish',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('gold', 'Tin') },
  build(o, m) {
    m.part('ink', (t) => drum(t, 0.95, 0, 0, 0.42, 0.62, 28, 0.04), shiny);
    m.part(
      o.skin,
      (t) => {
        hoop(t, 0.95, 0.41, 0, 0.6, 0.035, 28, 5);
        drum(t, 0.95, 0, 0.1, 0.3, 0.632, 28, 0.004);
      },
      shiny,
    );
    m.part('cocoa', (t) => drum(t, 0.95, 0, 0.36, 0.4, 0.57, 24, 0.01), { gloss: 0.9 });
    m.part('choc', (t) => egg(t, [0.8, 0.4, 0.1], 0.2, 0.07, 0.15, 8, 5), { gloss: 0.9 });
    m.at({ at: [1.72, 0.32, -0.12], tip: 62 }, () => {
      m.part(o.skin, (t) => drum(t, 0, 0, -0.03, 0.04, 0.6, 26, 0.02), shiny);
      m.part('poppy', (t) => drum(t, 0, 0, 0.04, 0.05, 0.5, 26, 0.004), shiny);
      m.part('snow', (t) => around(5, 0.24, (x, z) => ball(t, x, 0.055, z, 0.05, 0.3, 6, 3)), {
        casts: false,
      });
    });
    // On a stand, being done.
    m.part(
      'wood',
      (t) => {
        drum(t, -0.55, 0, 0, 0.3, 0.4, 20, 0.03);
      },
      half,
    );
    m.toy(
      {
        name: 'polish',
        kind: 'once',
        secs: 4.2,
        sound: 'swish',
        says: [
          'Now you can see your face in his.',
          'One more coat. He said that about the last nine.',
          'Mind the nose. It’s ticklish.',
        ],
      },
      () => {
        m.at({ at: [-0.55, 0.3, 0], deg: 12 }, () => tinSoldier(m, { arms: 'salute' }));
        m.move({ k: 'swing', axis: [0, 1, 0], at: [-0.55, 0, 0], by: 0.5, every: 0.7 }, () =>
          m.at({ at: [-0.55, 0.95, -0.42] }, () => {
            m.part('snow', (t) => bx(t, 0, -0.08, 0.07, 0.3, 0.16, 0.12, 0.03), matt);
            m.part(
              'larch',
              (t) => {
                bx(t, 0, -0.1, -0.03, 0.34, 0.2, 0.09, 0.04);
                rod(t, v(0, 0.04, -0.06), v(0.05, 0.34, -0.42), 0.035, 7);
              },
              half,
            );
          }),
        );
        for (const [x, y, s] of [
          [-0.95, 1.5, 0.13],
          [-0.2, 1.72, 0.1],
          [-0.15, 1.05, 0.08],
          [-0.9, 0.85, 0.1],
        ] as const)
          m.move({ k: 'flicker', at: [x, y, -0.3], by: 0.5, rate: 2 }, () =>
            m.part(
              'neonyellow',
              (t) =>
                board(
                  t,
                  Array.from({ length: 8 }, (_, i) =>
                    p(
                      x + cos(i * 0.7854) * (i % 2 ? s * 0.3 : s),
                      y + sin(i * 0.7854) * (i % 2 ? s * 0.3 : s),
                    ),
                  ),
                  -0.32,
                  0.02,
                ),
              { glow: 1, casts: false },
            ),
          );
      },
    );
    m.solidRound(0.95, 0, 0.62, 0.5);
    m.solidRound(-0.55, 0, 0.4, 1.7);
    m.place([-1.35, 0, -0.35], 'work', 'work', -110);
  },
});

/** A paper theatre with a paper dancer in it, and the soldier with one leg, who has a season ticket. */
export const theatre = piece({
  id: 'in_barracks_theatre',
  name: 'Paper dancer',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('flamingo') },
  build(o, m) {
    m.part('wood', (t) => soft(t, -0.95, 0.95, 0, 0.62, -0.9, -0.03, 0.03, true), half);
    m.part(
      'wood-',
      (t) => {
        for (const x of [-0.46, 0.46]) bx(t, x, 0.12, -0.9, 0.82, 0.4, 0.04, 0.02);
      },
      half,
    );
    m.part(
      'gold',
      (t) => {
        for (const x of [-0.46, 0.46]) ball(t, x, 0.32, -0.94, 0.045, 1, 8, 5);
      },
      shiny,
    );
    // A castle, cut out with small scissors.
    const c = 'snow';
    const tower = (x: number, w: number, h: number): [number, number][] => {
      const q: [number, number][] = [p(x - w / 2, 0.62), p(x + w / 2, 0.62), p(x + w / 2, h)];
      for (let i = 0; i < 5; i++) {
        const at = x + w / 2 - (i * w) / 5;
        if (i % 2 === 0) q.push(p(at, h + 0.1), p(at - w / 5, h + 0.1));
        else q.push(p(at, h), p(at - w / 5, h));
      }
      return [...q, p(x - w / 2, h)];
    };
    m.part(
      c,
      (t) => {
        board(t, tower(-0.68, 0.42, 1.75), -0.34, 0.05);
        board(t, tower(0.68, 0.42, 1.75), -0.34, 0.05);
        board(t, [p(-0.5, 1.28), p(0.5, 1.28), p(0.5, 1.5), p(-0.5, 1.5)], -0.3, 0.05);
      },
      { gloss: 0.1 },
    );
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          board(t, [p(s * 0.68 - 0.28, 1.88), p(s * 0.68 + 0.28, 1.88), p(s * 0.68, 2.3)], -0.36, 0.06);
          board(t, round(10, 0.09, s * 0.68, 1.45, 1.4), -0.355, 0.02);
        }
        board(t, [p(-0.5, 1.5), p(0.5, 1.5), p(0, 1.78)], -0.32, 0.05);
        soft(t, -0.62, 0.62, 0.62, 0.66, -0.86, -0.3, 0.01);
      },
      half,
    );
    m.part(
      'powder',
      (t) => board(t, [p(-0.5, 0.62), p(0.5, 0.62), p(0.5, 1.5), p(-0.5, 1.5)], -0.1, 0.03),
      flat,
    );
    m.toy(
      {
        name: 'paper dancer',
        kind: 'once',
        secs: 6,
        sound: 'musicbox',
        says: [
          'She only has one leg down as well. They have that in common.',
          'He claps, very quietly, in tin.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, -0.58], rate: 0.5 }, () =>
          m.at({ at: [0, 0.68, -0.58] }, () => {
            m.part(
              'icing',
              (t) => {
                lathe(
                  t,
                  [p(0.02, 0.3), p(0.23, 0.26), p(0.22, 0.3), p(0.05, 0.37), p(0.045, 0.5), p(0, 0.52)],
                  14,
                );
                rod(t, v(0, 0, 0), v(0, 0.3, 0), 0.018, 5);
                pipe(t, bend([0, 0.29, 0.02], [0, 0.25, 0.2], [0, 0.42, 0.3], 3), 0.016, 5);
              },
              half,
            );
            m.part(
              '#f4c7a1',
              (t) => {
                for (const s of [-1, 1])
                  pipe(t, bend([s * 0.04, 0.48, 0], [s * 0.2, 0.55, 0], [s * 0.05, 0.78, 0], 4), 0.014, 5);
                ball(t, 0, 0.59, 0, 0.065, 1, 9, 5);
              },
              half,
            );
            m.part('umber', (t) => {
              ball(t, 0, 0.62, 0.02, 0.066, 0.9, 8, 5);
              ball(t, 0, 0.7, 0.03, 0.032, 1, 6, 4);
            });
            m.part('neonblue', (t) => ball(t, 0.05, 0.46, -0.03, 0.03, 1, 6, 4), shiny);
          }),
        );
        m.lamp([0, 1.25, -0.75], 'bulb', 0.9, 2.8);
      },
    );
    m.solid(-0.95, 0.95, -0.92, 0, 1.9);
  },
});

/** Everybody's key, on everybody's hook; one is a hatpin, one is for sardines. */
export const keys = piece({
  id: 'in_barracks_keys',
  name: 'Keys on hooks',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.6, 1.2, 4, 0.1), skin: skin('wood') },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        board(
          t,
          [p(-o.w / 2, -0.62), p(o.w / 2, -0.62), p(o.w / 2, 0.3), p(-o.w / 2, 0.3)],
          -0.06,
          0.06,
          0.02,
        ),
      half,
    );
    m.part('poppy', (t) => bx(t, 0, 0.24, -0.05, o.w + 0.1, 0.1, 0.1, 0.03), half);
    const n = Math.floor(o.w / 0.42);
    m.toy(
      {
        name: 'keys',
        kind: 'once',
        secs: 2.4,
        sound: 'ring',
        says: ['One turn before breakfast, two before a parade.', 'The small one is for sardines.'],
      },
      () => {
        for (let i = 0; i < n; i++) {
          const x = ((i + 0.5) / n - 0.5) * (o.w - 0.15);
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [x, 0.08, 0], by: 0.3, every: 0.8, phase: i * 0.17 },
            () =>
              m.at({ at: [x, 0.08, -0.12], lean: 90, scale: i === 3 ? 0.55 : 1 }, () =>
                m.at({ at: [0, 0, -0.28] }, () => key(m, 0.46, ['brass', 'chrome', 'copper'][i % 3]!)),
              ),
          );
        }
      },
    );
  },
});

/** The one at the end of the line, in gold foil. Somebody has had a corner of him. */
export const chocolate = piece({
  id: 'in_barracks_choc',
  name: 'The new recruit',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.05, 0.7, 1.6, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'new recruit',
        kind: 'once',
        secs: 2,
        sound: 'tap',
        says: [
          'He melts under questioning.',
          'Keep him away from the window. And from the others.',
          'He says he’s tin. He smells of Christmas.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 0.5 }, () =>
          m.at({ scale: o.s }, () => {
            m.part(
              'gold',
              (t) => {
                drum(t, 0, 0, 0, 0.05, 0.26, 16, 0.01);
                for (const s of [-1, 1]) {
                  rod(t, v(s * 0.085, 0.05, 0), v(s * 0.085, 0.46, 0), 0.085, 7);
                  pipe(t, [v(s * 0.17, 0.79, 0), v(s * 0.24, 0.62, 0), v(s * 0.2, 0.46, -0.04)], 0.062, 6);
                }
                lathe(t, [p(0, 0.4), p(0.2, 0.4), p(0.19, 0.58), p(0.2, 0.78), p(0.12, 0.88), p(0, 0.9)], 10);
                ball(t, 0, 0.99, 0, 0.14, 1, 10, 6);
                lathe(t, [p(0.15, 1.04), p(0.17, 1.15), p(0.165, 1.24)], 10);
              },
              { gloss: 1, crease: 18 },
            );
            // Where he was bitten: chocolate all the way through.
            m.part(
              'choc',
              (t) => {
                lathe(t, [p(0.165, 1.24), p(0.15, 1.27), p(0.1, 1.22), p(0, 1.25)], 10);
                for (const [x, z] of [
                  [-0.09, -0.07],
                  [0.02, 0.1],
                  [0.1, -0.04],
                ] as const)
                  ball(t, x, 1.25, z, 0.055, 0.8, 7, 4);
              },
              half,
            );
            m.part(
              'poppy',
              (t) => {
                bx(t, 0, 0.62, -0.02, 0.41, 0.08, 0.41, 0.02);
                badge(t, 0, 0.75, -0.2, 0.13, 0.02);
              },
              half,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.05, 1.01, -0.13, 0.02, 1.2, 6, 4);
              },
              shiny,
            );
          }),
        ),
    );
  },
});

/** A drum for a table, dominoes on it, and two drums to sit on. */
export const drumTable = piece({
  id: 'in_barracks_drum',
  name: 'Drum for a table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('blue') },
  build(o, m) {
    const drumOf = (x: number, z: number, r: number, h: number, c: string) => {
      m.part(c, (t) => drum(t, x, z, 0.03, h - 0.03, r, 20, 0.01), half);
      m.part(
        'gold',
        (t) => {
          hoop(t, x, 0.05, z, r + 0.01, 0.035, 20, 5);
          hoop(t, x, h - 0.05, z, r + 0.01, 0.035, 20, 5);
        },
        shiny,
      );
      m.part('ivory', (t) => drum(t, x, z, h - 0.04, h, r - 0.02, 20, 0.006), half);
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 14; i++) {
            const [a, b] = [(i / 14) * 6.28318, ((i + 1) / 14) * 6.28318];
            rod(
              t,
              v(x + cos(a) * (r + 0.015), i % 2 ? 0.09 : h - 0.09, z + sin(a) * (r + 0.015)),
              v(x + cos(b) * (r + 0.015), i % 2 ? h - 0.09 : 0.09, z + sin(b) * (r + 0.015)),
              0.013,
              4,
            );
          }
        },
        half,
      );
    };
    drumOf(0, 0, 0.55, 0.7, o.skin);
    drumOf(1.0, -0.2, 0.27, 0.45, 'poppy');
    drumOf(-1.0, 0.1, 0.27, 0.45, 'sunflower');
    // A game of dominoes, stood up in a ring instead: much better.
    m.toy(
      {
        name: 'dominoes',
        kind: 'once',
        secs: 2.6,
        sound: 'click',
        says: ['Down they all go. Up they all get. Good soldiers.'],
      },
      () => {
        around(11, 0.38, (x, z, a, i) => {
          m.at({ at: [x, 0.7, z], deg: -(a / 6.28318) * 360 }, () =>
            m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0, 0], by: -1.15 }, () => {
              m.part(i % 4 ? 'ink' : 'poppy', (t) => bx(t, 0, 0, 0, 0.09, 0.19, 0.035, 0.008), shiny);
              m.part(
                'snow',
                (t) => {
                  for (const y of [0.05, 0.13]) chip(t, 0, y, -0.019, 0.025, 0.025);
                },
                flat,
              );
            }),
          );
        });
      },
    );
    m.solidRound(0, 0, 0.55, 0.7);
    m.solidRound(1.0, -0.2, 0.2, 0.4);
    m.solidRound(-1.0, 0.1, 0.2, 0.4);
    m.place([1.0, 0, -0.2], 'work', 'sit', 80);
    m.place([-1.0, 0, 0.1], 'work', 'sit', -90);
  },
});

/** The soldier with one leg, looking at what he looks at. */
export const steadfast = piece({
  id: 'in_barracks_steadfast',
  name: 'The one with one leg',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('blue') },
  build(o, m) {
    m.toy(
      {
        name: 'soldier with one leg',
        kind: 'once',
        secs: 2,
        sound: 'tap',
        says: [
          'They ran out of tin. He never ran out of anything.',
          'Don’t mind me. I’m watching the dancing.',
        ],
      },
      () => {
        m.at({}, () => tinSoldier(m, { coat: o.skin, legs: 1 }));
        m.move({ k: 'flicker', at: [0, 1.5, 0], by: 0, rate: 0.5, rise: 0.5 }, () =>
          m.part(
            'neonpink',
            (t) => {
              const h = [
                p(0, -0.1),
                p(0.12, 0.03),
                p(0.09, 0.1),
                p(0.03, 0.1),
                p(0, 0.06),
                p(-0.03, 0.1),
                p(-0.09, 0.1),
                p(-0.12, 0.03),
              ];
              board(
                t,
                h.map(([a, b]) => p(a, b + 1.62)),
                -0.03,
                0.05,
              );
            },
            { glow: 0.8, casts: false },
          ),
        );
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'barracks',
  name: 'Tin-soldier fort',
  w: 11.8,
  d: 7,
  h: 3.3,
  floor: 'boards',
  paper: 'half',
  paint: { wall: 'cream', wall2: 'teal', floor: 'larch', floor2: 'waffle', wood: 'oak', trim: 'ivory' },
  says: [
    'Everybody up! Or not. It’s your parade.',
    'Lights out at nine. Lids on at ten past.',
    'I count them every night. I have never got to the end awake.',
    'If one falls over, they all fall over. It’s called drill.',
    'Tissue paper is warmer than it looks.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.2, w: 1.5, h: 2.5, top: 'arch', c: 'oak' },
    { kind: 'window', wall: 'back', along: -4.95, w: 1.1, h: 1.6, up: 1.4, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'back', along: 4.95, w: 1.1, h: 1.6, up: 1.4, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'left', along: -2.1, w: 1.2, h: 1.6, up: 1.4, top: 'arch', bars: 'grid' },
  ],
  pieces: [
    { p: 'in_barracks_box', wall: ['back', -3.3], o: { skin: 'poppy' } },
    { p: 'in_barracks_box', wall: ['back', -1.65], o: { skin: 'navy', who: 'both' } },
    { p: 'in_barracks_box', wall: ['back', 0], o: { skin: 'sunflower', who: 'teddy' } },
    { p: 'in_barracks_box', wall: ['back', 1.65], o: { skin: 'poppy' } },
    { p: 'in_barracks_box', wall: ['back', 3.3], o: { skin: 'navy', who: 'away' } },
    { p: 'in_flag', wall: ['back', 0, 2.95], o: { w: 10.6, kind: 'bunting' } },
    { p: 'in_barracks_theatre', wall: ['left', 0.5] },
    { p: 'in_barracks_steadfast', at: [3.5, 0, 0.35], deg: -90 },
    { p: 'in_barracks_keys', wall: ['left', -2.1, 0.95], o: { w: 1.7 } },
    { p: 'in_barracks_polish', at: [-1.35, 0, -1.2] },
    { p: 'in_barracks_drum', at: [-4.2, 0, -1.7] },
    { p: 'in_barracks_choc', at: [4.4, 0, -2.3], deg: -10 },
    { p: 'in_toys_rug', at: [1.75, 0, -1.1], o: { r: 1.25, a: 'poppy', b: 'sunflower' } },
    { p: 'in_toys_lantern', at: [-2.5, 0, 0.3], o: { drop: 0.2, power: 2.2, s: 1.5, skin: 'navy' } },
    { p: 'in_toys_lantern', at: [2.5, 0, 0.3], o: { drop: 0.2, power: 2.2, s: 1.5, skin: 'navy' } },
    { p: 'in_doormat', at: [1.2, 0, -3.1], o: { w: 1.3, skin: 'poppy' } },
  ],
};
export default room;

import { good } from '../../../kit/shelves/insideGoods';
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
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { appears, around, bow, during, flat, mouse, passing, satin, shiny, TAU } from './_towers';

/** The carousel mall: the roundabout goes round in the middle of the shop, one horse short. He is in Hats. */

/** A roundabout horse, its belly at 0.75 and its nose to −x: wood, paint and gold, with somewhere for its pole. */
function pony(m: RoomMaker, c: string, mane: string, cloth: string): void {
  m.part(
    c,
    (t) => {
      pipe(
        t,
        [v(0.42, 0.78, 0), v(0.3, 0.77, 0), v(0, 0.73, 0), v(-0.28, 0.78, 0), v(-0.36, 0.8, 0)],
        [0.1, 0.19, 0.18, 0.19, 0.12],
        11,
      );
      pipe(t, [v(-0.28, 0.84, 0), v(-0.42, 1.06, 0), v(-0.5, 1.24, 0)], [0.15, 0.12, 0.1], 9);
      pipe(t, [v(-0.46, 1.25, 0), v(-0.62, 1.18, 0), v(-0.74, 1.08, 0)], [0.11, 0.095, 0.07], 9);
      for (const s of [-1, 1]) {
        pipe(t, [v(-0.48, 1.33, s * 0.05), v(-0.47, 1.43, s * 0.055)], [0.035, 0.008], 5);
        // It gallops, standing still.
        pipe(
          t,
          bend(
            [-0.28, 0.72, s * 0.1],
            [-0.5, 0.62, s * 0.1],
            [s > 0 ? -0.46 : -0.6, s > 0 ? 0.36 : 0.52, s * 0.1],
            3,
          ),
          [0.08, 0.06, 0.05, 0.045],
          7,
        );
        pipe(
          t,
          bend([0.32, 0.72, s * 0.1], [0.3, 0.5, s * 0.1], [s > 0 ? 0.56 : 0.44, 0.34, s * 0.1], 3),
          [0.085, 0.065, 0.05, 0.045],
          7,
        );
      }
    },
    shiny,
  );
  m.part(
    mane,
    (t) => {
      for (let i = 0; i < 6; i++) ball(t, -0.4 + i * 0.045, 1.36 - i * 0.095, 0, 0.068, 1, 7, 4);
      pipe(t, bend([0.44, 0.86, 0], [0.7, 0.96, 0], [0.68, 0.5, 0], 4), [0.05, 0.075, 0.07, 0.05, 0.012], 7);
    },
    satin,
  );
  m.part(
    cloth,
    (t) => {
      soft(t, -0.17, 0.19, 0.78, 0.955, -0.21, 0.21, 0.07);
    },
    { gloss: 0.5 },
  );
  m.part(
    'gold',
    (t) => {
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) ball(t, -0.13 + i * 0.09, 0.79, s * 0.205, 0.025, 1, 6, 3);
      pipe(
        t,
        [v(-0.6, 1.24, -0.1), v(-0.68, 1.08, -0.09), v(-0.68, 1.08, 0.09), v(-0.6, 1.24, 0.1)],
        0.016,
        4,
      );
      ball(t, -0.02, 0.98, 0, 0.05, 0.6, 7, 3);
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, -0.57, 1.25, s * 0.085, 0.028, 1.2, 7, 4);
    },
    shiny,
  );
}
/** Its pole, twisted like barley sugar. */
const barley = (m: RoomMaker, y0: number, y1: number): void =>
  m.part(
    'gold',
    (t) =>
      pipe(
        t,
        Array.from({ length: 13 }, (_, i) =>
          v(cos(i * 1.6) * 0.018, y0 + ((y1 - y0) * i) / 12, sin(i * 1.6) * 0.018),
        ),
        0.034,
        6,
      ),
    shiny,
  );

const RIDES: readonly (readonly [string, string, string])[] = [
  ['snow', 'coral', 'navy'],
  ['powder', 'navy', 'tomato'],
  ['blush', 'plum', 'teal'],
  ['', '', ''],
  ['butter', 'teal', 'flamingo'],
];
/** The roundabout. One pole has nothing on it but a note. */
export const carousel = piece({
  id: 'in_c202_4_carousel',
  name: 'Roundabout',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.75, 1.2, 2.4, 0.05), h: size('Height', 3.1, 2.4, 4, 0.05) },
  build(o, m) {
    const { r, h } = o;
    m.part('navy', (t) => drum(t, 0, 0, 0, 0.1, r + 0.18, 34, 0.02), satin);
    m.solidRound(0, 0, r + 0.1, h);
    m.toy(
      {
        name: 'the roundabout',
        on: true,
        sound: 'musicbox',
        says: [
          'Off for a breather. They’ve been running since 1911.',
          'And off we go again. Nobody has ever won.',
          'One horse is on his lunch.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.055 }, () => {
          m.part('tomato', (t) => drum(t, 0, 0, 0.1, 0.24, r + 0.08, 34, 0.03), shiny);
          m.part('sunflower', (t) => hoop(t, 0, 0.235, 0, r + 0.08, 0.03, 34, 5), shiny);
          // The middle: panels of looking-glass, gold between.
          m.part('ice', (t) => drum(t, 0, 0, 0.24, h - 0.42, 0.36, 10, 0), { gloss: 1, crease: 10 });
          m.part(
            'gold',
            (t) => {
              around(
                10,
                (c, s) =>
                  pipe(t, [v(c * 0.365, 0.24, s * 0.365), v(c * 0.365, h - 0.42, s * 0.365)], 0.025, 5),
                0.314,
                0.314 + TAU,
              );
            },
            shiny,
          );
          RIDES.forEach(([c, mane, cloth], i) => {
            const a = (i / RIDES.length) * TAU + 0.5;
            m.at({ at: [cos(a) * r * 0.72, 0, sin(a) * r * 0.72], deg: -(a * 180) / 3.14159 + 90 }, () => {
              barley(m, 0.24, h - 0.5);
              if (c)
                m.move({ k: 'bob', way: [0, 0.26, 0], every: 3.4, phase: i * 0.27 }, () =>
                  m.at({ at: [0, 0.14, 0], scale: 0.98 }, () => pony(m, c, mane, cloth)),
                );
              else {
                // “Back in five minutes”, more or less.
                m.part('snow', (t) => soft(t, -0.2, 0.2, 1.1, 1.42, -0.07, -0.045, 0.01), { gloss: 0.1 });
                m.part(
                  'tomato',
                  (t) => {
                    board(t, round(12, 0.1, 0, 1.28), -0.08, 0.01);
                    ball(t, 0, 1.44, -0.06, 0.035, 1, 7, 4);
                  },
                  flat,
                );
                m.part(
                  'navy',
                  (t) => {
                    pipe(t, [v(0, 1.35, -0.09), v(0, 1.28, -0.09), v(-0.06, 1.28, -0.09)], 0.011, 4);
                  },
                  flat,
                );
              }
            });
          });
          // The tent over it, stripes and scallops, and a lamp to every stripe.
          const n = 20;
          for (const k of [0, 1])
            m.part(
              k ? 'snow' : 'tomato',
              (t) => {
                for (let i = k; i < n; i += 2) {
                  const at = (q: number, R: number, y: number) =>
                    v(cos((q / n) * TAU) * R, y, sin((q / n) * TAU) * R);
                  const out = at(i + 0.5, 1, 0.7);
                  facing(
                    t,
                    [
                      at(i, r + 0.12, h - 0.38),
                      at(i + 1, r + 0.12, h - 0.38),
                      at(i + 1, 0.4, h + 0.12),
                      at(i, 0.4, h + 0.12),
                    ],
                    out,
                  );
                  facing(t, [at(i, 0.4, h + 0.12), at(i + 1, 0.4, h + 0.12), v(0, h + 0.42, 0)], out);
                  facing(
                    t,
                    [
                      at(i, r + 0.13, h - 0.38),
                      at(i + 1, r + 0.13, h - 0.38),
                      at(i + 1, r + 0.13, h - 0.52),
                      at(i + 0.5, r + 0.13, h - 0.62),
                      at(i, r + 0.13, h - 0.52),
                    ],
                    [out[0], 0, out[2]],
                  );
                }
              },
              { gloss: 0.4, crease: 20 },
            );
          m.part(
            'gold',
            (t) => {
              hoop(t, 0, h - 0.37, 0, r + 0.13, 0.035, 30, 5);
              ball(t, 0, h + 0.47, 0, 0.09, 1, 9, 5);
            },
            shiny,
          );
          m.part(
            'bulb',
            (t) => around(n, (c, s) => ball(t, c * (r + 0.17), h - 0.37, s * (r + 0.17), 0.042, 1, 6, 4)),
            { glow: 1, casts: false },
          );
        });
      },
    );
    m.lamp([0, h - 0.7, -r], 'bulb', 1.5, 6);
    m.lamp([0, 0.9, -r - 0.5], 'flamingo', 0.7, 4);
    m.place([-r - 0.65, 0, -0.9], 'watch', 'stand', -120);
  },
});

/** The one who got off. He has a trolley, and a handbag, and still has his pole. */
export const shopper = piece({
  id: 'in_c202_4_shopper',
  name: 'The horse who is shopping',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('lagoon'), s: size('How big', 1.22, 0.8, 1.6, 0.02) },
  build(o, m) {
    m.toy(
      {
        name: 'the horse',
        kind: 'once',
        secs: 3.6,
        sound: 'boing',
        says: [
          'Just popping round for oats.',
          'I’ve been round this shop four thousand times. I’ve never once been in it.',
          'Do these come in my size? I’m a four. All four.',
          'Pole? What pole?',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [-0.5, 0, 0], every: 1.8 }, () => {
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.45 }, () =>
            m.at({ scale: o.s }, () => {
              pony(m, o.skin, 'tomato', 'sunflower');
              barley(m, 0.3, 2.05);
              // A sun hat with holes for the ears, and a bag.
              m.part(
                'butter',
                (t) => {
                  drum(t, -0.47, 0, 1.33, 1.36, 0.24, 16, 0.01);
                  drum(t, -0.47, 0, 1.35, 1.47, 0.125, 12, 0.03);
                },
                { gloss: 0.1 },
              );
              m.part(
                'flamingo',
                (t) => {
                  lathe(t, [p(0.13, 1.37), p(0.131, 1.41)], 12, -0.47, 0);
                },
                satin,
              );
              m.at({ at: [-0.47, 1.4, -0.14] }, () => bow(m, 'flamingo', 0.2, 0));
              m.part(
                'plum',
                (t) => {
                  soft(t, 0.0, 0.26, 0.5, 0.72, -0.31, -0.2, 0.04);
                  pipe(t, bend([0.03, 0.7, -0.25], [0.13, 1.1, -0.2], [0.23, 0.7, -0.25], 5), 0.014, 4);
                },
                { gloss: 0.8 },
              );
              m.part('gold', (t) => ball(t, 0.13, 0.71, -0.31, 0.022, 1, 6, 3), shiny);
            }),
          );
          // The trolley, before him.
          m.at({ at: [-1.35, 0, 0] }, () => {
            m.part(
              'chrome',
              (t) => {
                for (const y of [0.42, 0.62, 0.84]) {
                  const k = (y - 0.42) * 0.25;
                  pipe(
                    t,
                    [
                      v(-0.4 - k, y, -0.24 - k),
                      v(0.36, y, -0.26 - k),
                      v(0.36, y, 0.26 + k),
                      v(-0.4 - k, y, 0.24 + k),
                      v(-0.4 - k, y, -0.24 - k),
                    ],
                    0.014,
                    4,
                  );
                }
                for (let i = 0; i < 6; i++)
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      [v(-0.38 + i * 0.146, 0.42, s * 0.25), v(-0.44 + i * 0.158, 0.84, s * 0.355)],
                      0.009,
                      3,
                    );
                for (const s of [-1, 1]) {
                  pipe(t, [v(0.36, 0.84, s * 0.3), v(0.52, 0.98, s * 0.28)], 0.02, 5);
                  pipe(
                    t,
                    [v(0.3, 0.42, s * 0.22), v(0.34, 0.12, s * 0.22), v(-0.34, 0.12, s * 0.2)],
                    0.018,
                    5,
                  );
                }
                box(t, -0.4, 0.36, 0.4, 0.42, -0.24, 0.24);
              },
              shiny,
            );
            m.part('tomato', (t) => pipe(t, [v(0.52, 0.98, -0.3), v(0.52, 0.98, 0.3)], 0.032, 7), shiny);
            m.part('rubber', (t) => {
              for (const x of [-0.32, 0.32])
                for (const s of [-1, 1])
                  pipe(t, [v(x, 0.06, s * 0.2 - 0.02), v(x, 0.06, s * 0.2 + 0.02)], 0.06, 8);
            });
            (['carrots', 'apples', 'carrots', 'hats', 'apples', 'carrots'] as const).forEach((g, i) =>
              m.at(
                {
                  at: [-0.26 + (i % 3) * 0.25, 0.44 + Math.floor(i / 3) * 0.22, i % 2 ? 0.08 : -0.08],
                  deg: i * 50,
                  scale: 1.7,
                },
                () => good(m, g, i),
              ),
            );
          });
        });
      },
    );
    m.solid(-1.85, 0.75, -0.42, 0.42, 1.5);
  },
});

/** The photo booth: a curtain, and four feet, of three sorts. */
export const booth = piece({
  id: 'in_c202_4_booth',
  name: 'Photo booth',
  shelf: 'fun',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('teal') },
  build(o, m) {
    const [x, d, h] = [0.85, 0.95, 2.15];
    m.part(
      o.skin,
      (t) => {
        soft(t, -x, x, h - 0.22, h, -d, 0, 0.05);
        soft(t, -x, -x + 0.55, 0, h - 0.1, -d + 0.02, 0, 0.04);
        soft(t, x - 0.06, x, 0, h - 0.1, -d + 0.02, 0, 0.03);
        box(t, -x, x, 0, h - 0.1, -0.05, 0, ['z+']);
      },
      shiny,
    );
    m.part('slate', (t) => box(t, -x + 0.55, x - 0.06, 0.01, 1.9, -0.055, -0.05, ['z+']), { crease: 0 });
    // The pictures it took this morning: two hats, a hoof.
    m.part('snow', (t) => soft(t, -x + 0.1, -x + 0.45, 0.7, 1.8, -d - 0.02, -d + 0.03, 0.02), satin);
    for (const [i, c] of ['coral', 'lagoon', 'sunflower', 'plum'].entries()) {
      m.part(
        c,
        (t) => box(t, -x + 0.15, -x + 0.4, 0.76 + i * 0.25, 0.97 + i * 0.25, -d - 0.03, -d - 0.02, ['z+']),
        flat,
      );
      m.part(
        i % 2 ? 'biscuit' : 'snow',
        (t) => board(t, round(9, 0.065, -x + 0.24 + (i % 2) * 0.07, 0.86 + i * 0.25), -d - 0.04, 0.01),
        flat,
      );
    }
    m.toy(
      {
        name: 'photo booth',
        kind: 'once',
        secs: 4.5,
        sound: 'click',
        says: [
          'Hold still. Not you, the horse.',
          'Four pictures. In all four, somebody blinked.',
          'How many of you are there in there? No. Don’t tell me.',
        ],
      },
      () => {
        // Feet: two trainers, a welly, and a hoof.
        const mid = 0.22;
        m.move({ k: 'swing', axis: [0, 0, 1], at: [mid, 0.6, -0.5], by: 0.05, every: 0.35 }, () => {
          m.part(
            'tomato',
            (t) => {
              for (const q of [-0.34, -0.16]) {
                soft(t, mid + q - 0.06, mid + q + 0.06, 0, 0.12, -d + 0.02, -d + 0.27, 0.04);
              }
            },
            shiny,
          );
          m.part('denim', (t) => {
            for (const q of [-0.34, -0.16])
              pipe(t, [v(mid + q, 0.1, -d + 0.2), v(mid + q, 0.62, -d + 0.22)], 0.06, 7);
          });
          m.part(
            'sunflower',
            (t) => {
              soft(t, mid + 0.02, mid + 0.17, 0, 0.13, -d - 0.02, -d + 0.27, 0.05);
              pipe(t, [v(mid + 0.095, 0.08, -d + 0.2), v(mid + 0.095, 0.42, -d + 0.2)], 0.082, 8);
            },
            shiny,
          );
          m.part('snow', (t) =>
            pipe(t, [v(mid + 0.33, 0.12, -d + 0.14), v(mid + 0.33, 0.62, -d + 0.2)], [0.085, 0.07], 8),
          );
          m.part('slate', (t) => drum(t, mid + 0.33, -d + 0.13, 0, 0.12, 0.11, 9, 0.02, 0.09), shiny);
        });
        // The curtain, in folds, which bulges.
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, h - 0.25, -d + 0.1], by: 0.05, every: 0.55 }, () =>
          m.part(
            'tomato',
            (t) => {
              const n = 14;
              const at = (i: number, y: number) =>
                v(-x + 0.55 + ((2 * x - 0.61) * i) / n, y, -d + 0.09 + (i % 2 ? 0.055 : -0.02));
              for (let i = 0; i < n; i++)
                facing(t, [at(i, 0.58), at(i + 1, 0.58), at(i + 1, h - 0.22), at(i, h - 0.22)], [0, 0, -1]);
            },
            { gloss: 0.2, crease: 20 },
          ),
        );
        for (const t0 of [0.3, 1.2, 2.1, 3.0])
          during(m, t0, t0 + 0.13, () => {
            m.part(
              'snow',
              (t) => {
                box(t, -x + 0.56, x - 0.07, 0.02, 0.57, -0.08, -0.06, ['z+']);
                soft(t, -x + 0.55, x - 0.06, h - 0.225, h - 0.2, -d - 0.01, -d + 0.2, 0.01);
              },
              { glow: 1, casts: false },
            );
            m.part('neonyellow', (t) => board(t, star(8, 0.55, 0.22, mid, 1.55), -d - 0.05, 0.02), {
              glow: 1,
              casts: false,
            });
          });
        // And out come four of them.
        m.move({ k: 'open', way: [0, -0.34, 0] }, () =>
          m.part('snow', (t) => soft(t, -x + 0.2, -x + 0.36, 0.52, 0.86, -d - 0.018, -d - 0.008, 0.004), {
            gloss: 0.8,
          }),
        );
      },
    );
    m.part(
      'bulb',
      (t) => {
        for (let i = 0; i < 7; i++)
          ball(t, -x + 0.14 + i * ((2 * x - 0.28) / 6), h - 0.11, -d - 0.02, 0.05, 1, 7, 4);
      },
      { glow: 1, casts: false },
    );
    m.lamp([0, h - 0.1, -d - 0.4], 'bulb', 0.9, 3.5);
    m.solid(-x, x, -d, 0, h);
    m.place([-0.4, 0, -d - 0.75], 'shop', 'stand', 180);
  },
});

/** Balloons for sale, and who is minding them: twelve grams of him. */
export const balloons = piece({
  id: 'in_c202_4_balloons',
  name: 'Balloon stand',
  shelf: 'shop',
  zero: 'middle',
  solid: 'round',
  params: { n: count('Balloons', 11, 5, 16) },
  build(o, m) {
    const cs = ['tomato', 'sunflower', 'lagoon', 'flamingo', 'periwinkle', 'snow', 'marigold'];
    m.part(
      'tomato',
      (t) => {
        drum(t, 0, 0, 0, 0.42, 0.3, 14, 0.04, 0.34);
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        around(7, (c, s) =>
          soft(t, c * 0.32 - 0.03, c * 0.32 + 0.03, 0.08, 0.34, s * 0.32 - 0.03, s * 0.32 + 0.03, 0.01),
        );
      },
      flat,
    );
    m.toy(
      {
        name: 'the balloon man',
        kind: 'once',
        secs: 4,
        sound: 'whee',
        says: [
          'He only weighs twelve grams. It’s a hazard.',
          'Eleven balloons is one too many. For a mouse.',
          'Balloon? Take two. Please. Take six.',
        ],
      },
      () => {
        const bunch = (make: () => void) =>
          m.move({ k: 'bob', way: [0, 0.7, 0], every: 4 }, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0], by: 0.05, every: 1.7 }, make),
          );
        bunch(() => {
          m.at({ at: [0, 0.42, 0], scale: 1.5 }, () => mouse(m, 'mist'));
          m.part(
            'tomato',
            (t) => {
              drum(t, 0, -0.045, 0.82, 0.835, 0.13, 12, 0.005);
              drum(t, 0, -0.045, 0.83, 0.92, 0.08, 10, 0.02);
            },
            satin,
          );
          for (let i = 0; i < o.n; i++) {
            const a = i * 2.4;
            const q = 0.12 + (i / o.n) * 0.42;
            const [bx, by, bz] = [cos(a) * q, 1.62 + ((i * 7) % 5) * 0.17 - q * 0.3, sin(a) * q * 0.8];
            m.part(
              cs[i % 7]!,
              (t) => {
                lathe(
                  t,
                  [p(0, -0.2), p(0.05, -0.17), p(0.15, -0.03), p(0.165, 0.06), p(0.11, 0.17), p(0, 0.2)].map(
                    ([x, y]) => p(x, y + by),
                  ),
                  11,
                  bx,
                  bz,
                );
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => pipe(t, [v(0, 0.66, -0.05), v(bx * 0.4, 1.0, bz * 0.4), v(bx, by - 0.19, bz)], 0.004, 3),
              { casts: false },
            );
          }
        });
        passing(m, 0.6, 3.9, [0.4, 2.2, 0], () =>
          m.part(
            'neonpink',
            (t) => {
              lathe(
                t,
                [p(0, -0.2), p(0.05, -0.17), p(0.15, -0.03), p(0.165, 0.06), p(0.11, 0.17), p(0, 0.2)].map(
                  ([x, y]) => p(x, y + 1.5),
                ),
                11,
                0.5,
                -0.1,
              );
              pipe(t, [v(0.5, 1.3, -0.1), v(0.52, 0.9, -0.1)], 0.006, 3);
            },
            { gloss: 1, casts: false },
          ),
        );
      },
    );
    m.place([0.2, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** A shop front along the wall: awning, counter, and things on it. */
export const front = piece({
  id: 'in_c202_4_front',
  name: 'Shop in the mall',
  shelf: 'shop',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 2.4, 1.4, 4, 0.1), a: skin('one'), of: count('Selling', 0, 0, 3) },
  build(o, m) {
    const x = o.w / 2;
    const of = (['hats', 'teddies', 'sweets', 'umbrellas'] as const)[o.of]!;
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) soft(t, s * x - 0.06, s * x + 0.06, 0, 2.3, -0.62, -0.5, 0.03);
        box(t, -x, x, 0.9, 2.3, -0.02, 0, ['z+']);
      },
      satin,
    );
    m.part(
      o.a,
      (t) => {
        soft(t, -x, x, 0, 0.82, -0.62, -0.04, 0.04);
      },
      satin,
    );
    m.part(
      'larch',
      (t) => {
        soft(t, -x - 0.05, x + 0.05, 0.8, 0.88, -0.68, 0, 0.02);
        soft(t, -x + 0.1, x - 0.1, 1.42, 1.48, -0.34, 0, 0.015);
      },
      { gloss: 0.5 },
    );
    const n = Math.round(o.w / 0.4);
    for (const k of [0, 1])
      m.part(
        k ? 'snow' : o.a,
        (t) => {
          const each = (o.w + 0.2) / (n * 2 + 1);
          for (let i = k; i < n * 2 + 1; i += 2) {
            const [a, b] = [-x - 0.1 + i * each, -x - 0.1 + (i + 1) * each];
            facing(t, [v(a, 2.42, 0), v(b, 2.42, 0), v(b, 2.12, -0.85), v(a, 2.12, -0.85)], [0, 1, -0.4]);
            facing(
              t,
              [
                v(a, 2.12, -0.85),
                v(b, 2.12, -0.85),
                v(b, 2.0, -0.86),
                v((a + b) / 2, 1.94, -0.86),
                v(a, 2.0, -0.86),
              ],
              [0, 0, -1],
            );
          }
        },
        { gloss: 0.2, crease: 20 },
      );
    const step = of === 'teddies' ? 0.42 : 0.36;
    for (let i = 0; i < Math.floor((o.w - 0.2) / step); i++) {
      m.at({ at: [-x + 0.28 + i * step, 0.88, -0.34], deg: (i % 3) * 16 - 16, scale: 1.45 }, () =>
        good(m, of, i),
      );
      if (i % 2 === 0)
        m.at({ at: [-x + 0.38 + i * step, 1.48, -0.17], scale: 1.35 }, () => good(m, of, i + 3));
    }
    m.solid(-x - 0.05, x + 0.05, -0.68, 0, 1.2);
    m.place([0, 0, -1.15], 'shop', 'stand', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C202-4',
  name: 'Carousel mall',
  w: 11,
  d: 8.2,
  h: 3.9,
  dim: 0.25,
  floor: 'check',
  paper: 'half',
  paint: {
    wall: 'lagoon',
    wall2: 'navy',
    floor: 'ivory',
    floor2: 'butter',
    trim: 'sunflower',
    wood: 'larch',
    one: 'tomato',
    two: 'navy',
    three: 'sunflower',
  },
  says: [
    'We don’t do refunds. We do another go.',
    'He pays in tokens.',
    'Hats, second pole on the left.',
    'Going round? Coming round? It’s the same ticket.',
    'You’ve passed it. Don’t worry, you’ll pass it again.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2.1, h: 2.7, top: 'arch', glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3.4, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.4, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    {
      kind: 'window',
      wall: 'left',
      along: -1.7,
      w: 1.7,
      h: 1.7,
      up: 1.3,
      top: 'arch',
      bars: 'middle',
      c: 'sunflower',
    },
    {
      kind: 'window',
      wall: 'back',
      along: 1.75,
      w: 1.4,
      h: 1.4,
      up: 1.7,
      top: 'round',
      bars: 'cross',
      c: 'sunflower',
    },
  ],
  pieces: [
    {
      p: 'in_rug',
      at: [0.3, 0, 0.95],
      o: { w: 5.2, d: 5.2, round: true, kind: 'rings', a: 'coral', b: 'cream' },
    },
    { p: 'in_c202_4_carousel', at: [0.3, 0, 1.2], o: { r: 1.75, h: 3.1 } },
    { p: 'in_c202_4_shopper', at: [-1.7, 0, -2.15], deg: -14, flip: true },
    { p: 'in_c202_4_front', wall: ['back', -3.85], o: { w: 2.5, a: 'tomato', of: 0 } },
    { p: 'in_c202_4_front', wall: ['left', 1.7], o: { w: 2.4, a: 'teal', of: 1 } },
    { p: 'in_c202_4_booth', wall: ['back', 4.1], o: { skin: 'teal' } },
    { p: 'in_c202_4_balloons', at: [3.4, 0, -1.6] },
    { p: 'in_till', at: [-4.3, 0, -0.3], deg: 70, o: { w: 1.4, skin: 'navy', front: 'star' } },
    { p: 'in_flag', wall: ['back', 0, 3.55], o: { w: 9.6, kind: 'bunting' } },
    { p: 'in_tower_lamp', at: [2.6, 0, -3.1], o: { drop: 0.3, skin: 'navy', power: 1.9 } },
    { p: 'in_tower_lamp', at: [-3.6, 0, -2.9], o: { drop: 0.3, skin: 'navy', power: 1.9 } },
    { p: 'in_doormat', at: [0, 0, -3.7], o: { w: 1.8, skin: 'navy' } },
  ],
};
export default room;

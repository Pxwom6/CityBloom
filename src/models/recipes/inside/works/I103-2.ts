import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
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
} from '../../../../inside/shapes';
import { catSitting, steam } from '../../../kit/shelves/insideHome';
import { beltOf, flat, folk, lit, mouse, shiny, someone, TAU } from './_works-one';

/** The brewery: ginger beer, made by a ginger cat. The pipes have hiccups, a barrel has a cold, and there is foam. */

/** A copper still: a fat dome, a swan's neck, a round door with a fire's glow behind it. */
export const still = piece({
  id: 'in_i103_2_still',
  name: 'Copper dome',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('How big', 1.35, 0.7, 1.8, 0.05),
    skin: skin('sienna'),
    neck: size('Its neck goes', 2.2, 0.5, 5, 0.1),
  },
  build(o, m) {
    const { r } = o;
    const h = 0.95;
    m.part(
      'brick',
      (t) => lathe(t, [p(0, 0), p(r * 1.06, 0), p(r * 1.06, 0.36), p(r * 0.98, 0.42), p(0, 0.42)], 26),
      { gloss: 0.1 },
    );
    m.toy(
      {
        name: 'copper dome',
        kind: 'once',
        secs: 2.6,
        sound: 'bubbles',
        says: [
          'Blub. Blub. Hic.',
          'You can see your whole face in it. Twice.',
          'It’s mostly ginger. And a bit of beer. And a bit of ginger.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.32 }, () => {
          m.part(
            o.skin,
            (t) => {
              lathe(
                t,
                [
                  p(r * 0.94, 0.42),
                  p(r, 0.5),
                  p(r, h),
                  p(r * 0.97, h + r * 0.24),
                  p(r * 0.82, h + r * 0.54),
                  p(r * 0.55, h + r * 0.78),
                  p(r * 0.26, h + r * 0.9),
                  p(r * 0.17, h + r * 1.1),
                  p(r * 0.15, h + r * 1.38),
                  p(0, h + r * 1.38),
                ],
                30,
              );
              pipe(
                t,
                [
                  v(0, h + r * 1.3, 0),
                  ...bend([0, h + r * 1.42, 0], [0, h + r * 1.8, 0.1], [-o.neck * 0.5, h + r * 1.72, 0.3], 5),
                  v(-o.neck, h + r * 1.5, 0.5),
                ],
                [r * 0.15, r * 0.15, r * 0.14, r * 0.13, r * 0.12, r * 0.11, r * 0.1, r * 0.09],
                12,
              );
            },
            shiny,
          );
          m.part(
            'gold',
            (t) => {
              hoop(t, 0, h, 0, r * 1.005, 0.045, 30, 6);
              hoop(t, 0, h + r * 0.92, 0, r * 0.25, 0.04, 16, 6);
              for (let i = 0; i < 16; i++) {
                const a = (i / 16) * TAU;
                ball(t, cos(a) * r * 1.01, 0.62, sin(a) * r * 1.01, 0.04, 1, 6, 4);
              }
            },
            shiny,
          );
          m.at({ at: [0, h + r * 0.34, 0], lean: 24 }, () => {
            m.part('gold', (t) => board(t, round(20, r * 0.27), -r * 1.0, 0.16, 0.03), shiny);
            m.part('flame', (t) => board(t, round(18, r * 0.19), -r * 1.0 - 0.02, 0.03), {
              glow: 0.85,
              ...flat,
            });
            m.part(
              'gold',
              (t) => {
                pipe(t, [v(-r * 0.19, 0, -r - 0.03), v(r * 0.19, 0, -r - 0.03)], 0.018, 5);
                pipe(t, [v(0, -r * 0.19, -r - 0.03), v(0, r * 0.19, -r - 0.03)], 0.018, 5);
              },
              shiny,
            );
          });
          m.at({ deg: 40, at: [0, h - 0.1, 0] }, () => {
            m.part('snow', (t) => board(t, round(16, r * 0.15), -r - 0.07, 0.08, 0.015), shiny);
            m.part(
              'tomato',
              (t) => pipe(t, [v(0, 0, -r - 0.09), v(r * 0.08, r * 0.08, -r - 0.09)], 0.012, 4),
              flat,
            );
          });
        });
        steam(m, 0, h + r * 1.5, -0.1, 3, 'snow', 2);
      },
    );
    m.lamp([0, h + r * 0.4, -r - 0.8], 'flame', 0.9, 3.4);
    m.place([-0.5, 0, -r - 0.7], 'work', 'work', 180);
  },
});

/** The brewer. That is why it is called that. */
export const brewer = piece({
  id: 'in_i103_2_brewer',
  name: 'Ginger brewer',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('The vat', 0.92, 0.6, 1.4, 0.02), skin: skin('ginger') },
  build(o, m) {
    const { r } = o;
    const h = 1.0;
    m.part(
      'oak',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(r * 0.94, 0),
            p(r * 1.02, h * 0.5),
            p(r * 0.98, h),
            p(r * 0.9, h),
            p(r * 0.9, h - 0.12),
          ],
          22,
        ),
      { gloss: 0.4 },
    );
    m.part(
      'iron',
      (t) => {
        for (const [y, k] of [
          [0.18, 0.985],
          [0.78, 1.0],
        ] as const)
          hoop(t, 0, y, 0, r * k, 0.035, 22, 5);
      },
      { gloss: 0.7 },
    );
    m.part(
      'oak-',
      (t) => {
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * TAU;
          pipe(
            t,
            [
              v(cos(a) * r * 0.945, 0.02, sin(a) * r * 0.945),
              v(cos(a) * r * 1.022, h * 0.5, sin(a) * r * 1.022),
              v(cos(a) * r * 0.982, h, sin(a) * r * 0.982),
            ],
            0.01,
            3,
          );
        }
      },
      flat,
    );
    m.part(
      'honey',
      (t) =>
        facing(
          t,
          round(22, r * 0.91).map(([x, z]) => v(x, h - 0.08, z)),
          [0, 1, 0],
        ),
      { ...flat, gloss: 1 },
    );
    m.part(
      'cream2',
      (t) => {
        for (let i = 0; i < 15; i++) {
          const a = i * 2.4;
          const k = r * 0.8 * Math.sqrt((i + 1) / 15);
          ball(t, cos(a) * k, h - 0.06, sin(a) * k, 0.1 + (i % 3) * 0.03, 0.55, 7, 4);
        }
      },
      { gloss: 0.4 },
    );
    // Three steps, and the cat on top, stirring with both paws.
    m.part(
      'pine',
      (t) => {
        soft(t, -0.55, 0.55, 0, 0.62, r + 0.1, r + 1.0, 0.03, true);
        soft(t, 0.55, 0.95, 0, 0.32, r + 0.2, r + 0.9, 0.03, true);
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'brewer',
        kind: 'once',
        secs: 3,
        sound: 'meow',
        says: [
          'It’s ginger beer. He’s the ginger.',
          '“Mrrow.” (Needs more fizz.)',
          'He tests it on the milk first.',
          'No hairs in it. Well. No long ones.',
        ],
      },
      () => {
        m.move(
          { k: 'swing', axis: [0, 1, 0], at: [0, h, r * 0.2], by: 0.5, every: 1.5 },
          () =>
            m.part(
              'birch',
              (t) => {
                pipe(t, [v(0.05, 1.55, r * 0.95), v(-0.05, h - 0.1, -0.05)], 0.035, 7);
              },
              { gloss: 0.3 },
            ),
          false,
        );
        m.at({ at: [0, 0.62, r + 0.5], scale: 3 }, () => {
          catSitting(m, o.skin);
          m.part(
            o.skin,
            (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(s * 0.07, 0.2, -0.05), v(s * 0.03, 0.27 + s * 0.03, -0.17)], [0.034, 0.028], 6);
            },
            { gloss: 0.1 },
          );
          m.part(
            'snow',
            (t) => {
              lathe(
                t,
                [p(0, 0.345), p(0.075, 0.35), p(0.08, 0.42), p(0.11, 0.46), p(0.1, 0.52), p(0, 0.535)],
                12,
                0,
                -0.03,
              );
            },
            { gloss: 0.1 },
          );
          m.part(
            'pine',
            (t) => {
              hoop(t, 0, 0.245, -0.01, 0.06, 0.02, 10, 5);
            },
            { gloss: 0.4 },
          );
        });
      },
    );
    m.solidRound(0, 0, r, h);
    m.solid(-0.55, 0.95, r + 0.1, r + 1.0, 1.4);
  },
});

/** The barrel with a cold. */
export const sneezer = piece({
  id: 'in_i103_2_sneezer',
  name: 'Barrel with a cold',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.62, 0.4, 0.9, 0.02), skin: skin('larch') },
  build(o, m) {
    const { r } = o;
    const h = r * 2.35;
    m.toy(
      {
        name: 'barrel',
        kind: 'once',
        secs: 2.6,
        sound: 'splash',
        says: [
          'Ah… ah… ahh… CHOO!',
          'Bless you.',
          'It’s the fizz. It goes up its bung.',
          'It’s been like this since Thursday.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0], by: 0.14, every: 1.3 }, () => {
          m.part(
            o.skin,
            (t) =>
              lathe(
                t,
                [
                  p(0, 0.02),
                  p(r * 0.78, 0.02),
                  p(r * 0.94, h * 0.26),
                  p(r, h * 0.5),
                  p(r * 0.94, h * 0.74),
                  p(r * 0.78, h - 0.02),
                  p(r * 0.7, h - 0.02),
                  p(r * 0.7, h - 0.1),
                  p(0, h - 0.1),
                ],
                20,
              ),
            { gloss: 0.45 },
          );
          m.part(
            'iron',
            (t) => {
              for (const [y, k] of [
                [0.12, 0.86],
                [0.3, 0.965],
                [0.7, 0.965],
                [0.88, 0.86],
              ] as const)
                hoop(t, 0, h * y, 0, r * k, 0.034, 20, 5);
            },
            { gloss: 0.7 },
          );
          // Its face: two knots, a red tap for a nose, a mouth that waits.
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend(
                    [s * r * 0.3 - 0.07, h * 0.6, -r * 0.965],
                    [s * r * 0.3, h * 0.66, -r * 1.02],
                    [s * r * 0.3 + 0.07, h * 0.6, -r * 0.965],
                    4,
                  ),
                  0.02,
                  5,
                );
              board(t, round(12, 0.075, 0, h * 0.34), -r * 1.0, 0.05);
            },
            shiny,
          );
          m.part(
            'tomato',
            (t) => {
              ball(t, 0, h * 0.49, -r * 1.06, 0.1, 0.95, 10, 6);
            },
            shiny,
          );
          m.part(
            'periwinkle',
            (t) => {
              hoop(t, 0, h * 0.2, 0, r * 0.95, 0.075, 20, 6);
              soft(t, r * 0.35, r * 0.6, 0.02, h * 0.22, -r * 1.02, -r * 0.88, 0.04);
            },
            { gloss: 0.05 },
          );
          // Its lid, and what comes out.
          m.move({ k: 'bob', way: [0, 0.62, 0], every: 1.3 }, () => {
            m.part('oak', (t) => drum(t, 0, 0, h - 0.06, h + 0.03, r * 0.72, 18, 0.02), { gloss: 0.4 });
            m.part('oak-', (t) => drum(t, 0, 0, h + 0.03, h + 0.09, 0.08, 9, 0.02));
          });
        });
        for (let i = 0; i < 9; i++)
          m.move(
            {
              k: 'flicker',
              at: [cos(i * 2.4) * 0.18, h, sin(i * 2.4) * 0.18],
              by: 0.2,
              rate: 0.75 + (i % 4) * 0.12,
              rise: 0.8 + (i % 3) * 0.3,
            },
            () =>
              m.part(
                'cream2',
                (t) =>
                  ball(
                    t,
                    cos(i * 2.4) * (0.2 + (i % 3) * 0.12),
                    h + 0.05,
                    sin(i * 2.4) * (0.2 + (i % 3) * 0.12),
                    0.13,
                    1,
                    7,
                    4,
                  ),
                { casts: false },
              ),
          );
      },
    );
    // A handkerchief, out of a box, at the ready.
    m.at({ at: [r + 0.42, 0, -0.35], deg: 18 }, () => {
      m.part('pool', (t) => soft(t, -0.2, 0.2, 0, 0.18, -0.14, 0.14, 0.03), { gloss: 0.5 });
      m.part(
        'paper',
        (t) => {
          facing(
            t,
            [v(-0.1, 0.17, 0), v(0.1, 0.17, 0), v(0.16, 0.42, 0.03), v(-0.06, 0.38, -0.02)],
            [0, 0, -1],
          );
          facing(
            t,
            [v(-0.05, 0.17, 0.04), v(0.07, 0.17, 0.04), v(0.02, 0.46, 0.07), v(-0.14, 0.36, 0.06)],
            [0, 0, -1],
          );
        },
        flat,
      );
    });
  },
});

/** Pipes that hiccup: something fat goes along inside, and everybody waits for it. */
export const pipes = piece({
  id: 'in_i103_2_pipes',
  name: 'Pipes with hiccups',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 6, 2, 10, 0.1), skin: skin('verdigris') },
  build(o, m) {
    const a = o.w / 2;
    const ways = [
      [0.62, 'verdigris'],
      [0, 'sunflower'],
    ] as const;
    m.part(
      'gold',
      (t) => {
        for (const [y] of ways)
          for (let i = 0; i < 4; i++) {
            const x = -a + 0.5 + (i * (o.w - 1)) / 3;
            soft(t, x - 0.06, x + 0.06, y - 0.17, y + 0.17, -0.4, 0, 0.03);
          }
      },
      shiny,
    );
    ways.forEach(([y, c], k) => {
      m.part(
        k ? c : o.skin,
        (t) => {
          pipe(t, [v(-a, y, -0.24), v(a, y, -0.24)], 0.1, 12);
          for (const s of [-1, 1])
            pipe(
              t,
              bend(
                [s * a, y, -0.24],
                [s * (a + 0.3), y, -0.24],
                [s * (a + 0.3), y + (s > 0 ? -0.5 : 0.5), -0.24],
                4,
              ),
              0.1,
              10,
            );
        },
        shiny,
      );
      m.toy(
        {
          name: 'pipe with hiccups',
          kind: 'once',
          secs: 3,
          sound: 'boing',
          note: k * 5,
          says: [
            ['Hic.', 'Hold your breath and count to ten.'],
            ['HIC. Pardon.', 'Somebody jump out and say boo.'],
          ][k],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5 }, () =>
            m.move({ k: 'ride', way: [(k ? -1 : 1) * (o.w - 0.3), 0, 0], every: 1.5, phase: 0 }, () =>
              m.part(
                k ? c : o.skin,
                (t) => ball(t, (k ? 1 : -1) * (a - 0.15), y, -0.24, 0.24, 0.92, 14, 8),
                shiny,
              ),
            ),
          );
        },
      );
    });
  },
});

/** Foam, to the ankle, and who has moved in. */
export const foam = piece({
  id: 'in_i103_2_foam',
  name: 'Foam',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 5, 2, 8, 0.1), d: size('Depth', 2.6, 1, 6, 0.1) },
  build(o, m) {
    m.part(
      'cream2',
      (t) => {
        const n = 34;
        for (let i = 0; i < n; i++) {
          const a = i * 2.39996;
          const k = Math.sqrt((i + 0.5) / n);
          const r = 0.52 - k * 0.2 + ((i * 7) % 5) * 0.03;
          dome(
            t,
            cos(a) * k * (o.w / 2 - 0.2),
            0,
            sin(a) * k * (o.d / 2 - 0.2),
            r,
            0.1 + ((i * 3) % 4) * 0.045 + (1 - k) * 0.08,
            10,
            3,
          );
        }
      },
      { gloss: 0.35 },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 16; i++) {
          const a = i * 2.39996 + 1;
          const k = Math.sqrt((i + 0.5) / 16) * 1.02;
          ball(t, cos(a) * k * (o.w / 2), 0.1, sin(a) * k * (o.d / 2), 0.07 + (i % 3) * 0.03, 1, 7, 4);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'duck',
        kind: 'once',
        secs: 3,
        sound: 'quack',
        says: ['Quack? (It’s not a pond. It’s nicer.)', 'She came for the weekend.', 'Hic. Quack. Hic.'],
      },
      () =>
        m.move({ k: 'bob', way: [0.5, 0, 0.12], every: 3 }, () =>
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.7 }, () =>
            m.at({ at: [0.55, 0.2, -0.1], deg: -30, scale: 1.5 }, () => {
              m.part(
                'lemon',
                (t) => {
                  ball(t, 0, 0.12, 0.02, 0.18, 0.75, 12, 7);
                  ball(t, 0, 0.33, -0.1, 0.115, 1, 11, 7);
                  pipe(t, [v(0, 0.17, 0.14), v(0, 0.27, 0.25)], [0.07, 0.015], 6);
                },
                shiny,
              );
              m.part(
                'marigold',
                (t) => {
                  soft(t, -0.055, 0.055, 0.285, 0.325, -0.28, -0.18, 0.018);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.055, 0.365, -0.193, 0.018, 1.1, 6, 4);
                },
                shiny,
              );
              m.part(
                'cream2',
                (t) => {
                  dome(t, 0, 0.42, -0.1, 0.1, 0.12, 9, 3);
                  ball(t, 0.03, 0.55, -0.1, 0.045, 1, 7, 4);
                },
                { gloss: 0.4 },
              );
            }),
          ),
        ),
    );
  },
});

/** The end of the straw, and the end of the day's work, at the other end of it. */
export const straw = piece({
  id: 'in_i103_2_straw',
  name: 'Very long straw',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato'), h: size('How high it goes', 3, 1.5, 4, 0.1) },
  build(o, m) {
    // A deckchair, somebody in it, and the straw that goes back to the dome.
    m.part('oak', (t) => {
      for (const s of [-1, 1]) {
        pipe(t, [v(s * 0.36, 0, 0.5), v(s * 0.36, 0.62, -0.42)], 0.03, 6);
        pipe(t, [v(s * 0.36, 0, -0.42), v(s * 0.36, 1.25, 0.55)], 0.03, 6);
      }
    });
    for (const odd of [0, 1])
      m.part(
        odd ? 'snow' : 'leaf',
        (t) => {
          for (let i = odd; i < 6; i += 2) {
            const x = -0.33 + i * 0.11;
            for (const [a, b] of [
              [v(0, 0.6, -0.4), v(0, 0.36, 0)],
              [v(0, 0.36, 0), v(0, 1.22, 0.54)],
            ] as const)
              facing(
                t,
                [v(x, a[1], a[2]), v(x + 0.11, a[1], a[2]), v(x + 0.11, b[1], b[2]), v(x, b[1], b[2])],
                [0, 1, -0.4],
              );
          }
        },
        { gloss: 0.05, casts: false },
      );
    m.toy(
      {
        name: 'taster',
        kind: 'once',
        secs: 3,
        sound: 'glug',
        says: [
          '“Slllllurp. Not ready. Slllurp. Not ready.”',
          'Eight hours a day. Somebody has to.',
          '“It’s missing something. Me. I’m missing it. Come back.”',
        ],
      },
      () => {
        m.at({ at: [0, 0.0, 0.16], lean: 26 }, () =>
          m.at({ at: [0, -0.02, 0] }, () => {
            someone(m, folk(5, 'none', 70), { armL: [-30, 6], armR: [-30, -6], head: [-8, 0] }, [
              'legL',
              'legR',
            ]);
          }),
        );
        m.part(
          '#54606e',
          (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                [v(s * 0.1, 0.46, 0.05), v(s * 0.11, 0.62, -0.32), v(s * 0.12, 0.18, -0.6)],
                [0.09, 0.085, 0.07],
                7,
              );
          },
          { gloss: 0.2 },
        );
        m.part(
          'sunflower',
          (t) => {
            for (const s of [-1, 1])
              soft(t, s * 0.12 - 0.07, s * 0.12 + 0.07, 0.04, 0.16, -0.78, -0.54, 0.035);
          },
          { gloss: 0.4 },
        );
        const way = [
          v(0, 1.02, 0.16),
          v(0, 1.0, -0.5),
          ...bend([0, 1.0, -0.55], [0.1, 1.05, -1.3], [0.5, 1.9, -1.0], 4),
          ...bend([0.6, 2.2, -0.8], [0.9, o.h + 0.5, 1], [0.92, 2.25, 3], 6),
        ];
        for (let i = 0; i + 1 < way.length; i++)
          m.part(i % 2 ? 'snow' : o.skin, (t) => pipe(t, [way[i]!, way[i + 1]!], 0.055, 8), shiny);
        for (let i = 0; i < 3; i++)
          m.move({ k: 'flicker', at: way[2]!, by: 0, rate: 0.8 + i * 0.2, rise: 0.3 }, () =>
            m.part('honey', (t) => ball(t, 0.05 * (i - 1), 1.12, -0.7, 0.045, 1, 6, 4), lit),
          );
      },
    );
    m.solid(-0.4, 0.4, -0.7, 0.6, 1.2);
    m.place([1.05, 0, -0.35], 'rest', 'stand', 60);
  },
});

/** Mugs, with heads on. One of the heads is a cat's idea of a joke: it has ears. */
export const line = piece({
  id: 'in_i103_2_belt',
  name: 'Mugs, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 4, 2, 8, 0.1), skin: skin('one') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 6,
        slow: 14,
        skin: o.skin,
        sound: 'chime',
        says: [
          'Ginger beer. Bottoms up. Not yours, the mug’s.',
          'It tickles. That’s how you know it’s working.',
        ],
      },
      (i) => {
        m.part('honey', (t) => drum(t, 0, 0, 0, 0.32, 0.14, 14, 0.015), { gloss: 1 });
        m.part(
          'gold',
          (t) => {
            hoop(t, 0, 0.05, 0, 0.14, 0.016, 14, 4);
            pipe(t, bend([-0.13, 0.27, 0], [-0.33, 0.2, 0], [-0.13, 0.07, 0], 6), 0.026, 6);
          },
          shiny,
        );
        m.part(
          'cream2',
          (t) => {
            dome(t, 0, 0.31, 0, 0.165, 0.13, 12, 3);
            ball(t, 0.09, 0.36, -0.05, 0.065, 1, 7, 4);
            if (i === 2) for (const s of [-1, 1]) lathe(t, [p(0.045, 0.42), p(0, 0.53)], 6, s * 0.08, 0);
          },
          { gloss: 0.4 },
        );
        if (i === 2)
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.05, 0.39, -0.145, 0.016, 1.2, 5, 3);
            },
            shiny,
          );
      },
    );
    m.place([0.2, 0, 0.8], 'work', 'work', 0);
  },
});
/** Whose boat is a barrel lid. */
export const sailor = piece({
  id: 'in_i103_2_sailor',
  name: 'Mouse on a barrel lid',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1.3, 0.6, 2, 0.1) },
  build(o, m) {
    m.move({ k: 'bob', way: [0.12, 0.05, 0], every: 3.4 }, () =>
      m.at({ at: [0, 0.16, 0], scale: o.s }, () => {
        m.part('oak', (t) => drum(t, 0, 0, 0, 0.08, 0.3, 14, 0.02), { gloss: 0.4 });
        m.part('birch', (t) => pipe(t, [v(0.12, 0.08, 0.08), v(0.12, 0.85, 0.08)], 0.016, 5));
        m.part(
          'tomato',
          (t) => {
            facing(t, [v(0.12, 0.8, 0.08), v(0.12, 0.3, 0.08), v(-0.28, 0.36, 0.12)], [0, 0, -1]);
            facing(t, [v(0.12, 0.8, 0.09), v(0.12, 0.3, 0.09), v(-0.28, 0.36, 0.13)], [0, 0, 1]);
          },
          flat,
        );
        m.at({ at: [-0.06, 0.08, -0.06], scale: 0.8 }, () => mouse(m, 'mist', 'cap'));
      }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I103-2',
  name: 'Ginger beer brewery',
  w: 12.6,
  d: 7.8,
  h: 4,
  floor: 'tiles',
  paper: 'half',
  paint: { floor: 'sage', floor2: 'pistachio', wall2: 'pine', wood: 'oak' },
  says: [
    'Hic.',
    'It’s only ginger beer. Hic. It’s only GINGER.',
    'Mind the foam. There’s a duck in it.',
    'Bless you! Not you. The barrel.',
    'We asked for a brewer with experience. He’s had nine lives of it.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.4, w: 1.9, h: 2.6, c: 'leaf' },
    { kind: 'window', wall: 'back', along: 4.2, w: 2.2, h: 1.7, up: 1.1, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.4, w: 1.8, h: 1.8, up: 1.2, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4.6, w: 1.8, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -3.4, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i103_2_still', at: [4.4, 0, 2.05], o: { r: 1.4, neck: 2.6 } },
    { p: 'in_i103_2_still', at: [0.95, 0, 2.55], o: { r: 1.05, neck: 1.6 } },
    { p: 'in_i103_2_brewer', at: [-2.0, 0, 1.35], deg: 8 },
    { p: 'in_i103_2_pipes', wall: ['back', 2.6, 2.7], o: { w: 5 } },
    { p: 'in_i103_2_foam', at: [-3.6, 0, -1.3], o: { w: 5, d: 3 } },
    { p: 'in_i103_2_sailor', at: [-4.9, 0, -0.6], deg: 14 },
    { p: 'in_i103_2_sneezer', at: [-4.95, 0, 1.9], deg: 12, o: { r: 0.68 } },
    { p: 'in_i103_2_straw', at: [4.6, 0, -1.7], deg: -22, o: { h: 3 } },
    { p: 'in_i103_2_belt', at: [0.2, 0, -0.9], deg: 6, o: { w: 3.8 } },
    { p: 'in_w1_lunch', at: [2.7, 0, -2.6], deg: -30, o: { in: 'fish', skin: 'pool', flask: false, s: 1.5 } },
    { p: 'in_w1_lamp', at: [3.9, 0, -0.9], o: { drop: 0.8, skin: 'two' } },
    { p: 'in_w1_lamp', at: [0.1, 0, -0.4], o: { drop: 0.8, skin: 'two' } },
    { p: 'in_w1_lamp', at: [-3.9, 0, -0.6], o: { drop: 0.8, skin: 'two' } },
    { p: 'in_doormat', at: [1.4, 0, -3.5], o: { w: 1.5 } },
  ],
};
export default room;

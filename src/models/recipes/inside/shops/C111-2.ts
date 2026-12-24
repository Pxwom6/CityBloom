import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  box,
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
import { appears, blot, flat, patch, shiny, squiggle, TAU } from './_highstreet';

/** Under the long roof: where you come in wet, sit round the fire, and go home when your socks do. */

/** The fire, in the middle of the floor, with a hat on. Bring your own crumpet. */
export const hearth = piece({
  id: 'in_c111_2_hearth',
  name: 'Fire in the middle',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.95, 0.6, 1.6, 0.05), skin: skin('stone'), hood: skin('crust', 'Hood') },
  build(o, m) {
    const { r } = o;
    m.part(
      o.skin,
      (t) => {
        for (let ring = 0; ring < 2; ring++)
          for (let i = 0; i < 12; i++) {
            const a = ((i + ring * 0.5) / 12) * TAU;
            ball(t, cos(a) * r * 0.86, 0.12 + ring * 0.2, sin(a) * r * 0.86, r * 0.23, 0.62, 7, 4);
          }
      },
      { gloss: 0.1 },
    );
    m.part('cocoa', (t) => drum(t, 0, 0, 0, 0.16, r * 0.8, 18, 0), flat);
    m.part(
      'walnut',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU + 0.3;
          pipe(
            t,
            [v(cos(a) * r * 0.6, 0.2, sin(a) * r * 0.6), v(cos(a) * 0.05, 0.52, sin(a) * 0.05)],
            0.075,
            7,
          );
        }
      },
      { gloss: 0.1 },
    );
    const up = m.high;
    m.part(
      o.hood,
      (t) => {
        lathe(
          t,
          [p(r * 0.92, 1.75), p(r * 0.94, 1.83), p(r * 0.55, 2.15), p(r * 0.24, 2.5), p(r * 0.2, up)],
          18,
        );
      },
      { gloss: 0.8, casts: false },
    );
    m.part(
      `${o.hood}-`,
      (t) => {
        hoop(t, 0, 1.79, 0, r * 0.93, 0.035, 20, 5);
        hoop(t, 0, 2.5, 0, r * 0.24, 0.03, 14, 4);
      },
      { gloss: 0.8, casts: false },
    );
    m.toy(
      {
        name: 'fire',
        on: true,
        sound: 'fire',
        says: [
          'One more log? It’s always one more log.',
          'Everyone looks at it. Nobody can say why.',
          'It was lit in the spring. Of some year.',
        ],
      },
      () => {
        const flames = [
          ['tomato', 0.34, 0.95],
          ['marigold', 0.26, 0.8],
          ['sunflower', 0.17, 0.6],
        ] as const;
        flames.forEach(([c, w, h], k) => {
          for (let i = 0; i < 4 - k; i++) {
            const a = (i / (4 - k)) * TAU + k;
            const [x, z] = [cos(a) * (0.26 - k * 0.06) * r, sin(a) * (0.26 - k * 0.06) * r];
            m.move({ k: 'flicker', at: [x, 0.3, z], by: 0.22, rate: 2 + i * 0.7 + k }, () =>
              m.part(
                c,
                (t) =>
                  lathe(
                    t,
                    [
                      p(0.02, 0.28),
                      p(w * r * 0.62, 0.42),
                      p(w * r * 0.5, 0.42 + h * 0.4),
                      p(w * r * 0.16, 0.42 + h * 0.75),
                      p(0, 0.42 + h),
                    ],
                    8,
                    x,
                    z,
                  ),
                { glow: 1, casts: false },
              ),
            );
          }
        });
        for (let i = 0; i < 4; i++)
          m.move(
            {
              k: 'ride',
              way: [cos(i * 2) * 0.3, 1.2, sin(i * 2) * 0.3],
              every: 1.6 + i * 0.3,
              phase: i * 0.27,
            },
            () =>
              appears(m, [0, 0.7, 0], () =>
                m.part('sunflower', (t) => ball(t, cos(i * 2) * 0.1, 0.7, sin(i * 2) * 0.1, 0.022, 1, 5, 3), {
                  glow: 1.4,
                  casts: false,
                }),
              ),
          );
        m.lamp([0, 1.15, 0], 'marigold', 2.4, 7);
      },
    );
    m.solidRound(0, 0, r, 0.6);
  },
});

/** A long fork, with whatever is on the end of it. */
export const fork = piece({
  id: 'in_c111_2_fork',
  name: 'Toasting fork',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'none',
  params: { of: count('On it', 0, 0, 3), l: size('Length', 1.15, 0.6, 2, 0.05) },
  build(o, m) {
    const at = [0, 0.95, -o.l] as const;
    m.part('birch', (t) => pipe(t, [v(0, 0.7, 0.1), v(0, 0.76, -0.25)], 0.032, 6), { gloss: 0.4 });
    m.part(
      'iron',
      (t) => {
        pipe(t, [v(0, 0.76, -0.2), v(at[0], at[1], at[2])], 0.014, 5);
        for (const s of [-1, 1])
          pipe(
            t,
            [
              v(0, at[1] - 0.02, at[2] + 0.06),
              v(s * 0.06, at[1], at[2] + 0.02),
              v(s * 0.06, at[1] + 0.03, at[2] - 0.14),
            ],
            0.01,
            4,
          );
      },
      shiny,
    );
    const says = [
      ['That’s done. No, a bit more. No. Oh.', 'Butter’s over there. So is everybody.'],
      ['It’s black. I like it black. I like it black now.', 'The other side’s perfect.'],
      ['Golden. Nobody move.', 'You hold it. My arm’s asleep. The dog’s on it.'],
      ['It’s a sock. It’s nearly dry.', 'Medium rare.'],
    ];
    m.toy(
      {
        name: ['crumpet', 'burnt toast', 'marshmallow', 'sock on a fork'][o.of]!,
        kind: 'once',
        secs: 1.6,
        sound: 'sizzle',
        says: says[o.of]!,
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [at[0], at[1] + 0.03, at[2]], by: 0.7, every: 0.8 }, () =>
          m.at({ at: [at[0], at[1] + 0.03, at[2] - 0.08] }, () => {
            if (o.of === 0) {
              m.at({ lean: 80 }, () => {
                m.part('crust', (t) => drum(t, 0, 0, -0.035, 0.035, 0.15, 14, 0.015), { gloss: 0.1 });
                m.part(
                  'butter',
                  (t) => {
                    drum(t, 0, 0, 0.034, 0.045, 0.125, 14, 0);
                  },
                  { gloss: 0.6 },
                );
              });
            } else if (o.of === 1) {
              m.part('ink', (t) => soft(t, -0.16, 0.16, -0.16, 0.16, -0.03, 0.03, 0.03), { gloss: 0 });
            } else if (o.of === 2) {
              m.part('icing', (t) => drum(t, 0, 0, -0.1, 0.1, 0.11, 12, 0.04), { gloss: 0.2 });
              m.part('waffle', (t) => drum(t, 0, 0, 0.07, 0.115, 0.085, 12, 0.02), { gloss: 0.2 });
            } else {
              m.part(
                'tomato',
                (t) => pipe(t, [v(0, 0.12, 0), v(0, -0.12, 0), v(0, -0.17, -0.14)], [0.075, 0.075, 0.06], 8),
                { gloss: 0 },
              );
              m.part(
                'snow',
                (t) => {
                  drum(t, 0, 0, 0.02, 0.07, 0.08, 10, 0);
                  drum(t, 0, 0, 0.11, 0.17, 0.085, 10, 0.01);
                },
                { gloss: 0 },
              );
            }
          }),
        ),
    );
  },
});

/** That's not the rug. */
export const sheepdog = piece({
  id: 'in_c111_2_sheepdog',
  name: 'Sheepdog, or rug',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05), a: skin('snow'), b: skin('slate', 'And') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.toy(
        {
          name: 'sheepdog',
          kind: 'once',
          secs: 2.4,
          sound: 'woof',
          says: [
            'That’s not the rug.',
            'We had a rug. We don’t know where he put it.',
            'Three people have wiped their feet on him. He gave them a paw.',
          ],
        },
        () => {
          const wool = (c: string, list: readonly (readonly [number, number, number, number])[]) =>
            m.part(
              c,
              (t) => {
                for (const [x, y, z, r] of list) ball(t, x, y, z, r, 0.75, 9, 5);
              },
              { gloss: 0 },
            );
          m.move(
            { k: 'bob', way: [0, 0.03, 0], every: 1.8 },
            () => {
              wool(o.b, [
                [0.55, 0.16, 0, 0.29],
                [0.32, 0.2, 0.1, 0.27],
                [0.36, 0.17, -0.14, 0.26],
                [0.74, 0.12, -0.18, 0.2],
                [0.76, 0.12, 0.17, 0.2],
              ]);
              wool(o.a, [
                [0.08, 0.19, 0.02, 0.3],
                [-0.16, 0.18, 0.12, 0.27],
                [-0.18, 0.18, -0.12, 0.27],
                [0.14, 0.1, -0.3, 0.17],
                [-0.2, 0.09, -0.36, 0.15],
                [-0.36, 0.1, 0.3, 0.15],
                [0.92, 0.08, -0.32, 0.13],
              ]);
            },
            false,
          );
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0.86, 0.14, 0.1], by: 0.5, every: 0.35 }, () =>
            wool(o.b, [
              [1.02, 0.16, 0.16, 0.13],
              [1.16, 0.18, 0.2, 0.11],
            ]),
          );
          m.move({ k: 'open', way: [-0.03, 0.14, 0], time: 0.3 }, () => {
            wool(o.a, [
              [-0.58, 0.2, 0, 0.23],
              [-0.62, 0.36, 0.0, 0.15],
              [-0.74, 0.16, -0.02, 0.16],
            ]);
            wool(o.b, [
              [-0.5, 0.2, 0.22, 0.12],
              [-0.5, 0.2, -0.22, 0.12],
              [-0.52, 0.09, 0.26, 0.1],
              [-0.52, 0.09, -0.26, 0.1],
            ]);
            m.part('ink', (t) => ball(t, -0.9, 0.2, -0.02, 0.05, 0.85, 8, 5), shiny);
            m.part('tomato', (t) => soft(t, -0.92, -0.82, 0.05, 0.075, -0.07, 0.03, 0.01), { gloss: 0.6 });
          });
        },
      );
    });
  },
});

/** Coats on their pegs, and what's coming off them. */
export const coats = piece({
  id: 'in_c111_2_coats',
  name: 'Wet coats',
  shelf: 'storage',
  zero: 'wall',
  params: { n: count('Coats', 5, 2, 9), gap: size('Apart', 0.52, 0.4, 0.8, 0.02) },
  build(o, m) {
    const w = o.n * o.gap;
    const y = 1.75;
    m.part('pine', (t) => soft(t, -w / 2 - 0.1, w / 2 + 0.1, y - 0.08, y + 0.08, -0.05, 0, 0.02), {
      gloss: 0.4,
    });
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < o.n; i++)
          pipe(
            t,
            [v((i - (o.n - 1) / 2) * o.gap, y, -0.04), v((i - (o.n - 1) / 2) * o.gap, y + 0.03, -0.15)],
            0.022,
            5,
          );
      },
      shiny,
    );
    const cs = ['sunflower', 'tomato', 'teal', 'navy', 'sunflower', 'leaf', 'plum'];
    m.toy(
      {
        name: 'wet coats',
        kind: 'once',
        secs: 2.6,
        sound: 'splash',
        says: [
          'It isn’t raining. That’s just how we hang them.',
          'Mine’s the wet one.',
          'Give it a shake. Not near the — thank you.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = (i - (o.n - 1) / 2) * o.gap;
          const k = i % 3 === 2 ? 0.7 : 1;
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [x, y, -0.12], by: i % 2 ? 0.14 : -0.14, every: 0.5 },
            () => {
              m.part(
                cs[i % 7]!,
                (t) => {
                  lathe(
                    t,
                    [
                      p(0.23 * k, y - 1.05 * k),
                      p(0.17 * k, y - 0.4 * k),
                      p(0.12 * k, y - 0.12),
                      p(0.04, y - 0.02),
                    ],
                    9,
                    x,
                    -0.17,
                  );
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      [v(x + s * 0.1 * k, y - 0.17, -0.18), v(x + s * 0.2 * k, y - 0.62 * k, -0.22)],
                      [0.07 * k, 0.06 * k],
                      7,
                    );
                  ball(t, x, y - 0.16, -0.27, 0.1 * k, 0.9, 8, 5);
                },
                { gloss: 0.9 },
              );
              m.part(
                'ink',
                (t) => {
                  for (let b = 0; b < 3; b++)
                    ball(t, x, y - (0.36 + b * 0.18) * k, -0.17 - (0.16 + b * 0.02) * k, 0.016, 1, 5, 3);
                },
                shiny,
              );
            },
          );
          m.move(
            { k: 'ride', way: [0, -(y - 1.05 * k), 0], every: 1.1 + (i % 3) * 0.35, phase: (i * 0.37) % 1 },
            () =>
              m.part('pool', (t) => ball(t, x + 0.08, y - 1.05 * k, -0.24, 0.024, 1.5, 6, 4), {
                ...shiny,
                casts: false,
              }),
            false,
          );
        }
        m.part(
          'pool',
          (t) => {
            for (let i = 0; i < o.n; i++)
              patch(
                t,
                blot(0.17 + (i % 3) * 0.05, (i - (o.n - 1) / 2) * o.gap + 0.08, -0.26, i, 12, 0.7),
                0.008 + i * 0.0005,
              );
          },
          { gloss: 1, casts: false },
        );
      },
    );
  },
});

/** Everybody's boots. Everybody's. */
export const boots = piece({
  id: 'in_c111_2_boots',
  name: 'Boots of all sizes',
  shelf: 'storage',
  zero: 'back',
  params: { w: size('Width', 2.6, 1, 5, 0.1) },
  build(o, m) {
    const boot = (x: number, z: number, s: number, c: string) =>
      m.at({ at: [x, 0.03, z], scale: s, deg: x * 9 }, () => {
        m.part(
          c,
          (t) => {
            pipe(t, [v(0, 0.42, 0.02), v(0, 0.1, 0.02)], [0.085, 0.075], 9);
            ball(t, 0, 0.07, -0.07, 0.09, 0.75, 9, 5);
          },
          { gloss: 0.9 },
        );
        m.part(
          'ink',
          (t) => {
            drum(t, 0, 0.02, 0.4, 0.43, 0.09, 9, 0.01);
            soft(t, -0.08, 0.08, 0, 0.03, -0.16, 0.1, 0.012);
          },
          { gloss: 0.4 },
        );
      });
    m.part('ink', (t) => soft(t, -o.w / 2, o.w / 2, 0, 0.03, -0.52, -0.04, 0.01), { gloss: 0.1 });
    const row: [number, string][] = [
      [1, 'leaf'],
      [1, 'leaf'],
      [0.7, 'tomato'],
      [0.7, 'tomato'],
      [2.1, 'navy'],
      [2.1, 'navy'],
      [0.4, 'sunflower'],
      [0.4, 'sunflower'],
      [0.55, 'snow'],
      [0.55, 'snow'],
      [0.55, 'snow'],
      [0.55, 'snow'],
    ];
    let x = o.w / 2 - 0.16;
    for (const [s, c] of row) {
      if (x < -o.w / 2 + 0.08) break;
      const each = 0.13 + s * 0.12;
      boot(x - (each - 0.16) / 2, -0.24, s, c);
      x -= each;
    }
    m.toy(
      {
        name: 'boots',
        kind: 'once',
        secs: 1.6,
        sound: 'squeak',
        says: [
          'The big ones? We’ve never seen who they belong to.',
          'The four small white ones are the sheep’s.',
          'Squelch.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.4 }, () => boot(-o.w / 2 + 0.16, -0.24, 0.55, 'snow')),
    );
  },
});

/** The walk, on the wall, with the lake somebody made at breakfast. */
export const map = piece({
  id: 'in_c111_2_map',
  name: 'Map with a tea lake',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 1.9, 1, 3, 0.1), h: size('Height', 1.25, 0.7, 2, 0.05) },
  build(o, m) {
    const { w, h } = o;
    m.part('pine', (t) => soft(t, -w / 2 - 0.06, w / 2 + 0.06, -h / 2 - 0.06, h / 2 + 0.06, -0.04, 0, 0.02), {
      gloss: 0.4,
    });
    m.part('butter', (t) => box(t, -w / 2, w / 2, -h / 2, h / 2, -0.05, -0.03), flat);
    const at = (r: number, x: number, y: number, seed: number, sy = 1) => blot(r, x, y, seed, 16, sy);
    m.part('lettuce', (t) => board(t, at(h * 0.42, w * 0.2, 0.02, 2, 0.9), -0.054, 0.004), flat);
    m.part(
      'leaf',
      (t) => {
        board(t, at(h * 0.27, w * 0.22, 0.05, 5), -0.058, 0.004);
        board(t, at(h * 0.17, -w * 0.33, h * 0.24, 1), -0.058, 0.004);
      },
      flat,
    );
    m.part('crust', (t) => board(t, at(h * 0.13, w * 0.24, 0.07, 7), -0.062, 0.004), flat);
    m.part('snow', (t) => board(t, at(h * 0.05, w * 0.25, 0.08, 3), -0.066, 0.004), flat);
    m.part(
      'pool',
      (t) =>
        pipe(
          t,
          [
            v(w * 0.5, -h * 0.32, -0.056),
            v(w * 0.25, -h * 0.38, -0.056),
            v(0, -h * 0.28, -0.056),
            v(-w * 0.2, -h * 0.4, -0.056),
            v(-w * 0.36, -h * 0.5, -0.056),
          ],
          0.022,
          4,
        ),
      flat,
    );
    // The lake: tea.
    m.part('waffle', (t) => board(t, round(20, h * 0.15, -w * 0.2, -h * 0.03), -0.058, 0.004), {
      ...flat,
      gloss: 0.5,
    });
    m.part(
      'walnut',
      (t) => {
        const q = round(22, h * 0.155, -w * 0.2, -h * 0.03).map(([x, y]) => v(x, y, -0.06));
        pipe(t, [...q, q[0]!], 0.012, 4);
        board(t, round(7, 0.02, -w * 0.05, -h * 0.17), -0.06, 0.005);
        board(t, round(7, 0.014, -w * 0.02, -h * 0.2), -0.06, 0.005);
      },
      flat,
    );
    m.part(
      'tomato',
      (t) => {
        const way = [
          [w * 0.4, -h * 0.2],
          [w * 0.3, -h * 0.12],
          [w * 0.1, -h * 0.2],
          [-w * 0.02, -h * 0.02],
          [-w * 0.1, h * 0.2],
          [-w * 0.24, h * 0.28],
          [-w * 0.36, h * 0.14],
          [-w * 0.33, -h * 0.05],
        ] as const;
        for (const [x, y] of way) box(t, x - 0.035, x + 0.035, y - 0.011, y + 0.011, -0.07, -0.05);
        squiggle(t, w * 0.3, w * 0.45, h * 0.4, -0.055, 0.02, 1);
      },
      flat,
    );
    m.toy(
      {
        name: 'map',
        kind: 'once',
        secs: 2.4,
        sound: 'pop',
        says: [
          'That’s not a lake. That’s tea.',
          'We walked there all the same. It was lovely. It was a field.',
          'You are here. You’d think so, wouldn’t you.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [w * 0.42, -h * 0.18, 0], every: 2.4 }, () => {
          m.part('tomato', (t) => ball(t, -w * 0.2, 0.0, -0.13, 0.055, 1, 9, 6), shiny);
          m.part(
            'chrome',
            (t) => pipe(t, [v(-w * 0.2, 0, -0.12), v(-w * 0.2, -h * 0.03, -0.055)], 0.008, 4),
            shiny,
          );
        }),
    );
  },
});

/** A settle with a back as high as a horse, to keep the draught and the relatives off. */
export const settle = piece({
  id: 'in_c111_2_settle',
  name: 'High-backed settle',
  shelf: 'seats',
  zero: 'middle',
  params: {
    w: size('Width', 1.6, 1, 2.6, 0.1),
    h: size('Back', 1.35, 0.8, 2, 0.05),
    skin: skin('pine'),
    seat: skin('red', 'Cushion'),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        soft(t, -x, x, 0, 0.38, -0.24, 0.24, 0.02, true);
        const top = Array.from({ length: 9 }, (_, i) =>
          p(cos((i / 8) * 3.14159) * x, o.h - 0.2 + sin((i / 8) * 3.14159) * 0.2),
        );
        board(t, [p(-x, 0), p(x, 0), ...top], 0.2, 0.06, 0.01);
        for (const s of [-1, 1]) {
          soft(t, s * x - 0.035, s * x + 0.035, 0, 0.64, -0.26, 0.24, 0.02);
          soft(t, s * x - 0.035, s * x + 0.035, 0.6, o.h - 0.22, 0.02, 0.24, 0.02);
        }
      },
      { gloss: 0.35 },
    );
    m.part(o.seat, (t) => soft(t, -x + 0.05, x - 0.05, 0.38, 0.47, -0.25, 0.17, 0.035), { gloss: 0.05 });
    m.part(
      'butter',
      (t) => {
        for (let i = 0; i < Math.floor(o.w / 0.2); i++)
          box(t, -x + 0.12 + i * 0.2, -x + 0.16 + i * 0.2, 0.39, 0.474, -0.253, 0.16);
      },
      flat,
    );
    for (const s of [-1, 1]) m.place([s * x * 0.45, 0.46, -0.03], 'eat', 'sit');
  },
});

/** Everything needed for one afternoon. And who climbed in while it was being packed. */
export const rucksack = piece({
  id: 'in_c111_2_rucksack',
  name: 'Very full rucksack',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.1, 0.6, 2, 0.1), skin: skin('leaf') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        o.skin,
        (t) => {
          soft(t, -0.32, 0.32, 0, 0.82, -0.2, 0.22, 0.14);
          for (const s of [-1, 1]) soft(t, s * 0.36 - 0.1, s * 0.36 + 0.1, 0.06, 0.42, -0.14, 0.16, 0.07);
        },
        { gloss: 0.1 },
      );
      m.part(
        'waffle',
        (t) => {
          for (const s of [-1, 1]) box(t, s * 0.16 - 0.03, s * 0.16 + 0.03, 0.05, 0.84, -0.215, 0.23);
          soft(t, -0.22, 0.22, 0.1, 0.36, -0.27, -0.16, 0.05);
        },
        { gloss: 0.4 },
      );
      m.at({ at: [0, 0.04, 0.3], tip: 90 }, () => {
        m.part('tomato', (t) => drum(t, 0, 0, -0.4, 0.4, 0.13, 12, 0.03), { gloss: 0.1 });
        m.part('butter', (t) => {
          for (const s of [-1, 1]) drum(t, 0, 0, s * 0.22 - 0.025, s * 0.22 + 0.025, 0.137, 12, 0);
        });
      });
      m.part(
        'chrome',
        (t) => {
          lathe(t, [p(0, 0.46), p(0.11, 0.46), p(0.12, 0.6), p(0, 0.6)], 11, 0.52, 0);
          pipe(t, [v(-0.48, 0.5, 0), v(-0.5, 0.2, -0.02)], 0.014, 5);
          ball(t, -0.5, 0.16, -0.02, 0.07, 0.5, 9, 4);
        },
        shiny,
      );
      m.toy(
        {
          name: 'rucksack',
          kind: 'once',
          secs: 2.4,
          sound: 'meow',
          says: ['We carried him nine miles. He said nothing.', 'Rope, flask, sandwiches, cat. … Cat?'],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.2, 0], every: 1.2 }, () => {
            m.part(
              'ginger',
              (t) => {
                ball(t, 0, 0.86, -0.02, 0.17, 0.9, 11, 7);
                for (const s of [-1, 1])
                  pipe(t, [v(s * 0.1, 0.96, -0.02), v(s * 0.13, 1.09, -0.02)], [0.05, 0.008], 5);
              },
              { gloss: 0.1 },
            );
            m.part('snow', (t) => ball(t, 0, 0.81, -0.15, 0.06, 0.8, 8, 5), { gloss: 0.1 });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.065, 0.89, -0.165, 0.021, 1.2, 6, 4);
                ball(t, 0, 0.83, -0.21, 0.016, 0.8, 5, 3);
              },
              shiny,
            );
          });
          m.at({ at: [0, 0.8, 0.12] }, () =>
            m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0, 0.08], by: -0.5, time: 0.2 }, () =>
              m.part(o.skin, (t) => soft(t, -0.27, 0.27, 0.02, 0.1, -0.12, 0.12, 0.04), { gloss: 0.1 }),
            ),
          );
        },
      );
    });
  },
});

/** Beams' ends, all along under the roof, with a lantern on every other. */
export const beams = piece({
  id: 'in_c111_2_beams',
  name: 'Beams and lanterns',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 11, 3, 16, 0.1),
    n: count('Beams', 8, 2, 14),
    out: size('Reach out', 0.75, 0.3, 2, 0.05),
    skin: skin('pine'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -o.w / 2, o.w / 2, -0.42, -0.26, -0.1, 0, 0.02);
        for (let i = 0; i < o.n; i++) {
          const x = ((i + 0.5) / o.n - 0.5) * o.w;
          soft(t, x - 0.09, x + 0.09, -0.27, -0.07, -o.out, 0, 0.02);
          pipe(t, [v(x, -0.75, -0.04), v(x, -0.24, -o.out * 0.66)], 0.055, 5);
        }
      },
      { gloss: 0.3 },
    );
    m.toy(
      {
        name: 'lanterns',
        on: true,
        dusk: true,
        sound: 'click',
        says: ['We leave one lit for whoever the big boots belong to.'],
      },
      () => {
        for (let i = 0; i < o.n; i += 2) {
          const x = ((i + 0.5) / o.n - 0.5) * o.w;
          m.part(
            'ink',
            (t) => {
              pipe(t, [v(x, -0.27, -o.out + 0.08), v(x, -0.4, -o.out + 0.08)], 0.012, 4);
              drum(t, x, -o.out + 0.08, -0.45, -0.4, 0.09, 6, 0, 0.03);
              drum(t, x, -o.out + 0.08, -0.72, -0.69, 0.08, 6, 0);
            },
            { gloss: 0.5 },
          );
          m.part('butter', (t) => drum(t, x, -o.out + 0.08, -0.69, -0.45, 0.065, 6, 0), { glow: 1 });
          m.lamp([x, -0.75, -o.out - 0.15], 'marigold', 0.7, 3.6);
        }
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C111-2',
  name: 'Long-roofed terrace',
  w: 11.4,
  d: 6,
  h: 3.3,
  floor: 'flags',
  paper: 'half',
  paint: {
    floor: 'oat',
    floor2: 'peach',
    wall: 'rose',
    wall2: 'ivory',
    trim: 'cream',
    wood: 'pine',
    one: 'green',
    two: 'red',
    three: 'sunflower',
  },
  says: [
    'Sit down before you drip on somebody.',
    'Crumpet? You toast it yourself. That’s what you’re paying for.',
    'Lovely day for it. For in here.',
    'Boots off, please. Yes, all four.',
    'The view? You’re facing it. It’s lit.',
    'We close when the fire goes out. So we don’t.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 2.6, w: 1.4, h: 2.2, glass: true, c: 'sunflower' },
    { kind: 'window', wall: 'front', along: -1.4, w: 3.6, h: 1.2, up: 0.8, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 0, w: 1.6, h: 1.1, up: 1.0, bars: 'cross' },
    { kind: 'window', wall: 'back', along: -4.4, w: 1.1, h: 0.95, up: 1.45, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_c111_2_beams', wall: ['back', 0, 3.3], o: { w: 11.4, n: 9 } },
    {
      p: 'in_rug',
      at: [0.2, 0, -0.1],
      o: { w: 4.6, d: 3.8, round: true, kind: 'rings', a: 'green', b: 'butter' },
    },
    { p: 'in_c111_2_hearth', at: [0.2, 0, 0.1], o: { r: 0.9 } },
    { p: 'in_c111_2_fork', at: [1.65, 0, -0.75], deg: 58, o: { of: 0 } },
    { p: 'in_c111_2_fork', at: [-0.95, 0, -0.95], deg: 132, o: { of: 2 } },
    { p: 'in_c111_2_fork', at: [-1.5, 0, 0.35], deg: 260, o: { of: 3 } },
    { p: 'in_stool', at: [1.95, 0, -0.95], o: { h: 0.45, kind: 'wood' } },
    { p: 'in_stool', at: [-1.2, 0, -1.25], o: { h: 0.45, kind: 'wood' } },
    { p: 'in_armchair', at: [2.7, 0, 0.35], deg: 84, o: { skin: 'green', pillow: 'sunflower' } },
    { p: 'in_c111_2_sheepdog', at: [0.35, 0.02, -1.75], deg: -6 },
    // Along the back: come in wet, go out dry.
    { p: 'in_c111_2_coats', wall: ['back', 2.0], o: { n: 5, gap: 0.52 } },
    { p: 'in_c111_2_boots', wall: ['back', -2.0], o: { w: 2.2 } },
    { p: 'in_c111_2_map', wall: ['back', -2.0, 1.72], o: { w: 1.9 } },
    // Tables.
    { p: 'in_c111_2_settle', at: [4.35, 0, 2.55], o: { w: 1.8 } },
    {
      p: 'in_table',
      at: [4.35, 0, 1.75],
      o: { w: 1.4, d: 0.7, laid: 'tea', places: 2, cloth: true, skin: 'red' },
    },
    { p: 'in_c111_2_settle', at: [4.35, 0, -1.9], deg: 180, o: { w: 1.7, h: 0.95 } },
    {
      p: 'in_table',
      at: [4.35, 0, -1.1],
      o: { w: 1.4, d: 0.7, laid: 'cake', places: 2, cloth: true, skin: 'green' },
    },
    { p: 'in_till', at: [-3.9, 0, 1.35], deg: -28, o: { w: 2, skin: 'red', front: 'planks' } },
    { p: 'in_shelves', at: [-4.4, 0, 2.75], o: { w: 1.7, h: 1.3, n: 2, of: 'cups', skin: 'pine', big: 1.5 } },
    { p: 'in_c111_2_rucksack', at: [-3.3, 0, -1.7], deg: 20 },
  ],
};
export default room;

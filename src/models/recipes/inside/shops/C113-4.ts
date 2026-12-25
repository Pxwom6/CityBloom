import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, board, box, cos, drum, hoop, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import { appears, flat, shiny, TAU } from './_highstreet';

/** The organ music hall: half past the last number, dim and gold, with bats in for the evening. */

/** Eight pipes, eight notes, and a face in every one that sings its own. */
export const organ = piece({
  id: 'in_c113_4_organ',
  name: 'Organ to play',
  shelf: 'show',
  zero: 'back',
  params: {
    w: size('Width', 6, 4, 9, 0.1),
    h: size('Height', 4, 2.6, 5.4, 0.1),
    skin: skin('wine'),
    pipes: skin('gold', 'Pipes'),
  },
  build(o, m) {
    const x = o.w / 2;
    const base = 1.0;
    m.part(
      o.skin,
      (t) => {
        soft(t, -x, x, 0, base, -0.8, 0, 0.04, true);
        soft(t, -x - 0.06, x + 0.06, base - 0.06, base + 0.06, -0.86, 0, 0.03);
        for (const s of [-1, 1]) soft(t, s * x - 0.09, s * x + 0.09, base, o.h * 0.72, -0.5, 0, 0.03);
      },
      { gloss: 0.5 },
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) {
          ball(t, s * x, o.h * 0.72 + 0.12, -0.25, 0.15, 1, 10, 6);
          // Curls either side of the works.
          const q = Array.from({ length: 18 }, (_, i) => {
            const a = i * 0.55;
            const r = 0.4 - i * 0.021;
            return v(s * (x - 0.5) + cos(a) * r * s, 0.52 + sin(a) * r, -0.82);
          });
          pipe(t, q, 0.026, 5);
        }
        box(t, -x, x, base + 0.05, base + 0.08, -0.87, -0.6);
      },
      shiny,
    );
    const notes = [0, 2, 4, 5, 7, 9, 11, 12];
    const says = [
      ['Doh.'],
      ['Ray. He’s the new one.'],
      ['Me. Me me me me me.'],
      ['Fah. He’s from there.'],
      ['Soh? So.'],
      ['Lah. Lah lah. He could go on.'],
      ['Tea? With jam?'],
      ['Doh! Again. Higher.'],
    ];
    const each = (o.w - 0.5) / 8;
    for (let i = 0; i < 8; i++) {
      // The tallest are at the outsides, as at the front of the house.
      const k = i < 4 ? 3 - i : i - 4;
      const px = x - 0.25 - (i + 0.5) * each;
      const r = each * 0.4;
      const top = base + (o.h - base) * (0.62 + k * 0.115);
      m.toy(
        { name: `pipe ${i + 1}`, kind: 'once', secs: 1.3, sound: 'toot', note: notes[i]!, says: says[i]! },
        () => {
          m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.65 }, () => {
            m.part(
              o.pipes,
              (t) => {
                lathe(
                  t,
                  [
                    p(r * 0.35, base),
                    p(r * 0.4, base + 0.12),
                    p(r, base + 0.42),
                    p(r, top),
                    p(r * 0.86, top + 0.01),
                    p(r * 0.8, top - 0.3),
                  ],
                  14,
                  px,
                  -0.42,
                );
              },
              { gloss: 1 },
            );
            m.part('ink', (t) => drum(t, px, -0.42, top - 0.32, top - 0.3, r * 0.82, 12, 0), flat);
            // A mouth where pipes have mouths, and eyes where they don't.
            const y = base + 0.78 + k * 0.1;
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1])
                  ball(t, px + s * r * 0.36, y + r * 0.75, -0.42 - r * 0.93, r * 0.11, 1.2, 7, 4);
              },
              shiny,
            );
            m.part(
              'wine',
              (t) =>
                board(
                  t,
                  Array.from({ length: 12 }, (_, q) =>
                    p(px + cos((q / 12) * TAU) * r * 0.42, y + sin((q / 12) * TAU) * r * 0.22),
                  ),
                  -0.42 - r * 1.04,
                  0.05,
                ),
              flat,
            );
            appears(m, [px, y, -0.42 - r], () =>
              m.part('soot', (t) => ball(t, px, y - 0.02, -0.42 - r * 0.86, r * 0.36, 1.15, 10, 6), flat),
            );
          });
          m.move({ k: 'ride', way: [0.1 * (i % 2 ? 1 : -1), 0.9, -0.3], every: 1.3, phase: 0 }, () =>
            appears(m, [px, top + 0.1, -0.5], () =>
              m.part(
                ['tomato', 'marigold', 'sunflower', 'leaf', 'teal', 'pool', 'plum', 'flamingo'][i]!,
                (t) => {
                  ball(t, px - 0.05, top + 0.12, -0.5, 0.085, 0.75, 8, 5);
                  pipe(
                    t,
                    [
                      v(px + 0.025, top + 0.13, -0.5),
                      v(px + 0.025, top + 0.45, -0.5),
                      v(px + 0.15, top + 0.38, -0.5),
                    ],
                    0.02,
                    4,
                  );
                },
                { glow: 0.6, casts: false },
              ),
            ),
          );
          m.lamp([px, 1.8, -1.2], 'bulb', 1, 2.4);
        },
      );
    }
    // The desk of it: two rows of keys, and a stool worn to the shape of the organist.
    m.part(
      'mahogany',
      (t) => {
        soft(t, -0.95, 0.95, 0, 0.86, -1.4, -0.8, 0.03, true);
        soft(t, -0.95, 0.95, 0.84, 1.35, -1.02, -0.8, 0.03);
      },
      { gloss: 0.6 },
    );
    m.part(
      'ivory',
      (t) => {
        for (const [y, z] of [
          [0.88, -1.36],
          [0.98, -1.18],
        ] as const)
          for (let i = 0; i < 15; i++)
            box(t, -0.8 + i * 0.107, -0.8 + i * 0.107 + 0.098, y, y + 0.03, z, z + 0.17, ['y-', 'z+']);
      },
      { gloss: 0.8, crease: 0 },
    );
    m.part(
      'ink',
      (t) => {
        for (const [y, z] of [
          [0.91, -1.28],
          [1.01, -1.1],
        ] as const)
          for (let i = 0; i < 14; i++)
            if (i % 7 !== 2 && i % 7 !== 6)
              box(t, -0.8 + i * 0.107 + 0.075, -0.8 + i * 0.107 + 0.125, y, y + 0.03, z, z + 0.09, [
                'y-',
                'z+',
              ]);
      },
      { gloss: 0.8, crease: 0 },
    );
    m.place([0, 0, -2.0], 'play', 'sit', 180);
  },
});

/** The bellows. Somebody has to. Today it's a badger. */
export const bellows = piece({
  id: 'in_c113_4_bellows',
  name: 'Bellows and who works them',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('wine') },
  build(o, m) {
    m.part(
      'mahogany',
      (t) => {
        soft(t, -0.55, 0.55, 0, 0.12, -0.4, 0.4, 0.03);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'bellows',
        on: true,
        sound: 'whirr',
        says: [
          'Hff. Hoo. Hff. Hoo. He gets paid by the hoo.',
          'If he stops, so does the song.',
          'He asked for a drum. We said, next year.',
        ],
      },
      () => {
        for (let i = 0; i < 4; i++)
          m.move({ k: 'bob', way: [0, 0.1 * (i + 1), 0], every: 1.7 }, () => {
            m.part(
              i % 2 ? `${o.skin}-` : o.skin,
              (t) =>
                soft(
                  t,
                  -0.48 + i * 0.01,
                  0.48 - i * 0.01,
                  0.12 + i * 0.09,
                  0.2 + i * 0.09,
                  -0.35,
                  0.35,
                  0.035,
                ),
              { gloss: 0.3 },
            );
            if (i === 3) {
              m.part(
                'mahogany',
                (t) => {
                  soft(t, -0.55, 0.55, 0.48, 0.57, -0.4, 0.4, 0.03);
                },
                { gloss: 0.6 },
              );
              m.part(
                'gold',
                (t) =>
                  pipe(t, [v(-0.3, 0.56, 0), v(-0.3, 0.68, 0), v(0.3, 0.68, 0), v(0.3, 0.56, 0)], 0.03, 6),
                shiny,
              );
              // On top of it, going up and down with it, and quite enjoying himself.
              m.at({ at: [0, 0.57, 0] }, () => {
                m.part(
                  'coal',
                  (t) => {
                    ball(t, 0, 0.3, 0.02, 0.24, 1.15, 12, 7);
                    for (const s of [-1, 1]) {
                      ball(t, s * 0.12, 0.05, -0.08, 0.09, 0.6, 8, 4);
                      pipe(t, [v(s * 0.2, 0.42, -0.02), v(s * 0.3, 0.26, -0.16)], [0.07, 0.055], 7);
                      ball(t, s * 0.13, 0.84, 0.03, 0.055, 1, 7, 4);
                    }
                  },
                  { gloss: 0.1 },
                );
                m.part(
                  'snow',
                  (t) => {
                    ball(t, 0, 0.7, -0.02, 0.17, 0.95, 12, 7);
                    pipe(t, [v(0, 0.67, -0.12), v(0, 0.63, -0.28)], [0.1, 0.05], 8);
                    ball(t, 0, 0.28, -0.12, 0.16, 1.1, 9, 5);
                  },
                  { gloss: 0.1 },
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) {
                      pipe(
                        t,
                        [v(s * 0.1, 0.83, 0.02), v(s * 0.095, 0.76, -0.13), v(s * 0.06, 0.67, -0.2)],
                        [0.04, 0.045, 0.025],
                        6,
                      );
                    }
                    ball(t, 0, 0.645, -0.3, 0.035, 0.8, 7, 4);
                  },
                  { gloss: 0.4 },
                );
                m.part(
                  'tomato',
                  (t) => {
                    for (const s of [-1, 1])
                      board(t, [p(0, 0.5), p(s * 0.12, 0.56), p(s * 0.12, 0.44)], -0.25, 0.04);
                  },
                  { gloss: 0.5 },
                );
              });
            }
          });
      },
    );
    m.place([1.0, 0, -0.35], 'work', 'stand', 60);
  },
});

/** The choir. They come out for the high notes, in tails. */
export const bats = piece({
  id: 'in_c113_4_bats',
  name: 'Bats in tail coats',
  shelf: 'show',
  zero: 'ceiling',
  params: {
    w: size('Along', 4, 1, 10, 0.1),
    n: count('Bats', 5, 1, 9),
    low: size('Hangs down', 0.5, 0, 2, 0.05),
  },
  build(o, m) {
    m.part(
      'gold',
      (t) => {
        pipe(t, [v(-o.w / 2, -o.low, 0), v(o.w / 2, -o.low, 0)], 0.035, 7);
        for (const s of [-1, 1]) {
          pipe(t, [v((s * o.w) / 2, -o.low, 0), v((s * o.w) / 2, 0, 0)], 0.018, 5);
          ball(t, (s * o.w) / 2, -o.low, 0, 0.07, 1, 8, 5);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'bats',
        kind: 'once',
        secs: 2.8,
        sound: 'tweet',
        says: [
          'Bravo! They clap with everything they’ve got.',
          'They’ve only the one suit each. It’s also them.',
          'They do the high notes. Only dogs can review them.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = ((i + 0.5) / o.n - 0.5) * o.w * 0.92;
          const s = i % 3 === 1 ? 0.95 : 1.15;
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [x, -o.low, 0], by: 0.14, every: 0.9 + (i % 3) * 0.12 },
            () =>
              m.at({ at: [x, -o.low, 0], scale: s, deg: ((i * 23) % 30) - 15 }, () => {
                m.part(
                  'soot',
                  (t) => {
                    for (const k of [-1, 1]) pipe(t, [v(k * 0.05, 0.03, 0), v(k * 0.05, -0.12, 0)], 0.016, 4);
                    ball(t, 0, -0.27, 0, 0.13, 1.35, 10, 7);
                    // Coat tails, which on him point up.
                    for (const k of [-1, 1])
                      pipe(t, [v(k * 0.05, -0.2, 0.1), v(k * 0.08, 0.02, 0.14)], [0.05, 0.015], 5);
                  },
                  { gloss: 0.3 },
                );
                m.part('snow', (t) => ball(t, 0, -0.32, -0.075, 0.075, 1.35, 8, 5), { gloss: 0.3 });
                m.part(
                  'tomato',
                  (t) => {
                    for (const k of [-1, 1])
                      board(t, [p(0, -0.43), p(k * 0.07, -0.4), p(k * 0.07, -0.46)], -0.155, 0.03);
                  },
                  { gloss: 0.5 },
                );
                m.part(
                  'dusk',
                  (t) => {
                    ball(t, 0, -0.54, 0, 0.12, 0.95, 10, 6);
                    for (const k of [-1, 1])
                      pipe(t, [v(k * 0.065, -0.6, 0.02), v(k * 0.13, -0.77, 0.03)], [0.06, 0.008], 6);
                  },
                  { gloss: 0.2 },
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const k of [-1, 1]) ball(t, k * 0.045, -0.55, -0.108, 0.02, 1, 6, 4);
                  },
                  shiny,
                );
                for (const k of [-1, 1])
                  m.move({ k: 'swing', axis: [0, 1, 0], at: [k * 0.1, 0, 0], by: k * 0.8, every: 0.36 }, () =>
                    m.part(
                      'coal',
                      (t) => {
                        const w = [
                          p(k * 0.1, -0.17),
                          p(k * 0.34, -0.12),
                          p(k * 0.46, -0.3),
                          p(k * 0.36, -0.3),
                          p(k * 0.32, -0.4),
                          p(k * 0.22, -0.36),
                          p(k * 0.1, -0.44),
                        ];
                        board(t, k > 0 ? w.slice().reverse() : w, -0.01, 0.02);
                      },
                      { gloss: 0.3 },
                    ),
                  );
              }),
          );
        }
      },
    );
  },
});

/** The organist's shoes: for the pedals, for the street, and for the big finish. */
export const shoes = piece({
  id: 'in_c113_4_shoes',
  name: 'Organist’s shoes',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.part(
      'mahogany',
      (t) => {
        soft(t, -0.75, 0.75, 0, 0.3, -0.3, 0.3, 0.03, true);
      },
      { gloss: 0.6 },
    );
    m.part('gold', (t) => pipe(t, [v(-0.76, 0.29, -0.31), v(0.76, 0.29, -0.31)], 0.022, 5), shiny);
    m.toy(
      {
        name: 'organist’s shoes',
        kind: 'once',
        secs: 3,
        sound: 'clunk',
        says: [
          'They know the tune better than she does.',
          'Heel, toe, heel, toe, both. Bow.',
          'She’s barefoot at home. It’s quieter.',
        ],
      },
      () => {
        const shoe = (x: number, c: string, big: number, i: number) =>
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.5, phase: (i % 2) * 0.5 }, () =>
            m.at({ at: [x, 0.3, 0.04], scale: big, deg: (i % 2 ? 1 : -1) * 6 }, () => {
              m.part(
                c,
                (t) => {
                  ball(t, 0, 0.09, -0.12, 0.1, 0.75, 9, 5);
                  pipe(t, [v(0, 0.1, -0.08), v(0, 0.13, 0.09)], [0.085, 0.085], 9);
                  hoop(t, 0, 0.19, 0.08, 0.07, 0.022, 10, 5);
                },
                shiny,
              );
              m.part('ink', (t) => {
                soft(t, -0.085, 0.085, 0, 0.03, -0.22, 0.0, 0.012);
                soft(t, -0.065, 0.065, 0, 0.06, 0.06, 0.18, 0.012);
              });
              m.part('gold', (t) => ball(t, 0, 0.18, -0.09, 0.03, 0.7, 7, 4), shiny);
            }),
          );
        shoe(-0.52, o.skin, 1.25, 0);
        shoe(-0.22, o.skin, 1.25, 1);
        shoe(0.16, 'sunflower', 1.6, 2);
        shoe(0.54, 'sunflower', 1.6, 3);
      },
    );
  },
});

/** Little tables for two and a lamp, all facing the music. */
export const table = piece({
  id: 'in_c113_4_table',
  name: 'Table with a lamp',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { cloth: skin('teal'), lamp: skin('tomato', 'Shade') },
  build(o, m) {
    m.part(
      o.cloth,
      (t) => {
        const rim = Array.from({ length: 24 }, (_, i) => {
          const [a, r] = [(i / 24) * TAU, i % 2 ? 0.5 : 0.44];
          return v(cos(a) * r, 0.24, sin(a) * r);
        });
        for (let i = 0; i < 24; i++) {
          const [a, b] = [(i / 24) * TAU, ((i + 1) / 24) * TAU];
          const [c, d] = [v(cos(a) * 0.42, 0.72, sin(a) * 0.42), v(cos(b) * 0.42, 0.72, sin(b) * 0.42)];
          const [e, f] = [rim[i]!, rim[(i + 1) % 24]!];
          t.push(...c, ...d, ...f, ...c, ...f, ...e);
        }
        drum(t, 0, 0, 0.71, 0.73, 0.42, 24, 0);
      },
      { gloss: 0.05, crease: 30 },
    );
    m.toy(
      { name: 'table lamp', on: true, sound: 'click', says: ['One table, two seats, three encores.'] },
      () => {
        m.part(
          'gold',
          (t) => {
            drum(t, 0, 0, 0.73, 0.76, 0.09, 10, 0.01);
            pipe(t, [v(0, 0.75, 0), v(0, 0.95, 0)], 0.016, 5);
          },
          shiny,
        );
        m.part(o.lamp, (t) => lathe(t, [p(0.16, 0.92), p(0.07, 1.1), p(0.0, 1.1)], 12), { glow: 0.6 });
        m.lamp([0, 1, -0.12], 'marigold', 0.9, 2.4);
      },
    );
    m.part(
      'jam',
      (t) => {
        for (const s of [-1, 1])
          lathe(t, [p(0, 0.84), p(0.05, 0.86), p(0.06, 0.93), p(0, 0.93)], 8, s * 0.24, -0.1);
      },
      shiny,
    );
    m.part(
      'ice',
      (t) => {
        for (const s of [-1, 1])
          lathe(
            t,
            [p(0.045, 0.73), p(0.008, 0.745), p(0.008, 0.82), p(0.06, 0.87), p(0.065, 0.97)],
            9,
            s * 0.24,
            -0.1,
          );
      },
      { clear: true, gloss: 1 },
    );
    m.solidRound(0, 0, 0.44, 0.73);
  },
});

/** Velvet, in swags, across the top of everything. */
export const swags = piece({
  id: 'in_c113_4_swags',
  name: 'Velvet swags',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 9, 2, 14, 0.1),
    n: count('Swags', 5, 1, 12),
    skin: skin('red'),
    long: size('Hang to', 2.8, 0, 5, 0.1),
  },
  build(o, m) {
    const each = o.w / o.n;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (let k = 0; k < 4; k++) {
            const x0 = -o.w / 2 + i * each;
            const drop = 0.16 + k * 0.15;
            pipe(
              t,
              Array.from({ length: 9 }, (_, j) => {
                const u = j / 8;
                return v(x0 + u * each, -0.02 - 4 * u * (1 - u) * drop, -0.16 - k * 0.015);
              }),
              0.085,
              6,
            );
          }
        if (o.long)
          for (const s of [-1, 1])
            for (let k = 0; k < 5; k++)
              pipe(
                t,
                [
                  v(s * (o.w / 2 - k * 0.12), 0, -0.14),
                  v(s * (o.w / 2 - 0.05 - k * 0.05), -o.long * 0.55, -0.12),
                  v(s * (o.w / 2 - k * 0.12), -o.long, -0.14),
                ],
                [0.1, 0.07, 0.11],
                7,
              );
      },
      { gloss: 0.1 },
    );
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i <= o.n; i++) {
          const x = -o.w / 2 + i * each;
          ball(t, x, 0, -0.22, 0.09, 1, 8, 5);
          pipe(t, [v(x, -0.05, -0.22), v(x, -0.3, -0.22)], [0.02, 0.055], 7);
        }
        if (o.long)
          for (const s of [-1, 1])
            pipe(
              t,
              [
                v(s * (o.w / 2 + 0.08), -o.long * 0.55, -0.12),
                v(s * (o.w / 2 - 0.16), -o.long * 0.58, -0.24),
                v(s * (o.w / 2 - 0.38), -o.long * 0.55, -0.12),
              ],
              0.035,
              6,
            );
      },
      shiny,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C113-4',
  name: 'Organ music hall',
  w: 10.8,
  d: 8,
  h: 4.9,
  shape: 'cut',
  dim: 0.55,
  floor: 'carpet',
  paper: 'half',
  paint: {
    floor: 'wine',
    floor2: 'wine',
    wall: 'periwinkle',
    wall2: 'navy',
    trim: 'gold',
    wood: 'mahogany',
    one: 'red',
    two: 'gold',
    three: 'teal',
  },
  says: [
    'Shh. It’s the quiet bit. It’s about to be the other bit.',
    'Play anything. They’ll clap. They’re bats.',
    'The low one makes my tea ripple.',
    'It’s an old tune. The pipes only know old ones.',
    'Two more numbers, then the one with the badger.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.8, h: 2.7, top: 'arch', glass: true, c: 'tomato' },
    { kind: 'window', wall: 'left', along: 0.3, w: 1.4, h: 2, up: 1.3, top: 'round', bars: 'cross' },
  ],
  pieces: [
    { p: 'in_c113_4_organ', wall: ['back', 0], o: { w: 6.4, h: 4.1 } },
    { p: 'in_c113_4_swags', wall: ['back', 0, 4.75], o: { w: 7, n: 5, long: 3.4 } },
    { p: 'in_stool', at: [0, 0, 2.0], o: { h: 0.45, kind: 'pad', skin: 'red', leg: 'gold' } },
    { p: 'in_c113_4_bats', at: [3.0, 0, 1.3], deg: 38, o: { w: 3.4, n: 4, low: 0.9 } },
    { p: 'in_c113_4_bellows', at: [-4.0, 0, 1.3], deg: -24 },
    { p: 'in_c113_4_shoes', at: [2.35, 0, 1.45], deg: 16 },
    { p: 'in_c113_4_table', at: [1.75, 0, -1.0], o: { cloth: 'teal', lamp: 'tomato' } },
    { p: 'in_chair', at: [2.5, 0, -1.0], deg: 90, o: { skin: 'gold', seat: 'red', back: 'round' } },
    { p: 'in_chair', at: [1.75, 0, -1.75], deg: 180, o: { skin: 'gold', seat: 'red', back: 'round' } },
    { p: 'in_c113_4_table', at: [-1.9, 0, -1.25], o: { cloth: 'plum', lamp: 'sunflower' } },
    { p: 'in_chair', at: [-2.65, 0, -1.25], deg: -90, o: { skin: 'gold', seat: 'red', back: 'round' } },
    { p: 'in_chair', at: [-1.9, 0, -2.0], deg: 180, o: { skin: 'gold', seat: 'red', back: 'round' } },
    { p: 'in_c113_4_table', at: [3.9, 0, -0.4], o: { cloth: 'navy', lamp: 'flamingo' } },
    { p: 'in_chair', at: [3.9, 0, -1.15], deg: 180, o: { skin: 'gold', seat: 'red', back: 'round' } },
    { p: 'in_till', at: [-3.9, 0, -0.7], deg: -70, o: { w: 1.6, skin: 'navy', front: 'star' } },
    { p: 'in_flowers', at: [4.0, 0, 1.6], o: { s: 3, c: 'flamingo' } },
  ],
};
export default room;

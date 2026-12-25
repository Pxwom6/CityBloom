import { count, piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  v,
  type P2,
} from '../../../../inside/shapes';
import {
  TAU,
  around,
  bx,
  critter,
  disc,
  dozing,
  eyes,
  flat,
  half,
  mat,
  matt,
  peakedCap,
  ring,
  rod,
  shiny,
  snores,
  warp,
} from './_rest';

/** Bedtime for trams. The floor is a turntable, and the tea is on it. */

/** The turntable: a round of planks with rails across it, a table laid for two, and two drivers who are used to it. */
export const turntable = piece({
  id: 'in_tramdepot_turntable',
  name: 'Turntable, with tea',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.95, 1.2, 2.6, 0.05), skin: skin('larch') },
  build(o, m) {
    m.part('gunmetal', (t) => ring(t, 0, 0.012, 0, o.r + 0.02, o.r + 0.16, 44), { ...flat, gloss: 0.6 });
    m.toy(
      {
        name: 'turntable',
        kind: 'once',
        secs: 6,
        sound: 'whirr',
        says: [
          'Round we go. Mind the milk.',
          'Last stop: where you started.',
          '“More tea?” “I’ll have some when it comes round.”',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.1667 }, () => {
          m.part(o.skin, (t) => drum(t, 0, 0, 0, 0.09, o.r, 44, 0.02), { gloss: 0.4 });
          m.part(
            `${o.skin}-`,
            (t) => {
              for (let i = -4; i <= 4; i++) {
                const z = (i * o.r) / 4.6;
                const x = Math.sqrt(Math.max(0, o.r * o.r - z * z)) * 0.97;
                mat(t, -x, x, z - 0.012, z + 0.012, 0.094);
              }
            },
            flat,
          );
          m.part(
            'chrome',
            (t) => {
              for (const s of [-1, 1]) {
                const x = Math.sqrt(o.r * o.r - 0.25) * 0.98;
                bx(t, 0, 0.085, s * 0.5, x * 2, 0.05, 0.07, 0.012);
              }
            },
            shiny,
          );
          m.part(
            'sunflower',
            (t) => {
              for (let i = 0; i < 24; i += 2)
                ring(t, 0, 0.096, 0, o.r - 0.15, o.r - 0.05, 2, (i / 24) * TAU, ((i + 1) / 24) * TAU);
            },
            flat,
          );
          m.part(
            'snow',
            (t) => {
              drum(t, 0, 0, 0.72, 0.77, 0.56, 28, 0.015);
              lathe(t, [p(0.6, 0.5), p(0.57, 0.75)], 28);
            },
            matt,
          );
          m.part(
            'poppy',
            (t) => {
              for (let i = 0; i < 14; i += 1)
                if (i % 2) ring(t, 0, 0.776, 0, 0.36, 0.55, 2, (i / 14) * TAU, ((i + 1) / 14) * TAU);
            },
            flat,
          );
          m.part(
            'ink',
            (t) => {
              rod(t, v(0, 0.09, 0), v(0, 0.72, 0), 0.05, 8);
              drum(t, 0, 0, 0.09, 0.13, 0.3, 18, 0.015);
            },
            half,
          );
          m.part(
            'teal',
            (t) => {
              ball(t, 0, 0.92, 0, 0.16, 0.88, 14, 8);
              pipe(t, [v(0, 0.9, -0.12), v(0, 0.94, -0.25), v(0, 1.04, -0.3)], [0.04, 0.03, 0.022], 7);
              pipe(t, bend([0, 0.99, 0.13], [0, 0.98, 0.32], [0, 0.85, 0.13], 5), 0.018, 5);
              ball(t, 0, 1.08, 0, 0.03, 1, 7, 4);
            },
            shiny,
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) {
                drum(t, s * 0.34, -0.1, 0.778, 0.79, 0.11, 14, 0.004);
                drum(t, s * 0.34, -0.1, 0.79, 0.88, 0.055, 12, 0.006, 0.07);
              }
            },
            shiny,
          );
          m.part(
            'crust',
            (t) => {
              for (let i = 0; i < 4; i++)
                bx(t, 0.02 + (i % 2) * 0.16, 0.78 + Math.floor(i / 2) * 0.05, 0.36, 0.14, 0.05, 0.1, 0.012);
            },
            matt,
          );
          for (const s of [-1, 1])
            m.at({ at: [s * 1.12, 0.09, 0], deg: s * 90 }, () => {
              m.part(
                'leaf',
                (t) => {
                  drum(t, 0, 0, 0.36, 0.45, 0.27, 18, 0.03);
                  around(3, 0.2, (x, z) => rod(t, v(x, 0.38, z), v(x * 1.2, 0, z * 1.2), 0.028, 6), 0.5);
                },
                half,
              );
              m.at({ at: [0, 0.42, 0.04], scale: 1.12 }, () =>
                critter(m, {
                  c: s > 0 ? 'slate' : 'ginger',
                  belly: 'snow',
                  muzzle: 'snow',
                  ear: 'floppy',
                  sit: true,
                  arms: 'front',
                  body: () => {
                    m.part(
                      'navy',
                      (t) => {
                        lathe(t, [p(0.222, 0.08), p(0.222, 0.17), p(0.197, 0.35), p(0.13, 0.52)], 14);
                      },
                      half,
                    );
                    m.part(
                      'gold',
                      (t) => {
                        for (let i = 0; i < 3; i++)
                          ball(t, 0, 0.18 + i * 0.1, -0.215 + i * 0.025, 0.02, 1, 6, 4);
                      },
                      shiny,
                    );
                  },
                  head: () =>
                    m.at({ at: [0, 0.12, 0], scale: 0.86 }, () => peakedCap(m, 0.2, 'navy', 'sunflower')),
                }),
              );
            });
        }),
    );
    m.solidRound(0, 0, 0.62, 1);
    m.solidRound(1.12, 0, 0.36, 1.2);
    m.solidRound(-1.12, 0, 0.36, 1.2);
    m.step(-o.r * 0.7, o.r * 0.7, -o.r * 0.7, o.r * 0.7, 0.09);
  },
});

/** A tram in its brick arch, tucked in. Asleep, or pretending, with a torch. */
export const tram = piece({
  id: 'in_tramdepot_tram',
  name: 'Tram in bed',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    a: skin('poppy'),
    quilt: skin('periwinkle', 'Quilt'),
    b: skin('butter', 'And'),
    reads: yes('Reading under the covers', false),
    i: count('Which', 0, 0, 5),
  },
  build(o, m) {
    // The arch behind it.
    m.part(
      'ink',
      (t) =>
        board(
          t,
          [
            p(-0.95, 0),
            p(0.95, 0),
            p(0.95, 1.5),
            ...Array.from({ length: 11 }, (_, i) =>
              p(cos(((i + 1) / 12) * 3.1416) * 0.95, 1.5 + sin(((i + 1) / 12) * 3.1416) * 0.95),
            ),
            p(-0.95, 1.5),
          ],
          -0.05,
          0.03,
          0,
        ),
      flat,
    );
    m.part(
      'redbrick',
      (t) => {
        for (let i = 0; i < 11; i++) {
          const [a, b] = [(i / 11) * 3.1416, ((i + 0.93) / 11) * 3.1416];
          const q = (c: number, k: number): P2 => p(cos(c) * k, 1.5 + sin(c) * k);
          board(t, [q(a, 0.95), q(a, 1.2), q(b, 1.2), q(b, 0.95)], -0.2, 0.2, 0.01);
        }
        for (const s of [-1, 1])
          for (let i = 0; i < 5; i++) bx(t, s * 1.075, i * 0.3, -0.1, 0.25, 0.285, 0.2, 0.012);
      },
      { gloss: 0.1 },
    );
    const says = o.reads
      ? [
          '“I’m asleep.” There is a light on under there.',
          '“Just to the end of the line. I mean the chapter.”',
        ]
      : [
          ['Ding. “…is it morning?” It’s not. Night night.', 'He dreams about hills.'],
          ['Zzz-ding. Zzz-ding.', 'She does the seven o’clock. Let her have her lie-in.'],
        ][o.i % 2]!;
    m.toy(
      { name: o.reads ? 'tram with a torch' : 'tram asleep', kind: 'once', secs: 3, sound: 'bell', says },
      () =>
        m.move({ k: 'bob', way: [0, 0.045, 0], every: 3 }, () => {
          const z = -1.0;
          m.part(
            o.a,
            (t) => {
              bx(t, 0, 0.22, z, 1.34, 1.05, 1.7, 0.12);
            },
            shiny,
          );
          m.part('ivory', (t) => bx(t, 0, 1.2, z, 1.3, 0.62, 1.64, 0.1), half);
          m.part(
            o.a,
            (t) => {
              bx(t, 0, 1.78, z, 1.42, 0.16, 1.74, 0.07);
              bx(t, 0, 1.92, z + 0.1, 0.7, 0.12, 0.9, 0.05);
            },
            shiny,
          );
          m.part(
            'screen',
            (t) => {
              board(t, [p(-0.54, 1.27), p(0.54, 1.27), p(0.54, 1.72), p(-0.54, 1.72)], z - 0.835, 0.03, 0.01);
            },
            shiny,
          );
          m.part(
            'gunmetal',
            (t) => {
              ball(t, 0, 0.92, z - 0.85, 0.1, 1, 10, 6);
              bx(t, 0, 0.14, z - 0.8, 1.1, 0.12, 0.2, 0.04);
            },
            half,
          );
          m.part(
            'coral',
            (t) => {
              for (const s of [-1, 1]) board(t, round(12, 0.085, s * 0.46, 0.82), z - 0.865, 0.02, 0);
            },
            flat,
          );
          if (o.reads) {
            eyes(m, 1.02, z - 0.87, 0.3, 0.075);
            m.at({ at: [0, 1.22, z - 0.98], lean: 28 }, () => {
              for (const s of [-1, 1])
                m.at({ at: [0, 0, 0], deg: s * 12 }, () => {
                  m.part('leaf', (t) => bx(t, s * 0.21, -0.02, -0.02, 0.42, 0.54, 0.02, 0.008), half);
                  m.part('snow', (t) => bx(t, s * 0.2, 0, 0.0, 0.38, 0.5, 0.03, 0.006), flat);
                });
            });
            m.part('butter', (t) => rod(t, v(0.52, 1.32, z - 0.98), v(0.4, 1.5, z - 1.1), 0.05, 8), half);
            m.lamp([0, 1.35, z - 1.25], 'bulb', 1.1, 2.4);
          } else {
            // Shut; open one of them for a moment when somebody rings.
            dozing(m, 1.02, z - 0.88, 0.3, 0.1);
            snores(m, 0.3, 2.12, z - 0.5, 1.6, 'butter');
          }
          // The covers, up to the chin.
          m.part(
            o.quilt,
            (t) => {
              warp(
                t,
                (q) => bx(q, 0, 0, 0, 1.56, 0.6, 1.94, 0.12),
                (x, y, c) => [x, 0.12 + y + (c < 0 ? 0 : 0.0), z + c],
              );
            },
            { gloss: 0 },
          );
          m.part(
            o.b,
            (t) => {
              bx(t, 0, 0.62, z - 0.02, 1.6, 0.13, 1.98, 0.06);
              for (let i = 0; i < 4; i++)
                for (let k = 0; k < 2; k++)
                  if ((i + k) % 2)
                    facing(
                      t,
                      [
                        v(-0.66 + i * 0.33, 0.18 + k * 0.21, z - 0.976),
                        v(-0.33 + i * 0.33, 0.18 + k * 0.21, z - 0.976),
                        v(-0.33 + i * 0.33, 0.39 + k * 0.21, z - 0.976),
                        v(-0.66 + i * 0.33, 0.39 + k * 0.21, z - 0.976),
                      ],
                      [0, 0, -1],
                    );
            },
            { gloss: 0 },
          );
        }),
    );
    m.solid(-0.8, 0.8, -2.0, 0, 2);
  },
});

/** Rails from here to there, let into the floor. */
export const rails = piece({
  id: 'in_tramdepot_rails',
  name: 'Tram lines',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { l: size('Length', 3, 1, 10, 0.1) },
  build(o, m) {
    m.part(
      'gunmetal',
      (t) => {
        for (const s of [-1, 1]) mat(t, s * 0.5 - 0.075, s * 0.5 + 0.075, -o.l / 2, o.l / 2, 0.01);
      },
      flat,
    );
    m.part(
      'chrome',
      (t) => {
        for (const s of [-1, 1]) mat(t, s * 0.5 - 0.03, s * 0.5 + 0.03, -o.l / 2, o.l / 2, 0.018);
      },
      { ...flat, gloss: 1 },
    );
  },
});

/** Two big levers: left, right, and a third for "stay in bed". */
export const levers = piece({
  id: 'in_tramdepot_levers',
  name: 'Points levers',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('leaf') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, 0, 1.3, 0.36, 0.6, 0.05);
      },
      half,
    );
    for (const [i, c] of ['poppy', 'sunflower', 'blue'].entries())
      m.toy(
        {
          name: ['lever for left', 'lever for right', 'lever for bed'][i]!,
          sound: 'clunk',
          says: [
            ['Left. They’ve all gone left. Even the asleep ones.'],
            ['Right. No, the other right.'],
            ['Bed. That’s the one that works.'],
          ][i]!,
        },
        () => {
          const x = (i - 1) * 0.4;
          m.move({ k: 'open', axis: [1, 0, 0], at: [x, 0.3, 0], by: 0.75, time: 0.4 }, () =>
            m.at({ at: [x, 0.3, 0], lean: -20 }, () => {
              m.part('chrome', (t) => rod(t, v(0, 0, 0), v(0, 0.86, 0), 0.035, 7), shiny);
              m.part(
                c,
                (t) => {
                  rod(t, v(0, 0.8, 0), v(0, 1.08, 0), 0.055, 9);
                  ball(t, 0, 1.1, 0, 0.07, 1, 9, 5);
                },
                shiny,
              );
            }),
          );
        },
      );
    m.place([0, 0, 0.72], 'work', 'work', 0);
  },
});

/** Slippers by size, and a bucket of ding. */
export const night = piece({
  id: 'in_tramdepot_bells',
  name: 'Bells, polished',
  shelf: 'storage',
  zero: 'wall',
  params: { n: count('How many', 5, 2, 8), skin: skin('walnut') },
  build(o, m) {
    const w = o.n * 0.42 + 0.15;
    m.part(o.skin, (t) => bx(t, 0, -0.05, -0.05, w, 0.12, 0.09, 0.02), half);
    for (let i = 0; i < o.n; i++) {
      const [x, k] = [(i - (o.n - 1) / 2) * 0.42, 1.15 - i * 0.1];
      m.toy(
        {
          name: 'tram bell',
          kind: 'once',
          secs: 1,
          note: i * 2,
          sound: 'bell',
          says: ['Ding.', 'Ding ding. Two dings is “go”. Three is “cake”.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, -0.05, -0.12], by: 0.35, every: 0.5 }, () =>
            m.part(
              'gold',
              (t) => {
                lathe(
                  t,
                  [
                    p(0.15 * k, -0.33 * k - 0.05),
                    p(0.11 * k, -0.24 * k - 0.05),
                    p(0.085 * k, -0.1 * k - 0.05),
                    p(0, -0.05),
                  ],
                  14,
                  x,
                  -0.15,
                );
                ball(t, x, -0.36 * k - 0.05, -0.15, 0.035 * k, 1, 7, 4);
              },
              { gloss: 1, crease: 45 },
            ),
          ),
      );
    }
  },
});

/** The bedtime story, big enough for three trams to see the pictures. It goes out, it turns round and it comes home. */
export const story = piece({
  id: 'in_tramdepot_story',
  name: 'Big bedtime book',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('plum', 'Cover') },
  build(o, m) {
    m.part(o.skin, (t) => bx(t, 0, 0, 0, 2.06, 0.05, 1.36, 0.02), half);
    m.part(
      'vanilla',
      (t) => {
        for (const s of [-1, 1]) bx(t, s * 0.49, 0.05, 0, 0.96, 0.07, 1.24, 0.02);
      },
      matt,
    );
    // A night, a hill, a moon, and somebody red on the way home.
    const y = 0.124;
    m.part('navy', (t) => mat(t, 0.08, 0.9, -0.2, 0.54, y), { ...flat, gloss: 0 });
    m.part('leaf', (t) => mat(t, 0.08, 0.9, -0.34, -0.18, y + 0.003), { ...flat, gloss: 0 });
    m.part(
      'butter',
      (t) => {
        disc(t, 0.72, y + 0.004, 0.36, 0.11, 16);
        for (const [x, z] of [
          [0.2, 0.42],
          [0.36, 0.3],
          [0.5, 0.46],
        ] as const)
          disc(t, x, y + 0.004, z, 0.022, 6);
      },
      { ...flat, glow: 0.35 },
    );
    m.part(
      'poppy',
      (t) => {
        mat(t, 0.24, 0.66, -0.16, 0.12, y + 0.006);
        mat(t, 0.3, 0.6, 0.12, 0.17, y + 0.006);
      },
      flat,
    );
    m.part(
      'bulb',
      (t) => {
        for (const x of [0.28, 0.41, 0.54]) mat(t, x, x + 0.08, 0.0, 0.08, y + 0.009);
      },
      { ...flat, glow: 0.4 },
    );
    m.part(
      'ink',
      (t) => {
        for (const x of [0.33, 0.57]) disc(t, x, y + 0.009, -0.17, 0.045, 12);
      },
      flat,
    );
    // Under the page: home, and in bed.
    m.part('navy', (t) => mat(t, -0.9, -0.08, -0.46, 0.4, y), flat);
    m.part(
      'poppy',
      (t) => {
        mat(t, -0.76, -0.22, -0.2, 0.2, y + 0.003);
        mat(t, -0.7, -0.28, 0.2, 0.26, y + 0.003);
      },
      flat,
    );
    m.part(
      'butter',
      (t) => {
        for (const x of [-0.72, -0.55, -0.38]) mat(t, x, x + 0.12, 0.07, 0.17, y + 0.006);
        disc(t, -0.17, y + 0.006, 0.3, 0.05, 12);
      },
      { ...flat, glow: 0.35 },
    );
    m.part('periwinkle', (t) => mat(t, -0.84, -0.14, -0.4, -0.08, y + 0.006), flat);
    m.part('flamingo', (t) => mat(t, -0.84, -0.14, -0.14, -0.08, y + 0.009), flat);
    m.part(
      'ink',
      (t) => {
        for (const x of [-0.64, -0.42]) mat(t, x, x + 0.08, 0.0, 0.02, y + 0.006);
        mat(t, -0.66, -0.32, 0.47, 0.51, y + 0.003);
      },
      flat,
    );
    m.toy(
      {
        name: 'bedtime book',
        kind: 'once',
        secs: 5,
        sound: 'swish',
        says: [
          'She went to the end of the line. She turned round. She came home. The end.',
          'Chapter two is the same, but the other way.',
          'They like the bit where it stops at the stops.',
        ],
      },
      () =>
        m.move({ k: 'open', axis: [0, 0, 1], at: [0, y + 0.012, 0], by: -3.02, time: 0.9 }, () => {
          m.part('vanilla', (t) => bx(t, -0.48, y + 0.008, 0, 0.92, 0.008, 1.2, 0.002), {
            gloss: 0.03,
            casts: false,
          });
          m.part(
            'slate',
            (t) => {
              for (let i = 0; i < 6; i++)
                mat(t, -0.84 + (i === 5 ? 0.4 : 0), -0.14, 0.4 - i * 0.16, 0.44 - i * 0.16, y + 0.019);
            },
            flat,
          );
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'tramdepot',
  name: 'Bedtime for trams',
  w: 13.2,
  d: 9.2,
  h: 3.6,
  floor: 'carpet',
  paper: 'half',
  paint: {
    wall: 'butter',
    wall2: 'teal',
    floor: 'periwinkle',
    trim: 'sunflower',
    wood: 'larch',
  },
  says: [
    'Shh. Number nine’s only just gone off.',
    'All change! No. All stay exactly where you are.',
    'I’ve been round eleven times. Lovely tea.',
    'We tuck them in at half past. At quarter to, they want water.',
    'Hold very tight please. Ding ding.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.4, w: 1.9, h: 2.6, c: 'poppy' },
    { kind: 'window', wall: 'left', along: 0.4, w: 2.4, h: 1.5, up: 1.4, bars: 'grid' },
  ],
  pieces: [
    { p: 'in_tramdepot_tram', wall: ['back', -4.3], o: { a: 'poppy', quilt: 'periwinkle', i: 0 } },
    {
      p: 'in_tramdepot_tram',
      wall: ['back', -1.2],
      o: { a: 'leaf', quilt: 'flamingo', b: 'snow', reads: true, i: 1 },
    },
    { p: 'in_tramdepot_tram', wall: ['back', 1.9], o: { a: 'blue', quilt: 'marigold', b: 'snow', i: 1 } },
    { p: 'in_tramdepot_rails', at: [1.2, 0, 1.75], o: { l: 1.6 } },
    { p: 'in_tramdepot_rails', at: [3.4, 0, 1.38], deg: 38, o: { l: 2.4 } },
    { p: 'in_tramdepot_rails', at: [-1.0, 0, 1.38], deg: -38, o: { l: 2.4 } },
    { p: 'in_tramdepot_turntable', at: [1.2, 0, -1.05] },
    { p: 'in_tramdepot_bells', wall: ['back', 4.8, 2.2], o: { n: 5 } },
    { p: 'in_tramdepot_levers', at: [-3.4, 0, -0.9], deg: 14 },
    { p: 'in_rest_lantern', at: [2.9, 0, 0.4], o: { drop: 0, skin: 'poppy', power: 3, s: 1.6 } },
    { p: 'in_rest_lantern', at: [-2.6, 0, 0.4], o: { drop: 0, skin: 'poppy', power: 3, s: 1.6 } },
    { p: 'in_rest_rug', at: [4.55, 0, -2.6], o: { r: 1.55, a: 'navy', b: 'sunflower', kind: 'rings' } },
    { p: 'in_tramdepot_story', at: [4.2, 0, -2.95], deg: -8 },
    { p: 'in_armchair', at: [5.25, 0, -2.0], deg: 62, o: { skin: 'plum', pillow: 'sunflower' } },
    { p: 'in_floor_lamp', at: [5.75, 0, -0.95], o: { skin: 'marigold' } },
    { p: 'in_doormat', at: [-0.4, 0, -4.05], o: { w: 1.5, skin: 'poppy' } },
  ],
};
export default room;

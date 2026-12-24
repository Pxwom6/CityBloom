import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, drum, hoop, lathe, p, pipe, sin, v, type P2 } from '../../../../inside/shapes';
import {
  TAU,
  appears,
  around,
  blot,
  bx,
  critter,
  disc,
  egg,
  eyes,
  flat,
  fowl,
  gores,
  half,
  matt,
  plate,
  ring,
  rod,
  shiny,
} from './_toys';

/** Under the umbrella: its handle comes down through the middle. It rains in here a bit; wind it, and it rains a bit less. */

/** The umbrella itself, from below: a pole with a crook, ribs, and the back half of its canopy, in gores. */
export const umbrella = piece({
  id: 'in_domeshield_umbrella',
  name: 'Umbrella, from underneath',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How far out', 4.3, 2, 6, 0.1),
    h: size('Height', 3.6, 2.5, 5, 0.1),
    a: skin('blue'),
    b: skin('butter', 'And'),
  },
  build(o, m) {
    // The handle: a crook as thick as a tree, standing on its curl.
    m.part(
      'chestnut',
      (t) =>
        pipe(
          t,
          [
            v(-1.02, 0.62, 0),
            v(-1.02, 0.36, 0),
            v(-0.86, 0.17, 0),
            v(-0.6, 0.12, 0),
            v(-0.3, 0.17, 0),
            v(-0.08, 0.36, 0),
            v(0, 0.7, 0),
            v(0, 1.5, 0),
          ],
          0.12,
          10,
        ),
      { gloss: 0.8 },
    );
    m.part(
      'gold',
      (t) => {
        drum(t, 0, 0, 1.42, 1.56, 0.15, 16, 0.03);
        ball(t, -1.02, 0.66, 0, 0.13, 0.8, 10, 5);
      },
      shiny,
    );
    m.part('chrome', (t) => rod(t, v(0, 1.5, 0), v(0, o.h + 0.1, 0), 0.055, 10), shiny);
    m.toy(
      {
        name: 'umbrella',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'There. It’s raining a bit less.',
          'Round to the right for “drizzle”. Left for “bring a towel”.',
          'It’s bad luck to open it indoors. This is indoors. We’re careful.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.25 }, () => {
          m.part(
            'chrome',
            (t) => {
              for (let i = 0; i < 12; i++) {
                const a = (i / 12) * TAU;
                pipe(
                  t,
                  [
                    v(0, o.h, 0),
                    v(cos(a) * o.r * 0.32, o.h - 0.09, sin(a) * o.r * 0.32),
                    v(cos(a) * o.r * 0.56, o.h - 0.32, sin(a) * o.r * 0.56),
                  ],
                  0.018,
                  4,
                );
                rod(t, v(0, o.h - 0.75, 0), v(cos(a) * o.r * 0.32, o.h - 0.1, sin(a) * o.r * 0.32), 0.014, 4);
              }
              drum(t, 0, 0, o.h - 0.85, o.h - 0.68, 0.11, 12, 0.02);
            },
            shiny,
          );
          const line: P2[] = [
            [0.02, o.h + 0.05],
            [o.r * 0.18, o.h - 0.0],
            [o.r * 0.32, o.h - 0.1],
            [o.r * 0.46, o.h - 0.21],
            [o.r * 0.56, o.h - 0.33],
          ];
          for (const odd of [0, 1])
            m.part(
              odd ? o.b : o.a,
              (t) => {
                gores(t, line, 12, odd);
                const q: number[] = [];
                gores(q, line, 12, odd);
                for (let i = 0; i < q.length; i += 9)
                  t.push(
                    q[i]!,
                    q[i + 1]! - 0.01,
                    q[i + 2]!,
                    q[i + 6]!,
                    q[i + 7]! - 0.01,
                    q[i + 8]!,
                    q[i + 3]!,
                    q[i + 4]! - 0.01,
                    q[i + 5]!,
                  );
              },
              { gloss: 0.4 },
            );
        });
        // The crank, at a height for a person.
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 1.05, -0.12], rate: 1 }, () => {
          m.part(
            'poppy',
            (t) => {
              plate(t, 0, 1.05, -0.12, 0.2, 0.06, 18);
            },
            shiny,
          );
          m.part(
            'gold',
            (t) => {
              rod(t, v(0, 1.05, -0.2), v(0.3, 1.05, -0.2), 0.03, 6);
              rod(t, v(0.3, 1.05, -0.2), v(0.3, 1.05, -0.36), 0.035, 7);
              ball(t, 0.3, 1.05, -0.38, 0.05, 1, 8, 5);
            },
            shiny,
          );
        });
      },
    );
    m.solid(-1.12, 0.14, -0.16, 0.16, 2);
    m.place([0.25, 0, -0.95], 'work', 'work', 180);
  },
});

/** One small cloud, on the list as staff. It rains into the pond; it is meant to. */
export const cloud = piece({
  id: 'in_domeshield_cloud',
  name: 'Small cloud',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big a pond', 0.95, 0.5, 1.6, 0.05), y: size('How high', 2.35, 1.4, 3.2, 0.05) },
  build(o, m) {
    m.part(
      'periwinkle',
      (t) => {
        lathe(
          t,
          [
            p(o.r * 1.12, 0),
            p(o.r * 1.18, 0.2),
            p(o.r * 1.1, 0.3),
            p(o.r * 0.98, 0.26),
            p(o.r * 0.95, 0.1),
            p(0, 0.1),
          ],
          30,
        );
      },
      half,
    );
    m.part('pool', (t) => disc(t, 0, 0.21, 0, o.r * 0.98, 28), { ...flat, gloss: 1 });
    m.part(
      'snow',
      (t) => {
        for (const r of [0.34, 0.66]) ring(t, 0.05, 0.217, 0, o.r * r, o.r * (r + 0.035), 24);
      },
      flat,
    );
    m.toy(
      {
        name: 'small cloud',
        on: true,
        sound: 'water',
        says: [
          'It’s house-trained. It rains in the pond.',
          'It followed somebody home.',
          'Its name is Keith.',
        ],
      },
      () => {
        for (let i = 0; i < 14; i++) {
          const [a, r] = [i * 2.4, o.r * (0.15 + ((i * 29) % 60) / 100)];
          m.move({ k: 'ride', way: [0, -(o.y - 0.35), 0], every: 0.9, phase: ((i * 37) % 100) / 100 }, () =>
            m.part(
              'neonblue',
              (t) => {
                const [x, z] = [cos(a) * r, sin(a) * r];
                lathe(t, [p(0, o.y - 0.22), p(0.024, o.y - 0.16), p(0, o.y - 0.02)], 5, x, z);
              },
              { glow: 0.35, casts: false },
            ),
          );
        }
      },
    );
    // The cloud is there whether it rains or not.
    m.move({ k: 'bob', way: [0.1, 0.06, 0], every: 5 }, () => {
      m.part(
        'snow',
        (t) => {
          for (const [x, y, z, r] of [
            [-0.5, 0, 0, 0.32],
            [0, 0.12, 0.05, 0.46],
            [0.5, 0.02, 0, 0.34],
            [-0.2, -0.05, -0.24, 0.3],
            [0.24, -0.04, -0.24, 0.32],
            [0.05, 0.36, 0.05, 0.3],
          ] as const)
            ball(t, x * o.r, o.y + y, z, r, 0.85, 12, 7);
        },
        { gloss: 0.1, crease: 60 },
      );
      m.at({ at: [0.02, o.y + 0.02, 0] }, () => {
        eyes(m, 0.06, -0.52, 0.12, 0.035);
        m.part('coral', (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.22, -0.02, -0.5, 0.05, 0.7, 7, 4);
        });
        m.part(
          'ink',
          (t) => pipe(t, bend([-0.05, 0.0, -0.55], [0, -0.05, -0.56], [0.05, 0.0, -0.55], 4), 0.012, 4),
          flat,
        );
      });
    });
    // A duck, having the time of its life.
    m.toy({ name: 'duck', kind: 'once', secs: 2, sound: 'quack', says: ['Quack. (Lovely weather.)'] }, () =>
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () =>
        m.at({ at: [o.r * 0.5, 0.12, 0], deg: 90, scale: 1.05 }, () =>
          fowl(m, { c: 'sunflower', wing: 'marigold', legs: 0.02 }),
        ),
      ),
    );
    m.solidRound(0, 0, o.r * 1.18, 0.4);
  },
});

/** A cat who doesn't trust any of it, under one of her own. */
export const dryCat = piece({
  id: 'in_domeshield_cat',
  name: 'Very dry cat',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('ink'), a: skin('poppy', 'Umbrella'), b: skin('snow', 'And') },
  build(o, m) {
    m.part(
      'teal',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.46, 22, 0.05);
      },
      matt,
    );
    m.toy(
      {
        name: 'very dry cat',
        kind: 'once',
        secs: 2,
        sound: 'meow',
        says: [
          'She trusts the big one. She just trusts this one more.',
          'Dry since 2019.',
          '“One drop,” she said, “and I write to the mayor.”',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.06, every: 1 }, () => {
          m.at({ at: [0, 0.1, 0], scale: 0.95 }, () =>
            critter(m, {
              c: o.skin,
              belly: 'snow',
              muzzle: 'snow',
              ear: 'cat',
              sit: true,
              arms: 'front',
              tail: 'long',
            }),
          );
          m.part(
            'gold',
            (t) => {
              rod(t, v(0.12, 0.36, -0.3), v(0.06, 1.42, -0.06), 0.016, 5);
            },
            shiny,
          );
          const line: P2[] = [
            [0, 1.52],
            [0.24, 1.46],
            [0.42, 1.34],
            [0.55, 1.14],
          ];
          m.at({ at: [0.05, 0, -0.04] }, () => {
            for (const odd of [0, 1])
              m.part(
                odd ? o.b : o.a,
                (t) => {
                  gores(t, line, 12, odd);
                  const q: number[] = [];
                  gores(q, line, 12, odd);
                  for (let i = 0; i < q.length; i += 9)
                    t.push(
                      q[i]!,
                      q[i + 1]! - 0.01,
                      q[i + 2]!,
                      q[i + 6]!,
                      q[i + 7]! - 0.01,
                      q[i + 8]!,
                      q[i + 3]!,
                      q[i + 4]! - 0.01,
                      q[i + 5]!,
                    );
                },
                half,
              );
            m.part('gold', (t) => ball(t, 0, 1.55, 0, 0.035, 1, 7, 4), shiny);
          });
        }),
    );
  },
});

/** Wellingtons, smallest to largest. The largest has a small person's lunch in it. */
export const wellies = piece({
  id: 'in_domeshield_wellies',
  name: 'Galoshes by size',
  shelf: 'storage',
  zero: 'back',
  solid: 'box',
  params: { n: count('Pairs', 5, 2, 7) },
  build(o, m) {
    const cs = ['sunflower', 'poppy', 'blue', 'leaf', 'flamingo', 'plum', 'teal'];
    const w = o.n * 0.62;
    m.part(
      'larch',
      (t) => {
        bx(t, 0, 0, -0.26, w + 0.1, 0.12, 0.52, 0.03);
      },
      half,
    );
    for (let i = 0; i < o.n; i++) {
      const k = 0.5 + i * 0.2;
      for (const s of [-1, 1])
        m.at({ at: [w / 2 - 0.28 - i * 0.62 + s * 0.11 * k, 0.12, -0.2], scale: k }, () => {
          m.part(
            cs[i % 7]!,
            (t) => {
              lathe(
                t,
                [p(0, 0), p(0.1, 0), p(0.095, 0.2), p(0.115, 0.46), p(0.1, 0.46), p(0.085, 0.3), p(0, 0.3)],
                10,
              );
              egg(t, [0, 0.07, -0.13], 0.095, 0.07, 0.14, 9, 5);
            },
            { gloss: 0.9, crease: 40 },
          );
          m.part('snow', (t) => hoop(t, 0, 0.44, 0, 0.115, 0.018, 12, 4), half);
        });
    }
    m.solid(-w / 2, w / 2, -0.5, 0, 0.7);
  },
});

/** A round table under a parasol of its own, tea for three and a biscuit in a raincoat. */
export const teaTable = piece({
  id: 'in_domeshield_tea',
  name: 'Tea in the dry',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('snow'), cloth: skin('blue', 'Cloth') },
  build(o, m) {
    m.part(
      o.cloth,
      (t) => {
        drum(t, 0, 0, 0.66, 0.72, 0.62, 28, 0.015);
        lathe(t, [p(0.66, 0.42), p(0.63, 0.7)], 28);
      },
      matt,
    );
    m.part(
      o.skin,
      (t) => {
        around(14, 0.65, (x, z) => ball(t, x, 0.42, z, 0.055, 0.8, 6, 4));
        drum(t, 0, 0, 0, 0.05, 0.32, 20, 0.02);
        rod(t, v(0, 0.04, 0), v(0, 0.66, 0), 0.06, 8);
      },
      half,
    );
    m.toy(
      {
        name: 'teapot',
        kind: 'once',
        secs: 2,
        sound: 'glug',
        says: ['It’s raining. It’s Tuesday. It’s tea.', 'One lump, or a puddle?'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.72, 0.1], by: 0.18, every: 1 }, () => {
          m.part(
            'sunflower',
            (t) => {
              ball(t, 0, 0.86, 0.1, 0.16, 0.86, 14, 8);
              pipe(t, [v(0.12, 0.84, 0.1), v(0.24, 0.88, 0.1), v(0.29, 0.98, 0.1)], [0.04, 0.032, 0.024], 7);
              pipe(t, bend([-0.13, 0.93, 0.1], [-0.32, 0.9, 0.1], [-0.13, 0.79, 0.1], 5), 0.018, 5);
              ball(t, 0, 1.02, 0.1, 0.03, 1, 7, 4);
            },
            shiny,
          );
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 5; i++)
                ball(
                  t,
                  -0.1 + i * 0.05,
                  0.86 + (i % 2) * 0.06,
                  -0.045 - (i % 2 ? 0.0 : 0.012),
                  0.018,
                  1,
                  5,
                  3,
                );
            },
            half,
          );
        }),
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, z] of [
          [-0.32, -0.26],
          [0.34, -0.22],
          [0.0, -0.42],
        ] as const) {
          drum(t, x, z, 0.72, 0.735, 0.1, 14, 0.004);
          drum(t, x, z, 0.735, 0.82, 0.05, 12, 0.006, 0.065);
        }
      },
      shiny,
    );
    m.part(
      'waffle',
      (t) => {
        for (const [x, z] of [
          [0.36, 0.2],
          [0.3, 0.32],
          [0.42, 0.33],
        ] as const)
          drum(t, x, z, 0.72, 0.76, 0.07, 12, 0.01);
      },
      matt,
    );
    for (const s of [-1, 1])
      m.at({ at: [s * 1.0, 0, 0.12] }, () => {
        m.part(
          s < 0 ? 'poppy' : 'leaf',
          (t) => {
            drum(t, 0, 0, 0.36, 0.46, 0.24, 18, 0.04);
          },
          matt,
        );
        m.part(
          'larch',
          (t) => around(3, 0.17, (x, z) => rod(t, v(x, 0.38, z), v(x * 1.2, 0, z * 1.2), 0.03, 6), 0.5),
          half,
        );
        m.place([0, 0, 0], 'rest', 'sit', s > 0 ? 90 : -90);
      });
    m.solidRound(0, 0, 0.66, 0.85);
  },
});

/** Umbrellas that aren't wanted, in a stand that is a boot. */
export const stand = piece({
  id: 'in_domeshield_stand',
  name: 'Umbrella stand',
  shelf: 'storage',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.24, 0),
            p(0.26, 0.1),
            p(0.23, 0.35),
            p(0.29, 0.62),
            p(0.25, 0.62),
            p(0.2, 0.3),
            p(0, 0.2),
          ],
          18,
        ),
      shiny,
    );
    for (const [i, c] of ['poppy', 'sunflower', 'violet', 'leaf'].entries())
      m.at({ at: [0, 0.2, 0], deg: i * 90 + 25, lean: 9 }, () => {
        m.part(
          c,
          (t) => lathe(t, [p(0.02, 0.05), p(0.055, 0.5), p(0.07, 0.64), p(0.02, 0.72)], 8, 0, 0.05),
          matt,
        );
        m.part(
          'chestnut',
          (t) =>
            pipe(
              t,
              [
                v(0, 0.7, 0.05),
                v(0, 0.98, 0.05),
                v(0.03, 1.05, 0.05),
                v(0.09, 1.05, 0.05),
                v(0.12, 0.98, 0.05),
              ],
              0.018,
              5,
            ),
          half,
        );
      });
  },
});

/** Puddles, for stepping in. That is what they are for. */
export const puddles = piece({
  id: 'in_domeshield_puddles',
  name: 'Puddles',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { n: count('How many', 3, 1, 5) },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const [x, z, r] = [(i - (o.n - 1) / 2) * 1.25, (i % 2) * 0.7 - 0.3, 0.52 - (i % 3) * 0.07];
      m.at({ at: [x, 0, z] }, () =>
        m.toy(
          {
            name: 'puddle',
            kind: 'once',
            secs: 1,
            tread: true,
            sound: 'splash',
            says: ['Splosh.', 'Again! With both feet.', 'It’s all right, it’s meant to be there.'],
          },
          () => {
            m.part('blue', (t) => blot(t, 0, 0.012, 0, r, i * 2, 20, 0.8), { ...flat, gloss: 1 });
            m.part('pool', (t) => blot(t, 0, 0.02, 0, r * 0.84, i * 2, 20, 0.8), { ...flat, gloss: 1 });
            m.part('snow', (t) => blot(t, -r * 0.3, 0.028, r * 0.25, r * 0.17, 3, 9, 0.6), {
              ...flat,
              gloss: 1,
            });
            appears(m, [0, 0.02, 0], () =>
              m.part(
                'snow',
                (t) => {
                  for (let q = 0; q < 9; q++) {
                    const a = (q / 9) * TAU;
                    pipe(
                      t,
                      [
                        v(cos(a) * r * 0.5, 0.02, sin(a) * r * 0.45),
                        v(cos(a) * r * 0.85, 0.3 + (q % 2) * 0.14, sin(a) * r * 0.75),
                      ],
                      [0.05, 0.016],
                      5,
                    );
                    ball(t, cos(a) * r * 1.05, 0.42 + (q % 2) * 0.16, sin(a) * r * 0.9, 0.032, 1.3, 6, 4);
                  }
                },
                { gloss: 1 },
              ),
            );
          },
        ),
      );
    }
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'domeshield',
  name: 'Under the umbrella',
  w: 10.8,
  d: 9.2,
  h: 3.1,
  shape: 'round',
  floor: 'check',
  paint: { wall: 'sky', wall2: 'powder', floor: 'lagoon', floor2: 'aqua', trim: 'sunflower', wood: 'larch' },
  says: [
    'It’s only raining on the inside.',
    'Whole town dry as toast. Bar one duck, by request.',
    'Leave your wet things by the door. That’s most things.',
    'I wind it. That’s the job. It’s a lovely job.',
    'Forecast: umbrella.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.3, top: 'arch', c: 'poppy' },
    {
      kind: 'window',
      wall: 5,
      along: 0,
      w: 1.2,
      h: 1.2,
      up: 1.2,
      top: 'round',
      bars: 'none',
      c: 'sunflower',
    },
    {
      kind: 'window',
      wall: 9,
      along: 0,
      w: 1.2,
      h: 1.2,
      up: 1.2,
      top: 'round',
      bars: 'none',
      c: 'sunflower',
    },
  ],
  pieces: [
    { p: 'in_domeshield_umbrella', at: [0.4, 0, 0.4] },
    { p: 'in_domeshield_cloud', at: [-2.7, 0, 1.5] },
    { p: 'in_domeshield_wellies', wall: [3, 0], o: { n: 3 } },
    { p: 'in_domeshield_puddles', at: [1.6, 0, -2.3], o: { n: 3 } },
    { p: 'in_domeshield_stand', at: [1.6, 0, -3.5] },
    { p: 'in_domeshield_tea', at: [3.1, 0, 0.6], deg: -10 },
    { p: 'in_domeshield_cat', at: [-2.9, 0, -1.6], deg: 14 },
    { p: 'in_toys_lantern', at: [2.4, 0, -0.6], o: { drop: 0.2, skin: 'poppy', power: 2, s: 1.5 } },
    { p: 'in_toys_lantern', at: [-2.0, 0, -0.7], o: { drop: 0.2, skin: 'poppy', power: 1.8, s: 1.5 } },
    { p: 'in_doormat', at: [0, 0, -4.0], o: { w: 1.3, skin: 'sunflower' } },
  ],
};
export default room;

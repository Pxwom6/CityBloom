import { count, piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  dome,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  v,
  type P2,
} from '../../../../inside/shapes';
import {
  bobbleHat,
  bx,
  egg,
  eyes,
  flat,
  half,
  lit,
  mat,
  matt,
  mouse,
  rod,
  shiny,
  strip,
  toyTank,
  warp,
} from './_toys';

/** The toy garage: tanks that purr, a spanner you can slide down, and seven bobble hats for seven gun barrels. */

/** Round-topped, like a biscuit tin on its side: one rib of the roof, up the wall and over. */
export const arch = piece({
  id: 'in_vehicledepot_arch',
  name: 'Rib of the roof',
  shelf: 'walls',
  zero: 'wall',
  params: { h: size('Height', 3.3, 2, 5, 0.1), skin: skin('sunflower') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, -0.06, 0.26, o.h * 0.8, 0.12, 0.03);
        warp(
          t,
          (q) => bx(q, 0, 0, 0, 0.26, 0.12, 1, 0.03),
          (x, y, z) => {
            const u = z + 0.5;
            return [x, o.h * 0.78 + (1 - (1 - u) * (1 - u)) * o.h * 0.24 + y * 0.6, -0.08 - u * 0.75];
          },
        );
      },
      half,
    );
    m.part(
      'gunmetal',
      (t) => {
        for (let i = 0; i < 6; i++) ball(t, 0, 0.3 + i * 0.42, -0.125, 0.035, 0.8, 6, 4);
      },
      half,
    );
  },
});

/** A tank in for its tea. Tap the bonnet: it purrs. */
export const parked = piece({
  id: 'in_vehicledepot_tank',
  name: 'Tank that purrs',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    a: skin('blue'),
    b: skin('butter', 'And'),
    hat: skin('poppy', 'Hat'),
    asleep: yes('Asleep', false),
    i: count('Which', 0, 0, 5),
  },
  build(o, m) {
    m.part(
      'steel',
      (t) => {
        mat(t, -0.95, 0.95, -1.15, 1.05, 0.01);
      },
      { ...flat, gloss: 0.5 },
    );
    m.toy(
      {
        name: 'tank',
        kind: 'once',
        secs: 3,
        sound: o.asleep ? 'hum' : 'meow',
        says: [
          ['Prrrrrrrr.', 'He likes it just behind the hatch.'],
          ['Prrrr. (He rolled over once. We had to fetch the crane.)', 'She only drinks full-fat oil.'],
          ['Zzzz— prrr— zzzz.', 'Don’t stop. He’ll sulk.'],
        ][o.i % 3]!,
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.035, 0], every: 0.15 }, () =>
          toyTank(m, { c: o.a, c2: o.b, end: 'hat', hat: o.hat, hat2: 'snow', asleep: o.asleep, key: false }),
        );
        for (let i = 0; i < 3; i++)
          m.move(
            { k: 'flicker', at: [(i - 1) * 0.35, 1.7, -0.1], by: 0, rate: 0.5, rise: 0.5 },
            () =>
              m.part(
                'flamingo',
                (t) => {
                  const [x, y, s] = [(i - 1) * 0.35, 1.72 + (i % 2) * 0.1, 0.13];
                  board(
                    t,
                    [
                      p(x, y - s),
                      p(x + s, y + s * 0.15),
                      p(x + s * 0.85, y + s * 0.65),
                      p(x + s * 0.4, y + s * 0.8),
                      p(x, y + s * 0.42),
                      p(x - s * 0.4, y + s * 0.8),
                      p(x - s * 0.85, y + s * 0.65),
                      p(x - s, y + s * 0.15),
                    ],
                    -0.1,
                    0.04,
                    0.01,
                  );
                },
                lit,
              ),
            false,
          );
      },
    );
    m.solid(-0.75, 0.75, -0.9, 0.85, 1.4);
  },
});

/** A spanner four metres long, leaning on the wall end: ladder up the one side, slide down the other. */
export const spanner = piece({
  id: 'in_vehicledepot_spanner',
  name: 'Spanner that is a slide',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    l: size('How long', 3.8, 2.4, 5, 0.1),
    h: size('Height', 1.55, 0.8, 2, 0.05),
    skin: skin('chrome'),
  },
  build(o, m) {
    const l = o.l;
    const top = (z: number) => 0.14 + ((z + l / 2) / l) * (o.h - 0.14);
    // The two jaws and the handle, in one outline laid along z.
    const jaw = (s: number, k: number): P2[] => [
      p(s * 0.36, 0.1 * k),
      p(s * 0.62, 0.36 * k),
      p(s * 0.66, 0.78 * k),
      p(s * 0.42, 1.08 * k),
      p(s * 0.24, 0.92 * k),
      p(s * 0.24, 0.55 * k),
      p(0, 0.42 * k),
    ];
    const outline: P2[] = [
      ...jaw(1, 1).map(([x, y]) => p(x, l / 2 - 0.75 + y)),
      ...jaw(-1, 1)
        .reverse()
        .slice(1)
        .map(([x, y]) => p(x, l / 2 - 0.75 + y)),
      ...[
        p(-0.36, -l / 2 + 0.75),
        p(-0.62, -l / 2 + 0.45),
        p(-0.6, -l / 2 + 0.12),
        p(-0.34, -l / 2 - 0.08),
        p(0.34, -l / 2 - 0.08),
        p(0.6, -l / 2 + 0.12),
        p(0.62, -l / 2 + 0.45),
        p(0.36, -l / 2 + 0.75),
      ],
    ];
    m.part(
      o.skin,
      (t) =>
        warp(
          t,
          (q) => board(q, outline, 0, 0.12, 0.03),
          (x, y, z) => [x, top(y) - z, y],
        ),
      { gloss: 1 },
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const s of [-1, 1])
          facing(
            t,
            [
              v(s * 0.3, top(-l / 2 + 0.8) + 0.004, -l / 2 + 0.8),
              v(s * 0.26, top(-l / 2 + 0.8) + 0.004, -l / 2 + 0.8),
              v(s * 0.26, top(l / 2 - 0.8) + 0.004, l / 2 - 0.8),
              v(s * 0.3, top(l / 2 - 0.8) + 0.004, l / 2 - 0.8),
            ],
            [0, 1, 0],
          );
        facing(
          t,
          round(18, 0.26).map(([a, b]) => v(a, top(-l / 2 + 0.36 + b) + 0.004, -l / 2 + 0.36 + b)),
          [0, 1, 0],
        );
      },
      flat,
    );
    // What it lies on: a jack, and a ladder up to it.
    m.part(
      'poppy',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.32, 0, l / 2 - 1.0), v(s * 0.3, top(l / 2 - 0.9) - 0.1, l / 2 - 0.85), 0.06, 7);
          rod(t, v(s * 0.36, 0, l / 2 + 0.55), v(s * 0.36, o.h + 0.75, l / 2 + 0.2), 0.05, 7);
        }
        for (let i = 0; i < 5; i++) {
          const y = 0.25 + i * ((o.h - 0.15) / 5);
          rod(
            t,
            v(-0.36, y, l / 2 + 0.55 - (y / (o.h + 0.75)) * 0.35),
            v(0.36, y, l / 2 + 0.55 - (y / (o.h + 0.75)) * 0.35),
            0.035,
            6,
          );
        }
      },
      shiny,
    );
    m.part(
      'teal',
      (t) => {
        bx(t, 0, 0, -l / 2 - 0.45, 1.35, 0.16, 0.7, 0.07);
      },
      matt,
    );
    m.toy(
      {
        name: 'spanner slide',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: [
          'Wheeee! Size nineteen.',
          'Every garage has one spanner that’s too big. We made the best of it.',
          'Mind your trousers. It’s been oiled.',
        ],
      },
      () =>
        m.move({ k: 'ride', way: [0, -o.h + 0.12, -l - 0.1], every: 1.5, phase: 0 }, () =>
          m.at({ at: [0, o.h, l / 2 - 0.2], scale: 1.5 }, () => {
            mouse(m, 'mist');
            m.part(
              'blue',
              (t) => {
                dome(t, 0, 0.25, -0.02, 0.066, 0.04, 9, 3);
              },
              half,
            );
          }),
        ),
    );
    m.solid(-0.5, 0.5, 0, l / 2 + 0.6, 1.5);
    m.solid(-0.45, 0.45, -l / 2 + 0.7, 0, 0.7);
  },
});

/** Seven bobble hats, by size, and the wool for the eighth. */
export const knitting = piece({
  id: 'in_vehicledepot_knitting',
  name: 'Knitting, in oil',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('larch') },
  build(o, m) {
    // Seven barrels of a rack, each with its hat on.
    const cs = ['poppy', 'sunflower', 'teal', 'flamingo', 'leaf', 'marigold', 'violet'];
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, 0.35, 3.3, 0.62, 0.42, 0.04);
      },
      half,
    );
    m.part(
      'gunmetal',
      (t) => {
        for (let i = 0; i < 7; i++) {
          const k = 0.78 + i * 0.07;
          rod(t, v((i - 3) * 0.45, 0.6, 0.35), v((i - 3) * 0.45, 0.6 + 0.42 * k, 0.35), 0.1 * k, 9);
        }
      },
      half,
    );
    m.toy(
      {
        name: 'seven bobble hats',
        kind: 'once',
        secs: 2,
        sound: 'pop',
        says: [
          'Seven barrels, seven hats. It keeps the draught out.',
          'Nobody can be cross in a bobble hat. We’ve tried.',
          'The seventh one’s a tea cosy. Don’t tell him.',
        ],
      },
      () => {
        for (let i = 0; i < 7; i++) {
          const k = 0.78 + i * 0.07;
          m.move({ k: 'bob', way: [0, 0.2, 0], every: 0.5, phase: i / 7 }, () =>
            m.at({ at: [(i - 3) * 0.45, 0.6 + 0.34 * k, 0.35] }, () =>
              bobbleHat(m, 0.15 * k, cs[i]!, i % 2 ? 'snow' : 'butter'),
            ),
          );
        }
      },
    );
    m.solid(-1.65, 1.65, 0.12, 0.58, 1.2);
    // The basket: wool, needles, and a scarf that got away.
    m.at({ at: [1.15, 0, -0.35] }, () => {
      m.part(
        'waffle',
        (t) => lathe(t, [p(0, 0), p(0.3, 0), p(0.38, 0.26), p(0.34, 0.26), p(0.28, 0.08), p(0, 0.08)], 16),
        { gloss: 0.05, crease: 30 },
      );
      for (const [i, [x, y, z, r]] of (
        [
          [-0.12, 0.24, 0, 0.17],
          [0.14, 0.24, 0.06, 0.16],
          [0.0, 0.28, -0.15, 0.15],
        ] as const
      ).entries()) {
        m.part(['poppy', 'blue', 'sunflower'][i]!, (t) => ball(t, x, y, z, r, 1, 11, 7), matt);
        m.part(
          ['red', 'navy', 'marigold'][i]!,
          (t) => {
            for (const q of [-1, 0, 1])
              warp(
                t,
                (u) => hoop(u, 0, 0, 0, r * 0.98, 0.012, 14, 3),
                (a, b, c) => [x + a, y + b * 1 + c * (0.3 * q), z + c * (1 - Math.abs(q) * 0.1)],
              );
          },
          matt,
        );
      }
      m.part(
        'steel',
        (t) => {
          rod(t, v(-0.15, 0.3, 0), v(-0.36, 0.72, -0.05), 0.012, 4);
          rod(t, v(-0.05, 0.3, 0.02), v(0.16, 0.76, 0.02), 0.012, 4);
          ball(t, -0.36, 0.73, -0.05, 0.026, 1, 6, 4);
          ball(t, 0.16, 0.77, 0.02, 0.026, 1, 6, 4);
        },
        shiny,
      );
      m.solidRound(0, 0, 0.4, 0.4);
    });
    m.part(
      'poppy',
      (t) =>
        strip(
          t,
          [
            v(0.8, 0.014, -0.4),
            v(0.3, 0.014, -0.62),
            v(-0.3, 0.014, -0.45),
            v(-0.9, 0.014, -0.7),
            v(-1.5, 0.014, -0.55),
          ],
          0.24,
        ),
      { ...flat, gloss: 0 },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 4; i++)
          mat(t, -1.35 + i * 0.6, -1.23 + i * 0.6, -0.72 + (i % 2) * 0.02, -0.46, 0.022);
      },
      flat,
    );
    m.place([0.1, 0, 1.0], 'work', 'work', 0);
  },
});

/** Tank tracks, washed, on the line, with somebody's one sock. */
export const line = piece({
  id: 'in_vehicledepot_line',
  name: 'Tracks drying on the line',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3.4, 1.8, 6, 0.1) },
  build(o, m) {
    const x = o.w / 2;
    const y = (a: number) => -0.18 * (1 - (a / x) * (a / x));
    m.part(
      'snow',
      (t) =>
        pipe(
          t,
          Array.from({ length: 9 }, (_, i) => {
            const a = -x + (i * o.w) / 8;
            return v(a, y(a), -0.3);
          }),
          0.014,
          4,
        ),
      half,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * x, 0, 0), v(s * x, 0, -0.32), 0.03, 6);
        }
      },
      shiny,
    );
    const n = Math.max(2, Math.round(o.w / 0.95));
    m.toy(
      {
        name: 'washing line',
        kind: 'once',
        secs: 2,
        sound: 'swish',
        says: ['Forty degrees. No spin. They’re delicates.', 'One sock. There’s always one sock.'],
      },
      () => {
        for (let i = 0; i < n; i++) {
          const a = (i - (n - 1) / 2) * 0.88;
          m.move(
            { k: 'swing', axis: [1, 0, 0], at: [a, y(a), -0.3], by: 0.12, every: 1, phase: i / n },
            () => {
              if (i === n - 1) {
                m.part(
                  'poppy',
                  (t) => {
                    bx(t, a, y(a) - 0.42, -0.3, 0.17, 0.44, 0.05, 0.03);
                    bx(t, a - 0.1, y(a) - 0.5, -0.3, 0.34, 0.16, 0.05, 0.03);
                  },
                  matt,
                );
                m.part(
                  'snow',
                  (t) => {
                    bx(t, a, y(a) - 0.12, -0.3, 0.19, 0.08, 0.06, 0.02);
                    bx(t, a, y(a) - 0.28, -0.3, 0.18, 0.05, 0.055, 0.02);
                  },
                  matt,
                );
              } else {
                m.part(
                  'gunmetal',
                  (t) => {
                    for (let k = 0; k < 6; k++)
                      bx(t, a, y(a) - 0.14 - k * 0.15, -0.34, 0.38, 0.12, 0.05, 0.015);
                  },
                  half,
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) bx(t, a + s * 0.1, y(a) - 0.92, -0.33, 0.05, 0.94, 0.03, 0.01);
                  },
                  half,
                );
              }
              m.part(
                'sunflower',
                (t) => {
                  for (const s of [-1, 1])
                    bx(t, a + s * (i === n - 1 ? 0.06 : 0.14), y(a) - 0.06, -0.3, 0.04, 0.13, 0.06, 0.012);
                },
                half,
              );
            },
          );
        }
      },
    );
  },
});

/** The oil can, in slippers. It goes round last thing and tucks them in. */
export const can = piece({
  id: 'in_vehicledepot_can',
  name: 'Oil can',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('marigold') },
  build(o, m) {
    m.toy(
      {
        name: 'oil can',
        kind: 'once',
        secs: 2,
        sound: 'glug',
        says: ['A drop behind each ear.', 'It squeaks. It’s the only one here that does.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.2, every: 0.67 }, () => {
          m.part(
            o.skin,
            (t) => {
              lathe(
                t,
                [
                  p(0, 0.12),
                  p(0.4, 0.12),
                  p(0.42, 0.18),
                  p(0.4, 0.3),
                  p(0.14, 0.78),
                  p(0.09, 0.8),
                  p(0, 0.8),
                ],
                20,
              );
              pipe(
                t,
                [v(0, 0.76, 0), v(0.08, 1.08, 0), v(0.3, 1.36, 0), v(0.46, 1.42, 0)],
                [0.075, 0.05, 0.035, 0.022],
                8,
              );
              pipe(t, bend([-0.12, 0.72, 0], [-0.55, 0.78, 0], [-0.36, 0.3, 0], 6), 0.035, 6);
            },
            shiny,
          );
          m.part('poppy', (t) => hoop(t, 0, 0.22, 0, 0.415, 0.03, 22, 5), shiny);
          eyes(m, 0.52, -0.28, 0.09, 0.035);
          m.part(
            'ink',
            (t) => pipe(t, bend([-0.06, 0.4, -0.355], [0, 0.35, -0.38], [0.06, 0.4, -0.355], 4), 0.012, 4),
            flat,
          );
          m.part(
            'flamingo',
            (t) => {
              for (const s of [-1, 1]) {
                egg(t, [s * 0.18, 0.07, -0.12], 0.13, 0.08, 0.2, 10, 5);
              }
            },
            matt,
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.18, 0.14, -0.2, 0.05, 1, 7, 4);
            },
            matt,
          );
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'vehicledepot',
  name: 'Garage that purrs',
  w: 13.4,
  d: 8.6,
  h: 3.4,
  floor: 'check',
  paper: 'half',
  paint: { wall: 'powder', wall2: 'blue', floor: 'slate', floor2: 'stone', trim: 'poppy', wood: 'larch' },
  says: [
    'Scratch him behind the hatch. Go on.',
    'Knit one, purl one, oil one.',
    'Service: tea, a rub down and a new hat.',
    'We don’t say “engine trouble”. We say “tummy”.',
    'That spanner’s for the big nut. The big nut’s my brother.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.6, w: 1.8, h: 2.5, c: 'poppy' },
    { kind: 'window', wall: 'back', along: 0.2, w: 2.2, h: 1.0, up: 1.9, bars: 'grid' },
  ],
  pieces: [
    { p: 'in_vehicledepot_arch', wall: ['back', -5.4] },
    { p: 'in_vehicledepot_arch', wall: ['back', -1.7] },
    { p: 'in_vehicledepot_arch', wall: ['back', 2.0] },
    { p: 'in_vehicledepot_arch', wall: ['back', 5.7] },
    { p: 'in_vehicledepot_line', wall: ['back', -3.6, 2.65], o: { w: 3.2 } },
    {
      p: 'in_vehicledepot_tank',
      at: [4.7, 0, 2.2],
      deg: -14,
      o: { a: 'poppy', b: 'butter', hat: 'teal', i: 0 },
    },
    {
      p: 'in_vehicledepot_tank',
      at: [2.0, 0, 2.4],
      deg: -6,
      o: { a: 'teal', b: 'snow', hat: 'flamingo', i: 1 },
    },
    {
      p: 'in_vehicledepot_tank',
      at: [-0.7, 0, 2.5],
      deg: 4,
      o: { a: 'plum', b: 'sunflower', hat: 'leaf', asleep: true, i: 2 },
    },
    { p: 'in_vehicledepot_spanner', at: [-4.7, 0, 0.8], deg: 30, o: { l: 3.6 } },
    { p: 'in_vehicledepot_knitting', at: [3.5, 0, -1.9], deg: -6 },
    { p: 'in_vehicledepot_can', at: [-1.7, 0, -0.9], deg: 14 },
    { p: 'in_toys_lantern', at: [3.0, 0, 0.2], o: { drop: 0, skin: 'poppy', power: 2.2, s: 1.6 } },
    { p: 'in_toys_lantern', at: [-2.2, 0, 0.6], o: { drop: 0, skin: 'poppy', power: 2.2, s: 1.6 } },
    { p: 'in_doormat', at: [-0.6, 0, -3.8], o: { w: 1.5, skin: 'poppy' } },
  ],
};
export default room;

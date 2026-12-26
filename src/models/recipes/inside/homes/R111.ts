import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type Tris,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  TAU,
  show,
  rod,
  around,
  disc,
  laidOut,
  blot,
  lamp,
  eyes,
  prints,
} from './_terraces';

/** What each pot has to say, where it lands (from the middle of the picture), and what it turns out to have been all along. */
const POTS: { c: string; name: string; to: P2; on?: boolean; says: string[]; make: (t: Tris) => void }[] = [
  {
    c: 'pool',
    name: 'blue paint',
    to: p(0.05, -0.62),
    on: true,
    says: ['Splat. Is it the sea? Is it a mood?', 'Splosh. More sky at the bottom, please.'],
    make: (t) => {
      board(t, blot(1.0, 0, 0, 2, 26, 0.36), 0, 0.012);
      for (const [x, y, r] of [
        [-1.02, 0.22, 0.06],
        [0.98, 0.26, 0.08],
        [0.72, -0.4, 0.05],
      ] as const)
        board(t, round(9, r, x, y), 0, 0.012);
    },
  },
  {
    c: 'sunflower',
    name: 'yellow paint',
    to: p(0.0, 0.05),
    says: ['SPLAT. Hang on. Is that…?', 'It needed more yellow. Everything does.'],
    make: (t) => {
      board(t, blot(0.56, 0.08, -0.12, 5, 24, 0.72), -0.004, 0.012);
      board(t, blot(0.33, -0.42, 0.34, 1, 18), -0.005, 0.012);
      board(t, [p(0.5, -0.02), p(0.88, 0.3), p(0.62, -0.32)], -0.004, 0.012);
      board(t, round(8, 0.05, 0.86, 0.46), 0, 0.012);
    },
  },
  {
    c: 'tomato',
    name: 'red paint',
    to: p(-0.4, 0.33),
    says: ['Splot. It’s very brave.', 'It’s a beak. It was always going to be a beak.'],
    make: (t) => {
      board(t, [p(-0.52, 0.0), p(-0.2, -0.1), p(-0.2, 0.12)], -0.012, 0.012);
      board(t, blot(0.24, 0.1, 0.4, 7, 16, 0.42), -0.012, 0.012);
      board(t, round(9, 0.09, 0.14, 0.52), -0.013, 0.012);
      board(t, round(7, 0.04, -0.5, 0.3), 0, 0.012);
    },
  },
  {
    c: 'leaf',
    name: 'green paint',
    to: p(1.0, -0.18),
    on: true,
    says: ['Flick. Reeds. Or fingers.', 'Slap. It’s called Thursday.'],
    make: (t) => {
      for (const [x, h, k] of [
        [-0.24, 0.62, -0.16],
        [-0.06, 0.92, 0.05],
        [0.14, 0.72, 0.18],
        [0.3, 0.45, 0.24],
      ] as const)
        board(
          t,
          [
            p(x - 0.06, -0.4),
            p(x + 0.06, -0.4),
            p(x + k * 0.6 + 0.05, h * 0.4),
            p(x + k, h - 0.3),
            p(x + k * 0.6 - 0.05, h * 0.4),
          ],
          -0.008,
          0.012,
        );
      board(t, blot(0.2, 0, -0.42, 3, 14, 0.5), -0.008, 0.012);
    },
  },
  {
    c: 'ink',
    name: 'black paint',
    to: p(-0.45, 0.48),
    says: ['Plip. It’s a duck. It was always a duck.', 'One eye. The other’s round the back.'],
    make: (t) => {
      board(t, round(12, 0.085), -0.02, 0.012);
      board(t, [p(-0.02, 0.17), p(0.0, 0.22), p(-0.16, 0.2), p(-0.18, 0.16)], -0.02, 0.012);
      board(t, round(7, 0.03, 0.72, -0.2), -0.02, 0.012);
    },
  },
];
/** The picture as big as the wall, and the five pots it comes out of. */
export const canvas = piece({
  id: 'in_r111_canvas',
  name: 'Picture as big as the wall',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 3.6, 2.6, 5, 0.1), h: size('Height', 2.3, 1.6, 3, 0.1) },
  build(o, m) {
    const [w, y0, y1] = [o.w / 2, 0.42, 0.42 + o.h];
    m.solid(-w, w, -0.3, 0, 1);
    m.solid(-1.45, 1.45, -1.32, -0.92, 0.4);
    m.part(
      'larch',
      (t) => {
        for (const x of [-w * 0.62, w * 0.62]) {
          rod(t, v(x, 0, -0.34), v(x, y1 + 0.14, -0.07), 0.036, 6);
        }
        soft(t, -w * 0.72, w * 0.72, y0 - 0.09, y0 - 0.02, -0.36, -0.16, 0.012);
      },
      satin,
    );
    m.at({ at: [0, y0, -0.24], lean: -3 }, () => {
      m.part('ivory', (t) => soft(t, -w, w, 0, o.h, 0, 0.06, 0.012), { gloss: 0 });
      const mid = o.h / 2;
      // Old tries, very pale.
      m.part(
        'cream',
        (t) => {
          board(t, blot(0.42, -w + 0.7, mid + 0.55, 4, 14), -0.003, 0.003);
          board(t, blot(0.3, w - 0.6, mid - 0.62, 9, 12), -0.003, 0.003);
        },
        flat,
      );
      m.part(
        'shell',
        (t) => {
          board(t, blot(0.34, w - 0.75, mid + 0.62, 6, 14), -0.003, 0.003);
        },
        flat,
      );
      POTS.forEach((q, i) => {
        const x = 1.2 - i * 0.6;
        const [px, py, pz] = [x, 0.05, -0.86];
        m.toy({ name: q.name, on: q.on ?? false, sound: 'splash', says: q.says }, () => {
          // (The splash is made at its pot and flies up to its place, growing as it goes.)
          m.move(
            {
              k: 'open',
              way: [q.to[0] * (w / 1.8) - px, mid + q.to[1] * (o.h / 2.3) - py, -0.012 - pz],
              time: 0.32,
            },
            () =>
              show(m, [px, py, pz], () =>
                m.at({ at: [px, py, pz], scale: Math.min(w / 1.8, o.h / 2.3) }, () => {
                  m.part(q.c, q.make, { ...flat, gloss: 0.7 });
                  corners(m, q.c);
                }),
              ),
          );
          [
            [-0.5, 0.42],
            [0.36, 0.5],
            [0.58, -0.2],
            [-0.62, -0.1],
          ].forEach(([dx, dy], k) =>
            m.move(
              {
                k: 'open',
                way: [q.to[0] + dx! - px, mid + q.to[1] + dy! - py, -0.01 - pz],
                time: 0.3 + k * 0.09,
              },
              () =>
                show(m, [px, py, pz], () =>
                  m.part(q.c, (t) => ball(t, px, py, pz, 0.05 - k * 0.006, 1, 7, 4), shiny),
                ),
            ),
          );
        });
      });
    });
    POTS.forEach((q, i) => {
      const x = 1.2 - i * 0.6;
      m.part(
        i % 2 ? 'chrome' : 'snow',
        (t) => {
          drum(t, x, -1.12, 0, 0.3, 0.17, 13, 0.015);
        },
        satin,
      );
      m.part(
        q.c,
        (t) => {
          disc(t, x, 0.305, -1.12, 0.15, 12);
          board(
            t,
            [
              p(x - 0.09, 0.3),
              p(x + 0.09, 0.3),
              p(x + 0.07, 0.16),
              p(x + 0.045, 0.12),
              p(x + 0.02, 0.19),
              p(x - 0.03, 0.06),
              p(x - 0.07, 0.17),
            ],
            -1.305,
            0.02,
          );
        },
        { ...flat, gloss: 0.9 },
      );
      m.part(
        'gunmetal',
        (t) => pipe(t, bend([x - 0.17, 0.28, -1.12], [x, 0.56, -1.02], [x + 0.17, 0.28, -1.12], 6), 0.01, 4),
        satin,
      );
      if (i % 2 === 0)
        m.at({ at: [x + 0.03, 0.26, -1.1], tip: -18, lean: -10 }, () => {
          m.part('larch', (t) => rod(t, v(0, 0, 0), v(0, 0.36, 0), 0.02, 6), satin);
          m.part('brass', (t) => rod(t, v(0, 0.02, 0), v(0, 0.1, 0), 0.032, 7), shiny);
        });
    });
    // The dust sheet, which is the better picture.
    m.part(
      'linen',
      (t) =>
        laidOut(
          t,
          [p(-w - 0.1, -0.1), p(w + 0.2, -0.05), p(w + 0.05, -1.62), p(0.5, -1.72), p(-w + 0.15, -1.58)],
          0.006,
        ),
      flat,
    );
    POTS.forEach((q, i) =>
      m.part(
        q.c,
        (t) => {
          for (let k = 0; k < 4; k++)
            laidOut(
              t,
              blot(
                0.05 + ((i * 7 + k * 5) % 4) * 0.035,
                -w + 0.3 + ((i * 1.31 + k * 0.97) % (o.w - 0.5)),
                -1.5 + ((i * 0.37 + k * 0.61) % 1.2),
                i + k,
                9,
              ),
              0.009 + i * 0.0006,
            );
        },
        { ...flat, gloss: 0.6 },
      ),
    );
  },
});
/** (So that every splash is as big as every other to a finger, and the pot it is over is the one that answers.) */
const corners = (m: Parameters<typeof show>[0], c: string): void =>
  m.part(
    c,
    (t) => {
      for (const [x, y] of [
        [-1.05, -0.5],
        [1.05, 0.9],
      ] as const)
        box(t, x - 0.001, x + 0.001, y - 0.001, y + 0.001, 0, 0.002);
    },
    flat,
  );

/** A bowl of fruit, who has been sitting for it since the spring. */
export const model = piece({
  id: 'in_r111_model',
  name: 'Model, who is a bowl of fruit',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { cloth: skin('plum') },
  build(o, m) {
    m.solidRound(0, 0, 0.42, 0.8);
    m.part(
      'cream2',
      (t) => {
        soft(t, -0.36, 0.36, 0, 0.1, -0.36, 0.36, 0.02);
        lathe(t, [p(0.28, 0.1), p(0.22, 0.18), p(0.2, 0.62), p(0.28, 0.7), p(0.32, 0.78), p(0, 0.78)], 14);
      },
      satin,
    );
    m.part(
      o.cloth,
      (t) => {
        pipe(
          t,
          [
            v(0.4, 0.82, -0.06),
            v(0.12, 0.8, -0.2),
            v(-0.16, 0.8, -0.24),
            v(-0.34, 0.66, -0.18),
            v(-0.38, 0.3, -0.2),
            v(-0.5, 0.06, -0.34),
          ],
          [0.05, 0.075, 0.08, 0.1, 0.09, 0.14],
          7,
        );
      },
      satin,
    );
    m.toy(
      {
        name: 'model',
        kind: 'once',
        secs: 2.6,
        sound: 'creak',
        says: [
          '“Hold still.” “I am a pear.”',
          'The banana’s got cramp.',
          'Six months, and he’s only done the bowl.',
          '“Can I scratch?” “No.”',
        ],
      },
      () => {
        m.part(
          'lagoon',
          (t) =>
            lathe(
              t,
              [p(0, 0.8), p(0.14, 0.8), p(0.1, 0.86), p(0.3, 1.0), p(0.32, 1.04), p(0.27, 1.02), p(0, 0.94)],
              14,
            ),
          shiny,
        );
        const fruit = (at: [number, number, number], i: number, make: () => void) =>
          m.move(
            { k: 'swing', axis: i % 2 ? [1, 0, 0] : [0, 0, 1], at, by: 0.16, every: 0.7 + i * 0.13 },
            () => m.at({ at }, make),
          );
        fruit([0.0, 0.98, -0.03], 0, () => {
          m.part(
            'pistachio',
            (t) =>
              lathe(t, [p(0, 0), p(0.13, 0.03), p(0.155, 0.13), p(0.1, 0.27), p(0.065, 0.36), p(0, 0.4)], 12),
            satin,
          );
          m.part('bark', (t) => pipe(t, [v(0, 0.38, 0), v(0.03, 0.47, 0.01)], 0.013, 4), matt);
          eyes(m, 0, 0.2, -0.125, 0.05, 0.034);
          m.part('ink', (t) => pipe(t, [v(-0.03, 0.11, -0.15), v(0.03, 0.11, -0.15)], 0.007, 3), flat);
        });
        fruit([0.19, 1.02, -0.02], 1, () => {
          m.part('tomato', (t) => ball(t, 0, 0.06, 0, 0.11, 0.92, 11, 6), shiny);
          m.part(
            'leaf',
            (t) => board(t, [p(0, 0.15), p(0.07, 0.2), p(0.1, 0.17), p(0.05, 0.13)], -0.01, 0.012),
            matt,
          );
          eyes(m, 0, 0.08, -0.1, 0.04, 0.026);
        });
        fruit([-0.18, 1.02, -0.06], 2, () => {
          m.part(
            'sunflower',
            (t) =>
              pipe(
                t,
                [v(0.06, 0.02, -0.08), v(-0.08, 0.0, -0.04), v(-0.19, 0.08, 0.0), v(-0.24, 0.2, 0.02)],
                [0.03, 0.055, 0.052, 0.02],
                7,
              ),
            satin,
          );
          eyes(m, -0.09, 0.05, -0.085, 0.035, 0.022);
        });
        fruit([-0.08, 1.02, 0.14], 3, () =>
          m.part(
            'plum',
            (t) => {
              for (const [x, y] of [
                [0, 0.02],
                [0.07, 0.03],
                [-0.07, 0.03],
                [0.03, 0.09],
                [-0.04, 0.1],
              ] as const)
                ball(t, x, y, 0, 0.045, 1, 7, 4);
            },
            shiny,
          ),
        );
      },
    );
  },
});

/** It is in there somewhere. One only has to take away whatever isn't duck. */
export const marble = piece({
  id: 'in_r111_marble',
  name: 'Duck, half out of its marble',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('snow') },
  build(o, m) {
    m.solid(-0.5, 0.5, -0.42, 0.42, 1);
    m.part(
      'larch',
      (t) => {
        soft(t, -0.5, 0.5, 0.3, 0.38, -0.4, 0.4, 0.015);
        for (const x of [-0.42, 0.42])
          for (const z of [-0.32, 0.32]) soft(t, x - 0.045, x + 0.045, 0, 0.31, z - 0.045, z + 0.045, 0.01);
      },
      satin,
    );
    m.part(
      'mist',
      (t) => lathe(t, [p(0, 0.38), p(0.42, 0.38), p(0.44, 0.6), p(0.36, 0.72), p(0.3, 0.7), p(0, 0.7)], 6),
      { crease: 12, gloss: 0.3 },
    );
    m.part(
      'mist-',
      (t) => {
        for (const [x, z, s] of [
          [0.62, -0.3, 0.1],
          [0.5, -0.5, 0.07],
          [-0.55, -0.45, 0.08],
          [-0.2, -0.55, 0.06],
          [0.1, -0.52, 0.05],
        ] as const)
          soft(t, x - s, x + s, 0, s, z - s * 0.8, z + s * 0.8, 0.02);
      },
      matt,
    );
    m.toy(
      {
        name: 'marble duck',
        kind: 'once',
        secs: 1.6,
        sound: 'thump',
        says: [
          'Tink. Tink. Quack. …Quack?',
          'Take away everything that isn’t duck. That’s all it is.',
          'He started with a horse.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0.8, 0], by: 0.12, every: 0.35 }, () => {
          m.part(
            o.skin,
            (t) => {
              ball(t, 0.02, 0.74, 0.02, 0.29, 0.72, 13, 6);
              ball(t, -0.02, 1.05, -0.12, 0.17, 1, 13, 8);
              pipe(t, [v(-0.02, 1.02, -0.26), v(-0.02, 1.0, -0.38)], [0.07, 0.05], 8);
            },
            { gloss: 0.8 },
          );
          m.part(
            'steel',
            (t) => {
              for (const s of [-1, 1]) ball(t, -0.02 + s * 0.075, 1.09, -0.26, 0.022, 1, 6, 4);
            },
            satin,
          );
        });
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.42, 0.98, -0.05], by: 0.3, every: 0.35 }, () => {
          m.part('larch', (t) => rod(t, v(0.42, 0.98, -0.05), v(0.42, 1.2, -0.05), 0.02, 6), satin);
          m.part('gunmetal', (t) => rod(t, v(0.33, 1.2, -0.05), v(0.51, 1.2, -0.05), 0.045, 7), satin);
        });
        m.part('chrome', (t) => rod(t, v(0.3, 0.9, -0.05), v(0.43, 1.0, -0.05), 0.018, 6), shiny);
      },
    );
  },
});

/** Up to the corners. */
export const ladder = piece({
  id: 'in_r111_ladder',
  name: 'Painty stepladder',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.9, 1, 3, 0.1) },
  build(o, m) {
    const h = o.h;
    m.solid(-0.32, 0.32, -0.42, 0.42, h);
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.3, 0, -0.42), v(s * 0.2, h, -0.04), 0.03, 5);
          rod(t, v(s * 0.3, 0, 0.42), v(s * 0.2, h, 0.04), 0.024, 5);
        }
        soft(t, -0.25, 0.25, h - 0.03, h + 0.02, -0.14, 0.14, 0.01);
        for (let i = 1; i * 0.3 < h - 0.1; i++) {
          const k = (i * 0.3) / h;
          soft(
            t,
            -0.3 + 0.1 * k,
            0.3 - 0.1 * k,
            i * 0.3 - 0.02,
            i * 0.3 + 0.02,
            -0.42 + 0.38 * k - 0.05,
            -0.42 + 0.38 * k + 0.06,
            0.008,
          );
        }
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        box(t, -0.1, 0.05, 0.62, 0.625, -0.36, -0.27);
        disc(t, 0.1, h + 0.024, -0.02, 0.05, 8);
      },
      flat,
    );
    m.part(
      'pool',
      (t) => {
        drum(t, -0.08, 0, h + 0.02, h + 0.2, 0.085, 10, 0.01);
        disc(t, 0.12, 0.925, -0.25, 0.04, 8);
      },
      satin,
    );
  },
});

/** Five people's worth of feet, all his. */
export const feet = piece({
  id: 'in_r111_feet',
  name: 'Footprints in five colours',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    ['tomato', 'sunflower', 'pool', 'leaf', 'plum'].forEach((c, i) => {
      const x = 1.0 - i * 0.5;
      prints(
        m,
        c,
        [p(x, 1.1), p(x * 0.8 - 0.2, 0.2), p(x * 0.3 + (i % 2 ? 0.5 : -0.5), -0.6), p(-0.6 + i * 0.12, -1.5)],
        0.008 + i * 0.0005,
        0.9,
        0.27,
      );
    });
  },
});

/** A lamp for looking at things by. */
export const spot = piece({
  id: 'in_r111_spot',
  name: 'Studio lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('Height', 1.8, 1, 2.6, 0.1),
    skin: skin('gunmetal'),
    aim: size('Aimed down', 40, 0, 90, 5),
  },
  build(o, m) {
    m.solidRound(0, 0, 0.2, 1.8);
    const h = o.h;
    m.part(
      o.skin,
      (t) => {
        around(3, (_, c, s) => rod(t, v(0, 0.5, 0), v(c * 0.36, 0, s * 0.36), 0.02, 5), 0.5);
        rod(t, v(0, 0.45, 0), v(0, h, 0), 0.022, 6);
        drum(t, 0, 0, 0.44, 0.52, 0.05, 8, 0.01);
      },
      satin,
    );
    const [c, s] = [cos((o.aim * TAU) / 360), sin((o.aim * TAU) / 360)];
    lamp(
      m,
      {
        name: 'studio lamp',
        at: [0, h - 0.25 - s * 0.3, -0.15 - c * 0.5],
        c: 'butter',
        power: 1.5,
        reach: 5.2,
        says: [
          'Clunk. North light, please. Failing that, this.',
          'Everything looks like a masterpiece now. Even the sink.',
        ],
      },
      () => {
        m.at({ at: [0, h, 0], lean: -o.aim }, () => {
          m.part(
            'tomato',
            (t) => {
              const q: Tris = [];
              lathe(
                q,
                [
                  p(0, -0.16),
                  p(0.08, -0.15),
                  p(0.1, 0),
                  p(0.24, 0.24),
                  p(0.22, 0.24),
                  p(0.08, 0.02),
                  p(0, 0.02),
                ],
                14,
              );
              for (let i = 0; i < q.length; i += 3) t.push(q[i]!, q[i + 2]!, -q[i + 1]!);
            },
            satin,
          );
          m.part('bulb', (t) => ball(t, 0, 0, -0.13, 0.085, 1, 9, 6), { glow: 1, casts: false });
        });
      },
    );
  },
});

/** The artists' studios. It has been called Untitled for a year, and it was a duck the whole time. */
const room: RoomRecipe = {
  v: 1,
  id: 'R111',
  name: 'Artists’ studios',
  w: 9,
  d: 6,
  h: 3.4,
  yaw: -0.22,
  floor: 'boards',
  dim: 0.4,
  paint: { floor: 'cream', floor2: 'biscuit', wood: 'larch', trim: 'snow', wall: 'periwinkle' },
  openings: [
    { kind: 'door', wall: 'front', along: -0.9, w: 1.25, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 1.6, w: 1.8, h: 1.6, up: 0.8, bars: 'grid' },
    { kind: 'window', wall: 'right', along: -0.75, w: 2.7, h: 2.15, up: 0.95, bars: 'grid' },
  ],
  pieces: [
    { p: 'in_r111_canvas', wall: ['back', -0.35], o: { w: 4.2, h: 2.5 } },
    { p: 'in_r111_ladder', at: [-2.45, 0, 2.05], deg: -14 },
    { p: 'in_r111_feet', at: [-0.1, 0, 0.15] },
    { p: 'in_r111_model', at: [-2.75, 0, 0.6], deg: -12 },
    { p: 'in_easel', at: [-1.6, 0, 0.15], deg: 70, o: { c: 'leaf', c2: 'tomato' } },
    { p: 'in_r111_spot', at: [-3.95, 0, 2.3], deg: -38, o: { h: 2.1, aim: 35 } },
    { p: 'in_r111_spot', at: [2.45, 0, 2.35], deg: 30, o: { h: 1.9, aim: 40 } },
    { p: 'in_r111_marble', at: [3.55, 0, 2.2], deg: 8 },
    { p: 'in_counter', wall: ['right', 1.65], o: { w: 1.9, skin: 'tomato', has: 'both' } },
    {
      p: 'in_bed',
      wall: ['left', 0.55],
      o: { w: 1.5, l: 1.9, quilt: 'sunflower', pattern: 'patch', head: 'bars', skin: 'gunmetal' },
    },
    { nook: 'bed', wall: ['left', -1.15] },
    { nook: 'table', at: [-2.4, 0, -1.7] },
    { nook: 'fond', at: [1.5, 0, 0.95], deg: 30 },
    { nook: 'pet', at: [0.9, 0, 0.1], deg: -20 },
    { p: 'in_doormat', at: [-0.9, 0, -2.6], o: { skin: 'plum' } },
    { nook: 'two', at: [1.15, 0.02, -1.2] },
  ],
};
export default room;

import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import { count, piece, size, skin, yes } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  TAU,
  rod,
  rope,
  around,
  disc,
  laidOut,
  ring,
  lamp,
  curled,
  mouse,
  flower,
  block,
  roundWalls,
  sheet,
} from './_terraces';

const BLUE = 'blue';
/** The inside of a blue cup: a gold line, a flower, a bird who is coming the other way, and how deep the tea was. */
export const china = piece({
  id: 'in_r112_2_china',
  name: 'China wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 2, 0.4, 5, 0.01),
    h: size('Height', 3.3, 1.5, 5, 0.05),
    of: count('Painted with', 0, 0, 3),
    hole: yes('Leave room for a window', false),
  },
  build(o, m) {
    const w = o.w / 2 + 0.012;
    m.part(
      'snow',
      (t) => {
        for (const [y0, y1] of [
          [o.h - 0.26, o.h - 0.22],
          [0.86, 0.9],
        ] as const)
          box(t, -w, w, y0, y1, -0.008, 0, ['z+']);
        const n = Math.max(1, Math.round(o.w / 0.42));
        for (let i = 0; i < n; i++)
          board(t, round(12, 0.115, -o.w / 2 + ((i + 0.5) * o.w) / n, o.h - 0.13), -0.008, 0.008);
      },
      flat,
    );
    m.part(
      BLUE,
      (t) => {
        const n = Math.max(1, Math.round(o.w / 0.42));
        for (let i = 0; i < n; i++)
          board(t, round(10, 0.06, -o.w / 2 + ((i + 0.5) * o.w) / n, o.h - 0.13), -0.012, 0.004);
      },
      flat,
    );
    // The gold line, and the tide mark: it was fuller.
    m.part('gold', (t) => box(t, -w, w, o.h - 0.42, o.h - 0.35, -0.012, 0, ['z+']), shiny);
    m.part(
      'amber',
      (t) => {
        const n = 8;
        const y = (x: number) => 0.3 + 0.022 * sin(x * 5 + o.of);
        for (let i = 0; i < n; i++) {
          const [a, b] = [-w + (i * 2 * w) / n, -w + ((i + 1) * 2 * w) / n];
          board(t, [p(a, 0), p(b, 0), p(b, y(b)), p(a, y(a))], -0.007, 0.006);
        }
      },
      flat,
    );
    if (o.hole) return;
    const at = o.h * 0.56;
    m.at({ at: [0, at, 0] }, () => {
      if (o.of % 2 === 0) {
        m.part(
          'snow',
          (t) => {
            board(t, flower(8, 0.3, 0, 0.12), -0.01, 0.01);
            pipe(t, [v(0, -0.12, -0.008), v(-0.05, -0.4, -0.008), v(0.02, -0.62, -0.008)], 0.016, 4);
            for (const [x, y, s] of [
              [-0.03, -0.3, 1],
              [-0.02, -0.46, -1],
              [0.0, -0.55, 1],
            ] as const)
              board(
                t,
                [p(x, y), p(x + s * 0.13, y + 0.03), p(x + s * 0.3, y + 0.17), p(x + s * 0.1, y + 0.14)]
                  .sort(() => 0)
                  .slice(),
                -0.008,
                0.008,
              );
            for (const s of [-1, 1])
              if (o.w > 1.3) {
                board(t, flower(6, 0.13, s * 0.52, -0.22 + s * 0.1), -0.008, 0.008);
                board(t, round(7, 0.04, s * 0.62, 0.32), -0.008, 0.008);
              }
          },
          flat,
        );
        m.part('periwinkle', (t) => board(t, flower(8, 0.18, 0, 0.12), -0.014, 0.004), flat);
        m.part(
          BLUE,
          (t) => {
            board(t, round(10, 0.075, 0, 0.12), -0.017, 0.003);
            for (const s of [-1, 1])
              if (o.w > 1.3) board(t, round(8, 0.045, s * 0.52, -0.22 + s * 0.1), -0.011, 0.003);
          },
          flat,
        );
      } else {
        m.part(
          'snow',
          (t) => {
            // A bird, and a little boat under it.
            board(
              t,
              [p(-0.3, 0.2), p(-0.12, 0.12), p(0.12, 0.14), p(0.36, 0.3), p(0.1, 0.32), p(-0.16, 0.3)],
              -0.009,
              0.009,
            );
            board(t, [p(-0.06, 0.26), p(0.1, 0.26), p(0.2, 0.52), p(0.02, 0.44)], -0.012, 0.01);
            board(t, [p(-0.28, -0.42), p(0.28, -0.42), p(0.38, -0.27), p(-0.38, -0.27)], -0.009, 0.009);
            board(t, [p(-0.02, -0.25), p(0.22, -0.23), p(-0.02, 0.02)], -0.009, 0.009);
            for (const x of [-0.42, 0, 0.42])
              pipe(
                t,
                bend([x - 0.16, -0.5, -0.006], [x, -0.44, -0.006], [x + 0.16, -0.5, -0.006], 4),
                0.012,
                3,
              );
          },
          flat,
        );
        m.part(BLUE, (t) => board(t, round(6, 0.018, -0.2, 0.225), -0.013, 0.004), flat);
      }
    });
  },
});

/** A cat's face in tea leaves, as [x, z]: round, two ears, two eyes, a nose and whiskers. */
const CAT: readonly P2[] = (() => {
  const line = (a: P2, b: P2, n: number): P2[] =>
    Array.from({ length: n }, (_, i) =>
      p(a[0] + ((b[0] - a[0]) * i) / Math.max(1, n - 1), a[1] + ((b[1] - a[1]) * i) / Math.max(1, n - 1)),
    );
  const half = [
    ...Array.from({ length: 11 }, (_, i) => {
      const a = ((i + 0.5) / 11 - 0.5) * (TAU / 2);
      return p(cos(a) * 0.72, sin(a) * 0.6 - 0.12);
    }),
    ...line(p(0.66, 0.3), p(0.58, 0.84), 4),
    ...line(p(0.44, 0.7), p(0.24, 0.5), 2),
    p(0.27, 0.04),
    p(0.31, 0.04),
    ...line(p(0.44, -0.24), p(1, -0.16), 3),
    p(0.035, -0.2),
    p(0.1, -0.36),
  ];
  return [-1, 1].flatMap((s) => half.map(([x, z]) => p(x * s, z)));
})();
/**
 * What's left in the bottom, for reading, and a saucer either side to stir it with. Whoever stands on one gets half a
 * cat. Two people, one each, get the cat.
 */
export const leaves = piece({
  id: 'in_r112_2_leaves',
  name: 'Tea leaves, and two saucers to stir them',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.25, 0.6, 2.5, 0.05) },
  build(o, m) {
    const k = o.r;
    for (const [r, e] of [
      [1.14, 0.035],
      [1.24, 0.02],
      [0.5, 0.014],
    ] as const)
      m.part('crema', (t) => ring(t, 0, 0.006, 0, k * r, k * r + e, 36), flat);
    const saucers = m.toys.length;
    for (const s of [1, -1])
      m.toy(
        {
          name: s > 0 ? 'one saucer' : 'the other saucer',
          kind: 'once',
          secs: 7,
          sound: 'swish',
          tread: true,
          then: [['meow', 0.9, s > 0 ? 0 : 4]],
          says: [
            'That’s half a cat. The other half’s over there.',
            'A saucer each, and you’ll get the whole cat.',
            'You’re going to meet a cat. You’ve got a cat.',
            'They’ve never been wrong. They’ve been vague.',
          ],
        },
        () => {
          const x = s * (k * 1.24 + 0.46);
          m.part(
            'snow',
            (t) => lathe(t, [p(0, 0.012), p(0.26, 0.012), p(0.4, 0.05), p(0.41, 0.035), p(0.3, 0)], 22, x),
            { ...shiny, pad: true },
          );
          m.part('snow', (t) => disc(t, x, 0.014, 0, 0.29, 20), shiny);
          m.part(BLUE, (t) => ring(t, x, 0.034, 0, 0.3, 0.345, 20), flat);
          m.part(
            'coral',
            (t) => {
              disc(t, x, 0.0165, -0.045, 0.075, 12);
              for (const [a, b] of [
                [-0.1, 0.03],
                [-0.035, 0.085],
                [0.035, 0.085],
                [0.1, 0.03],
              ] as const)
                disc(t, x + a, 0.0165, b, 0.031, 8);
            },
            flat,
          );
          CAT.forEach(([cx, cz], i) => {
            if (cx * s < 0) return;
            // (Until somebody stirs, they lie about anywhere.)
            const [far, a] = [Math.sqrt((i + 0.5) / CAT.length) * 0.98, i * 2.4 + 0.7];
            const [ax, az] = [cos(a) * far, sin(a) * far];
            m.move({ k: 'open', way: [(cx - ax) * k, 0, (cz - az) * k], time: 0.5 + (i % 5) * 0.12 }, () =>
              m.at({ at: [ax * k, 0.011, az * k], deg: (i * 53) % 60 }, () =>
                m.part(
                  i % 3 ? 'choc' : 'bark',
                  (t) => {
                    const e = 0.112 * k;
                    facing(
                      t,
                      [
                        v(-e, 0, 0),
                        v(-e * 0.2, 0.004, e * 0.55),
                        v(e, 0, e * 0.1),
                        v(e * 0.1, 0.004, -e * 0.5),
                      ],
                      [0, 1, 0],
                    );
                  },
                  flat,
                ),
              ),
            );
          });
        },
      );
    m.pair(saucers, saucers + 1, {
      then: [
        ['meow', 1.2, 7],
        ['cheer', 1.5],
      ],
      says: [
        'That’s a WHOLE cat! It takes two.',
        'The leaves have spoken. They said meow.',
        'You’re going to meet a cat. Oh. There it is.',
      ],
    });
  },
});

/** A spoon as long as a bus, and the lumps one climbs to get to the top of it. */
export const spoon = piece({
  id: 'in_r112_2_spoon',
  name: 'Spoon to slide down',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    // Lumps: three steps up, then the slide out along −x.
    const lumps = [
      [0, 0.3],
      [0, 0.6],
      [0, 0.9],
    ] as const;
    lumps.forEach(([, y], i) => {
      const z = 0.6 - i * 0.6;
      for (let j = 0; j <= i; j++) sugar(m, 0.62, j * 0.3, z, 0.58, 0.3, i + j);
      m.step(0.33, 0.91, z - 0.29, z + 0.29, y);
    });
    const way: V3[] = [
      v(0.95, 1.32, -0.6),
      v(0.62, 1.06, -0.6),
      v(0.3, 0.9, -0.6),
      v(-0.2, 0.52, -0.6),
      v(-0.8, 0.2, -0.6),
      v(-1.15, 0.11, -0.6),
    ];
    m.toy(
      {
        name: 'spoon',
        kind: 'once',
        secs: 1.8,
        sound: 'whee',
        says: ['Wheee! Clink.', 'One lump, or two?', 'Polished by trousers.'],
      },
      () => {
        m.part(
          'chrome',
          (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                way.map(([x, y, z]) => v(x, y + 0.045, z + s * 0.17)),
                0.04,
                6,
              );
            for (let i = 0; i + 1 < way.length; i++) {
              const [a, b] = [way[i]!, way[i + 1]!];
              sheet(t, [
                v(a[0], a[1] + 0.01, a[2] - 0.17),
                v(b[0], b[1] + 0.01, b[2] - 0.17),
                v(b[0], b[1] + 0.01, b[2] + 0.17),
                v(a[0], a[1] + 0.01, a[2] + 0.17),
              ]);
            }
            const q: Tris = [];
            lathe(
              q,
              [
                p(0, 0.03),
                p(0.24, 0.05),
                p(0.36, 0.13),
                p(0.38, 0.15),
                p(0.35, 0.16),
                p(0.22, 0.085),
                p(0, 0.065),
              ],
              22,
            );
            for (let i = 0; i < q.length; i += 3) t.push(-1.55 + q[i]! * 1.35, q[i + 1]!, -0.6 + q[i + 2]!);
            ball(t, 1.0, 1.36, -0.6, 0.14, 0.4, 10, 5);
          },
          shiny,
        );
        m.move({ k: 'open', way: [-1.95, -0.72, 0], time: 1.1 }, () =>
          m.at({ at: [0.38, 0.94, -0.6], deg: 90 }, () => mouse(m, 'mist', 'tomato', 1.5)),
        );
      },
    );
    m.solid(-2.05, 0.3, -0.98, -0.22, 0.35);
    m.place([0.62, 0.9, -0.6], 'play', 'stand', 90);
  },
});

/** One lump. */
function sugar(m: RoomMaker, x: number, y: number, z: number, w: number, h: number, seed: number): void {
  m.at({ at: [x, y, z], deg: ((seed * 37) % 7) - 3 }, () => {
    m.part('snow', (t) => soft(t, -w / 2, w / 2, 0.004, h - 0.004, -w / 2, w / 2, 0.035), { gloss: 0.3 });
    m.part(
      'milk',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const [a, b] = [((i * 0.37 + seed * 0.21) % 0.8) - 0.4, ((i * 0.23 + seed * 0.33) % 0.7) + 0.15];
          box(t, a * w - 0.018, a * w + 0.018, b * h - 0.018, b * h + 0.018, -w / 2 - 0.006, -w / 2 + 0.01);
        }
      },
      { ...flat, gloss: 1 },
    );
  });
}

/** Lumps again, for sitting on. It lasts longer if nobody brings a drink. */
export const sofa = piece({
  id: 'in_r112_2_sofa',
  name: 'Sugar-lump sofa',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Lumps long', 3, 2, 5), skin: skin('tomato', 'Cushions') },
  build(o, m) {
    const e = 0.6;
    const w = (o.n * e) / 2;
    m.solid(-w - 0.3, w + 0.3, -0.42, 0.42, 0.9);
    for (let i = 0; i < o.n; i++) {
      const x = -w + e * (i + 0.5);
      sugar(m, x, 0, -0.1, e, 0.4, i);
      sugar(m, x + 0.02, 0.4, 0.22, e - 0.04, 0.46, i + 4);
      m.place([x, 0.4, -0.12], 'rest', 'sit');
    }
    for (const s of [-1, 1]) sugar(m, s * (w + 0.18), 0, 0, 0.42, 0.62, s + 8);
    for (const [x, tip, c] of [
      [-w + 0.2, 10, o.skin],
      [w - 0.18, -12, BLUE],
    ] as const)
      m.at({ at: [x, 0.42, 0.0], tip, lean: 14 }, () =>
        m.part(c, (t) => soft(t, -0.18, 0.18, 0, 0.34, -0.07, 0.05, 0.05), matt),
      );
  },
});

/** A nap, brewing. It floats. */
export const teabag = piece({
  id: 'in_r112_2_teabag',
  name: 'Teabag to sleep on',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('ivory') },
  build(o, m) {
    m.solid(-0.5, 0.5, -0.42, 0.42, 0.4);
    m.part('crema', (t) => ring(t, 0, 0.008, 0, 0.7, 0.735, 24), flat);
    m.toy(
      {
        name: 'cat on a teabag',
        kind: 'once',
        secs: 3,
        sound: 'snore',
        says: [
          'Shh. He’s brewing.',
          'Four minutes, or he gets bitter.',
          'He floats. He says it’s all in the whiskers.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0], by: 0.13, every: 1.3 }, () =>
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 2.4 }, () => {
            m.part(o.skin, (t) => soft(t, -0.56, 0.56, 0.02, 0.2, -0.46, 0.46, 0.09), matt);
            m.part(
              'umber',
              (t) => {
                for (let i = 0; i < 18; i++)
                  disc(t, ((i * 0.37) % 0.86) - 0.43, 0.203, ((i * 0.23) % 0.68) - 0.34, 0.026, 5);
              },
              flat,
            );
            m.at({ at: [0.03, 0.2, 0.02], deg: 0 }, () => curled(m, 'tabby', 1.35));
          }),
        );
      },
    );
    rope(m, [v(-0.5, 0.16, -0.4), v(-0.72, 0.02, -0.62), v(-0.5, 0.012, -0.86)], 'snow', 0.012);
    m.at({ at: [-0.42, 0.012, -0.9], deg: 24, lean: 90 }, () => {
      m.part('coral', (t) => soft(t, -0.13, 0.13, -0.16, 0.13, -0.012, 0.012, 0.006), matt);
      m.part('snow', (t) => board(t, flower(5, 0.07, 0, -0.02), -0.018, 0.018), flat);
    });
  },
});

/** The pot. Somebody has done it up: a front door, two windows, and the lid for a hat. The steam is real. */
export const teapot = piece({
  id: 'in_r112_2_teapot',
  name: 'Teapot somebody lives in',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 2, 0.5, 2.6, 0.05), skin: skin('snow') },
  build(o, m) {
    m.solidRound(0, 0, 0.44 * o.s, 0.9 * o.s);
    m.at({ scale: o.s }, () => {
      m.part(
        o.skin,
        (t) => {
          lathe(
            t,
            [
              p(0, 0.02),
              p(0.24, 0.02),
              p(0.37, 0.16),
              p(0.43, 0.38),
              p(0.38, 0.58),
              p(0.24, 0.71),
              p(0.22, 0.66),
              p(0, 0.6),
            ],
            26,
          );
          pipe(
            t,
            [v(-0.36, 0.3, 0), v(-0.53, 0.37, 0), v(-0.6, 0.57, 0), v(-0.72, 0.7, 0)],
            [0.12, 0.085, 0.055, 0.05],
            10,
          );
          pipe(t, bend([0.39, 0.54, 0], [0.82, 0.52, 0], [0.4, 0.2, 0], 9), 0.042, 8);
        },
        shiny,
      );
      m.part(
        BLUE,
        (t) => {
          lathe(t, [p(0.24, 0.012), p(0.262, 0.03), p(0.255, 0.05)], 20);
          lathe(t, [p(0.262, 0.695), p(0.256, 0.722), p(0.235, 0.715)], 20);
          for (const a of [82, -62, 118]) {
            const [x, z] = [sin((a * TAU) / 360) * 0.43, -cos((a * TAU) / 360) * 0.43];
            for (let i = 0; i < 5; i++) {
              const q = (i * TAU) / 5;
              ball(
                t,
                x + cos(q) * 0.055 * (z / 0.43),
                0.4 + sin(q) * 0.055,
                z - (cos(q) * 0.055 * x) / 0.43,
                0.034,
                1,
                6,
                3,
              );
            }
          }
        },
        satin,
      );
      m.part(
        'gold',
        (t) => {
          for (const a of [82, -62, 118])
            ball(t, sin((a * TAU) / 360) * 0.45, 0.4, -cos((a * TAU) / 360) * 0.45, 0.024, 1, 6, 4);
          ball(t, 0.045, 0.27, -0.452, 0.013, 1, 6, 4);
        },
        shiny,
      );
      // Number one, Teapot Row.
      m.part(
        'coral',
        (t) => {
          board(
            t,
            [
              p(-0.1, 0.1),
              p(0.1, 0.1),
              p(0.1, 0.33),
              p(0.06, 0.4),
              p(0, 0.425),
              p(-0.06, 0.4),
              p(-0.1, 0.33),
            ],
            -0.44,
            0.14,
          );
          soft(t, -0.15, 0.15, 0, 0.06, -0.56, -0.2, 0.015);
        },
        satin,
      );
      m.part('snow', (t) => laidStep(t), satin);
      const pane = (deg: number, make: () => void) => m.at({ at: [0, 0.42, 0], deg }, make);
      for (const deg of [33, -33])
        pane(deg, () =>
          m.part(
            'gold',
            (t) => {
              const n = 14;
              pipe(
                t,
                Array.from({ length: n + 1 }, (_, i) =>
                  v(cos((i * TAU) / n) * 0.088, sin((i * TAU) / n) * 0.088, -0.422),
                ),
                0.014,
                5,
              );
              box(t, -0.008, 0.008, -0.085, 0.085, -0.434, -0.424);
              box(t, -0.085, 0.085, -0.008, 0.008, -0.434, -0.424);
            },
            shiny,
          ),
        );
      for (const deg of [33, -33])
        pane(deg, () => m.part('navy', (t) => board(t, round(12, 0.085, 0, 0), -0.424, 0.02), shiny));
      lamp(
        m,
        {
          name: 'teapot windows',
          at: [0, 0.5, -0.95],
          c: 'flame',
          power: 1.5,
          reach: 5,
          says: ['Somebody’s in.', 'She’s having people round. For tea.'],
        },
        () => {
          for (const deg of [33, -33])
            pane(deg, () => m.part('bulb', (t) => board(t, round(12, 0.083, 0, 0), -0.428, 0.004), lit));
        },
      );
      m.toy(
        {
          name: 'teapot',
          kind: 'once',
          secs: 3.4,
          sound: 'pop',
          then: [
            ['squeak', 0.4],
            ['steam', 0.9],
          ],
          says: [
            '“Morning! You live in a CUP?”',
            '“Two bedrooms and a spout.”',
            '“I’d ask you in, but it’s wet.”',
            '“Knock next time. I was in the bath.”',
          ],
        },
        () => {
          m.move({ k: 'open', way: [0, 0.46, -0.06], time: 0.25 }, () =>
            m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.5, every: 1.1 }, () =>
              m.at({ at: [0, 0.3, 0] }, () => mouse(m, 'mist', 'coral', 1.75)),
            ),
          );
          // (The lid is on a hinge. It was a pull, but that let the cat in.)
          m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.71, 0.24], by: 1.75, time: 0.22 }, () => {
            m.part(
              o.skin,
              (t) =>
                lathe(
                  t,
                  [p(0, 0.7), p(0.235, 0.7), p(0.24, 0.725), p(0.2, 0.79), p(0.08, 0.84), p(0, 0.845)],
                  20,
                ),
              shiny,
            );
            m.part(
              'coral',
              (t) => {
                ball(t, 0, 0.885, 0, 0.06, 1, 10, 6);
                lathe(t, [p(0.21, 0.778), p(0.175, 0.808), p(0.16, 0.8)], 20);
              },
              satin,
            );
          });
        },
      );
      for (let i = 0; i < 4; i++)
        m.move({ k: 'ride', way: [i % 2 ? 0.1 : -0.1, 0.5, 0], every: 3, phase: i / 4 }, () =>
          m.move({ k: 'flicker', at: [-0.72, 0.78, 0], by: 0.3, rate: 0.33, rise: 0.001 }, () =>
            m.part('cloud', (t) => ball(t, -0.74, 0.78, 0, 0.07, 1, 7, 5), {
              clear: true,
              casts: false,
              gloss: 0,
            }),
          ),
        );
    });
  },
});
/** A letterbox and a doormat's worth of white. */
function laidStep(t: Tris): void {
  box(t, -0.045, 0.045, 0.2, 0.222, -0.446, -0.43);
  box(t, -0.09, 0.09, 0.06, 0.064, -0.54, -0.45);
}

/** A biscuit, for a table. Somebody couldn't wait. */
export const biscuit = piece({
  id: 'in_r112_2_biscuit',
  name: 'Biscuit table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.55, 0.3, 1.2, 0.05) },
  build(o, m) {
    const { r } = o;
    m.solidRound(0, 0, r, 0.5);
    const edge: P2[] = [];
    for (let i = 0; i < 40; i++) {
      const a = (i * TAU) / 40;
      const bite = Math.max(
        0,
        1 - Math.sqrt((cos(a) - 0.75) * (cos(a) - 0.75) + (sin(a) + 0.66) * (sin(a) + 0.66)) / 0.42,
      );
      edge.push(
        p(cos(a) * r * (1 + (i % 2) * 0.05 - bite * 0.42), sin(a) * r * (1 + (i % 2) * 0.05 - bite * 0.42)),
      );
    }
    m.part(
      'biscuit',
      (t) => {
        for (const [y0, y1] of [
          [0.3, 0.38],
          [0.42, 0.5],
        ] as const) {
          facing(
            t,
            edge.map(([x, z]) => v(x, y1, z)),
            [0, 1, 0],
          );
          edge.forEach(([x, z], i) => {
            const [x1, z1] = edge[(i + 1) % edge.length]!;
            facing(t, [v(x, y0, z), v(x1, y0, z1), v(x1, y1, z1), v(x, y1, z)], [x, 0, z]);
          });
        }
      },
      { gloss: 0.1, crease: 40 },
    );
    m.part(
      'jam',
      (t) => {
        drum(t, 0, 0, 0.37, 0.43, r * 0.62, 18, 0.01);
        board(t, [p(0, 0), p(0.001, 0), p(0, 0.001)], 0.4, 0.001);
      },
      shiny,
    );
    m.part('jam', (t) => laidOut(t, heartOn(r * 0.34), 0.503), { ...flat, gloss: 1 });
    m.part(
      'crust',
      (t) => {
        for (let i = 0; i < 9; i++)
          disc(t, cos(i * 0.7) * r * 0.74, 0.503, sin(i * 0.7) * r * 0.74 * (i === 8 ? 0.4 : 1), 0.022, 6);
        for (const [x, z] of [
          [0.5, -0.5],
          [0.62, -0.38],
          [0.42, -0.62],
        ] as const)
          block(t, x * r * 2, 0, z * r * 2, 0.05, 0.03, 0.04, 0.01);
      },
      matt,
    );
    m.part(
      'larch',
      (t) =>
        around(3, (_, c, s) =>
          rod(t, v(c * r * 0.4, 0.3, s * r * 0.4), v(c * r * 0.7, 0, s * r * 0.7), 0.03, 6),
        ),
      satin,
    );
  },
});
const heartOn = (s: number): P2[] => [
  p(0, -s),
  p(s * 0.7, -s * 0.2),
  p(s * 0.95, s * 0.35),
  p(s * 0.5, s * 0.8),
  p(0, s * 0.4),
  p(-s * 0.5, s * 0.8),
  p(-s * 0.95, s * 0.35),
  p(-s * 0.7, -s * 0.2),
];

const [W, D] = [8.6, 7];
const WINDOWS = [7, 10];
/** The bottom cup of the pile. One gets used to the slope, and to being stirred. */
const room: RoomRecipe = {
  v: 1,
  id: 'R112-2',
  name: 'Pile of teacups',
  w: W,
  d: D,
  h: 3.3,
  shape: 'round',
  floor: 'carpet',
  paper: 'plain',
  dim: 0.25,
  paint: {
    floor: 'amber',
    floor2: 'honey',
    wood: 'larch',
    trim: 'snow',
    wall: BLUE,
    one: 'coral',
    two: BLUE,
    three: 'snow',
  },
  says: [
    'Somebody upstairs is having sugar.',
    'It’s all right till the handle turns.',
    'The mouse has more rooms than we do.',
    'Mind the biscuit. It’s load-bearing.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.4, h: 2.3, top: 'arch', c: 'coral' },
    { kind: 'window', wall: 7, along: 0, w: 1.2, h: 1.3, up: 1.1, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 10, along: 0, w: 1.1, h: 1.2, up: 1.2, top: 'round', bars: 'cross' },
  ],
  pieces: [
    ...roundWalls(W, D).map(({ i, l }) => ({
      p: 'in_r112_2_china',
      wall: [i, 0, 0] as [number, number, number],
      o: { w: Math.round(l * 100) / 100, h: 3.3, of: i % 4, hole: WINDOWS.includes(i) },
    })),
    { p: 'in_r112_2_leaves', at: [-0.05, 0, -0.4], o: { r: 1.2 } },
    { p: 'in_r112_2_spoon', at: [-0.6, 0, 2.55], deg: -2 },
    { p: 'in_r112_2_teapot', at: [1.2, 0, 2.15], deg: -8, o: { s: 2 } },
    { p: 'in_r112_2_sofa', at: [3.15, 0, 1.05], deg: 66, o: { n: 2, skin: 'coral' } },
    { p: 'in_r112_2_teabag', at: [-1.2, 0, -2.15], deg: 24 },
    { p: 'in_pendant', at: [-1.95, 0, 0.6], o: { drop: 0.45, kind: 'teacup', skin: 'coral' } },
    { p: 'in_counter', wall: [11, 0.1], o: { w: 1.7, skin: 'coral', has: 'both' } },
    { nook: 'pet', at: [-3.2, 0, 1.5], deg: -50 },
    { nook: 'table', at: [2.2, 0, -1.6], deg: 20 },
    {
      p: 'in_bed',
      wall: [4, 0.25],
      o: { w: 1.5, l: 1.85, quilt: 'coral', pattern: 'dots', head: 'round', skin: 'snow' },
    },
    { nook: 'bed', wall: [2, 0.25] },
    { p: 'in_doormat', at: [0, 0, -3.05], o: { skin: 'coral' } },
  ],
};
export default room;

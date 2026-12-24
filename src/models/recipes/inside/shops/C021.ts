import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  box,
  cos,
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
import { bow, facing2, flat, matt, mouse, satin, shiny, tillOn } from './_folk';

/** The gift shop: you are in the box. The ribbon goes all the way round you, and so, soon, will the paper. */

const PAPERS = [
  ['teal', 'butter'],
  ['sunflower', 'tomato'],
  ['flamingo', 'snow'],
  ['blue', 'sunflower'],
  ['leaf', 'snow'],
  ['plum', 'flamingo'],
  ['tomato', 'snow'],
  ['lagoon', 'coral'],
] as const;

/** A parcel: its zero under its middle. */
function parcel(
  m: RoomMaker,
  w: number,
  h: number,
  d: number,
  k: number,
  how: 'bow' | 'plain' | 'open' = 'bow',
): void {
  const [c, r] = PAPERS[k % PAPERS.length]!;
  m.part(c, (t) => soft(t, -w / 2, w / 2, 0, h, -d / 2, d / 2, Math.min(0.02, w * 0.05)), { gloss: 0.5 });
  const b = Math.min(w, d) * 0.09;
  m.part(
    r,
    (t) => {
      soft(t, -b, b, -0.001, h + 0.006, -d / 2 - 0.006, d / 2 + 0.006, 0.004);
      soft(t, -w / 2 - 0.006, w / 2 + 0.006, -0.001, h + 0.006, -b, b, 0.004);
    },
    shiny,
  );
  // The paper has spots on it, or stripes.
  m.part(
    `${c}+`,
    (t) => {
      for (let i = 0; i < 8; i++) {
        const [x, y] = [(speck(i, k) - 0.5) * w * 0.82, (0.12 + speck(i, k + 3) * 0.76) * h];
        if (Math.abs(x) < b * 1.8) continue;
        board(t, round(8, w * 0.045, x, y), -d / 2 - 0.004, 0.008);
      }
    },
    flat,
  );
  if (how === 'bow') m.at({ at: [0, h + 0.01, 0], lean: 62 }, () => bow(m, r, w * 0.62, 0.35));
}

/** The ribbon, up the wall and along it, crossing where the bow is. */
export const ribbonWall = piece({
  id: 'in_c021_ribbon',
  name: 'Ribbon round the wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 6, 1, 12, 0.1),
    h: size('Height', 3.6, 2, 5, 0.1),
    at: size('Crosses at', 0, -5, 5, 0.1),
    up: size('How high along', 1.9, 0.5, 4, 0.1),
    tied: size('Bow', 0, 0, 3, 0.1),
    skin: skin('tomato'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        box(t, o.at - 0.24, o.at + 0.24, 0, o.h, -0.03, 0, ['z+', 'y-']);
        box(t, -o.w / 2, o.w / 2, o.up - 0.24, o.up + 0.24, -0.026, 0, ['z+']);
      },
      { gloss: 0.8, crease: 0 },
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        for (const s of [-1, 1]) {
          box(t, o.at + s * 0.17 - 0.015, o.at + s * 0.17 + 0.015, 0, o.h, -0.036, -0.02, ['z+', 'y-']);
          box(t, -o.w / 2, o.w / 2, o.up + s * 0.17 - 0.015, o.up + s * 0.17 + 0.015, -0.036, -0.02, ['z+']);
        }
      },
      { gloss: 0.8, crease: 0 },
    );
    if (o.tied > 0)
      m.toy(
        {
          name: 'bow',
          kind: 'once',
          secs: 2,
          sound: 'swish',
          says: [
            'Don’t pull it! We’d all fall out.',
            'It’s holding the walls up. And our spirits.',
            'Finger here, please. No, here.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [o.at, o.up, 0], by: 0.05, every: 0.4 }, () =>
            m.at({ at: [o.at, o.up, -0.04] }, () => bow(m, o.skin, o.tied, 0.62)),
          ),
      );
  },
});

/** And under your feet, because it goes the whole way round. */
export const ribbonFloor = piece({
  id: 'in_c021_under',
  name: 'Ribbon underfoot',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 8.1, 1, 12, 0.1),
    d: size('Depth', 5.9, 1, 12, 0.1),
    x: size('Crosses at, across', 0, -5, 5, 0.1),
    z: size('Crosses at, along', 0, -5, 5, 0.1),
    skin: skin('tomato'),
  },
  build(o, m) {
    const flatOn = (t: Tris, x: number, z: number, w: number, d: number, y: number) =>
      facing(
        t,
        [
          v(x - w / 2, y, z - d / 2),
          v(x + w / 2, y, z - d / 2),
          v(x + w / 2, y, z + d / 2),
          v(x - w / 2, y, z + d / 2),
        ],
        [0, 1, 0],
      );
    m.part(
      o.skin,
      (t) => {
        flatOn(t, o.x, 0, 0.48, o.d, 0.006);
        flatOn(t, 0, o.z, o.w, 0.48, 0.008);
      },
      { gloss: 0.8, casts: false, crease: 0 },
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        for (const s of [-1, 1]) {
          flatOn(t, o.x + s * 0.17, 0, 0.03, o.d, 0.011);
          flatOn(t, 0, o.z + s * 0.17, o.w, 0.03, 0.013);
        }
      },
      { gloss: 0.8, casts: false, crease: 0 },
    );
  },
});

/** Six boxes in a box. */
export const nested = piece({
  id: 'in_c021_nested',
  name: 'Another one in it',
  shelf: 'show',
  zero: 'middle',
  params: { s: size('The biggest', 1.05, 0.7, 1.4, 0.05) },
  build(o, m) {
    const sizes = [1, 0.8, 0.62, 0.46, 0.32, 0.2].map((k) => k * o.s);
    m.toy(
      {
        name: 'parcel',
        kind: 'switch',
        sound: 'pop',
        says: [
          'Another one in it. And in that. And in that.',
          'It’s a very small duck. It’s what you asked for.',
          'It’s the thought that counts. Six thoughts, one duck.',
          'Put it all back? You put it all back.',
        ],
      },
      () => {
        let y = 0;
        sizes.forEach((s, i) => {
          const h = s * 0.8;
          const [c, r] = PAPERS[[6, 0, 1, 5, 4, 2][i]!]!;
          // Each stands inside the last until it is let up to stand on it.
          const inside = 0.03 + i * 0.012;
          const put = () =>
            m.at({ at: [0, inside, 0], deg: i * 9 }, () => {
              m.part(
                c,
                (t) => {
                  box(t, -s / 2, s / 2, 0, h, -s / 2, s / 2, ['y+']);
                },
                { crease: 0, gloss: 0.4 },
              );
              m.part(
                `${c}-`,
                (t) =>
                  facing(
                    t,
                    [
                      v(-s / 2, h * 0.86, -s / 2),
                      v(s / 2, h * 0.86, -s / 2),
                      v(s / 2, h * 0.86, s / 2),
                      v(-s / 2, h * 0.86, s / 2),
                    ],
                    [0, 1, 0],
                  ),
                flat,
              );
              m.part(
                r,
                (t) => {
                  const b = s * 0.09;
                  box(t, -b, b, 0, h, -s / 2 - 0.008, s / 2 + 0.008, ['y+', 'y-']);
                  box(t, -s / 2 - 0.008, s / 2 + 0.008, 0, h, -b, b, ['y+', 'y-']);
                },
                { crease: 0, gloss: 0.8 },
              );
              if (i === 0) {
                // The lid of the first, put to one side when it opens.
                m.move({ k: 'open', way: [s * 0.86, -h * 0.98, s * 0.1], time: 0.4 }, () => {
                  m.part(
                    `${c}+`,
                    (t) => soft(t, -s * 0.54, s * 0.54, h - 0.03, h + 0.13, -s * 0.54, s * 0.54, 0.02),
                    satin,
                  );
                  m.part(
                    r,
                    (t) => {
                      const b = s * 0.09;
                      soft(t, -b, b, h - 0.035, h + 0.137, -s * 0.547, s * 0.547, 0.01);
                      soft(t, -s * 0.547, s * 0.547, h - 0.035, h + 0.137, -b, b, 0.01);
                    },
                    shiny,
                  );
                  m.at({ at: [0, h + 0.14, 0], lean: 62 }, () => bow(m, r, s * 0.6, 0.35));
                });
              }
            });
          if (i === 0) put();
          else m.move({ k: 'open', way: [0, y - inside, 0], time: 0.3 + i * 0.22 }, put);
          y += h * 0.86;
        });
        // And, at last.
        m.move({ k: 'open', way: [0, y - 0.1, 0], time: 1.75 }, () =>
          m.at({ at: [0, 0.1, 0], deg: 20, scale: 1.15 }, () => {
            m.part(
              'sunflower',
              (t) => {
                ball(t, 0, 0.055, 0.01, 0.06, 0.82, 10, 6);
                ball(t, 0, 0.125, -0.025, 0.042, 1, 9, 5);
                pipe(t, [v(0, 0.065, 0.055), v(0, 0.1, 0.09)], [0.03, 0.008], 6);
              },
              shiny,
            );
            m.part('marigold', (t) => soft(t, -0.018, 0.018, 0.112, 0.126, -0.09, -0.055, 0.005), satin);
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.02, 0.138, -0.06, 0.007, 1, 5, 3);
              },
              shiny,
            );
          }),
        );
      },
    );
    m.place([-0.95, 0, -0.35], 'look', 'stand', -110);
  },
});

/** The wrapping machine. It does not discriminate. */
export const wrapper = piece({
  id: 'in_c021_wrapper',
  name: 'Wrapping machine',
  shelf: 'work',
  zero: 'back',
  params: { w: size('Width', 2.6, 2, 4, 0.1) },
  build(o, m) {
    const { w } = o;
    m.part(
      'teal',
      (t) => {
        soft(t, -0.62, 0.62, 0, 1.95, -0.92, -0.06, 0.06);
      },
      satin,
    );
    m.part(
      'teal-',
      (t) => {
        soft(t, -w / 2, w / 2, 0.42, 0.56, -0.84, -0.18, 0.03);
        for (const x of [-1, 1])
          for (const z of [-0.76, -0.26])
            pipe(t, [v(x * (w / 2 - 0.12), 0, z), v(x * (w / 2 - 0.12), 0.44, z)], 0.045, 7);
      },
      satin,
    );
    m.toy(
      {
        name: 'wrapping machine',
        on: true,
        sound: 'belt',
        says: [
          'It’s done the chair. It’s doing the lamp next.',
          'Stand still for more than a minute and you’re a present.',
          'We’ve lost the off switch. It’s wrapped.',
          'It did the cat. The cat’s delighted.',
        ],
      },
      () => {
        // Two rolls of paper on top, going round.
        for (const [x, a, b] of [
          [-0.3, 'tomato', 'snow'],
          [0.3, 'sunflower', 'teal'],
        ] as const) {
          m.move({ k: 'spin', axis: [0, 0, 1], at: [x, 2.12, 0], rate: x < 0 ? 0.5 : -0.5 }, () => {
            m.part(a, (t) => pipe(t, [v(x, 2.12, -0.86), v(x, 2.12, -0.12)], 0.21, 14), { gloss: 0.5 });
            m.part(
              b,
              (t) => {
                for (let i = 0; i < 5; i++) {
                  const an = i * 1.2566;
                  soft(
                    t,
                    x + cos(an) * 0.205 - 0.025,
                    x + cos(an) * 0.205 + 0.025,
                    2.12 + sin(an) * 0.205 - 0.025,
                    2.12 + sin(an) * 0.205 + 0.025,
                    -0.84,
                    -0.14,
                    0.008,
                  );
                }
              },
              flat,
            );
            m.part('crust', (t) => pipe(t, [v(x, 2.12, -0.93), v(x, 2.12, -0.05)], 0.06, 9));
          });
        }
        m.part(
          'chrome',
          (t) => {
            for (const x of [-0.58, 0.58]) soft(t, x - 0.03, x + 0.03, 1.9, 2.18, -0.6, -0.4, 0.01);
          },
          shiny,
        );
        // Its face: a dial, two lamps, and a mouth full of paper.
        m.part('cream2', (t) => board(t, round(16, 0.19, 0, 1.5), -0.95, 0.04, 0.01), satin);
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.44, 0], by: 0.8, every: 0.9 }, () =>
          m.part(
            'tomato',
            (t) => board(t, [p(-0.02, 1.42), p(0.02, 1.42), p(0.005, 1.64), p(-0.005, 1.64)], -0.965, 0.012),
            flat,
          ),
        );
        for (const s of [-1, 1])
          m.move({ k: 'flicker', at: [s * 0.38, 1.6, -0.94], by: 0.14, rate: 1.5 }, () =>
            m.part(s < 0 ? 'neongreen' : 'neonyellow', (t) => ball(t, s * 0.38, 1.6, -0.94, 0.07, 1, 9, 5), {
              glow: 0.9,
            }),
          );
        // What comes out: things, wrapped. (It rides from one side to the other, behind the cabinet’s middle.)
        for (let i = 0; i < 4; i++)
          m.move({ k: 'ride', way: [-(w - 0.4), 0, 0], every: 10, phase: i / 4 }, () =>
            m.at({ at: [w / 2 - 0.2, 0.56, -0.5] }, () =>
              i % 2 ? parcel(m, 0.34, 0.24, 0.34, i + 1) : wrappedThing(m, i),
            ),
          );
      },
    );
    m.part(
      'chrome',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(
            t,
            [
              v(s * 0.63, 0.58, -0.86),
              v(s * 0.63, 1.12, -0.86),
              v(s * 0.63, 1.12, -0.16),
              v(s * 0.63, 0.58, -0.16),
            ],
            0.035,
            6,
          );
        }
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1])
          facing(
            t,
            [
              v(s * 0.626, 0.56, -0.86),
              v(s * 0.626, 1.12, -0.86),
              v(s * 0.626, 1.12, -0.16),
              v(s * 0.626, 0.56, -0.16),
            ],
            [s, 0, 0],
          );
      },
      flat,
    );
    m.place([w / 2 - 0.25, 0, -1.3], 'work', 'work', 180);
  },
});
/** A thing you can still tell, wrapped: a kettle, or a bat. */
function wrappedThing(m: RoomMaker, i: number): void {
  const [c, r] = PAPERS[(i + 6) % 8]!;
  if (i === 0) {
    m.part(
      c,
      (t) => {
        lathe(t, [p(0, 0), p(0.15, 0), p(0.17, 0.1), p(0.12, 0.24), p(0.03, 0.27), p(0, 0.3)], 9);
        pipe(t, [v(0.14, 0.09, 0), v(0.25, 0.22, 0)], [0.05, 0.03], 6);
        pipe(t, bend([-0.12, 0.22, 0], [-0.3, 0.2, 0], [-0.15, 0.06, 0], 4), 0.028, 5);
      },
      { gloss: 0.4, crease: 12 },
    );
    m.at({ at: [0, 0.3, 0], lean: 50 }, () => bow(m, r, 0.22, 0.4));
  } else {
    m.part(c, (t) => pipe(t, [v(-0.22, 0.08, 0), v(0, 0.08, 0), v(0.24, 0.07, 0)], [0.04, 0.045, 0.085], 7), {
      gloss: 0.4,
      crease: 12,
    });
    m.at({ at: [-0.05, 0.13, 0], lean: 50 }, () => bow(m, r, 0.2, 0.4));
  }
}

/** The chair. It was only standing there. */
export const chair = piece({
  id: 'in_c021_chair',
  name: 'Wrapped chair',
  shelf: 'seats',
  zero: 'middle',
  params: { k: count('Paper', 2, 0, 7) },
  build(o, m) {
    const [c, r] = PAPERS[o.k]!;
    m.part(
      c,
      (t) => {
        for (const x of [-1, 1])
          for (const z of [-1, 1])
            pipe(
              t,
              [v(x * 0.25, 0, z * 0.24), v(x * 0.24, 0.22, z * 0.22), v(x * 0.25, 0.44, z * 0.23)],
              [0.055, 0.042, 0.06],
              6,
            );
        soft(t, -0.32, 0.32, 0.4, 0.52, -0.31, 0.31, 0.05);
        soft(t, -0.31, 0.31, 0.48, 1.18, 0.2, 0.33, 0.06);
        for (const s of [-1, 1])
          pipe(
            t,
            bend([s * 0.31, 0.92, 0.24], [s * 0.38, 0.86, -0.05], [s * 0.32, 0.5, -0.24], 5),
            [0.05, 0.045, 0.05],
            6,
          );
      },
      { gloss: 0.6, crease: 18 },
    );
    m.part(
      r,
      (t) => {
        soft(t, -0.045, 0.045, 0.44, 0.53, -0.325, 0.3, 0.008);
        soft(t, -0.045, 0.045, 0.5, 1.19, 0.185, 0.345, 0.008);
        soft(t, -0.325, 0.325, 0.83, 0.92, 0.185, 0.345, 0.008);
      },
      shiny,
    );
    m.toy(
      {
        name: 'chair',
        kind: 'once',
        secs: 1.5,
        sound: 'match',
        says: ['Rustle.', 'Happy birthday. It’s a chair. Act surprised.', 'You can’t sit quietly on it.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.88, 0], by: 0.1, every: 0.25 }, () =>
          m.at({ at: [0, 0.875, 0.18] }, () => bow(m, r, 0.42, 0.5)),
        ),
    );
    m.place([0, 0.52, -0.02], 'rest', 'sit', 0);
  },
});

/** Ribbon by the yard, on reels, a few ends hanging. */
export const reels = piece({
  id: 'in_c021_reels',
  name: 'Wall of ribbon',
  shelf: 'shop',
  zero: 'wall',
  params: { n: count('Across', 4, 2, 7), rows: count('Down', 3, 1, 5) },
  build(o, m) {
    const S = 0.44;
    const w = o.n * S;
    const cs = ['tomato', 'teal', 'sunflower', 'plum', 'leaf', 'flamingo', 'blue', 'marigold'];
    m.part(
      'larch',
      (t) => {
        for (let j = 0; j < o.rows; j++)
          pipe(
            t,
            [
              v(-w / 2 - 0.06, (0.5 - j) * S + ((o.rows - 1) * S) / 2 - 0.2, -0.17),
              v(w / 2 + 0.06, (0.5 - j) * S + ((o.rows - 1) * S) / 2 - 0.2, -0.17),
            ],
            0.025,
            6,
          );
        for (const s of [-1, 1])
          soft(
            t,
            s * (w / 2 + 0.08) - 0.03,
            s * (w / 2 + 0.08) + 0.03,
            (-o.rows * S) / 2,
            (o.rows * S) / 2 + 0.1,
            -0.22,
            0,
            0.012,
          );
      },
      satin,
    );
    const row = (j: number, on: boolean) => {
      const y = (0.5 - j) * S + ((o.rows - 1) * S) / 2 - 0.2;
      for (let i = 0; i < o.n; i++) {
        const x = (i + 0.5) * S - w / 2;
        const c = cs[(i * 3 + j * 2) % 8]!;
        const make = () => {
          m.part(c, (t) => pipe(t, [v(x - 0.11, y, -0.17), v(x + 0.11, y, -0.17)], 0.13, 12), shiny);
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(x + s * 0.11, y, -0.17), v(x + s * 0.13, y, -0.17)], 0.155, 12);
            },
            satin,
          );
        };
        if (on) m.move({ k: 'spin', axis: [1, 0, 0], at: [0, y, -0.17], rate: 0.9 }, make);
        else make();
        const l = 0.16 + speck(i, j + 4) * 0.36;
        m.part(
          `${c}+`,
          (t) => {
            const q = [v(x, y, -0.305), v(x, y - l * 0.5, -0.32), v(x + 0.03, y - l, -0.29)];
            for (let k = 0; k < 2; k++)
              facing2(t, [
                v(q[k]![0] - 0.085, q[k]![1], q[k]![2]),
                v(q[k]![0] + 0.085, q[k]![1], q[k]![2]),
                v(q[k + 1]![0] + 0.085, q[k + 1]![1], q[k + 1]![2]),
                v(q[k + 1]![0] - 0.085, q[k + 1]![1], q[k + 1]![2]),
              ]);
          },
          { ...flat, gloss: 0.8 },
        );
      }
    };
    for (let j = 1; j < o.rows; j++) row(j, false);
    m.toy(
      {
        name: 'ribbon',
        kind: 'once',
        secs: 2,
        sound: 'whirr',
        says: ['How much would you like? Too late.', 'By the yard, or by the panic.'],
      },
      () => row(0, true),
    );
  },
});

/** Balloons, and what they have got hold of. */
export const balloons = piece({
  id: 'in_c021_balloons',
  name: 'Balloons with a passenger',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { h: size('How high', 2.1, 1.4, 3.5, 0.1) },
  build(o, m) {
    const { h } = o;
    m.toy(
      {
        name: 'balloons',
        kind: 'once',
        secs: 4,
        sound: 'squeak',
        says: ['Going up! Hats, coats, ceiling.', 'He only wanted the one.', 'Light as a mouse.'],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.55, 0], time: 1.6 }, () =>
          m.move({ k: 'bob', way: [0, 0.12, 0], every: 2.4 }, () => {
            const at: [V3, string][] = [
              [v(-0.24, h + 0.05, 0), 'tomato'],
              [v(0.24, h, 0.04), 'sunflower'],
              [v(0, h + 0.36, 0.05), 'teal'],
              [v(-0.05, h - 0.14, -0.24), 'flamingo'],
              [v(0.3, h + 0.42, -0.1), 'blue'],
            ];
            for (const [q, c] of at) {
              m.part(
                c,
                (t) => {
                  ball(t, q[0], q[1], q[2], 0.215, 1.18, 13, 8);
                  lathe(t, [p(0.045, q[1] - 0.29), p(0, q[1] - 0.24)], 6, q[0], q[2]);
                },
                { gloss: 1 },
              );
              m.part('snow', (t) => ball(t, q[0] - 0.08, q[1] + 0.1, q[2] - 0.17, 0.028, 1.6, 6, 3), {
                glow: 0.4,
              });
            }
            m.part('ink', (t) => {
              for (const [q] of at) pipe(t, [v(q[0], q[1] - 0.28, q[2]), v(0, 0.92, 0)], 0.006, 3);
            });
            m.at({ at: [0, 0.62, 0.02] }, () => {
              mouse(m, 'mist', 1.5);
              m.part('mist', (t) => {
                for (const s of [-1, 1]) pipe(t, [v(s * 0.08, 0.16, -0.05), v(0, 0.36, -0.02)], 0.022, 5);
              });
              m.at({ at: [0, 0.21, -0.12] }, () => bow(m, 'tomato', 0.16, 0));
            });
          }),
        ),
    );
  },
});

/** The counter: one long present, not to be opened till the 25th. */
export const counter = piece({
  id: 'in_c021_counter',
  name: 'Parcel counter',
  shelf: 'shop',
  zero: 'middle',
  params: { w: size('Width', 2, 1.4, 3, 0.1), k: count('Paper', 0, 0, 7) },
  build(o, m) {
    parcel(m, o.w, 0.92, 0.72, o.k, 'plain');
    m.at({ at: [o.w / 2 - 0.4, 0.925, 0] }, () =>
      tillOn(m, 'tomato', [
        'Ker-ching. Shall I take the price off? It’s wrapped.',
        'Is it a present? Is it for me?',
      ]),
    );
    m.at({ at: [-o.w / 2 + 0.36, 0.925, 0.02], deg: 16 }, () => parcel(m, 0.4, 0.26, 0.32, 3));
    m.at({ at: [-o.w / 2 + 0.36, 1.19, 0.02], deg: -14 }, () => parcel(m, 0.24, 0.18, 0.22, 2));
    // The sticky tape, stuck.
    m.at({ at: [0.05, 0.93, -0.12], deg: 20 }, () => {
      m.part('ink', (t) => soft(t, -0.12, 0.12, 0, 0.09, -0.05, 0.05, 0.02), satin);
      m.part(
        'butter',
        (t) =>
          pipe(
            t,
            Array.from({ length: 13 }, (_, i) =>
              v(cos((i / 12) * 6.28318) * 0.055, 0.12 + sin((i / 12) * 6.28318) * 0.055, 0),
            ),
            0.026,
            5,
          ),
        shiny,
      );
    });
    m.place([0.1, 0, 0.8], 'serve', 'serve', 0);
    m.place([0, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** A heap of them. */
export const heap = piece({
  id: 'in_c021_heap',
  name: 'Heap of presents',
  shelf: 'show',
  zero: 'middle',
  params: { n: count('How many', 7, 3, 12), seed: count('Whose', 1, 1, 20) },
  build(o, m) {
    const spots: [number, number, number, number, number, number][] = [
      [-0.42, 0, 0.18, 0.62, 0.5, 0.55],
      [0.3, 0, 0.2, 0.72, 0.62, 0.6],
      [-0.1, 0, -0.38, 0.5, 0.36, 0.44],
      [0.55, 0, -0.32, 0.34, 0.34, 0.34],
      [-0.36, 0.5, 0.2, 0.42, 0.34, 0.4],
      [0.3, 0.62, 0.2, 0.5, 0.3, 0.46],
      [-0.08, 0.36, -0.36, 0.3, 0.22, 0.3],
      [0.3, 0.92, 0.2, 0.28, 0.26, 0.28],
      [-0.62, 0, -0.3, 0.3, 0.24, 0.3],
      [-0.36, 0.84, 0.2, 0.24, 0.18, 0.24],
      [0.55, 0.34, -0.32, 0.2, 0.18, 0.2],
      [0.05, 0, 0.62, 0.3, 0.3, 0.3],
    ];
    for (let i = 0; i < o.n; i++) {
      const [x, y, z, w, h, d] = spots[i]!;
      m.at({ at: [x, y, z], deg: (speck(i, o.seed) - 0.5) * 36 }, () =>
        parcel(m, w, h, d, i * 3 + o.seed, i > 2 ? 'bow' : 'plain'),
      );
    }
  },
});

/** Tissue paper, scrunched, along the foot of a wall; and bits of it everywhere. */
export const tissue = piece({
  id: 'in_c021_tissue',
  name: 'Tissue paper',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 6, 1, 10, 0.1), d: size('Depth', 4, 1, 8, 0.1), n: count('Bits', 40, 10, 90) },
  build(o, m) {
    ['coral', 'snow', 'butter', 'mintice', 'flamingo'].forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let i = k; i < o.n; i += 5) {
            const [x, z, a, l] = [
              (speck(i, 1) - 0.5) * o.w,
              (speck(i, 2) - 0.5) * o.d,
              speck(i, 3) * 6.28,
              0.1 + speck(i, 4) * 0.14,
            ];
            const [c1, s1] = [cos(a), sin(a)];
            const q: P2[] = [p(-l, -0.03), p(l, -0.045), p(l * 0.9, 0.04), p(-l * 0.8, 0.05)];
            facing(
              t,
              q.map(([u, w], j) =>
                v(x + u * c1 - w * s1, 0.012 + (j === 1 ? 0.035 : 0), z + u * s1 + w * c1),
              ),
              [0, 1, 0],
            );
          }
        },
        { ...matt, casts: false, crease: 0 },
      ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C021',
  name: 'Gift shop',
  w: 8.2,
  d: 6,
  h: 3.6,
  yaw: -0.22,
  floor: 'carpet',
  paper: 'dots',
  paint: {
    floor: 'icing',
    floor2: 'icing',
    wall: 'cream2',
    wall2: 'icing',
    trim: 'tomato',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'It’s for my sister. She’s got one. She’s got two now.',
    'Is it breakable? It is if you shake it like that.',
    'We’re in a box. It’s somebody’s birthday. Shh!',
    'Surprise! Sorry. I do that at everybody.',
    'Gift-wrapped? Everything’s gift-wrapped. Look at Colin.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -2.4, w: 1.4, h: 2.5, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 1.2, w: 3, h: 1.8, up: 0.7 },
    { kind: 'window', wall: 'right', along: 1.4, w: 1.3, h: 1.5, up: 1.05, c: 'teal' },
  ],
  pieces: [
    { p: 'in_c021_ribbon', wall: ['back', 0], o: { w: 8.1, h: 3.6, at: 0.4, up: 2.1, tied: 2.1 } },
    { p: 'in_c021_ribbon', wall: ['right', 0], o: { w: 5.9, h: 3.6, at: -0.6, up: 2.1 } },
    { p: 'in_c021_ribbon', wall: ['left', 0], o: { w: 5.9, h: 3.6, at: 0.6, up: 2.1 } },
    { p: 'in_c021_under', at: [0, 0, 0], o: { w: 8.1, d: 5.9, x: -0.4, z: 0.6 } },
    { p: 'in_c021_tissue', at: [0, 0, -0.4], o: { w: 7.6, d: 4.6, n: 50 } },
    { p: 'in_c021_wrapper', wall: ['back', 2.45], o: { w: 2.6 } },
    { p: 'in_c021_nested', at: [-0.15, 0, -0.75], deg: 12, o: { s: 1.05 } },
    { p: 'in_c021_counter', at: [2.2, 0, 0.9], deg: -14, o: { w: 2, k: 0 } },
    { p: 'in_c021_chair', at: [-2.75, 0, 0.3], deg: 24, o: { k: 2 } },
    { p: 'in_c021_heap', at: [3.1, 0, -1.7], deg: 20, o: { n: 9, seed: 3 } },
    { p: 'in_c021_balloons', at: [-2.6, 0, -1.75], o: { h: 1.9 } },
    { p: 'in_c021_reels', wall: ['right', 0.05, 1.05], o: { n: 3, rows: 2 } },
    { p: 'in_pendant', at: [2.1, 0, 0.3], o: { kind: 'paper', skin: 'sunflower', drop: 0.7 } },
    { p: 'in_pendant', at: [-1.8, 0, -0.2], o: { kind: 'paper', skin: 'sunflower', drop: 0.7 } },
  ],
};
export default room;

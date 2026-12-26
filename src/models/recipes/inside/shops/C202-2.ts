import { swivel } from '../../../kit/shelves/insideWork';
import { good } from '../../../kit/shelves/insideGoods';
import { piece, size, skin } from '../../../../inside/furniture';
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
  v,
  type P2,
} from '../../../../inside/shapes';
import { appears, around, disc, flat, matt, mouse, satin, shiny, smile, splat, TAU } from './_towers';

/** The milk carton: a dairy's head office, chaired by the only one there who knows how it is made. */

/** A milk moustache, `w` across, for whoever has just had some. */
const moustache = (m: RoomMaker, w: number, y: number, z: number): void =>
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          bend([0, y, z], [s * w * 0.3, y + w * 0.16, z - 0.01], [s * w * 0.55, y - w * 0.12, z + 0.02], 4),
          [w * 0.1, w * 0.13, w * 0.09, w * 0.03],
          7,
        );
    },
    satin,
  );

/** A cow's head, its middle at 0 and 0.5 m across, looking along −z. */
function cowHead(m: RoomMaker, c = 'snow', patch = 'choc'): void {
  m.part(c, (t) => ball(t, 0, 0, 0, 0.24, 1.02, 14, 8), { gloss: 0.15 });
  m.part(
    patch,
    (t) => {
      ball(t, 0.115, 0.085, -0.075, 0.145, 1, 10, 6);
      for (const s of [-1, 1])
        pipe(
          t,
          bend([s * 0.2, 0.1, 0], [s * 0.33, 0.17, 0], [s * 0.42, 0.06, -0.02], 3),
          [0.05, 0.075, 0.065, 0.025],
          7,
        );
    },
    { gloss: 0.1 },
  );
  m.part('icing', (t) => ball(t, 0, -0.1, -0.16, 0.165, 0.72, 13, 7), { gloss: 0.3 });
  m.part(
    'coral',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.062, -0.065, -0.308, 0.022, 1.2, 7, 4);
    },
    flat,
  );
  m.part(
    'cream2',
    (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          bend([s * 0.11, 0.2, 0], [s * 0.18, 0.3, 0], [s * 0.13, 0.38, -0.02], 3),
          [0.042, 0.036, 0.026, 0.01],
          7,
        );
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.095, 0.07, -0.205, 0.032, 1.35, 9, 5);
    },
    shiny,
  );
  m.part('snow', (t) => {
    for (const s of [-1, 1]) ball(t, s * 0.095 + 0.01, 0.09, -0.234, 0.01, 1, 5, 3);
  });
}

/** The table, and at the head of it the chair. She has a gavel. */
export const meeting = piece({
  id: 'in_c202_2_table',
  name: 'Table, and the cow in the chair',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 3.3, 2.2, 4.4, 0.1), skin: skin('wood'), suit: skin('navy', 'Her suit') },
  build(o, m) {
    const [x, d] = [o.w / 2, 0.56];
    m.part(
      o.skin,
      (t) => {
        soft(t, -x, x, 0.66, 0.76, -d, d, 0.045);
        for (const s of [-1, 1]) {
          soft(t, s * x * 0.62 - 0.1, s * x * 0.62 + 0.1, 0.05, 0.68, -0.22, 0.22, 0.03);
          soft(t, s * x * 0.62 - 0.14, s * x * 0.62 + 0.14, 0, 0.07, -0.42, 0.42, 0.02);
        }
      },
      { gloss: 0.7 },
    );
    // A blotter each, a glass of the product, and the minutes, which are biscuits.
    for (const [i, a] of [-0.52, 0.02, 0.56].entries())
      for (const s of [-1, 1]) {
        const [px, pz] = [a * x, s * 0.34];
        m.part('powder', (t) => box(t, px - 0.2, px + 0.2, 0.761, 0.768, pz - 0.14, pz + 0.14, ['y-']), flat);
        m.part('milk', (t) => drum(t, px + 0.27, pz, 0.76, 0.9, 0.045, 9, 0.004, 0.052), { gloss: 1 });
        if ((i + (s > 0 ? 1 : 0)) % 2)
          m.part('bread', (t) => {
            for (let k = 0; k < 3; k++)
              drum(t, px - 0.04 + k * 0.05, pz - 0.02, 0.768 + k * 0.025, 0.793 + k * 0.025, 0.055, 9, 0.008);
          });
      }
    m.at({ at: [0.02, 0.76, 0] }, () =>
      m.part(
        'lagoon',
        (t) => {
          lathe(
            t,
            [
              p(0, 0),
              p(0.1, 0),
              p(0.15, 0.1),
              p(0.13, 0.24),
              p(0.075, 0.33),
              p(0.09, 0.4),
              p(0.07, 0.4),
              p(0, 0.36),
            ],
            14,
          );
          pipe(t, bend([0.1, 0.32, 0], [0.28, 0.3, 0], [0.13, 0.1, 0], 5), 0.02, 6);
        },
        shiny,
      ),
    );
    // The chair.
    m.at({ at: [x + 0.62, 0, 0], deg: 60 }, () => {
      m.at({ scale: 1.35 }, () => swivel(m, 'tomato'));
      m.toy(
        {
          name: 'the chair',
          kind: 'once',
          secs: 2.6,
          sound: 'moo',
          says: [
            'Moo-tion carried.',
            'All those in favour, say moo.',
            'Any udder business?',
            'She’s outstanding. She was, in a field, this morning.',
          ],
        },
        () => {
          m.part(
            o.suit,
            (t) => {
              lathe(t, [p(0, 0.6), p(0.25, 0.6), p(0.33, 0.74), p(0.31, 0.98), p(0.2, 1.2), p(0, 1.24)], 14);
              pipe(
                t,
                bend([-0.24, 1.08, 0], [-0.44, 0.9, -0.14], [-0.24, 0.86, -0.42], 4),
                [0.09, 0.085, 0.08, 0.075],
                7,
              );
            },
            { gloss: 0.1 },
          );
          m.part('snow', (t) => board(t, [p(-0.1, 1.2), p(0.1, 1.2), p(0, 0.86)], -0.3, 0.05, 0.01), matt);
          m.part(
            'tomato',
            (t) =>
              board(
                t,
                [p(-0.035, 1.16), p(0.035, 1.16), p(0.06, 0.94), p(0, 0.86), p(-0.06, 0.94)],
                -0.315,
                0.03,
                0.008,
              ),
            satin,
          );
          m.part('choc', (t) => ball(t, -0.24, 0.87, -0.46, 0.075, 0.9, 8, 5), shiny);
          m.at({ at: [0, 1.44, -0.05] }, () =>
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, -0.2, 0], by: 0.07, every: 0.65 }, () =>
              m.at({ scale: 1.2 }, () => cowHead(m)),
            ),
          );
          // The gavel comes down.
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0.24, 1.06, 0], by: -0.42, every: 0.65 }, () => {
            m.part(
              o.suit,
              (t) =>
                pipe(
                  t,
                  bend([0.24, 1.08, 0], [0.46, 0.98, -0.14], [0.34, 1.06, -0.36], 4),
                  [0.09, 0.085, 0.08, 0.075],
                  7,
                ),
              { gloss: 0.1 },
            );
            m.part('choc', (t) => ball(t, 0.34, 1.07, -0.4, 0.075, 0.9, 8, 5), shiny);
            m.part(
              'oak',
              (t) => {
                pipe(t, [v(0.34, 1.0, -0.4), v(0.34, 1.12, -0.72)], 0.022, 6);
                pipe(t, [v(0.34, 0.98, -0.75), v(0.34, 1.26, -0.67)], 0.07, 9);
              },
              { gloss: 0.7 },
            );
          });
        },
      );
    });
    m.solid(-x, x, -d, d, 0.76);
    m.solidRound(x + 0.62, 0, 0.34, 1.6);
    for (const [k, a] of [-0.52, 0.02, 0.56].entries()) {
      m.at({ at: [a * x, 0, 0.92] }, () => swivel(m, 'lagoon'));
      m.place([a * x, 0.47, 0.88], k % 2 ? 'desk' : 'work', 'sit', 0);
    }
  },
});

/** The corner of the carton, folded open, and a glass to put under it: tapped, it pours, and somebody comes up with it. */
export const pour = piece({
  id: 'in_c202_2_pour',
  name: 'The spout, and the glass under it',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { r: size('The glass', 0.95, 0.5, 1.1, 0.02), h: size('Its height', 1.65, 0.9, 2.2, 0.05) },
  build(o, m) {
    const { r, h } = o;
    const z = -r - 0.45;
    const top = 3.1;
    // The folded lips: a diamond with its nose out over the room.
    m.part(
      'snow',
      (t) => {
        const [a, b, c, d, nose] = [
          v(-0.62, top, 0),
          v(0, top + 0.5, 0),
          v(0.62, top, 0),
          v(0, top - 0.42, 0),
          v(0, top + 0.02, z + 0.12),
        ];
        facing(t, [a, b, nose], [-0.5, 1, -0.5]);
        facing(t, [b, c, nose], [0.5, 1, -0.5]);
        facing(t, [a, d, nose], [-0.5, -1, -0.5]);
        facing(t, [d, c, nose], [0.5, -1, -0.5]);
      },
      { gloss: 0.4, crease: 10 },
    );
    m.part(
      'tomato',
      (t) =>
        pipe(
          t,
          [
            v(-0.98, top, -0.02),
            v(0, top + 0.65, -0.02),
            v(0.98, top, -0.02),
            v(0, top - 0.63, -0.02),
            v(-0.98, top, -0.02),
          ],
          0.045,
          5,
        ),
      satin,
    );
    m.toy(
      {
        name: 'the spout',
        kind: 'once',
        secs: 5,
        sound: 'glug',
        says: [
          'Say when.',
          'When. WHEN.',
          'Full fat, half fat, or just the cow’s opinion?',
          'Somebody’s in the milk. He’s allowed. He’s signed for it.',
        ],
      },
      () => {
        appears(m, [0, top - 0.1, z], () =>
          m.part(
            'milk',
            (t) =>
              pipe(
                t,
                [v(0, top, z + 0.16), v(0, top - 0.14, z), v(0, top - 0.7, z - 0.02), v(0, 0.5, z - 0.02)],
                [0.16, 0.15, 0.1, 0.09],
                9,
              ),
            { gloss: 1, glow: 0.12, casts: true },
          ),
        );
        m.move({ k: 'open', way: [0, h * 0.36, 0] }, () => {
          m.part('milk', (t) => drum(t, 0, z, 0.08, h * 0.52, r * 0.9, 24, 0.02), { gloss: 0.9 });
          // A mouse in a swimming ring, and half a biscuit that has been in too long.
          m.move(
            { k: 'bob', way: [0, 0.04, 0], every: 2.2 },
            () => {
              m.at({ at: [r * 0.3, h * 0.52, z - r * 0.35], deg: 14, scale: 1.35 }, () => {
                for (const k of [0, 1])
                  m.part(
                    k ? 'snow' : 'tomato',
                    (t) => {
                      for (let i = k; i < 8; i += 2)
                        pipe(
                          t,
                          [0, 0.5, 1].map((q) => {
                            const a = ((i + q) / 8) * TAU;
                            return v(cos(a) * 0.15, 0.03, sin(a) * 0.15);
                          }),
                          0.052,
                          6,
                        );
                    },
                    shiny,
                  );
                mouse(m, 'mist', 1.15);
              });
              m.at({ at: [-r * 0.36, h * 0.52 - 0.1, z + r * 0.1], tip: 24, deg: 30 }, () => {
                m.part('bread', (t) => board(t, round(16, 0.32, 0, 0.08), -0.045, 0.09, 0.025));
                m.part('choc', (t) => {
                  for (const [a, b] of [
                    [0.1, 0.2],
                    [-0.12, 0.14],
                    [0.02, 0.05],
                    [-0.04, 0.27],
                    [0.18, 0.08],
                  ] as const)
                    ball(t, a, b, -0.045, 0.034, 0.8, 6, 3);
                });
              });
            },
            false,
          );
        });
      },
    );
    m.part(
      'ice',
      (t) =>
        lathe(t, [p(r * 0.9, 0), p(r * 0.93, 0.05), p(r, h), p(r + 0.035, h), p(r * 0.97, 0.02)], 26, 0, z),
      { clear: true, gloss: 1 },
    );
    m.part(
      'ice+',
      (t) => {
        hoop(t, 0, h, z, r + 0.02, 0.028, 26, 5);
        drum(t, 0, z, 0, 0.07, r * 0.93, 24, 0.02);
      },
      shiny,
    );
    // Its straw: red and white, and long enough for upstairs.
    const straw = (k: number) => v(-r * 0.55 - 0.28 * k, 0.4 + (h + 0.62) * k, z - r * 0.2 + 0.2 * k);
    for (const k of [0, 1])
      m.part(
        k ? 'snow' : 'tomato',
        (t) => {
          for (let i = k; i < 10; i += 2) pipe(t, [straw(i / 10), straw((i + 1) / 10)], 0.07, 8);
        },
        shiny,
      );
    m.part(
      'tomato',
      (t) =>
        pipe(
          t,
          [straw(1), v(-r * 0.55 - 0.44, h + 1.12, z + 0.1), v(-r * 0.55 - 0.95, h + 1.2, z + 0.02)],
          0.07,
          8,
        ),
      shiny,
    );
    m.part('milk', (t) => splat(t, 0.1, 0.009, z - 0.35, r * 1.25, 2, 30, -0.02), {
      gloss: 1,
      casts: false,
      crease: 0,
    });
    m.solidRound(0, z, r, h);
    m.place([-r - 0.65, 0, z - 0.75], 'watch', 'stand', -140);
  },
});

/** A biscuit as big as a dustbin lid, on a string over the milk. Everybody knows what happens next. */
export const dunk = piece({
  id: 'in_c202_2_dunk',
  name: 'Biscuit on a string',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('How big', 0.42, 0.25, 0.7, 0.02),
    y: size('How high', 2.55, 1.5, 3.2, 0.05),
    top: size('The ceiling', 3.75, 2.6, 4.6, 0.05),
    down: size('How far down', 1.4, 0.5, 2.4, 0.05),
  },
  build(o, m) {
    const { r, y, top, down } = o;
    const chips = [
      [0.1, 0.55],
      [-0.5, 0.35],
      [0.5, 0.2],
      [-0.15, 0.05],
      [0.3, -0.35],
      [-0.45, -0.3],
      [-0.05, -0.65],
      [0.62, -0.2],
    ] as const;
    const biscuit = (bitten: boolean) => {
      // (Three bites from the corner that went in first.)
      const bites = [
        [-0.72, -0.62, 0.42],
        [-0.12, -0.95, 0.4],
        [-0.98, -0.02, 0.34],
      ] as const;
      const edge = round(40, r, 0, y).map(([a, b]): P2 => {
        if (!bitten) return p(a, b);
        let [x, h] = [a / r, (b - y) / r];
        for (const [bx, by, br] of bites) {
          const [dx, dy] = [x - bx, h - by];
          const d = Math.sqrt(dx * dx + dy * dy);
          // (Pushed in towards the middle until it is out of the bite.)
          for (let k = 0, q = d; q < br && k < 30; k++) {
            x *= 0.96;
            h *= 0.96;
            const [ex, ey] = [x - bx, h - by];
            q = Math.sqrt(ex * ex + ey * ey);
          }
        }
        return p(x * r, y + h * r);
      });
      m.part('waffle', (t) => board(t, edge, -0.06, 0.12, 0.03), { gloss: 0.1 });
      m.part('choc', (t) => {
        for (const [a, b] of chips)
          if (
            !bitten ||
            bites.every(([bx, by, br]) => (a - bx) * (a - bx) + (b - by) * (b - by) > br * br * 1.5)
          )
            for (const s of [-1, 1]) ball(t, a * r, y + b * r, s * 0.055, r * 0.1, 0.8, 7, 4);
      });
      m.part('ink', (t) => pipe(t, [v(0, y + r * 0.9, 0), v(0, y + r + 0.14, 0)], 0.018, 4), satin);
    };
    m.part('tomato', (t) => pipe(t, [v(-0.09, top - 0.16, 0), v(0.09, top - 0.16, 0)], 0.15, 14), shiny);
    m.part('ink', (t) => pipe(t, [v(0, top, 0), v(0, top - 0.16, 0)], 0.03, 5), satin);
    m.toy(
      {
        name: 'biscuit on a string',
        kind: 'once',
        secs: 7,
        sound: 'whirr',
        then: [
          ['splash', 0.75],
          ['bubbles', 1.3],
          ['splash', 2.5, 4],
          ['parp', 4.1, 3],
          ['giggle', 4.9],
        ],
        says: [
          'One second too long and it’s soup.',
          'Dunk it. DUNK it.',
          'Who’s in there? Who had some?',
          'It goes in whole. It never comes out whole.',
        ],
      },
      () => {
        m.cue({ after: 0.15, lasts: 2.3 }, () =>
          m.move({ k: 'open', way: [0, -down, 0] }, () => {
            m.far(() =>
              m.part(
                'ink',
                (t) => pipe(t, [v(0, y + r + 0.12, 0), v(0, y + r + 0.12 + down * 1.02, 0)], 0.012, 4),
                satin,
              ),
            );
            m.vanish([0, y, 0], () => biscuit(false), { after: 1.3, flat: true });
            m.appear([0, y, 0], () => biscuit(true), { after: 1.3, flat: true });
            m.appear(
              [0, y - r, 0],
              () => {
                m.part('milk', (t) => ball(t, -0.02, y - r * 0.45, 0, r * 0.5, 0.34, 10, 5), { gloss: 0.9 });
                for (let i = 0; i < 4; i++)
                  m.move({ k: 'ride', way: [0, -down * 0.8, 0], every: 0.8, phase: i / 4 }, () =>
                    m.part('milk', (t) => ball(t, -0.12 + i * 0.09, y - r * 0.7, 0, 0.034, 1.4, 6, 4), {
                      gloss: 0.9,
                      casts: false,
                    }),
                  );
              },
              { after: 2.3, lasts: 2.4 },
            );
          }),
        );
        // Up it goes, everywhere.
        const at = y - down + r * 0.6;
        for (const [after, n] of [
          [0.62, 12],
          [2.4, 7],
        ] as const)
          around(n, (c, s, i) =>
            m.passes(
              [c * (0.75 + 0.2 * (i % 3)), -at * 0.6, s * (0.75 + 0.2 * (i % 2))],
              () =>
                m.part('milk', (t) => ball(t, c * 0.25, at, s * 0.25, 0.05 + 0.018 * (i % 3), 1.2, 7, 4), {
                  gloss: 0.9,
                  casts: false,
                }),
              { after, lasts: 0.85 + 0.1 * (i % 3), up: 1.1 },
            ),
          );
      },
    );
  },
});

/** The founders, every one of them painted in the middle of a glass. */
export const founders = piece({
  id: 'in_c202_2_founders',
  name: 'The founders',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 0.36, 0.25, 0.6, 0.01), apart: size('Apart', 0.95, 0.6, 1.5, 0.05) },
  build(o, m) {
    const faces: (() => void)[] = [
      () => m.at({ scale: 0.8, at: [0, -0.02, 0] }, () => cowHead(m, 'choc', 'snow')),
      () => {
        m.part(
          'ginger',
          (t) => {
            ball(t, 0, 0, 0, 0.18, 0.95, 12, 7);
            for (const s of [-1, 1]) lathe(t, [p(0.07, 0.1), p(0, 0.27)], 6, s * 0.11, 0);
          },
          { gloss: 0.1 },
        );
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.07, 0.03, -0.16, 0.026, 1.3, 8, 4);
          },
          shiny,
        );
        m.part('icing', (t) => ball(t, 0, -0.03, -0.185, 0.02, 0.8, 6, 3), shiny);
      },
      () => {
        m.part(
          'icing',
          (t) => {
            ball(t, 0, 0, 0, 0.2, 0.95, 12, 7);
            for (const s of [-1, 1]) lathe(t, [p(0.06, 0.12), p(0, 0.25)], 6, s * 0.13, -0.02);
          },
          satin,
        );
        m.part('coral', (t) => pipe(t, [v(0, 0, -0.16), v(0, 0, -0.24)], 0.075, 9), satin);
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) {
              ball(t, s * 0.085, 0.07, -0.17, 0.024, 1.3, 7, 4);
              ball(t, s * 0.026, 0, -0.243, 0.013, 1, 5, 3);
            }
          },
          shiny,
        );
      },
    ];
    faces.forEach((face, i) =>
      m.at({ at: [(1 - i) * o.apart, i % 2 ? 0.08 : 0, 0] }, () => {
        const s = o.s;
        m.part('gold', (t) => board(t, round(20, s * 1.05, 0, 0, 1.2), -0.07, 0.07, 0.03), shiny);
        m.part(
          ['powder', 'mintice', 'butter'][i]!,
          (t) => board(t, round(20, s * 0.9, 0, 0, 1.2), -0.085, 0.02),
          flat,
        );
        m.toy(
          {
            name: 'a founder',
            kind: 'once',
            secs: 2,
            sound: 'pop',
            note: i * 4,
            says: [
              'Painted from life. She wouldn’t put the glass down.',
              'Our founder. That’s not a moustache.',
              'He started with one bottle, and finished it.',
            ],
          },
          () => {
            m.at({ at: [0, 0.02, -0.12], scale: s * 2.5 }, () => {
              face();
              m.part(
                ['navy', 'tomato', 'teal'][i]!,
                (t) => lathe(t, [p(0.24, -0.42), p(0.2, -0.3), p(0.09, -0.17), p(0, -0.16)], 12),
                { gloss: 0.1 },
              );
            });
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, -0.02, 0], by: 0.24, every: 0.35 }, () =>
              moustache(
                m,
                s * 0.72,
                i === 1 ? -s * 0.24 : i ? -s * 0.29 : -s * 0.3,
                i === 1 ? -0.285 : i ? -0.31 : -0.39,
              ),
            );
          },
        );
      }),
    );
  },
});

/** A water cooler. It isn't water. */
export const cooler = piece({
  id: 'in_c202_2_cooler',
  name: 'Milk cooler',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.toy(
      {
        name: 'milk cooler',
        kind: 'once',
        secs: 3,
        sound: 'bubbles',
        says: ['It’s where all the gossip happens. Mostly about cheese.', 'Blup.'],
      },
      () => {
        m.part(o.skin, (t) => soft(t, -0.24, 0.24, 0, 0.98, -0.22, 0.24, 0.05), shiny);
        m.part('snow', (t) => soft(t, -0.17, 0.17, 0.55, 0.86, -0.235, -0.2, 0.02), satin);
        m.part('pool', (t) => soft(t, -0.04, 0.04, 0.68, 0.78, -0.3, -0.22, 0.015), shiny);
        m.part(
          'milk',
          (t) =>
            lathe(
              t,
              [p(0.07, 0.98), p(0.08, 1.08), p(0.21, 1.2), p(0.22, 1.56), p(0.19, 1.62), p(0, 1.63)],
              14,
            ),
          shiny,
        );
        m.part('pool', (t) => lathe(t, [p(0.225, 1.3), p(0.225, 1.42)], 14), satin);
        for (let i = 0; i < 4; i++)
          appears(m, [0, 1.3, 0], () =>
            m.move({ k: 'ride', way: [0, 0.4, 0], every: 0.8, phase: i / 4 }, () =>
              m.part(
                'powder',
                (t) => ball(t, (i % 2 ? 0.1 : -0.08) + i * 0.02, 1.18, -0.2, 0.03, 1, 6, 4),
                shiny,
              ),
            ),
          );
      },
    );
    m.solid(-0.24, 0.24, -0.22, 0.24, 1.5);
    m.place([0.05, 0, -0.75], 'eat', 'stand', 180);
  },
});

/** In-tray: biscuits. Out-tray: crumbs. */
export const trays = piece({
  id: 'in_c202_2_trays',
  name: 'Desk with biscuits pending',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('two') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.75, 0.75, 0.62, 0.72, -0.36, 0.36, 0.04);
        for (const s of [-1, 1]) soft(t, s * 0.52 - 0.18, s * 0.52 + 0.18, 0, 0.64, -0.3, 0.3, 0.03);
      },
      satin,
    );
    m.toy(
      {
        name: 'in-tray',
        kind: 'once',
        secs: 1.6,
        sound: 'thump',
        says: [
          'I’ll have to get through all of these by five. What a shame.',
          'It’s urgent. It’s custard.',
          'In-tray: biscuits. Out-tray: crumbs.',
        ],
      },
      () => {
        for (const [x, c] of [
          [0.36, 'tomato'],
          [-0.3, 'pool'],
        ] as const)
          m.part(
            c,
            (t) => {
              box(t, x - 0.26, x + 0.26, 0.72, 0.74, -0.24, 0.24, ['y-']);
              for (const s of [-1, 1])
                box(t, x + s * 0.26 - 0.012, x + s * 0.26 + 0.012, 0.72, 0.85, -0.24, 0.24, ['y-']);
              box(t, x - 0.26, x + 0.26, 0.72, 0.85, 0.228, 0.252, ['y-']);
            },
            satin,
          );
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.4 }, () => {
          for (let i = 0; i < 9; i++)
            m.at(
              {
                at: [0.2 + (i % 3) * 0.15, 0.74 + Math.floor(i / 3) * 0.075, -0.1 + ((i * 2) % 3) * 0.1],
                deg: i * 40,
                scale: 1.25,
              },
              () => good(m, i % 4 === 1 ? 'doughnuts' : 'biscuits', i),
            );
        });
        m.part(
          'bread',
          (t) => {
            for (let i = 0; i < 12; i++)
              ball(
                t,
                -0.48 + ((i * 7) % 12) * 0.033,
                0.745,
                -0.18 + ((i * 5) % 11) * 0.035,
                0.012,
                0.8,
                5,
                2,
              );
          },
          flat,
        );
      },
    );
    m.at({ at: [0, 0, 0.72] }, () => swivel(m, 'tomato'));
    m.solid(-0.75, 0.75, -0.36, 0.36, 0.72);
    m.place([0, 0.47, 0.68], 'desk', 'sit', 0);
  },
});

/** The blue wave printed round the foot of every carton. */
export const wave = piece({
  id: 'in_c202_2_wave',
  name: 'Printed wave',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 9, 2, 14, 0.1),
    h: size('Height', 1.1, 0.4, 2, 0.05),
    skin: skin('pool'),
    and: skin('lagoon', 'And'),
  },
  build(o, m) {
    const n = Math.round(o.w * 3);
    const line = (k: number, h: number): P2[] =>
      Array.from({ length: n + 1 }, (_, i) =>
        p(-o.w / 2 + (o.w * i) / n, h + sin((i / n) * o.w * 1.7 + k) * 0.16),
      );
    for (const [c, k, h, z] of [
      [o.and, 1.8, o.h + 0.2, -0.012],
      [o.skin, 0, o.h, -0.024],
    ] as const)
      m.part(
        c,
        (t) => {
          const q = line(k, h);
          for (let i = 0; i < n; i++)
            facing(
              t,
              [
                v(q[i]![0], 0, z),
                v(q[i + 1]![0], 0, z),
                v(q[i + 1]![0], q[i + 1]![1], z),
                v(q[i]![0], q[i]![1], z),
              ],
              [0, 0, -1],
            );
        },
        { ...flat, gloss: 0.5 },
      );
  },
});

/** A cat who has found the leak, and her feet, all the way from it. */
export const cream = piece({
  id: 'in_c202_2_cat',
  name: 'The cat that got it',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('slate') },
  build(o, m) {
    m.part('milk', (t) => splat(t, 0, 0.008, -0.12, 0.62, 5, 28), { gloss: 1, casts: false, crease: 0 });
    m.toy(
      {
        name: 'the cat',
        kind: 'once',
        secs: 3,
        sound: 'meow',
        says: ['She’s quality control.', 'She found the leak. She made the leak.'],
      },
      () => {
        m.at({ scale: 1.3 }, () => {
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.2, 0.1], by: 0.09, every: 0.5 }, () => {
            m.part(
              o.skin,
              (t) => {
                ball(t, 0, 0.2, 0.18, 0.2, 0.92, 12, 7);
                ball(t, 0, 0.17, -0.02, 0.15, 0.9, 10, 6);
                ball(t, 0, 0.17, -0.24, 0.13, 0.9, 12, 7);
                for (const s of [-1, 1]) lathe(t, [p(0.052, 0.24), p(0, 0.37)], 6, s * 0.075, -0.22);
                for (const s of [-1, 1]) pipe(t, [v(s * 0.1, 0.12, -0.06), v(s * 0.13, 0.03, -0.2)], 0.04, 6);
              },
              { gloss: 0.1 },
            );
            m.part('snow', (t) => {
              ball(t, 0, 0.13, -0.32, 0.055, 0.7, 8, 4);
              for (const s of [-1, 1]) ball(t, s * 0.13, 0.03, -0.23, 0.042, 0.7, 7, 4);
            });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) smile(t, s * 0.055, 0.205, -0.36, 0.045, 0.006, -0.5);
              },
              flat,
            );
          });
          m.move(
            { k: 'swing', axis: [0, 1, 0], at: [0, 0.2, 0.36], by: 0.4, every: 2.2 },
            () =>
              m.part(o.skin, (t) =>
                pipe(
                  t,
                  bend([0, 0.2, 0.34], [0.08, 0.14, 0.62], [0.16, 0.56, 0.6], 5),
                  [0.045, 0.045, 0.04, 0.03],
                  7,
                ),
              ),
            false,
          );
        });
      },
    );
    m.part(
      'milk',
      (t) => {
        for (let i = 0; i < 9; i++)
          for (const [a, b, r] of [
            [0, 0, 0.045],
            [0.045, 0.06, 0.02],
            [0, 0.075, 0.02],
            [-0.045, 0.06, 0.02],
          ] as const)
            disc(t, 0.55 + i * 0.2 + b, 0.008, 0.25 + i * 0.12 + a + (i % 2) * 0.13, r, 7);
      },
      flat,
    );
    m.solidRound(0, 0.05, 0.28, 0.5);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C202-2',
  name: 'Milk-carton tower',
  w: 10.4,
  d: 7.6,
  h: 3.8,
  dim: 0.2,
  floor: 'tiles',
  paper: 'plain',
  paint: {
    wall: 'snow',
    wall2: 'pool',
    floor: 'powder',
    floor2: 'frost',
    trim: 'tomato',
    wood: 'larch',
    one: 'tomato',
    two: 'navy',
    three: 'sunflower',
  },
  says: [
    'We’re semi-skimmed on Fridays.',
    'Item one: grass. Item two: more grass.',
    'I’m in butter. My brother’s in cheese. He’s stuck.',
    'She started at the bottom. It was a field.',
    'Best before four o’clock, this meeting.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle', c: 'tomato' },
    { kind: 'window', wall: 'front', along: -3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle', c: 'tomato' },
    {
      kind: 'window',
      wall: 'left',
      along: -1.2,
      w: 1.7,
      h: 1.7,
      up: 1.45,
      top: 'round',
      bars: 'none',
      c: 'tomato',
    },
  ],
  pieces: [
    { p: 'in_c202_2_wave', wall: ['back', 0], o: { w: 10.3, h: 0.85 } },
    { p: 'in_c202_2_wave', wall: ['left', 0], o: { w: 7.5, h: 0.85 } },
    { p: 'in_c202_2_pour', wall: ['back', 2.9] },
    { p: 'in_c202_2_dunk', at: [-2.45, 0, 1.95], deg: -8 },
    { p: 'in_c202_2_founders', wall: ['back', -1.5, 2.35], o: { s: 0.42, apart: 1.15 } },
    { p: 'in_rug', at: [1.1, 0, 0.55], o: { w: 5.6, d: 3.4, kind: 'plain', a: 'navy', b: 'snow' } },
    { p: 'in_c202_2_table', at: [0.7, 0, 0.75], o: { w: 3.3, skin: 'larch' } },
    { p: 'in_c202_2_cooler', at: [4.6, 0, 3.1], deg: 40 },
    { p: 'in_c202_2_trays', at: [3.3, 0, -2.0], deg: 24, o: { skin: 'navy' } },
    { p: 'in_c202_2_cat', at: [-3.3, 0, -1.9], deg: 30, o: { skin: 'slate' } },
    { p: 'in_tower_lamp', at: [3.7, 0, -3.3], o: { drop: 0.4, skin: 'tomato', power: 2.2 } },
    { p: 'in_tower_lamp', at: [-2.3, 0, -3.1], o: { drop: 0.4, skin: 'navy', power: 1.8 } },
    { p: 'in_floor_lamp', at: [4.75, 0, 0.4], o: { kind: 'globe', skin: 'butter' } },
    { p: 'in_doormat', at: [0, 0, -3.4], o: { w: 1.4, skin: 'navy' } },
  ],
};
export default room;

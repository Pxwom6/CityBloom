import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  drum,
  facing,
  p,
  pipe,
  round,
  soft,
  star,
  v,
  type Tris,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bod,
  bx,
  chip,
  disc,
  HAIRS,
  lit,
  mat,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
} from './_works-two';

/** The television works: one dog runs through twelve sets, and the man who holds the aerial mustn't move. */

const [COLS, SET_W, SET_H] = [6, 1.5, 1.12];
const LONG = COLS * SET_W;

/** The star, flat, running towards +x: 0.9 m from nose to tail, its feet at 0. */
function dogFlat(m: RoomMaker, c = 'ginger'): void {
  for (const [x, ph] of [
    [-0.24, 0],
    [-0.16, 0.5],
    [0.2, 0.25],
    [0.28, 0.75],
  ] as const)
    m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0.26, 0], by: 0.75, every: 0.42, phase: ph }, () =>
      m.part(`${c}-`, (t) => slab(t, x, 0.02, 0, 0.075, 0.28, 0.012), { casts: false }),
    );
  m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.21 }, () => {
    m.part(
      c,
      (t) => {
        const z0 = -0.02;
        board(t, round(12, 0.17, -0.18, 0.34), z0, 0.02);
        board(t, round(12, 0.18, 0.18, 0.36), z0, 0.02);
        slab(t, 0, 0.2, -0.01, 0.4, 0.3, 0.02);
        board(t, round(12, 0.17, 0.38, 0.55), z0 - 0.005, 0.02);
        slab(t, 0.52, 0.44, -0.014, 0.2, 0.15, 0.02);
        board(t, [p(-0.32, 0.38), p(-0.5, 0.62), p(-0.42, 0.66), p(-0.26, 0.46)], z0, 0.02);
      },
      { casts: false, crease: 0 },
    );
    m.part(
      `${c}--`,
      (t) =>
        board(t, [p(0.24, 0.66), p(0.34, 0.68), p(0.3, 0.42), p(0.16, 0.36), p(0.14, 0.5)], -0.034, 0.008),
      { casts: false },
    );
    m.part('snow', (t) => board(t, round(8, 0.04, 0.43, 0.6), -0.032, 0.006), { casts: false });
    m.part(
      'ink',
      (t) => {
        board(t, round(8, 0.02, 0.44, 0.6), -0.036, 0.006);
        board(t, round(8, 0.045, 0.62, 0.55), -0.032, 0.008);
      },
      { casts: false },
    );
    m.part('tomato', (t) => slab(t, 0.24, 0.38, -0.03, 0.16, 0.05, 0.02), { casts: false });
  });
}
/** What he has just taken. */
function sausages(m: RoomMaker, n = 4): void {
  for (let i = 0; i < n; i++)
    m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.5, phase: i * 0.2 }, () =>
      m.part(
        'coral-',
        (t) =>
          pipe(
            t,
            bend(
              [0.52 - i * 0.24, 0.42, -0.035],
              [0.42 - i * 0.24, 0.34, -0.035],
              [0.32 - i * 0.24, 0.42, -0.035],
              3,
            ),
            0.042,
            5,
          ),
        { casts: false, gloss: 0.8 },
      ),
    );
}

/** What is on: painted on a glass 1.3 by 0.9, its middle at 0. */
function programme(m: RoomMaker, i: number): void {
  const w = 1.36;
  const h = 0.98;
  const on = { glow: 0.55, casts: false, crease: 0 };
  const back = (c: string, y0 = -h / 2, y1 = h / 2) =>
    m.part(c, (t) => chip(t, 0, y0, -0.01, w, y1 - y0), on);
  if (i === 0) {
    // Nothing on.
    ['snow', 'neonyellow', 'neonblue', 'neongreen', 'neonpink', 'poppy', 'blue'].forEach((c, k) =>
      m.part(c, (t) => chip(t, -w / 2 + (k + 0.5) * (w / 7), -h / 2, -0.01, w / 7, h), on),
    );
  } else if (i === 1) {
    // Snow, and somebody in it.
    back('powder');
    m.part(
      'snow',
      (t) => {
        chip(t, 0, -h / 2, -0.014, w, 0.26);
        for (let k = 0; k < 22; k++)
          chip(
            t,
            (((k * 37) % 100) / 100 - 0.5) * w * 0.94,
            (((k * 53) % 100) / 100 - 0.5) * h * 0.92,
            -0.016,
            0.045,
            0.045,
          );
      },
      on,
    );
    m.move({ k: 'swing', axis: [0, 0, 1], at: [0.1, -0.3, 0], by: 0.12, every: 1.1 }, () => {
      m.part('ink', (t) => board(t, round(12, 0.17, 0.1, -0.1, 1.35), -0.04, 0.02), {
        casts: false,
        gloss: 1,
      });
      m.part('snow', (t) => board(t, round(10, 0.11, 0.1, -0.14, 1.35), -0.048, 0.01), { casts: false });
      m.part('marigold', (t) => board(t, [p(0.06, 0), p(0.14, 0), p(0.1, -0.07)], -0.06, 0.012), {
        casts: false,
      });
      m.part(
        'ink',
        (t) => {
          for (const s of SIDES) board(t, round(6, 0.018, 0.1 + s * 0.05, 0.04), -0.052, 0.012);
        },
        { casts: false },
      );
    });
  } else if (i === 2) {
    // The weather: some.
    back('sky');
    m.part(
      'leaf',
      (t) =>
        board(
          t,
          [p(-0.4, -0.35), p(-0.45, 0.05), p(-0.2, 0.3), p(0.02, 0.16), p(0.2, -0.05), p(0.1, -0.38)],
          -0.02,
          0.008,
        ),
      on,
    );
    m.move({ k: 'bob', way: [0.3, 0, 0], every: 5 }, () => {
      m.part(
        'ink',
        (t) => {
          for (const [x, y, r] of [
            [-0.2, 0.1, 0.09],
            [-0.08, 0.15, 0.12],
            [0.05, 0.1, 0.09],
          ] as const)
            board(t, round(9, r, x, y), -0.03, 0.006);
          for (const x of [-0.18, -0.06, 0.05]) slab(t, x, -0.12, -0.03, 0.025, 0.12, 0.006);
        },
        { casts: false },
      );
    });
    m.part('neonyellow', (t) => board(t, star(8, 0.17, 0.1, 0.44, 0.26), -0.03, 0.008), lit);
  } else if (i === 3) {
    // Fish. It is cheaper than a tank.
    back('blue');
    m.part('sand', (t) => chip(t, 0, -h / 2, -0.014, w, 0.14), on);
    [
      ['neonyellow', 0.12, 4],
      ['neonpink', -0.12, 5.5],
      ['flame', 0.3, 7],
    ].forEach(([c, y, every], k) =>
      m.move({ k: 'bob', way: [0.6, 0, 0], every: every as number, phase: k * 0.3 }, () =>
        m.part(
          c as string,
          (t) => {
            board(t, round(10, 0.1, -0.3, y as number, 0.7), -0.03, 0.01);
            board(
              t,
              [p(-0.38, y as number), p(-0.5, (y as number) + 0.09), p(-0.5, (y as number) - 0.09)],
              -0.03,
              0.01,
            );
          },
          lit,
        ),
      ),
    );
  } else if (i === 4) {
    // Cookery: an egg.
    back('three');
    m.part(
      'coal',
      (t) => {
        board(t, round(16, 0.34, -0.1, -0.04), -0.02, 0.008);
        board(t, [p(0.2, 0.02), p(0.62, 0.3), p(0.62, 0.2), p(0.22, -0.08)], -0.02, 0.008);
      },
      { casts: false },
    );
    m.move({ k: 'flicker', at: [-0.1, -0.04, 0], by: 0.05, rate: 2 }, () => {
      m.part('snow', (t) => board(t, round(9, 0.23, -0.1, -0.05, 0.85), -0.03, 0.008), on);
      m.part('marigold', (t) => board(t, round(10, 0.085, -0.13, -0.02), -0.04, 0.012), lit);
    });
  } else {
    // A Western: a cactus, waiting.
    back('peach');
    m.part(
      'tangerine',
      (t) => {
        chip(t, 0, -h / 2, -0.014, w, 0.3);
        board(t, round(14, 0.2, -0.34, 0.14), -0.016, 0.004);
      },
      on,
    );
    m.part(
      'leaf-',
      (t) => {
        board(t, round(8, 0.075, 0.2, 0.18), -0.03, 0.01);
        slab(t, 0.2, -0.32, -0.026, 0.15, 0.5, 0.01);
        for (const s of SIDES) {
          slab(t, 0.2 + s * 0.15, -0.1 + s * 0.05, -0.026, 0.2, 0.07, 0.01);
          slab(t, 0.2 + s * 0.24, -0.1 + s * 0.05, -0.026, 0.07, 0.24, 0.01);
        }
      },
      { casts: false },
    );
    m.part(
      'walnut',
      (t) => {
        slab(t, 0.2, 0.22, -0.032, 0.36, 0.035, 0.012);
        slab(t, 0.2, 0.25, -0.032, 0.17, 0.1, 0.012);
      },
      { casts: false },
    );
  }
}

/** What the dog runs past in each of the lower sets: 1.36 wide, its middle at 0. */
function scenery(m: RoomMaker, i: number): void {
  const on = { glow: 0.5, casts: false, crease: 0 };
  m.part(
    ['sky', 'peach', 'sky', 'lilac', 'sky', 'dusk'][i]!,
    (t) => chip(t, 0, -0.49, -0.01, 1.36, 0.98),
    on,
  );
  m.part(
    ['meadow', 'waffle', 'meadow', 'steel', 'sand', 'leaf-'][i]!,
    (t) => chip(t, 0, -0.49, -0.014, 1.36, 0.24),
    on,
  );
  const it = (c: string, make: (t: Tris) => void) => m.part(c, make, { casts: false, crease: 0, glow: 0.25 });
  if (i === 0) {
    // The butcher's, which he comes out from behind.
    const shop = (c: string, make: (t: Tris) => void) =>
      m.at({ at: [0, 0, -0.1] }, () => m.part(c, make, { casts: false, crease: 0, glow: 0.25 }));
    shop('ivory', (t) => chip(t, -0.1, -0.25, -0.016, 1.18, 0.6));
    for (let k = 0; k < 8; k++)
      shop(k % 2 ? 'snow' : 'poppy', (t) => chip(t, -0.59 + k * 0.14, 0.16, -0.02, 0.14, 0.19));
    shop('navy', (t) => chip(t, -0.3, -0.12, -0.02, 0.62, 0.22));
    shop('walnut', (t) => chip(t, 0.28, -0.25, -0.02, 0.24, 0.38));
    shop('coral', (t) => {
      for (let k = 0; k < 4; k++)
        pipe(t, [v(-0.5 + k * 0.14, 0.07, -0.025), v(-0.47 + k * 0.14, -0.05, -0.025)], 0.026, 5);
    });
  } else if (i === 1) {
    it('coral', (t) => chip(t, -0.3, -0.25, -0.016, 0.5, 0.42));
    it('terracotta', (t) => board(t, [p(-0.62, 0.17), p(0.02, 0.17), p(-0.3, 0.42)], -0.02, 0.006));
    it('poppy', (t) => {
      slab(t, 0.36, -0.25, -0.02, 0.13, 0.3, 0.01);
      board(t, round(8, 0.075, 0.36, 0.08), -0.024, 0.01);
      slab(t, 0.36, -0.08, -0.02, 0.23, 0.07, 0.01);
    });
  } else if (i === 2) {
    it('leaf', (t) => {
      board(t, round(10, 0.22, -0.32, 0.16), -0.02, 0.006);
      board(t, round(10, 0.16, 0.36, 0.06), -0.02, 0.006);
    });
    it('walnut', (t) => {
      slab(t, -0.32, -0.26, -0.018, 0.07, 0.25, 0.006);
      slab(t, 0.36, -0.26, -0.018, 0.06, 0.2, 0.006);
    });
  } else if (i === 3) {
    it('snow', (t) => {
      for (let k = 0; k < 5; k++) chip(t, -0.54 + k * 0.27, -0.44, -0.02, 0.14, 0.12);
    });
    it('slate', (t) => {
      for (const [x, h] of [
        [-0.4, 0.5],
        [-0.1, 0.65],
        [0.25, 0.42],
        [0.5, 0.58],
      ] as const)
        chip(t, x, -0.25, -0.016, 0.24, h);
    });
    m.part(
      'neonyellow',
      (t) => {
        for (let k = 0; k < 9; k++)
          chip(t, -0.45 + (k % 5) * 0.23, -0.1 + ((k * 7) % 4) * 0.1, -0.02, 0.05, 0.06);
      },
      lit,
    );
  } else if (i === 4) {
    it('blue', (t) => chip(t, 0, -0.25, -0.016, 1.36, 0.22));
    it('snow', (t) => board(t, [p(0.1, -0.06), p(0.4, -0.06), p(0.24, 0.32)], -0.02, 0.006));
    it('poppy', (t) =>
      board(t, [p(0.02, -0.08), p(0.46, -0.08), p(0.38, -0.18), p(0.1, -0.18)], -0.024, 0.006));
  } else {
    // A hedge at the end of the night, and he is behind it.
    m.at({ at: [0, 0, -0.1] }, () =>
      m.part(
        'pine',
        (t) => {
          chip(t, 0.08, -0.49, -0.014, 1.2, 0.72);
          for (let k = 0; k < 7; k++)
            board(t, round(8, 0.13, -0.42 + k * 0.17, 0.22 + (k % 2) * 0.03), -0.02, 0.006);
        },
        { casts: false, crease: 0 },
      ),
    );
    m.part('cream2', (t) => board(t, round(14, 0.13, -0.42, 0.28), -0.02, 0.006), lit);
    m.part(
      'neonyellow',
      (t) => {
        for (let k = 0; k < 6; k++)
          chip(t, -0.15 + ((k * 31) % 70) / 100, 0.05 + ((k * 17) % 35) / 100, -0.018, 0.03, 0.03);
      },
      lit,
    );
  }
}

/** The wall of sets: whatever is on above, and one long film of a dog below. */
export const wallOfSets = piece({
  id: 'in_i121_2_sets',
  name: 'Wall of televisions',
  shelf: 'walls',
  zero: 'wall',
  params: { skin: skin('walnut', 'Cabinets'), s: size('How big', 1.17, 0.6, 1.4, 0.01) },
  build(o, m) {
    m.at({ scale: o.s }, () => sets(o.skin, m));
  },
});
function sets(cabinet: string, m: RoomMaker): void {
  const y1 = SET_H / 2;
  const y2 = SET_H * 1.5;
  for (let i = 0; i < COLS; i++) {
    const x = (i - (COLS - 1) / 2) * SET_W;
    m.at({ at: [x, y2, 0] }, () => programme(m, i));
    m.at({ at: [x, y1, 0] }, () => scenery(m, i));
  }
  m.toy(
    {
      name: 'running dog',
      on: true,
      sound: 'woof',
      says: [
        'He’s been running since the first set. He’s in excellent shape.',
        'Pause it? You can’t pause him. We’ve tried.',
        'Next week: he gives them back.',
      ],
    },
    () => {
      for (const ph of [0, 0.5])
        m.move({ k: 'ride', way: [LONG - SET_W + 0.2, 0, 0], every: 13, phase: ph }, () =>
          m.at({ at: [-LONG / 2 + SET_W / 2 - 0.12, y1 - 0.42, -0.05] }, () => {
            if (ph) dogFlat(m, 'ginger');
            else {
              dogFlat(m, 'ginger');
              m.at({ at: [-0.1, 0, 0] }, () => sausages(m));
            }
          }),
        );
    },
  );
  // The cabinets: bars between the glasses, deep enough to hide a dog between two of them.
  const cs = [cabinet, 'teal', 'three', 'tomato', 'ivory', 'plum'];
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < COLS; i++) {
      const x = (i - (COLS - 1) / 2) * SET_W;
      const y = row ? y2 : y1;
      const c = cs[(i * 2 + row * 3) % 6]!;
      m.at({ at: [x, y, 0] }, () => {
        m.part(
          c,
          (t) => {
            for (const s of SIDES) {
              soft(
                t,
                s * (SET_W / 2 - 0.06) - 0.06,
                s * (SET_W / 2 - 0.06) + 0.06,
                -SET_H / 2 + 0.01,
                SET_H / 2 - 0.01,
                -0.24,
                0,
                0.03,
              );
              soft(
                t,
                -SET_W / 2 + 0.03,
                SET_W / 2 - 0.03,
                s * (SET_H / 2 - 0.06) - 0.06,
                s * (SET_H / 2 - 0.06) + 0.05,
                -0.24,
                0,
                0.03,
              );
            }
          },
          { gloss: 0.7 },
        );
        m.part(
          'gold',
          (t) => {
            for (const k of [0, 1]) plate(t, -SET_W / 2 + 0.075, -0.3 + k * 0.16, -0.235, 0.04, 0.03, 8);
          },
          shiny,
        );
      });
    }
  for (const x of [-2.6, 2.6]) m.lamp([x, 1.2, -1.0], 'screen', 1.1, 4);
}

/** The aerial. It only works like this. */
export const aerial = piece({
  id: 'in_i121_2_aerial',
  name: 'Holding the aerial',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('sunflower', 'Steps') },
  build(o, m) {
    // The steps.
    m.part(
      o.skin,
      (t) => {
        for (const s of SIDES) {
          rod(t, v(s * 0.36, 0, -0.5), v(s * 0.26, 1.0, -0.12), 0.035, 5);
          rod(t, v(s * 0.36, 0, 0.5), v(s * 0.26, 1.0, 0.12), 0.035, 5);
        }
        bx(t, 0, 0.98, 0, 0.66, 0.07, 0.42);
        for (const y of [0.32, 0.64]) bx(t, 0, y, -0.5 + y * 0.38, 0.64, 0.05, 0.2, 0.015);
      },
      { gloss: 0.6 },
    );
    m.solid(-0.38, 0.38, -0.5, 0.5, 1.05);
    m.toy(
      {
        name: 'aerial',
        kind: 'once',
        secs: 4,
        sound: 'buzz',
        says: [
          'Left a bit. Other left. THERE! Nobody breathe.',
          'Perfect. How long can you stay like that?',
          'He’s got the football. In his left leg.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.05, 0], by: 0.07, every: 1 }, () =>
          m.at({ at: [0, 1.05, 0], tip: 9 }, () => {
            bod(m, {
              shirt: 'coral',
              skin: SKINTONES[2],
              hair: HAIRS[2],
              wear: 'coat',
              left: [172, 26],
              right: [8, 88],
              legs: false,
              holds: {
                right: () =>
                  m.at({ tip: 90 }, () =>
                    m.part(
                      'steel',
                      (t) => {
                        rod(t, v(0, -0.02, 0), v(0, 0.36, 0), 0.02, 5);
                        for (let k = 0; k < 4; k++)
                          rod(t, v(-0.05, 0.36 + k * 0.05, 0), v(0.05, 0.36 + k * 0.05, 0), 0.012, 4);
                        rod(t, v(0, 0.3, 0), v(0, 0.52, 0), 0.012, 4);
                      },
                      shiny,
                    ),
                  ),
              },
              head: () => {
                // A sieve, for the news.
                m.part(
                  'steel',
                  (t) => {
                    around(1, () => ball(t, 0, 0.1, 0.01, 0.27, 0.86, 12, 6));
                    drum(t, 0, 0.01, 0.06, 0.1, 0.3, 14, 0.01);
                    rod(t, v(0.24, 0.09, 0), v(0.62, 0.13, 0), 0.025, 5);
                  },
                  shiny,
                );
              },
            });
            // One leg to stand on; the other is for channel four.
            m.part('#54606e', (t) => {
              pipe(t, [v(-0.1, 0.46, 0), v(-0.1, 0.08, 0)], [0.088, 0.075], 6);
              pipe(t, [v(0.1, 0.46, 0), v(0.34, 0.36, -0.04), v(0.5, 0.5, -0.04)], [0.088, 0.08, 0.075], 6);
            });
            m.part('#4a3a34', (t) => {
              soft(t, -0.175, -0.025, 0, 0.1, -0.16, 0.08, 0.035);
              soft(t, 0.44, 0.6, 0.48, 0.58, -0.2, 0.04, 0.035);
            });
            // The rabbit's ears themselves, held up high.
            m.at({ at: [0.37, 1.24, -0.02] }, () => {
              m.part('walnut', (t) => ball(t, 0, 0.02, 0, 0.1, 0.8, 9, 5), shiny);
              m.part(
                'chrome',
                (t) => {
                  for (const s of SIDES) {
                    rod(t, v(0, 0.05, 0), v(s * 0.42, 0.66, 0), 0.016, 5);
                    ball(t, s * 0.42, 0.66, 0, 0.045, 1, 7, 4);
                  }
                },
                shiny,
              );
            });
          }),
        );
        // What comes of it.
        for (let i = 0; i < 3; i++)
          appears(m, [0.45, 2.75, -0.02], () =>
            m.part(
              ['neonblue', 'neonyellow', 'neonpink'][i]!,
              (t) => {
                const r = 0.42 + i * 0.16;
                for (const s of SIDES)
                  pipe(
                    t,
                    [-0.5, -0.17, 0.17, 0.5].map((a) =>
                      v(0.45 + s * r * (1 - a * a * 0.6), 2.62 + a * r * 1.6, -0.02),
                    ),
                    0.022,
                    4,
                  );
              },
              lit,
            ),
          );
      },
    );
    m.place([-1.0, 0, -0.35], 'watch', 'stand', 120);
  },
});

/** The news is read in a set with no glass, by a man dressed for the half of him you see. */
export const news = piece({
  id: 'in_i121_2_news',
  name: 'The news',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('teal') },
  build(o, m) {
    const [w, y0, y1, z0, z1] = [1.7, 0.62, 1.86, -0.34, 0.4];
    m.part(
      o.skin,
      (t) => {
        for (const s of SIDES) soft(t, s * (w / 2) - 0.09, s * (w / 2) + 0.09, y0, y1, z0, z1, 0.05);
        soft(t, -w / 2, w / 2, y1 - 0.12, y1 + 0.02, z0, z1, 0.05);
        soft(t, -w / 2, w / 2, y0 - 0.02, y0 + 0.14, z0, z1, 0.05);
      },
      { gloss: 0.8 },
    );
    m.part(
      'snow',
      (t) => {
        soft(t, 0.42, 0.78, y0 + 0.12, y1 - 0.1, z0 + 0.01, z0 + 0.06, 0.02);
      },
      { gloss: 0.5 },
    );
    m.part(
      'gold',
      (t) => {
        for (const y of [1.5, 1.24]) plate(t, 0.6, y, z0 + 0.01, 0.1, 0.05, 12);
        for (const s of SIDES) {
          rod(t, v(s * 0.72, y0, z0 + 0.12), v(s * 0.86, 0, z0 + 0.02), 0.045, 6);
          rod(t, v(s * 0.72, y0, z1 - 0.12), v(s * 0.86, 0, z1 - 0.02), 0.045, 6);
          rod(t, v(0, y1, 0.02), v(s * 0.5, y1 + 0.62, 0.02), 0.016, 5);
          ball(t, s * 0.5, y1 + 0.62, 0.02, 0.05, 1, 7, 4);
        }
        ball(t, 0, y1, 0.02, 0.12, 0.7, 10, 5);
      },
      shiny,
    );
    m.part('coal', (t) => {
      for (let i = 0; i < 4; i++) slab(t, 0.6, 0.86 + i * 0.055, z0 + 0.0, 0.26, 0.022, 0.02);
    });
    // Behind him, the news: a duck, larger than expected.
    m.part(
      'blue',
      (t) =>
        facing(
          t,
          [
            v(-0.78, y0 + 0.1, z1 - 0.03),
            v(0.44, y0 + 0.1, z1 - 0.03),
            v(0.44, y1 - 0.1, z1 - 0.03),
            v(-0.78, y1 - 0.1, z1 - 0.03),
          ],
          [0, 0, -1],
        ),
      { glow: 0.6, casts: false },
    );
    m.part(
      'neonyellow',
      (t) => {
        board(t, round(10, 0.14, -0.56, 1.42, 0.8), z1 - 0.06, 0.02);
        board(t, round(10, 0.09, -0.47, 1.56), z1 - 0.06, 0.02);
      },
      lit,
    );
    m.part('marigold', (t) => board(t, [p(-0.4, 1.58), p(-0.29, 1.55), p(-0.4, 1.52)], z1 - 0.06, 0.02), {
      casts: false,
    });
    m.toy(
      {
        name: 'newsreader',
        kind: 'once',
        secs: 3,
        sound: 'chime',
        says: [
          'Good evening. The duck is still at large, and larger.',
          'And finally: my slippers. Do not lower the camera.',
          'That was the news. If it wasn’t, it will be.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 1.5 }, () =>
          m.at({ at: [-0.16, 0.02, 0.06] }, () => {
            bod(m, {
              shirt: 'navy',
              skin: SKINTONES[3],
              hair: HAIRS[3],
              trousers: 'icing',
              shoes: 'icing',
              left: [62, 0],
              right: [62, 0],
              body: () => {
                m.part('snow', (t) => board(t, [p(-0.08, 1.0), p(0.08, 1.0), p(0, 0.72)], -0.225, 0.03));
                m.part('tomato', (t) =>
                  board(
                    t,
                    [p(-0.03, 0.98), p(0.03, 0.98), p(0.045, 0.78), p(0, 0.72), p(-0.045, 0.78)],
                    -0.24,
                    0.02,
                  ),
                );
                // Slippers with ears.
                m.part('icing', (t) => {
                  for (const s of SIDES)
                    for (const k of SIDES)
                      pipe(
                        t,
                        [v(s * 0.11 + k * 0.035, 0.08, -0.12), v(s * 0.11 + k * 0.05, 0.24, -0.08)],
                        [0.024, 0.018],
                        5,
                      );
                });
              },
              holds: { left: () => m.part('snow', (t) => slab(t, -0.18, 0.0, -0.1, 0.3, 0.02, 0.22)) },
            });
          }),
        ),
    );
    m.lamp([-0.16, 1.72, -0.55], 'bulb', 1.0, 3);
    m.solid(-0.92, 0.92, -0.38, 0.42, 1.8);
  },
});

/** The remote control, which is always behind the sofa. This one won't fit there. */
export const remote = piece({
  id: 'in_i121_2_remote',
  name: 'Remote control',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('coal') },
  build(o, m) {
    const [l, w, h] = [3.5, 1.15, 0.2];
    m.part(o.skin, (t) => soft(t, -l / 2, l / 2, 0, h, -w / 2, w / 2, 0.09, true), { gloss: 0.7 });
    m.step(-l / 2, l / 2, -w / 2, w / 2, h);
    const say = [
      ['Click. Next door’s telly.', 'That’s the one for off. Not ours. Everybody’s.'],
      ['Louder!', 'What?'],
      ['Quieter. …', '…'],
      ['Channel four. It’s the dog.'],
      ['Channel five. Dog.'],
    ];
    (['tomato', 'three', 'lagoon', 'coral', 'snow'] as const).forEach((c, i) => {
      const x = [1.35, 0.72, 0.18, -0.36, -0.9][i]!;
      m.toy(
        {
          name: i ? 'button' : 'red button',
          kind: 'once',
          secs: 0.6,
          tread: true,
          sound: 'beep',
          note: [0, 4, 7, 9, 12][i],
          says: say[i],
        },
        () =>
          m.move({ k: 'bob', way: [0, -0.05, 0], every: 0.6 }, () => {
            m.part(c, (t) => drum(t, x, 0, h - 0.02, h + 0.08, i ? 0.21 : 0.27, 16, 0.03), shiny);
            m.part(
              'ink',
              (t) => {
                if (i === 0) {
                  rod(t, v(x, h + 0.09, -0.02), v(x, h + 0.09, 0.15), 0.02, 4);
                  pipe(
                    t,
                    bend([x - 0.09, h + 0.09, 0.09], [x, h + 0.09, -0.22], [x + 0.09, h + 0.09, 0.09], 6),
                    0.018,
                    4,
                  );
                } else if (i < 3) {
                  mat(t, x - 0.1, x + 0.1, -0.025, 0.025, h + 0.085);
                  if (i === 1) mat(t, x - 0.025, x + 0.025, -0.1, 0.1, h + 0.085);
                } else disc(t, x, h + 0.085, 0, 0.06, 10);
              },
              { casts: false },
            );
          }),
      );
    });
    m.part('poppy', (t) => ball(t, l / 2, h * 0.55, 0, 0.09, 0.8, 9, 5), { glow: 0.8, casts: false });
    m.part(
      'tar',
      (t) => {
        for (let i = 0; i < 5; i++) mat(t, -1.6 + i * 0.07, -1.57 + i * 0.07, -0.3, 0.3, h + 0.004);
      },
      { casts: false },
    );
  },
});

/** The star's own chair, and the star. He does his own running. */
export const starDog = piece({
  id: 'in_i121_2_star',
  name: 'The star of the show',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('ginger') },
  build(o, m) {
    m.part('tomato', (t) => mat(t, -0.95, 0.95, -0.75, 0.75, 0.014), { casts: false, gloss: 0 });
    m.part(
      'gold',
      (t) => {
        for (const s of SIDES)
          for (const k of SIDES) {
            drum(t, s * 0.88, k * 0.68, 0, 0.06, 0.13, 10, 0.02);
            drum(t, s * 0.88, k * 0.68, 0.05, 0.72, 0.03, 7, 0.01);
            ball(t, s * 0.88, 0.76, k * 0.68, 0.06, 1, 8, 5);
          }
      },
      shiny,
    );
    m.part(
      'plum',
      (t) => {
        for (const s of SIDES)
          pipe(t, bend([s * 0.88, 0.66, -0.68], [s * 0.88, 0.34, 0], [s * 0.88, 0.66, 0.68], 6), 0.032, 5);
        pipe(t, bend([-0.88, 0.66, 0.68], [0, 0.34, 0.68], [0.88, 0.66, 0.68], 6), 0.032, 5);
      },
      satin,
    );
    m.solid(0.8, 0.96, -0.76, 0.76, 0.8);
    m.solid(-0.96, -0.8, -0.76, 0.76, 0.8);
    m.solid(-0.9, 0.9, 0.6, 0.76, 0.8);
    m.part('gold', (t) => board(t, star(5, 0.3, 0.13, 0, 0), -0.02, 0.04), shiny);
    m.toy(
      {
        name: 'star dog',
        kind: 'once',
        secs: 2.4,
        sound: 'woof',
        says: [
          'Woof. (He’d like it in his contract.)',
          'He does his own running.',
          'No sausages before a scene. He’s had nine.',
        ],
      },
      () => {
        m.part(
          'ivory',
          (t) => {
            soft(t, -0.5, 0.5, 0.02, 0.2, -0.36, 0.4, 0.1);
          },
          { gloss: 0 },
        );
        const c = o.skin;
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.4 }, () => {
          m.part(
            c,
            (t) => {
              pipe(t, [v(0, 0.24, 0.24), v(0, 0.4, 0.06), v(0, 0.62, -0.06)], [0.2, 0.2, 0.13], 9);
              ball(t, 0, 0.84, -0.12, 0.19, 0.95, 11, 7);
              for (const s of SIDES) {
                pipe(t, [v(s * 0.12, 0.5, -0.1), v(s * 0.13, 0.24, -0.2)], [0.07, 0.055], 6);
                ball(t, s * 0.13, 0.22, -0.23, 0.065, 0.7, 7, 4);
                ball(t, s * 0.2, 0.28, 0.12, 0.13, 0.8, 8, 5);
              }
            },
            { gloss: 0.1 },
          );
          m.part(
            'snow',
            (t) => {
              ball(t, 0, 0.79, -0.27, 0.1, 0.8, 9, 5);
              ball(t, 0, 0.45, -0.1, 0.13, 1.2, 8, 5);
            },
            { gloss: 0.1 },
          );
          m.part(`${c}--`, (t) => {
            for (const s of SIDES)
              pipe(
                t,
                bend([s * 0.13, 0.98, -0.1], [s * 0.3, 0.98, -0.1], [s * 0.24, 0.7, -0.12], 4),
                [0.05, 0.07, 0.075, 0.07, 0.04],
                6,
              );
          });
          m.part(
            'ink',
            (t) => {
              // Sunglasses, indoors.
              for (const s of SIDES)
                soft(t, s * 0.085 - 0.065, s * 0.085 + 0.065, 0.83, 0.93, -0.32, -0.27, 0.025);
              rod(t, v(-0.18, 0.91, -0.27), v(0.18, 0.91, -0.27), 0.014, 4);
              ball(t, 0, 0.82, -0.37, 0.04, 0.8, 7, 4);
            },
            shiny,
          );
          m.part('coral', (t) => soft(t, -0.035, 0.035, 0.66, 0.74, -0.37, -0.33, 0.015), { gloss: 0.8 });
          m.part('tomato', (t) => drum(t, 0, -0.07, 0.6, 0.66, 0.145, 12, 0.02), shiny);
          m.move(
            { k: 'swing', axis: [0, 1, 0], at: [0, 0.3, 0.38], by: 0.5, every: 0.5 },
            () =>
              m.part(c, (t) =>
                pipe(t, bend([0, 0.3, 0.36], [0, 0.34, 0.6], [0, 0.56, 0.62], 4), [0.05, 0.045, 0.03], 6),
              ),
            false,
          );
        });
      },
    );
    m.lamp([0, 1.9, -0.5], 'bulb', 0.7, 2.4);
    m.solidRound(0, 0, 0.42, 1);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I121-2',
  name: 'Television works',
  w: 12.8,
  d: 7,
  h: 3.4,
  floor: 'carpet',
  paper: 'half',
  paint: {
    wall: 'butter',
    wall2: 'crust',
    trim: 'walnut',
    floor: 'verdigris',
    floor2: 'verdigris',
    one: 'tomato',
    two: 'coral',
    three: 'sunflower',
    wood: 'walnut',
  },
  dim: 0.12,
  says: [
    'I only came in to dust one. That was the spring.',
    'We test them all day. My eyes are very square.',
    'Shh. This is the bit with the bridge.',
    'It’s not a repeat. He goes round again.',
    'In the old days there was one dog, and it was grey.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.2, w: 1.6, h: 2.3, c: 'tomato' },
    {
      kind: 'window',
      wall: 'back',
      along: -5.5,
      w: 1.3,
      h: 1.5,
      up: 1.05,
      top: 'round',
      bars: 'none',
      c: 'walnut',
    },
    { kind: 'window', wall: 'left', along: 0.4, w: 1.7, h: 1.3, up: 1.4 },
    { kind: 'window', wall: 'front', along: 4, w: 1.7, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4, w: 1.7, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i121_2_sets', wall: ['back', 0.75, 0.5] },
    { p: 'in_i121_2_star', at: [5.3, 0, 2.05], deg: 24 },
    { p: 'in_i121_2_aerial', at: [3.55, 0, 0.2], deg: 16 },
    { p: 'in_i121_2_news', at: [4.9, 0, -1.75], deg: 38 },
    { p: 'in_sofa', at: [-0.4, 0, 0.35], deg: 180, o: { w: 2.6, skin: 'one', pillow: 'three', throw: true } },
    { p: 'in_rug', at: [-0.4, 0.02, 0.7], o: { w: 4.4, d: 2.2, kind: 'stripes', a: 'three', b: 'coral' } },
    { p: 'in_i121_2_remote', at: [0.3, 0, -1.85], deg: 9 },
    {
      p: 'in_belt',
      at: [-4.3, 0, 1.7],
      deg: -6,
      o: { w: 3.4, of: 'screens', n: 5, skin: 'three', big: 2.6 },
    },
    { p: 'in_workbench', wall: ['right', 0.6], o: { w: 2.4, of: 'radios', tools: false } },
    { p: 'in_w2_lunch', at: [-3.4, 0, -1.9], deg: -24, o: { skin: 'three' } },
    { p: 'in_w2_lamp', at: [-4.2, 0, 0.9], o: { drop: 0.8, skin: 'tomato' } },
    { p: 'in_w2_lamp', at: [0.6, 0, -1.6], o: { drop: 0.8, skin: 'tomato', power: 0.9, reach: 4 } },
    { p: 'in_doormat', at: [0.2, 0, -3.3], o: { w: 1.4 } },
  ],
};
export default room;

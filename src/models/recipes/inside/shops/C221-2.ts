import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  p,
  pipe,
  round,
  facing,
  sin,
  soft,
  star,
  v,
  type P2,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import {
  TAU,
  arc,
  around,
  banker,
  bx,
  disc,
  egg,
  flat,
  forward,
  lay,
  lit,
  matt,
  plate,
  ring,
  rod,
  sag,
  satin,
  shiny,
  tillOn,
} from './_tall';

/** The bank in a pile of coins. The money is gold; the lunch is chocolate; it is best to bite and see. */

/** The vault: a round door as thick as a mattress. */
export const vault = piece({
  id: 'in_c221_2_vault',
  name: 'Vault with a round door',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { r: size('How big', 1.3, 0.8, 1.6, 0.05), skin: skin('steel') },
  build(o, m) {
    const y = o.r + 0.36;
    const deep = 0.92;
    m.part(
      o.skin,
      (t) => {
        arc(t, 0, y, -deep, o.r, o.r + 0.3, 0, TAU, deep, 28);
        bx(t, 0, 0, -deep / 2, 2 * o.r + 0.1, 0.42, deep - 0.04, 0.05);
      },
      { gloss: 0.9 },
    );
    m.part(
      'gold',
      (t) => {
        arc(t, 0, y, -deep - 0.04, o.r + 0.02, o.r + 0.1, 0, TAU, 0.06, 28);
        around(12, (c, s) => plate(t, c * (o.r + 0.2), y + s * (o.r + 0.2), -deep + 0.005, 0.055, 0.05, 8));
      },
      shiny,
    );
    m.part('navy', (t) => plate(t, 0, y, -0.02, o.r + 0.02, 0.02, 24), { gloss: 0.3 });
    m.toy(
      {
        name: 'vault',
        sound: 'clunk',
        says: [
          'There. The last custard cream.',
          'The money? Oh, that’s round the back somewhere.',
          'It’s been offered for. We said no.',
        ],
      },
      () => {
        // What it is all for: one biscuit, on a cushion, under a light.
        m.lamp([0, y + 0.5, -0.75], 'bulb', 1.7, 3.6);
        m.part('honey', (t) => plate(t, 0, y, -0.045, o.r * 0.9, 0.012, 24), { glow: 0.5, casts: false });
        m.part(
          'gold',
          (t) =>
            around(16, (c, s) => {
              const [k0, k1] = [o.r * 0.5, o.r * 0.84];
              const [nx, ny] = [-s * 0.05, c * 0.05];
              facing(
                t,
                [
                  v(c * k0 + nx, y + s * k0 + ny, -0.062),
                  v(c * k1 + nx * 2, y + s * k1 + ny * 2, -0.062),
                  v(c * k1 - nx * 2, y + s * k1 - ny * 2, -0.062),
                  v(c * k0 - nx, y + s * k0 - ny, -0.062),
                ],
                [0, 0, -1],
              );
            }),
          lit,
        );
        m.at({ at: [0, y - o.r * 0.86, -0.46] }, () => {
          m.part(
            'snow',
            (t) => {
              drum(t, 0, 0, 0, 0.1, 0.34, 18, 0.03);
              drum(t, 0, 0, 0.08, 0.5, 0.2, 14, 0.03, 0.17);
              drum(t, 0, 0, 0.48, 0.58, 0.3, 18, 0.03);
            },
            shiny,
          );
          m.part('tomato', (t) => egg(t, 0, 0.66, 0, 0.34, 0.12, 0.26, 14, 6), { gloss: 0.3 });
          m.part(
            'gold',
            (t) => {
              for (const s of [-1, 1])
                for (const z of [-1, 1]) ball(t, s * 0.27, 0.64, z * 0.18, 0.045, 1, 7, 4);
            },
            shiny,
          );
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.12 }, () => {
            for (const s of [-1, 1])
              m.part(
                'waffle',
                (t) => {
                  board(
                    t,
                    Array.from({ length: 24 }, (_, i) => {
                      const a = (i / 24) * TAU;
                      const k = i % 2 ? 1 : 0.94;
                      return [cos(a) * 0.3 * k, 1.06 + sin(a) * 0.24 * k] as P2;
                    }),
                    s > 0 ? 0.03 : -0.1,
                    0.07,
                    0.015,
                  );
                },
                { gloss: 0.2 },
              );
            m.part('cream2', (t) => board(t, round(20, 0.25, 0, 1.06, 0.8), -0.035, 0.07, 0.01), {
              gloss: 0.4,
            });
            m.part(
              'toast',
              (t) => {
                for (const z of [-0.104, 0.1]) board(t, star(4, 0.11, 0.045, 0, 1.06), z, 0.006);
              },
              matt,
            );
          });
        });
        m.move({ k: 'open', axis: [0, 1, 0], at: [o.r, y, -deep], by: -1.95 }, () => {
          const z = -deep - 0.02;
          m.part(
            `${o.skin}+`,
            (t) => {
              board(t, round(28, o.r - 0.03, 0, y), z - 0.12, 0.24, 0.05);
              arc(t, 0, y, z - 0.17, o.r * 0.62, o.r * 0.74, 0, TAU, 0.06, 24);
            },
            { gloss: 0.9 },
          );
          m.part(
            'gold',
            (t) => {
              around(8, (c, s) =>
                forward(t, c * o.r * 0.86, y + s * o.r * 0.86, z - 0.1, (q) =>
                  drum(q, 0, 0, 0, 0.08, 0.06, 8, 0.015),
                ),
              );
              plate(t, 0, y, z - 0.12, 0.16, 0.12, 14);
            },
            shiny,
          );
          m.move({ k: 'open', axis: [0, 0, 1], at: [0, y, z], by: 3.6 }, () => {
            m.part(
              'gold',
              (t) => {
                around(5, (c, s) => {
                  rod(t, v(0, y, z - 0.24), v(c * 0.5, y + s * 0.5, z - 0.24), 0.035, 7);
                  ball(t, c * 0.53, y + s * 0.53, z - 0.24, 0.075, 1, 9, 5);
                });
                plate(t, 0, y, z - 0.2, 0.1, 0.1, 12);
              },
              shiny,
            );
          });
        });
      },
    );
    m.solid(-o.r - 0.2, o.r + 0.2, -deep - 0.2, 0, 2.4);
    m.place([-0.2, 0, -deep - 0.95], 'watch', 'stand', 180);
  },
});

/** A round outline with a bite out of it at the top right (as you look at it). */
function bitten(r: number, y: number): P2[] {
  const out: P2[] = [];
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    // (−x is on your right: the bite is about 135°.)
    const off = Math.abs(a - 2.35);
    if (off > 0.52) out.push([cos(a) * r, y + sin(a) * r]);
    else {
      const k = r * (0.5 + 0.34 * (off / 0.52) * (off / 0.52) + 0.05 * sin(a * 16));
      out.push([cos(a) * k, y + sin(a) * k]);
    }
  }
  return out;
}

/** Gold, or chocolate? The foil comes back, and so does the answer. */
export const choc = piece({
  id: 'in_c221_2_choc',
  name: 'Coin that may be chocolate',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.92, 0.5, 1.4, 0.05) },
  build(o, m) {
    const y = o.r + 0.42;
    m.part('snow', (t) => drum(t, 0, 0, 0, 0.12, 0.62, 20, 0.03), satin);
    m.part('one', (t) => drum(t, 0, 0, 0.12, 0.34, 0.5, 20, 0.03, 0.44), satin);
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) bx(t, s * 0.3, 0.3, 0, 0.14, 0.34, 0.44, 0.04);
      },
      shiny,
    );
    m.toy(
      {
        name: 'coin',
        sound: 'swish',
        says: [
          'Chocolate. The other nine hundred are fine.',
          'Who bit it? The manager. Then who? The manager.',
          'That’s how you test gold. That’s how you test everything.',
        ],
      },
      () => {
        const q = bitten(o.r, y);
        m.part('choc', (t) => board(t, q, -0.12, 0.24, 0.03), { gloss: 0.6 });
        m.part(
          'choc+',
          (t) => {
            arc(t, 0, y, -0.145, o.r * 0.78, o.r * 0.85, 2.95, TAU + 1.75, 0.05, 20);
            board(t, star(5, o.r * 0.42, o.r * 0.18, o.r * 0.12, y - o.r * 0.12), -0.15, 0.04, 0.01);
          },
          { gloss: 0.6 },
        );
        // The foil: the left half stays on, the right half peels away.
        const halfOf = (s: number): P2[] =>
          Array.from({ length: 15 }, (_, i) => {
            const a = TAU / 4 + (s * (TAU / 2) * i) / 14;
            return [cos(a) * (o.r + 0.02) + (i === 0 || i === 14 ? 0 : 0), y + sin(a) * (o.r + 0.02)] as P2;
          });
        m.part(
          'gold',
          (t) => {
            board(
              t,
              round(30, o.r + 0.02, 0, y).filter(([x]) => x > -0.02),
              -0.17,
              0.02,
            );
            arc(t, 0, y, -0.17, o.r, o.r + 0.03, 0, TAU, 0.32, 30);
            arc(t, 0, y, -0.195, o.r * 0.8, o.r * 0.88, -TAU / 4, TAU / 4, 0.03, 12);
          },
          shiny,
        );
        m.move({ k: 'open', axis: [0.12, 1, 0], at: [0, y, -0.18], by: 2.25 }, () => {
          m.part(
            'gold',
            (t) => {
              board(t, halfOf(1), -0.2, 0.03);
              arc(t, 0, y, -0.225, o.r * 0.8, o.r * 0.88, TAU / 4, (TAU * 3) / 4, 0.03, 12);
            },
            shiny,
          );
        });
        m.part(
          'gold+',
          (t) =>
            board(
              t,
              star(5, o.r * 0.46, o.r * 0.2, o.r * 0.3, y).filter(([x]) => x > 0),
              -0.2,
              0.04,
            ),
          shiny,
        );
      },
    );
    m.part('choc', (t) => {
      for (const [x, z, r] of [
        [-0.42, -0.5, 0.05],
        [-0.62, -0.32, 0.035],
        [-0.3, -0.66, 0.03],
      ] as const)
        ball(t, x, r * 0.6, z, r, 0.7, 6, 4);
    });
    m.place([-0.7, 0, -1.05], 'shop', 'stand', 145);
  },
});

/** A piggy bank, `s` high at the shoulder, facing the street. */
function piggy(m: RoomMaker, c: string, spots: string): void {
  m.part(
    c,
    (t) => {
      egg(t, 0, 0.5, 0.05, 0.34, 0.32, 0.42, 14, 8);
      egg(t, 0, 0.56, -0.3, 0.23, 0.22, 0.2, 12, 7);
      forward(t, 0, 0.52, -0.42, (q) => drum(q, 0, 0, 0, 0.13, 0.115, 12, 0.02, 0.105));
      for (const s of [-1, 1]) {
        for (const z of [-0.14, 0.26]) drum(t, s * 0.18, z, 0, 0.26, 0.085, 10, 0.02, 0.1);
        board(t, [p(s * 0.08, 0.72), p(s * 0.24, 0.68), p(s * 0.22, 0.88)], -0.32, 0.05, 0.01);
      }
      pipe(
        t,
        bend([0, 0.56, 0.44], [0.16, 0.74, 0.58], [0.02, 0.62, 0.56], 5),
        [0.028, 0.026, 0.024, 0.02, 0.016, 0.01],
        5,
      );
    },
    { gloss: 1 },
  );
  m.part(
    spots,
    (t) => {
      for (const s of [-1, 1])
        for (const [y, z] of [
          [0.6, 0.04],
          [0.42, 0.22],
          [0.66, 0.26],
        ] as const) {
          const [a, b] = [(y - 0.5) / 0.32, (z - 0.05) / 0.42];
          const k = 0.34 * Math.sqrt(Math.max(0, 1 - a * a - b * b));
          egg(t, s * k * 0.98, y, z, 0.02, 0.07, 0.07, 7, 4);
        }
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) {
        ball(t, s * 0.11, 0.64, -0.46, 0.032, 1.2, 7, 4);
        ball(t, s * 0.042, 0.52, -0.555, 0.024, 1.2, 6, 3);
      }
      bx(t, 0, 0.812, 0.06, 0.06, 0.016, 0.24, 0.004);
    },
    shiny,
  );
}

/** They wait their turn. Each has a coin on its mind. */
export const pig = piece({
  id: 'in_c221_2_pig',
  name: 'Piggy bank in a queue',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { s: size('Size', 1, 0.4, 1.8, 0.05), skin: skin('flamingo'), spots: skin('snow') },
  build(o, m) {
    m.toy(
      {
        name: 'piggy bank',
        kind: 'once',
        secs: 2.6,
        sound: 'till',
        says: [
          'Clink. “Thank you.”',
          '“I’m saving up.” “What for?” “A bigger pig.”',
          'It rattles when it laughs.',
          '“Is this the queue for being fed?”',
        ],
      },
      () =>
        m.at({ scale: o.s }, () => {
          m.move({ k: 'bob', way: [0, 0.13, 0], every: 0.42 }, () => piggy(m, o.skin, o.spots));
          m.move({ k: 'bob', way: [0, -0.62, 0], every: 1.3 }, () => {
            m.part('gold', (t) => board(t, round(14, 0.13, 0, 1.42), -0.02, 0.04, 0.01), shiny);
          });
        }),
    );
    m.solid(-0.32 * o.s, 0.32 * o.s, -0.5 * o.s, 0.5 * o.s, 0.9);
  },
});

/** A rope on brass posts, for a queue that behaves. */
export const rope = piece({
  id: 'in_c221_2_rope',
  name: 'Rope for a queue',
  shelf: 'civic',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 3, 1, 6, 0.1), skin: skin('tomato') },
  build(o, m) {
    const n = Math.max(2, Math.round(o.w / 1.4) + 1);
    const at = (i: number) => -o.w / 2 + (i * o.w) / (n - 1);
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < n; i++) {
          drum(t, at(i), 0, 0, 0.05, 0.14, 12, 0.015);
          rod(t, v(at(i), 0, 0), v(at(i), 0.84, 0), 0.03, 7);
          ball(t, at(i), 0.89, 0, 0.065, 1, 9, 5);
        }
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i + 1 < n; i++) pipe(t, sag([at(i), 0.8, 0], [at(i + 1), 0.8, 0], 0.22, 6), 0.036, 6);
      },
      matt,
    );
    m.solid(-o.w / 2 - 0.1, o.w / 2 + 0.1, -0.07, 0.07, 0.9);
  },
});

/** The counter: a gold grille, two green lamps, and somebody who counts under their breath. */
export const counter = piece({
  id: 'in_c221_2_counter',
  name: 'Bank counter',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 3.4, 2, 5, 0.1), skin: skin('navy') },
  build(o, m) {
    const k = o.w / 2;
    m.part(o.skin, (t) => soft(t, -k, k, 0, 0.92, -0.3, 0.3, 0.04, true), satin);
    m.part(
      'snow',
      (t) => {
        soft(t, -k - 0.07, k + 0.07, 0.9, 0.99, -0.37, 0.37, 0.03);
        soft(t, -k - 0.03, k + 0.03, 0, 0.12, -0.33, 0.33, 0.03);
      },
      shiny,
    );
    m.part(
      'gold',
      (t) => {
        const n = Math.max(2, Math.round(o.w / 0.85));
        for (let i = 0; i < n; i++) {
          const x = -k + ((i + 0.5) * o.w) / n;
          arc(t, x, 0.51, -0.325, 0.2, 0.26, 0, TAU, 0.04, 20);
          board(t, star(5, 0.16, 0.07, x, 0.51), -0.325, 0.03);
        }
        // The grille: two bays, an opening at the bottom of each.
        const top = 2.0;
        for (const x of [-k + 0.05, 0, k - 0.05]) rod(t, v(x, 0.98, 0), v(x, top, 0), 0.035, 7);
        pipe(t, [v(-k + 0.05, top, 0), v(0, top, 0), v(k - 0.05, top, 0)], 0.045, 7);
        for (const s of [-1, 1]) {
          rod(t, v(s * (k - 0.05), 1.34, 0), v(0, 1.34, 0), 0.022, 5);
          for (let i = 1; i < 6; i++)
            rod(t, v((s * (k - 0.05) * i) / 6, 1.34, 0), v((s * (k - 0.05) * i) / 6, top, 0), 0.014, 4);
        }
        ball(t, 0, top + 0.1, 0, 0.09, 1, 10, 6);
      },
      shiny,
    );
    m.at({ at: [k - 0.4, 0.99, 0.05], deg: 20 }, () => banker(m, 'leaf', 1.1));
    m.at({ at: [-k + 0.35, 0.99, 0.05] }, () =>
      tillOn(m, 'gold', ['Ker-ching. That’s one.', 'We only take gold. Or biscuits.'], 1.1),
    );
    m.at({ at: [0.35, 0.99, -0.16], scale: 1.4 }, () => good(m, 'coins', 0));
    m.solid(-k, k, -0.34, 0.34, 2);
    m.place([0.2, 0, 0.68], 'serve', 'serve', 0);
    m.place([0.4, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** Little drawers with little doors. One of them is savings; it is socks. */
export const drawers = piece({
  id: 'in_c221_2_drawers',
  name: 'Wall of little safes',
  shelf: 'storage',
  zero: 'back',
  params: { n: size('How many across', 5, 3, 8, 1), skin: skin('gunmetal') },
  build(o, m) {
    const [w, h, rows] = [0.46, 0.4, 5];
    const n = Math.round(o.n);
    const W = n * w + 0.12;
    m.part(o.skin, (t) => soft(t, -W / 2, W / 2, 0, rows * h + 0.2, -0.3, 0, 0.04, true), satin);
    const door = (i: number, j: number) => {
      const [x, y] = [-W / 2 + 0.06 + (i + 0.5) * w, 0.1 + j * h];
      m.part(
        (i * 3 + j) % 4 ? 'steel' : 'steel-',
        (t) => bx(t, x, y + 0.03, -0.31, w - 0.06, h - 0.06, 0.05, 0.02),
        shiny,
      );
      m.part('gold', (t) => plate(t, x, y + h / 2, -0.335, 0.05, 0.05, 9), shiny);
    };
    const odd: [number, number] = [Math.min(n - 1, 2), 3];
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) if (i !== odd[0] || j !== odd[1]) door(i, j);
    m.toy(
      {
        name: 'little safe',
        sound: 'creak',
        says: ['His life savings. They’re very warm.', 'It says “do not wash”.'],
      },
      () => {
        m.move({ k: 'open', way: [0, 0, -0.42] }, () => {
          door(odd[0], odd[1]);
          const [x, y] = [-W / 2 + 0.06 + (odd[0] + 0.5) * w, 0.1 + odd[1] * h];
          m.part('steel-', (t) => bx(t, x, y + 0.05, -0.12, w - 0.1, 0.12, 0.38, 0.015), satin);
          ['tomato', 'sunflower', 'blue'].forEach((c, i) =>
            m.part(
              c,
              (t) => {
                const q = x + (i - 1) * 0.1;
                pipe(
                  t,
                  [
                    v(q, y + 0.12, -0.1),
                    v(q + 0.01, y + 0.3, -0.13 - i * 0.05),
                    v(q, y + 0.26, -0.24),
                    v(q, y + 0.08 - i * 0.02, -0.36),
                  ],
                  [0.05, 0.055, 0.055, 0.07],
                  7,
                );
              },
              matt,
            ),
          );
        });
      },
    );
    m.place([0, 0, -0.95], 'work', 'work', 180);
  },
});

/** A pillar of money, piled by somebody in a hurry. */
export const pillar = piece({
  id: 'in_c221_2_pillar',
  name: 'Pillar of coins',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 3.6, 0.5, 5, 0.1), r: size('Size', 0.38, 0.2, 0.7, 0.02) },
  build(o, m) {
    const n = Math.max(1, Math.round(o.h / 0.28));
    const each = o.h / n;
    for (const k of [0, 1])
      m.part(
        k ? 'gold-' : 'gold',
        (t) => {
          for (let i = k; i < n; i += 2)
            drum(
              t,
              sin(i * 2.1) * 0.035,
              cos(i * 1.7) * 0.035,
              i * each,
              (i + 1) * each - 0.012,
              o.r,
              18,
              0.03,
            );
        },
        shiny,
      );
  },
});

/** The floor's own coin, worn smooth by everybody stepping on the star. */
export const floorCoin = piece({
  id: 'in_c221_2_floor',
  name: 'Coin in the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.5, 0.8, 2.4, 0.1) },
  build(o, m) {
    m.part('gold-', (t) => disc(t, 0, 0.008, 0, o.r, 36), { gloss: 1, casts: false });
    m.part(
      'gold',
      (t) => {
        ring(t, 0, 0.016, 0, o.r * 0.86, o.r, 36);
        ring(t, 0, 0.016, 0, 0, o.r * 0.78, 36);
      },
      { gloss: 1, casts: false },
    );
    m.part('honey', (t) => lay(t, star(5, o.r * 0.6, o.r * 0.26), 0.024), { ...flat, gloss: 1 });
  },
});

/** A coin that hangs and shines. */
export const lamp = piece({
  id: 'in_c221_2_lamp',
  name: 'Coin lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.8, 0.3, 2, 0.1), r: size('Size', 0.24, 0.15, 0.5, 0.01) },
  build(o, m) {
    m.part('gold-', (t) => rod(t, v(0, 0, 0), v(0, -o.drop, 0), 0.012, 5), { casts: false });
    m.toy({ name: 'coin lamp', sound: 'click', dusk: true, says: ['Light money.'] }, () => {
      m.move(
        { k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.05 },
        () => m.part('bulb', (t) => board(t, round(18, o.r, 0, -o.drop - o.r), -0.045, 0.09, 0.02), lit),
        false,
      );
      m.lamp([0, -o.drop - o.r, 0], 'bulb', 1.7, 5);
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C221-2',
  name: 'Coin-stack bank',
  w: 10.8,
  d: 7.2,
  h: 3.9,
  floor: 'carpet',
  paper: 'half',
  paint: {
    floor: 'denim',
    floor2: 'denim',
    wall: 'ivory',
    wall2: 'navy',
    trim: 'snow',
    one: 'navy',
    two: 'tomato',
    three: 'sunflower',
    metal: 'gold',
  },
  dim: 0.12,
  says: [
    'We bite them all, to be sure.',
    'Your money’s safe. The biscuit’s safer.',
    'Next piggy, please.',
    'In, out, in, out. That’s banking.',
    'I counted it. Then I counted it for fun.',
    'Interest? Oh, yes, I find it all interesting.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2, h: 2.7, glass: true, c: 'gold' },
    { kind: 'window', wall: 'front', along: 3.4, w: 1.8, h: 1.9, up: 0.7 },
    { kind: 'window', wall: 'front', along: -3.4, w: 1.8, h: 1.9, up: 0.7 },
    { kind: 'window', wall: 'left', along: -1.9, w: 1.5, h: 2, up: 1.25, top: 'arch' },
    { kind: 'window', wall: 'right', along: 0.6, w: 1.6, h: 1.9, up: 1.2, top: 'arch' },
  ],
  pieces: [
    { p: 'in_c221_2_vault', wall: ['back', -1.0] },
    { p: 'in_c221_2_pillar', at: [-2.55, 0, 3.05] },
    { p: 'in_c221_2_pillar', at: [2.95, 0, 3.05] },
    { p: 'in_c221_2_drawers', wall: ['left', 1.55], o: { n: 5 } },
    { p: 'in_c221_2_counter', at: [-3.25, 0, 0.9], deg: 14, o: { w: 3.2 } },
    { p: 'in_c221_2_choc', at: [3.3, 0, -0.35], deg: 24 },
    { p: 'in_c221_2_floor', at: [0.15, 0, -0.9], o: { r: 1.45 } },
    { p: 'in_c221_2_pig', at: [-2.3, 0, -0.75], deg: 150, o: { s: 1.15, skin: 'flamingo' } },
    { p: 'in_c221_2_pig', at: [-2.95, 0, -1.85], deg: 158, o: { s: 0.9, skin: 'pool', spots: 'lemon' } },
    { p: 'in_c221_2_pig', at: [-3.65, 0, -2.6], deg: 130, o: { s: 0.68, skin: 'honey', spots: 'tomato' } },
    { p: 'in_c221_2_pig', at: [-4.35, 0, -2.75], deg: 110, o: { s: 0.44, skin: 'leaf', spots: 'snow' } },
    { p: 'in_c221_2_rope', at: [-4.1, 0, -1.2], deg: 118, o: { w: 2 } },
    { p: 'in_c221_2_lamp', at: [1.5, 0, 0.9], o: { drop: 0.5 } },
    { p: 'in_c221_2_lamp', at: [3.9, 0, -1.6], o: { drop: 0.7 } },
    { p: 'in_c221_2_lamp', at: [-3.6, 0, -1.6], o: { drop: 0.9 } },
  ],
};
export default room;

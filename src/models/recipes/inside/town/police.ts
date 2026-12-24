import { good } from '../../../kit/shelves/insideGoods';
import { catSitting } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  star,
  v,
  type V3,
} from '../../../../inside/shapes';
import { TAU, around, bx, chip, flat, goose, half, lit, plate, rod, shiny } from './_town';

/** The police station: nothing much is stolen, a great deal is lost, and there is a waiting list for the cell. */

/** Lost property: one sock, a trombone, a goose. */
export const lost = piece({
  id: 'in_police_lost',
  name: 'Lost property',
  shelf: 'civic',
  zero: 'back',
  params: { w: size('Width', 3.4, 2.8, 4.4, 0.1), skin: skin('wood') },
  build(o, m) {
    const [w, d] = [o.w, 0.6];
    const c = w / 4;
    const [y0, y1, y2] = [0.12, 0.92, 1.72];
    m.part(
      o.skin,
      (t) => {
        for (const y of [0.06, 0.86, 1.66, 2.3]) if (y < 2) bx(t, 0, y, -d / 2, w, 0.06, d, 0.015);
        for (let i = 0; i <= 4; i++) bx(t, -w / 2 + i * c, 0, -d / 2, 0.06, 1.7, d, 0.015);
      },
      { gloss: 0.4 },
    );
    m.part(`${o.skin}--`, (t) => bx(t, 0, 0.05, -0.02, w, 1.64, 0.03, 0.005), { gloss: 0.2 });
    const cell = (i: number) => w / 2 - (i + 0.5) * c;
    // One sock, on a hook of its own, waiting for the other one.
    m.toy(
      {
        name: 'one sock',
        kind: 'once',
        secs: 2.4,
        sound: 'swish',
        says: [
          'Left foot. Been here since spring. Never gives up hope.',
          'We’ve asked everybody with a cold foot.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [cell(0), y1 + 0.68, -0.4], by: 0.25, every: 1.2 }, () => {
          const x = cell(0);
          m.part(
            'neongreen',
            (t) =>
              pipe(
                t,
                [
                  v(x, y1 + 0.66, -0.4),
                  v(x, y1 + 0.36, -0.4),
                  v(x + 0.03, y1 + 0.2, -0.4),
                  v(x + 0.24, y1 + 0.15, -0.4),
                ],
                [0.12, 0.11, 0.12, 0.09],
                9,
              ),
            { gloss: 0 },
          );
          m.part(
            'tomato',
            (t) => {
              for (const y of [0.42, 0.56]) drum(t, x, -0.4, y1 + y, y1 + y + 0.06, 0.125, 9, 0.01);
              ball(t, x + 0.25, y1 + 0.15, -0.4, 0.094, 1, 9, 5);
            },
            { gloss: 0 },
          );
        }),
    );
    // The goose. Nobody has come for the goose. Nobody has dared to ask the goose.
    m.toy(
      {
        name: 'goose',
        kind: 'once',
        secs: 1.8,
        sound: 'honk',
        says: [
          'HONK.',
          'It wasn’t lost. It just came in and sat down.',
          'We don’t say “goose”. We say “sergeant”.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.45 }, () =>
          m.at({ at: [-w / 2 + 0.42, y2, -0.36], deg: 40, scale: 1.35 }, () => goose(m, true)),
        ),
    );
    // A trombone, lying along the top; it still has a note left in it.
    m.toy(
      {
        name: 'trombone',
        kind: 'once',
        secs: 2,
        sound: 'brass',
        says: ['Wah, waaah.', 'Left on a bus. On purpose, the driver says.'],
      },
      () => {
        const y = y2 + 0.12;
        m.part(
          'gold',
          (t) => {
            lathe2(t, [w / 2 - 0.2, y, -0.3], 0.3);
            pipe(
              t,
              [
                v(w / 2 - 0.62, y, -0.3),
                v(0.0, y, -0.3),
                v(-0.12, y, -0.36),
                v(0, y, -0.42),
                v(0.7, y, -0.42),
              ],
              0.026,
              7,
            );
            for (const s of [-1, 1])
              rod(t, v(0.5 + s * 0.12, y, -0.3), v(0.5 + s * 0.12, y, -0.42), 0.018, 5);
          },
          shiny,
        );
        m.move({ k: 'bob', way: [-0.42, 0, 0], every: 1 }, () =>
          m.part(
            'brass+',
            (t) => {
              pipe(
                t,
                [
                  v(0.62, y, -0.42),
                  v(-0.95, y, -0.42),
                  v(-1.05, y, -0.48),
                  v(-0.95, y, -0.54),
                  v(0.72, y, -0.54),
                ],
                0.034,
                7,
              );
              drum(t, 0.72, -0.54, y - 0.03, y + 0.03, 0.045, 9, 0.01);
            },
            shiny,
          ),
        );
      },
    );
    // And everything else anybody has ever put down for a moment.
    const put = (i: number, y: number, of: string, k: number, n = 0, deg = 0) =>
      m.at({ at: [cell(i), y, -0.32], scale: k, deg }, () => good(m, of, n));
    put(2, y1, 'teddies', 2.3, 0, -10);
    put(3, y1, 'guitars', 1.1, 1);
    put(0, y0, 'umbrellas', 1.6, 2);
    put(1, y0, 'suitcases', 1.9, 1, 14);
    put(2, y0, 'crowns', 2.2, 0);
    put(3, y0, 'ducks', 3.2, 0, 30);
    put(1, y1, 'balls', 2.6, 1);
    m.place([w / 2 + 0.35, 0, -0.95], 'watch', 'stand', 130);
    m.place([-0.55, 0, -1.25], 'work', 'work', 180);
  },
});
/** A brass bell mouth, looking along +x. */
function lathe2(t: number[], at: V3, r: number): void {
  const q: [number, number][] = [
    [0, r],
    [-0.06, r * 0.72],
    [-0.2, r * 0.32],
    [-0.42, r * 0.09],
  ];
  const n = 14;
  for (let i = 0; i + 1 < q.length; i++)
    pipe(
      t,
      [
        v(at[0] + q[i]![0], at[1] + r * 0.6, at[2]),
        v(at[0] + q[i + 1]![0], at[1] + r * 0.6 * (1 - (i + 1) / 3), at[2]),
      ],
      [q[i]![1], q[i + 1]![1]],
      n,
    );
}

/** The evidence: one doughnut, under glass, with a bite out of it. */
export const evidence = piece({
  id: 'in_police_evidence',
  name: 'Doughnut, in evidence',
  shelf: 'civic',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('navy') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, 0.1, 0.42, 20, 0.03);
        drum(t, 0, 0, 0.1, 0.78, 0.26, 18, 0.03, 0.3);
        drum(t, 0, 0, 0.76, 0.86, 0.42, 22, 0.03);
      },
      half,
    );
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 0.82, 0, 0.42, 0.018, 22, 5);
        board(t, star(5, 0.14, 0.06, 0, 0.46), -0.32, 0.05, 0.01);
      },
      shiny,
    );
    // (A doughnut with a gap: a bent pipe, propped up so that everybody can see the bite.)
    m.at({ at: [0, 1.09, 0.02], lean: -52 }, () => {
      const at = (a: number): V3 => v(cos(a) * 0.17, 0, sin(a) * 0.17);
      const line = Array.from({ length: 12 }, (_, i) => at(-0.5 + i * 0.47));
      m.part('bread', (t) => pipe(t, line, 0.1, 10), { gloss: 0.2 });
      m.part(
        'icing',
        (t) =>
          pipe(
            t,
            line.map(([x, y, z]) => v(x, y + 0.03, z)),
            0.092,
            10,
          ),
        { gloss: 0.8 },
      );
      for (const [k, c] of ['three', 'pool', 'tomato'].entries())
        m.part(c, (t) => {
          for (let i = k; i < 12; i += 3) {
            const a = -0.3 + i * 0.4;
            bx(
              t,
              cos(a) * (0.15 + (i % 2) * 0.05),
              0.112,
              sin(a) * (0.15 + (i % 2) * 0.05),
              0.05,
              0.02,
              0.02,
              0.006,
            );
          }
        });
    });
    m.toy(
      {
        name: 'evidence',
        kind: 'once',
        secs: 2.8,
        sound: 'chime',
        says: [
          'Exhibit A. There was an Exhibit B. It was jam.',
          'The bite’s been measured. It’s about one constable wide.',
          'Everybody here’s a suspect. Especially Dave.',
        ],
      },
      () => {
        m.part(
          'sky',
          (t) => {
            dome(t, 0, 1.05, 0, 0.36, 0.34, 18, 5);
            drum(t, 0, 0, 0.862, 1.05, 0.36, 18, 0);
          },
          { clear: true, gloss: 1 },
        );
        m.move({ k: 'open', way: [0, 0.3, 0] }, () =>
          m.part('gold', (t) => ball(t, 0, 1.42, 0, 0.05, 1, 9, 5), shiny),
        );
      },
    );
    // The magnifying glass, as big as it needs to be.
    m.part('gold', (t) => ringUp(t, 0.5, 1.12, -0.12, 0.2, 0.024), shiny);
    m.part('walnut', (t) => pipe(t, [v(0.61, 0.92, -0.12), v(0.74, 0.62, -0.12)], [0.03, 0.042], 8), half);
    m.part('sky', (t) => plate(t, 0.5, 1.12, -0.115, 0.19, 0.012, 18), { clear: true, gloss: 1 });
    m.part(
      'gunmetal',
      (t) => {
        rod(t, v(0.74, 0.62, -0.12), v(0.74, 0.0, -0.12), 0.022, 6);
        drum(t, 0.74, -0.12, 0, 0.03, 0.12, 12, 0.01);
      },
      half,
    );
    m.place([0, 0, -1], 'watch', 'stand', 180);
  },
});
/** A hoop standing up, facing you. */
function ringUp(t: number[], x: number, y: number, z: number, r: number, k: number): void {
  pipe(
    t,
    Array.from({ length: 21 }, (_, i) => v(x + cos((i / 20) * TAU) * r, y + sin((i / 20) * TAU) * r, z)),
    k,
    6,
  );
}

/** The case: red wool from the fish, the milk, the wool and the broken vase, and all of it goes to one place. */
export const clues = piece({
  id: 'in_police_clues',
  name: 'The big case',
  shelf: 'civic',
  zero: 'wall',
  params: { w: size('Width', 2.3, 1.6, 3.4, 0.1) },
  build(o, m) {
    const w = o.w / 2;
    m.part('oak', (t) => bx(t, 0, -0.72, -0.03, o.w + 0.12, 1.44, 0.05, 0.02), half);
    m.part('waffle', (t) => bx(t, 0, -0.66, -0.055, o.w, 1.32, 0.03, 0.01), { gloss: 0 });
    const card = (x: number, y: number, tilt: number, of: () => void, big = 1) =>
      m.at({ at: [x, y, -0.075], tip: tilt }, () => {
        m.part('snow', (t) => bx(t, 0, -0.21 * big, 0, 0.36 * big, 0.42 * big, 0.012, 0.004), flat);
        m.part('powder', (t) => chip(t, 0, -0.13 * big, -0.009, 0.3 * big, 0.3 * big), flat);
        m.at({ at: [0, 0, -0.012], scale: big }, of);
        m.part('tomato', (t) => ball(t, 0, 0.19 * big, -0.02, 0.028, 1, 7, 4), shiny);
      });
    card(w * 0.72, 0.36, 6, () =>
      m.part(
        'marigold',
        (t) => {
          board(t, round(12, 0.09, 0.02, 0.02, 0.6), -0.02, 0.016);
          board(t, [p(-0.06, 0.02), p(-0.14, 0.08), p(-0.14, -0.04)], -0.02, 0.016);
        },
        flat,
      ),
    );
    card(w * 0.74, -0.34, -5, () =>
      m.part(
        'snow',
        (t) =>
          board(
            t,
            [
              p(-0.05, -0.1),
              p(0.05, -0.1),
              p(0.05, 0.06),
              p(0.025, 0.1),
              p(0.025, 0.14),
              p(-0.025, 0.14),
              p(-0.025, 0.1),
              p(-0.05, 0.06),
            ],
            -0.022,
            0.018,
          ),
        flat,
      ),
    );
    card(-w * 0.74, 0.34, -7, () => {
      m.part('neonpink', (t) => board(t, round(14, 0.09, 0, 0.02), -0.022, 0.018), flat);
      m.part(
        'flamingo-',
        (t) => {
          for (const y of [-0.03, 0.02, 0.07]) bx(t, 0, y, -0.026, 0.13, 0.012, 0.004, 0.001);
        },
        flat,
      );
    });
    card(-w * 0.72, -0.36, 5, () =>
      m.part(
        'lagoon',
        (t) => {
          board(t, [p(-0.08, -0.1), p(-0.01, -0.1), p(-0.02, 0.06), p(-0.07, 0.03)], -0.022, 0.018);
          board(t, [p(0.02, -0.1), p(0.09, -0.08), p(0.07, 0.08), p(0.03, 0.02)], -0.022, 0.018);
        },
        flat,
      ),
    );
    // In the middle: a portrait. It looks very sorry. It isn’t.
    card(
      0,
      0.02,
      0,
      () => {
        m.part(
          'ginger',
          (t) => {
            board(t, round(16, 0.1, 0, 0.0, 0.92), -0.022, 0.018);
            for (const s of [-1, 1])
              board(t, [p(s * 0.09, 0.05), p(s * 0.085, 0.16), p(s * 0.02, 0.09)], -0.022, 0.018);
          },
          flat,
        );
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) board(t, round(8, 0.014, s * 0.04, 0.02), -0.028, 0.005);
            board(t, round(8, 0.012, 0, -0.02), -0.028, 0.005);
            for (const s of [-1, 1])
              for (const y of [-0.01, -0.035]) bx(t, s * 0.1, y, -0.026, 0.08, 0.005, 0.003, 0.001);
          },
          flat,
        );
      },
      1.5,
    );
    m.toy(
      {
        name: 'red wool',
        kind: 'once',
        secs: 2.6,
        sound: 'boing',
        says: [
          'It all points to one person. And he’s asleep on the files.',
          'We’ve run out of wool. Somebody took the wool.',
        ],
      },
      () => {
        const pins: V3[] = [
          v(w * 0.72, 0.54, -0.11),
          v(w * 0.74, -0.15, -0.11),
          v(-w * 0.74, 0.52, -0.11),
          v(-w * 0.72, -0.17, -0.11),
        ];
        m.move({ k: 'bob', way: [0, 0, -0.04], every: 0.2 }, () =>
          m.part(
            'tomato',
            (t) => {
              for (const q of pins)
                pipe(t, bend(q, [q[0] * 0.5, (q[1] + 0.3) / 2 - 0.05, -0.12], [0, 0.3, -0.11], 4), 0.011, 4);
            },
            { gloss: 0 },
          ),
        );
      },
    );
  },
});

/** The front desk, with a star on it that has been polished by leaning. */
export const desk = piece({
  id: 'in_police_desk',
  name: 'Sergeant’s desk',
  shelf: 'civic',
  zero: 'middle',
  params: { w: size('Width', 2.6, 1.8, 3.6, 0.1), skin: skin('navy') },
  build(o, m) {
    const w = o.w;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, 0, w, 0.95, 0.6, 0.05);
        for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.1), 0, -0.05, 0.24, 0.98, 0.7, 0.04);
      },
      half,
    );
    m.part('snow', (t) => bx(t, 0, 0.62, -0.31, w - 0.4, 0.05, 0.03, 0.01), half);
    m.part('oak', (t) => bx(t, 0, 0.95, -0.02, w + 0.16, 0.08, 0.82, 0.03), { gloss: 0.7 });
    m.part('gold', (t) => board(t, star(5, 0.3, 0.13, 0, 0.44), -0.37, 0.08, 0.02), shiny);
    m.toy(
      { name: 'desk bell', kind: 'once', secs: 1, sound: 'ring', says: ['Yes? Lost, found, or doughnut?'] },
      () =>
        m.move({ k: 'bob', way: [0, -0.02, 0], every: 0.25 }, () => {
          m.part(
            'gold',
            (t) => {
              dome(t, 0.1, 1.055, -0.2, 0.1, 0.09, 14, 4);
              ball(t, 0.1, 1.155, -0.2, 0.022, 1, 7, 4);
            },
            shiny,
          );
          m.part('ink', (t) => drum(t, 0.1, -0.2, 1.03, 1.06, 0.115, 14, 0.008), half);
        }),
    );
    // A helmet, a ledger, a mug.
    m.part(
      'navy-',
      (t) => {
        lathe(
          t,
          [p(0.21, 1.035), p(0.17, 1.05), p(0.155, 1.18), p(0.09, 1.3), p(0, 1.33)],
          14,
          w / 2 - 0.36,
          0,
        );
        ball(t, w / 2 - 0.36, 1.35, 0, 0.03, 1, 7, 4);
      },
      half,
    );
    m.part('gold', (t) => board(t, star(6, 0.07, 0.04, w / 2 - 0.36, 1.15), -0.185, 0.03, 0.006), shiny);
    m.at({ at: [-w / 2 + 0.55, 1.03, 0], deg: 12 }, () => {
      m.part(
        'paper',
        (t) => {
          bx(t, -0.14, 0, 0, 0.28, 0.035, 0.36, 0.01);
          bx(t, 0.14, 0, 0, 0.28, 0.035, 0.36, 0.01);
        },
        { gloss: 0.1 },
      );
      m.part(
        'navy',
        (t) => {
          for (const s of [-1, 1])
            for (let i = 0; i < 4; i++) bx(t, s * 0.14, 0.035, -0.11 + i * 0.07, 0.19, 0.004, 0.016, 0.001);
        },
        flat,
      );
    });
    m.at({ at: [-w / 2 + 0.16, 1.03, 0.1], scale: 1.4 }, () => good(m, 'cups', 1));
    m.place([-0.35, 0, 0.75], 'serve', 'serve');
    m.place([0.4, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** The queue for the cell: a rope, a machine with numbers, and a suitcase that has got here before its owner. */
export const queue = piece({
  id: 'in_police_queue',
  name: 'Waiting list for the cell',
  shelf: 'civic',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Posts', 3, 2, 5) },
  build(o, m) {
    const at = (i: number) => (i - (o.n - 1) / 2) * 0.95;
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          drum(t, at(i), 0, 0, 0.05, 0.17, 14, 0.015);
          rod(t, v(at(i), 0, 0), v(at(i), 0.82, 0), 0.03, 8);
          ball(t, at(i), 0.86, 0, 0.065, 1, 10, 6);
        }
      },
      shiny,
    );
    m.part(
      'wine',
      (t) => {
        for (let i = 0; i + 1 < o.n; i++)
          pipe(t, bend([at(i), 0.76, 0], [at(i) + 0.475, 0.34, 0], [at(i + 1), 0.76, 0], 7), 0.04, 7);
      },
      { gloss: 0.1 },
    );
    for (let i = 0; i < o.n; i++) m.solidRound(at(i), 0, 0.1, 0.9);
    for (let i = 0; i + 1 < o.n; i++) m.solid(at(i), at(i + 1), -0.05, 0.05, 0.8);
    m.toy(
      {
        name: 'ticket machine',
        kind: 'once',
        secs: 3,
        sound: 'beep',
        says: [
          'You’re number ninety-four. We’re on number three.',
          'There’s a cushion each. It’s very popular.',
          'Bring your own slippers.',
        ],
      },
      () => {
        const x = at(0) - 0.55;
        m.part(
          'tomato',
          (t) => {
            bx(t, x, 0.55, 0, 0.36, 0.52, 0.28, 0.07);
          },
          shiny,
        );
        m.part(
          'gunmetal',
          (t) => {
            rod(t, v(x, 0, 0), v(x, 0.6, 0), 0.05, 8);
            drum(t, x, 0, 0, 0.05, 0.19, 14, 0.015);
            bx(t, x, 0.7, -0.14, 0.2, 0.03, 0.02, 0.005);
          },
          half,
        );
        m.part('neonyellow', (t) => plate(t, x, 0.92, -0.13, 0.06, 0.03, 12), { glow: 0.7 });
        m.move({ k: 'open', way: [0, -0.34, -0.05] }, () =>
          m.part('snow', (t) => bx(t, x, 0.72, -0.125, 0.15, 0.32, 0.012, 0.003), { gloss: 0 }),
        );
      },
    );
    m.solidRound(at(0) - 0.55, 0, 0.18, 1.1);
    for (let i = 0; i < 2; i++) m.place([at(i) + 0.45, 0, -0.55], 'rest', 'stand', 180);
  },
});

/** The great blue lamp from the tower, brought in for its bath. */
export const lamp = piece({
  id: 'in_police_lamp',
  name: 'The great blue lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { r: size('Size', 0.55, 0.3, 0.9, 0.05), drop: size('How far down', 0.35, 0.1, 1.5, 0.05) },
  build(o, m) {
    const [r, y] = [o.r, -o.drop];
    m.toy(
      {
        name: 'blue lamp',
        on: true,
        sound: 'siren',
        says: [
          'Nee-naw. Sorry. It does that by itself.',
          'You can see it from the other side of town. Ships wave.',
        ],
      },
      () => {
        m.part(
          'neonblue',
          (t) =>
            lathe(
              t,
              [p(0, y - r * 2.1), p(r * 0.62, y - r * 2.05), p(r * 0.95, y - r * 0.35), p(0, y - r * 0.35)],
              8,
            ),
          { glow: 0.75, casts: false, crease: 20 },
        );
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, y - r, 0], rate: 0.35 }, () =>
          m.part(
            'ice',
            (t) => {
              for (const s of [-1, 1]) board2(t, y - r * 1.75, y - r * 0.55, s * r * 0.86, r * 0.16);
            },
            lit,
          ),
        );
        m.lamp([0, y - r * 2.4, 0], 'neonblue', 1.5, 6);
      },
    );
    m.part(
      'navy',
      (t) => {
        around(
          8,
          1,
          (x, z) =>
            pipe(
              t,
              [v(x * r * 0.63, y - r * 2.08, z * r * 0.63), v(x * r * 0.98, y - r * 0.36, z * r * 0.98)],
              r * 0.05,
              5,
            ),
          TAU / 16,
        );
        lathe(
          t,
          [p(r * 0.6, y - r * 2.2), p(r * 0.72, y - r * 2.15), p(r * 0.68, y - r * 2.02), p(0, y - r * 2.0)],
          8,
        );
        lathe(
          t,
          [
            p(0, y - r * 0.42),
            p(r * 1.22, y - r * 0.42),
            p(r * 1.18, y - r * 0.28),
            p(r * 0.2, y + r * 0.2),
            p(0, y + r * 0.2),
          ],
          8,
        );
      },
      { gloss: 0.6, crease: 20 },
    );
    m.part('gold', (t) => ball(t, 0, y - r * 2.28, 0, r * 0.14, 1, 9, 5), shiny);
    m.part('gunmetal', (t) => rod(t, v(0, 0, 0), v(0, y, 0), 0.03, 6), half);
  },
});
/** A bright pane that goes round inside the lamp. */
function board2(t: number[], y0: number, y1: number, z: number, w: number): void {
  board(t, [p(-w, y0), p(w, y0), p(w * 1.3, y1), p(-w * 1.3, y1)], z - 0.01, 0.02);
}

/** The suspect, on the files about himself. */
export const suspect = piece({
  id: 'in_police_suspect',
  name: 'The suspect',
  shelf: 'pets',
  zero: 'back',
  params: { skin: skin('ginger') },
  build(o, m) {
    m.part(
      'steel',
      (t) => {
        for (const x of [-0.29, 0.29]) bx(t, x, 0, -0.27, 0.54, 0.95, 0.52, 0.03);
      },
      half,
    );
    m.part(
      'steel+',
      (t) => {
        for (const x of [-0.29, 0.29])
          for (let i = 0; i < 3; i++) bx(t, x, 0.06 + i * 0.3, -0.54, 0.46, 0.26, 0.03, 0.012);
      },
      half,
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const x of [-0.29, 0.29])
          for (let i = 0; i < 3; i++) bx(t, x, 0.2 + i * 0.3, -0.565, 0.14, 0.03, 0.03, 0.008);
      },
      shiny,
    );
    m.toy(
      {
        name: 'suspect',
        kind: 'once',
        secs: 2.2,
        sound: 'meow',
        says: [
          'He says he was asleep at the time. He’s always asleep at the time.',
          'No further questions. He’s closed his eyes.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.05, 0.95, -0.28], by: 0.07, every: 0.7 }, () =>
          m.at({ at: [0.05, 0.95, -0.28], deg: 10, scale: 1.5 }, () => {
            catSitting(m, o.skin);
            // Milk, on a whisker or two.
            m.part(
              'paper',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.02, 0.272, -0.126, 0.017, 0.7, 6, 4);
              },
              shiny,
            );
          }),
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'police',
  name: 'Blue-lamp lookout',
  w: 11.4,
  d: 7,
  h: 3.8,
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'birch',
    floor2: 'waffle',
    wall: 'ivory',
    wall2: 'blue',
    one: 'navy',
    two: 'coral',
    three: 'sunflower',
    wood: 'oak',
  },
  says: [
    'Evening all. Whatever time it is.',
    'We caught nobody again. Lovely day for it.',
    'Is this your goose? Please say it’s your goose.',
    'The cell’s booked up till March.',
    'I’m guarding the doughnut. Don’t tell anyone it’s the last one.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.4, w: 1.8, h: 2.4, top: 'arch', c: 'blue', glass: true },
    { kind: 'window', wall: 'front', along: 3.6, w: 1.5, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'front', along: -4, w: 1.5, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'left', along: 1.75, w: 1.3, h: 1.5, up: 1.3 },
    { kind: 'window', wall: 'left', along: -0.25, w: 1.3, h: 1.5, up: 1.3 },
    { kind: 'window', wall: 'left', along: -2.25, w: 1.3, h: 1.5, up: 1.3 },
    { kind: 'window', wall: 'back', along: 3.9, w: 1.4, h: 0.9, up: 2.45 },
  ],
  pieces: [
    { p: 'in_police_lost', wall: ['back', -3.2], o: { w: 3.6 } },
    { p: 'in_police_clues', wall: ['back', 0.35, 2.15], o: { w: 2.4 } },
    { p: 'in_police_suspect', wall: ['back', 1.85] },
    { p: 'in_police_desk', at: [-0.15, 0, 1.2], o: { w: 2.5 } },
    { p: 'in_cell', wall: ['back', 4.25], o: { w: 2.6, d: 2 } },
    { p: 'in_police_queue', at: [-3.55, 0, 0.35], deg: 14, o: { n: 3 } },
    { p: 'in_police_evidence', at: [2.5, 0, -0.9], deg: -8 },
    { p: 'in_police_lamp', at: [4.1, 0, -0.4], o: { r: 0.5, drop: 0.3 } },
    { p: 'in_dog', at: [4.75, 0, -1.9], deg: -40, o: { skin: 'oak', basket: true, pose: 'asleep' } },
    { p: 'in_pegs', wall: ['left', 0.75, 1.6], o: { n: 3, of: 'hats', boots: true } },
    { p: 'in_bench', wall: ['right', 1.9], o: { w: 1.8, skin: 'three', back: true } },
    { p: 'in_giant', at: [-5.1, 0, -0.7], deg: -60, o: { of: 'suitcases', s: 2, i: 2 } },
    { p: 'in_rug', at: [-0.2, 0, -1.6], o: { w: 2.6, d: 1.6, kind: 'star', a: 'navy', b: 'sunflower' } },
    { p: 'in_pendant', at: [-0.15, 0, 0.6], o: { skin: 'three', drop: 0.8 } },
    { p: 'in_pendant', at: [-3.9, 0, 0.6], o: { skin: 'three', drop: 0.8 } },
  ],
};
export default room;

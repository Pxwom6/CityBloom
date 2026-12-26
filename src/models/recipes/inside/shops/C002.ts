import { good } from '../../../kit/shelves/insideGoods';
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
} from '../../../../inside/shapes';
import { disc, facing2, flat, folk, HEAD, matt, satin, shiny } from './_folk';

/** The launderette: you have come in by the round door, and this is the drum. */

/** A stretch of drum: steel with holes in it, and now and then a fin to lift you up. */
export const drumWall = piece({
  id: 'in_c002_drum',
  name: 'Side of the drum',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 1.6, 0.6, 4, 0.05),
    h: size('Height', 3.2, 2, 5, 0.1),
    fins: count('Fin', 0, 0, 1),
    low: size('Holes from', 0.4, 0, 3, 0.1),
  },
  build(o, m) {
    const { w, h } = o;
    m.part(
      'dusk',
      (t) => {
        const n = Math.floor(w / 0.34);
        for (let j = 0; 0.4 + j * 0.36 < h - 0.4; j++) {
          const y = 0.4 + j * 0.36;
          if (y < o.low) continue;
          for (let i = 0; i < n; i++) {
            const x = ((i + 0.5) / n - 0.5) * w + (j % 2 ? 0.08 : -0.08);
            if (o.fins && Math.abs(x) < 0.24) continue;
            facing(
              t,
              round(7, 0.062, x, y).map(([a, b]) => v(a, b, -0.006)),
              [0, 0, -1],
            );
          }
        }
      },
      flat,
    );
    m.part(
      'steel',
      (t) => {
        soft(t, -w / 2 - 0.02, w / 2 + 0.02, h - 0.14, h + 0.02, -0.1, 0, 0.03);
        soft(t, -w / 2 - 0.02, w / 2 + 0.02, 0.12, 0.22, -0.06, 0, 0.02);
      },
      shiny,
    );
    if (o.fins)
      m.part(
        'chrome',
        (t) =>
          pipe(
            t,
            [v(0, 0.2, -0.03), v(0, 0.4, -0.12), v(0, h - 0.4, -0.12), v(0, h - 0.15, -0.03)],
            [0.1, 0.17, 0.17, 0.1],
            7,
          ),
        shiny,
      );
  },
});

/** A sock, hung by its top from zero. */
function sock(m: RoomMaker, c: string, band: string, kind: number, s = 1): void {
  const foot: P2[] = [
    p(-0.09, 0),
    p(0.09, 0),
    p(0.09, -0.3),
    p(0.2, -0.36),
    p(0.22, -0.45),
    p(0.14, -0.52),
    p(-0.02, -0.5),
    p(-0.09, -0.4),
  ];
  m.at({ scale: s }, () => {
    m.part(c, (t) => board(t, foot, -0.035, 0.07, 0.02), matt);
    m.part(
      band,
      (t) => {
        soft(t, -0.098, 0.098, -0.08, 0.01, -0.045, 0.045, 0.015);
        if (kind % 3 === 0)
          for (const y of [-0.15, -0.23]) soft(t, -0.094, 0.094, y - 0.025, y, -0.04, 0.04, 0.005);
        else if (kind % 3 === 1)
          for (const [x, y] of [
            [-0.03, -0.17],
            [0.04, -0.26],
            [-0.03, -0.35],
            [0.1, -0.43],
          ] as const)
            board(t, round(7, 0.026, x, y), -0.041, 0.01);
        else board(t, [p(0.12, -0.35), p(0.2, -0.37), p(0.215, -0.45), p(0.14, -0.505)], -0.04, 0.08);
      },
      matt,
    );
  });
}

/** The big one: a round door taller than you, and everybody's washing going round behind it. */
export const porthole = piece({
  id: 'in_c002_porthole',
  name: 'The big wash',
  shelf: 'show',
  zero: 'wall',
  params: { r: size('How big', 1.25, 0.7, 2, 0.05), skin: skin('two') },
  build(o, m) {
    m.at({ at: [0, 0, -0.12] }, () => theWash(m, o.r, o.skin));
  },
});
function theWash(m: RoomMaker, r: number, skinned: string): void {
  const face = (t: number[], k: number, z: number, n = 26) => board(t, round(n, k), z, 0.03);
  m.part('navy', (t) => face(t, r, -0.07), { gloss: 0.6 });
  m.part(
    skinned,
    (t) => {
      const ring = Array.from({ length: 31 }, (_, i) =>
        v(cos((i / 30) * 6.28318) * (r + 0.12), sin((i / 30) * 6.28318) * (r + 0.12), -0.16),
      );
      pipe(t, ring, 0.15, 8);
    },
    shiny,
  );
  m.part(
    'chrome',
    (t) => {
      const ring = Array.from({ length: 31 }, (_, i) =>
        v(cos((i / 30) * 6.28318) * (r + 0.3), sin((i / 30) * 6.28318) * (r + 0.3), -0.08),
      );
      pipe(t, ring, 0.09, 6);
      soft(t, -r - 0.44, -r - 0.18, -0.22, 0.22, -0.34, -0.1, 0.05);
      for (const y of [-0.45, 0.45]) soft(t, r + 0.14, r + 0.42, y - 0.12, y + 0.12, -0.3, -0.06, 0.04);
    },
    shiny,
  );
  m.toy(
    {
      name: 'big wash',
      on: true,
      sound: 'water',
      says: [
        'The teddy asked for another go.',
        'Forty minutes left. It has said that since Monday.',
        'That’s everybody’s. We sort it out at Christmas.',
      ],
    },
    () => {
      // Water in the bottom, sloshing.
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.1, every: 1.3 }, () =>
        m.part(
          'pool',
          (t) => {
            const q: P2[] = Array.from({ length: 13 }, (_, i) =>
              p(-cos((i / 12) * 2.7 + 0.22) * r * 0.97, -sin((i / 12) * 2.7 + 0.22) * r * 0.97),
            );
            for (let i = 0; i < 6; i++)
              q.push(p(r * 0.92 * (1 - (i + 0.5) / 3), -0.22 * r + (i % 2 ? 0.05 : -0.05)));
            board(t, q, -0.1, 0.02);
          },
          shiny,
        ),
      );
      m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: -0.22 }, () => {
        const cs = [
          ['tomato', 'snow'],
          ['sunflower', 'plum'],
          ['mintice', 'teal'],
          ['icing', 'red'],
          ['marigold', 'navy'],
        ] as const;
        cs.forEach(([a, b], i) => {
          const q = i * 1.02 + 0.5;
          m.at({ at: [cos(q) * r * 0.66, sin(q) * r * 0.66 + 0.14, -0.19], tip: i * 57 }, () =>
            sock(m, a, b, i, 0.95),
          );
        });
        // The teddy, arms out, going round and round.
        m.at({ at: [cos(5.75) * r * 0.55, sin(5.75) * r * 0.55 - 0.1, -0.2], tip: 20, scale: 0.72 }, () => {
          m.at({ at: [0, -0.35, 0] }, () =>
            folk(m, {
              c: 'ginger',
              belly: 'butter',
              muzzle: 'butter',
              inner: 'butter',
              arms: 'up',
              ear: 'round',
            }),
          );
        });
        // And a fleece, which belongs to somebody on the bench.
        m.part(
          'milk',
          (t) => {
            for (let i = 0; i < 7; i++)
              ball(
                t,
                -0.08 + cos(i * 0.9) * 0.2 * (i ? 1 : 0),
                0.02 + sin(i * 0.9) * 0.17 * (i ? 1 : 0),
                -0.24,
                0.15,
                0.9,
                8,
                5,
              );
          },
          matt,
        );
      });
      for (let i = 0; i < 7; i++)
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 1 + (i % 3) * 0.3, phase: i * 0.2 }, () =>
          m.part(
            'snow',
            (t) =>
              ball(
                t,
                (i / 6 - 0.5) * r * 1.5,
                -r * 0.24 + (i % 2) * 0.05,
                -0.22,
                0.07 + (i % 3) * 0.02,
                1,
                7,
                4,
              ),
            { gloss: 0.8 },
          ),
        );
      m.lamp([0, 0.2, -1.1], 'ice', 1.2, 5);
    },
  );
  m.part(
    'powder',
    (t) => {
      facing(
        t,
        round(26, r).map(([a, b]) => v(a, b, -0.36)),
        [0, 0, -1],
      );
    },
    { clear: true, gloss: 1, crease: 0 },
  );
  m.part(
    'snow',
    (t) => {
      const arc = (q: number) =>
        Array.from({ length: 7 }, (_, i) => v(cos(2 + i * 0.13) * r * q, sin(2 + i * 0.13) * r * q, -0.375));
      pipe(t, arc(0.82), 0.022, 4);
    },
    flat,
  );
}

/** A machine for one: a drawer, a knob, a round door, and something that isn't washing. */
export const washers = piece({
  id: 'in_c002_washers',
  name: 'Row of washers',
  shelf: 'kitchen',
  zero: 'back',
  params: { n: count('How many', 3, 1, 5) },
  build(o, m) {
    const W = 0.86;
    for (let i = 0; i < o.n; i++)
      m.at({ at: [((o.n - 1) / 2 - i) * W, 0, 0] }, () => {
        const c = ['snow', 'sunflower', 'two'][i % 3]!;
        m.part(c, (t) => soft(t, -W / 2 + 0.02, W / 2 - 0.02, 0, 1.08, -0.74, 0, 0.06), shiny);
        m.part(`${c}-`, (t) => {
          soft(t, -W / 2 + 0.07, -0.02, 0.88, 1.01, -0.755, -0.7, 0.02);
          box(t, -W / 2 + 0.02, W / 2 - 0.02, 0.01, 0.07, -0.7, 0);
        });
        m.part('ink', (t) => board(t, round(10, 0.055, W / 2 - 0.14, 0.945), -0.775, 0.04, 0.01), shiny);
        m.toy(
          {
            name: 'washing machine',
            on: i !== 1,
            sound: i === 1 ? 'bubbles' : 'water',
            note: i * 2,
            says: [
              ['Socks go in as twos. That’s all we promise.'],
              ['That one’s the duck’s. Mondays and Thursdays.'],
              ['Wash, rinse, dance.', 'It only shuffles when it’s happy.'],
            ][i % 3]!,
          },
          () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.012, every: 0.16 }, () => {
              m.part(
                'chrome',
                (t) => {
                  const ring = Array.from({ length: 17 }, (_, k) =>
                    v(cos((k / 16) * 6.28318) * 0.27, 0.49 + sin((k / 16) * 6.28318) * 0.27, -0.76),
                  );
                  pipe(t, ring, 0.05, 6);
                },
                shiny,
              );
              m.part(
                i === 1 ? 'pool' : 'navy',
                (t) => board(t, round(16, 0.26, 0, 0.49), -0.765, 0.02),
                shiny,
              );
              if (i === 1) m.at({ at: [0, 0.4, -0.76], deg: 55, scale: 1.25 }, () => good(m, 'ducks', 0));
              else
                m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0.49, 0], rate: 0.5 }, () => {
                  for (let k = 0; k < 4; k++)
                    m.part(
                      ['tomato', 'pool', 'sunflower', 'icing'][(k + i) % 4]!,
                      (t) =>
                        ball(t, cos(k * 1.6) * 0.13, 0.49 + sin(k * 1.6) * 0.13, -0.775, 0.085, 0.8, 8, 4),
                      matt,
                    );
                });
            }),
        );
        // Folded, or meant to be.
        if (i !== 1)
          m.at({ at: [0, 1.08, -0.36], deg: i * 20 - 14, scale: 1.7 }, () => good(m, 'jumpers', i + 1));
        else {
          m.part('leaf', (t) => soft(t, -0.17, 0.17, 1.08, 1.5, -0.45, -0.22, 0.03), satin);
          m.part('sunflower', (t) => board(t, round(12, 0.12, 0, 1.3), -0.46, 0.02), flat);
          m.part(
            'snow',
            (t) => {
              for (const [x, y] of [
                [-0.05, 1.27],
                [0.05, 1.32],
                [0, 1.35],
              ] as const)
                board(t, round(8, 0.035, x, y), -0.47, 0.02);
            },
            flat,
          );
        }
      });
    m.place([W * 0.5, 0, -1.25], 'work', 'work', 180);
  },
});

/** The line where single socks wait to be claimed. */
export const lost = piece({
  id: 'in_c002_lost',
  name: 'Lost socks',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Length', 3.4, 1.4, 6, 0.1), n: count('Socks', 7, 3, 12) },
  build(o, m) {
    const y = (x: number) => -0.2 * (1 - (x / (o.w / 2)) * (x / (o.w / 2)));
    m.part('birch', (t) =>
      pipe(
        t,
        Array.from({ length: 11 }, (_, i) => v((i / 10 - 0.5) * o.w, y((i / 10 - 0.5) * o.w), -0.16)),
        0.014,
        4,
      ),
    );
    const cs = [
      ['tomato', 'snow'],
      ['pool', 'navy'],
      ['sunflower', 'tomato'],
      ['plum', 'mintice'],
      ['snow', 'teal'],
      ['marigold', 'snow'],
      ['mintice', 'plum'],
      ['icing', 'red'],
    ] as const;
    m.toy(
      {
        name: 'lost sock',
        kind: 'once',
        secs: 2,
        sound: 'squeak',
        says: [
          'Lost: one sock. Answers to “Lefty”.',
          'Found: one sock. It isn’t that one.',
          'Have you seen this sock? Neither has the other one.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = ((i + 0.5) / o.n - 0.5) * o.w * 0.94;
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [x, y(x), -0.16], by: 0.16, every: 0.9, phase: i * 0.27 },
            () => {
              m.at({ at: [x, y(x) - 0.01, -0.17] }, () => sock(m, cs[i % 8]![0], cs[i % 8]![1], i, 1.02));
              m.part('pinewood', (t) =>
                soft(t, x - 0.02, x + 0.02, y(x) - 0.06, y(x) + 0.06, -0.22, -0.12, 0.008),
              );
            },
            false,
          );
        }
      },
    );
  },
});

/** Suds that got out, with somebody in charge of them. */
export const suds = piece({
  id: 'in_c002_suds',
  name: 'Suds',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How far they have got', 1, 0.5, 2, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 15; i++) {
            const a = i * 2.4;
            const q = 0.17 * Math.sqrt(i);
            ball(t, cos(a) * q, 0.12 + (1 - q / 0.7) * 0.36, sin(a) * q, 0.24 - q * 0.1, 0.92, 10, 6);
          }
        },
        { gloss: 0.7 },
      );
      m.part('powder', (t) => disc(t, 0, 0.007, 0, 0.92, 18), flat);
      m.toy(
        {
          name: 'duck',
          kind: 'once',
          secs: 2.2,
          sound: 'quack',
          says: ['Quack. That means full load only.', 'It runs the place. Nobody knows who hired it.'],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.8 }, () =>
            m.at({ at: [0, 0.66, 0], deg: 20, scale: 2.7 }, () => good(m, 'ducks', 0)),
          );
          for (let i = 0; i < 6; i++)
            m.move(
              { k: 'ride', way: [speck(i, 2) * 0.5 - 0.25, 1.9, 0], every: 2.2 + i * 0.4, phase: i / 6 },
              () =>
                m.part(
                  'ice',
                  (t) =>
                    ball(
                      t,
                      (speck(i, 5) - 0.5) * 0.9,
                      0.5,
                      (speck(i, 8) - 0.5) * 0.5,
                      0.06 + (i % 3) * 0.035,
                      1,
                      9,
                      5,
                    ),
                  { clear: true, casts: false, gloss: 1 },
                ),
            );
        },
      );
    });
  },
});

/** On the bench in a towel, watching: a sheep whose wool is in with the coloureds. */
export const sheep = piece({
  id: 'in_c002_sheep',
  name: 'Sheep in a towel',
  shelf: 'seats',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'oak',
      (t) => {
        soft(t, -1, 1, 0.38, 0.46, -0.24, 0.24, 0.025);
        for (const x of [-0.82, 0.82]) soft(t, x - 0.05, x + 0.05, 0, 0.39, -0.2, 0.2, 0.02);
      },
      satin,
    );
    m.at({ at: [0.42, 0.46, 0.02], scale: 1.12 }, () =>
      m.toy(
        {
          name: 'sheep',
          kind: 'once',
          secs: 2.4,
          sound: 'boing',
          says: [
            'That’s mine, going round. The white one.',
            'Cold wash, please. I shrink.',
            'Baa. It means twenty more minutes.',
          ],
        },
        () =>
          folk(m, {
            c: 'shell',
            ear: 'none',
            muzzle: 'cream2',
            nose: 'coral',
            sit: true,
            arms: 'front',
            feet: 'black',
            nods: { k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0], by: 0.14, every: 2.6 },
            body: () => {
              m.part(
                'lagoon',
                (t) =>
                  lathe(t, [p(0.235, 0.02), p(0.25, 0.16), p(0.225, 0.34), p(0.17, 0.46), p(0.14, 0.44)], 14),
                matt,
              );
              m.part('snow', (t) => lathe(t, [p(0.247, 0.07), p(0.254, 0.11)], 14), matt);
              // (Its hat is Monday's paper.)
              m.at({ at: [HEAD[0], HEAD[1] + 0.13, HEAD[2]], tip: 4 }, () => {
                m.part(
                  'paper',
                  (t) => {
                    facing2(t, [v(-0.3, 0, -0.05), v(0.3, 0, -0.05), v(0, 0.3, 0)]);
                    facing2(t, [v(-0.3, 0, 0.05), v(0.3, 0, 0.05), v(0, 0.3, 0)]);
                    soft(t, -0.26, 0.26, -0.03, 0.07, -0.1, 0.1, 0.01);
                  },
                  flat,
                );
                m.part(
                  'slate',
                  (t) => {
                    for (let i = 0; i < 3; i++)
                      box(
                        t,
                        -0.17 + i * 0.03,
                        0.17 - i * 0.05,
                        0.005 + i * 0.022,
                        0.014 + i * 0.022,
                        -0.103,
                        -0.1,
                      );
                  },
                  flat,
                );
              });
            },
            head: () => {
              m.part('shell-', (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(s * 0.17, 0.06, 0), v(s * 0.29, 0.03, 0), v(s * 0.34, -0.02, 0)],
                    [0.04, 0.05, 0.02],
                    6,
                  );
              });
            },
          }),
      ),
    );
    m.place([-0.45, 0.46, 0], 'rest', 'sit', 0);
  },
});

/** A basket on wheels, and what was in it. */
export const hamper = piece({
  id: 'in_c002_hamper',
  name: 'Basket of washing',
  shelf: 'show',
  zero: 'middle',
  params: { skin: skin('two') },
  build(o, m) {
    m.part('larch', (t) => {
      soft(t, -0.44, 0.44, 0.18, 0.62, -0.3, 0.3, 0.05);
    });
    m.part('oak', (t) => {
      soft(t, -0.49, 0.49, 0.58, 0.66, -0.35, 0.35, 0.03);
      for (const y of [0.28, 0.44]) soft(t, -0.45, 0.45, y, y + 0.05, -0.312, 0.312, 0.01);
    });
    m.part(
      'ink',
      (t) => {
        for (const x of [-0.34, 0.34]) for (const z of [-0.22, 0.22]) ball(t, x, 0.09, z, 0.09, 1, 8, 5);
      },
      shiny,
    );
    const cs = ['snow', o.skin, 'sunflower', 'lagoon', 'icing', 'snow'];
    cs.forEach((c, i) =>
      m.part(
        c,
        (t) => ball(t, ((i % 3) - 1) * 0.25, 0.68 + (i % 2) * 0.07, (i < 3 ? -1 : 1) * 0.13, 0.19, 0.8, 9, 5),
        matt,
      ),
    );
    m.at({ at: [-0.36, 0.72, -0.32], tip: 8 }, () => sock(m, 'mintice', 'plum', 0, 0.95));
    m.part(
      'sunflower',
      (t) =>
        pipe(
          t,
          bend([0.2, 0.7, -0.33], [0.3, 0.6, -0.42], [0.34, 0.2, -0.36], 4),
          [0.09, 0.08, 0.06, 0.07, 0.05],
          6,
        ),
      matt,
    );
  },
});

/** On the clothes horse: two shirts, and somebody who was put in with the sheets by mistake. */
export const horse = piece({
  id: 'in_c002_horse',
  name: 'Clothes horse',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('birch', (t) => {
      for (const s of [-1, 1])
        for (const z of [-1, 1]) pipe(t, [v(s * 0.82, 0, z * 0.34), v(s * 0.82, 1.46, 0)], 0.03, 6);
      for (const [y, z] of [
        [1.44, 0],
        [0.95, 0.12],
        [0.95, -0.12],
        [0.45, 0.24],
      ] as const)
        pipe(t, [v(-0.86, y, z), v(0.86, y, z)], 0.02, 5);
    });
    m.toy(
      {
        name: 'sheet',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: [
          'Woooo! Sorry. I’m nearly dry.',
          'I only came in for a pillowcase.',
          'They pegged me out before I could say.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.46, 0], by: 0.16, every: 1.4 }, () => {
          m.part(
            'paper',
            (t) =>
              lathe(
                t,
                [p(0.38, 0.42), p(0.33, 0.62), p(0.29, 1), p(0.26, 1.28), p(0.17, 1.45), p(0, 1.52)],
                14,
                -0.36,
                -0.06,
              ),
            { gloss: 0.1 },
          );
          m.part('paper', (t) => {
            for (let i = 0; i < 7; i++)
              ball(t, -0.36 + cos(i * 0.8976) * 0.3, 0.43, -0.06 + sin(i * 0.8976) * 0.3, 0.115, 1.1, 8, 4);
            for (const s of [-1, 1])
              pipe(t, [v(-0.36 + s * 0.26, 1.02, -0.12), v(-0.36 + s * 0.44, 0.94, -0.26)], [0.09, 0.05], 7);
          });
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, -0.36 + s * 0.095, 1.2, -0.315, 0.042, 1.5, 8, 5);
              ball(t, -0.36, 1.05, -0.35, 0.035, 1.2, 7, 4);
            },
            shiny,
          );
          m.part('coral', (t) => {
            for (const s of [-1, 1]) ball(t, -0.36 + s * 0.17, 1.1, -0.29, 0.035, 0.7, 6, 3);
          });
          m.part('tomato', (t) => {
            for (const s of [-1, 1])
              soft(t, -0.36 + s * 0.13 - 0.022, -0.36 + s * 0.13 + 0.022, 1.42, 1.58, -0.12, 0.02, 0.01);
          });
        }),
    );
    for (const [i, c] of ['two', 'sunflower'].entries())
      m.move(
        { k: 'swing', axis: [1, 0, 0], at: [0, 1.44, 0], by: 0.05, every: 2.2 + i * 0.5 },
        () => {
          const x = 0.26 + i * 0.42;
          m.part(
            c,
            (t) => {
              board(
                t,
                [
                  p(x - 0.17, 0.82),
                  p(x + 0.17, 0.82),
                  p(x + 0.17, 1.2),
                  p(x + 0.27, 1.12),
                  p(x + 0.31, 1.24),
                  p(x + 0.14, 1.42),
                  p(x - 0.14, 1.42),
                  p(x - 0.31, 1.24),
                  p(x - 0.27, 1.12),
                  p(x - 0.17, 1.2),
                ].map(([a, b]) => p(x + (a - x) * 0.82, b)),
                -0.06 - i * 0.03,
                0.05,
                0.015,
              );
            },
            matt,
          );
          m.part('snow', (t) => {
            for (const y of [0.92, 1.03, 1.14]) ball(t, x, y, -0.065 - i * 0.03, 0.018, 1, 6, 3);
          });
        },
        false,
      );
    m.place([0.3, 0, -0.8], 'watch', 'stand', 180);
  },
});

/** The drum's holes go on across the floor, rings of them. */
export const rings = piece({
  id: 'in_c002_rings',
  name: 'Bottom of the drum',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Across', 7.4, 4, 12, 0.1), d: size('Back', 6.4, 4, 12, 0.1) },
  build(o, m) {
    m.part(
      'powder-',
      (t) => {
        for (const [k, n] of [
          [0.18, 7],
          [0.34, 13],
          [0.5, 19],
          [0.66, 25],
          [0.82, 31],
        ] as const)
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 6.28318 + k * 5;
            disc(t, cos(a) * (o.w / 2) * k, 0.005, sin(a) * (o.d / 2) * k, 0.075, 8);
          }
      },
      flat,
    );
  },
});

const holes = [1, 2, 3, 4, 5, 9, 10, 11, 12, 13];
const room: RoomRecipe = {
  v: 1,
  id: 'C002',
  name: 'Launderette',
  w: 7.6,
  d: 6.6,
  h: 3.3,
  shape: 'round',
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'ice',
    floor2: 'ice',
    wall: 'powder',
    wall2: 'powder',
    trim: 'chrome',
    one: 'lagoon',
    two: 'coral',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'Whites, colours, teddies. Three piles.',
    'If it shrinks, it’s a gift for somebody smaller.',
    'We’ve one sock of every kind there is.',
    'You came in through the door. Everybody does, once.',
    'Next spin’s at four. Hold on to something.',
  ],
  openings: [
    { kind: 'door', wall: 0, w: 1.4, h: 2.4, top: 'arch', glass: true, c: 'navy' },
    { kind: 'window', wall: 10, w: 1.2, h: 1.2, up: 1.05, top: 'round', bars: 'none', c: 'coral' },
    { kind: 'window', wall: 4, w: 1.2, h: 1.2, up: 1.05, top: 'round', bars: 'none', c: 'coral' },
  ],
  pieces: [
    ...holes.map((i) => ({
      p: 'in_c002_drum',
      wall: [i, 0] as [number, number],
      o: {
        w: 1.7,
        h: 3.3,
        fins: i === 5 || i === 9 || i === 12 ? 1 : 0,
        low: i === 4 || i === 10 ? 2.4 : 0.4,
      },
    })),
    { p: 'in_c002_rings', at: [0, 0, 0], o: { w: 7.6, d: 6.6 } },
    { p: 'in_c002_porthole', wall: [7, 0, 1.72], o: { r: 1.08, skin: 'coral' } },
    { p: 'in_c002_washers', at: [2.02, 0, 2.02], deg: -28, o: { n: 2 } },
    { p: 'in_c002_washers', at: [-2.1, 0, 1.95], deg: 30, o: { n: 2 } },
    { p: 'in_c002_lost', wall: [9, 0.4, 2.95], o: { w: 1.5, n: 3 } },
    { p: 'in_c002_lost', wall: [5, -0.35, 2.95], o: { w: 1.5, n: 3 } },
    { p: 'in_c002_sheep', at: [-0.1, 0, 0.35], deg: 166 },
    { p: 'in_c002_suds', at: [-2.5, 0, -0.9], o: { s: 0.95 } },
    { p: 'in_c002_hamper', at: [-0.75, 0, -1.85], deg: -18 },
    { p: 'in_c002_horse', at: [2.0, 0, -1.55], deg: -8 },
    { p: 'in_till', at: [2.35, 0, 0.0], deg: -12, o: { w: 1.4, skin: 'coral', front: 'dots' } },
    { p: 'in_pendant', at: [1.7, 0, -0.6], o: { kind: 'ball', skin: 'sunflower', drop: 0.7 } },
    { p: 'in_pendant', at: [-1.6, 0, -0.4], o: { kind: 'ball', skin: 'coral', drop: 0.9 } },
  ],
};
export default room;

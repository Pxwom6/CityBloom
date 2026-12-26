import { boots } from '../../../kit/shelves/insideHome';
import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import { ball, bend, box, cos, drum, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import { around, disc, flat, leaf, lit, matt, satin, shiny } from './_tower';

/** How far up each step of the garden is. */
const RISE = 0.27;
/** Where one ends and the next begins, from the right of the picture to the left. */
const EDGES = [-1.7, -0.02, 1.66, 3.34, 5.02];

/** The floor goes up in steps, each with its grass, a board to hold it, and pebbles where one treads. */
export const terraces = piece({
  id: 'in_r213_terraces',
  name: 'Garden in steps',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { d: size('Depth', 6, 3, 9, 0.1) },
  build(o, m) {
    const Z = o.d / 2;
    for (let i = 0; i < 4; i++) {
      const [x0, x1, y] = [EDGES[i]!, EDGES[4]!, RISE * (i + 1)];
      m.part(
        'larch',
        (t) => {
          for (let k = 0; k < 3; k++)
            soft(
              t,
              x0 - 0.03,
              x0 + 0.06,
              y - RISE + 0.01 + k * 0.08,
              y - RISE + 0.085 + k * 0.08,
              -Z,
              Z,
              0.015,
            );
          for (let k = 0; k < 5; k++)
            soft(
              t,
              x0 - 0.06,
              x0 + 0.02,
              y - RISE,
              y + 0.03,
              -Z + 0.5 + (k * (o.d - 1)) / 4 - 0.05,
              -Z + 0.5 + (k * (o.d - 1)) / 4 + 0.05,
              0.015,
            );
        },
        { gloss: 0.2 },
      );
      m.part(
        ['lettuce', 'lettuce+', 'lettuce', 'lettuce+'][i]!,
        (t) => box(t, x0 + 0.04, EDGES[i + 1]! + (i < 3 ? 0.04 : 0), 0, y, -Z + 0.03, Z, ['y-']),
        { ...matt, crease: 0, casts: false },
      );
      // (Its front, in boards.)
      m.part(
        'larch',
        (t) => {
          for (let k = 0; k < (i + 1) * 3; k++)
            soft(t, x0, EDGES[i + 1]!, 0.01 + k * 0.09, 0.085 + k * 0.09, -Z, -Z + 0.05, 0.015);
        },
        { gloss: 0.2 },
      );
      m.step(x0, x1, -Z, Z, y);
    }
    // Flat stones to step on.
    m.part(
      'mist',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const x = EDGES[0]! - 0.55 + i * 0.8;
          const s = EDGES.filter((e) => x > e - 0.05).length;
          disc(t, x, s * RISE + 0.012, -1.25 + 0.14 * sin(i * 2.1), 0.25, 9, 0.8);
        }
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 22; i++) {
          const x = EDGES[0]! + 0.3 + ((i * 0.618) % 1) * 6.2;
          const s = EDGES.filter((e) => x > e).length;
          disc(t, x, s * RISE + 0.014, (((i * 0.37) % 1) - 0.5) * o.d * 0.92, 0.045, 6);
        }
      },
      flat,
    );
  },
});

/** Radishes in a row: pull one, and it is mostly the one you didn't expect. */
export const radishes = piece({
  id: 'in_r213_radishes',
  name: 'Radishes',
  shelf: 'show',
  zero: 'back',
  params: { n: count('How many', 5, 2, 9) },
  build(o, m) {
    const w = o.n * 0.3 + 0.2;
    m.part(
      'larch',
      (t) => {
        soft(t, -w / 2, w / 2, 0, 0.26, -0.72, 0, 0.03);
      },
      { gloss: 0.2 },
    );
    m.part(
      'choc',
      (t) => {
        soft(t, -w / 2 + 0.05, w / 2 - 0.05, 0.2, 0.28, -0.67, -0.05, 0.02);
        for (let i = 0; i < o.n; i++) ball(t, w / 2 - 0.25 - i * 0.3, 0.26, -0.38, 0.14, 0.5, 8, 4);
      },
      matt,
    );
    const top = (x: number, z: number, k = 1, y = 0.36) =>
      m.part(
        'leaf',
        (t) =>
          around(
            5,
            (c, s) =>
              leaf(
                t,
                bend(
                  [x, y, z],
                  [x + c * 0.07 * k, y + 0.24 * k, z + s * 0.07 * k],
                  [x + c * 0.2 * k, y + 0.26 * k, z + s * 0.18 * k],
                  4,
                ),
                0.11 * k,
                [-s, 0, c],
              ),
            x,
          ),
        matt,
      );
    const root = (x: number, z: number, y: number, r: number) =>
      m.part('flamingo', (t) => ball(t, x, y, z, r, 0.95, 11, 7), shiny);
    const big = 1;
    for (let i = 0; i < o.n; i++) {
      const x = w / 2 - 0.25 - i * 0.3;
      if (i === big) continue;
      top(x, -0.38, 0.9 + 0.15 * (i % 2));
      root(x, -0.38, 0.3, 0.085);
    }
    m.toy(
      {
        name: 'radish',
        sound: 'pop',
        says: ['Oh. It goes on a bit.', 'Pull! Pull! …Put it back.', 'He says it’s warm down there.'],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.62, 0] }, () => {
          const x = w / 2 - 0.25 - big * 0.3;
          top(x, -0.38, 1.25, 0.4);
          m.part(
            'flamingo',
            (t) => {
              ball(t, x, 0.1, -0.38, 0.24, 1.05, 14, 9);
            },
            shiny,
          );
          m.part(
            'snow',
            (t) => {
              pipe(
                t,
                [v(x, -0.08, -0.38), v(x + 0.02, -0.26, -0.38), v(x - 0.03, -0.36, -0.38)],
                [0.12, 0.03, 0.008],
                8,
              );
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, x + s * 0.08, 0.14, -0.6, 0.024, 1, 7, 4);
              pipe(t, bend([x + 0.06, 0.06, -0.605], [x, 0.0, -0.61], [x - 0.06, 0.06, -0.605], 4), 0.009, 4);
            },
            shiny,
          );
        }),
    );
  },
});

/** Roses on an arch over a bench: sit, and be rained on by petals. */
export const roses = piece({
  id: 'in_r213_roses',
  name: 'Bench under roses',
  shelf: 'seats',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 1.45, 1, 2, 0.05), c: skin('icing', 'Roses') },
  build(o, m) {
    const w = o.w / 2;
    m.solid(-w, w, -0.62, 0, 0.5);
    m.part(
      'snow',
      (t) => {
        soft(t, -w + 0.1, w - 0.1, 0.4, 0.46, -0.58, -0.12, 0.02);
        for (const x of [-w + 0.18, w - 0.18]) soft(t, x - 0.03, x + 0.03, 0, 0.41, -0.54, -0.16, 0.01);
        for (let i = 0; i < 6; i++) {
          const x = -w + 0.2 + (i * (o.w - 0.4)) / 5;
          soft(t, x - 0.03, x + 0.03, 0.44, 0.9, -0.13, -0.09, 0.01);
        }
        soft(t, -w + 0.1, w - 0.1, 0.86, 0.94, -0.15, -0.07, 0.02);
        const arch = (z: number) =>
          pipe(
            t,
            Array.from({ length: 11 }, (_, i) => {
              const a = (i / 10) * 3.14159;
              return v(cos(a) * w, i === 0 || i === 10 ? 0 : 1.45 + sin(a) * 0.6, z);
            }),
            0.028,
            6,
          );
        arch(-0.06);
        arch(-0.62);
      },
      satin,
    );
    const on = (i: number, n: number): [number, number] => {
      const a = ((i + 0.5) / n) * 3.14159;
      return [
        cos(a) * (w + 0.02),
        a < 0.45 || a > 2.7 ? 0.55 + (((i * 3) % n) / n) * 0.9 : 1.45 + sin(a) * 0.62,
      ];
    };
    for (const q of [0, 1])
      m.part(
        q ? 'leaf-' : 'leaf',
        (t) => {
          for (let i = q; i < 26; i += 2) {
            const [x, y] = on(i, 26);
            ball(t, x, y, -0.34 + 0.24 * cos(i * 2.3), 0.13 + 0.03 * (i % 3), 0.85, 7, 4);
          }
        },
        matt,
      );
    for (const q of [0, 1])
      m.part(
        q ? o.c : 'tomato',
        (t) => {
          for (let i = q; i < 18; i += 2) {
            const [x, y] = on(i, 18);
            const z = -0.5 - 0.1 * cos(i * 1.9);
            ball(t, x, y + 0.05, z, 0.075, 0.85, 8, 5);
            ball(t, x, y + 0.055, z - 0.045, 0.045, 0.8, 7, 4);
          }
        },
        matt,
      );
    m.toy(
      {
        name: 'roses',
        kind: 'once',
        secs: 4,
        sound: 'swish',
        says: ['Petals. It does that when it’s pleased.', 'Mind the thorns. The cushion didn’t.'],
      },
      () => {
        for (let i = 0; i < 7; i++) {
          const x = -w + 0.3 + (i * (o.w - 0.6)) / 6;
          m.move({ k: 'flicker', at: [x, 1.75, -0.4], by: 0, rate: 1 }, () =>
            m.move(
              {
                k: 'ride',
                way: [0.18 * (i % 2 ? 1 : -1), -1.4, -0.25],
                every: 2.4,
                phase: ((i * 3) % 7) / 7,
              },
              () => m.part(i % 2 ? o.c : 'tomato', (t) => ball(t, x, 1.78, -0.4, 0.045, 0.35, 6, 3), matt),
            ),
          );
        }
      },
    );
    m.part('three', (t) => soft(t, -w + 0.16, -w + 0.5, 0.45, 0.72, -0.34, -0.14, 0.05), matt);
    for (const x of [0.25, -0.2]) m.place([x, 0.44, -0.36], 'rest', 'sit');
  },
});

/** One gnome. */
function gnome(m: RoomMaker, hat: string, coat: string, out = false): void {
  m.part(
    coat,
    (t) => {
      lathe(t, [p(0, 0.04), p(0.13, 0.04), p(0.15, 0.12), p(0.11, 0.28), p(0, 0.32)], 11);
      for (const s of [-1, 1])
        pipe(
          t,
          out
            ? [v(s * 0.1, 0.25, 0), v(s * 0.09, 0.22, -0.15)]
            : [v(s * 0.1, 0.26, 0), v(s * 0.16, 0.16, -0.05)],
          [0.045, 0.035],
          6,
        );
    },
    satin,
  );
  m.part(
    'choc',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.06, 0.035, -0.06, 0.055, 0.7, 7, 4);
    },
    satin,
  );
  m.part(
    'peach',
    (t) => {
      ball(t, 0, 0.36, -0.01, 0.092, 1, 10, 6);
      ball(t, 0, 0.36, -0.11, 0.032, 1, 7, 4);
    },
    matt,
  );
  m.part(
    'snow',
    (t) => {
      ball(t, 0, 0.29, -0.06, 0.085, 1.05, 9, 5);
      pipe(t, [v(0, 0.28, -0.09), v(0, 0.15, -0.13)], [0.075, 0.012], 7);
    },
    matt,
  );
  m.part(
    hat,
    (t) => lathe(t, [p(0.115, 0.4), p(0.1, 0.45), p(0.05, 0.62), p(0.012, 0.76), p(0, 0.77)], 12, 0, 0.005),
    satin,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.036, 0.39, -0.092, 0.012, 1, 6, 3);
    },
    shiny,
  );
}

/** Gnomes. One pushes a barrow, one is only thinking, and one fishes: over the edge, in the next garden down. */
export const gnomes = piece({
  id: 'in_r213_gnomes',
  name: 'Gnomes, one fishing',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { down: size('How far down he fishes', 0.27, 0, 1, 0.01) },
  build(o, m) {
    // (He sits at the edge on −x.)
    m.solid(-0.1, 0.3, -0.2, 0.2, 0.7);
    m.part(
      'stone',
      (t) => {
        ball(t, 0.08, 0.1, 0, 0.24, 0.6, 9, 5);
      },
      matt,
    );
    m.toy(
      {
        name: 'gnome',
        kind: 'once',
        secs: 3,
        sound: 'splash',
        says: [
          'A bite! A boot. The same boot.',
          'Shh. He’s been here since Easter.',
          'He throws them all back. They ask him to.',
        ],
      },
      () => {
        m.at({ at: [0.05, 0.18, 0], deg: 90, scale: 1.25 }, () => gnome(m, 'tomato', 'lagoon', true));
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.12, 0.44, 0], by: 0.16, every: 1.5 }, () => {
          m.part(
            'birch',
            (t) =>
              pipe(
                t,
                bend([-0.02, 0.4, 0], [-0.5, 0.82, 0], [-0.95, 0.86, 0], 6),
                [0.018, 0.016, 0.014, 0.012, 0.01, 0.008, 0.006],
                5,
              ),
            satin,
          );
          m.part('snow', (t) => pipe(t, [v(-0.95, 0.86, 0), v(-0.97, 0.08 - o.down, 0)], 0.005, 3), {
            casts: false,
          });
          m.part('tomato', (t) => ball(t, -0.97, 0.12 - o.down, 0, 0.045, 1, 8, 5), shiny);
        });
      },
    );
    m.at({ at: [0.35, 0, 0.85], deg: 40, scale: 1.35 }, () => gnome(m, 'sunflower', 'plum'));
    m.at({ at: [0.25, 0, -0.75], deg: 15, scale: 1.15 }, () => {
      gnome(m, 'leaf', 'tomato', true);
    });
    // The barrow, with a biscuit's worth of soil.
    m.at({ at: [0.17, 0, -1.12], deg: 15 }, () => {
      m.part(
        'verdigris',
        (t) => {
          lathe(t, [p(0, 0.12), p(0.12, 0.12), p(0.18, 0.27), p(0.165, 0.27), p(0, 0.2)], 10);
          for (const s of [-1, 1]) pipe(t, [v(s * 0.13, 0.2, 0.1), v(s * 0.11, 0.26, 0.34)], 0.014, 5);
        },
        satin,
      );
      m.part('choc', (t) => ball(t, 0, 0.23, 0, 0.13, 0.5, 8, 4), matt);
      m.part('ink', (t) => pipe(t, [v(-0.02, 0.06, -0.17), v(0.02, 0.06, -0.17)], 0.06, 10), satin);
    });
  },
});

/** A paddling pool, three rings high, with somebody's whole navy in it. */
export const pool = piece({
  id: 'in_r213_pool',
  name: 'Paddling pool',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.72, 0.5, 1.4, 0.02) },
  build(o, m) {
    const r = o.r;
    for (let k = 0; k < 3; k++)
      m.part(
        ['tomato', 'snow', 'lagoon'][k]!,
        (t) =>
          pipe(
            t,
            Array.from({ length: 25 }, (_, i) =>
              v(cos(i * 0.2618) * r, 0.075 + k * 0.12, sin(i * 0.2618) * r),
            ),
            0.075,
            7,
          ),
        shiny,
      );
    m.part('pool', (t) => disc(t, 0, 0.27, 0, r - 0.02, 22), { gloss: 1, casts: false });
    m.part(
      'snow',
      (t) => {
        for (const [x, z, q] of [
          [-0.2, 0.2, 0.09],
          [0.28, -0.18, 0.07],
        ] as const)
          disc(t, x, 0.274, z, q, 9, 0.6);
      },
      flat,
    );
    m.toy(
      {
        name: 'paddling pool',
        on: true,
        sound: 'splash',
        says: ['Shoes off! Socks! …Oh well.', 'The navy’s out: two ducks and a colander.'],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.05 }, () => {
          m.at({ at: [r * 0.5, 0.27, 0], deg: 0 }, () =>
            m.move({ k: 'bob', way: [0, 0.025, 0], every: 1.4 }, () => good(m, 'ducks', 0)),
          );
          m.at({ at: [-r * 0.42, 0.27, r * 0.2], deg: 150, scale: 0.8 }, () =>
            m.move({ k: 'bob', way: [0, 0.025, 0], every: 1.1 }, () => good(m, 'ducks', 1)),
          );
        });
      },
    );
  },
});

/** The bedside table, for wellingtons. The lamp is on the floor: it knows its place. */
export const wellies = piece({
  id: 'in_r213_bedside',
  name: 'Wellingtons on the bedside table',
  shelf: 'tables',
  zero: 'middle',
  params: { a: skin('leaf', 'Boots') },
  build(o, m) {
    m.part(
      'wood',
      (t) => {
        drum(t, 0, 0, 0.46, 0.52, 0.26, 16, 0.02);
        for (const a of [0.5, 2.6, 4.7])
          pipe(t, [v(cos(a) * 0.12, 0.47, sin(a) * 0.12), v(cos(a) * 0.22, 0, sin(a) * 0.22)], 0.022, 6);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'wellingtons',
        kind: 'once',
        secs: 1.5,
        sound: 'squeak',
        says: ['In case of a puddle in the night.', 'There’s a radish in the left one.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.35 }, () =>
          m.at({ at: [0, 0.52, 0], deg: 20, scale: 1.15 }, () => boots(m, 0, 0, o.a, 'butter')),
        ),
    );
  },
});

/** A lantern on a hook stuck in the grass. */
export const lantern = piece({
  id: 'in_r213_lantern',
  name: 'Garden lantern',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How tall', 1.3, 0.6, 2.4, 0.1), skin: skin('tomato') },
  build(o, m) {
    const h = o.h;
    m.part(
      'ink',
      (t) =>
        pipe(
          t,
          [
            v(0.18, 0, 0),
            v(0.18, h, 0),
            ...bend([0.18, h, 0], [0.16, h + 0.2, 0], [0, h + 0.06, 0], 5).slice(1),
          ],
          0.018,
          6,
        ),
      satin,
    );
    m.toy(
      {
        name: 'lantern',
        sound: 'match',
        dusk: true,
        says: ['A moth lives in it. She pays rent.', 'Lit at tea time.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, h + 0.05, 0], by: 0.06, every: 2.6 }, () => {
          m.part(
            o.skin,
            (t) => {
              lathe(t, [p(0, h + 0.03), p(0.05, h), p(0.15, h - 0.1), p(0.14, h - 0.11)], 10);
              drum(t, 0, 0, h - 0.4, h - 0.36, 0.13, 10, 0.01);
              for (const a of [0.8, 2.37, 3.94, 5.5])
                pipe(
                  t,
                  [v(cos(a) * 0.11, h - 0.38, sin(a) * 0.11), v(cos(a) * 0.11, h - 0.1, sin(a) * 0.11)],
                  0.01,
                  4,
                );
            },
            shiny,
          );
          m.part(
            'bulb',
            (t) =>
              lathe(
                t,
                [p(0, h - 0.36), p(0.08, h - 0.36), p(0.095, h - 0.22), p(0.07, h - 0.11), p(0, h - 0.11)],
                11,
              ),
            lit,
          );
          m.lamp([0, h - 0.2, -0.25], 'bulb', 1, 4);
        }),
    );
  },
});

/** Garden staircase: five floors of garden, one flat, and your boots by your pillow. */
const room: RoomRecipe = {
  v: 1,
  id: 'R213',
  name: 'Garden staircase',
  w: 10.04,
  d: 6.2,
  h: 3.6,
  floor: 'stone',
  paper: 'plain',
  paint: {
    wall: 'peach',
    floor: 'sand',
    floor2: 'oat',
    trim: 'snow',
    wood: 'larch',
    one: 'lagoon',
    two: 'tomato',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 'front', along: -3.1, w: 1.1, h: 2.2, top: 'arch', c: 'tomato' },
    { kind: 'window', wall: 'back', along: 3.4, w: 1.7, h: 1.6, up: 1.2, bars: 'middle' },
    { kind: 'window', wall: 'back', along: -0.8, w: 1.2, h: 1.3, up: 1.75, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.5, h: 1.2, up: 2.0, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r213_terraces', at: [0, 0, 0], o: { d: 6.2 } },
    // Down here: breakfast and radishes.
    { p: 'in_counter', wall: ['back', 4.05], o: { w: 1.7, skin: 'two', has: 'both' } },
    { p: 'in_r213_radishes', wall: ['back', 2.45], o: { n: 4 } },
    { nook: 'table', at: [-3.35, 0, 0.2] },
    { p: 'in_pendant', at: [-3.35, 0, 0.2], o: { kind: 'cone', drop: 1.7, skin: 'two', power: 1.2 } },
    // Roses.
    { p: 'in_r213_roses', at: [-0.87, 0.27, 3.08], o: { w: 1.45 } },
    { p: 'in_r213_lantern', at: [-0.6, 0.27, 0.35], deg: 10, o: { h: 1.25 } },
    // The pool.
    { p: 'in_r213_pool', at: [0.86, 0.54, 0.15], o: { r: 0.7 } },
    { nook: 'bed', wall: ['back', -0.82, 0.54] },
    // Gnomes.
    { p: 'in_r213_gnomes', at: [2.0, 0.81, 0.1], o: { down: 0.02 } },
    { nook: 'bed', wall: ['back', -2.5, 0.81] },
    // Bed.
    {
      p: 'in_bed',
      at: [4.17, 1.08, 3.08],
      o: { w: 1.55, l: 1.9, quilt: 'sunflower', pattern: 'patch', head: 'round', skin: 'larch' },
    },
    { p: 'in_r213_bedside', at: [4.55, 1.08, 0.75] },
    { p: 'in_r213_lantern', at: [3.75, 1.08, 0.6], o: { h: 1.2, skin: 'lagoon' } },
    { p: 'in_r213_lantern', at: [2.95, 0.81, -2.3], deg: 0, o: { h: 1.2, skin: 'sunflower' } },
    { nook: 'fond', at: [-4.15, 0, -1.75], deg: -10 },
    { nook: 'pet', at: [-2.35, 0, -2.2], deg: 20 },
    { p: 'in_doormat', at: [-3.1, 0, -2.7] },
  ],
};
export default room;

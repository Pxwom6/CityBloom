import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  lathe,
  pipe,
  p,
  round,
  sin,
  soft,
  v,
  prismZ,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { shiny, flat, show, mouse } from './_small';
import { laid, mat } from './_pair';

/** The frame. What is in it is only the back garden, but it has been very well hung. */
export const frame = piece({
  id: 'in_r022_3_frame',
  name: 'Picture frame',
  shelf: 'show',
  zero: 'wall',
  solid: 'none',
  params: {
    w: size('Width inside', 2.6, 1, 5, 0.1),
    h: size('Height inside', 1.7, 0.8, 3, 0.1),
    skin: skin('tomato'),
  },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h / 2];
    for (const [k, z, c] of [
      [0.34, 0.16, o.skin],
      [0.22, 0.24, `${o.skin}+`],
      [0.09, 0.3, o.skin],
    ] as const)
      m.part(
        c,
        (t) => {
          for (const s of [-1, 1]) {
            soft(t, s > 0 ? w : -w - k, s > 0 ? w + k : -w, -h - k, h + k, -z, 0, 0.025);
            soft(t, -w - k, w + k, s > 0 ? h : -h - k, s > 0 ? h + k : -h, -z, 0, 0.025);
          }
        },
        { gloss: 0.7 },
      );
    // The little light over it, as they have.
    m.toy(
      {
        name: 'picture light',
        dusk: true,
        sound: 'click',
        says: [
          '“Garden, with Washing.” Not for sale.',
          'It changes. That’s how you know it’s modern.',
          'Please don’t lean on the view.',
        ],
      },
      () => {
        m.part(
          'steel',
          (t) => {
            pipe(t, bend([0, h + 0.36, -0.05], [0, h + 0.62, -0.2], [0, h + 0.5, -0.5], 5), 0.018, 5);
            pipe(t, [v(-0.5, h + 0.49, -0.52), v(0.5, h + 0.49, -0.52)], 0.05, 8);
          },
          shiny,
        );
        m.part('bulb', (t) => soft(t, -0.46, 0.46, h + 0.43, h + 0.455, -0.55, -0.49, 0.008), {
          glow: 1,
          casts: false,
        });
        m.lamp([0, h * 0.7, -0.7], 'bulb', 1.2, 5);
      },
    );
    // And its label.
    m.part('snow', (t) => soft(t, w + 0.52, w + 0.78, -h - 0.02, -h + 0.16, -0.02, 0, 0.005), flat);
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 4; i++)
          box(
            t,
            w + 0.56,
            w + 0.74 - (i % 3) * 0.03,
            -h + 0.115 - i * 0.032,
            -h + 0.127 - i * 0.032,
            -0.024,
            -0.02,
          );
      },
      flat,
    );
  },
});

/** A cat, sitting exactly square. It took years. */
export const squareCat = piece({
  id: 'in_r022_3_cat',
  name: 'Square cat',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('coal', 'Fur') },
  build(o, m) {
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2.6,
        sound: 'meow',
        says: ['He’s a minimalist.', 'Meow. (Untitled, 2019.)', 'One must not disturb the corners.'],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            soft(t, -0.16, 0.16, 0, 0.3, -0.12, 0.2, 0.02);
            for (const s of [-1, 1]) soft(t, s * 0.09 - 0.05, s * 0.09 + 0.05, 0, 0.07, -0.21, -0.08, 0.012);
            soft(t, 0.16, 0.22, 0, 0.06, -0.12, 0.2, 0.012);
          },
          { gloss: 0.3 },
        );
        m.move({ k: 'open', axis: [0, 1, 0], at: [0, 0, 0], by: 1.5708, time: 0.5 }, () => {
          m.part(
            o.skin,
            (t) => {
              soft(t, -0.13, 0.13, 0.31, 0.53, -0.16, 0.08, 0.02);
              for (const s of [-1, 1])
                prismZ(t, [p(s * 0.13, 0.52), p(s * 0.04, 0.52), p(s * 0.13, 0.62)], -0.07, -0.01);
            },
            { gloss: 0.3 },
          );
          m.part(
            'sunflower',
            (t) => {
              for (const s of [-1, 1])
                box(t, s * 0.062 - 0.026, s * 0.062 + 0.026, 0.42, 0.462, -0.166, -0.158);
            },
            { gloss: 1, crease: 0 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1])
                box(t, s * 0.062 - 0.009, s * 0.062 + 0.009, 0.42, 0.462, -0.17, -0.165);
            },
            flat,
          );
          m.part('icing', (t) => box(t, -0.016, 0.016, 0.385, 0.405, -0.168, -0.158));
        });
      },
    );
  },
});

/** One orange. */
export const orange = piece({
  id: 'in_r022_3_orange',
  name: 'Bowl with one orange',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solid(-0.24, 0.24, -0.24, 0.24, 1);
    m.part('snow', (t) => soft(t, -0.24, 0.24, 0, 0.95, -0.24, 0.24, 0.01), { gloss: 0.5 });
    m.part(
      'ink',
      (t) => {
        lathe(t, [p(0, 0.955), p(0.08, 0.955), p(0.2, 1.03), p(0.21, 1.035), p(0.19, 1.04), p(0, 0.985)], 20);
      },
      { gloss: 0.8 },
    );
    m.toy(
      {
        name: 'the orange',
        kind: 'once',
        secs: 2.8,
        sound: 'pop',
        says: [
          'It’s the only one. Please don’t.',
          'It’s fruit. It’s also Art. It’s mostly fruit.',
          'PUT IT BACK.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0.3, 0], time: 0.4 }, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.4 }, () => {
            m.part('marigold', (t) => ball(t, 0, 1.075, 0, 0.1, 0.97, 14, 8), { gloss: 0.5 });
            m.part('leaf', (t) => {
              pipe(t, [v(0, 1.16, 0), v(0.01, 1.19, 0)], 0.01, 5);
              facing(
                t,
                [v(0.01, 1.185, 0), v(0.05, 1.205, 0.025), v(0.11, 1.19, 0), v(0.05, 1.2, -0.025)],
                [0, 1, 0],
              );
            });
          }),
        );
      },
    );
    m.toy(
      { name: 'spotlight', dusk: true, sound: 'click', says: ['On the orange. Always on the orange.'] },
      () => {
        m.part(
          'ink',
          (t) => {
            pipe(t, [v(0, m.high, 0), v(0, 2.55, 0)], 0.01, 4);
            pipe(t, [v(0, 2.36, 0), v(0, 2.56, 0)], [0.09, 0.06], 12);
          },
          { gloss: 0.6 },
        );
        m.part('bulb', (t) => pipe(t, [v(0, 2.35, 0), v(0, 2.37, 0)], 0.075, 12), { glow: 1, casts: false });
        show(m, [0, 2.35, 0], () =>
          m.part('bulb', (t) => lathe(t, [p(0.36, 0.96), p(0.075, 2.35)], 18), {
            clear: true,
            glow: 0.3,
            casts: false,
            gloss: 0,
          }),
        );
        m.lamp([0, 1.7, -0.2], 'bulb', 1, 3);
      },
    );
  },
});

/** Behind the white doors: absolutely everything else. */
export const cupboard = piece({
  id: 'in_r022_3_cupboard',
  name: 'Cupboard with everything in',
  shelf: 'storage',
  zero: 'back',
  params: { w: size('Width', 2.7, 1.8, 4, 0.1) },
  build(o, m) {
    const [w, h, d] = [o.w / 2, 2.45, 0.72];
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) soft(t, s * w - 0.04, s * w + 0.04, 0, h, -d, 0, 0.01);
        soft(t, -w - 0.04, w + 0.04, h - 0.03, h + 0.05, -d, 0, 0.01);
        box(t, -w, w, 0, 0.05, -d + 0.03, 0, ['z+', 'y-']);
      },
      { gloss: 0.5 },
    );
    m.part(
      'butter',
      (t) => box(t, -w + 0.03, w - 0.03, 0.03, h - 0.03, -0.03, -0.01, ['z+', 'y-', 'y+', 'x-', 'x+']),
      { crease: 0 },
    );
    m.part(
      'larch',
      (t) => {
        for (const y of [0.52, 0.98, 1.44, 1.9])
          box(t, -w + 0.03, w - 0.03, y - 0.03, y, -d + 0.14, -0.02, ['z+']);
      },
      { gloss: 0.3 },
    );
    const of = [
      ['shoes', 'balls', 'parcels', 'drums', 'suitcases'],
      ['books', 'teddies', 'jumpers', 'records', 'robots'],
      ['cups', 'clocks', 'teapots', 'cameras', 'wool'],
      ['hats', 'radios', 'plants', 'paint', 'rockets'],
      ['umbrellas', 'balloons', 'crowns', 'lamps', 'ducks'],
    ] as const;
    const n = Math.round(o.w / 0.4);
    of.forEach((row, j) => {
      for (let i = 0; i < n; i++) {
        const x = -w + 0.2 + (i * (o.w - 0.4)) / (n - 1);
        const k = (i * 3 + j) % row.length;
        m.at(
          {
            at: [x, [0.05, 0.52, 0.98, 1.44, 1.9][j]!, -0.3 - ((i * 5 + j) % 3) * 0.05],
            deg: ((i * 47 + j * 31) % 50) - 25,
            scale: 1.08 + ((i + j) % 3) * 0.12,
          },
          () => good(m, row[k]!, i),
        );
      }
    });
    // Two doors as plain as a wall. They were never meant to be opened with guests.
    m.toy(
      {
        name: 'cupboard',
        kind: 'once',
        secs: 5,
        sound: 'slide',
        says: [
          'Oh no. Oh no no no.',
          'We don’t open that one.',
          'It’s all in there. ALL of it.',
          'Quick, shut it before the photographer comes back.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'open', axis: [0, 1, 0], at: [s * w, 0, -d], by: s * 1.85, time: 0.3 }, () => {
            m.part(
              'snow',
              (t) =>
                soft(
                  t,
                  s > 0 ? 0.004 : -w,
                  s > 0 ? w : -0.004,
                  0.02,
                  h - 0.02,
                  -d - 0.035,
                  -d + 0.005,
                  0.008,
                ),
              { gloss: 0.6 },
            );
            m.part(
              'steel',
              (t) => soft(t, s * 0.1 - 0.012, s * 0.1 + 0.012, 1.0, 1.35, -d - 0.05, -d - 0.03, 0.004),
              shiny,
            );
          });
        // What had been leaning on them.
        const out: [string, number, number, number][] = [
          ['teddies', -0.55, -1.15, 2.1],
          ['balls', 0.35, -1.45, 1.7],
          ['ducks', 0.0, -1.15, 1.9],
          ['jumpers', 0.75, -1.1, 1.8],
          ['hats', -0.95, -1.3, 1.7],
          ['umbrellas', -0.15, -1.6, 1.6],
          ['shoes', 0.62, -1.7, 1.5],
        ];
        for (const [q, x, z, s] of out)
          show(m, [x * 0.8, 0.6, -d], () =>
            m.at({ at: [x * w * 0.92, 0.02, z], deg: x * 90, scale: s * 1.55 }, () => good(m, q, 1)),
          );
      },
    );
    m.solid(-w, w, -d, 0, h);
  },
});

/** The good chair. One may look. */
export const chair_ = piece({
  id: 'in_r022_3_chair',
  name: 'The good chair',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('sunflower') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        // A single ribbon of it, folded into a seat.
        const line: P2[] = [
          p(-0.38, 0.03),
          p(0.34, 0.03),
          p(0.42, 0.1),
          p(0.2, 0.42),
          p(-0.3, 0.46),
          p(-0.36, 0.5),
          p(-0.34, 0.54),
          p(0.18, 0.5),
          p(0.36, 0.98),
          p(0.42, 1.0),
          p(0.46, 0.96),
          p(0.3, 0.46),
          p(0.5, 0.12),
          p(0.46, 0.0),
          p(0.36, -0.0),
          p(-0.38, 0.0),
        ].map(([z, y]) => p(z, y + 0.005));
        const W = 0.34;
        for (let i = 0; i < line.length; i++) {
          const [a, b] = [line[i]!, line[(i + 1) % line.length]!];
          facing(
            t,
            [v(-W, a[1], a[0]), v(W, a[1], a[0]), v(W, b[1], b[0]), v(-W, b[1], b[0])],
            [0, b[0] - a[0], -(b[1] - a[1])].map(
              (q) => q * (i < 12 && i > 3 ? (i < 10 && i > 5 ? -1 : -1) : -1),
            ) as V3,
          );
          facing(
            t,
            [v(W, a[1], a[0]), v(-W, a[1], a[0]), v(-W, b[1] + 0.0001, b[0]), v(W, b[1] + 0.0001, b[0])],
            [0, b[0] - a[0], -(b[1] - a[1])] as V3,
          );
        }
      },
      { gloss: 1 },
    );
    m.place([0, 0.53, -0.08], 'rest', 'sit');
  },
});

/** A floor that is a picture as well: squares of colour, and black lines that never miss. */
export const squares = piece({
  id: 'in_r022_3_squares',
  name: 'Floor of coloured squares',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 8.2, 4, 12, 0.1), d: size('Depth', 5.8, 3, 9, 0.1) },
  build(o, m) {
    const [xs, zs] = [
      [-0.5, -0.29, -0.06, 0.24, 0.5].map((q) => q * o.w),
      [-0.5, -0.18, 0.06, 0.33, 0.5].map((q) => q * o.d),
    ];
    // (By rows, from the door: which colour, and how many squares wide.)
    const of: [string, number, number, number, number][] = [
      ['tomato', 0, 0, 1, 1],
      ['snow', 1, 0, 1, 1],
      ['sunflower', 2, 0, 1, 1],
      ['snow', 3, 0, 1, 2],
      ['snow', 0, 1, 1, 1],
      ['sunflower', 1, 1, 1, 2],
      ['snow', 2, 1, 1, 1],
      ['blue', 0, 2, 1, 1],
      ['tomato', 2, 2, 2, 1],
      ['snow', 0, 3, 1, 1],
      ['blue', 1, 3, 1, 1],
      ['snow', 2, 3, 1, 1],
      ['sunflower', 3, 3, 1, 1],
    ];
    for (const c of ['tomato', 'snow', 'sunflower', 'blue'])
      m.part(
        c,
        (t) => {
          for (const [k, i, j, w, d] of of)
            if (k === c)
              laid(
                t,
                [p(xs[i]!, zs[j]!), p(xs[i + w]!, zs[j]!), p(xs[i + w]!, zs[j + d]!), p(xs[i]!, zs[j + d]!)],
                0.005,
              );
        },
        { ...flat, gloss: 0.5 },
      );
    m.part(
      'ink',
      (t) => {
        for (const [, i, j, w, d] of of) {
          const [x0, x1, z0, z1] = [xs[i]!, xs[i + w]!, zs[j]!, zs[j + d]!];
          const e = 0.05;
          if (i > 0)
            laid(t, [p(x0 - e, z0 - e), p(x0 + e, z0 - e), p(x0 + e, z1 + e), p(x0 - e, z1 + e)], 0.008);
          if (j > 0)
            laid(t, [p(x0 - e, z0 - e), p(x1 + e, z0 - e), p(x1 + e, z0 + e), p(x0 - e, z0 + e)], 0.008);
        }
      },
      flat,
    );
  },
});

/** A splash as it is when it has hit something: fingers of it all round, no two as long. */
const splash = (r: number, x: number, y: number, seed: number): P2[] =>
  Array.from({ length: 44 }, (_, i) => {
    const a = (i / 44) * 6.28319;
    const k =
      [0.62, 0.98, 1.06, 0.66][i % 4]! +
      (i % 4 === 1 || i % 4 === 2 ? 0.3 * sin(((i >> 2) + seed) * 2.7) : 0);
    return p(x + cos(a) * r * k, y + sin(a) * r * k * 0.94);
  });

/**
 * A clean canvas, and a bucket for each of you. Yellow is a splat, and blue is a splat; the two of them are a frog.
 */
export const canvas = piece({
  id: 'in_r022_3_canvas',
  name: 'Splat! A picture for two',
  shelf: 'fun',
  zero: 'wall',
  solid: 'none',
  params: {
    w: size('Width', 2.1, 1.4, 3, 0.1),
    h: size('Height', 1.65, 1.2, 2.2, 0.05),
    up: size('Hung at', 1.6, 1, 2.2, 0.05),
  },
  build(o, m) {
    // (Its zero is the picture's middle; the floor is `up` below.)
    const [w, h] = [o.w / 2, o.h / 2];
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) {
          box(t, s > 0 ? w : -w - 0.07, s > 0 ? w + 0.07 : -w, -h - 0.07, h + 0.07, -0.13, 0);
          box(t, -w, w, s > 0 ? h : -h - 0.07, s > 0 ? h + 0.07 : -h, -0.13, 0);
        }
      },
      { gloss: 0.6 },
    );
    m.part('paper', (t) => box(t, -w, w, -h, h, -0.05, 0, ['z+']), { gloss: 0 });
    const buckets = ([1, -1] as const).map((s) => {
      const c = s > 0 ? 'lemon' : 'blue';
      const [x, z] = [s * 0.78, -2.05];
      return m.toy(
        {
          name: s > 0 ? 'the yellow paint' : 'the blue paint',
          kind: 'once',
          secs: 8,
          sound: 'swish',
          tread: true,
          note: s > 0 ? 0 : -3,
          then: [
            ['splash', 0.5],
            ['glug', 7.6],
          ],
          says: [
            s > 0 ? 'SPLAT! It’s called “Custard, Falling Over”.' : 'SPLAT! It’s called “Monday”.',
            'Modern. Very modern. Mind the cat.',
            'It wants something. It wants another colour.',
            'Yellow and blue make… go on. One each.',
          ],
        },
        () => {
          // (The floor is a picture's height down.)
          m.at({ at: [0, -o.up, 0] }, () =>
            mat(m, x, z, s > 0 ? 'sunflower' : 'blue', { ring: s > 0 ? 'ink' : 'snow' }),
          );
          m.at({ at: [s * 1.32, -o.up, z + 0.25], deg: s * 14 }, () => {
            m.part(
              'steel',
              (t) => {
                lathe(t, [p(0, 0), p(0.13, 0), p(0.165, 0.3), p(0.15, 0.3), p(0.14, 0.24)], 14);
                pipe(t, bend([-0.16, 0.28, 0], [0, 0.62, 0.02], [0.16, 0.28, 0], 7), 0.01, 4);
              },
              shiny,
            );
            m.part(
              c,
              (t) => {
                drum(t, 0, 0, 0.2, 0.25, 0.145, 14);
                for (const [a, l] of [
                  [3.9, 0.17],
                  [4.4, 0.24],
                  [5.1, 0.12],
                ] as const)
                  pipe(
                    t,
                    [v(cos(a) * 0.165, 0.3, sin(a) * 0.165), v(cos(a) * 0.158, 0.3 - l, sin(a) * 0.158)],
                    [0.02, 0.026],
                    6,
                  );
              },
              shiny,
            );
            m.part(c, (t) => laid(t, splash(0.14, 0.2, -0.24, s + 3), 0.012), flat);
          });
          m.far(() => {
            m.passes(
              [-s * 0.42, o.up - 0.9, -z - 0.12],
              () =>
                m.part(
                  c,
                  (t) => {
                    ball(t, x, -o.up + 0.9, z, 0.16, 0.85, 10, 6);
                    for (let i = 0; i < 4; i++)
                      ball(
                        t,
                        x + 0.13 * cos(i * 1.6),
                        -o.up + 0.9 + 0.12 * sin(i * 1.6),
                        z - 0.16,
                        0.05,
                        1,
                        6,
                        4,
                      );
                  },
                  shiny,
                ),
              { lasts: 0.5, up: 0.7 },
            );
            m.appear(
              [s * 0.36, 0.02, -0.06],
              () => {
                const front = s > 0 ? -0.06 : -0.066;
                m.part(
                  c,
                  (t) => {
                    const flatOn = (q: readonly P2[]) =>
                      facing(
                        t,
                        q.map(([a, b]) => v(a, b, front)),
                        [0, 0, -1],
                      );
                    flatOn(splash(0.56, s * 0.36, 0.06, s > 0 ? 1 : 5));
                    for (let i = 0; i < 6; i++) {
                      const a = i * 1.1 + s;
                      flatOn(
                        round(
                          9,
                          0.03 + 0.014 * (i % 3),
                          s * 0.36 + cos(a) * 0.62 * (s * cos(a) > 0 ? 0.9 : 1),
                          0.04 + sin(a) * 0.66,
                        ),
                      );
                    }
                  },
                  { ...flat, gloss: 0.7 },
                );
                // And what runs down.
                for (const [q, l] of [
                  [0.1, 0.42],
                  [0.42, 0.3],
                  [0.62, 0.5],
                ] as const)
                  m.move({ k: 'open', way: [0, -l * 0.4, 0], time: 3 }, () =>
                    m.part(
                      c,
                      (t) => {
                        pipe(t, [v(s * q, -0.2, front), v(s * q, -0.2 - l * 0.6, front)], 0.022, 5);
                        ball(t, s * q, -0.2 - l * 0.6, front, 0.035, 1.2, 7, 4);
                      },
                      { ...shiny, casts: false },
                    ),
                  );
              },
              { after: 0.45, lasts: 7.3 },
            );
          });
        },
      );
    }) as [number, number];
    m.pair(
      buckets[0],
      buckets[1],
      {
        at: [0, 0, -0.08],
        after: 0.6,
        then: [
          ['quack', 0.75, -7],
          ['cheer', 1.1],
          ['bell', 1.9],
        ],
        says: [
          'Yellow and blue make… a FROG!',
          'A red dot! That means SOLD. To the mouse, for a cheese.',
          '“Ribbit,” says the picture. It’s the best one in here.',
        ],
      },
      () => {
        const face = (c: string, z: number, ...q: (readonly P2[])[]) =>
          m.part(
            c,
            (t) =>
              q.forEach((k) =>
                facing(
                  t,
                  k.map(([a, b]) => v(a, b, z)),
                  [0, 0, -1],
                ),
              ),
            { ...flat, gloss: 0.6 },
          );
        m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.8 }, () => {
          face(
            'green',
            -0.074,
            round(22, 0.36, 0, -0.06, 0.8),
            round(16, 0.36, 0, -0.42, 0.55),
            round(12, 0.16, -0.36, -0.52, 0.55),
            round(12, 0.16, 0.36, -0.52, 0.55),
          );
          face('green', -0.076, round(14, 0.15, -0.2, 0.2), round(14, 0.15, 0.2, 0.2));
          face('lime', -0.078, round(16, 0.2, 0, -0.42, 0.8));
          face('snow', -0.08, round(14, 0.1, -0.2, 0.22), round(14, 0.1, 0.2, 0.22));
          face('ink', -0.083, round(10, 0.05, -0.18, 0.22), round(10, 0.05, 0.18, 0.22));
          face('icing', -0.079, round(10, 0.05, -0.27, -0.06, 0.7), round(10, 0.05, 0.27, -0.06, 0.7));
          m.part(
            'ink',
            (t) =>
              pipe(t, bend([-0.2, -0.06, -0.082], [0, -0.22, -0.082], [0.2, -0.06, -0.082], 7), 0.014, 4),
            flat,
          );
        });
        // The red dot, as they have in galleries.
        m.part('poppy', (t) => board(t, round(16, 0.09, w + 0.24, -h + 0.2), -0.03, 0.03), { gloss: 0.8 });
      },
    );
    // Who decides: up on the frame, in a hat, with an opinion.
    m.part('ink', (t) => box(t, -w * 0.55 - 0.2, -w * 0.55 + 0.2, h + 0.04, h + 0.07, -0.42, 0), {
      gloss: 0.6,
    });
    m.at({ at: [-w * 0.55, h + 0.07, -0.3], deg: -12 }, () => {
      mouse(m, 'steel', 'tomato', 1.6);
      m.part(
        'tomato',
        (t) => {
          drum(t, 0.01, 0.01, 0.35, 0.4, 0.1, 12, 0.02);
          ball(t, 0.01, 0.41, 0.01, 0.018, 1, 6, 4);
        },
        { gloss: 0.1 },
      );
    });
  },
});

/** The picture-frame house: a chair, a lamp, a cat, an orange. And a cupboard. */
const room: RoomRecipe = {
  v: 1,
  id: 'R022-3',
  name: 'Picture-frame house',
  w: 8.2,
  d: 5.8,
  h: 3,
  floor: 'carpet',
  paper: 'plain',
  dim: 0.15,
  paint: {
    floor: 'snow',
    floor2: 'snow',
    wood: 'larch',
    wall: 'blue',
    trim: 'snow',
    one: 'tomato',
    two: 'sunflower',
    three: 'blue',
  },
  openings: [
    { kind: 'door', wall: 'front', along: -1.4, w: 1.25, h: 2.4, glass: true, c: 'sunflower' },
    { kind: 'window', wall: 'front', along: 1.55, w: 2.4, h: 1.9, up: 0.5, bars: 'none' },
    { kind: 'window', wall: 'back', along: -2.15, w: 2.2, h: 1.6, up: 0.85, bars: 'none' },
    { kind: 'window', wall: 'left', along: -1.2, w: 1.9, h: 0.6, up: 1.6, bars: 'none' },
  ],
  pieces: [
    { p: 'in_r022_3_squares', at: [0, 0, 0], o: { w: 8.2, d: 5.8 } },
    { p: 'in_r022_3_frame', wall: ['back', -2.15, 1.65], o: { w: 2.2, h: 1.6, skin: 'tomato' } },
    { p: 'in_r022_3_canvas', wall: ['back', 0.55, 1.6], o: { w: 2.1, h: 1.65, up: 1.6 } },
    { p: 'in_r022_3_cupboard', wall: ['back', 2.82], o: { w: 1.9 } },
    { p: 'in_counter', wall: ['left', -1.2], o: { w: 2.2, skin: 'snow', top: 'snow', has: 'both' } },
    { p: 'in_r022_3_orange', at: [1.4, 0, 0.35] },
    { p: 'in_r022_3_chair', at: [2.75, 0, 0.95], deg: 25 },
    { p: 'in_r022_3_cat', at: [1.6, 0, 1.85], deg: 0 },
    { p: 'in_floor_lamp', at: [3.6, 0, 2.2], o: { kind: 'arc', skin: 'tomato' } },
    { nook: 'table', at: [1.75, 0, -1.5] },
    {
      p: 'in_bed',
      wall: ['right', 1.35],
      o: { w: 1.5, l: 1.9, quilt: 'tomato', pattern: 'plain', head: 'square', skin: 'snow' },
    },
    { nook: 'bed', wall: ['right', -0.35] },
    { nook: 'fond', at: [-1.35, 0, 1.85], deg: -20 },
    { p: 'in_doormat', at: [-1.4, 0, -2.55], o: { skin: 'coal' } },
  ],
};
export default room;

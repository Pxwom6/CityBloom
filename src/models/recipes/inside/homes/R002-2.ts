import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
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
  type P2,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import { cup, lampOn } from '../../../kit/shelves/insideHome';
import { shiny, flat, disc, mouse } from './_small';

const [W, H] = [8.8, 3.2];
/** How high the roof is over `x`: all the way up on the left of the picture, down to a mouse's height on the right. */
const line = (x: number) => 0.5 + (x + W / 2) * 0.43;

/** The long roof, coming down over the back wall. */
export const slope = piece({
  id: 'in_r002_2_slope',
  name: 'Long roof',
  shelf: 'walls',
  zero: 'wall',
  params: { skin: skin('terracotta') },
  build(o, m) {
    const below = (poly: readonly P2[]): P2[] => {
      const out: P2[] = [];
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length]!;
        if (a[1] <= H) out.push(a);
        if (a[1] <= H !== b[1] <= H) out.push([a[0] + ((b[0] - a[0]) * (H - a[1])) / (b[1] - a[1]), H]);
      });
      return out;
    };
    const [a, b] = [-W / 2 + 0.01, 1.95];
    for (let i = 0; i < 7; i++) {
      const [q, r] = [i * 0.46, (i + 1) * 0.46];
      const poly = below([p(a, line(a) + q), p(b, line(b) + q), p(b, line(b) + r), p(a, line(a) + r)]);
      if (poly.length > 2)
        m.part(
          ['', '-', '+'][i % 3] ? `${o.skin}${['', '-', '+'][i % 3]}` : o.skin,
          (t) => board(t, poly, -0.16 + i * 0.012, 0.15, 0.02),
          { gloss: 0.1 },
        );
    }
    m.part(
      'wood',
      (t) => {
        board(
          t,
          [
            p(a, line(a) - 0.12),
            p(b + 0.1, line(b + 0.1) - 0.12),
            p(b + 0.1, line(b + 0.1) + 0.05),
            p(a, line(a) + 0.05),
          ],
          -0.34,
          0.33,
          0.03,
        );
        // The rafters' feet, sticking out from under the tiles.
        for (let i = 0; i < 9; i++) {
          const x = a + 0.4 + i * 0.68;
          soft(t, x - 0.045, x + 0.045, line(x) - 0.24, line(x) - 0.08, -0.4, 0, 0.02);
        }
      },
      { gloss: 0.25 },
    );
  },
});

/** The same cupboard over and over, a quarter smaller every time. Each opens; there is a tune in it. */
export const cupboards = piece({
  id: 'in_r002_2_cupboards',
  name: 'Family of cupboards',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: { a: skin('teal', 'One'), b: skin('sunflower', 'The next') },
  build(o, m) {
    const inside = ['jumpers', 'hats', 'teapots', 'books', 'ducks', 'cups', 'cheese', 'cheese'];
    const says = [
      ['Coats.', 'Bigger coats.'],
      ['Middling coats.'],
      ['Everyday teapots.'],
      ['Short stories.'],
      ['One duck, folded.'],
      ['Half cups.'],
      ['Somebody’s larder.'],
      ['Shh. Cheese.'],
    ];
    let x = 4.1;
    let h = 2.15;
    for (let i = 0; i < 8; i++) {
      const w = h * 0.56;
      const d = Math.max(0.14, h * 0.26);
      const c = i % 2 ? o.b : o.a;
      const x0 = x - w;
      const mid = x - w / 2;
      const e = Math.max(0.012, h * 0.022);
      m.solid(x0, x, -d - 0.02, 0, h);
      m.part(
        c,
        (t) => {
          soft(t, x0, x0 + e * 2, h * 0.05, h, -d, 0, e * 0.6);
          soft(t, x - e * 2, x, h * 0.05, h, -d, 0, e * 0.6);
          soft(t, x0 - e, x + e, h * 0.96, h * 1.02, -d - e, 0, e);
          board(
            t,
            [
              p(x0, h * 1.015),
              p(x, h * 1.015),
              p(mid + w * 0.2, h * 1.09),
              p(mid, h * 1.12),
              p(mid - w * 0.2, h * 1.09),
            ],
            -d,
            d * 0.5,
            e * 0.5,
          );
          soft(t, x0 - e * 0.5, x + e * 0.5, 0, h * 0.09, -d - e * 0.5, 0, e * 0.6);
        },
        { gloss: 0.45 },
      );
      m.part(
        `${c}--`,
        (t) => {
          box(t, x0 + e, x - e, h * 0.08, h, -0.03, 0, ['z+']);
          box(t, x0 + e, x - e, h * 0.5, h * 0.52, -d + 0.02, 0, ['z+']);
        },
        { crease: 0 },
      );
      // What is kept in it, two shelves of it.
      const s = Math.min(2.2, h * 1.35);
      for (const y of [0.09, 0.52])
        for (const k of i < 6 ? [-1, 1] : [0])
          m.at({ at: [mid + k * w * 0.22, h * y, -d * 0.5], scale: s }, () =>
            good(m, inside[i]!, i + (y > 0.3 ? 1 : 0) + (k > 0 ? 2 : 0)),
          );
      m.toy(
        {
          name: i
            ? `${['', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'smallest'][i]} cupboard`
            : 'biggest cupboard',
          sound: 'creak',
          note: i * 2,
          says: says[i]!,
        },
        () => {
          for (const k of [-1, 1])
            m.move({ k: 'open', axis: [0, 1, 0], at: [mid + k * (w / 2 - e), 0, -d], by: k * 1.9 }, () => {
              const [a, b] = k < 0 ? [x0 + e, mid - 0.003] : [mid + 0.003, x - e];
              m.part(c, (t) => soft(t, a, b, h * 0.1, h * 0.955, -d - e, -d + e, e * 0.5), { gloss: 0.45 });
              m.part(
                `${c}+`,
                (t) => {
                  const f = (b - a) * 0.17;
                  soft(t, a + f, b - f, h * 0.17, h * 0.46, -d - e * 1.8, -d, e * 0.6);
                  soft(t, a + f, b - f, h * 0.54, h * 0.88, -d - e * 1.8, -d, e * 0.6);
                },
                { gloss: 0.45 },
              );
              m.part(
                'brass',
                (t) =>
                  ball(t, mid + k * h * 0.035, h * 0.5, -d - e * 2.4, Math.max(0.012, h * 0.016), 1, 7, 4),
                shiny,
              );
            });
        },
      );
      x = x0 - 0.05 - h * 0.05;
      h *= 0.75;
    }
  },
});

/** Under the very end of the roof, and quite tall enough: a mouse at home. */
export const mouseHome = piece({
  id: 'in_r002_2_mouse',
  name: 'Mouse at home',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solidRound(0, 0, 0.42, 0.4);
    m.part('coral', (t) => disc(t, 0, 0.012, 0, 0.6, 18), flat);
    m.part('cream2', (t) => disc(t, 0, 0.014, 0, 0.5, 18), flat);
    m.part('coral+', (t) => disc(t, 0, 0.016, 0, 0.36, 18), flat);
    // A cotton reel, a tablecloth, a cheese.
    m.part(
      'birch',
      (t) => {
        drum(t, 0, 0, 0, 0.04, 0.12, 14, 0.01);
        drum(t, 0, 0, 0.2, 0.24, 0.17, 16, 0.01);
      },
      { gloss: 0.4 },
    );
    m.part('tomato', (t) => drum(t, 0, 0, 0.04, 0.2, 0.085, 12, 0));
    m.at({ at: [0.04, 0.24, 0.02], deg: 20, scale: 0.8 }, () => good(m, 'cheese', 1));
    m.at({ at: [-0.09, 0.24, -0.07], scale: 0.7 }, () => cup(m, 0, 0, 0, 'pool'));
    m.at({ at: [0.28, 0, 0.24], scale: 0.9 }, () => {
      m.part('sunflower', (t) => drum(t, 0, 0, 0, 0.1, 0.09, 10, 0.02), { gloss: 0.4 });
      m.at({ at: [0, 0.1, 0] }, () => lampOn(m, 'tomato'));
    });
    m.toy(
      {
        name: 'mouse',
        kind: 'once',
        secs: 2.8,
        sound: 'squeak',
        says: ['Do sit down. Oh. You can’t.', 'Mind the ceiling.', 'We’re thinking of building upwards.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.5 }, () =>
          m.at({ at: [-0.3, 0.07, 0.05], deg: -70 }, () => mouse(m, 'steel', 'poppy', 1.35)),
        ),
    );
    m.part(
      'teal',
      (t) => {
        soft(t, -0.4, -0.2, 0, 0.07, -0.05, 0.16, 0.02);
        soft(t, -0.44, -0.39, 0, 0.3, -0.05, 0.16, 0.02);
      },
      { gloss: 0.4 },
    );
    // Its front door, with a mat.
    m.at({ at: [-0.35, 0, 0.62] }, () => {
      m.part(
        'plum',
        (t) =>
          board(
            t,
            [p(-0.11, 0), p(0.11, 0), p(0.11, 0.2), ...round(12, 0.11, 0, 0.2).slice(1, 6), p(-0.11, 0.2)],
            -0.03,
            0.03,
            0.008,
          ),
        { gloss: 0.6 },
      );
      m.part('brass', (t) => ball(t, 0.065, 0.15, -0.04, 0.014, 1, 6, 4), shiny);
    });
  },
});

/** Chairs for everybody from grandfather to doll, round the wall from tall to small. */
export const clockEnd = piece({
  id: 'in_r002_2_ladder_clock',
  name: 'Tall clock, short clock',
  shelf: 'walls',
  zero: 'wall',
  params: { n: size('How many', 4, 2, 6, 1) },
  build(o, m) {
    let x = 1.3;
    let r = 0.3;
    for (let i = 0; i < o.n; i++) {
      const y = 0;
      m.part(['two', 'one', 'three'][i % 3]!, (t) => board(t, round(18, r, x, y), -0.07, 0.07, 0.02), {
        gloss: 0.6,
      });
      m.part('cream2', (t) => board(t, round(18, r * 0.8, x, y), -0.078, 0.02, 0.004));
      for (const [of, l] of [
        ['hour', 0.45],
        ['minute', 0.68],
      ] as const)
        m.move(
          { k: 'hand', axis: [0, 0, 1], at: [x, y, 0], of },
          () =>
            m.part(
              'ink',
              (t) =>
                box(
                  t,
                  x - r * 0.05,
                  x + r * 0.05,
                  y - r * 0.08,
                  y + r * l,
                  -0.09 - (of === 'hour' ? 0 : 0.008),
                  -0.08,
                ),
              flat,
            ),
          false,
        );
      x -= r * 1.75 + 0.1;
      r *= 0.72;
    }
  },
});

/** A draught excluder as long as the house, with a face at one end. */
export const sausageDog = piece({
  id: 'in_r002_2_long_dog',
  name: 'Long-backed dog',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('toast'), l: size('How long', 2.1, 0.8, 4, 0.1) },
  build(o, m) {
    const L = o.l / 2;
    m.toy(
      {
        name: 'long dog',
        kind: 'once',
        secs: 3,
        sound: 'woof',
        says: ['Wo-o-o-o-of.', 'The other end will hear about it shortly.'],
      },
      () => {
        m.part(o.skin, (t) => {
          pipe(
            t,
            Array.from({ length: 9 }, (_, i) =>
              v(-L + (i * o.l) / 8, 0.2 + (i % 2) * 0.004, sin(i * 0.8) * 0.06),
            ),
            [0.1, 0.13, 0.14, 0.14, 0.14, 0.14, 0.14, 0.14, 0.12],
            10,
          );
          ball(t, L + 0.1, 0.32, -0.04, 0.14, 0.95, 11, 6);
          soft(t, L + 0.14, L + 0.36, 0.23, 0.33, -0.12, 0.0, 0.045);
          for (const x of [-L + 0.1, -L + 0.3, L - 0.3, L - 0.1])
            for (const z of [-0.09, 0.09])
              drum(t, x, z + sin(((x + L) / o.l) * 6.4) * 0.05, 0, 0.14, 0.045, 7, 0.02);
        });
        m.part(`${o.skin}--`, (t) => {
          for (const z of [-0.17, 0.09]) ball(t, L + 0.06, 0.28, z, 0.055, 2, 7, 5);
          ball(t, L + 0.37, 0.31, -0.06, 0.028, 1, 7, 4);
        });
        m.part(
          'ink',
          (t) => {
            for (const z of [-0.1, 0.02]) ball(t, L + 0.2, 0.37, z, 0.016, 1, 6, 3);
          },
          shiny,
        );
        m.part('tomato', (t) => pipe(t, [v(L - 0.03, 0.2, -0.02), v(L + 0.0, 0.34, -0.02)], 0.115, 10));
        m.move({ k: 'swing', axis: [0, 1, 0], at: [-L, 0.22, 0], by: 0.7, every: 0.35 }, () =>
          m.part(o.skin, (t) => pipe(t, [v(-L - 0.04, 0.22, 0), v(-L - 0.34, 0.4, 0)], [0.035, 0.012], 6)),
        );
      },
    );
    m.part(
      'cream2',
      (t) =>
        facing(
          t,
          Array.from({ length: 16 }, (_, i) => v(cos(i * 0.3927) * (L + 0.3), 0.008, sin(i * 0.3927) * 0.42)),
          [0, 1, 0],
        ),
      flat,
    );
    m.part(
      'one',
      (t) =>
        facing(
          t,
          Array.from({ length: 16 }, (_, i) => v(cos(i * 0.3927) * (L + 0.2), 0.011, sin(i * 0.3927) * 0.34)),
          [0, 1, 0],
        ),
      flat,
    );
  },
});

/** One standard lamp, and the two it had. */
export const lamps = piece({
  id: 'in_r002_2_lamps',
  name: 'Family of lamps',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'three lamps',
        dusk: true,
        sound: 'click',
        says: ['Big, middle and night light.', 'They go on together or not at all.'],
      },
      () => {
        for (const [x, z, s, c] of [
          [0.32, 0, 1.02, 'tomato'],
          [-0.12, -0.12, 0.66, 'sunflower'],
          [-0.42, 0.05, 0.36, 'teal'],
        ] as const)
          m.at({ at: [x, 0, z], scale: s }, () => {
            m.part(
              'brass',
              (t) =>
                lathe(
                  t,
                  [
                    p(0, 0),
                    p(0.17, 0),
                    p(0.15, 0.03),
                    p(0.03, 0.06),
                    p(0.018, 0.1),
                    p(0.018, 1.2),
                    p(0, 1.2),
                  ],
                  12,
                ),
              shiny,
            );
            m.part(c, (t) => lathe(t, [p(0.28, 1.06), p(0.15, 1.4), p(0.14, 1.4), p(0.26, 1.06)], 16), {
              glow: 0.75,
              casts: false,
            });
            m.part('bulb', (t) => ball(t, 0, 1.18, 0, 0.07, 1.1, 8, 5), { glow: 1, casts: false });
            m.lamp([0, 1.2, 0], 'bulb', s > 1 ? 1.6 : s * 0.8, s > 1 ? 7 : 3);
          });
      },
    );
    m.solidRound(0.35, 0, 0.2, 1.5);
    m.solidRound(-0.2, -0.05, 0.2, 0.9);
  },
});

/** The long-backed house: the roof comes down to nothing, and the furniture has had to follow it. */
const room: RoomRecipe = {
  v: 1,
  id: 'R002-2',
  name: 'Long-backed house',
  w: W,
  d: 5.3,
  h: H,
  floor: 'boards',
  paper: 'stripes',
  paint: { floor: 'birch', floor2: 'crema', wood: 'oak' },
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.25, h: 2.25, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 2.6, w: 1.25, h: 1.5, up: 0.7 },
    { kind: 'window', wall: 'front', along: -2, w: 1.25, h: 1.5, up: 0.7 },
    { kind: 'window', wall: 'left', along: 0.65, w: 1.25, h: 1.3 },
  ],
  pieces: [
    { p: 'in_r002_2_slope', wall: ['back', 0] },
    { p: 'in_r002_2_cupboards', wall: ['back', 0] },
    { p: 'in_r002_2_mouse', at: [-3.3, 0, 1.8] },
    { p: 'in_r002_2_long_dog', at: [-0.65, 0, 0.95], deg: 8 },
    { p: 'in_r002_2_lamps', at: [-1.95, 0, 2.15] },
    { p: 'in_counter', wall: ['left', 0.62], o: { w: 2, skin: 'two', has: 'both' } },
    { nook: 'table', at: [1.45, 0, -0.65] },
    { p: 'in_pendant', at: [1.45, 0, -0.65], o: { kind: 'cone', drop: 0.9, skin: 'two' } },
    { nook: 'bed', wall: ['left', -1.65] },
    { p: 'in_bed', wall: ['right', 1.25], o: { w: 1.5, l: 1.9, pattern: 'stripes', quilt: 'three' } },
    { p: 'in_doormat', at: [0.4, 0, -2.4] },
    { nook: 'fond', at: [-3.2, 0, 0.55] },
    { nook: 'two', at: [-1.3, 0, -0.65] },
  ],
};
export default room;

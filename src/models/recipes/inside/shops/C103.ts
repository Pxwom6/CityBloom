import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
} from '../../../../inside/shapes';
import { flat, gores, shiny, TAU } from './_highstreet';

/** The crown of gables: toys below, hats above, three metres between them by lift, and a bear on the door. */

/** The store's own crown, over the back wall and along the balcony: gable after gable in white edges. */
export const crown = piece({
  id: 'in_c103_crown',
  name: 'Row of gables',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 8, 2, 14, 0.1),
    h: size('Height', 0.7, 0.3, 2, 0.05),
    n: count('Gables', 6, 2, 12),
    skin: skin('redbrick'),
    low: size('Below them', 0.3, 0, 2, 0.05),
  },
  build(o, m) {
    const each = o.w / o.n;
    const top: P2[] = [];
    for (let i = 0; i < o.n; i++) {
      const x = -o.w / 2 + i * each;
      top.push(p(x, 0), p(x + each / 2, o.h));
    }
    top.push(p(o.w / 2, 0));
    for (let i = 0; i < o.n; i++) {
      const [a, b, c] = [top[i * 2]!, top[i * 2 + 1]!, top[i * 2 + 2]!];
      m.part(o.skin, (t) => board(t, [p(a[0], -o.low), p(c[0], -o.low), c, b, a], -0.07, 0.07), {
        gloss: 0.1,
        crease: 10,
      });
    }
    m.part(
      'snow',
      (t) => {
        pipe(
          t,
          top.map(([a, b]) => v(a, b, -0.07)),
          0.05,
          5,
        );
        for (let i = 0; i < o.n; i++) {
          const c = round(10, each * 0.12, -o.w / 2 + (i + 0.5) * each, o.h * 0.34).map(([a, b]) =>
            v(a, b, -0.08),
          );
          pipe(t, [...c, c[0]!], each * 0.028, 4);
        }
        soft(t, -o.w / 2, o.w / 2, -o.low - 0.02, -o.low + 0.05, -0.11, 0, 0.015);
      },
      { gloss: 0.4, crease: 20 },
    );
    m.part(
      'navy',
      (t) => {
        for (let i = 0; i < o.n; i++)
          board(t, round(10, each * 0.115, -o.w / 2 + (i + 0.5) * each, o.h * 0.34), -0.078, 0.01);
      },
      { ...flat, gloss: 1 },
    );
  },
});

/** He holds the door. He has held it since the shop was built round him. */
export const bear = piece({
  id: 'in_c103_bear',
  name: 'Golden bear in uniform',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How tall', 1.9, 1, 3, 0.1), skin: skin('gold'), coat: skin('green', 'Coat') },
  build(o, m) {
    const k = o.h / 1.9;
    m.part('ivory', (t) => drum(t, 0, 0, 0, 0.12, 0.5 * k, 22, 0.03), { gloss: 0.7 });
    m.at({ at: [0, 0.12, 0], scale: k }, () => {
      m.part(
        o.skin,
        (t) => {
          for (const s of [-1, 1]) {
            ball(t, s * 0.17, 0.1, -0.06, 0.15, 0.75, 10, 6);
            pipe(t, [v(s * 0.15, 0.12, 0), v(s * 0.15, 0.4, 0)], 0.14, 9);
          }
          ball(t, 0, 1.36, 0, 0.31, 0.94, 14, 9);
          for (const s of [-1, 1]) ball(t, s * 0.23, 1.6, 0.02, 0.105, 1, 9, 6);
          ball(t, 0, 1.29, -0.26, 0.135, 0.8, 10, 6);
        },
        { gloss: 0.9 },
      );
      m.part(
        o.coat,
        (t) => {
          lathe(
            t,
            [p(0, 0.3), p(0.33, 0.3), p(0.37, 0.42), p(0.35, 0.72), p(0.26, 1.02), p(0.14, 1.12), p(0, 1.14)],
            16,
          );
        },
        { gloss: 0.3 },
      );
      m.part(
        'gold',
        (t) => {
          for (const s of [-1, 1])
            for (const y of [0.52, 0.68, 0.84])
              ball(t, s * 0.1, y, -0.352 + (y - 0.52) * 0.18, 0.032, 1, 7, 4);
          for (const s of [-1, 1]) {
            drum(t, s * 0.27, 0, 0.97, 1.03, 0.1, 10, 0.015);
            for (let i = 0; i < 5; i++)
              pipe(
                t,
                [
                  v(s * 0.27 + cos(i * 1.26) * 0.09, 0.98, sin(i * 1.26) * 0.09),
                  v(s * 0.27 + cos(i * 1.26) * 0.1, 0.9, sin(i * 1.26) * 0.1),
                ],
                0.012,
                3,
              );
          }
          hoop(t, 0, 0.44, 0, 0.365, 0.022, 18, 4);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.11, 1.42, -0.275, 0.034, 1.2, 8, 5);
          ball(t, 0, 1.33, -0.385, 0.045, 0.75, 8, 5);
        },
        shiny,
      );
      m.toy(
        {
          name: 'bear',
          kind: 'once',
          secs: 2.6,
          sound: 'chime',
          says: [
            'He tips his hat. He has never tipped his hat before.',
            'Good afternoon, sir. Good afternoon, madam. Good afternoon, dog.',
            'Nobody hired him. The shop was built round him.',
          ],
        },
        () => {
          m.move({ k: 'open', axis: [1, 0, 0], at: [0, 1.62, 0.2], by: 0.42 }, () => {
            m.part(
              o.coat,
              (t) => {
                drum(t, 0, 0, 1.62, 1.84, 0.2, 14, 0.02, 0.225);
              },
              { gloss: 0.3 },
            );
            m.part(
              'gold',
              (t) => {
                hoop(t, 0, 1.65, 0, 0.205, 0.02, 14, 4);
                board(t, star(5, 0.075, 0.032, 0, 1.75), -0.245, 0.03);
              },
              shiny,
            );
            m.part('ink', (t) => soft(t, -0.16, 0.16, 1.6, 1.63, -0.31, -0.1, 0.01), shiny);
          });
          m.part(
            o.coat,
            (t) =>
              pipe(
                t,
                [v(-0.27, 0.95, 0), v(-0.45, 0.72, -0.05), v(-0.36, 0.55, -0.22)],
                [0.1, 0.095, 0.085],
                8,
              ),
            { gloss: 0.3 },
          );
          m.part('snow', (t) => ball(t, -0.35, 0.52, -0.25, 0.095, 0.9, 9, 5), { gloss: 0.3 });
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.27, 0.95, 0], by: 0.3, every: 1.3 }, () => {
            m.part(
              o.coat,
              (t) =>
                pipe(
                  t,
                  [v(0.27, 0.95, 0), v(0.46, 1.02, -0.06), v(0.62, 1.2, -0.12)],
                  [0.1, 0.095, 0.085],
                  8,
                ),
              { gloss: 0.3 },
            );
            m.part('snow', (t) => ball(t, 0.67, 1.26, -0.14, 0.095, 0.9, 9, 5), { gloss: 0.3 });
          });
        },
      );
    });
  },
});

/** The lift: a brass cage with a gate, a bell, and as much ceremony as three metres will hold. */
export const lift = piece({
  id: 'in_c103_lift',
  name: 'Lift with a brass gate',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { up: size('Goes up', 2.2, 1, 3.5, 0.1), w: size('Width', 1.5, 1.1, 2.2, 0.1) },
  build(o, m) {
    const x = o.w / 2;
    const d = 1.3;
    const H = o.up + 2.2;
    m.part(
      'mahogany',
      (t) => {
        box(t, -x, x, 0.02, H, -0.05, 0, ['z+']);
      },
      { gloss: 0.4, crease: 0 },
    );
    m.part(
      'brass',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-d, -0.08]) pipe(t, [v(s * x, 0, z), v(s * x, H, z)], 0.045, 7);
        for (const y of [0.05, o.up, H]) {
          pipe(t, [v(-x, y, -0.08), v(-x, y, -d), v(x, y, -d), v(x, y, -0.08)], 0.035, 6);
        }
        for (const s of [-1, 1])
          for (let i = 1; i < 4; i++)
            pipe(
              t,
              [v(s * x, 0, -d + (i * (d - 0.08)) / 4), v(s * x, H, -d + (i * (d - 0.08)) / 4)],
              0.014,
              4,
            );
      },
      shiny,
    );
    // The half round over it, and an arrow to say where it has got to.
    m.part(
      'ivory',
      (t) => {
        const q: P2[] = [p(-0.48, H + 0.02), p(0.48, H + 0.02)];
        for (let i = 1; i < 10; i++)
          q.push(p(cos((i / 10) * 3.14159) * 0.48, H + 0.02 + sin((i / 10) * 3.14159) * 0.48));
        board(t, q, -d - 0.04, 0.05);
      },
      { gloss: 0.5 },
    );
    m.part(
      'tomato',
      (t) => {
        for (const i of [1, 3, 5, 7, 9])
          board(
            t,
            round(6, 0.032, cos((i / 10) * 3.14159) * 0.38, H + 0.05 + sin((i / 10) * 3.14159) * 0.38),
            -d - 0.05,
            0.01,
          );
      },
      flat,
    );
    m.toy(
      {
        name: 'lift',
        kind: 'once',
        secs: 8,
        sound: 'bell',
        says: [
          'Going up! It’s only three metres. We make the most of it.',
          'First floor: hats, more hats, the hat you had before.',
          'Ground floor: bears, trains, trains with bears in.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, H + 0.04, 0], by: 1.1, every: 8 }, () =>
          m.part(
            'ink',
            (t) => board(t, [p(-0.025, H + 0.04), p(0.025, H + 0.04), p(0, H + 0.4)], -d - 0.065, 0.012),
            flat,
          ),
        );
        m.move({ k: 'bob', way: [0, o.up, 0], every: 8 }, () => {
          m.part('tomato', (t) => soft(t, -x + 0.06, x - 0.06, 0.03, 0.1, -d + 0.05, -0.08, 0.02), {
            gloss: 0.2,
          });
          m.part('mahogany', (t) => soft(t, -x + 0.05, x - 0.05, 1.98, 2.1, -d + 0.05, -0.08, 0.03), {
            gloss: 0.6,
          });
          m.part(
            'gold',
            (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(s * (x - 0.09), 0.1, -d + 0.1), v(s * (x - 0.09), 2, -d + 0.1)], 0.025, 5);
              for (const s of [-1, 1])
                for (let i = 0; i < 3; i++)
                  pipe(
                    t,
                    [
                      v(s * (x - 0.1) - s * i * 0.1, 0.1, -d + 0.06),
                      v(s * (x - 0.1) - s * i * 0.1 - s * 0.05, 1.05, -d + 0.06),
                      v(s * (x - 0.1) - s * i * 0.1, 1.98, -d + 0.06),
                    ],
                    0.013,
                    4,
                  );
            },
            shiny,
          );
          m.part('bulb', (t) => ball(t, 0, 1.92, -d / 2, 0.09, 0.7, 9, 5), { glow: 1 });
          // Who works it: a penguin would be silly. It's a small bear.
          m.at({ at: [x * 0.4, 0.1, -d * 0.5], deg: 12, scale: 3.1 }, () => good(m, 'teddies', 2));
          m.part('green', (t) => drum(t, x * 0.4, -d * 0.5 + 0.02, 0.94, 1.05, 0.13, 10, 0.02), {
            gloss: 0.4,
          });
        });
        m.lamp([0, 1.8, -d - 0.2], 'bulb', 0.7, 3);
      },
    );
    m.solid(-x, x, -d, 0, H);
    m.place([0, 0, -d - 0.55], 'shop', 'stand', 180);
  },
});

/** Hats, each on a stalk as if it had grown. */
export const hats = piece({
  id: 'in_c103_hats',
  name: 'Hats on stalks',
  shelf: 'shop',
  zero: 'middle',
  solid: 'none',
  params: {
    n: count('How many', 5, 1, 12),
    w: size('Width', 2.4, 0.4, 6, 0.1),
    s: size('How big', 1.7, 1, 3, 0.1),
  },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const x = o.n > 1 ? (i / (o.n - 1) - 0.5) * o.w : 0;
      const h = 0.62 + ((i * 3) % 4) * 0.16;
      m.part(
        'gold',
        (t) => {
          drum(t, x, 0, 0, 0.04, 0.13, 10, 0.012);
          pipe(t, [v(x, 0.03, 0), v(x, h, 0)], 0.02, 5);
          ball(t, x, h, 0, 0.09, 1, 8, 5);
        },
        shiny,
      );
      m.at({ at: [x, h + 0.02, 0], deg: i * 40, scale: o.s }, () => good(m, 'hats', i * 2 + 1));
    }
  },
});

/** A bear for the window: as big as the window. */
export const teddyPile = piece({
  id: 'in_c103_pile',
  name: 'Pile of bears',
  shelf: 'shop',
  zero: 'middle',
  // (It sits inside the railway, which is in the way already.)
  solid: 'none',
  params: { s: size('Biggest', 5.4, 2, 9, 0.2), away: size('Looked at from', 1.5, 0.6, 3, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'biggest bear',
        kind: 'once',
        secs: 1.6,
        sound: 'squeak',
        says: [
          'He squeaks. He’d rather you didn’t tell the others.',
          'Hug before you buy. Hug if you don’t buy, too.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.07, every: 0.8 }, () =>
          m.at({ scale: o.s }, () => good(m, 'teddies', 0)),
        ),
    );
    for (let i = 0; i < 6; i++) {
      const a = 3.6 + i * 0.52;
      m.at(
        {
          at: [cos(a) * o.s * 0.17, 0, sin(a) * o.s * 0.15],
          deg: 90 - (a / TAU) * 360 + 180,
          scale: 1.6 + (i % 3) * 0.55,
        },
        () => good(m, 'teddies', i + 1),
      );
    }
    m.place([0.4, 0, -o.away], 'play', 'stand', 180);
  },
});

/** Up it goes, with a bear in the basket, as far as the string allows. */
export const balloon = piece({
  id: 'in_c103_balloon',
  name: 'Balloon with a bear in it',
  shelf: 'show',
  zero: 'ceiling',
  params: {
    r: size('How big', 0.7, 0.3, 1.4, 0.05),
    low: size('Hangs down', 1.2, 0.4, 3, 0.1),
    a: skin('red'),
    b: skin('yellow', 'And'),
  },
  build(o, m) {
    const { r } = o;
    const y = -o.low;
    m.toy(
      {
        name: 'balloon',
        kind: 'once',
        secs: 4,
        sound: 'whee',
        says: ['Next stop: hats.', 'He’s looking for a shop with a higher ceiling.'],
      },
      () => {
        m.move(
          { k: 'bob', way: [0, 0.3, 0], every: 4 },
          () =>
            m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.5, every: 9 }, () => {
              m.part('iron', (t) => pipe(t, [v(0, y + r, 0), v(0, 0.4, 0)], 0.008, 3), { casts: false });
              const n = 12;
              const line = [
                p(0.02, r),
                p(0.5 * r, 0.84 * r),
                p(0.88 * r, 0.42 * r),
                p(r, 0),
                p(0.88 * r, -0.44 * r),
                p(0.5 * r, -0.92 * r),
                p(0.24 * r, -1.2 * r),
              ];
              for (const odd of [0, 1])
                m.part(odd ? o.b : o.a, (t) => gores(t, line, n, odd, y), { gloss: 0.5 });
              m.part('waffle', (t) => {
                lathe(
                  t,
                  [
                    p(0, y - 2.1 * r),
                    p(0.2 * r, y - 2.1 * r),
                    p(0.27 * r, y - 1.75 * r),
                    p(0.22 * r, y - 1.75 * r),
                    p(0.18 * r, y - 2.05 * r),
                    p(0, y - 2.05 * r),
                  ],
                  10,
                );
              });
              m.part('iron', (t) => {
                for (let i = 0; i < 4; i++)
                  pipe(
                    t,
                    [
                      v(cos(i * 1.57 + 0.78) * 0.24 * r, y - 1.76 * r, sin(i * 1.57 + 0.78) * 0.24 * r),
                      v(cos(i * 1.57 + 0.78) * 0.24 * r, y - 1.18 * r, sin(i * 1.57 + 0.78) * 0.24 * r),
                    ],
                    0.008,
                    3,
                  );
              });
              m.at({ at: [0, y - 2.04 * r, 0], scale: 1.75 * r }, () => good(m, 'teddies', 3));
            }),
          false,
        );
      },
    );
  },
});

/** A tower of blocks that leans further than it should. */
export const tower = piece({
  id: 'in_c103_tower',
  name: 'Tower of blocks',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { n: count('Blocks', 6, 2, 9), s: size('Each', 0.4, 0.2, 0.7, 0.02) },
  build(o, m) {
    const cs = ['tomato', 'sunflower', 'leaf', 'pool', 'flamingo', 'marigold', 'teal'];
    m.toy(
      {
        name: 'tower of blocks',
        kind: 'once',
        secs: 2.4,
        sound: 'creak',
        says: ['It has never fallen. We’ve stopped breathing near it.', 'One more? No. … One more.'],
      },
      () => {
        for (let i = 0; i < o.n; i++)
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.012 * (i + 1), every: 1.2 }, () =>
            m.at(
              { at: [i * i * 0.012 + ((i * 5) % 3) * 0.03 - 0.03, i * o.s, 0], deg: (i * 37) % 50 },
              () => {
                const h = o.s / 2;
                m.part(cs[i % 7]!, (t) => soft(t, -h, h, 0, o.s, -h, h, 0.04), { gloss: 0.7 });
                m.part(
                  'snow',
                  (t) => {
                    if (i % 3 === 0) board(t, star(5, h * 0.62, h * 0.27, 0, h), -h - 0.012, 0.02);
                    else if (i % 3 === 1) board(t, round(14, h * 0.55, 0, h), -h - 0.012, 0.02);
                    else
                      board(
                        t,
                        [p(-h * 0.55, h * 0.55), p(h * 0.55, h * 0.55), p(0, h * 1.55)],
                        -h - 0.012,
                        0.02,
                      );
                  },
                  { ...flat, gloss: 0.5 },
                );
              },
            ),
          );
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C103',
  name: 'Crown-of-gables store',
  w: 11.6,
  d: 7.4,
  h: 4.5,
  floor: 'check',
  paper: 'dado',
  paint: {
    floor: 'oat',
    floor2: 'peach',
    wall: 'terracotta',
    wall2: 'cream',
    trim: 'snow',
    wood: 'mahogany',
    one: 'green',
    two: 'yellow',
    three: 'red',
  },
  says: [
    'Toys down here, hats up there. No, not hats for toys. Well. Some.',
    'The bear? He came with the door.',
    'Do take the lift. He gets so few passengers.',
    'We wrap everything. We once wrapped a customer.',
    'That tower’s been up since nineteen… don’t sneeze.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.6, w: 1.8, h: 2.7, top: 'arch', glass: true, c: 'pine' },
    { kind: 'window', wall: 'left', along: -1.2, w: 1.7, h: 2.6, up: 0.8, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'back', along: -2.1, w: 1.4, h: 1.5, up: 2.65, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'back', along: 4.2, w: 1.4, h: 1.5, up: 2.5, top: 'arch', bars: 'middle' },
  ],
  pieces: [
    // Hats, upstairs.
    {
      p: 'in_platform',
      wall: ['back', -0.55],
      o: { w: 7, d: 1.9, h: 2.1, up: 'stairs right', skin: 'mahogany', fence: 'gold' },
    },
    { p: 'in_c103_crown', at: [0.55, 1.72, 1.78], o: { w: 6.8, h: 0.42, n: 7, low: 0.12, skin: 'redbrick' } },
    { p: 'in_c103_hats', at: [1.9, 2.1, 2.55], o: { n: 5, w: 3.2, s: 2.1 } },
    {
      p: 'in_shelves',
      at: [-0.7, 2.1, 3.66],
      o: { w: 2.2, h: 1.7, n: 2, of: 'hats', skin: 'green', big: 2 },
    },
    { p: 'in_mannequin', at: [-2.2, 2.1, 2.9], deg: -10, o: { kind: 'crown', skin: 'green' } },
    { p: 'in_c103_lift', wall: ['back', -4.95], o: { up: 2.05, w: 1.5 } },
    // Toys, down.
    {
      p: 'in_shelves',
      at: [2.6, 0, 3.66],
      o: { w: 2.6, h: 1.55, n: 2, of: 'robots', and: 'cars', skin: 'green', big: 1.8 },
    },
    {
      p: 'in_shelves',
      at: [-0.7, 0, 3.66],
      o: { w: 2.6, h: 1.55, n: 2, of: 'rockets', and: 'ducks', skin: 'green', big: 1.8 },
    },
    { p: 'in_toy_train', at: [-0.7, 0, -0.15], o: { w: 3.4, d: 2.3, skin: 'red' } },
    { p: 'in_c103_pile', at: [-0.7, 0, -0.05], deg: 10, o: { s: 6.4, away: 1.75 } },
    { p: 'in_c103_tower', at: [-4.1, 0, -0.6], o: { n: 7, s: 0.46 } },
    { p: 'in_c103_balloon', at: [-3.2, 0, 0.9], o: { r: 0.75, low: 1.1 } },
    { p: 'in_c103_bear', at: [3.3, 0, -2.35], deg: -24, o: { h: 2.05 } },
    { p: 'in_till', at: [4.55, 0, 0.1], deg: 72, o: { w: 1.7, skin: 'green', front: 'star' } },
    { p: 'in_giant', at: [-4.6, 0, -2.6], deg: 40, o: { of: 'cars', s: 4.5, i: 1 } },
    { p: 'in_rug', at: [0.6, 0, -2.75], o: { w: 2.4, d: 1.3, kind: 'border', a: 'red', b: 'yellow' } },
    { p: 'in_pendant', at: [3.1, 0, -0.9], o: { kind: 'ball', drop: 1.4, skin: 'butter' } },
    { p: 'in_pendant', at: [-1.2, 0, 1.2], o: { kind: 'ball', drop: 1.3, skin: 'butter' } },
    { p: 'in_pendant', at: [0.9, 0, 2.9], o: { kind: 'ball', drop: 0.5, skin: 'butter' } },
  ],
};
export default room;

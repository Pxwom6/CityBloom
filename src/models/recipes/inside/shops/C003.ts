import { costOf, good, roomy } from '../../../kit/shelves/insideGoods';
import { count, piece, pick, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { bird, disc, drawn, eyes, facing2, folk, hat, matt, satin, shiny } from './_folk';

/** The street market: under the stripes, where everything is a dollar or a story. */

/** Striped canvas for a wall, with a scalloped edge; the light comes through the pale stripes. */
export const canvas = piece({
  id: 'in_c003_canvas',
  name: 'Tent side',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 3.6, 1, 14, 0.1),
    h: size('Height', 3, 2, 5, 0.1),
    low: size('Down to', 0.2, 0, 3, 0.05),
    skin: skin('tomato'),
  },
  build(o, m) {
    const n = Math.max(3, Math.round(o.w / 0.55) | 1);
    const W = o.w / n;
    for (const k of [0, 1])
      m.part(
        k ? 'snow' : o.skin,
        (t) => {
          for (let i = k; i < n; i += 2) {
            const x = -o.w / 2 + i * W;
            if (o.low < o.h - 0.5)
              facing(
                t,
                [v(x, o.low, -0.02), v(x + W, o.low, -0.02), v(x + W, o.h, -0.02), v(x, o.h, -0.02)],
                [0, 0, -1],
              );
            // The pelmet: a flap a stripe, round at the bottom.
            const flap = [
              p(x + 0.004, o.h),
              p(x + W - 0.004, o.h),
              p(x + W - 0.004, o.h - 0.34),
              ...Array.from({ length: 5 }, (_, j) =>
                p(x + W / 2 + cos((j + 1) * 0.5236) * W * 0.49, o.h - 0.34 - sin((j + 1) * 0.5236) * 0.15),
              ),
              p(x + 0.004, o.h - 0.34),
            ];
            board(t, flap, -0.2, 0.05, 0.01);
          }
        },
        { gloss: 0.1 },
      );
  },
});

/** Things without a name, a little one of each: nobody has bought the same one twice. */
function nameless(m: RoomMaker, i: number): void {
  const k = i % 5;
  if (k === 0) {
    m.part('plum', (t) => ball(t, 0, 0.11, 0, 0.11, 0.9, 10, 6), satin);
    m.part(
      'slime',
      (t) => {
        for (let j = 0; j < 6; j++)
          pipe(
            t,
            [
              v(cos(j * 2.4) * 0.07, 0.12 + (j % 3) * 0.04, sin(j * 2.4) * 0.07),
              v(cos(j * 2.4) * 0.16, 0.17 + (j % 3) * 0.06, sin(j * 2.4) * 0.16),
            ],
            [0.02, 0.006],
            4,
          );
      },
      satin,
    );
  } else if (k === 1) {
    m.part(
      'lagoon',
      (t) => lathe(t, [p(0, 0), p(0.08, 0), p(0.11, 0.09), p(0.07, 0.19), p(0.1, 0.25), p(0, 0.31)], 12),
      shiny,
    );
    eyes(m, 0, 0.12, -0.08, 0.001, 0.05);
  } else if (k === 2) {
    m.part('flamingo', (t) => soft(t, -0.09, 0.09, 0, 0.18, -0.09, 0.09, 0.03), shiny);
    m.part(
      'sunflower',
      (t) => pipe(t, bend([0, 0.18, 0], [0, 0.34, 0], [0.13, 0.32, 0], 5), 0.018, 5),
      satin,
    );
    m.part('sunflower', (t) => ball(t, 0.14, 0.31, 0, 0.035, 1, 7, 4), { glow: 0.5 });
  } else if (k === 3) {
    m.part(
      'marigold',
      (t) => {
        const q = Array.from({ length: 17 }, (_, j) =>
          v(cos(j * 0.75) * (0.12 - j * 0.004), 0.035 + j * 0.014, sin(j * 0.75) * (0.12 - j * 0.004)),
        );
        pipe(t, q, 0.034, 6);
      },
      satin,
    );
  } else {
    m.part(
      'blue',
      (t) => {
        ball(t, 0, 0.08, 0, 0.09, 0.85, 9, 5);
        for (let j = 0; j < 5; j++)
          pipe(
            t,
            bend(
              [cos(j * 1.257) * 0.06, 0.04, sin(j * 1.257) * 0.06],
              [cos(j * 1.257) * 0.14, 0.06, sin(j * 1.257) * 0.14],
              [cos(j * 1.257) * 0.16, 0.01, sin(j * 1.257) * 0.16],
              2,
            ),
            0.02,
            5,
          );
      },
      satin,
    );
    m.part('snow', (t) => ball(t, 0, 0.17, 0, 0.03, 1, 6, 4), shiny);
  }
}

const KINDS = ['fruit', 'cheese', 'nameless', 'flowers'] as const;
/** A stall: four posts, a striped roof put well back so that everybody can see, and a slope of what it sells. */
export const stall = piece({
  id: 'in_c003_stall',
  name: 'Market stall',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.6, 1.6, 4, 0.1), of: pick('Sells', KINDS, 'fruit'), skin: skin('tomato') },
  build(o, m) {
    const { w } = o;
    m.part(
      'oak',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-0.05, 1.05])
            pipe(t, [v(s * (w / 2 - 0.05), 0, z), v(s * (w / 2 - 0.05), z ? 2.62 : 2.36, z)], 0.04, 6);
        soft(t, -w / 2, w / 2, 0, 0.62, -0.62, 0.1, 0.02);
      },
      { gloss: 0.3 },
    );
    // A cloth down the front, in its own stripes.
    const n = Math.max(3, Math.round(w / 0.36) | 1);
    const W = w / n;
    for (const k of [0, 1])
      m.part(
        k ? 'snow' : o.skin,
        (t) => {
          for (let i = k; i < n; i += 2) {
            const x = -w / 2 + i * W;
            board(
              t,
              [
                p(x, 0.66),
                p(x + W, 0.66),
                p(x + W, 0.24),
                p(x + W * 0.75, 0.16),
                p(x + W / 2, 0.13),
                p(x + W * 0.25, 0.16),
                p(x, 0.24),
              ],
              -0.67,
              0.03,
            );
            // The roof: a slope with a lip, over whoever serves.
            drawn(
              t,
              [p(-0.28, 2.18), p(-0.3, 2.36), p(1.22, 2.76), p(1.22, 2.68), p(-0.22, 2.3)],
              [
                [x - 0.02, 1, 1],
                [x + W - 0.02 + (i === n - 1 ? 0.04 : 0), 1, 1],
              ],
            );
          }
        },
        { gloss: 0.15, crease: 20 },
      );
    const of: Record<string, string[]> = {
      fruit: ['melons', 'strawberries', 'pumpkins', 'greens', 'carrots', 'apples'],
      cheese: ['cheese', 'eggs', 'cheese', 'honey', 'cheese', 'bread'],
      flowers: ['flowers'],
      nameless: [],
    };
    // Three steps of trays, leaning towards you.
    const across = Math.round(w / 0.62);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < across; i++)
        m.at(
          { at: [((i + 0.5) / across - 0.5) * w * 0.97, 0.64 + j * 0.2, -0.42 + j * 0.42], lean: -17 },
          () => {
            const [a, b] = [(w * 0.97) / across / 2 - 0.02, 0.2];
            m.part(
              'larch',
              (t) => {
                for (const s of [-1, 1]) {
                  box(t, s * a - 0.014, s * a + 0.014, 0, 0.13, -b, b);
                  box(t, -a, a, 0, 0.13, s * b - 0.014, s * b + 0.014);
                }
                box(t, -a, a, 0, 0.025, -b, b, ['y-']);
              },
              { crease: 0 },
            );
            const list = of[o.of]!;
            const name = list.length ? list[(i + j * 2) % list.length]! : '';
            if (!name) {
              for (const q of [-1, 1]) {
                const which = i * 2 + j + (q > 0 ? 3 : 0);
                const put = () =>
                  m.at({ at: [q * a * 0.48, 0.03, 0], deg: q * 20 + i * 30, scale: 1.12 }, () =>
                    nameless(m, which),
                  );
                // (Two of them have opinions.)
                if (i === 1 && q > 0)
                  m.toy(
                    {
                      name: 'thing',
                      kind: 'once',
                      secs: 1.6,
                      sound: j ? 'squeak' : 'boing',
                      says: [
                        'It likes you.',
                        'We think you boil it. Or it boils you.',
                        'Don’t squeeze it. It squeezes back.',
                      ],
                    },
                    () => m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.4 }, put),
                  );
                else put();
              }
              return;
            }
            const big = roomy(name) > 1.55;
            const c = big ? 2 : Math.min(6, Math.max(2, Math.floor(330 / costOf(name))));
            for (let q = 0; q < c; q++)
              m.at(
                big
                  ? { at: [(q - 0.5) * a, 0.03, 0], scale: 1.45, deg: q * 40 }
                  : {
                      at: [
                        c > 4 ? ((q % 3) - 1) * a * 0.62 : ((q % 2) - 0.5) * a,
                        0.03 + (q % 2) * 0.02,
                        c < 3 ? 0 : q < c / 2 ? -0.09 : 0.09,
                      ],
                      scale: 1.25,
                      deg: q * 31,
                    },
                () => good(m, name, q + i + j),
              );
          },
        );
    m.solid(-w / 2, w / 2, -0.66, 0.34, 0.95);
    m.place([-w / 4, 0, 0.78], 'serve', 'serve', 0);
    m.place([w / 5, 0, -1.1], 'shop', 'stand', 180);
  },
});

/** Scales as tall as you: a goose on one side, and what a goose is worth in melons on the other. */
export const scales = piece({
  id: 'in_c003_scales',
  name: 'Scales, and a goose',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'brass',
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.36, 0),
            p(0.34, 0.06),
            p(0.12, 0.13),
            p(0.07, 0.24),
            p(0.05, 1.5),
            p(0.09, 1.56),
            p(0, 1.66),
          ],
          14,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'goose',
        kind: 'once',
        secs: 3.4,
        sound: 'honk',
        says: [
          'Honk.',
          'Four melons exactly. It’s been on the biscuits.',
          'It isn’t for sale. It’s customer services.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.5, 0], by: 0.14, every: 1.7 }, () => {
          m.part(
            'brass',
            (t) => pipe(t, [v(-0.78, 1.5, 0), v(0, 1.56, 0), v(0.78, 1.5, 0)], [0.03, 0.05, 0.03], 7),
            shiny,
          );
          for (const s of [-1, 1]) {
            m.part(
              'gold',
              (t) => {
                for (let k = 0; k < 3; k++)
                  pipe(
                    t,
                    [
                      v(s * 0.78, 1.5, 0),
                      v(s * 0.78 + cos(k * 2.094 + 1.57) * 0.34, 0.74, sin(k * 2.094 + 1.57) * 0.34),
                    ],
                    0.009,
                    4,
                  );
                lathe(
                  t,
                  [p(0, 0.66), p(0.2, 0.67), p(0.36, 0.74), p(0.37, 0.76), p(0.2, 0.7), p(0, 0.69)],
                  16,
                  s * 0.78,
                  0,
                );
              },
              shiny,
            );
            if (s > 0)
              m.at({ at: [0.78, 0.7, 0.04], deg: 24, scale: 1.05 }, () =>
                m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.12, every: 0.9 }, () =>
                  bird(m, { c: 'paper', wing: 'mist', neck: 0.28, beak: 'marigold', flat: true }),
                ),
              );
            else
              for (let k = 0; k < 4; k++)
                m.at(
                  {
                    at: [
                      -0.78 + (k < 3 ? cos(k * 2.094) * 0.15 : 0),
                      k < 3 ? 0.7 : 0.88,
                      k < 3 ? sin(k * 2.094) * 0.15 : 0,
                    ],
                    scale: 1.35,
                  },
                  () => good(m, 'melons', k),
                );
          }
        }),
    );
  },
});

/** One hole in the roof; one bucket; one duck, who has never been happier. */
export const bucket = piece({
  id: 'in_c003_bucket',
  name: 'Drip, bucket, duck',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('From how high', 2.9, 1.6, 5, 0.1) },
  build(o, m) {
    m.part(
      'steel',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.3, 0), p(0.42, 0.5), p(0.44, 0.52), p(0.4, 0.52), p(0.38, 0.42), p(0, 0.42)],
          18,
        ),
      shiny,
    );
    m.part('gunmetal', (t) => lathe(t, [p(0.338, 0.14), p(0.352, 0.17), p(0.352, 0.2)], 18), shiny);
    m.part(
      'pool',
      (t) => {
        disc(t, 0, 0.44, 0, 0.385, 18);
        disc(t, 0.4, 0.008, -0.42, 0.24, 12);
        disc(t, -0.5, 0.008, -0.12, 0.15, 10);
      },
      shiny,
    );
    m.toy(
      {
        name: 'duck',
        kind: 'once',
        secs: 3,
        sound: 'quack',
        says: ['Plip.', 'It’s his bucket. The rain is extra.', 'He’d like it known he was here first.'],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.24 }, () =>
          m.at({ at: [0, 0.4, 0], deg: -24, scale: 2.5 }, () => good(m, 'ducks', 0)),
        );
        for (let i = 0; i < 2; i++)
          m.move(
            { k: 'ride', way: [0, -(o.h - 0.95), 0], every: 0.9, phase: i / 2 },
            () => m.part('ice', (t) => ball(t, 0.2, o.h, 0.1, 0.045, 1.7, 7, 5), shiny),
            false,
          );
      },
    );
  },
});

/** A barrow with flowers all over it, handles to the street. */
export const barrow = piece({
  id: 'in_c003_barrow',
  name: 'Flower barrow',
  shelf: 'shop',
  zero: 'middle',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          board(
            t,
            [p(-0.62, 0.42), p(0.62, 0.36), p(0.7, 0.72), p(-0.66, 0.72)],
            s * 0.36 - 0.03,
            0.06,
            0.015,
          );
        soft(t, -0.62, 0.64, 0.38, 0.44, -0.36, 0.36, 0.02);
        for (const x of [-0.65, 0.66]) soft(t, x - 0.03, x + 0.03, 0.4, 0.72, -0.36, 0.36, 0.015);
        for (const s of [-1, 1]) pipe(t, [v(0.6, 0.45, s * 0.34), v(1.12, 0.6, s * 0.34)], 0.032, 6);
      },
      satin,
    );
    for (const s of [-1, 1])
      m.at({ at: [-0.34, 0.3, s * 0.46] }, () => {
        m.part(
          'tomato',
          (t) =>
            pipe(
              t,
              Array.from({ length: 17 }, (_, i) =>
                v(cos((i / 16) * 6.28318) * 0.27, sin((i / 16) * 6.28318) * 0.27, 0),
              ),
              0.035,
              6,
            ),
          shiny,
        );
        m.part(
          'sunflower',
          (t) => {
            for (let i = 0; i < 4; i++)
              pipe(
                t,
                [
                  v(cos(i * 0.785) * 0.27, sin(i * 0.785) * 0.27, 0),
                  v(-cos(i * 0.785) * 0.27, -sin(i * 0.785) * 0.27, 0),
                ],
                0.016,
                4,
              );
            ball(t, 0, 0, 0, 0.06, 1, 7, 4);
          },
          shiny,
        );
      });
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 9; i++)
          dome(t, ((i % 5) - 2) * 0.26, 0.72, (i < 5 ? -1 : 1) * 0.16, 0.18, 0.16, 7, 2);
      },
      matt,
    );
    const cs = ['tomato', 'sunflower', 'flamingo', 'snow', 'plum', 'marigold'];
    cs.forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let i = k; i < 30; i += cs.length)
            dome(
              t,
              (speck(i, 3) - 0.5) * 1.2,
              0.84 + speck(i, 8) * 0.12,
              (speck(i, 5) - 0.5) * 0.66,
              0.085,
              0.07,
              7,
              3,
            );
        },
        matt,
      ),
    );
    m.place([-0.1, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** Music while you haggle, and a hat for the change. */
export const busker = piece({
  id: 'in_c003_busker',
  name: 'Busker',
  shelf: 'fun',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('crust', (t) => {
      soft(t, -0.42, 0.42, 0, 0.3, -0.34, 0.34, 0.02);
      for (const y of [0.05, 0.17]) soft(t, -0.44, 0.44, y, y + 0.09, -0.36, 0.36, 0.01);
    });
    m.toy(
      {
        name: 'busker',
        kind: 'once',
        secs: 6,
        sound: 'jukebox',
        says: ['He knows two songs. This is the other one.', 'Requests welcome. He’ll play this.'],
      },
      () =>
        m.at({ at: [0, 0.3, 0] }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.07, every: 0.8 }, () => {
            folk(m, {
              c: 'walnut',
              belly: 'birch',
              muzzle: 'birch',
              inner: 'birch',
              ear: 'small',
              arms: 'front',
              head: () => hat(m, 'tomato', 'snow', 0.15),
            });
            m.at({ at: [0, 0.2, -0.29], scale: 1.75 }, () => good(m, 'accordions', 2));
          }),
        ),
    );
    m.at({ at: [0.72, 0, -0.3] }, () => {
      m.part(
        'navy',
        (t) =>
          lathe(
            t,
            [
              p(0, 0),
              p(0.13, 0),
              p(0.14, 0.13),
              p(0.26, 0.15),
              p(0.26, 0.17),
              p(0.13, 0.16),
              p(0.11, 0.05),
              p(0, 0.05),
            ],
            14,
          ),
        satin,
      );
      m.part(
        'gold',
        (t) => {
          for (let i = 0; i < 4; i++)
            ball(t, cos(i * 1.6) * 0.05, 0.075 + i * 0.012, sin(i * 1.6) * 0.05, 0.035, 0.4, 7, 3);
        },
        shiny,
      );
    });
  },
});

/** A string of flags and bulbs from corner to corner, let down in the middle. */
export const garland = piece({
  id: 'in_c003_garland',
  name: 'Flags and bulbs',
  shelf: 'lights',
  zero: 'ceiling',
  params: {
    w: size('Length', 9, 2, 14, 0.5),
    n: count('Flags', 17, 5, 30),
    sag: size('How far it hangs', 0.5, 0, 1.5, 0.1),
  },
  build(o, m) {
    const y = (x: number) => -0.08 - o.sag * (1 - (x / (o.w / 2)) * (x / (o.w / 2)));
    m.part(
      'ink',
      (t) =>
        pipe(
          t,
          Array.from({ length: 13 }, (_, i) => v((i / 12 - 0.5) * o.w, y((i / 12 - 0.5) * o.w), 0)),
          0.012,
          4,
        ),
      shiny,
    );
    const cs = ['sunflower', 'teal', 'tomato', 'blue'];
    cs.forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let i = k; i < o.n; i += 4) {
            const x = ((i + 0.5) / o.n - 0.5) * o.w;
            facing2(t, [v(x - 0.15, y(x), 0), v(x + 0.15, y(x), 0), v(x, y(x) - 0.34, 0.01)]);
          }
        },
        { gloss: 0.1, crease: 0 },
      ),
    );
    m.toy(
      {
        name: 'lights',
        on: true,
        dusk: true,
        sound: 'click',
        says: ['Market’s open.', 'One of them goes out if you sneeze.'],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i <= o.n; i += 2) {
              const x = (i / o.n - 0.5) * o.w * 0.98;
              ball(t, x, y(x) - 0.07, 0, 0.06, 1.2, 7, 5);
            }
          },
          { glow: 1 },
        );
        for (const k of [-0.33, 0, 0.33]) m.lamp([k * o.w, y(k * o.w) - 0.6, -1.5], 'bulb', 1.7, 6);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C003',
  name: 'Street market',
  w: 10.4,
  d: 6.6,
  h: 3.1,
  floor: 'stone',
  paper: 'planks',
  paint: {
    floor: 'sand',
    floor2: 'sand',
    wall: 'brick',
    wall2: 'brick',
    trim: 'oak',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'Two for a dollar! Two what? Two of those.',
    'It hasn’t got a name. That’s why it’s cheap.',
    'Fresh this morning. So was I.',
    'Don’t haggle with the goose.',
    'Is it raining? Only there. Only on him.',
  ],
  openings: [
    { kind: 'gap', wall: 'front', along: -3.1, w: 2.4, h: 2.4 },
    { kind: 'gap', wall: 'front', along: 3.1, w: 2.4, h: 2.4 },
    { kind: 'door', wall: 'front', along: 0, w: 2, h: 2.5, top: 'round', c: 'teal' },
    { kind: 'window', wall: 'back', along: 1.85, w: 0.8, h: 1.7, up: 0.95, top: 'arch', c: 'snow' },
    { kind: 'window', wall: 'back', along: -1.85, w: 0.8, h: 1.7, up: 0.95, top: 'arch', c: 'snow' },
  ],
  pieces: [
    { p: 'in_c003_canvas', wall: ['left', 0], o: { w: 6.5, h: 3.1, skin: 'tomato' } },
    { p: 'in_c003_canvas', wall: ['right', 0], o: { w: 6.5, h: 3.1, skin: 'tomato' } },
    { p: 'in_c003_canvas', wall: ['back', 0], o: { w: 10.3, h: 3.1, low: 3, skin: 'tomato' } },
    { p: 'in_c003_stall', at: [3.55, 0, 1.2], o: { of: 'fruit', skin: 'tomato', w: 2.7 } },
    { p: 'in_c003_stall', at: [0, 0, 1.45], o: { of: 'cheese', skin: 'sunflower', w: 2.9 } },
    { p: 'in_c003_stall', at: [-3.55, 0, 1.2], o: { of: 'nameless', skin: 'teal', w: 2.7 } },
    { p: 'in_c003_scales', at: [2.6, 0, -1.55], deg: 10 },
    { p: 'in_c003_bucket', at: [-0.35, 0, -0.55], o: { h: 3 } },
    { p: 'in_c003_barrow', at: [-3.3, 0, -1.75], deg: 16, o: { skin: 'teal' } },
    { p: 'in_island', at: [4.65, 0, -1.9], o: { kind: 'barrel', of: 'strawberries' } },
    { p: 'in_c003_garland', at: [0, 0, 1], o: { w: 10, n: 21, sag: 0.2 } },
    { p: 'in_c003_busker', at: [-0.95, 0, -2.35], deg: -14 },
  ],
};
export default room;

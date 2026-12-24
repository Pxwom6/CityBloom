import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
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
import { brolly, flat, shiny, tagOn } from './_highstreet';

/** The rising-sun store: summer, all year, by the yard. The sun is behind the counter and comes up when you pay. */

/** Sunglasses, `s` across, on whatever is behind them. */
function shades(m: RoomMaker, s: number, c = 'tomato', arms = 0.45): void {
  const r = s * 0.23;
  m.part(
    c,
    (t) => {
      for (const k of [-1, 1]) {
        const q = round(14, r * 1.12, k * s * 0.26, 0).map(([x, y]) => v(x, y, 0));
        pipe(t, [...q, q[0]!], s * 0.045, 5);
        pipe(t, [v(k * s * 0.5, r * 0.4, 0), v(k * s * 0.53, r * 0.4, s * arms)], s * 0.035, 5);
      }
      pipe(t, [v(-s * 0.08, r * 0.35, 0), v(s * 0.08, r * 0.35, 0)], s * 0.04, 5);
    },
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (const k of [-1, 1]) board(t, round(14, r * 1.1, k * s * 0.26, 0), -s * 0.01, s * 0.03);
    },
    shiny,
  );
  m.part(
    'powder',
    (t) => {
      for (const k of [-1, 1])
        board(
          t,
          [
            p(k * s * 0.26 + r * 0.55, r * 0.1),
            p(k * s * 0.26 + r * 0.35, -r * 0.1),
            p(k * s * 0.26 + r * 0.1, r * 0.6),
            p(k * s * 0.26 + r * 0.3, r * 0.62),
          ],
          -s * 0.02,
          s * 0.01,
        );
    },
    flat,
  );
}

/** Half a sky on the back wall, the sea along the bottom of it, and the sun, which is waiting to be asked. */
export const sunrise = piece({
  id: 'in_c103_2_sun',
  name: 'Sunrise',
  shelf: 'show',
  zero: 'wall',
  params: {
    r: size('How big', 1.05, 0.5, 1.8, 0.05),
    w: size('Width', 5.6, 3, 9, 0.1),
    h: size('Height', 3.5, 2, 5, 0.1),
  },
  build(o, m) {
    const { r, w, h } = o;
    // The front's own steps, climbing to the middle.
    const n = 4;
    for (let i = 0; i < n; i++) {
      const [a, b] = [(w / 2) * (1 - (i * 0.62) / n), h * (0.55 + (0.45 * (i + 1)) / n)];
      m.part(
        ['teal', 'marigold', 'butter', 'pool'][i]!,
        (t) => board(t, [p(-a, 0), p(a, 0), p(a, b), p(-a, b)], -0.03 - i * 0.035, 0.035, 0.01),
        { gloss: 0.3, crease: 20 },
      );
    }
    const z = -0.19;
    const sea = 1.35;
    m.toy(
      {
        name: 'sun',
        sound: 'chime',
        says: [
          'Up it comes. That’ll be two ninety-nine.',
          'It comes up when you pay. It’s very good for trade.',
          'Good morning! Good morning again!',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, r * 0.95, 0], time: 0.8 }, () => {
          const y = sea - r * 0.08;
          m.move(
            { k: 'spin', axis: [0, 0, 1], at: [0, y, 0], rate: 0.03 },
            () => {
              for (const odd of [0, 1])
                m.part(
                  odd ? 'teal' : 'tomato',
                  (t) => {
                    for (let i = odd; i < 16; i += 2) {
                      const [a, b] = [(i / 16) * 6.28318, ((i + 0.9) / 16) * 6.28318];
                      const [e, f] = [r * 1.1, r * 1.62];
                      board(
                        t,
                        [
                          p(cos(a) * e, y + sin(a) * e),
                          p(cos(a) * f, y + sin(a) * f),
                          p(cos(b) * f, y + sin(b) * f),
                          p(cos(b) * e, y + sin(b) * e),
                        ],
                        z + 0.02,
                        0.03,
                      );
                    }
                  },
                  { gloss: 0.4, glow: 0.15 },
                );
            },
            false,
          );
          m.part('sunflower', (t) => board(t, round(32, r, 0, y), z - 0.05, 0.08, 0.02), {
            gloss: 0.5,
            glow: 0.55,
          });
          m.part(
            'marigold',
            (t) => {
              for (const s of [-1, 1])
                board(t, round(12, r * 0.13, s * r * 0.6, y - r * 0.12), z - 0.056, 0.01);
            },
            flat,
          );
          m.part(
            'ink',
            (t) =>
              pipe(
                t,
                bend(
                  [-r * 0.3, y - r * 0.18, z - 0.06],
                  [0, y - r * 0.52, z - 0.06],
                  [r * 0.3, y - r * 0.18, z - 0.06],
                  6,
                ),
                r * 0.035,
                5,
              ),
            flat,
          );
          m.at({ at: [0, y + r * 0.22, z - 0.08] }, () => shades(m, r * 1.05, 'tomato', 0.05));
        });
        m.lamp([0, sea + 1.2, -1.2], 'sunflower', 2.2, 9);
        m.lamp([0, 1.2, -2.6], 'marigold', 0.9, 6);
      },
    );
    // The sea it comes out of.
    const wave = (y: number, k: number, c: string, d: number) =>
      m.part(
        c,
        (t) => {
          const q: P2[] = [p(-w / 2, 0), p(w / 2, 0)];
          const N = 24;
          for (let i = 0; i <= N; i++) q.push(p(w / 2 - (i * w) / N, y + (i % 2 ? 0.09 : 0) * k));
          board(t, q, d, 0.05);
        },
        { gloss: 0.7, crease: 40 },
      );
    wave(sea, 1, 'pool', z - 0.17);
    wave(sea - 0.2, 1, 'blue', z - 0.23);
    m.part(
      'snow',
      (t) => {
        for (const [x, y] of [
          [-w * 0.3, sea - 0.05],
          [w * 0.22, sea - 0.1],
          [w * 0.38, sea - 0.02],
        ] as const)
          box(t, x - 0.16, x + 0.16, y - 0.012, y + 0.012, z - 0.245, z - 0.235);
      },
      flat,
    );
  },
});

/** A deckchair, and who has nodded off. */
export const deckchair = piece({
  id: 'in_c103_2_deckchair',
  name: 'Deckchair',
  shelf: 'seats',
  zero: 'middle',
  params: { a: skin('tomato'), b: skin('snow', 'And') },
  build(o, m) {
    m.part(
      'birch',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * 0.36, 0.04, -0.5), v(s * 0.36, 1.12, 0.46)], 0.03, 6);
          pipe(t, [v(s * 0.31, 0.04, 0.42), v(s * 0.31, 0.5, -0.42)], 0.03, 6);
          pipe(t, [v(s * 0.36, 0.62, 0.0), v(s * 0.36, 0.04, 0.6)], 0.024, 5);
        }
        for (const [y, z] of [
          [1.12, 0.46],
          [0.5, -0.42],
          [0.04, 0.42],
        ] as const)
          pipe(t, [v(-0.36, y, z), v(0.36, y, z)], 0.028, 6);
      },
      { gloss: 0.4 },
    );
    const way: [number, number][] = [
      [1.1, 0.44],
      [0.78, 0.3],
      [0.46, 0.14],
      [0.31, -0.04],
      [0.33, -0.24],
      [0.49, -0.42],
    ];
    for (let i = 0; i < 5; i++)
      m.part(
        i % 2 ? o.b : o.a,
        (t) => {
          const [x0, x1] = [-0.32 + i * 0.128, -0.32 + (i + 1) * 0.128];
          for (let k = 0; k + 1 < way.length; k++) {
            const [[y0, z0], [y1, z1]] = [way[k]!, way[k + 1]!];
            box9(t, x0, x1, y0, z0, y1, z1);
          }
        },
        { gloss: 0.05, crease: 60 },
      );
    m.place([0, 0.42, -0.1], 'rest', 'sit');
  },
});
/** A strip of cloth between two heights, seen from both sides. */
function box9(t: number[], x0: number, x1: number, y0: number, z0: number, y1: number, z1: number): void {
  const [dy, dz] = [z1 - z0, y0 - y1];
  const l = Math.sqrt(dy * dy + dz * dz) || 1;
  const [ny, nz] = [(-dy / l) * 0.012, (-dz / l) * 0.012];
  for (const s of [1, -1]) {
    const q = [
      v(x0, y0 + ny * s, z0 + nz * s),
      v(x1, y0 + ny * s, z0 + nz * s),
      v(x1, y1 + ny * s, z1 + nz * s),
      v(x0, y1 + ny * s, z1 + nz * s),
    ];
    facing(t, q, [0, ny * s, nz * s]);
  }
}

/** A row of noses, to see how they'd look on you. */
export const noses = piece({
  id: 'in_c103_2_noses',
  name: 'Noses in sunglasses',
  shelf: 'shop',
  zero: 'back',
  params: { n: count('Noses', 4, 2, 7), skin: skin('snow') },
  build(o, m) {
    const w = o.n * 0.62 + 0.1;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0, 0.55, -0.62, 0, 0.03, true);
        soft(t, -w / 2, w / 2, 0.5, 1.05, -0.34, 0, 0.03);
      },
      { gloss: 0.5 },
    );
    m.part(
      'teal',
      (t) => {
        soft(t, -w / 2 - 0.02, w / 2 + 0.02, 0.53, 0.59, -0.64, -0.3, 0.02);
        soft(t, -w / 2 - 0.02, w / 2 + 0.02, 1.03, 1.09, -0.36, 0, 0.02);
      },
      { gloss: 0.6 },
    );
    const cs = ['tomato', 'sunflower', 'flamingo', 'leaf', 'navy', 'marigold', 'plum'];
    const faces = ['salmon', 'cocoa', 'crust', 'walnut', 'blush', 'oak', 'salmon'];
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < o.n; i++) {
        const [x, y, z] = [((i + 0.5) / o.n - 0.5) * w, j ? 1.09 : 0.59, j ? -0.18 : -0.48];
        const k = (i * 2 + j * 3) % 7;
        const make = () => {
          m.part(
            faces[k]!,
            (t) => {
              ball(t, x, y + 0.12, z - 0.02, 0.12, 0.85, 11, 7);
              pipe(t, [v(x, y + 0.12, z + 0.02), v(x, y + 0.42, z + 0.1)], [0.1, 0.055], 9);
              for (const s of [-1, 1]) ball(t, x + s * 0.085, y + 0.07, z, 0.065, 0.9, 8, 5);
            },
            { gloss: 0.35 },
          );
          m.at({ at: [x, y + 0.32, z - 0.08] }, () => shades(m, 0.48, cs[(i + j * 3) % 7]!));
        };
        if (j === 0 && i === 1)
          m.toy(
            {
              name: 'nose',
              kind: 'once',
              secs: 1.4,
              sound: 'honk',
              says: ['Bless you.', 'They suit you. They suit everyone. It’s the nose.'],
            },
            () => m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.45 }, make),
          );
        else make();
      }
    m.place([0, 0, -1.1], 'shop', 'stand', 180);
  },
});

/** Lemonade, by the bucket, under a hat of its own. */
export const lemonade = piece({
  id: 'in_c103_2_lemonade',
  name: 'Lemonade stand',
  shelf: 'shop',
  zero: 'middle',
  params: { a: skin('sunflower'), b: skin('snow', 'And') },
  build(o, m) {
    m.part('birch', (t) => soft(t, -0.72, 0.72, 0, 0.82, -0.34, 0.34, 0.03, true), { gloss: 0.3 });
    m.part(
      o.a,
      (t) => {
        for (let i = 0; i < 4; i++) box(t, -0.66 + i * 0.36, -0.48 + i * 0.36, 0.06, 0.78, -0.352, -0.33);
      },
      flat,
    );
    m.part('snow', (t) => soft(t, -0.78, 0.78, 0.82, 0.89, -0.4, 0.4, 0.02), { gloss: 0.6 });
    m.toy(
      {
        name: 'lemonade',
        kind: 'once',
        secs: 4,
        sound: 'glug',
        says: [
          'Squeezed this morning. The lemons didn’t mind.',
          'Say when. You’re all saying “when”.',
          'It’s so cold it’s wearing sunglasses ironically.',
        ],
      },
      () => {
        m.part('lemon', (t) => drum(t, 0.1, 0.02, 1.02, 1.42, 0.245, 16, 0.03), shiny);
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0.1, 0, 0.02], rate: 0.2 }, () => {
          m.part(
            'cheese',
            (t) => {
              for (let i = 0; i < 6; i++) {
                const a = i * 1.05;
                ball(t, 0.1 + cos(a) * 0.17, 1.16 + (i % 3) * 0.11, 0.02 + sin(a) * 0.17, 0.085, 0.85, 8, 5);
              }
            },
            { gloss: 0.7 },
          );
        });
        m.part(
          'ice',
          (t) => lathe(t, [p(0.27, 0.97), p(0.28, 1.02), p(0.28, 1.55), p(0.2, 1.62)], 16, 0.1, 0.02),
          { clear: true, gloss: 1 },
        );
        m.part(
          'gold',
          (t) => {
            drum(t, 0.1, 0.02, 0.89, 1.0, 0.25, 14, 0.02);
            drum(t, 0.1, 0.02, 1.6, 1.68, 0.22, 14, 0.02);
            ball(t, 0.1, 1.73, 0.02, 0.05, 1, 8, 5);
            pipe(t, [v(0.1, 1.05, -0.24), v(0.1, 1.05, -0.36), v(0.1, 0.99, -0.37)], 0.03, 6);
          },
          shiny,
        );
        m.move({ k: 'ride', way: [0, -0.1, 0], every: 0.4, phase: 0 }, () =>
          m.part('lemon', (t) => pipe(t, [v(0.1, 1.0, -0.37), v(0.1, 0.94, -0.37)], 0.02, 5), shiny),
        );
      },
    );
    for (let i = 0; i < 4; i++)
      m.at({ at: [i === 0 ? 0.1 : -0.32 - (i % 2) * 0.2, 0.89, i === 0 ? -0.36 : -0.2 + i * 0.11] }, () => {
        m.part('lemon', (t) => lathe(t, [p(0, 0.01), p(0.045, 0.01), p(0.055, 0.12), p(0, 0.12)], 9), shiny);
        m.part('tomato', (t) => pipe(t, [v(0, 0.05, 0), v(0.05, 0.25, 0.02)], 0.012, 4), shiny);
      });
    m.at({ at: [-0.45, 0.45, 0.16] }, () => brolly(m, 0.95, 1.75, o.a, o.b, 8, 'birch'));
    m.place([0.2, 0, 0.75], 'serve', 'serve');
    m.place([0.15, 0, -0.85], 'eat', 'stand', 180);
  },
});

/** A raincoat. Reduced. */
export const raincoat = piece({
  id: 'in_c103_2_raincoat',
  name: 'One raincoat',
  shelf: 'shop',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('gunmetal') },
  build(o, m) {
    m.part(
      'chrome',
      (t) => {
        pipe(t, [v(-0.45, 0.03, 0), v(-0.45, 1.5, 0), v(0.45, 1.5, 0), v(0.45, 0.03, 0)], 0.022, 6);
        for (const s of [-1, 1]) pipe(t, [v(s * 0.45, 0.03, -0.22), v(s * 0.45, 0.03, 0.22)], 0.022, 6);
        pipe(t, bend([0, 1.36, 0], [0.09, 1.6, 0], [-0.02, 1.52, 0], 4), 0.012, 4);
      },
      shiny,
    );
    m.toy(
      {
        name: 'raincoat',
        kind: 'once',
        secs: 2.4,
        sound: 'swish',
        says: [
          'Reduced. Reduced again. Free with a bucket.',
          'We don’t talk about it. It was sent by mistake.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.5, 0], by: 0.12, every: 1.2 }, () => {
          m.part(
            o.skin,
            (t) => {
              lathe(t, [p(0.3, 0.42), p(0.2, 1.1), p(0.15, 1.3), p(0.06, 1.36)], 10);
              for (const s of [-1, 1])
                pipe(t, [v(s * 0.14, 1.26, 0), v(s * 0.27, 0.82, -0.03)], [0.08, 0.07], 7);
              ball(t, 0, 1.34, 0.08, 0.13, 0.8, 9, 5);
            },
            { gloss: 0.9 },
          );
          for (let i = 0; i < 4; i++)
            m.at({ at: [0.24 - i * 0.02, 0.86 - i * 0.12, -0.16 - i * 0.02], tip: -12 + i * 9 }, () =>
              tagOn(m, 0.17, 4 - i, i % 2 ? 'butter' : 'snow'),
            );
        }),
    );
  },
});

/** A castle somebody has taken a good deal of trouble over, and a bucket for the next one. */
export const castle = piece({
  id: 'in_c103_2_castle',
  name: 'Sandcastle',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.5, 2, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'waffle',
        (t) => {
          lathe(t, [p(0, 0.1), p(0.5, 0.09), p(0.82, 0.02), p(0.9, 0)].reverse(), 18);
          for (let i = 0; i < 4; i++)
            drum(
              t,
              cos(i * 1.57 + 0.78) * 0.42,
              sin(i * 1.57 + 0.78) * 0.42,
              0.06,
              0.42,
              0.16,
              10,
              0.02,
              0.13,
            );
          drum(t, 0, 0, 0.08, 0.62, 0.25, 12, 0.03, 0.2);
          for (let i = 0; i < 6; i++)
            drum(t, cos(i * 1.05) * 0.16, sin(i * 1.05) * 0.16, 0.6, 0.7, 0.05, 6, 0.01);
        },
        { gloss: 0.05 },
      );
      m.part(
        'cocoa',
        (t) =>
          board(t, [p(-0.07, 0.1), p(0.07, 0.1), p(0.07, 0.24), p(0, 0.31), p(-0.07, 0.24)], -0.262, 0.02),
        flat,
      );
      m.toy(
        {
          name: 'sandcastle',
          kind: 'once',
          secs: 2,
          sound: 'pop',
          says: ['The flag goes up when the king’s in.', 'Two bedrooms, sea views. One careful owner.'],
        },
        () => {
          m.part('birch', (t) => pipe(t, [v(0, 0.6, 0), v(0, 1.05, 0)], 0.012, 4));
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.5, every: 0.5 }, () =>
            m.part('tomato', (t) => board(t, [p(0, 0.86), p(0, 1.04), p(-0.26, 0.95)], -0.006, 0.012), flat),
          );
        },
      );
      m.at({ at: [0.98, 0, -0.42], tip: 0 }, () => {
        m.part(
          'pool',
          (t) => {
            lathe(t, [p(0, 0), p(0.12, 0), p(0.17, 0.26), p(0.15, 0.26), p(0.1, 0.03), p(0, 0.03)], 12);
            pipe(t, bend([-0.16, 0.25, 0], [0, 0.05, -0.3], [0.16, 0.25, 0], 5), 0.012, 4);
          },
          shiny,
        );
        m.part('tomato', (t) => pipe(t, [v(0.02, 0.1, 0), v(0.12, 0.44, 0.06)], [0.04, 0.02], 6), shiny);
      });
    });
  },
});

/** A pair of them on their own, for whatever hasn't got one yet. */
export const pair = piece({
  id: 'in_c103_2_shades',
  name: 'Sunglasses',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 0.4, 0.1, 2, 0.02), skin: skin('tomato') },
  build(o, m) {
    shades(m, o.s, o.skin);
  },
});

/** An inflatable flamingo, let off its string on Sundays. */
export const flamingo = piece({
  id: 'in_c103_2_flamingo',
  name: 'Inflatable flamingo',
  shelf: 'show',
  zero: 'ceiling',
  params: { low: size('Hangs down', 1, 0.3, 3, 0.1), s: size('How big', 1, 0.5, 1.6, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'flamingo',
        kind: 'once',
        secs: 2.4,
        sound: 'squeak',
        says: ['Ninety-eight per cent air. The rest is attitude.', 'Pffffft. It’s fine. It does that.'],
      },
      () =>
        m.move(
          { k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.6, every: 6 },
          () => {
            m.part(
              'iron',
              (t) => {
                for (const s of [-1, 1]) pipe(t, [v(0, 0.1, 0), v(0, -o.low, s * 0.42 * o.s)], 0.007, 3);
              },
              { casts: false },
            );
            m.at({ at: [0, -o.low, 0], scale: o.s }, () => {
              m.part(
                'flamingo',
                (t) => {
                  hoop(t, 0, 0, 0, 0.46, 0.17, 18, 9);
                  pipe(
                    t,
                    bend([0, 0.05, -0.5], [0, 0.95, -0.95], [0, 0.72, -0.42], 7),
                    [0.11, 0.1, 0.09, 0.085, 0.08, 0.08, 0.09],
                    8,
                  );
                  ball(t, 0, 0.72, -0.44, 0.14, 0.95, 10, 6);
                },
                { gloss: 0.9 },
              );
              m.part('snow', (t) => pipe(t, [v(0, 0.7, -0.52), v(0, 0.64, -0.66)], [0.075, 0.05], 7), shiny);
              m.part('ink', (t) => ball(t, 0, 0.6, -0.68, 0.052, 1, 8, 5), shiny);
              m.at({ at: [0, 0.77, -0.56] }, () => shades(m, 0.34, 'sunflower'));
              m.part(
                'icing',
                (t) => {
                  for (const s of [-1, 1])
                    for (let i = 0; i < 3; i++)
                      dome(t, s * 0.52, 0.02 + i * 0.05, 0.1 + i * 0.11, 0.12, 0.09, 8, 3);
                },
                { gloss: 0.8 },
              );
            });
          },
          false,
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C103-2',
  name: 'Rising-sun store',
  w: 10.6,
  d: 6.8,
  h: 3.8,
  floor: 'carpet',
  paper: 'half',
  paint: {
    floor: 'sand',
    floor2: 'sand',
    wall: 'lemon',
    wall2: 'lagoon',
    trim: 'snow',
    wood: 'birch',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'It’s always summer in here. We keep it in the back.',
    'Would you like that in the sun, or in a bag?',
    'Every purchase, a sunrise. Some people buy one pea.',
    'Cream on your ears, please. Everyone forgets their ears.',
    'If it rains, we shut the curtains.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.4, w: 1.7, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: -2.4, w: 2.8, h: 1.5, up: 0.8, bars: 'none' },
    { kind: 'window', wall: 'left', along: 1.5, w: 1.5, h: 1.7, up: 1.2, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_c103_2_sun', wall: ['back', 0], o: { r: 1.05, w: 6, h: 3.4 } },
    { p: 'in_till', at: [0, 0, 1.75], o: { w: 2.4, skin: 'teal', front: 'planks', top: 'snow' } },
    { p: 'in_c103_2_shades', at: [0.6, 1.2, 1.5], o: { s: 0.44, skin: 'flamingo' } },
    { p: 'in_c103_2_noses', wall: ['left', -1.4], o: { n: 5 } },
    { p: 'in_tree', at: [3.95, 0, 2.3], o: { kind: 'palm', h: 3, skin: 'teal' } },
    { p: 'in_c103_2_lemonade', at: [-3.0, 0, 1.2], deg: -24 },
    { p: 'in_tree', at: [-4.2, 0, 2.5], o: { kind: 'palm', h: 2.4, skin: 'tomato' } },
    { p: 'in_c103_2_deckchair', at: [1.35, 0, -1.0], deg: -38, o: { a: 'tomato', b: 'snow' } },
    { p: 'in_c103_2_deckchair', at: [2.55, 0, -0.5], deg: -10, o: { a: 'teal', b: 'butter' } },
    { p: 'in_pond', at: [-1.7, 0, -1.25], o: { w: 2.2, d: 1.5, who: 'seal', edge: 'tomato' } },
    { p: 'in_c103_2_castle', at: [-4.1, 0, -1.75], deg: 16, o: { s: 1.05 } },
    { p: 'in_c103_2_raincoat', at: [-4.75, 0, -0.1], deg: 70 },
    { p: 'in_c103_2_flamingo', at: [-2.6, 0, -0.2], deg: 30, o: { low: 0.8, s: 0.95 } },
    { p: 'in_giant', at: [3.1, 0, 1.2], o: { of: 'balls', s: 5, i: 1 } },
    { p: 'in_floor_lamp', at: [-2.6, 0, 2.7], o: { kind: 'globe', skin: 'sunflower' } },
    { p: 'in_pendant', at: [1.9, 0, 0.4], o: { kind: 'ball', drop: 0.5, skin: 'butter' } },
  ],
};
export default room;

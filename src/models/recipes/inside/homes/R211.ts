import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { around, bush, disc, eyes, flat, hammock, leaf, matt, satin, shiny } from './_tower';

/** The glass overhead: white ribs, arched over from the back, with a few panes left propped open. */
export const ribs = piece({
  id: 'in_r211_ribs',
  name: 'Glasshouse ribs',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 9, 3, 14, 0.1),
    d: size('Depth', 6, 2, 9, 0.1),
    n: count('Ribs', 6, 2, 12),
    skin: skin('snow'),
  },
  build(o, m) {
    // (From the top of the back wall, up and over, and it stops half way: so that one can see in.)
    const [Z, H] = [o.d / 2 - 0.05, m.high];
    const arc = (k: number): [number, number] => [
      Z - sin(k * 1.35) * o.d * 0.52,
      H - 0.15 + (1 - cos(k * 1.35)) * 0 + sin(k * 1.7) * 0.62,
    ];
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const x = -o.w / 2 + 0.05 + (i * (o.w - 0.1)) / (o.n - 1);
          pipe(
            t,
            Array.from({ length: 8 }, (_, k) => {
              const [z, y] = arc(k / 7);
              return v(x, y, z);
            }),
            0.04,
            5,
          );
        }
        for (const k of [0.36, 0.7, 1]) {
          const [z, y] = arc(k);
          pipe(t, [v(-o.w / 2, y, z), v(o.w / 2, y, z)], 0.03, 5);
        }
      },
      satin,
    );
    m.part(
      'ice',
      (t) => {
        for (let i = 0; i < o.n - 1; i++) {
          if (i % 3 === 1) continue;
          const [x0, x1] = [
            -o.w / 2 + 0.09 + (i * (o.w - 0.1)) / (o.n - 1),
            -o.w / 2 + 0.01 + ((i + 1) * (o.w - 0.1)) / (o.n - 1),
          ];
          const [[z0, y0], [z1, y1]] = [arc(0), arc(0.36)];
          facing(t, [v(x0, y0, z0), v(x1, y0, z0), v(x1, y1, z1), v(x0, y1, z1)], [0, 0, -1]);
        }
      },
      { clear: true, gloss: 1, casts: false },
    );
  },
});

/** A palm that has got as far as the glass and is thinking about it. */
export const palm = piece({
  id: 'in_r211_palm',
  name: 'Palm at the glass',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('How tall', 2.9, 1.5, 4, 0.1),
    lean: size('How far it leans', 0.3, -1, 1, 0.1),
    skin: skin('two', 'Tub'),
  },
  build(o, m) {
    const h = o.h;
    m.part(
      o.skin,
      (t) => lathe(t, [p(0, 0), p(0.27, 0), p(0.34, 0.42), p(0.36, 0.48), p(0.3, 0.48), p(0, 0.42)], 14),
      satin,
    );
    m.part('choc', (t) => disc(t, 0, 0.43, 0, 0.3, 12), matt);
    const way = bend([0, 0.4, 0], [0, h * 0.7, 0], [o.lean, h, -0.05], 9);
    m.part(
      'crust',
      (t) => {
        pipe(
          t,
          way,
          way.map((_, i) => 0.11 - i * 0.004),
          8,
        );
      },
      matt,
    );
    m.part(
      'crust-',
      (t) =>
        way
          .slice(1, -1)
          .forEach(([x, y, z], i) => drum(t, x, z, y - 0.03, y + 0.03, 0.122 - i * 0.004, 8, 0.02)),
      matt,
    );
    m.move(
      { k: 'swing', axis: [0, 0, 1], at: [o.lean, h, 0], by: 0.03, every: 5 },
      () => {
        for (const q of [0, 1])
          m.part(
            q ? 'leaf+' : 'leaf',
            (t) =>
              around(
                4,
                (c, s, i) => {
                  const L = 1.0 + (i % 2) * 0.12;
                  leaf(
                    t,
                    bend(
                      [o.lean, h, -0.05],
                      [o.lean + c * L * 0.55, h + 0.5 - q * 0.12, -0.05 + s * L * 0.55],
                      [o.lean + c * L, h - 0.18 - q * 0.05, -0.05 + s * L],
                      7,
                    ),
                    0.36,
                    [-s, 0, c],
                    0.35,
                  );
                },
                q * 0.785 + 0.35,
              ),
            matt,
          );
        m.part(
          'choc',
          (t) => {
            for (const a of [0.3, 2.2, 4.4])
              ball(t, o.lean + cos(a) * 0.13, h - 0.1, -0.05 + sin(a) * 0.13, 0.085, 1.1, 8, 5);
          },
          satin,
        );
      },
      false,
    );
  },
});

/** Between the palms: a hammock, that swings by itself after lunch. */
export const sling = piece({
  id: 'in_r211_hammock',
  name: 'Hammock',
  shelf: 'beds',
  zero: 'middle',
  solid: 'none',
  params: {
    l: size('How long', 2.8, 2, 4, 0.1),
    h: size('How high', 1.25, 0.8, 2, 0.05),
    a: skin('two', 'Stripe'),
    b: skin('snow', 'Other stripe'),
  },
  build(o, m) {
    m.toy(
      {
        name: 'hammock',
        sound: 'creak',
        says: ['Watering the tomatoes. Lying down.', 'One foot out: that’s the brake.'],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, o.h, 0], by: 0.2, every: 2.4 }, () => {
          hammock(m, o.l, o.h, o.a, o.b);
          m.part(
            'three',
            (t) => soft(t, o.l * 0.18, o.l * 0.34, o.h - 0.5, o.h - 0.36, -0.24, 0.24, 0.05),
            matt,
          );
        }),
    );
    m.place([0, o.h - 0.68, 0], 'rest', 'lie', 90);
  },
});

/** A tortoise on patrol. He is on his third lap since spring. */
export const tortoise = piece({
  id: 'in_r211_tortoise',
  name: 'Tortoise on patrol',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { l: size('How far he goes', 2.4, 0.5, 5, 0.1), skin: skin('leaf', 'Shell') },
  build(o, m) {
    m.toy(
      {
        name: 'tortoise',
        on: true,
        sound: 'thump',
        says: [
          'Halt! Who goes there? …Take your time.',
          'Third lap since spring.',
          'All quiet by the tomatoes.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [-o.l, 0, 0], every: 60 }, () =>
          m.at({ at: [o.l / 2, 0, 0], deg: 90, scale: 1.55 }, () => {
            m.part(
              'sage',
              (t) => {
                pipe(t, [v(0, 0.13, -0.18), v(0, 0.17, -0.3), v(0, 0.22, -0.36)], [0.05, 0.05, 0.055], 8);
                ball(t, 0, 0.235, -0.38, 0.068, 0.95, 10, 6);
                pipe(t, [v(0, 0.09, 0.2), v(0, 0.06, 0.3)], [0.03, 0.008], 5);
              },
              matt,
            );
            eyes(m, 0.034, 0.255, -0.425, 0.016);
            for (const [x, z, ph] of [
              [-0.15, -0.13, 0],
              [0.15, -0.13, 0.5],
              [-0.15, 0.13, 0.5],
              [0.15, 0.13, 0],
            ] as const)
              m.move({ k: 'swing', axis: [1, 0, 0], at: [x, 0.12, z], by: 0.4, every: 2.6, phase: ph }, () =>
                m.part('sage', (t) => pipe(t, [v(x, 0.12, z), v(x * 1.1, 0.02, z)], [0.055, 0.05], 7), matt),
              );
            m.part(
              o.skin,
              (t) => {
                lathe(t, [p(0.24, 0.1), p(0.24, 0.15), p(0.19, 0.27), p(0.1, 0.34), p(0, 0.36)], 12);
              },
              satin,
            );
            m.part(
              'butter',
              (t) => {
                lathe(t, [p(0.0, 0.07), p(0.22, 0.08), p(0.255, 0.11), p(0.24, 0.14)], 12);
              },
              matt,
            );
            m.part(
              `${o.skin}-`,
              (t) => {
                around(6, (c, s) => ball(t, c * 0.14, 0.27, s * 0.14, 0.055, 0.6, 7, 4));
                ball(t, 0, 0.335, 0, 0.065, 0.55, 8, 4);
              },
              satin,
            );
            // His helmet, his lantern: he takes it seriously.
            m.part(
              'navy',
              (t) => {
                drum(t, 0, -0.375, 0.29, 0.34, 0.052, 10, 0.02);
                drum(t, 0, -0.39, 0.285, 0.297, 0.075, 10, 0.004);
              },
              satin,
            );
            m.part(
              'brass',
              (t) => {
                ball(t, 0, 0.32, -0.43, 0.014, 1, 6, 4);
              },
              shiny,
            );
          }),
        ),
    );
  },
});

/** Tomatoes in a row, each with a face, since each has a name. */
export const tomatoes = piece({
  id: 'in_r211_tomatoes',
  name: 'Tomatoes with names',
  shelf: 'show',
  zero: 'back',
  params: { n: count('Plants', 3, 1, 5), skin: skin('three', 'Trough') },
  build(o, m) {
    const w = o.n * 0.62;
    m.part(o.skin, (t) => soft(t, -w / 2, w / 2, 0.05, 0.42, -0.5, -0.06, 0.04), satin);
    m.part('choc', (t) => soft(t, -w / 2 + 0.05, w / 2 - 0.05, 0.38, 0.44, -0.45, -0.11, 0.02), matt);
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1])
          soft(t, s * (w / 2 - 0.12) - 0.05, s * (w / 2 - 0.12) + 0.05, 0, 0.06, -0.45, -0.1, 0.01);
      },
      matt,
    );
    const H = 1.55;
    m.part(
      'larch',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const x = w / 2 - 0.31 - i * 0.62;
          pipe(t, [v(x, 0.4, -0.24), v(x, H + 0.1, -0.24)], 0.016, 5);
        }
      },
      matt,
    );
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const x = w / 2 - 0.31 - i * 0.62;
          pipe(t, [v(x, 0.4, -0.27), v(x + 0.03, 0.9, -0.29), v(x, H, -0.27)], 0.02, 5);
          for (let k = 0; k < 7; k++) {
            const a = k * 2.4 + i;
            const y = 0.6 + k * 0.145;
            leaf(
              t,
              [
                v(x, y, -0.27),
                v(x + cos(a) * 0.17, y + 0.07, -0.3 - Math.abs(sin(a)) * 0.09),
                v(x + cos(a) * 0.29, y - 0.03, -0.33 - Math.abs(sin(a)) * 0.13),
              ],
              0.17,
              [0, 1, 0.4],
            );
          }
        }
      },
      matt,
    );
    m.toy(
      {
        name: 'tomatoes',
        kind: 'once',
        secs: 2,
        sound: 'squeak',
        says: [
          'This is Susan. This is Little Susan.',
          'You can’t eat Gerald. We’ve talked about Gerald.',
          'Named in spring. It was a mistake: now it’s toast for supper.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = w / 2 - 0.31 - i * 0.62;
          for (const [dx, y, r, k] of [
            [0.13, 0.76, 0.1, 0],
            [-0.14, 0.98, 0.115, 1],
            [0.1, 1.22, 0.09, 2],
          ] as const) {
            const [cx, cz] = [x + dx, -0.44];
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: [cx, y + r, cz], by: 0.25, every: 0.45, phase: (i + k) / 4 },
              () => {
                m.part(
                  k === 1 && i === 1 ? 'sunflower' : 'tomato',
                  (t) => ball(t, cx, y, cz, r, 0.92, 11, 7),
                  shiny,
                );
                m.part(
                  'leaf-',
                  (t) =>
                    around(5, (c, s) =>
                      pipe(
                        t,
                        [v(cx, y + r * 0.9, cz), v(cx + c * r * 0.6, y + r * 0.86, cz + s * r * 0.6)],
                        [0.016, 0.004],
                        4,
                      ),
                    ),
                  matt,
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1])
                      ball(t, cx + s * r * 0.33, y + r * 0.18, cz - r * 0.92, 0.012, 1, 6, 3);
                    pipe(
                      t,
                      bend(
                        [cx + r * 0.3, y - r * 0.16, cz - r * 0.92],
                        [cx, y - r * 0.46, cz - r * 0.95],
                        [cx - r * 0.3, y - r * 0.16, cz - r * 0.92],
                        4,
                      ),
                      0.006,
                      4,
                    );
                  },
                  shiny,
                );
              },
            );
          }
        }
      },
    );
  },
});

/** The thermometer everyone taps on the way past. It goes up a bit, to be polite. */
export const thermo = piece({
  id: 'in_r211_thermo',
  name: 'Giant thermometer',
  shelf: 'walls',
  zero: 'wall',
  params: { h: size('How tall', 1.9, 0.8, 3, 0.1) },
  build(o, m) {
    const h = o.h;
    m.part(
      'snow',
      (t) => {
        soft(t, -0.24, 0.24, -h / 2, h / 2, -0.06, 0, 0.05);
      },
      satin,
    );
    m.part(
      'larch',
      (t) => {
        soft(t, -0.28, 0.28, -h / 2 - 0.04, h / 2 + 0.04, -0.035, 0, 0.05);
      },
      { gloss: 0.4 },
    );
    m.part(
      'navy',
      (t) => {
        for (let i = 0; i < 9; i++)
          soft(
            t,
            i % 2 ? -0.19 : -0.21,
            -0.09,
            -h * 0.26 + i * h * 0.082 - 0.007,
            -h * 0.26 + i * h * 0.082 + 0.007,
            -0.066,
            -0.05,
            0.002,
          );
      },
      flat,
    );
    // A snowflake below, a sun above, and in between people.
    m.part(
      'sky',
      (t) => {
        for (let i = 0; i < 3; i++) {
          const a = i * 1.0472;
          pipe(
            t,
            [
              v(0.15 + cos(a) * 0.06, -h * 0.24 + sin(a) * 0.06, -0.065),
              v(0.15 - cos(a) * 0.06, -h * 0.24 - sin(a) * 0.06, -0.065),
            ],
            0.009,
            4,
          );
        }
      },
      flat,
    );
    m.part(
      'sunflower',
      (t) => {
        pipe(t, [v(0.15, h * 0.34, -0.055), v(0.15, h * 0.34, -0.07)], 0.045, 10);
        around(8, (c, s) =>
          pipe(
            t,
            [
              v(0.15 + c * 0.055, h * 0.34 + s * 0.055, -0.064),
              v(0.15 + c * 0.085, h * 0.34 + s * 0.085, -0.064),
            ],
            0.007,
            4,
          ),
        );
      },
      flat,
    );
    m.part('ice', (t) => pipe(t, [v(0, -h * 0.3, -0.09), v(0, h * 0.42, -0.09)], 0.05, 9), {
      clear: true,
      gloss: 1,
    });
    m.part(
      'tomato',
      (t) => {
        ball(t, 0, -h * 0.36, -0.1, 0.12, 1, 14, 9);
        pipe(t, [v(0, -h * 0.3, -0.09), v(0, h * 0.08, -0.09)], 0.032, 8);
      },
      shiny,
    );
    m.toy(
      {
        name: 'thermometer',
        kind: 'once',
        secs: 2.6,
        sound: 'tap',
        says: [
          'Tap, tap. Yes: warm.',
          'It was warm yesterday, too. Everyone checks.',
          '24 degrees, and two for being nice.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, h * 0.26, 0] }, () =>
          m.part('tomato', (t) => pipe(t, [v(0, -h * 0.2, -0.09), v(0, h * 0.09, -0.09)], 0.033, 8), shiny),
        ),
    );
  },
});

/** Flowers as lamps: three great white bells, on one long stalk. */
export const bells = piece({
  id: 'in_r211_lamp',
  name: 'Bellflower lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How tall', 2, 1, 3, 0.1), skin: skin('bulb', 'Light') },
  build(o, m) {
    const h = o.h;
    m.part(
      'terracotta',
      (t) => lathe(t, [p(0, 0), p(0.17, 0), p(0.23, 0.26), p(0.25, 0.31), p(0.2, 0.31), p(0, 0.26)], 12),
      matt,
    );
    m.part(
      'leaf-',
      (t) =>
        pipe(t, bend([0, 0.25, 0], [0.05, h * 1.15, 0.1], [0, h * 0.98, -0.5], 9), [0.035, 0.03, 0.022], 6),
      matt,
    );
    m.part(
      'leaf',
      (t) => {
        for (const s of [-1, 1])
          leaf(t, bend([0, 0.28, 0], [s * 0.2, 0.8, 0], [s * 0.48, 0.66, -0.08], 6), 0.22, [0, 0.3, 1]);
      },
      matt,
    );
    m.toy(
      {
        name: 'bellflower',
        sound: 'chime',
        dusk: true,
        says: ['Ding. That’s sunset.', 'They open at eight. You can hear it if you’re small.'],
      },
      () => {
        const heads: V3[] = [
          [0, h * 0.98 - 0.12, -0.5],
          [0.12, h * 0.98 - 0.1, -0.24],
          [-0.12, h * 0.98 - 0.02, -0.02],
        ];
        heads.forEach(([x, y, z], i) => {
          m.part('leaf-', (t) => pipe(t, [v(x * 0.2, y + 0.18, z), v(x, y + 0.06, z)], 0.012, 4), matt);
          m.part(
            o.skin,
            (t) =>
              lathe(
                t,
                [p(0, 0.06), p(0.06, 0.05), p(0.1, -0.03), p(0.115, -0.12), p(0.17, -0.2)].map(([a, b]) =>
                  p(a * (1.15 - i * 0.12), b + y),
                ),
                12,
                x,
                z,
              ),
            { glow: 0.85, casts: false },
          );
        });
        m.lamp([0, h * 0.98 - 0.4, -0.5], o.skin, 1.15, 4.8);
      },
    );
  },
});

/** Beds of green all along the glass. */
export const border = piece({
  id: 'in_r211_border',
  name: 'Bed of plants',
  shelf: 'show',
  zero: 'back',
  params: {
    w: size('Width', 2.2, 0.6, 6, 0.1),
    h: size('How high', 0.75, 0.3, 1.6, 0.05),
    seed: count('Which', 1, 0, 9),
    c: skin('icing', 'Flowers'),
  },
  build(o, m) {
    const w = o.w / 2;
    m.part('stone', (t) => soft(t, -w, w, 0, 0.22, -0.55, -0.02, 0.04), matt);
    const n = Math.round(o.w / 0.36);
    for (const q of [0, 1, 2])
      m.part(
        ['leaf', 'leaf-', 'lettuce'][q]!,
        (t) => {
          for (let i = q; i < n; i += 3) {
            const x = -w + 0.2 + (i * (o.w - 0.4)) / Math.max(1, n - 1);
            const k = 0.65 + (0.35 * ((i * 5 + o.seed) % 4)) / 3;
            if (q === 2)
              around(
                6,
                (c, s, j) =>
                  leaf(
                    t,
                    bend(
                      [x, 0.2, -0.28],
                      [x + c * 0.14, 0.2 + o.h * k * 0.9, -0.28 + s * 0.08],
                      [x + c * 0.36, 0.2 + o.h * k * (0.5 + 0.1 * (j % 2)), -0.28 + s * 0.2],
                      5,
                    ),
                    0.11,
                    [-s, 0, c],
                  ),
                i,
              );
            else bush(t, x, 0.2, -0.28, 0.42, o.h * k, 0.36, 4, i + o.seed);
          }
        },
        matt,
      );
    m.part(
      o.c,
      (t) => {
        for (let i = 0; i < n * 2; i++) {
          const x = -w + 0.15 + ((i * 0.618) % 1) * (o.w - 0.3);
          ball(t, x, 0.28 + o.h * (0.4 + 0.45 * ((i * 0.37) % 1)), -0.47 - 0.05 * (i % 2), 0.05, 1, 6, 4);
        }
      },
      matt,
    );
  },
});

/** What is watered here is watered from a can with a face like a swan's. */
export function wetStones(m: RoomMaker, way: readonly [number, number][]): void {
  m.part(
    'mist',
    (t) => way.forEach(([x, z], i) => disc(t, x, 0.012, z, 0.27 + 0.05 * (i % 3), 9, 0.82)),
    flat,
  );
}
export const path = piece({
  id: 'in_r211_path',
  name: 'Stepping stones',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { n: count('Stones', 7, 2, 16), l: size('How long', 4.6, 1, 9, 0.1) },
  build(o, m) {
    wetStones(
      m,
      Array.from({ length: o.n }, (_, i): [number, number] => [
        -o.l / 2 + (i * o.l) / (o.n - 1),
        0.16 * sin(i * 1.7),
      ]),
    );
  },
});

/** Greenhouse on top: warm all year, and everything in it has been introduced. */
const room: RoomRecipe = {
  v: 1,
  id: 'R211',
  also: ['R222-3'],
  name: 'Greenhouse on top',
  w: 9.4,
  d: 6.4,
  h: 3.3,
  floor: 'stone',
  paper: 'plain',
  paint: {
    wall: 'mintice',
    floor: 'sage',
    floor2: 'mist',
    trim: 'snow',
    wood: 'larch',
    one: 'coral',
    two: 'coral',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.9, w: 1.2, h: 2.3, top: 'arch', c: 'leaf' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.7, h: 1.3 },
    ...[-1.8, 0, 1.8, 3.6].map((along) => ({
      kind: 'window' as const,
      wall: 'back' as const,
      along,
      w: 1.62,
      h: 2.4,
      up: 0.65,
      top: 'arch' as const,
      bars: 'grid' as const,
    })),
    ...[-1.7, 0.1, 1.9].map((along) => ({
      kind: 'window' as const,
      wall: 'left' as const,
      along,
      w: 1.55,
      h: 2.1,
      up: 0.95,
      top: 'arch' as const,
      bars: 'grid' as const,
    })),
  ],
  pieces: [
    { p: 'in_r211_ribs', at: [0, 0, 0], o: { w: 9.4, d: 6.4, n: 6 } },
    { p: 'in_r211_palm', at: [1.75, 0, 2.1], o: { h: 2.7, lean: 0.35, skin: 'coral' } },
    { p: 'in_r211_palm', at: [-1.55, 0, 2.1], o: { h: 2.95, lean: -0.3, skin: 'sunflower' } },
    { p: 'in_r211_hammock', at: [0.1, 0, 2.05], o: { l: 3.2, h: 1.45, a: 'coral' } },
    { p: 'in_r211_border', wall: ['back', 3.75], o: { w: 1.7, h: 0.95, c: 'icing' } },
    { p: 'in_r211_border', wall: ['back', -0.1], o: { w: 2.3, h: 0.4, seed: 3, c: 'sunflower' } },
    {
      p: 'in_bed',
      wall: ['back', -3.2],
      o: { w: 1.6, l: 1.9, quilt: 'leaf', pattern: 'dots', head: 'round', skin: 'larch' },
    },
    { p: 'in_r211_tomatoes', wall: ['left', 0.45], o: { n: 2 } },
    { p: 'in_counter', wall: ['left', -1.35], o: { w: 1.8, skin: 'coral', has: 'both' } },
    { p: 'in_r211_path', at: [-0.9, 0, 0.3], o: { l: 4.6, n: 8 } },
    { p: 'in_r211_tortoise', at: [-0.8, 0, 0.3], o: { l: 3.2 } },
    { p: 'in_r211_thermo', wall: ['back', 3.65, 2.05], o: { h: 2.1 } },
    { p: 'in_r211_lamp', at: [-2.25, 0, 2.2], deg: 20, o: { h: 2 } },
    { p: 'in_r211_lamp', at: [2.05, 0, 0.95], deg: 40, o: { h: 1.6 } },
    { nook: 'table', at: [2.3, 0, -1.65] },
    { p: 'in_pendant', at: [2.3, 0, -1.65], o: { kind: 'cone', drop: 1.5, skin: 'one', power: 1.1 } },
    { nook: 'bed', wall: ['right', -0.35] },
    { nook: 'fond', at: [-1.4, 0, -1.45], deg: 12 },
    { nook: 'pet', at: [0.2, 0, -1.5], deg: -15 },
    { p: 'in_doormat', at: [0.9, 0, -2.8] },
  ],
};
export default room;

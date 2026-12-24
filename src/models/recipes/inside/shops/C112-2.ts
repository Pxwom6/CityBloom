import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  box,
  cos,
  drum,
  facing,
  hoop,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { flat, patch, shiny, TAU } from './_highstreet';

/** The archway office: the people who drew the street, at every scale but the right one. */

/** A house off the model: a box and a roof, eighteen triangles, with somebody's whole life in it. */
function house(
  m: RoomMaker,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  c: string,
  r: string,
  y = 0,
): void {
  m.part(c, (t) => box(t, x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, ['y-']), {
    gloss: 0.2,
    crease: 0,
  });
  m.part(
    r,
    (t) => {
      const e = 0.012;
      const [x0, x1, z0, z1] = [x - w / 2 - e, x + w / 2 + e, z - d / 2 - e, z + d / 2 + e];
      const top = y + h + d * 0.45;
      facing(t, [v(x0, y + h, z0), v(x1, y + h, z0), v(x1, top, z), v(x0, top, z)], [0, 1, -1]);
      facing(t, [v(x0, y + h, z1), v(x1, y + h, z1), v(x1, top, z), v(x0, top, z)], [0, 1, 1]);
      for (const s of [-1, 1])
        facing(
          t,
          [v(s < 0 ? x0 : x1, y + h, z0), v(s < 0 ? x0 : x1, y + h, z1), v(s < 0 ? x0 : x1, top, z)],
          [s, 0, 0],
        );
    },
    { gloss: 0.1, crease: 0 },
  );
}

/** The whole town on a table, this office and all. */
export const model = piece({
  id: 'in_c112_2_model',
  name: 'Model of the town',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 1.5, 0.8, 2.6, 0.05), skin: skin('navy') },
  build(o, m) {
    const { r } = o;
    const y = 0.82;
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, 0.1, r * 0.5, 22, 0.02);
        drum(t, 0, 0, 0.1, 0.7, r * 0.28, 18, 0);
        drum(t, 0, 0, 0.7, y, r, 34, 0.03);
      },
      { gloss: 0.5 },
    );
    m.part('gold', (t) => hoop(t, 0, y - 0.02, 0, r, 0.03, 34, 5), shiny);
    m.part('lettuce', (t) => drum(t, 0, 0, y, y + 0.012, r * 0.95, 32, 0), flat);
    m.part(
      'pool',
      (t) =>
        patch(
          t,
          [
            p(-r * 0.9, r * 0.28),
            p(-r * 0.5, r * 0.2),
            p(-r * 0.1, r * 0.36),
            p(r * 0.35, r * 0.62),
            p(r * 0.5, r * 0.8),
            p(r * 0.3, r * 0.88),
            p(-r * 0.15, r * 0.6),
            p(-r * 0.5, r * 0.42),
            p(-r * 0.86, r * 0.42),
          ],
          y + 0.016,
        ),
      { gloss: 1 },
    );
    m.part(
      'mist',
      (t) => {
        const line = (x0: number, z0: number, x1: number, z1: number) => {
          const [dx, dz] = [x1 - x0, z1 - z0];
          const l = Math.sqrt(dx * dx + dz * dz);
          const [nx, nz] = [(-dz / l) * 0.045, (dx / l) * 0.045];
          patch(
            t,
            [p(x0 + nx, z0 + nz), p(x1 + nx, z1 + nz), p(x1 - nx, z1 - nz), p(x0 - nx, z0 - nz)],
            y + 0.019,
          );
        };
        line(-r * 0.92, -r * 0.1, r * 0.92, -r * 0.1);
        line(-r * 0.05, -r * 0.92, -r * 0.05, r * 0.9);
        line(r * 0.45, -r * 0.8, r * 0.45, r * 0.5);
      },
      flat,
    );
    const cs = ['snow', 'butter', 'blush', 'periwinkle', 'mint', 'peach', 'lilac'];
    const rs = ['tomato', 'slate', 'brick', 'teal', 'terracotta', 'plum'];

    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 6; k++) {
        const [x, z] = [(-0.78 + i * 0.29) * r, (-0.74 + k * 0.26) * r];
        if (x * x + z * z > r * r * 0.74) continue;
        if (k === 2 || (k >= 4 && i < 5) || (i === 3 && k < 5 && k !== 1)) continue;

        const tall = 0.1 + ((i * 5 + k * 7) % 5) * 0.04 + (i === 2 || i === 4 ? 0.1 : 0);
        house(m, x, z, r * 0.15, r * 0.12, tall, cs[(i * 2 + k) % 7]!, rs[(i + k * 5) % 6]!, y + 0.012);
      }

    // Trees by the river.
    m.part(
      'leaf',
      (t) => {
        for (const [a, b] of [
          [-0.6, 0.6],
          [-0.4, 0.7],
          [-0.2, 0.78],
          [-0.72, 0.5],
          [0.62, 0.55],
          [0.7, 0.42],
          [-0.3, 0.05],
          [0.2, 0.42],
        ] as const)
          ball(t, a * r, y + 0.07, b * r, 0.065, 1, 7, 4);
      },
      { gloss: 0.1 },
    );
    // This very office, arch and all, a shade larger than life. They couldn't help themselves.
    m.toy(
      {
        name: 'model town',
        on: true,
        dusk: true,
        sound: 'chime',
        says: [
          'That’s us, there. The one with the light on.',
          'In our window there’s a model. In its window… mind your head.',
          'It’s all to scale, except us. We came out big.',
        ],
      },
      () => {
        const [x, z] = [r * 0.17, -r * 0.34];
        m.part(
          'periwinkle',
          (t) => {
            for (const s of [-1, 1])
              box(t, x + s * 0.13 - 0.06, x + s * 0.13 + 0.06, y, y + 0.42, z - 0.09, z + 0.09, ['y-']);
            box(t, x - 0.19, x + 0.19, y + 0.26, y + 0.42, z - 0.09, z + 0.09);
          },
          { gloss: 0.3, crease: 0 },
        );
        m.part('verdigris', (t) => box(t, x - 0.21, x + 0.21, y + 0.42, y + 0.47, z - 0.11, z + 0.11), {
          gloss: 0.6,
        });
        m.move({ k: 'flicker', at: [x, y + 0.34, z], by: 0.06, rate: 1 }, () =>
          m.part(
            'neonyellow',
            (t) => {
              for (const s of [-1, 0, 1])
                box(t, x + s * 0.11 - 0.03, x + s * 0.11 + 0.03, y + 0.31, y + 0.38, z - 0.096, z - 0.088);
            },
            { glow: 1.6 },
          ),
        );
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 1 }, () =>
          m.part(
            'tomato',
            (t) => {
              board(t, [p(x, y + 0.54), p(x + 0.08, y + 0.66), p(x - 0.08, y + 0.66)], z - 0.03, 0.06);
              box(t, x - 0.03, x + 0.03, y + 0.65, y + 0.78, z - 0.03, z + 0.03);
            },
            { gloss: 0.6 },
          ),
        );
        m.lamp([x, y + 0.5, z - 0.3], 'neonyellow', 0.9, 2);
      },
    );
    // The number four, on its way round.
    m.toy(
      {
        name: 'little train',
        on: true,
        sound: 'toot',
        says: ['It runs to time. We drew the time as well.', 'It stops here for tea.'],
      },
      () => {
        m.part('walnut', (t) => hoop(t, 0, y + 0.02, 0, r * 0.88, 0.012, 34, 4), flat);
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.09 }, () => {
          ['tomato', 'sunflower', 'teal', 'plum'].forEach((c, i) =>
            m.at({ deg: i * 9.5 }, () =>
              m.part(
                c,
                (t) => {
                  soft(t, r * 0.88 - 0.045, r * 0.88 + 0.045, y + 0.035, y + 0.12, -0.08, 0.08, 0.02);
                  if (i === 3) drum(t, r * 0.88, -0.04, y + 0.12, y + 0.18, 0.02, 7, 0);
                },
                shiny,
              ),
            ),
          );
        });
      },
    );
    m.solidRound(0, 0, r, y);
    m.place([-0.5, 0, -r - 0.5], 'watch', 'stand', 160);
    m.place([-r * 0.75, 0, r * 0.98], 'work', 'work', -36);
  },
});

/** The carpet is the plan of the room. The room is a little behind it. */
export const plan = piece({
  id: 'in_c112_2_plan',
  name: 'Plan of this room, as a carpet',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 5.4, 2, 9, 0.1), d: size('Depth', 2.8, 1, 6, 0.1), skin: skin('denim') },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    m.part(o.skin, (t) => box(t, -x, x, 0.004, 0.014, -z, z, ['y-']), { gloss: 0.05 });
    m.part(
      'chalk',
      (t) => {
        const y = 0.022;
        const l = (...q: [number, number][]) =>
          pipe(
            t,
            q.map(([a, b]) => v(a * x, y, b * z)),
            0.016,
            4,
          );
        l([-0.9, -0.82], [-0.35, -0.82]);
        l([0.05, -0.82], [0.9, -0.82], [0.9, 0.82], [-0.9, 0.82], [-0.9, -0.82]);
        const c = (a: number, b: number, r: number, n = 18) => {
          const q = Array.from({ length: n + 1 }, (_, i) =>
            v(a * x + cos((i / n) * TAU) * r, y, b * z + sin((i / n) * TAU) * r),
          );
          pipe(t, q, 0.014, 4);
        };
        // The door's swing, the table, the chairs (all three), and measurements down the side.
        pipe(
          t,
          Array.from({ length: 8 }, (_, i) =>
            v(-0.35 * x + cos((i / 7) * 1.57) * 0.4 * x, y, -0.82 * z + sin((i / 7) * 1.57) * 0.5 * z),
          ),
          0.01,
          4,
        );
        c(0, 0.12, z * 0.42, 22);
        for (const [a, b, s] of [
          [-0.62, 0.1, 0.34],
          [-0.72, -0.4, 0.16],
          [-0.84, -0.6, 0.08],
        ] as const)
          l(
            [a - s / 2, b - s * 0.6],
            [a + s / 2, b - s * 0.6],
            [a + s / 2, b + s * 0.6],
            [a - s / 2, b + s * 0.6],
            [a - s / 2, b - s * 0.6],
          );
        l([-0.96, -0.82], [-0.96, 0.82]);
        l([-0.985, -0.82], [-0.935, -0.82]);
        l([-0.985, 0.82], [-0.935, 0.82]);
        for (let i = 0; i < 3; i++) l([0.5, 0.3 + i * 0.16], [0.78, 0.3 + i * 0.16]);
      },
      flat,
    );
    m.part(
      'tomato',
      (t) => {
        const q = Array.from({ length: 15 }, (_, i) =>
          v(0.62 * x + cos((i / 14) * TAU) * 0.22, 0.024, -0.35 * z + sin((i / 14) * TAU) * 0.18),
        );
        pipe(t, q, 0.02, 4);
      },
      flat,
    );
  },
});

/** Compasses for a big circle. Mind your feet. */
export const compasses = piece({
  id: 'in_c112_2_compasses',
  name: 'Standing compasses',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.7, 1.4, 4, 0.1), r: size('Its circle', 0.75, 0.4, 1.4, 0.05) },
  build(o, m) {
    const { h, r } = o;
    m.part('snow', (t) => drum(t, 0, 0, 0, 0.03, r + 0.14, 26, 0), { gloss: 0.1 });
    m.part('tomato', (t) => hoop(t, 0, 0.032, 0, r, 0.014, 30, 4), flat);
    m.toy(
      {
        name: 'compasses',
        kind: 'once',
        secs: 4,
        sound: 'scratch',
        says: [
          'That’s the roundabout done.',
          'A perfect circle. We’ve no idea what for.',
          'Round again. It’s how we do most things.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () => {
          m.part(
            'chrome',
            (t) => {
              pipe(
                t,
                [v(0, 0.02, 0), v(r * 0.04, 0.2, 0), v(r * 0.44, h - 0.3, 0)],
                [0.006, 0.035, 0.055],
                7,
              );
              pipe(t, [v(r * 0.92, 0.75, 0), v(r * 0.56, h - 0.3, 0)], [0.04, 0.055], 7);
            },
            shiny,
          );
          m.part(
            'gold',
            (t) => {
              ball(t, r * 0.5, h - 0.24, 0, 0.15, 1, 12, 8);
              drum(t, r * 0.5, 0, h - 0.14, h + 0.06, 0.04, 9, 0.01);
              soft(t, r * 0.82, r * 1.04, 0.64, 0.78, -0.07, 0.07, 0.02);
            },
            shiny,
          );
          m.part('sunflower', (t) => pipe(t, [v(r * 0.88, 1.15, 0), v(r * 0.985, 0.18, 0)], 0.06, 6), {
            gloss: 0.5,
            crease: 10,
          });
          m.part('birch', (t) => pipe(t, [v(r * 0.985, 0.18, 0), v(r, 0.07, 0)], [0.058, 0.02], 6));
          m.part('tomato', (t) => pipe(t, [v(r, 0.075, 0), v(r, 0.032, 0)], [0.022, 0.006], 5));
        }),
    );
  },
});

/** The same chair three times: what was drawn, what was meant, and what turned up. */
export const chairs = piece({
  id: 'in_c112_2_chairs',
  name: 'One chair at three scales',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('sunflower') },
  build(o, m) {
    const chair = () => {
      m.part(
        o.skin,
        (t) => {
          soft(t, -0.24, 0.24, 0.42, 0.48, -0.24, 0.24, 0.02);
          for (const x of [-0.2, 0.2])
            for (const z of [-0.2, 0.2])
              pipe(t, [v(x, 0.43, z), v(x * 1.08, 0, z * 1.08)], [0.034, 0.026], 6);
          const top = Array.from({ length: 9 }, (_, i) =>
            v(cos((i / 8) * 3.14159) * 0.22, 0.76 + sin((i / 8) * 3.14159) * 0.22, 0.23),
          );
          pipe(t, [v(0.22, 0.46, 0.2), ...top, v(-0.22, 0.46, 0.2)], 0.032, 6);
          for (const x of [-0.08, 0.08]) pipe(t, [v(x, 0.46, 0.2), v(x, 0.95, 0.23)], 0.02, 5);
        },
        { gloss: 0.7 },
      );
    };
    m.toy(
      {
        name: 'biggest chair',
        kind: 'once',
        secs: 1.6,
        sound: 'creak',
        says: [
          'He read centimetres as inches. She read inches as feet.',
          'It’s the same chair. It’s been to three meetings.',
          'You can sit on that one. You can sit under that one.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, -0.55], by: 0.05, every: 0.8 }, () =>
          m.at({ at: [0.55, 0, 0.2], deg: 14, scale: 2.5 }, chair),
        ),
    );
    m.at({ at: [-0.55, 0, -0.5], deg: -12 }, chair);
    m.at({ at: [-1.1, 0, -0.75], deg: 6, scale: 0.42 }, chair);
    m.solid(-0.1, 1.2, -0.5, 0.85, 1.15);
    m.place([-0.55, 0.47, -0.52], 'rest', 'sit', -12);
  },
});

/** A window, and the view: a window. */
export const view = piece({
  id: 'in_c112_2_view',
  name: 'Window with a view',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 1.7, 1, 3, 0.1),
    h: size('Height', 2.3, 1.2, 3.4, 0.1),
    n: count('Windows in it', 4, 2, 6),
  },
  build(o, m) {
    const at = (k: number, w: number, h: number, z: number) => {
      const r = w / 2;
      const arc = [
        p(-r, 0),
        p(r, 0),
        ...Array.from({ length: 9 }, (_, i) =>
          p(cos((i / 8) * 3.14159) * r, h - r + sin((i / 8) * 3.14159) * r),
        ),
      ];
      m.part(k % 2 ? 'powder' : 'periwinkle-', (t) => board(t, arc, z, 0.01), { gloss: 0.6 });
      m.part(
        'snow',
        (t) =>
          pipe(
            t,
            [...arc, arc[0]!].map(([x, y]) => v(x, y, z)),
            0.035 + w * 0.02,
            5,
          ),
        { gloss: 0.4 },
      );
      return r;
    };
    m.toy(
      {
        name: 'window',
        sound: 'swish',
        says: [
          'Lovely view. It’s of the other window.',
          'And in that one there’s somebody looking out. She waved.',
          'We were promised the sea.',
        ],
      },
      () => {
        let [w, h] = [o.w, o.h];
        let y = 0;
        for (let k = 0; k < o.n; k++) {
          const z = -0.02 - k * 0.022;
          const [ww, hh, yy] = [w, h, y];
          m.at({ at: [0, yy, 0] }, () => at(k, ww, hh, z));
          y += h * 0.17;
          w *= 0.62;
          h *= 0.62;
        }
        // Whoever that is in the last of them.
        m.move({ k: 'open', way: [0, h * 0.55, 0], time: 0.4 }, () => {
          const z = -0.02 - o.n * 0.022 - 0.02;
          m.part('blush', (t) => ball(t, 0, y + h * 0.1, z, h * 0.16, 1, 8, 5));
          m.part('tomato', (t) => ball(t, 0, y - h * 0.12, z, h * 0.17, 0.9, 8, 5));
          m.part('walnut', (t) => ball(t, 0, y + h * 0.18, z + 0.01, h * 0.165, 0.8, 8, 5));
        });
        m.part(
          'snow',
          (t) =>
            soft(
              t,
              -w * 0.9,
              w * 0.9,
              y - h * 0.5,
              y - h * 0.02,
              -0.02 - o.n * 0.022 - 0.09,
              -0.02 - o.n * 0.022,
              0.01,
            ),
          { gloss: 0.4 },
        );
        // The curtain hangs from a ruler; you can see how wide it is.
        const top = o.h + 0.16;
        m.part(
          'sunflower',
          (t) => soft(t, -o.w * 0.78, o.w * 0.78, top - 0.06, top + 0.1, -0.24, -0.2, 0.01),
          { gloss: 0.5 },
        );
        m.part(
          'ink',
          (t) => {
            for (let i = 0; i < 25; i++) {
              const x = (i / 24 - 0.5) * o.w * 1.5;
              box(t, x - 0.006, x + 0.006, i % 4 ? top + 0.04 : top - 0.0, top + 0.1, -0.246, -0.24);
            }
          },
          flat,
        );
        for (const s of [-1, 1])
          m.move({ k: 'open', way: [-s * o.w * 0.12, 0, 0], time: 0.4 }, () =>
            m.part(
              'tomato',
              (t) => {
                for (let i = 0; i < 4; i++)
                  pipe(
                    t,
                    [
                      v(s * (o.w * 0.5 + i * 0.09), top - 0.05, -0.2),
                      v(s * (o.w * 0.53 + i * 0.07), 0.95, -0.17),
                      v(s * (o.w * 0.5 + i * 0.09), 0.1, -0.2),
                    ],
                    [0.06, 0.055, 0.07],
                    6,
                  );
              },
              { gloss: 0.05 },
            ),
          );
      },
    );
  },
});

/** Doors to choose from. All of them go to the same place. */
export const doors = piece({
  id: 'in_c112_2_doors',
  name: 'Doors to choose from',
  shelf: 'shop',
  zero: 'back',
  params: { n: count('Doors', 4, 2, 7), h: size('Height', 2, 1.4, 2.6, 0.1) },
  build(o, m) {
    const cs = ['tomato', 'teal', 'sunflower', 'plum', 'leaf', 'flamingo', 'navy'];
    const says = [
      ['Bricks. Good ones, though.', 'Knock knock. It says: who’s there. It’s bricks.'],
      ['Another door. A smaller one. We like to be thorough.', 'That one’s for the cat’s architect.'],
      ['Outside! Oh. A picture of outside.', 'That’s the sea we promised next door.'],
      ['A broom. It’s where we keep the junior partner.', 'It was like that when we drew it.'],
    ];
    const each = 0.92;
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * each;
      const w = 0.36;
      m.part(
        'snow',
        (t) => {
          for (const s of [-1, 1])
            soft(t, x + s * (w + 0.05) - 0.04, x + s * (w + 0.05) + 0.04, 0, o.h, -0.2, 0, 0.015);
          soft(t, x - w - 0.09, x + w + 0.09, o.h - 0.04, o.h + 0.08, -0.22, 0, 0.02);
        },
        { gloss: 0.5 },
      );
      // What's behind it.
      if (i % 4 === 0) {
        m.part('brick', (t) => box(t, x - w, x + w, 0, o.h, -0.03, 0));
        m.part(
          'cream',
          (t) => {
            for (let k = 1; k < 8; k++)
              box(t, x - w, x + w, (k * o.h) / 8 - 0.008, (k * o.h) / 8 + 0.008, -0.035, -0.03);
            for (let k = 0; k < 8; k++)
              box(
                t,
                x + (k % 2 ? 0.14 : -0.14) - 0.008,
                x + (k % 2 ? 0.14 : -0.14) + 0.008,
                (k * o.h) / 8,
                ((k + 1) * o.h) / 8,
                -0.035,
                -0.03,
              );
          },
          flat,
        );
      } else if (i % 4 === 1) {
        m.part('ink', (t) => box(t, x - w, x + w, 0, o.h, -0.03, 0));
        m.part('teal+', (t) => soft(t, x - w * 0.5, x + w * 0.5, 0, o.h * 0.5, -0.08, -0.03, 0.02), {
          gloss: 0.6,
        });
        m.part('gold', (t) => ball(t, x - w * 0.3, o.h * 0.24, -0.1, 0.03, 1, 7, 4), shiny);
      } else if (i % 4 === 2) {
        m.part('pool', (t) => box(t, x - w, x + w, 0, o.h, -0.03, 0));
        m.part('blue', (t) => box(t, x - w, x + w, 0, o.h * 0.4, -0.036, -0.03));
        m.part('snow', (t) =>
          board(t, [p(x - 0.15, o.h * 0.42), p(x + 0.12, o.h * 0.42), p(x - 0.02, o.h * 0.66)], -0.045, 0.01),
        );
        m.part('tomato', (t) =>
          board(
            t,
            [
              p(x - 0.2, o.h * 0.41),
              p(x + 0.2, o.h * 0.41),
              p(x + 0.12, o.h * 0.35),
              p(x - 0.12, o.h * 0.35),
            ],
            -0.045,
            0.01,
          ),
        );
      } else {
        m.part('butter', (t) => box(t, x - w, x + w, 0, o.h, -0.03, 0));
        m.part('oak', (t) => pipe(t, [v(x + 0.05, 0.3, -0.09), v(x - 0.05, o.h * 0.8, -0.05)], 0.025, 6));
        m.part('marigold', (t) => soft(t, x - 0.08, x + 0.18, 0.02, 0.32, -0.15, -0.05, 0.03));
      }
      m.toy({ name: `door ${i + 1}`, sound: 'creak', says: says[i % 4]! }, () =>
        m.move({ k: 'open', axis: [0, 1, 0], at: [x + w, 0, -0.16], by: 1.75, time: 0.4 }, () => {
          m.part(cs[i % 7]!, (t) => soft(t, x - w, x + w, 0.01, o.h - 0.03, -0.2, -0.13, 0.015), {
            gloss: 0.6,
          });
          m.part(
            `${cs[i % 7]!}-`,
            (t) => {
              if (i % 2) board(t, round(16, 0.2, x, o.h * 0.68), -0.21, 0.02);
              else
                for (const b of [0.62, 0.2])
                  soft(t, x - 0.24, x + 0.24, o.h * b, o.h * (b + 0.28), -0.212, -0.19, 0.01);
            },
            { gloss: 0.6 },
          );
          m.part('gold', (t) => ball(t, x - w + 0.09, o.h * 0.47, -0.24, 0.042, 1, 8, 5), shiny);
        }),
      );
    }
  },
});

/** A drawing board on a trestle, with the only drawing everybody agreed on. */
export const table = piece({
  id: 'in_c112_2_board',
  name: 'Drawing table',
  shelf: 'work',
  zero: 'middle',
  params: { w: size('Width', 1.6, 1, 2.6, 0.1), skin: skin('birch') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      'pine',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-1, 1])
            pipe(t, [v(s * (x - 0.2), 0, z * 0.32), v(s * (x - 0.2), 0.86, z * 0.05)], 0.035, 6);
      },
      { gloss: 0.3 },
    );
    m.at({ at: [0, 0.94, 0], lean: -26 }, () => {
      m.part(o.skin, (t) => soft(t, -x, x, -0.03, 0.02, -0.5, 0.5, 0.012), { gloss: 0.4 });
      m.part('snow', (t) => box(t, -x + 0.1, x - 0.1, 0.02, 0.026, -0.42, 0.42, ['y-']), flat);
      m.part(
        'navy',
        (t) => {
          const y = 0.034;
          const l = (...q: [number, number][]) =>
            pipe(
              t,
              q.map(([a, b]) => v(a * x, y, b)),
              0.011,
              4,
            );
          l([-0.6, -0.3], [-0.6, 0.12], [-0.2, 0.34], [0.2, 0.34], [0.6, 0.12], [0.6, -0.3], [-0.6, -0.3]);
          l(
            ...Array.from({ length: 9 }, (_, i): [number, number] => [
              cos((i / 8) * 3.14159) * 0.2,
              -0.05 + sin((i / 8) * 3.14159) * 0.16,
            ]),
            [-0.2, -0.3],
          );
          l([0.2, -0.3], [0.2, -0.05]);
          for (const s of [-1, 1])
            l([s * 0.34, -0.1], [s * 0.5, -0.1], [s * 0.5, 0.05], [s * 0.34, 0.05], [s * 0.34, -0.1]);
        },
        flat,
      );
      m.toy(
        {
          name: 'ruler',
          kind: 'once',
          secs: 2,
          sound: 'slide',
          says: [
            'Straight. Straight. Straight. Oh, a cat went by.',
            'The client wanted an arch. So we took away the middle.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0, 0.42], every: 1 }, () =>
            m.part(
              'tomato',
              (t) => {
                soft(t, -x + 0.02, x - 0.02, 0.035, 0.055, -0.28, -0.2, 0.006);
                soft(t, x - 0.09, x - 0.0, 0.035, 0.07, -0.36, -0.12, 0.01);
              },
              { gloss: 0.7 },
            ),
          ),
      );
    });
    m.place([0, 0, 0.95], 'work', 'work');
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C112-2',
  name: 'Archway office',
  w: 10.8,
  d: 6.8,
  h: 4,
  floor: 'boards',
  paper: 'plain',
  paint: {
    floor: 'waffle',
    floor2: 'birch',
    wall: 'periwinkle',
    trim: 'cream',
    wood: 'pine',
    one: 'red',
    two: 'verdigris',
    three: 'sunflower',
  },
  says: [
    'It isn’t finished. It’s been lived in for ten years.',
    'Whose idea was the hole in the middle? It’s an arch. It’s an arch.',
    'Measure twice, cut once. Then ring the client.',
    'You’re standing in the kitchen. Look at the floor.',
    'We drew this street. Sorry about the hill.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.1, w: 1.5, h: 2.5, top: 'arch', glass: true, c: 'tomato' },
    { kind: 'window', wall: 'front', along: -2.6, w: 2.6, h: 1.6, up: 0.9, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 1.5, w: 1.6, h: 1.8, up: 1.1, top: 'arch', bars: 'middle' },
  ],
  pieces: [
    { p: 'in_c112_2_plan', at: [-0.6, 0, -1.55], o: { w: 6.2, d: 3 } },
    { p: 'in_c112_2_model', at: [0.1, 0, 0.75], o: { r: 1.5 } },
    { p: 'in_c112_2_view', wall: ['back', -0.35, 0.95], o: { w: 1.8, h: 2.4, n: 4 } },
    { p: 'in_c112_2_doors', wall: ['back', 3.2], o: { n: 4, h: 2 } },
    { p: 'in_c112_2_chairs', at: [-3.7, 0, -1.4], deg: 12 },
    { p: 'in_c112_2_compasses', at: [4.2, 0, 2.2], deg: 200, o: { h: 2.7, r: 0.75 } },
    { p: 'in_c112_2_board', at: [3.5, 0, -0.2], deg: 34, o: { w: 1.8, skin: 'birch' } },
    {
      p: 'in_shelves',
      wall: ['back', -2.95],
      o: { w: 1.7, h: 1.5, n: 2, of: 'planks', and: 'bricks', skin: 'pine', big: 1.6 },
    },
    { p: 'in_plant', at: [4.75, 0, -2.6], o: { h: 1.3, kind: 3 } },
    { p: 'in_pendant', at: [0.1, 0, 0.6], o: { kind: 'cone', drop: 0.7, skin: 'red', power: 1.3 } },
    { p: 'in_pendant', at: [3.3, 0, -0.2], o: { kind: 'cone', drop: 0.9, skin: 'sunflower' } },
    { p: 'in_pendant', at: [-3.4, 0, 0.6], o: { kind: 'cone', drop: 0.9, skin: 'verdigris' } },
  ],
};
export default room;

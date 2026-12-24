import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  bend,
  box,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  star,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';

/** The bell-turret school, class one: held up by crayons, lit by a hamster, and today is volcano day. */

const shiny = { gloss: 1 };
const flat = { crease: 0, casts: false, gloss: 0.2 };

/** A crayon holding the ceiling up. */
export const crayon = piece({
  id: 'in_primary_crayon',
  name: 'Crayon pillar',
  shelf: 'school',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 3.3, 1, 5, 0.1), r: size('How thick', 0.2, 0.1, 0.5, 0.02), skin: skin('one') },
  build(o, m) {
    const { h, r } = o;
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(r * 0.92, 0),
            p(r * 0.92, h - r * 2.4),
            p(r * 0.86, h - r * 2.3),
            p(r * 0.4, h),
            p(0, h),
          ],
          14,
        );
      },
      { gloss: 0.4 },
    );
    m.part(
      `${o.skin}+`,
      (t) => lathe(t, [p(r * 0.93, h * 0.07), p(r, h * 0.08), p(r, h - r * 4), p(r * 0.93, h - r * 3.8)], 14),
      { gloss: 0.1 },
    );
    m.part(
      'ink',
      (t) => {
        for (const y of [h * 0.12, h - r * 4.8])
          lathe(t, [p(r * 1.0, y), p(r * 1.02, y + 0.01), p(r * 1.02, y + 0.06), p(r, y + 0.07)], 14);
      },
      { gloss: 0.2 },
    );
  },
});

/** The hamster's wheel, its belt, and the lamp it works. */
export const hamster = piece({
  id: 'in_primary_hamster',
  name: 'Hamster, who works the lights',
  shelf: 'pets',
  zero: 'back',
  params: { r: size('Wheel', 0.42, 0.25, 0.8, 0.02), skin: skin('two') },
  build(o, m) {
    const { r } = o;
    const y = 0.72 + r;
    m.part(
      'wood',
      (t) => {
        soft(t, -0.95, 0.95, 0.56, 0.66, -0.62, -0.02, 0.03);
        for (const x of [-0.82, 0.82])
          for (const z of [-0.55, -0.1]) soft(t, x - 0.05, x + 0.05, 0, 0.58, z - 0.05, z + 0.05, 0.015);
      },
      { gloss: 0.4 },
    );
    m.part(
      o.skin,
      (t) => {
        for (const z of [-0.5, -0.14]) {
          pipe(t, [v(-r * 0.7 - 0.3, 0.66, z), v(-0.3, y, z)], 0.03, 6);
          pipe(t, [v(r * 0.7 - 0.3, 0.66, z), v(-0.3, y, z)], 0.03, 6);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'hamster',
        on: true,
        sound: 'squeak',
        says: [
          'Her name’s Sparky. She’s on her break at three.',
          'If she stops, it’s home time.',
          'She’s done four hundred miles. She’s still here.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [-0.3, y, -0.32], rate: 0.7 }, () => {
          m.part(
            'chrome',
            (t) => {
              for (const z of [-0.47, -0.17]) ring(t, -0.3, y, z, r, 0.022);
              for (let i = 0; i < 14; i++) {
                const a = (i / 14) * 6.28318;
                pipe(
                  t,
                  [v(-0.3 + cos(a) * r, y + sin(a) * r, -0.47), v(-0.3 + cos(a) * r, y + sin(a) * r, -0.17)],
                  0.012,
                  4,
                );
              }
              for (let i = 0; i < 3; i++) {
                const a = (i / 3) * 6.28318;
                pipe(t, [v(-0.3, y, -0.17), v(-0.3 + cos(a) * r, y + sin(a) * r, -0.17)], 0.014, 4);
              }
            },
            shiny,
          );
        });
        // Up on the wheel, running for all she is worth.
        m.move({ k: 'bob', way: [0, 0.035, 0], every: 0.22 }, () => {
          const [x, h] = [-0.3, y - r + 0.03];
          m.part(
            'ginger',
            (t) => {
              ball(t, x + 0.02, h + 0.13, -0.32, 0.14, 0.86, 10, 6);
              ball(t, x - 0.12, h + 0.18, -0.32, 0.1, 0.95, 9, 6);
              for (const s of [-1, 1]) ball(t, x - 0.1, h + 0.27, -0.32 + s * 0.06, 0.032, 1, 6, 4);
            },
            { gloss: 0.1 },
          );
          m.part(
            'cream2',
            (t) => {
              ball(t, x - 0.17, h + 0.15, -0.32, 0.06, 0.9, 8, 5);
              ball(t, x, h + 0.08, -0.32, 0.1, 0.6, 8, 4);
            },
            { gloss: 0.1 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, x - 0.195, h + 0.21, -0.32 + s * 0.05, 0.016, 1, 6, 4);
              ball(t, x - 0.228, h + 0.165, -0.32, 0.013, 1, 5, 3);
            },
            shiny,
          );
        });
        // The dynamo, and what it runs.
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0.52, 0.86, -0.32], rate: 2.4 }, () =>
          m.part(
            'sunflower',
            (t) => {
              pipe(t, [v(0.52, 0.86, -0.46), v(0.52, 0.86, -0.36)], 0.11, 10);
              box(t, 0.5, 0.54, 0.77, 0.95, -0.475, -0.46);
            },
            { gloss: 0.8 },
          ),
        );
        m.part('bulb', (t) => ball(t, 0.72, 1.42, -0.32, 0.17, 1.05, 12, 7), { glow: 1 });
        m.lamp([0.72, 1.42, -0.32], 'bulb', 1.3, 5);
      },
    );
    m.part('rubber', (t) => {
      pipe(t, [v(-0.3, y + 0.05, -0.4), v(0.52, 0.97, -0.4)], 0.012, 4);
      pipe(t, [v(-0.3, y - 0.05, -0.4), v(0.52, 0.75, -0.4)], 0.012, 4);
    });
    m.part(
      'brass',
      (t) => {
        pipe(t, [v(0.72, 0.66, -0.32), v(0.72, 1.24, -0.32)], 0.03, 7);
        drum(t, 0.72, -0.32, 1.2, 1.28, 0.075, 10, 0.015);
      },
      shiny,
    );
  },
});
/** A hoop standing up, facing the street. */
function ring(t: number[], x: number, y: number, z: number, R: number, r: number): void {
  const way: V3[] = [];
  for (let i = 0; i <= 22; i++) {
    const a = (i / 22) * 6.28318;
    way.push(v(x + cos(a) * R, y + sin(a) * R, z));
  }
  pipe(t, way, r, 5);
}

/** The volcano: paper, paste, and rather too much of the other thing. */
export const volcano = piece({
  id: 'in_primary_volcano',
  name: 'Volcano',
  shelf: 'school',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.62, 0.3, 1.2, 0.02) },
  build(o, m) {
    const { r } = o;
    m.part(
      'wood',
      (t) => {
        drum(t, 0, 0, 0.42, 0.5, r * 1.15, 20, 0.025);
        for (let i = 0; i < 4; i++) {
          const a = i * 1.5708 + 0.785;
          pipe(
            t,
            [v(cos(a) * r * 0.7, 0.44, sin(a) * r * 0.7), v(cos(a) * r * 0.85, 0, sin(a) * r * 0.85)],
            0.04,
            6,
          );
        }
      },
      { gloss: 0.4 },
    );
    m.part(
      'oak-',
      (t) => {
        const q = [
          p(r, 0.5),
          p(r * 0.78, 0.62),
          p(r * 0.56, 0.5 + r * 0.55),
          p(r * 0.36, 0.5 + r * 1.0),
          p(r * 0.24, 0.5 + r * 1.28),
          p(r * 0.17, 0.5 + r * 1.28),
          p(0, 0.5 + r * 1.1),
        ];
        lathe(t, q, 11);
      },
      { gloss: 0.05, crease: 22 },
    );
    m.part(
      'leaf',
      (t) => {
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9;
          ball(t, cos(a) * r * 0.98, 0.52, sin(a) * r * 0.98, 0.07, 1.1, 6, 4);
        }
      },
      { gloss: 0.05 },
    );
    m.part(
      'tomato',
      (t) => {
        const top = 0.5 + r * 1.27;
        for (const a of [0.4, 1.9, 3.6, 5.1]) {
          const [c, s] = [cos(a), sin(a)];
          const l = a === 3.6 ? 1.02 : 0.6 + a * 0.05;
          pipe(
            t,
            [
              v(c * r * 0.16, top, s * r * 0.16),
              v(c * r * 0.4, 0.5 + r * 1.0, s * r * 0.4),
              v(c * r * 0.58 * Math.min(1, l * 1.2), 0.5 + r * 0.56, s * r * 0.58 * Math.min(1, l * 1.2)),
            ],
            [0.06, 0.075, 0.045],
            7,
          );
        }
      },
      { gloss: 0.9 },
    );
    // A dinosaur on the slope, who has seen this before.
    m.at({ at: [r * 0.75, 0.6, -r * 0.55], deg: 40 }, () =>
      m.part(
        'neongreen',
        (t) => {
          ball(t, 0, 0.06, 0, 0.07, 0.9, 7, 5);
          pipe(t, [v(0, 0.08, -0.03), v(0, 0.17, -0.07), v(0, 0.19, -0.12)], [0.035, 0.026, 0.032], 6);
          pipe(t, [v(0, 0.05, 0.04), v(0, 0.02, 0.15)], [0.035, 0.008], 5);
        },
        { gloss: 0.6 },
      ),
    );
    m.toy(
      {
        name: 'volcano',
        kind: 'once',
        secs: 4,
        sound: 'roar',
        says: [
          'WHOOSH! Again! Again!',
          'That was only meant to be a teaspoon.',
          'We have a mop for this. We have nine mops.',
        ],
      },
      () => {
        const top = 0.5 + r * 1.28;
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4;
          const k = 0.05 + (i % 3) * 0.09;
          m.move(
            {
              k: 'flicker',
              at: [cos(a) * k, top, sin(a) * k],
              by: 0.3,
              rate: 1.1 + (i % 4) * 0.35,
              rise: 0.9,
            },
            () =>
              m.part(
                i % 3 ? 'tomato' : 'neonyellow',
                (t) => ball(t, cos(a) * k, top + 0.07, sin(a) * k, 0.1 + (i % 2) * 0.03, 1, 7, 4),
                { glow: 0.55, casts: false },
              ),
          );
        }
        m.lamp([0, top + 0.5, 0], 'flame', 1.2, 4);
      },
    );
    m.place([-0.3, 0, r * 1.15 + 0.42], 'teach', 'stand', 0);
    m.place([r * 1.15 + 0.45, 0, 0.1], 'learn', 'stand', 90);
  },
});

/** Ten squares. Each is a note; somebody is always a square ahead of you. */
export const hopscotch = piece({
  id: 'in_primary_hopscotch',
  name: 'Musical hopscotch',
  shelf: 'school',
  zero: 'middle',
  solid: 'none',
  params: { s: size('A square', 0.52, 0.3, 0.9, 0.02) },
  build(o, m) {
    const s = o.s;
    const at: [number, number][] = [
      [0, 0],
      [0, 1],
      [-0.5, 2],
      [0.5, 2],
      [0, 3],
      [-0.5, 4],
      [0.5, 4],
      [0, 5],
    ];
    const tune = [0, 2, 4, 5, 7, 9, 11, 12];
    at.forEach(([x, k], i) => {
      const [cx, z] = [-x * s, (k - 2.5) * s];
      m.toy(
        {
          name: 'square',
          kind: 'once',
          secs: 0.6,
          sound: 'chime',
          tread: true,
          note: tune[i]!,
          says: i === 7 ? ['And round, and back!'] : [],
        },
        () => {
          const c = ['tomato', 'sunflower', 'lagoon', 'verdigris', 'flamingo', 'marigold', 'plum', 'tomato'][
            i
          ]!;
          m.part(
            c,
            (t) =>
              soft(
                t,
                cx - s / 2 + 0.02,
                cx + s / 2 - 0.02,
                0,
                0.024,
                z - s / 2 + 0.02,
                z + s / 2 - 0.02,
                0.01,
              ),
            { gloss: 0.2, casts: false },
          );
          m.part('bulb', (t) => hoop(t, cx, 0.025, z, s * 0.24, 0.012, 14, 3), {
            glow: 0.7,
            casts: false,
            crease: 0,
          });
        },
      );
    });
  },
});

/** Paper planes, going round. One has been up there since last term. */
export const planes = piece({
  id: 'in_primary_planes',
  name: 'Paper planes',
  shelf: 'school',
  zero: 'ceiling',
  params: { r: size('How wide they go', 1.5, 0.5, 4, 0.1), n: count('How many', 5, 1, 8) },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const y = -0.35 - ((i * 3) % 4) * 0.24;
      const R = o.r * (0.55 + ((i * 2) % 3) * 0.24);
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0, y, 0], rate: 0.07 + (i % 3) * 0.02 }, () =>
        m.at({ deg: i * 77 }, () =>
          m.at({ at: [R, y, 0], tip: -16, lean: -6, scale: 1.5 }, () =>
            m.part(
              ['snow', 'butter', 'powder', 'icing', 'snow'][i % 5]!,
              (t) => {
                for (const s of [-1, 1]) {
                  facing(t, [v(0, 0, -0.22), v(s * 0.15, 0.05, 0.16), v(0, 0, 0.16)], [0, 1, 0]);
                  facing(t, [v(0, 0, -0.22), v(s * 0.15, 0.05, 0.16), v(0, 0, 0.16)], [0, -1, 0]);
                  facing(t, [v(0, 0, -0.22), v(0, 0, 0.16), v(0, -0.08, 0.14)], [s, 0, 0]);
                }
              },
              { gloss: 0.1, crease: 0 },
            ),
          ),
        ),
      );
    }
  },
});

/** Grow a bean, they said: up the wall, along the ceiling, and out for the afternoon. */
export const bean = piece({
  id: 'in_primary_bean',
  name: 'Somebody’s bean',
  shelf: 'school',
  zero: 'back',
  params: { h: size('Ceiling', 3.2, 2, 4.5, 0.1), w: size('Along it', 2.6, 0.5, 6, 0.1) },
  build(o, m) {
    m.part(
      'wood',
      (t) => {
        soft(t, -0.55, 0.55, 0.5, 0.57, -0.46, -0.02, 0.02);
        for (const x of [-0.45, 0.45]) soft(t, x - 0.04, x + 0.04, 0, 0.52, -0.42, -0.06, 0.015);
      },
      { gloss: 0.4 },
    );
    const jar = (x: number, h: number) => {
      m.part('ice', (t) => drum(t, x, -0.24, 0.57, 0.8, 0.09, 12, 0.02), { clear: true, gloss: 1 });
      m.part('oak-', (t) => drum(t, x, -0.24, 0.575, 0.66, 0.078, 10, 0.01));
      if (h)
        m.part(
          'leaf',
          (t) => {
            pipe(t, [v(x, 0.64, -0.24), v(x + 0.02, 0.64 + h, -0.24)], 0.012, 5);
            for (const s of [-1, 1]) ball(t, x + 0.02 + s * 0.05, 0.64 + h, -0.24, 0.045, 0.4, 7, 4);
          },
          { gloss: 0.3 },
        );
    };
    jar(0.38, 0);
    jar(0.12, 0.2);
    jar(-0.36, 0);
    m.toy(
      {
        name: 'bean',
        kind: 'once',
        secs: 3,
        sound: 'creak',
        says: [
          'It was a bean on Monday.',
          'We’ve stopped watering it. It doesn’t mind.',
          'There’s a giant. He’s very nice. He does Thursdays.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [-0.36, 0.6, -0.1], by: 0.03, every: 1.4 }, () => {
          const way: V3[] = [v(-0.36, 0.62, -0.24)];
          for (let i = 1; i <= 9; i++)
            way.push(
              v(-0.36 + cos(i * 1.7) * 0.1, 0.62 + (i / 9) * (o.h - 0.85), -0.2 + sin(i * 1.7) * 0.07),
            );
          for (let i = 1; i <= 7; i++)
            way.push(v(-0.36 + (i / 7) * o.w, o.h - 0.2 + cos(i * 1.4) * 0.07, -0.3 - (i / 7) * 0.35));
          m.part(
            'leaf',
            (t) =>
              pipe(
                t,
                way,
                [
                  0.045, 0.045, 0.045, 0.042, 0.042, 0.04, 0.04, 0.038, 0.036, 0.034, 0.034, 0.03, 0.03,
                  0.026, 0.024, 0.02, 0.012,
                ],
                7,
              ),
            { gloss: 0.3 },
          );
          m.part(
            'leaf+',
            (t) =>
              way.slice(2).forEach(([x, y, z], i) => {
                const s = i % 2 ? 1 : -1;
                const k = 0.1 + (i % 3) * 0.02;
                ball(t, x + s * k * 0.9, y + 0.02, z - 0.05, k, 0.35, 8, 4);
              }),
            { gloss: 0.3 },
          );
          m.part(
            'tomato',
            (t) => {
              for (const i of [7, 11, 14]) {
                const [x, y, z] = way[i]!;
                pipe(
                  t,
                  bend([x, y, z - 0.03], [x + 0.03, y - 0.14, z - 0.07], [x, y - 0.26, z - 0.03], 4),
                  [0.02, 0.032, 0.032, 0.03, 0.015],
                  6,
                );
              }
            },
            { gloss: 0.7 },
          );
        }),
    );
  },
});

/** A book the size of a tent, which is what it is. */
export const tent = piece({
  id: 'in_primary_tent',
  name: 'Book to sit in',
  shelf: 'school',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1.35, 0.8, 2.2, 0.05), skin: skin('three') },
  build(o, m) {
    const s = o.s;
    for (const k of [-1, 1]) {
      m.part(o.skin, (t) => slab(t, k, s, 0.05, 0), { gloss: 0.5, crease: 0 });
      m.part('cream2', (t) => slab(t, k, s * 0.94, 0.1, 0.05), { gloss: 0.05, crease: 0 });
    }
    // Something on the page: a boat, going over the top.
    m.part(
      'two',
      (t) => {
        const [a, b] = [0.62, 0.66];
        for (const [u0, u1] of [
          [0.5, 0.56],
          [0.68, 0.74],
        ] as const)
          facing(
            t,
            [out(s, a * u0, -0.5), out(s, a * u0, 0.5), out(s, b * u1, 0.5), out(s, b * u1, -0.5)],
            [-1, 1, 0],
          );
      },
      flat,
    );
    m.toy(
      {
        name: 'torch',
        sound: 'click',
        dusk: true,
        says: ['Shh. It’s the good bit.', 'Chapter nine. The dragon’s got a cold.'],
      },
      () => {
        m.part('bulb', (t) => ball(t, 0, s * 0.72, -0.1, 0.07, 1, 8, 5), { glow: 1 });
        m.lamp([0, s * 0.62, -0.3], 'bulb', 0.7, 3);
      },
    );
    for (const k of [-1, 1]) m.solid(k * s * 0.5 - 0.16, k * s * 0.5 + 0.16, -s * 0.55, s * 0.55, s * 0.7);
    m.place([0, 0.14, -0.1], 'learn', 'sit', 0);
  },
});
/** One half of a book stood open like a roof: `th` thick, let in by `by`. */
function slab(t: number[], k: number, s: number, th: number, by: number): void {
  const q = (u: number, z: number, d: number): V3 =>
    v(k * (u * s * 0.62 - d * 0.8), s * 0.98 * (1 - u) - d * 0.55, z);
  const d = s * 0.56;
  const c = [q(0, -d, by), q(1, -d, by), q(1, d, by), q(0, d, by)];
  const e = [q(0, -d, by + th), q(1, -d, by + th), q(1, d, by + th), q(0, d, by + th)];
  facing(t, c, [k, 0.6, 0]);
  facing(t, e, [-k, -0.6, 0]);
  facing(t, [c[0]!, c[1]!, e[1]!, e[0]!], [0, 0, -1]);
  facing(t, [c[3]!, c[2]!, e[2]!, e[3]!], [0, 0, 1]);
  facing(t, [c[1]!, c[2]!, e[2]!, e[1]!], [k, -1, 0]);
}
const out = (s: number, u: number, z: number): V3 =>
  v(-(u * s * 0.62) - 0.006, s * 0.98 * (1 - u) + 0.006, z * s * 0.9);

/** A shape cut out of card, lying on its back with its foot at `z` and its front upwards. */
function lying(t: number[], shape: readonly P2[], z: number, y: number, thick = 0.035): void {
  const up: number[] = [];
  board(up, shape, -thick, thick);
  for (let i = 0; i < up.length; i += 3) t.push(up[i]!, y - up[i + 2]! - thick, z + up[i + 1]!);
}
const spun = (s: number, list: readonly (readonly [number, number])[]): P2[] =>
  list.map(([x, y]) => p(x * s, y * s));

/** A picture book bigger than the class. Open it, and the castle stands up; shut it, and the dragon lies down. */
export const popup = piece({
  id: 'in_primary_popup',
  name: 'Pop-up book',
  shelf: 'school',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1.25, 0.7, 2, 0.05), skin: skin('two') },
  build(o, m) {
    const { s } = o;
    const [w, d] = [1.12 * s, 0.74 * s];
    m.part(o.skin, (t) => soft(t, -w - 0.06, w + 0.06, 0, 0.035, -d - 0.05, d + 0.05, 0.012), { gloss: 0.6 });
    // The pages, fuller towards the middle.
    m.part(
      'snow',
      (t) => {
        for (const k of [-1, 1]) {
          const line = [p(0, 0.05), p(0.1, 0.095), p(0.35, 0.105), p(0.8, 0.09), p(1, 0.06)];
          for (let i = 0; i + 1 < line.length; i++) {
            const [a, b] = [line[i]!, line[i + 1]!];
            facing(
              t,
              [
                v(k * a[0] * w, a[1], -d),
                v(k * b[0] * w, b[1], -d),
                v(k * b[0] * w, b[1], d),
                v(k * a[0] * w, a[1], d),
              ],
              [0, 1, 0],
            );
          }
          facing(
            t,
            [...line.map(([u, y]) => v(k * u * w, y, -d)), v(k * w, 0.03, -d), v(0, 0.03, -d)],
            [0, 0, -1],
          );
        }
      },
      { crease: 0, gloss: 0.05 },
    );
    // Grass to the edges of the page, and a river through it.
    m.part(
      'meadow',
      (t) => {
        for (const k of [-1, 1])
          facing(
            t,
            [
              v(k * w * 0.1, 0.112, -d * 0.86),
              v(k * w * 0.93, 0.112, -d * 0.86),
              v(k * w * 0.93, 0.112, d * 0.8),
              v(k * w * 0.1, 0.112, d * 0.8),
            ],
            [0, 1, 0],
          );
      },
      flat,
    );
    m.part(
      'lagoon',
      (t) => {
        const way = [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map((u) => p(u * w, (0.2 * sin(u * 5) - 0.52) * d));
        for (let i = 0; i + 1 < way.length; i++) {
          const [a, b] = [way[i]!, way[i + 1]!];
          const h = 0.1 * s;
          facing(
            t,
            [
              v(a[0], 0.118, a[1] - h),
              v(b[0], 0.118, b[1] - h),
              v(b[0], 0.118, b[1] + h),
              v(a[0], 0.118, a[1] + h),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'pop-up book',
        on: true,
        sound: 'swish',
        says: [
          'The dragon does the washing-up. It’s in chapter two.',
          'Once upon a time there was a castle that folded flat.',
          'Mind your nose on the turrets.',
        ],
      },
      () => {
        const stand = (z: number, y: number, make: () => void) =>
          m.move({ k: 'open', axis: [1, 0, 0], at: [0, y, z], by: -1.5708, time: 0.5 }, make);
        // The castle, at the back.
        const [cz, cy] = [d * 0.05, 0.13];
        stand(cz, cy, () => {
          m.part(
            'mauve',
            (t) =>
              lying(
                t,
                spun(s, [
                  [-0.72, 0],
                  [0.72, 0],
                  [0.72, 0.52],
                  [0.5, 0.52],
                  [0.5, 0.34],
                  [0.38, 0.34],
                  [0.38, 0.4],
                  [0.28, 0.4],
                  [0.28, 0.34],
                  [0.19, 0.34],
                  [0.19, 0.66],
                  [-0.19, 0.66],
                  [-0.19, 0.34],
                  [-0.28, 0.34],
                  [-0.28, 0.4],
                  [-0.38, 0.4],
                  [-0.38, 0.34],
                  [-0.5, 0.34],
                  [-0.5, 0.52],
                  [-0.72, 0.52],
                ]),
                cz,
                cy,
              ),
            { gloss: 0.2, crease: 0 },
          );
          m.part(
            'tomato',
            (t) => {
              for (const [x, y, half, h] of [
                [-0.61, 0.52, 0.17, 0.27],
                [0.61, 0.52, 0.17, 0.27],
                [0, 0.66, 0.26, 0.34],
              ] as const)
                lying(
                  t,
                  spun(s, [
                    [x - half, y],
                    [x + half, y],
                    [x, y + h],
                  ]),
                  cz,
                  cy + 0.012,
                );
            },
            { gloss: 0.3, crease: 0 },
          );
          m.part(
            'navy',
            (t) => {
              lying(
                t,
                spun(s, [
                  [-0.11, 0],
                  [0.11, 0],
                  [0.11, 0.17],
                  [0, 0.26],
                  [-0.11, 0.17],
                ]),
                cz,
                cy + 0.02,
              );
              for (const [x, y] of [
                [-0.61, 0.34],
                [0.61, 0.34],
                [0, 0.44],
              ] as const)
                lying(
                  t,
                  spun(s, [
                    [x - 0.05, y],
                    [x + 0.05, y],
                    [x + 0.05, y + 0.1],
                    [x, y + 0.15],
                    [x - 0.05, y + 0.1],
                  ]),
                  cz,
                  cy + 0.02,
                );
            },
            { gloss: 0.5, crease: 0 },
          );
        });
        // The dragon, before it, who is pleased to see you.
        const [dz, dy] = [-d * 0.38, 0.17];
        stand(dz, dy, () => {
          m.part(
            'leaf',
            (t) =>
              lying(
                t,
                spun(s, [
                  [-0.82, 0.04],
                  [-0.66, 0],
                  [-0.1, 0],
                  [0.18, 0],
                  [0.24, 0.16],
                  [0.34, 0.27],
                  [0.52, 0.27],
                  [0.56, 0.36],
                  [0.44, 0.46],
                  [0.3, 0.5],
                  [0.2, 0.44],
                  [0.12, 0.3],
                  [0.02, 0.24],
                  [-0.06, 0.33],
                  [-0.14, 0.24],
                  [-0.22, 0.33],
                  [-0.3, 0.23],
                  [-0.38, 0.29],
                  [-0.46, 0.18],
                  [-0.62, 0.1],
                ]),
                dz,
                dy,
              ),
            { gloss: 0.3, crease: 0 },
          );
          m.part(
            'sunflower',
            (t) =>
              lying(
                t,
                spun(s, [
                  [-0.2, 0],
                  [0.13, 0],
                  [0.18, 0.14],
                  [0.08, 0.17],
                  [-0.12, 0.14],
                ]),
                dz,
                dy + 0.012,
              ),
            { gloss: 0.2, crease: 0 },
          );
          m.part(
            'ink',
            (t) =>
              lying(
                t,
                spun(s, [
                  [0.33, 0.39],
                  [0.37, 0.36],
                  [0.41, 0.39],
                  [0.37, 0.43],
                ]),
                dz,
                dy + 0.014,
              ),
            {
              gloss: 1,
              crease: 0,
            },
          );
        });
        // Flowers along the front of the page.
        const [fz, fy] = [-d * 0.74, 0.2];
        stand(fz, fy, () => {
          for (const [c, k] of [
            ['flamingo', 0],
            ['marigold', 1],
          ] as const)
            m.part(
              c,
              (t) => {
                for (let i = k; i < 7; i += 2)
                  lying(t, star(6, 0.075 * s, 0.045 * s, (-0.78 + i * 0.26) * s, 0.1 * s), fz, fy);
              },
              { gloss: 0.3, crease: 0 },
            );
        });
      },
    );
    m.solid(-0.75 * s, 0.75 * s, d * 0.05 - 0.04, d * 0.05 + 0.06, s * 0.9);
    m.place([-w - 0.38, 0, 0.1], 'learn', 'stand', -90);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'primary',
  name: 'Bell-turret school',
  w: 10.8,
  d: 7.2,
  h: 3.4,
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'birch',
    floor2: 'larch',
    wall: 'butter',
    wall2: 'mintice',
    one: 'tomato',
    two: 'lagoon',
    three: 'sunflower',
  },
  says: [
    'We don’t eat the crayons. We don’t eat the crayons.',
    'Today we’re learning what a volcano is. Tomorrow, mopping.',
    'Whose bean is this?',
    'That’s a lovely drawing. Is it me? Is that my nose?',
    'Hands up who’s seen the hamster’s lunch.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -3.2, w: 1.4, h: 2.3, top: 'round', c: 'lagoon' },
    { kind: 'window', wall: 'back', along: -2.9, w: 1.8, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'back', along: 3.4, w: 1.8, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'left', along: -2, w: 1.7, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: 3, w: 1.8, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: 0, w: 1.8, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_primary_crayon', at: [5.0, 0, 3.2], o: { h: 3.4, skin: 'tomato' } },
    { p: 'in_primary_crayon', at: [1.65, 0, 3.3], o: { h: 3.4, skin: 'verdigris' } },
    { p: 'in_primary_crayon', at: [-1.65, 0, 3.3], o: { h: 3.4, skin: 'marigold' } },
    { p: 'in_primary_crayon', at: [-5.0, 0, 3.2], o: { h: 3.4, skin: 'plum' } },
    // The board, and today's lesson in front of it.
    { p: 'in_blackboard', wall: ['back', 0, 1.65], o: { w: 2.8, h: 1.2, of: 'dinosaur' } },
    { p: 'in_primary_volcano', at: [0.1, 0, 1.55] },
    // The desks, in a curve, so that everybody sees.
    { p: 'in_school_desk', at: [2.5, 0, 1.05], deg: 118, o: { on: 'drawing', seat: 'one' } },
    { p: 'in_school_desk', at: [1.95, 0, -0.35], deg: 146, o: { on: 'cars', seat: 'three' } },
    { p: 'in_school_desk', at: [0.45, 0, -1.0], deg: 174, o: { on: 'apple', seat: 'two' } },
    { p: 'in_school_desk', at: [-1.1, 0, -0.75], deg: 204, o: { on: 'drawing', seat: 'one' } },
    { p: 'in_school_desk', at: [-2.25, 0, 0.35], deg: 236, o: { on: 'ducks', seat: 'three' } },
    // Round the walls: the hamster, the bean, the book.
    { p: 'in_primary_hamster', wall: ['left', 1.45] },
    { p: 'in_primary_bean', wall: ['back', 3.35], o: { h: 3.4, w: 3 } },
    { p: 'in_primary_tent', at: [4.0, 0, -2.2], deg: -14 },
    { p: 'in_bookcase', wall: ['right', -1.4], o: { w: 1.7, h: 1, things: true } },
    { p: 'in_pegs', wall: ['left', -0.35, 1.45], o: { n: 3, of: 'bags' } },
    { p: 'in_globe', at: [-4.6, 0, 0.75], o: { r: 0.4 } },
    { p: 'in_primary_hopscotch', at: [-3.75, 0, -1.0], deg: 6 },
    { p: 'in_clock', wall: ['left', 1.4, 2.7], o: { r: 0.26, kind: 'cat' } },
    { p: 'in_flag', wall: ['back', 0, 3.05], o: { w: 10 } },
    { p: 'in_primary_planes', at: [0.4, 0, -0.6], o: { r: 2, n: 5 } },
    { p: 'in_bell', at: [-2.9, 0, 1.9], o: { r: 0.24, drop: 0.45, rope: 1.3 } },
    { p: 'in_primary_popup', at: [0.6, 0, -2.55], o: { s: 1.15 } },
    { p: 'in_doormat', at: [-3.2, 0, -3.1], o: { w: 1.2 } },
  ],
};
export default room;

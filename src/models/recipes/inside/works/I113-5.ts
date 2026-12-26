import { count, piece, pick, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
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
import { beltOf, eyes, flat, folk, lit, mouse, patch, shiny, someone, TAU } from './_works-one';

/** The cheese works, in the cheese: holes in the walls, and in every hole a mouse's flat, papered, with a lamp on. */

/** A wedge with its point at −z: `r` long, `h` high, of `c`, with its holes. */
function wedgeOn(m: RoomMaker, c: string, r: number, h: number, open = 0.55, rind = 'tomato'): void {
  const N = 6;
  const at = (i: number): P2 => {
    const g = -open / 2 + (i / N) * open;
    return p(sin(g) * r, cos(g) * r - r * 0.55);
  };
  const tip = p(0, -r * 0.55);
  m.part(
    c,
    (t) => {
      for (let i = 0; i < N; i++) {
        const [a, b] = [at(i), at(i + 1)];
        facing(t, [v(tip[0], h, tip[1]), v(a[0], h, a[1]), v(b[0], h, b[1])], [0, 1, 0]);
      }
      for (const i of [0, N]) {
        const a = at(i);
        facing(
          t,
          [v(tip[0], 0, tip[1]), v(a[0], 0, a[1]), v(a[0], h, a[1]), v(tip[0], h, tip[1])],
          [i ? 1 : -1, 0, -0.3],
        );
      }
    },
    { gloss: 0.35 },
  );
  m.part(
    rind,
    (t) => {
      for (let i = 0; i < N; i++) {
        const [a, b] = [at(i), at(i + 1)];
        facing(
          t,
          [v(a[0], 0, a[1]), v(b[0], 0, b[1]), v(b[0], h, b[1]), v(a[0], h, a[1])],
          [a[0], 0, a[1] + r * 0.55],
        );
      }
    },
    { gloss: 0.5 },
  );
  m.part(
    `${c}-`,
    (t) => {
      for (const s of [-1, 1]) {
        const e = at(s > 0 ? N : 0);
        for (const [f, y, k] of [
          [0.45, 0.6, 0.16],
          [0.72, 0.3, 0.12],
          [0.8, 0.74, 0.09],
        ] as const) {
          const [x, z] = [tip[0] + (e[0] - tip[0]) * f, tip[1] + (e[1] - tip[1]) * f];
          const [dx, dz] = [(e[0] - tip[0]) / r, (e[1] - tip[1]) / r];
          const q = round(10, k * h).map(([a, b]) =>
            v(x + dx * a + s * 0.006, y * h + b, z + dz * a - 0.002),
          );
          facing(t, q, [s, 0, -0.3]);
        }
      }
      patch(t, round(9, r * 0.07, 0.02, r * 0.1), h + 0.006);
      patch(t, round(9, r * 0.05, -r * 0.08, r * 0.27), h + 0.006);
    },
    flat,
  );
}

/** A hole in the wall, and the flat behind it. */
export const flatlet = piece({
  id: 'in_i113_5_flat',
  name: 'Mouse’s flat, in a hole',
  shelf: 'walls',
  zero: 'wall',
  params: {
    r: size('How big', 0.6, 0.35, 0.9, 0.05),
    who: pick('Who', ['reading', 'bath', 'telly', 'bed', 'party', 'out'], 'reading'),
    paper: skin('mintice'),
    skin: skin('cheese'),
  },
  build(o, m) {
    const { r } = o;
    // The rim, and a room behind: its floor, its paper with spots, its lamp.
    m.part(
      o.skin,
      (t) => {
        pipe(
          t,
          Array.from({ length: 27 }, (_, i) =>
            v(cos((i / 26) * TAU) * r * 1.02, sin((i / 26) * TAU) * r * 1.02, -0.05),
          ),
          r * 0.14,
          8,
        );
      },
      { gloss: 0.4 },
    );
    m.part(o.paper, (t) => board(t, round(26, r), -0.03, 0.02), { ...flat, glow: 0.25 });
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 12; i++) {
          const g = i * 2.4;
          const k = Math.sqrt((i + 0.5) / 12) * 0.84;
          if (sin(g) * k < -0.35) continue;
          board(t, round(6, r * 0.05, cos(g) * k * r, sin(g) * k * r), -0.036, 0.004);
        }
      },
      { ...flat, glow: 0.2 },
    );
    const fy = -r * 0.52;
    m.part(
      'oak',
      (t) => {
        const q: P2[] = [];
        for (let i = 0; i <= 10; i++) {
          const g = Math.PI + 0.55 + (i / 10) * (Math.PI - 1.1);
          q.push(p(cos(g) * r, sin(g) * r));
        }
        board(t, q, -0.2, 0.19);
      },
      { gloss: 0.4 },
    );
    const s = r * 1.05;
    m.toy(
      {
        name: 'mouse’s flat',
        kind: 'once',
        secs: 2.4,
        sound: 'squeak',
        says: {
          reading: ['“Do you MIND? I’m on the last chapter.”', 'Two rooms, south facing, edible.'],
          bath: ['“EEK!”', '“It was locked! It’s a HOLE!”'],
          telly: ['“Shh. It’s the one with the cat.”', 'It’s a horror film. It’s about a cat.'],
          bed: ['“Five more minutes.”', 'Nights. He tests the Camembert.'],
          party: ['“HAPPY BIRTHDAY!” It isn’t. They do it anyway.', '“Come in! Oh. You’re enormous.”'],
          out: ['Gone to lunch. In the next room. It’s a wall.', 'To let: one hole, one bite out of it.'],
        }[o.who],
      },
      () => {
        m.at({ at: [0, fy, -0.12], scale: s }, () => {
          const jump = (f: () => void) => m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.4 }, f);
          if (o.who === 'reading') {
            m.part(
              'tomato',
              (t) => {
                soft(t, -0.3, 0.12, 0.02, 0.22, -0.16, 0.04, 0.05);
                soft(t, -0.3, 0.12, 0.15, 0.58, 0.0, 0.08, 0.05);
              },
              { gloss: 0.1 },
            );
            jump(() =>
              m.at({ at: [-0.09, 0.16, -0.08], scale: 0.8 }, () => {
                mouse(m, 'mist', 'none');
                m.part(
                  'pool',
                  (t) => {
                    for (const q of [-1, 1])
                      facing(
                        t,
                        [
                          v(0, 0.12, -0.26),
                          v(q * 0.13, 0.12, -0.22),
                          v(q * 0.13, 0.3, -0.2),
                          v(0, 0.3, -0.24),
                        ],
                        [0, 0, -1],
                      );
                  },
                  flat,
                );
              }),
            );
            m.part('leaf', (t) => {
              pipe(t, [v(0.42, 0, -0.04), v(0.42, 0.62, -0.04)], 0.018, 5);
            });
            m.part('bulb', (t) => lathe(t, [p(0.13, 0.56), p(0.07, 0.72), p(0, 0.72)], 10, 0.42, -0.04), lit);
          }
          if (o.who === 'bath') {
            m.part(
              'snow',
              (t) => {
                lathe(
                  t,
                  [p(0.12, 0.05), p(0.26, 0.14), p(0.32, 0.32), p(0.35, 0.33), p(0.3, 0.29), p(0, 0.28)],
                  14,
                  0,
                  -0.02,
                );
              },
              shiny,
            );
            m.part(
              'gold',
              (t) => {
                for (const q of [-1, 1]) ball(t, q * 0.16, 0.04, -0.12, 0.04, 1, 6, 4);
                pipe(t, [v(-0.36, 0.3, 0.02), v(-0.36, 0.5, 0.02), v(-0.24, 0.5, 0)], 0.022, 5);
              },
              shiny,
            );
            jump(() => m.at({ at: [0.03, 0.08, -0.02], scale: 0.85 }, () => mouse(m, 'tabby', 'none')));
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 9; i++)
                  ball(
                    t,
                    cos(i * 0.7) * 0.24,
                    0.32 + (i % 3) * 0.03,
                    sin(i * 0.7) * 0.16 - 0.05,
                    0.07,
                    1,
                    7,
                    4,
                  );
              },
              { gloss: 0.6 },
            );
          }
          if (o.who === 'telly') {
            m.part(
              'walnut',
              (t) => {
                soft(t, 0.14, 0.48, 0.12, 0.42, -0.12, 0.06, 0.03);
                for (const q of [0.2, 0.42]) pipe(t, [v(q, 0, -0.02), v(q, 0.14, -0.02)], 0.02, 5);
                pipe(t, [v(0.3, 0.42, 0), v(0.2, 0.62, 0)], 0.01, 4);
                pipe(t, [v(0.32, 0.42, 0), v(0.42, 0.62, 0)], 0.01, 4);
              },
              { gloss: 0.5 },
            );
            m.part('screen', (t) => soft(t, 0.18, 0.44, 0.17, 0.38, -0.135, -0.11, 0.02), lit);
            jump(() =>
              m.at({ at: [-0.18, 0.05, -0.04], deg: -50, scale: 0.9 }, () => mouse(m, 'mist', 'scarf')),
            );
            m.part('plum', (t) => ball(t, -0.18, 0.04, -0.03, 0.2, 0.35, 10, 5), { gloss: 0.1 });
          }
          if (o.who === 'bed') {
            m.part(
              'oak',
              (t) => {
                soft(t, -0.44, -0.38, 0, 0.42, -0.2, 0.06, 0.02);
                soft(t, 0.4, 0.45, 0, 0.26, -0.2, 0.06, 0.02);
                soft(t, -0.42, 0.42, 0.08, 0.16, -0.18, 0.05, 0.02);
              },
              { gloss: 0.4 },
            );
            m.part('snow', (t) => soft(t, -0.38, -0.18, 0.16, 0.26, -0.17, 0.04, 0.04), { gloss: 0.05 });
            m.part(
              'pool',
              (t) => {
                soft(t, -0.12, 0.4, 0.13, 0.27, -0.2, 0.05, 0.05);
              },
              { gloss: 0.05 },
            );
            m.part(
              'mist',
              (t) => {
                ball(t, -0.2, 0.31, -0.08, 0.095, 0.95, 10, 6);
                for (const q of [-1, 1]) ball(t, -0.26, 0.4, -0.08 + q * 0.08, 0.05, 1, 7, 4);
              },
              { gloss: 0.1 },
            );
            m.part(
              'tomato',
              (t) =>
                pipe(
                  t,
                  bend([-0.24, 0.38, -0.08], [-0.34, 0.6, -0.1], [-0.46, 0.4, -0.12], 5),
                  [0.075, 0.06, 0.045, 0.03, 0.015],
                  7,
                ),
              { gloss: 0.05 },
            );
            m.move(
              { k: 'bob', way: [0, 0.04, 0], every: 1.5 },
              () => m.part('pool+', (t) => ball(t, 0.08, 0.25, -0.08, 0.13, 0.5, 9, 5), { gloss: 0.05 }),
              false,
            );
          }
          if (o.who === 'party') {
            m.part('snow', (t) => drum(t, 0, -0.02, 0.18, 0.22, 0.2, 14, 0.01));
            m.part('oak', (t) => pipe(t, [v(0, 0, -0.02), v(0, 0.2, -0.02)], 0.03, 6));
            m.part('cheese', (t) => drum(t, 0, -0.02, 0.22, 0.32, 0.12, 14, 0.02), { gloss: 0.5 });
            m.part('flame', (t) => ball(t, 0, 0.42, -0.02, 0.022, 1.6, 6, 4), lit);
            m.part('snow', (t) => pipe(t, [v(0, 0.31, -0.02), v(0, 0.4, -0.02)], 0.01, 4));
            jump(() => {
              m.at({ at: [-0.3, 0, -0.02], deg: -20, scale: 0.8 }, () => mouse(m, 'mist', 'hat'));
            });
            m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.33 }, () =>
              m.at({ at: [0.31, 0, -0.02], deg: 20, scale: 0.72 }, () => mouse(m, 'tabby', 'hat')),
            );
            for (let i = 0; i < 5; i++)
              m.part(
                ['tomato', 'pool', 'leaf', 'flamingo', 'sunflower'][i]!,
                (t) => {
                  const f = (i - 2) * 0.27;
                  const y = 0.98 + f * f * 0.35;
                  board(t, [p(f - 0.07, y), p(f + 0.07, y), p(f, y - 0.14)], 0.02, 0.012);
                },
                flat,
              );
          }
          if (o.who === 'out') {
            m.part(
              'oak',
              (t) => {
                soft(t, -0.36, -0.06, 0.18, 0.22, -0.14, 0.04, 0.01);
                for (const q of [-0.32, -0.1]) pipe(t, [v(q, 0, -0.05), v(q, 0.18, -0.05)], 0.018, 5);
              },
              { gloss: 0.4 },
            );
            m.part(
              'snow',
              (t) => lathe(t, [p(0, 0.22), p(0.06, 0.22), p(0.09, 0.24), p(0, 0.235)], 10, -0.21, -0.05),
              shiny,
            );
            m.part(
              'cheese-',
              (t) => {
                for (const [x, y, k] of [
                  [0.3, 0.42, 0.2],
                  [0.42, 0.62, 0.15],
                  [0.2, 0.62, 0.12],
                ] as const)
                  board(t, round(12, k, x, y), 0.03, 0.012);
              },
              flat,
            );
            m.part(
              'bulb',
              (t) => {
                ball(t, -0.2, 0.86, -0.02, 0.06, 1, 8, 5);
              },
              lit,
            );
            m.part('ink', (t) => pipe(t, [v(-0.2, 0.9, -0.02), v(-0.2, 1.1, 0.02)], 0.008, 3));
          }
        });
      },
    );
    m.lamp([0, r * 0.35, -0.55], 'bulb', 0.55, 1.6);
  },
});

/** The grater, twelve foot of it; under it, a drift; down the front of it, a slide. */
export const grater = piece({
  id: 'in_i113_5_grater',
  name: 'The big grater',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How tall', 3.4, 2, 4.5, 0.1), w: size('How wide', 1.7, 1, 2.4, 0.1) },
  build(o, m) {
    const { h } = o;
    const [a, b] = [o.w / 2, o.w * 0.34];
    const cr = (x: number, y: number, z: number) => {
      const f = 1 - y / (h * 2.4);
      return v(x * f, y, z * f);
    };
    m.part(
      'silver',
      (t) => {
        const y0 = 0.35;
        const c: [number, number][] = [
          [-a, -b],
          [a, -b],
          [a, b],
          [-a, b],
        ];
        for (let i = 0; i < 4; i++) {
          const [q, e] = [c[i]!, c[(i + 1) % 4]!];
          facing(
            t,
            [cr(q[0], y0, q[1]), cr(e[0], y0, e[1]), cr(e[0], h, e[1]), cr(q[0], h, q[1])],
            [q[0] + e[0], 0.2, q[1] + e[1]],
          );
        }
        facing(
          t,
          c.map(([x, z]) => cr(x, h, z)),
          [0, 1, 0],
        );
      },
      { gloss: 0.9, crease: 20 },
    );
    m.part(
      'tomato',
      (t) => {
        pipe(t, bend([-a * 0.42, h, 0], [0, h + 0.75, 0], [a * 0.42, h, 0], 8), 0.085, 9);
        for (const [y, k] of [
          [0.38, 1],
          [h - 0.03, 1 - h / (h * 2.4)],
        ] as const) {
          soft(t, -a * k - 0.05, a * k + 0.05, y - 0.07, y + 0.07, -b * k - 0.05, b * k + 0.05, 0.05);
        }
        for (const x of [-1, 1])
          for (const z of [-1, 1]) pipe(t, [v(x * a * 0.9, 0.4, z * b * 0.8), v(x * a, 0, z * b)], 0.055, 6);
      },
      { gloss: 0.7 },
    );
    // Its teeth: a dark slot, and a lip over it.
    const rows = 7;
    for (const side of [0, 1])
      for (const c of ['soot', 'silver+'] as const)
        m.part(
          c,
          (t) => {
            for (let i = 0; i < rows; i++)
              for (let j = 0; j < (side ? 2 : 4); j++) {
                const y = 0.75 + (i * (h - 1.2)) / (rows - 1);
                const n = side ? 2 : 4;
                const f = ((j + 0.5 + (i % 2 ? 0.18 : -0.18)) / n) * 2 - 1;
                const k = 1 - y / (h * 2.4);
                const [x, z] = side ? [-a * k - 0.01, f * b * k * 0.8] : [f * a * k * 0.88, -b * k - 0.01];
                const w = 0.085;
                if (c === 'soot') {
                  const q = round(9, w).map(([p0, p1]) =>
                    side ? v(x, y + p1 * 0.6, z + p0) : v(x + p0, y + p1 * 0.6, z),
                  );
                  facing(t, q, side ? [-1, 0, 0] : [0, 0, -1]);
                } else
                  pipe(
                    t,
                    side
                      ? bend([x, y - 0.02, z - w], [x - 0.085, y - 0.04, z], [x, y - 0.02, z + w], 4)
                      : bend([x - w, y - 0.02, z], [x, y - 0.04, z - 0.085], [x + w, y - 0.02, z], 4),
                    0.02,
                    5,
                  );
              }
          },
          c === 'soot' ? flat : shiny,
        );
    // Up and down goes the block, and who is behind it; down comes the snow.
    m.toy(
      {
        name: 'grater',
        on: true,
        sound: 'scratch',
        says: [
          'It’s snowing! It’s Cheddar!',
          'Grate. (That’s the noise. It’s also how he feels.)',
          'Mind your knuckles. He hasn’t got any. He’s fine.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, -h * 0.42, -b * 0.28], every: 1.5 }, () =>
          m.at({ at: [0.02, h * 0.62, -b * 0.86] }, () => {
            m.part('cheese', (t) => soft(t, -0.38, 0.38, 0, 0.46, -0.42, -0.04, 0.04), { gloss: 0.4 });
            m.part(
              'cheese-',
              (t) => {
                for (const [x, y, k] of [
                  [-0.2, 0.3, 0.07],
                  [0.12, 0.15, 0.09],
                  [0.24, 0.36, 0.05],
                ] as const)
                  board(t, round(10, k, x, y), -0.428, 0.01);
              },
              flat,
            );
            m.at({ at: [0, 0.46, -0.22], scale: 1.25 }, () => mouse(m, 'mist', 'scarf'));
          }),
        );
        for (let i = 0; i < 12; i++)
          m.move(
            {
              k: 'ride',
              way: [((i * 5) % 7) * 0.06 - 0.18, -1.15, -0.25],
              every: 1.1 + (i % 4) * 0.16,
              phase: (i * 0.31) % 1,
            },
            () =>
              m.part(
                'cheese',
                (t) => {
                  const x = ((i * 0.618) % 1) * 1.5 - 0.75;
                  pipe(t, [v(x * a, 1.55, -b - 0.25), v(x * a + 0.1, 1.6, -b - 0.27)], 0.02, 4);
                },
                { casts: false },
              ),
          );
      },
    );
    m.part(
      'cheese',
      (t) => {
        for (const [x, z, r, q] of [
          [0, -b - 0.55, 0.85, 0.42],
          [0.7, -b - 0.35, 0.55, 0.28],
          [-0.72, -b - 0.4, 0.6, 0.3],
          [0.2, 0, 0.75, 0.32],
        ] as const)
          dome(t, x, 0, z, r, q, 13, 4);
      },
      { gloss: 0.1 },
    );
    m.part(
      'cheese+',
      (t) => {
        for (let i = 0; i < 46; i++) {
          const g = i * 2.4;
          const k = Math.sqrt((i + 0.5) / 46);
          const [x, z] = [cos(g) * k * 1.25, -b - 0.5 + sin(g) * k * 0.72];
          const y = 0.42 * (1 - k * k) + 0.03;
          pipe(
            t,
            [
              v(x - cos(g * 3) * 0.09, y, z - sin(g * 3) * 0.09),
              v(x, y + 0.03, z),
              v(x + cos(g * 3) * 0.09, y, z + sin(g * 3) * 0.09),
            ],
            0.018,
            4,
          );
        }
      },
      { gloss: 0.2, casts: false },
    );
    m.solid(-a, a, -b, b, h);
  },
});

/** The taster. That was the last one. That was definitely the last one. */
export const taster = piece({
  id: 'in_i113_5_taster',
  name: 'Taster, having a rest',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 3, 2.4, 4, 0.1), skin: skin('leaf') },
  build(o, m) {
    const a = o.l / 2;
    // Two sticks, as in a cheese on a stick, and a hammock slung between them.
    m.part(
      'birch',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, [v(s * (a + 0.12), 0, 0.05), v(s * a, 1.95, 0.05)], 0.055, 7);
        }
      },
      { gloss: 0.3 },
    );
    for (const s of [-1, 1]) {
      m.at({ at: [s * a, 1.78, 0.05] }, () => {
        m.part(
          s > 0 ? 'cheese' : 'tomato',
          (t) => ball(t, 0, 0.12, 0, 0.15, s > 0 ? 0.8 : 1, s > 0 ? 4 : 11, s > 0 ? 3 : 7),
          { gloss: 0.6 },
        );
        m.part('leaf', (t) => ball(t, 0, 0.36, 0, 0.11, 1.15, 9, 6), shiny);
      });
      m.part(
        'chestnut',
        (t) => {
          drum(t, s * (a + 0.12), 0.05, 0, 0.09, 0.3, 14, 0.02);
        },
        { gloss: 0.3 },
      );
    }
    const N = 10;
    const dip = (x: number) => 0.55 + 0.72 * (x / a) * (x / a);
    m.toy(
      {
        name: 'taster',
        kind: 'once',
        secs: 3,
        sound: 'creak',
        says: [
          '“One more? No. …Which one?”',
          '“Hints of nut. Hints of grass. Hints of — I need to lie down.”',
          'He started on Monday. With the A’s.',
          'He’s the only man here who’s been put on a diet by a doctor AND a mouse.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.6, 0.05], by: 0.16, every: 1.4 }, () => {
          for (const odd of [0, 1])
            m.part(
              odd ? 'snow' : o.skin,
              (t) => {
                for (let i = 0; i < N; i++) {
                  if (i % 2 !== odd) continue;
                  const [x0, x1] = [-a * 0.86 + (i * a * 1.72) / N, -a * 0.86 + ((i + 1) * a * 1.72) / N];
                  const w = (x: number) => 0.44 * (1 - 0.55 * (x / a) * (x / a));
                  const q = [
                    v(x0, dip(x0), 0.05 - w(x0)),
                    v(x1, dip(x1), 0.05 - w(x1)),
                    v(x1, dip(x1), 0.05 + w(x1)),
                    v(x0, dip(x0), 0.05 + w(x0)),
                  ];
                  facing(t, q, [0, 1, 0]);
                  facing(t, q, [0, -1, 0]);
                  for (const s of [-1, 1]) {
                    const e = [
                      v(x0, dip(x0), 0.05 + s * w(x0)),
                      v(x1, dip(x1), 0.05 + s * w(x1)),
                      v(x1, dip(x1) + 0.13, 0.05 + s * (w(x1) + 0.05)),
                      v(x0, dip(x0) + 0.13, 0.05 + s * (w(x0) + 0.05)),
                    ];
                    facing(t, e, [0, 0, -1]);
                    facing(t, e, [0, 0, 1]);
                  }
                }
              },
              { gloss: 0.05, crease: 60 },
            );
          m.part('birch', (t) => {
            for (const s of [-1, 1])
              for (const z of [-0.2, 0, 0.2])
                pipe(t, [v(s * a * 0.86, dip(a * 0.86), 0.05 + z), v(s * a, 1.6, 0.05)], 0.016, 4);
          });
          // He lies along it, and is mostly middle.
          m.at({ at: [0.82, 0.78, 0.04], tip: 82 }, () => {
            m.at({ deg: -28 }, () => {
              someone(
                m,
                {
                  face: { skin: 1, hair: 1, cut: 0, hat: 0, shirt: 1, glasses: false },
                  age: 45,
                  wear: 'none',
                },
                { armL: [-10, 40], armR: [-20, -44], head: [-6, 0] },
              );
              m.part('blue', (t) => ball(t, 0, 0.66, -0.2, 0.32, 0.92, 15, 9), { gloss: 0.2 });
              m.part(
                'snow',
                (t) => {
                  for (const y of [0.5, 0.66, 0.8])
                    ball(t, 0, y, -0.515 + Math.abs(y - 0.66) * 0.3, 0.025, 1, 6, 4);
                },
                shiny,
              );
            });
          });
          m.at({ at: [0.06, 1.24, -0.12], deg: 30 }, () => wedgeOn(m, 'honey', 0.3, 0.14, 0.7, 'plum'));
        }),
    );
    m.solid(-a - 0.2, a + 0.2, -0.4, 0.5, 1.3);
    m.place([0, 0, -1.1], 'watch', 'stand', 180);
  },
});

/** The blue one. It is not off. It is just very, very on. */
export const blue = piece({
  id: 'in_i113_5_blue',
  name: 'The blue one, under glass',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'plum',
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.44, 0),
            p(0.44, 0.1),
            p(0.3, 0.18),
            p(0.28, 0.84),
            p(0.42, 0.92),
            p(0.42, 1.0),
            p(0, 1.0),
          ],
          18,
        );
      },
      { gloss: 0.6 },
    );
    m.at({ at: [0, 1.0, 0], deg: 30 }, () => {
      wedgeOn(m, 'cream2', 0.5, 0.26, 0.75, 'slate');
      m.part(
        'denim',
        (t) => {
          for (let i = 0; i < 7; i++)
            patch(t, round(7, 0.022 + (i % 3) * 0.012, ((i * 5) % 7) * 0.03 - 0.09, -0.1 + i * 0.045), 0.275);
        },
        flat,
      );
    });
    m.part('ice', (t) => lathe(t, [p(0.36, 1.0), p(0.36, 1.35), p(0.26, 1.56), p(0, 1.64)], 18), {
      gloss: 1,
      clear: true,
      casts: false,
    });
    m.part('gold', (t) => ball(t, 0, 1.7, 0, 0.06, 1, 8, 5), shiny);
    m.toy(
      {
        name: 'the blue one',
        kind: 'once',
        secs: 3.4,
        sound: 'steam',
        says: [
          'Eleven years old. It votes next spring.',
          '“I can’t shmell anything,” he says. Good.',
          'It moved, on Tuesday. We don’t talk about Tuesday.',
          'Don’t lift the lid. DON’T LIFT THE — oh.',
        ],
      },
      () => {
        for (let i = 0; i < 6; i++)
          m.move({ k: 'flicker', at: [0, 1.5, 0], by: 0, rate: 0.35 + (i % 3) * 0.1, rise: 1.1 }, () =>
            m.part(
              'slime',
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 9 }, (_, k) =>
                    v((i - 2.5) * 0.17 + sin(k * 0.9 + i) * 0.08, 1.55 + k * 0.09, (i % 3) * 0.12 - 0.12),
                  ),
                  [0.01, 0.03, 0.045, 0.05, 0.05, 0.045, 0.035, 0.02, 0.008],
                  6,
                ),
              { glow: 0.3, casts: false },
            ),
          );
        m.at({ at: [-1.0, 0, 0.12], deg: 10 }, () => {
          someone(m, folk(2, 'coat'), { armL: [0, 14], armR: [-160, 30], head: [-6, 0] });
          m.part(
            'sunflower',
            (t) => {
              for (const s of [-1, 1])
                soft(t, s * 0.022 - 0.014, s * 0.022 + 0.014, 1.12, 1.24, -0.42, -0.23, 0.006);
            },
            { gloss: 0.5 },
          );
        });
      },
    );
    m.solidRound(0, 0, 0.44, 1.7);
    m.solidRound(-1.0, 0.12, 0.28, 1.4);
  },
});

/** Cheeses go by, on their way to be somebody's. One of them is the moon. */
export const line = piece({
  id: 'in_i113_5_belt',
  name: 'Cheeses, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 4.6, 2, 8, 0.1), skin: skin('one'), n: count('How many', 6, 3, 9) },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: o.n,
        slow: 16,
        d: 0.72,
        skin: o.skin,
        says: [
          'Round, wedge, round, moon, wedge.',
          'The moon’s a special order. Don’t ask who.',
          'If it’s got a face, it’s a mature one.',
        ],
      },
      (i) => {
        if (i === 3) {
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.14, every: 1.2 },
            () => {
              m.part(
                'butter',
                (t) => {
                  const q = (g: number, r: number, x: number) => p(x + cos(g) * r, 0.32 + sin(g) * r);
                  for (let k = 0; k < 12; k++) {
                    const [g, e] = [0.9 + (k / 12) * (TAU - 1.8), 0.9 + ((k + 1) / 12) * (TAU - 1.8)];
                    const f = (u: number) => {
                      const c = q(u, 0.3, 0);
                      const w = 0.15 * sin(((u - 0.9) / (TAU - 1.8)) * Math.PI);
                      return [c, p(c[0] - cos(u) * w, c[1] - sin(u) * w)] as const;
                    };
                    const [A, B] = [f(g), f(e)];
                    board(t, [A[0], B[0], B[1], A[1]], -0.07, 0.14);
                  }
                },
                { glow: 0.5, gloss: 0.4 },
              );
              eyes(m, -0.17, 0.36, -0.08, 0.035, 0.07);
            },
            false,
          );
          return;
        }
        if (i % 2) {
          m.at({ deg: 25 }, () =>
            wedgeOn(m, i === 1 ? 'cheese' : 'honey', 0.52, 0.3, 0.75, i === 1 ? 'tomato' : 'leaf'),
          );
          return;
        }
        const c = ['tomato', 'cream2', 'marigold'][(i / 2) % 3]!;
        m.part(
          c,
          (t) => lathe(t, [p(0, 0), p(0.2, 0), p(0.25, 0.06), p(0.25, 0.2), p(0.2, 0.26), p(0, 0.26)], 18),
          { gloss: 0.7 },
        );
        m.part('snow', (t) => patch(t, round(14, 0.12), 0.266), flat);
        m.part(
          'leaf',
          (t) => {
            patch(t, round(3, 0.07), 0.272);
          },
          flat,
        );
      },
    );
    m.place([0.3, 0, 0.82], 'work', 'work', 0);
  },
});

/** It used to be a trap. They have had it done up. */
export const lounger = piece({
  id: 'in_i113_5_lounger',
  name: 'Mousetrap, converted',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.7, 1, 2.6, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('pine', (t) => soft(t, -0.46, 0.46, 0.0, 0.05, -0.26, 0.26, 0.015), { gloss: 0.3 });
      m.part(
        'chrome',
        (t) => {
          pipe(
            t,
            [v(-0.1, 0.07, -0.2), v(-0.36, 0.34, -0.2), v(-0.36, 0.34, 0.2), v(-0.1, 0.07, 0.2)],
            0.016,
            5,
          );
          pipe(
            t,
            Array.from({ length: 25 }, (_, i) =>
              v(-0.08 + cos(i * 1.05) * 0.03, 0.08 + sin(i * 1.05) * 0.03, -0.18 + i * 0.015),
            ),
            0.009,
            4,
          );
        },
        shiny,
      );
      m.part(
        'flamingo',
        (t) => {
          soft(t, -0.12, 0.42, 0.05, 0.1, -0.19, 0.19, 0.025);
        },
        { gloss: 0.05 },
      );
      m.at({ at: [-0.21, 0.2, 0], tip: -46 }, () =>
        m.part('flamingo', (t) => soft(t, -0.17, 0.17, -0.02, 0.03, -0.19, 0.19, 0.02), { gloss: 0.05 }),
      );
      m.toy(
        {
          name: 'converted mousetrap',
          kind: 'once',
          secs: 2,
          sound: 'boing',
          says: [
            'SPROING! “Again! Again!”',
            'It used to be a trap. They’ve had it done up.',
            '“It reclines.”',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.55, 0], every: 0.5 }, () => {
            m.part(
              'mist',
              (t) => {
                pipe(t, [v(-0.16, 0.24, 0), v(0.06, 0.16, 0), v(0.26, 0.13, 0)], [0.1, 0.12, 0.08], 9);
                ball(t, -0.24, 0.36, 0, 0.105, 0.95, 11, 7);
                for (const s of [-1, 1]) {
                  ball(t, -0.28, 0.44, s * 0.1, 0.07, 1, 9, 5);
                  pipe(t, [v(0.24, 0.13, s * 0.05), v(0.4, 0.13, s * 0.07)], 0.032, 6);
                }
              },
              { gloss: 0.1 },
            );
            m.part(
              'soot',
              (t) => {
                for (const s of [-1, 1]) ball(t, -0.15, 0.385, s * 0.045, 0.034, 0.8, 8, 4);
              },
              shiny,
            );
            m.part('flamingo', (t) => ball(t, -0.13, 0.35, 0, 0.022, 1, 6, 4), shiny);
          }),
      );
      m.at({ at: [0.1, 0, 0.42] }, () => {
        m.part('birch', (t) => pipe(t, [v(0, 0, 0), v(0, 0.75, 0)], 0.014, 4));
        m.part(
          'tomato',
          (t) => {
            lathe(t, [p(0.3, 0.64), p(0.16, 0.74), p(0, 0.78)], 10);
          },
          { gloss: 0.4 },
        );
      });
      m.at({ at: [0.56, 0, -0.1] }, () => {
        m.part('ice', (t) => lathe(t, [p(0.03, 0), p(0.055, 0.16), p(0.045, 0.16)], 9), { gloss: 1 });
        m.part('tomato', (t) => pipe(t, [v(0, 0.02, 0), v(0.03, 0.24, 0)], 0.008, 4));
      });
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I113-5',
  name: 'Cheese works',
  w: 12.8,
  d: 7.8,
  h: 4,
  shape: 'cut',
  floor: 'check',
  paper: 'plain',
  paint: { wall: 'cheese', floor: 'cream2', floor2: 'salmon' },
  says: [
    'Knock before you slice.',
    'I heard squeaking. The cheese says it wasn’t him.',
    'Say it. Go on. Everybody does. CHEESE.',
    'It’s nacho — no. I promised I wouldn’t.',
    'We don’t have mice. They have us.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.4, w: 2, h: 2.7, top: 'round', c: 'tomato' },
    { kind: 'window', wall: 'front', along: 3.4, w: 1.6, h: 1.6, up: 1, top: 'round' },
  ],
  pieces: [
    { p: 'in_i113_5_grater', at: [3.2, 0, 2.2], deg: -6, o: { h: 3.3 } },
    { p: 'in_i113_5_flat', wall: ['back', 0.1, 2.75], o: { r: 0.72, who: 'party', paper: 'mintice' } },
    { p: 'in_i113_5_flat', wall: ['back', 2.0, 2.45], o: { r: 0.62, who: 'reading', paper: 'icing' } },
    { p: 'in_i113_5_flat', wall: ['back', 3.6, 3.0], o: { r: 0.55, who: 'bath', paper: 'powder' } },
    { p: 'in_i113_5_flat', wall: ['back', -1.3, 3.2], o: { r: 0.4, who: 'out', paper: 'lilac' } },
    { p: 'in_i113_5_flat', wall: ['left', 0.1, 2.6], o: { r: 0.66, who: 'telly', paper: 'lilac' } },
    { p: 'in_i113_5_flat', wall: ['left', -1.7, 2.1], o: { r: 0.55, who: 'bed', paper: 'mint' } },
    { p: 'in_i113_5_belt', at: [-1.9, 0, 2.6], o: { w: 4.8 } },
    { p: 'in_i113_5_taster', at: [-3.6, 0, -0.5], deg: 8 },
    { p: 'in_i113_5_blue', at: [1.35, 0, -0.3], deg: 6 },
    { p: 'in_i113_5_lounger', at: [3.5, 0, -1.7], deg: -14 },
    { p: 'in_w1_lamp', at: [3.4, 0, -0.9], o: { drop: 0.7, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-2.9, 0, -0.8], o: { drop: 0.7, skin: 'one' } },
  ],
};
export default room;

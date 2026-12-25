import { catSitting } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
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
import { around, cloth, disc, eyes, flat, leaf, lit, matt, satin, shiny } from './_tower';

/** The gate: a round hole in the wall, with the moon in it, which is bigger than it should be. */
export const gate = piece({
  id: 'in_r223_5_gate',
  name: 'Moon in a round gate',
  shelf: 'lights',
  zero: 'wall',
  params: { r: size('How big the gate is', 1.5, 0.6, 2.4, 0.05), skin: skin('gold', 'Its rim') },
  build(o, m) {
    const r = o.r;
    const ring = (k: number, z: number, n = 40): V3[] =>
      Array.from({ length: n + 1 }, (_, i) => v(cos((i / n) * 6.28319) * k, sin((i / n) * 6.28319) * k, z));
    // Night, always, in there: it was painted in, for the days.
    m.part('navy', (t) => facing(t, ring(r, -0.01).slice(0, -1), [0, 0, -1]), { ...flat, gloss: 0 });
    m.part('snow', (t) => pipe(t, ring(r + 0.07, -0.05), 0.12, 8), satin);
    m.part(o.skin, (t) => pipe(t, ring(r - 0.06, -0.1), 0.03, 6), shiny);
    m.part(
      'bulb',
      (t) => {
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4;
          const q = r * (0.72 + 0.2 * ((i * 0.37) % 1));
          ball(t, cos(a) * q, sin(a) * q, -0.02, 0.018 + 0.01 * (i % 3), 1, 6, 3);
        }
      },
      { glow: 1, casts: false },
    );
    m.toy(
      {
        name: 'the moon',
        sound: 'chime',
        on: true,
        says: [
          '“Oh, hello. Am I in the way?”',
          '“A bit closer. No, you.”',
          '“I’m full. Thank you. I couldn’t manage another star.”',
          '“Shhh. Tides.”',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 9 }, () => {
          const R = r * 0.74;
          const [mx, my] = [-r * 0.08, -r * 0.14];
          m.part(
            'bulb',
            (t) => {
              const at = (k: number): V3[] =>
                ring(R * k, 0, 28).map(([x, y]) =>
                  v(x + mx, y + my, -0.03 - 0.3 * Math.sqrt(Math.max(0, 1 - k * k))),
                );
              cloth(t, [1, 0.94, 0.8, 0.6, 0.35, 0.001].map(at));
            },
            { glow: 0.95, casts: false },
          );
          const z = (x: number, y: number) => -0.03 - 0.3 * Math.sqrt(Math.max(0, 1 - x * x - y * y));
          m.part(
            'butter-',
            (t) => {
              for (const [x, y, q] of [
                [0.5, 0.5, 0.13],
                [-0.62, 0.3, 0.1],
                [-0.35, 0.68, 0.075],
                [0.62, -0.28, 0.09],
                [-0.5, -0.6, 0.12],
                [0.2, 0.75, 0.05],
              ] as const) {
                const zz = z(x, y);
                pipe(
                  t,
                  [v(mx + x * R, my + y * R, zz + 0.02), v(mx + x * R * 1.01, my + y * R * 1.01, zz - 0.012)],
                  q * R,
                  14,
                );
              }
            },
            { glow: 0.7, casts: false },
          );
          // Its face, half asleep.
          m.part(
            'umber',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend(
                    [mx + s * 0.34 * R, my + 0.1 * R, z(0.34, 0.1) - 0.012],
                    [mx + s * 0.23 * R, my - 0.02 * R, z(0.23, 0) - 0.02],
                    [mx + s * 0.12 * R, my + 0.1 * R, z(0.12, 0.1) - 0.012],
                    6,
                  ),
                  0.016,
                  5,
                );
              pipe(
                t,
                bend(
                  [mx + 0.2 * R, my - 0.24 * R, z(0.2, 0.24) - 0.012],
                  [mx, my - 0.42 * R, z(0, 0.36) - 0.024],
                  [mx - 0.2 * R, my - 0.24 * R, z(0.2, 0.24) - 0.012],
                  6,
                ),
                0.016,
                5,
              );
            },
            satin,
          );
          m.part(
            'icing',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  [
                    v(mx + s * 0.44 * R, my - 0.14 * R, z(0.44, 0.14) + 0.01),
                    v(mx + s * 0.445 * R, my - 0.142 * R, z(0.44, 0.14) - 0.014),
                  ],
                  0.085 * R,
                  12,
                );
            },
            { glow: 0.6, casts: false },
          );
        });
        m.lamp([r * 0.35, 0.1, -0.9], 'bulb', 1.35, 6);
        m.lamp([-r * 0.45, -0.3, -1.1], 'bulb', 0.9, 5);
      },
    );
  },
});

/** The bench across the bottom of it, where one sits with one's back to the moon, politely. */
export const bench = piece({
  id: 'in_r223_5_bench',
  name: 'Bench across the gate',
  shelf: 'seats',
  zero: 'back',
  params: { w: size('Width', 3.1, 1.2, 5, 0.1), skin: skin('tomato', 'Cushions') },
  build(o, m) {
    const w = o.w / 2;
    m.part(
      'wood',
      (t) => {
        soft(t, -w, w, 0.32, 0.4, -0.62, -0.02, 0.025);
        for (const x of [-w + 0.22, w - 0.22])
          pipe(t, bend([x, 0.34, -0.5], [x * 1.04, 0.16, -0.58], [x * 0.96, 0, -0.52], 4), 0.05, 6);
        soft(t, -w + 0.15, w - 0.15, 0.22, 0.33, -0.56, -0.5, 0.02);
      },
      { gloss: 0.6 },
    );
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < 3; i++)
          soft(
            t,
            -w + 0.08 + i * ((o.w - 0.16) / 3),
            -w + 0.04 + (i + 1) * ((o.w - 0.16) / 3),
            0.39,
            0.49,
            -0.6,
            -0.06,
            0.045,
          );
      },
      matt,
    );
    for (const x of [-0.8, 0, 0.8]) m.place([x * (o.w / 3.1), 0.48, -0.36], 'rest', 'sit');
  },
});

/** A ladder. It nearly reaches. It has been tried. */
export const ladder = piece({
  id: 'in_r223_5_ladder',
  name: 'Ladder that nearly reaches',
  shelf: 'storage',
  zero: 'wall',
  params: {
    h: size('How long', 2.5, 1, 4, 0.1),
    tip: size('Leaning', 8, -30, 30, 1),
    cat: skin('black', 'Who tried'),
  },
  build(o, m) {
    const h = o.h;
    m.at({ at: [0, 0, -0.86], tip: o.tip, lean: 13 }, () => {
      m.part(
        'larch',
        (t) => {
          for (const s of [-1, 1]) pipe(t, [v(s * 0.24, 0, 0), v(s * 0.2, h, 0)], 0.032, 6);
          const n = Math.round(h / 0.27);
          for (let i = 1; i < n; i++)
            if (i !== n - 2) pipe(t, [v(-0.23, i * 0.27, 0), v(0.23, i * 0.27, 0)], 0.022, 5);
            else pipe(t, [v(-0.22, i * 0.27, 0), v(0.05, i * 0.27 - 0.07, 0)], 0.022, 5);
        },
        { gloss: 0.4 },
      );
      // Up at the top of it, stretching.
      m.toy(
        {
          name: 'ladder',
          kind: 'once',
          secs: 2.6,
          sound: 'meow',
          says: [
            'One more rung. One. More. Rung.',
            'It was long enough last month. It’s waxing.',
            'He only wants to know if it’s cheese.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0.03, 0.14, 0], every: 0.9 }, () =>
            m.at({ at: [0, h - 0.36, -0.03], deg: 168, scale: 1.35 }, () => {
              catSitting(m, o.cat);
              m.part(
                o.cat,
                (t) =>
                  pipe(
                    t,
                    [v(-0.06, 0.18, -0.06), v(-0.14, 0.36, -0.1), v(-0.16, 0.52, -0.1)],
                    [0.04, 0.032, 0.036],
                    6,
                  ),
                matt,
              );
            }),
          ),
      );
    });
  },
});

/** A net, for the moon. You would need a run at it. */
export const net = piece({
  id: 'in_r223_5_net',
  name: 'Net for the moon',
  shelf: 'fun',
  zero: 'wall',
  params: {
    h: size('How long', 2.1, 1, 3, 0.1),
    tip: size('Leaning', -12, -40, 40, 1),
    skin: skin('coral', 'Handle'),
  },
  build(o, m) {
    const h = o.h;
    m.toy(
      {
        name: 'net',
        kind: 'once',
        secs: 2.2,
        sound: 'swish',
        says: ['Swish! …Missed. It moved.', 'Caught: two moths and a Tuesday.', 'For smaller moons.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.13, every: 0.7 }, () =>
          m.at({ at: [0, 0.02, -0.32], tip: o.tip, lean: 7 }, () => {
            m.part(o.skin, (t) => pipe(t, [v(0, 0, 0), v(0, h - 0.6, 0)], 0.028, 7), satin);
            const c: V3 = [0, h - 0.28, 0];
            const ring = (k: number, y: number, z: number): V3[] =>
              Array.from({ length: 17 }, (_, i) =>
                v(c[0] + cos(i * 0.3927) * 0.32 * k, c[1] + sin(i * 0.3927) * 0.32 * k + y, z),
              );
            m.part('gold', (t) => pipe(t, ring(1, 0, 0), 0.02, 5), shiny);
            m.part(
              'snow',
              (t) => {
                for (const [k, y, z] of [
                  [0.92, -0.05, -0.14],
                  [0.72, -0.13, -0.28],
                  [0.42, -0.24, -0.4],
                ] as const)
                  pipe(t, ring(k, y, z), 0.007, 3);
                for (let i = 0; i < 12; i++) {
                  const a = i * 0.5236;
                  const q = (k: number, y: number, z: number): V3 =>
                    v(cos(a) * 0.32 * k, c[1] + sin(a) * 0.32 * k + y, z);
                  pipe(
                    t,
                    [
                      q(1, 0, 0),
                      q(0.92, -0.05, -0.14),
                      q(0.72, -0.13, -0.28),
                      q(0.42, -0.24, -0.4),
                      q(0.05, -0.32, -0.46),
                    ],
                    0.006,
                    3,
                  );
                }
              },
              { ...matt, casts: false },
            );
            // It did get a star, once.
            m.part('sunflower', (t) => ball(t, 0.02, c[1] - 0.33, -0.36, 0.07, 1, 8, 5), lit);
          }),
        ),
    );
  },
});

/** A round pool, with the other moon in it. A frog keeps it. */
export const pond = piece({
  id: 'in_r223_5_pond',
  name: 'Pond with a moon in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.85, 0.5, 1.6, 0.05) },
  build(o, m) {
    const r = o.r;
    m.solidRound(0, 0, r, 0.3);
    m.part(
      'stone',
      (t) => around(15, (c, s, i) => ball(t, c * r, 0.09, s * r, 0.17 + 0.03 * (i % 3), 0.72, 8, 5)),
      matt,
    );
    m.part('navy', (t) => disc(t, 0, 0.1, 0, r - 0.04, 24), { gloss: 1, casts: false });
    m.part(
      'leaf',
      (t) => {
        for (const [x, z, q] of [
          [0.42, 0.3, 0.2],
          [-0.45, 0.32, 0.16],
          [0.5, -0.12, 0.13],
        ] as const) {
          const pad = Array.from({ length: 14 }, (_, i) => {
            const a = 0.35 + (i / 13) * 5.6;
            return v(x * r + cos(a) * q, 0.116, z * r + sin(a) * q);
          });
          facing(t, [v(x * r, 0.116, z * r), ...pad], [0, 1, 0]);
        }
      },
      satin,
    );
    m.part(
      'icing',
      (t) => {
        around(6, (c, s) =>
          leaf(
            t,
            [
              v(-0.45 * r, 0.12, 0.32 * r),
              v(-0.45 * r + c * 0.06, 0.2, 0.32 * r + s * 0.06),
              v(-0.45 * r + c * 0.13, 0.23, 0.32 * r + s * 0.13),
            ],
            0.08,
            [-s, 0, c],
          ),
        );
      },
      satin,
    );
    m.toy(
      {
        name: 'moon in the pond',
        on: true,
        sound: 'splash',
        says: [
          'This one you can reach.',
          'Don’t splash. You’ll wrinkle it.',
          'Ribbit. (He says it’s taken.)',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0.05, 0, 0.03], every: 5 }, () => {
          m.part('bulb', (t) => disc(t, 0, 0.108, -0.1, r * 0.4, 20), { glow: 0.85, casts: false });
          m.part(
            'butter-',
            (t) => {
              disc(t, 0.12, 0.112, -0.16, r * 0.07, 9);
              disc(t, -0.1, 0.112, -0.02, r * 0.09, 9);
            },
            { glow: 0.6, casts: false },
          );
        });
        m.lamp([0, 0.4, -0.2], 'bulb', 0.55, 2.4);
      },
    );
    m.toy(
      {
        name: 'frog',
        kind: 'once',
        secs: 1.4,
        sound: 'quack',
        says: ['Ribbit. It was a quack; he’s learning.', 'He was a prince. The hours were terrible.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.35, 0], every: 0.7 }, () =>
          m.at({ at: [0.42 * r, 0.115, 0.3 * r], deg: 20, scale: 1.3 }, () => {
            m.part(
              'lettuce',
              (t) => {
                ball(t, 0, 0.06, 0.02, 0.085, 0.8, 9, 5);
                ball(t, 0, 0.115, -0.05, 0.07, 0.75, 9, 5);
                for (const s of [-1, 1]) {
                  ball(t, s * 0.04, 0.165, -0.05, 0.03, 1, 7, 4);
                  ball(t, s * 0.085, 0.035, 0.04, 0.045, 0.8, 7, 4);
                }
              },
              satin,
            );
            eyes(m, 0.04, 0.17, -0.07, 0.022);
            m.part(
              'ink',
              (t) =>
                pipe(t, bend([0.045, 0.105, -0.1], [0, 0.09, -0.125], [-0.045, 0.105, -0.1], 4), 0.006, 4),
              shiny,
            );
          }),
        ),
    );
  },
});

/** Paper lanterns, small moons, on a branch. */
export const lanterns = piece({
  id: 'in_r223_5_lamp',
  name: 'Blossom branch with lanterns',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('How tall', 2.4, 1.2, 3.4, 0.1),
    n: count('Lanterns', 3, 1, 5),
    skin: skin('bulb', 'Light'),
    c: skin('icing', 'Blossom'),
  },
  build(o, m) {
    const h = o.h;
    m.part(
      'navy',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.18, 0), p(0.27, 0.2), p(0.24, 0.42), p(0.27, 0.46), p(0.22, 0.46), p(0, 0.4)],
          14,
        ),
      shiny,
    );
    const way = bend([0, 0.4, 0], [0.15, h * 0.85, 0], [-0.95, h, -0.3], 10);
    const twig = bend([0.04, h * 0.55, 0], [0.35, h * 0.8, -0.1], [0.6, h * 0.92, -0.25], 6);
    m.part(
      'umber',
      (t) => {
        pipe(t, way, [0.075, 0.068, 0.06, 0.054, 0.048, 0.042, 0.036, 0.03, 0.024, 0.018, 0.012], 6);
        pipe(t, twig, [0.04, 0.034, 0.028, 0.022, 0.018, 0.014, 0.01], 5);
      },
      matt,
    );
    for (const q of [0, 1])
      m.part(
        q ? `${o.c}+` : o.c,
        (t) => {
          [...way.slice(4), ...twig.slice(2)].forEach(([x, y, z], i) => {
            for (let k = q; k < 5; k += 2) {
              const a = k * 2.4 + i;
              ball(
                t,
                x + cos(a) * 0.11,
                y + 0.05 + sin(a) * 0.08,
                z + cos(a * 1.7) * 0.1,
                0.075 - 0.008 * (k % 3),
                0.85,
                6,
                4,
              );
            }
          });
        },
        matt,
      );
    m.toy(
      {
        name: 'lanterns',
        sound: 'match',
        dusk: true,
        says: ['Practice moons.', 'One for you, one for me, one for the frog.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const q = i === 1 ? twig[6]! : way[10 - i * 2]!;
          const d = 0.42 + 0.14 * (i % 2);
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [q[0], q[1], q[2]], by: 0.06, every: 2.6 + i * 0.3 },
            () => {
              m.part('ink', (t) => pipe(t, [v(q[0], q[1], q[2]), v(q[0], q[1] - d + 0.18, q[2])], 0.006, 3), {
                casts: false,
              });
              m.part(o.skin, (t) => ball(t, q[0], q[1] - d, q[2], 0.17, 0.92, 13, 8), {
                glow: 0.9,
                casts: false,
              });
              m.part(
                'tomato',
                (t) => {
                  drum(t, q[0], q[2], q[1] - d + 0.14, q[1] - d + 0.18, 0.07, 10, 0.008);
                  drum(t, q[0], q[2], q[1] - d - 0.18, q[1] - d - 0.145, 0.07, 10, 0.008);
                  pipe(
                    t,
                    [v(q[0], q[1] - d - 0.18, q[2]), v(q[0], q[1] - d - 0.32, q[2])],
                    [0.012, 0.022],
                    5,
                  );
                },
                satin,
              );
            },
          );
        }
        m.lamp([-0.6, h - 0.55, -0.6], o.skin, 1.2, 4.8);
      },
    );
  },
});

/** Raked pebbles, in rings, as if something round had dropped into them. */
export const gravel = piece({
  id: 'in_r223_5_floor',
  name: 'Raked rings',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 2.3, 1, 5, 0.1), n: count('Rings', 4, 1, 8), skin: skin('lavender') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const q = o.r * (1 - i * 0.17);
          const N = 40;
          cloth(t, [
            Array.from({ length: N + 1 }, (_, k) =>
              v(cos((k / N) * 6.28319) * q, 0.009, sin((k / N) * 6.28319) * q),
            ),
            Array.from({ length: N + 1 }, (_, k) =>
              v(cos((k / N) * 6.28319) * (q - 0.1), 0.009, sin((k / N) * 6.28319) * (q - 0.1)),
            ),
          ]);
        }
      },
      flat,
    );
  },
});

/** Moon gate: the moon looks in, stays for supper, and has never once been any trouble. */
const room: RoomRecipe = {
  v: 1,
  id: 'R223-5',
  name: 'Moon gate',
  w: 9.4,
  d: 6.4,
  h: 3.6,
  floor: 'boards',
  paper: 'plain',
  paint: {
    wall: 'dusk',
    floor: 'birch',
    floor2: 'cream',
    trim: 'snow',
    wood: 'mahogany',
    one: 'navy',
    two: 'tomato',
    three: 'gold',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.3, w: 1.2, h: 2.4, top: 'round', c: 'tomato' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.6, h: 1.3 },
    { kind: 'window', wall: 'left', along: -1.3, w: 1.3, h: 1.3, up: 1.3, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 'left', along: 1.2, w: 1.3, h: 1.3, up: 1.3, top: 'round', bars: 'cross' },
  ],
  pieces: [
    { p: 'in_r223_5_gate', wall: ['back', 0.25, 1.98], o: { r: 1.5 } },
    { p: 'in_r223_5_bench', wall: ['back', 0.25], o: { w: 3 } },
    { p: 'in_r223_5_ladder', wall: ['back', -1.75, 0], o: { h: 2.5, tip: -9 } },
    { p: 'in_r223_5_net', wall: ['back', 2.1, 0], o: { h: 2.2, tip: 6 } },
    { p: 'in_r223_5_lamp', at: [3.72, 0, 2.35], deg: 180, o: { h: 2.6 } },
    { p: 'in_r223_5_pond', at: [-1.15, 0, 0.05], o: { r: 0.8 } },
    { p: 'in_r223_5_floor', at: [-1.15, 0, 0.05], o: { r: 1.9, n: 4 } },
    {
      p: 'in_bed',
      wall: ['back', 3.6],
      o: { w: 1.6, l: 1.9, quilt: 'navy', pattern: 'dots', head: 'round', skin: 'mahogany' },
    },
    { p: 'in_counter', wall: ['left', -1.05], o: { w: 1.8, skin: 'two', has: 'both' } },
    { nook: 'table', at: [2.15, 0, -1.65] },
    { p: 'in_pendant', at: [2.15, 0, -1.65], o: { kind: 'paper', drop: 1.5, skin: 'bulb', power: 1.2 } },
    { nook: 'bed', wall: ['right', 0.15] },
    { nook: 'bed', wall: ['right', 1.75] },
    { nook: 'fond', at: [0.75, 0, -0.75], deg: -10 },
    { nook: 'pet', at: [-0.75, 0, -2.1], deg: 10 },
    { p: 'in_doormat', at: [0.3, 0, -2.75] },
  ],
};
export default room;

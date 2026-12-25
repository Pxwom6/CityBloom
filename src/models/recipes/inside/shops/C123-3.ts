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
  type V3,
} from '../../../../inside/shapes';
import { appears, flat, shiny, TAU } from './_highstreet';

/** The clock corner: under the tower, where it's always five to three, except on the one that's right. */

/** Which way a hand points, for somebody looking at the clock. */
const hand = (turns: number): P2 => p(-sin(turns * TAU), cos(turns * TAU));

/** A clock's face, its middle at (x, y), its front at z. */
function face(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  r: number,
  hour: number,
  minute: number,
  c = 'snow',
  rim = 'gold',
): void {
  m.part(c, (t) => board(t, round(16, r, x, y), z, 0.03), { gloss: 0.4 });
  m.part(
    rim,
    (t) =>
      pipe(
        t,
        Array.from({ length: 17 }, (_, i) => v(x + cos((i / 16) * TAU) * r, y + sin((i / 16) * TAU) * r, z)),
        r * 0.09,
        4,
      ),
    shiny,
  );
  m.part(
    'ink',
    (t) => {
      for (let i = 0; i < 4; i++) {
        const [a, b] = hand(i / 4);
        board(t, round(5, r * 0.06, x + a * r * 0.76, y + b * r * 0.76), z - 0.008, 0.008);
      }
      const [hx, hy] = hand((hour + minute / 60) / 12);
      const [mx, my] = hand(minute / 60);
      pipe(t, [v(x, y, z - 0.02), v(x + hx * r * 0.45, y + hy * r * 0.45, z - 0.02)], r * 0.055, 4);
      pipe(t, [v(x, y, z - 0.025), v(x + mx * r * 0.72, y + my * r * 0.72, z - 0.025)], r * 0.04, 4);
    },
    flat,
  );
}

/** A cog, its middle on the origin. */
function cog(m: RoomMaker, c: string, r: number, teeth: number, z: number): void {
  const q: P2[] = [];
  for (let i = 0; i < teeth; i++)
    for (const [u, k] of [
      [0, 0.9],
      [0.22, 1.06],
      [0.5, 1.06],
      [0.72, 0.9],
    ] as const)
      q.push(p(cos(((i + u) / teeth) * TAU) * r * k, sin(((i + u) / teeth) * TAU) * r * k));
  m.part(c, (t) => board(t, q, z, 0.12), shiny);
  m.part(
    `${c}-`,
    (t) => {
      for (let i = 0; i < 5; i++)
        board(
          t,
          round(9, r * 0.19, cos((i / 5) * TAU) * r * 0.55, sin((i / 5) * TAU) * r * 0.55),
          z - 0.012,
          0.012,
        );
    },
    { gloss: 0.4 },
  );
  m.part('tomato', (t) => ball(t, 0, 0, z - 0.02, r * 0.17, 0.8, 9, 5), shiny);
}

/** The long pendulum, down from the tower, and its skittles. */
export const pendulum = piece({
  id: 'in_c123_3_pendulum',
  name: 'Long pendulum and skittles',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'own',
  params: { r: size('Ring', 1.4, 0.8, 2.4, 0.05), n: count('Skittles', 10, 4, 16), skin: skin('brickred') },
  build(o, m) {
    const f = -m.high;
    m.part(o.skin, (t) => drum(t, 0, 0, f, f + 0.12, o.r + 0.22, 36, 0.03), { gloss: 0.5 });
    m.part('gold', (t) => hoop(t, 0, f + 0.12, 0, o.r + 0.2, 0.025, 36, 5), shiny);
    m.part('snow', (t) => drum(t, 0, 0, f + 0.12, f + 0.128, o.r * 0.72, 28, 0), { gloss: 0.4 });
    m.part(
      'gold',
      (t) => {
        soft(t, -0.32, 0.32, -0.08, 0, -0.32, 0.32, 0.02);
        ball(t, 0, -0.1, 0, 0.12, 1, 10, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'long pendulum',
        on: true,
        sound: 'whee',
        says: [
          'It’s been swinging since Tuesday. Which Tuesday? Exactly.',
          'The mouse pays by the hour.',
          'Mind the — never mind. It’ll be back.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, -0.1, 0], by: 0.27, every: 2.6 }, () => {
          const y = f + 0.62;
          m.part('gold', (t) => pipe(t, [v(0, -0.12, 0), v(0, y + 0.3, 0)], 0.028, 6), shiny);
          m.part(
            'gold',
            (t) => {
              lathe(
                t,
                [
                  p(0, y - 0.38),
                  p(0.05, y - 0.34),
                  p(0.09, y - 0.24),
                  p(0.3, y - 0.1),
                  p(0.34, y + 0.04),
                  p(0.28, y + 0.18),
                  p(0.1, y + 0.28),
                  p(0.05, y + 0.34),
                ],
                20,
              );
            },
            shiny,
          );
          m.part('tomato', (t) => hoop(t, 0, y + 0.03, 0, 0.335, 0.03, 20, 5), { gloss: 0.6 });
          // The mouse. It's his third go.
          m.part(
            'mist',
            (t) => {
              ball(t, 0.12, y + 0.42, 0, 0.13, 1.15, 10, 6);
              ball(t, 0.12, y + 0.62, -0.03, 0.1, 0.95, 10, 6);
              for (const s of [-1, 1]) {
                ball(t, 0.12 + s * 0.1, y + 0.72, 0, 0.06, 1, 8, 4);
                pipe(t, [v(0.12 + s * 0.1, y + 0.48, -0.03), v(0.02, y + 0.5 + s * 0.05, -0.04)], 0.025, 5);
              }
              pipe(t, bend([0.2, y + 0.34, 0.05], [0.45, y + 0.3, 0.1], [0.5, y + 0.6, 0.12], 5), 0.014, 4);
            },
            { gloss: 0.1 },
          );
          m.part(
            'flamingo',
            (t) => {
              ball(t, 0.12, y + 0.6, -0.135, 0.022, 1, 6, 4);
              for (const s of [-1, 1]) ball(t, 0.12 + s * 0.1, y + 0.72, -0.045, 0.034, 1, 6, 3);
            },
            { gloss: 0.4 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, 0.12 + s * 0.04, y + 0.645, -0.115, 0.014, 1, 5, 3);
            },
            shiny,
          );
        });
      },
    );
    // Skittles, where the hours should be: it knocks one down each time the world goes round a bit.
    m.toy(
      {
        name: 'skittles',
        kind: 'once',
        secs: 1.6,
        sound: 'match',
        says: ['One down. Only eleven hours to go.', 'It never misses. It just takes all day.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const a = ((i + 0.5) / o.n) * TAU;
          const [x, z] = [cos(a) * o.r, sin(a) * o.r];
          const lying = i === 0;
          m.move(
            {
              k: 'swing',
              axis: [sin(a), 0, -cos(a)],
              at: [x, f + 0.12, z],
              by: 0.22,
              every: 0.4 + (i % 3) * 0.08,
            },
            () =>
              m.at(
                lying ? { at: [x + 0.02, f + 0.2, z - 0.05], tip: 90, deg: 20 } : { at: [x, f + 0.12, z] },
                () => {
                  m.part(
                    'snow',
                    (t) =>
                      lathe(
                        t,
                        [
                          p(0, 0),
                          p(0.055, 0),
                          p(0.085, 0.12),
                          p(0.07, 0.22),
                          p(0.035, 0.29),
                          p(0.05, 0.36),
                          p(0.03, 0.42),
                          p(0, 0.43),
                        ],
                        9,
                      ),
                    { gloss: 0.8 },
                  );
                  m.part(i % 2 ? 'tomato' : 'verdigris', (t) => hoop(t, 0, 0.29, 0, 0.036, 0.016, 9, 4), {
                    gloss: 0.5,
                  });
                },
              ),
          );
        }
      },
    );
    m.solidRound(0, 0, o.r + 0.1, 0.9);
    m.place([o.r * 0.7 + 0.4, f, -o.r - 0.35], 'watch', 'stand', 160);
    m.place([-o.r * 0.6 - 0.4, f, -o.r - 0.4], 'watch', 'stand', 205);
  },
});

/** The clocks on the wall. Five to three, the lot of them, and one that's gone to lunch. */
export const clocks = piece({
  id: 'in_c123_3_clocks',
  name: 'Wall of clocks',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 4.6, 2, 9, 0.1), h: size('Height', 2.4, 1.2, 4, 0.1) },
  build(o, m) {
    const cols = Math.round(o.w / 0.92);
    const rows = Math.round(o.h / 0.8);
    const cs = ['tomato', 'sunflower', 'verdigris', 'navy', 'coral', 'pine', 'plum', 'marigold', 'teal'];
    const lost = Math.floor((cols * rows) / 2) + 1;
    m.toy(
      {
        name: 'wall of clocks',
        kind: 'once',
        secs: 2.4,
        sound: 'chime',
        says: [
          'Five to three. Five to three. Five to three. Lunch.',
          'We’ve got every time you like, so long as it’s five to three.',
          'That one’s right. We’re having it looked at.',
        ],
      },
      () => {
        for (let i = 0; i < cols * rows; i++) {
          const [c, r] = [i % cols, Math.floor(i / cols)];
          const x = (c - (cols - 1) / 2) * 0.92 + (r % 2 ? 0.14 : -0.14);
          const y = 0.45 + r * 0.8 + ((c * 3) % 4) * 0.04;
          const k = (i * 5 + r) % 6;
          const s = 0.24 + ((i * 7) % 4) * 0.025;
          const colour = cs[(i * 4 + r) % 9]!;
          m.move(
            {
              k: 'swing',
              axis: [0, 0, 1],
              at: [x, y + s, 0],
              by: i % 2 ? 0.1 : -0.1,
              every: 0.32 + (i % 4) * 0.05,
            },
            () => {
              m.part(
                colour,
                (t) => {
                  if (k === 0) board(t, round(20, s * 1.25, x, y), -0.09, 0.08, 0.015);
                  else if (k === 1)
                    soft(t, x - s * 1.2, x + s * 1.2, y - s * 1.2, y + s * 1.2, -0.09, 0, 0.03);
                  else if (k === 2) board(t, star(12, s * 1.55, s * 1.12, x, y), -0.08, 0.07);
                  else if (k === 3)
                    board(
                      t,
                      [
                        p(x - s * 1.15, y - s * 1.2),
                        p(x + s * 1.15, y - s * 1.2),
                        p(x + s * 1.15, y + s * 0.8),
                        p(x, y + s * 1.8),
                        p(x - s * 1.15, y + s * 0.8),
                      ],
                      -0.09,
                      0.08,
                      0.015,
                    );
                  else if (k === 4)
                    for (let q = 0; q < 7; q++)
                      ball(
                        t,
                        x + cos((q / 7) * TAU) * s * 1.1,
                        y + sin((q / 7) * TAU) * s * 1.1,
                        -0.05,
                        s * 0.45,
                        1,
                        7,
                        4,
                      );
                  else board(t, round(8, s * 1.35, x, y), -0.09, 0.08, 0.015);
                },
                { gloss: 0.6 },
              );
              if (i === lost) face(m, x, y, -0.12, s, 1, 10, 'butter');
              else face(m, x, y, -0.12, s, 2, 55, 'snow', k === 4 ? 'tomato' : 'gold');
              if (k === 1 || k === 3)
                m.part(
                  'gold',
                  (t) => {
                    pipe(t, [v(x, y - s * 1.2, -0.05), v(x, y - s * 1.75, -0.05)], 0.012, 4);
                    ball(t, x, y - s * 1.85, -0.05, s * 0.2, 1, 7, 4);
                  },
                  shiny,
                );
            },
          );
        }
      },
    );
  },
});

/** The works. All the time in the building comes down through here. */
export const works = piece({
  id: 'in_c123_3_works',
  name: 'Tower clock’s works',
  shelf: 'show',
  zero: 'wall',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'works',
        on: true,
        sound: 'clunk',
        says: [
          'That cog does the hours. That one does the minutes. That one’s just keen.',
          'Oil it on Mondays. It eats the oil can.',
          'If you hear a bong, that’s us. If you hear a “bo—”, run.',
        ],
      },
      () => {
        m.at({ scale: o.s }, () => {
          for (const [x, y, r, n, c, way, z] of [
            [0, 0, 0.85, 18, 'copper', 1, -0.2],
            [1.12, 0.72, 0.5, 11, 'gold', -1, -0.2],
            [-0.95, 1.0, 0.56, 12, 'brass', -1, -0.2],
            [-0.05, 1.45, 0.42, 9, 'gold', 1, -0.36],
            [1.05, -0.55, 0.36, 8, 'brass', -1, -0.2],
          ] as const)
            m.move({ k: 'spin', axis: [0, 0, 1], at: [x, y, 0], rate: (way * 1.6) / n }, () =>
              m.at({ at: [x, y, 0] }, () => cog(m, c, r, n, z)),
            );
          // The shaft, up to the hands outside.
          m.part(
            'verdigris',
            (t) => {
              pipe(t, [v(-0.05, 1.45, -0.18), v(-0.05, 2.6, -0.18)], 0.06, 7);
              for (const y of [1.95, 2.3]) drum(t, -0.05, -0.18, y, y + 0.07, 0.12, 9, 0.015);
              for (const [x, y] of [
                [0, 0],
                [1.12, 0.72],
                [-0.95, 1.0],
                [1.05, -0.55],
              ] as const)
                pipe(t, [v(x, y, 0), v(x, y, -0.16)], 0.08, 7);
            },
            { gloss: 0.7 },
          );
        });
      },
    );
    m.place([0.2, 0, -1.0], 'work', 'work', 180);
  },
});

/** Cuckoos: union rules. Every hour, on the hour; a cup of tea, off it. */
export const cuckoos = piece({
  id: 'in_c123_3_cuckoos',
  name: 'Cuckoos’ tea break',
  shelf: 'show',
  zero: 'back',
  params: { n: count('Cuckoos', 3, 1, 5) },
  build(o, m) {
    const w = o.n * 0.86;
    const cs = ['pine', 'brickred', 'verdigris', 'navy', 'plum'];
    const bs = ['pool', 'sunflower', 'flamingo', 'leaf', 'coral'];
    // Their clocks, doors open, nobody in.
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * 0.86;
      const y = 2.15 + (i % 2) * 0.22;
      m.part(
        cs[i % 5]!,
        (t) => {
          soft(t, x - 0.28, x + 0.28, y - 0.32, y + 0.34, -0.26, 0, 0.02);
        },
        { gloss: 0.4 },
      );
      m.part(
        i % 2 ? 'sunflower' : 'tomato',
        (t) => {
          for (const s of [-1, 1])
            board(
              t,
              [p(x, y + 0.66), p(x + s * 0.42, y + 0.3), p(x + s * 0.42, y + 0.22), p(x, y + 0.56)],
              -0.34,
              0.34,
            );
        },
        { gloss: 0.4 },
      );
      m.part(
        'soot',
        (t) =>
          board(
            t,
            [
              p(x - 0.085, y + 0.14),
              p(x + 0.085, y + 0.14),
              p(x + 0.085, y + 0.3),
              p(x, y + 0.38),
              p(x - 0.085, y + 0.3),
            ],
            -0.268,
            0.01,
          ),
        flat,
      );
      m.part(
        'snow',
        (t) => {
          for (const s of [-1, 1])
            t.push(
              x + s * 0.085,
              y + 0.14,
              -0.27,
              x + s * 0.2,
              y + 0.14,
              -0.35,
              x + s * 0.2,
              y + 0.3,
              -0.35,
              x + s * 0.085,
              y + 0.14,
              -0.27,
              x + s * 0.2,
              y + 0.3,
              -0.35,
              x + s * 0.085,
              y + 0.3,
              -0.27,
              x + s * 0.2,
              y + 0.3,
              -0.35,
              x + s * 0.2,
              y + 0.14,
              -0.35,
              x + s * 0.085,
              y + 0.14,
              -0.27,
              x + s * 0.085,
              y + 0.3,
              -0.27,
              x + s * 0.2,
              y + 0.3,
              -0.35,
              x + s * 0.085,
              y + 0.14,
              -0.27,
            );
        },
        { gloss: 0.4 },
      );
      face(m, x, y - 0.1, -0.275, 0.17, 2, 55);
      m.part(
        'oak',
        (t) => {
          for (const s of [-1, 1]) {
            pipe(
              t,
              [v(x + s * 0.12, y - 0.32, -0.13), v(x + s * 0.12, y - 0.62 - (s > 0 ? 0.12 : 0), -0.13)],
              0.008,
              3,
            );
            ball(t, x + s * 0.12, y - 0.7 - (s > 0 ? 0.12 : 0), -0.13, 0.05, 1.6, 7, 4);
          }
        },
        { gloss: 0.3 },
      );
    }
    // The table, the pot, and them.
    m.part(
      'birch',
      (t) => {
        soft(t, -w / 2, w / 2, 0.6, 0.66, -0.95, -0.4, 0.02);
        for (const a of [-1, 1])
          for (const z of [-0.88, -0.47])
            pipe(t, [v(a * (w / 2 - 0.1), 0, z), v(a * (w / 2 - 0.1), 0.6, z)], 0.03, 6);
      },
      { gloss: 0.4 },
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -w / 2 - 0.03, w / 2 + 0.03, 0.66, 0.675, -0.98, -0.37, 0.004);
        soft(t, -w / 2 - 0.03, w / 2 + 0.03, 0.46, 0.67, -0.985, -0.97, 0.004);
      },
      { gloss: 0.05 },
    );
    m.part(
      'tomato',
      (t) => {
        for (let i = 0; i < 8; i++)
          board(t, round(6, 0.03, ((i + 0.5) / 8 - 0.5) * w, 0.53 + (i % 2) * 0.06), -0.992, 0.008);
        lathe(
          t,
          [p(0, 0.675), p(0.1, 0.675), p(0.14, 0.76), p(0.1, 0.87), p(0.03, 0.89), p(0.03, 0.93), p(0, 0.94)],
          12,
          0.02,
          -0.82,
        );
        pipe(t, bend([-0.1, 0.75, -0.82], [-0.2, 0.75, -0.82], [-0.22, 0.88, -0.82], 4), 0.02, 5);
      },
      { gloss: 0.8 },
    );
    m.toy(
      {
        name: 'cuckoos',
        kind: 'once',
        secs: 2.8,
        sound: 'cuckoo',
        says: [
          'Cuckoo! — Not yet, Brian. — Sorry.',
          'We’re on our break. It’s five to three. It’s always five to three.',
          'Who’s doing three o’clock? — I did it yesterday.',
          'Milk? — Cuckoo. — One lump or cuckoo?',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = (i - (o.n - 1) / 2) * 0.86 + 0.12;
          m.move({ k: 'bob', way: [0, 0.42, 0], every: 0.44 + i * 0.07 }, () => {
            const c = bs[i % 5]!;
            m.part(
              c,
              (t) => {
                ball(t, x, 0.86, -0.56, 0.135, 1.05, 11, 7);
                ball(t, x, 1.05, -0.61, 0.105, 0.95, 11, 7);
                for (const s of [-1, 1])
                  pipe(t, [v(x + s * 0.11, 0.92, -0.56), v(x + s * 0.17, 0.82, -0.66)], [0.055, 0.02], 6);
                pipe(t, [v(x, 0.82, -0.46), v(x, 0.9, -0.3)], [0.06, 0.02], 6);
                for (let q = 0; q < 3; q++)
                  pipe(t, [v(x, 1.13, -0.6), v(x + (q - 1) * 0.05, 1.23, -0.58)], [0.018, 0.006], 4);
              },
              { gloss: 0.2 },
            );
            m.part('marigold', (t) => pipe(t, [v(x, 1.04, -0.7), v(x, 1.03, -0.8)], [0.035, 0.004], 6), {
              gloss: 0.6,
            });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, x + s * 0.045, 1.08, -0.695, 0.015, 1.2, 6, 4);
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                lathe(t, [p(0, 0.68), p(0.025, 0.68), p(0.045, 0.75)], 9, x - 0.16, -0.74);
                hoopUp(t, x - 0.21, 0.715, -0.74, 0.018);
              },
              { gloss: 0.8 },
            );
            if (i === 0)
              m.part(
                'ink',
                (t) => {
                  // The foreman. Bowler hat.
                  drum(t, x, -0.6, 1.13, 1.145, 0.12, 12, 0.004);
                  dome(t, x, 1.14, -0.6, 0.085, 0.09, 11, 3);
                },
                { gloss: 0.3 },
              );
          });
        }
      },
    );
    m.solid(-w / 2, w / 2, -0.95, -0.4, 1.1);
    m.place([-w * 0.3, 0, -1.6], 'watch', 'stand', 180);
  },
});
function hoopUp(t: number[], x: number, y: number, z: number, r: number): void {
  pipe(
    t,
    Array.from({ length: 8 }, (_, i) => v(x + cos((i / 7) * TAU) * r, y + sin((i / 7) * TAU) * r, z)),
    0.007,
    3,
  );
}

/** Grandfather. That's his moustache. It's twenty past eight. */
export const family = piece({
  id: 'in_c123_3_family',
  name: 'Clock family',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Grandfather', 2.2, 1.6, 3, 0.1), a: skin('oak'), b: skin('coral', 'Grandmother') },
  build(o, m) {
    const eyes = (x: number, y: number, z: number, r: number, shut: boolean) =>
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1]) {
            if (shut)
              pipe(
                t,
                bend(
                  [x + s * r * 0.55, y, z],
                  [x + s * r * 0.35, y - r * 0.18, z],
                  [x + s * r * 0.15, y, z],
                  4,
                ),
                r * 0.045,
                4,
              );
            else ball(t, x + s * r * 0.34, y, z, r * 0.11, 1.25, 7, 4);
          }
        },
        flat,
      );
    const case_ = (c: string, x: number, h: number, w: number) => {
      m.part(
        c,
        (t) => {
          soft(t, x - w * 0.62, x + w * 0.62, 0.06, h * 0.2, -0.26, 0.26, 0.03, true);
          soft(t, x - w * 0.45, x + w * 0.45, h * 0.2, h * 0.68, -0.21, 0.21, 0.02);
          soft(t, x - w * 0.62, x + w * 0.62, h * 0.68, h * 0.96, -0.27, 0.25, 0.03);
          board(
            t,
            [
              p(x - w * 0.62, h * 0.95),
              p(x + w * 0.62, h * 0.95),
              p(x + w * 0.4, h * 1.02),
              p(x, h * 1.06),
              p(x - w * 0.4, h * 1.02),
            ],
            -0.25,
            0.46,
            0.02,
          );
        },
        { gloss: 0.5 },
      );
      m.part('soot', (t) => soft(t, x - w * 0.3, x + w * 0.3, h * 0.25, h * 0.64, -0.218, -0.2, 0.01), flat);
    };
    const { h } = o;
    m.toy(
      {
        name: 'grandfather',
        kind: 'once',
        secs: 3,
        sound: 'gong',
        says: [
          'Bong. In my day there were more hours in it.',
          'That’s not a moustache. That’s twenty past eight.',
          'I’m not asleep. I’m striking later.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.62, 0, 0], by: 0.05, every: 1.1 }, () => {
          case_(o.a, 0.62, h, 0.62);
          const y = h * 0.82;
          m.part('butter', (t) => board(t, round(20, 0.26, 0.62, y), -0.31, 0.04), { gloss: 0.4 });
          m.part(
            'gold',
            (t) =>
              pipe(
                t,
                Array.from({ length: 21 }, (_, i) =>
                  v(0.62 + cos((i / 20) * TAU) * 0.27, y + sin((i / 20) * TAU) * 0.27, -0.31),
                ),
                0.028,
                5,
              ),
            shiny,
          );
          eyes(0.62, y + 0.09, -0.325, 0.27, true);
          m.part('tomato', (t) => ball(t, 0.62, y, -0.33, 0.045, 1, 8, 5), { gloss: 0.6 });
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  [
                    v(0.62 + s * 0.02, y - 0.045, -0.335),
                    v(0.62 + s * 0.12, y - 0.075, -0.34),
                    v(0.62 + s * 0.23, y - 0.15, -0.33),
                  ],
                  [0.03, 0.042, 0.01],
                  6,
                );
            },
            { gloss: 0.2 },
          );
          // Nightcap, slippers.
          m.part(
            'pool',
            (t) => {
              pipe(
                t,
                bend([0.62, h * 1.02, 0], [0.62, h * 1.32, 0], [0.98, h * 1.02, -0.1], 7),
                [0.3, 0.24, 0.19, 0.14, 0.1, 0.07, 0.04],
                11,
              );
              for (const s of [-1, 1]) ball(t, 0.62 + s * 0.2, 0.06, -0.26, 0.14, 0.6, 9, 5);
            },
            { gloss: 0 },
          );
          m.part(
            'snow',
            (t) => {
              hoop(t, 0.62, h * 1.03, 0, 0.29, 0.05, 14, 5);
              ball(t, 0.99, h * 1.0, -0.1, 0.075, 1, 8, 5);
              for (const s of [-1, 1]) ball(t, 0.62 + s * 0.2, 0.14, -0.3, 0.045, 1, 6, 4);
            },
            { gloss: 0 },
          );
        });
        m.move(
          { k: 'swing', axis: [0, 0, 1], at: [0.62, h * 0.62, 0], by: 0.13, every: 1 },
          () =>
            m.part(
              'gold',
              (t) => {
                pipe(t, [v(0.62, h * 0.62, -0.235), v(0.62, h * 0.38, -0.235)], 0.012, 4);
                board(t, round(14, 0.085, 0.62, h * 0.35), -0.25, 0.03);
              },
              shiny,
            ),
          false,
        );
      },
    );
    const g = h * 0.74;
    m.toy(
      {
        name: 'grandmother',
        kind: 'once',
        secs: 2.4,
        sound: 'bell',
        says: [
          'Knit one, tick one. Knit one, tock one.',
          'It’s a scarf for the tower. He feels the wind.',
          'He’s slow. He’s always been slow. I’ve got used to it.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.32, 0, 0], by: 0.06, every: 0.7 }, () => {
          case_(o.b, -0.32, g, 0.56);
          const y = g * 0.82;
          m.part('snow', (t) => board(t, round(20, 0.225, -0.32, y), -0.31, 0.04), { gloss: 0.4 });
          eyes(-0.32, y + 0.05, -0.325, 0.24, false);
          m.part(
            'gold',
            (t) => {
              pipe(
                t,
                Array.from({ length: 21 }, (_, i) =>
                  v(-0.32 + cos((i / 20) * TAU) * 0.235, y + sin((i / 20) * TAU) * 0.235, -0.31),
                ),
                0.026,
                5,
              );
              for (const s of [-1, 1])
                pipe(
                  t,
                  Array.from({ length: 11 }, (_, i) =>
                    v(
                      -0.32 + s * 0.085 + cos((i / 10) * TAU) * 0.065,
                      y + 0.05 + sin((i / 10) * TAU) * 0.065,
                      -0.345,
                    ),
                  ),
                  0.009,
                  4,
                );
            },
            shiny,
          );
          m.part(
            'tomato',
            (t) =>
              pipe(
                t,
                bend([-0.41, y - 0.08, -0.33], [-0.32, y - 0.17, -0.335], [-0.23, y - 0.08, -0.33], 5),
                0.018,
                5,
              ),
            flat,
          );
          m.part(
            'mist',
            (t) => {
              ball(t, -0.32, g * 1.07, 0, 0.2, 0.7, 11, 5);
              ball(t, -0.32, g * 1.16, 0.02, 0.12, 0.9, 10, 5);
            },
            { gloss: 0.05 },
          );
          m.part(
            'gold',
            (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(-0.32 + s * 0.2, g * 0.44, -0.3), v(-0.32 - s * 0.1, g * 0.56, -0.4)], 0.012, 4);
            },
            shiny,
          );
        });
        // The scarf. It has got as far as the door once already.
        m.part(
          'sunflower',
          (t) =>
            ribbon(
              t,
              [
                v(-0.32, g * 0.52, -0.38),
                v(-0.32, 0.4, -0.42),
                v(-0.34, 0.025, -0.52),
                v(-0.5, 0.02, -0.85),
                v(-0.8, 0.022, -1.0),
                v(-1.15, 0.02, -0.9),
              ],
              0.16,
            ),
          { gloss: 0 },
        );
        m.part(
          'tomato',
          (t) => {
            for (const [x, y, z] of [
              [-0.32, 0.72, -0.408],
              [-0.32, 0.5, -0.432],
            ] as const)
              box(t, x - 0.155, x + 0.155, y, y + 0.09, z - 0.012, z + 0.002, ['z-']);
          },
          flat,
        );
      },
    );
    // And the baby.
    m.toy(
      {
        name: 'baby',
        kind: 'once',
        secs: 1.8,
        sound: 'ring',
        says: [
          'RRRRRING! — Now look what you’ve done.',
          'It’s his nap. He goes off every ten minutes.',
          'He’s got his grandfather’s hands.',
        ],
      },
      () => {
        const [x, z] = [0.12, -0.72];
        m.part(
          'ice',
          (t) => {
            soft(t, x - 0.28, x + 0.28, 0.24, 0.5, z - 0.17, z + 0.2, 0.06);
          },
          { gloss: 0.4 },
        );
        m.part(
          'gold',
          (t) => {
            for (const s of [-1, 1])
              for (const e of [-1, 1]) {
                hoopAlong(t, x + s * 0.18, 0.12, z + e * 0.16, 0.1);
                pipe(t, [v(x + s * 0.18, 0.12, z + e * 0.16), v(x + s * 0.16, 0.26, z + e * 0.1)], 0.014, 4);
              }
          },
          shiny,
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0.45, z], by: 0.3, every: 0.12 }, () => {
          m.part('tomato', (t) => pipe(t, [v(x, 0.6, z + 0.09), v(x, 0.6, z - 0.06)], 0.18, 16), shiny);
          m.part('snow', (t) => board(t, round(16, 0.15, x, 0.6), z - 0.075, 0.02), { gloss: 0.4 });
          eyes(x, 0.64, z - 0.09, 0.16, false);
          m.part('ink', (t) => ball(t, x, 0.55, z - 0.085, 0.035, 1.1, 8, 4), flat);
          m.part(
            'gold',
            (t) => {
              for (const s of [-1, 1]) ball(t, x + s * 0.12, 0.78, z, 0.075, 0.8, 9, 5);
              pipe(t, bend([x - 0.1, 0.82, z], [x, 0.94, z], [x + 0.1, 0.82, z], 5), 0.012, 4);
            },
            shiny,
          );
        });
      },
    );
    m.solid(0.2, 1.05, -0.3, 0.3, h);
    m.solid(-0.7, 0.05, -0.3, 0.3, g);
    m.solid(-0.2, 0.44, -0.92, -0.5, 0.9);
    m.place([0.5, 0, -1.6], 'watch', 'stand', 180);
  },
});
/** A wheel, standing, that rolls along x. */
function hoopAlong(t: number[], x: number, y: number, z: number, r: number): void {
  pipe(
    t,
    Array.from({ length: 13 }, (_, i) => v(x + cos((i / 12) * TAU) * r, y + sin((i / 12) * TAU) * r, z)),
    0.014,
    4,
  );
}
/** A flat strip along a line, seen from both sides. */
function ribbon(t: number[], q: readonly V3[], half: number): void {
  const side = (i: number): V3 => {
    const [a, b] = [q[Math.max(0, i - 1)]!, q[Math.min(q.length - 1, i + 1)]!];
    const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    const l = Math.sqrt(dx * dx + dz * dz);
    return l < 0.12 ? v(half, 0, 0) : v((-dz / l) * half, 0, (dx / l) * half);
  };
  for (let i = 0; i + 1 < q.length; i++) {
    const [s0, s1] = [side(i), side(i + 1)];
    const [a, b] = [q[i]!, q[i + 1]!];
    const c = [
      v(a[0] - s0[0], a[1], a[2] - s0[2]),
      v(a[0] + s0[0], a[1], a[2] + s0[2]),
      v(b[0] + s1[0], b[1], b[2] + s1[2]),
      v(b[0] - s1[0], b[1], b[2] - s1[2]),
    ] as const;
    t.push(
      ...c[0],
      ...c[1],
      ...c[2],
      ...c[0],
      ...c[2],
      ...c[3],
      ...c[2],
      ...c[1],
      ...c[0],
      ...c[3],
      ...c[2],
      ...c[0],
    );
  }
}

/** Three minutes, and a gentleman who's waiting for them. */
export const eggtimer = piece({
  id: 'in_c123_3_eggtimer',
  name: 'Egg timer, and an egg',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.35, 0.8, 2.4, 0.05), skin: skin('brickred') },
  build(o, m) {
    const { h } = o;
    const r = h * 0.3;
    m.toy(
      {
        name: 'egg timer',
        sound: 'swish',
        says: [
          'Three minutes. He likes to be runny.',
          'Turn it over and he has to start again. Don’t. — You did.',
          'That’s Saturday’s sand.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [0, 0, 1], at: [0, h / 2 + 0.05, 0], by: 3.1416, time: 0.8 }, () => {
          m.part(
            o.skin,
            (t) => {
              for (const y of [0.05, h - 0.03]) drum(t, 0, 0, y, y + 0.08, r * 1.25, 18, 0.02);
              for (let i = 0; i < 3; i++) {
                const a = (i / 3) * TAU + 0.5;
                pipe(
                  t,
                  [v(cos(a) * r * 1.1, 0.1, sin(a) * r * 1.1), v(cos(a) * r * 1.1, h, sin(a) * r * 1.1)],
                  0.03,
                  6,
                );
              }
            },
            { gloss: 0.6 },
          );
          const c = h / 2 + 0.05;
          m.part(
            'ice',
            (t) =>
              lathe(
                t,
                [
                  p(r * 0.6, 0.13),
                  p(r * 0.95, 0.22),
                  p(r * 0.92, c - 0.22),
                  p(0.045, c),
                  p(r * 0.92, c + 0.22),
                  p(r * 0.95, h - 0.12),
                  p(r * 0.6, h - 0.03),
                ],
                14,
              ),
            { clear: true, gloss: 1 },
          );
          m.part(
            'sunflower',
            (t) => {
              lathe(t, [p(0, 0.13), p(r * 0.6, 0.13), p(r * 0.86, 0.22), p(r * 0.8, 0.3), p(0, 0.48)], 13);
              lathe(t, [p(0.02, c + 0.04), p(r * 0.72, c + 0.2), p(r * 0.72, c + 0.24), p(0, c + 0.19)], 13);
              pipe(t, [v(0, c + 0.06, 0), v(0, 0.44, 0)], 0.012, 4);
            },
            { gloss: 0.1 },
          );
        });
      },
    );
    // Him: towel, sunglasses, book.
    m.at({ at: [-r - 0.62, 0, -0.1], deg: -14 }, () =>
      m.toy(
        {
          name: 'egg',
          kind: 'once',
          secs: 2,
          sound: 'boing',
          says: [
            'Is it time? I’ve got toast at three.',
            'I’m a soft sort of chap.',
            'Don’t say “crack on”. Everybody says “crack on”.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.22, every: 0.4 }, () => {
            m.part(
              'shell',
              (t) =>
                lathe(
                  t,
                  [
                    p(0, 0.18),
                    p(0.14, 0.21),
                    p(0.25, 0.36),
                    p(0.26, 0.5),
                    p(0.19, 0.72),
                    p(0.09, 0.84),
                    p(0, 0.86),
                  ],
                  18,
                ),
              { gloss: 0.5 },
            );
            m.part(
              'verdigris',
              (t) => lathe(t, [p(0.05, 0.17), p(0.2, 0.24), p(0.28, 0.38), p(0.275, 0.46)], 18),
              { gloss: 0.1 },
            );
            m.part(
              'snow',
              (t) => {
                for (const y of [0.3, 0.41]) hoop(t, 0, y, 0, y < 0.35 ? 0.245 : 0.278, 0.016, 18, 4);
              },
              { gloss: 0.1 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  pipe(t, [v(s * 0.09, 0.22, 0), v(s * 0.1, 0.04, 0)], 0.025, 5);
                  ball(t, s * 0.1, 0.035, -0.04, 0.06, 0.6, 7, 4);
                  ball(t, s * 0.08, 0.6, -0.225, 0.02, 1.4, 6, 4);
                  pipe(
                    t,
                    [v(s * 0.25, 0.48, -0.02), v(s * 0.36, 0.42, -0.14), v(s * 0.16, 0.42, -0.3)],
                    0.022,
                    5,
                  );
                }
                pipe(t, bend([-0.05, 0.53, -0.255], [0, 0.505, -0.265], [0.05, 0.53, -0.255], 4), 0.01, 4);
              },
              { gloss: 0.4 },
            );
            // His own watch; he keeps looking at it.
            m.part('sunflower', (t) => board(t, round(10, 0.055, -0.13, 0.43), -0.345, 0.02), shiny);
            appears(m, [0, 0.5, -0.4], () =>
              m.part('snow', (t) => ball(t, 0.16, 0.98, -0.05, 0.05, 1, 6, 4), { casts: false }),
            );
          }),
      ),
    );
    m.solidRound(0, 0, r * 1.2, h);
    m.solidRound(-r - 0.62, -0.1, 0.27, 0.9);
  },
});

/** A wristwatch, for somebody with a wrist like a sofa. */
export const watch = piece({
  id: 'in_c123_3_watch',
  name: 'Wristwatch to sit in',
  shelf: 'seats',
  zero: 'middle',
  params: { w: size('Width', 1, 0.7, 1.6, 0.05), skin: skin('verdigris') },
  build(o, m) {
    const line = [
      [0.42, 0.05],
      [0.5, 0.35],
      [0.45, 0.75],
      [0.36, 1.05],
      [0.28, 0.98],
      [0.24, 0.62],
      [0.12, 0.43],
      [-0.14, 0.4],
      [-0.38, 0.42],
      [-0.47, 0.33],
      [-0.42, 0.2],
      [-0.24, 0.16],
    ] as const;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i + 1 < line.length; i++) {
          const [a, b] = [line[i]!, line[i + 1]!];
          const [dz, dy] = [b[0] - a[0], b[1] - a[1]];
          const l = Math.sqrt(dz * dz + dy * dy);
          const [nz, ny] = [(-dy / l) * 0.035, (dz / l) * 0.035];
          const s = o.w / 2;
          for (const k of [-1, 1]) {
            const q = [
              v(-s, a[1] + ny * k, a[0] + nz * k),
              v(s, a[1] + ny * k, a[0] + nz * k),
              v(s, b[1] + ny * k, b[0] + nz * k),
              v(-s, b[1] + ny * k, b[0] + nz * k),
            ] as const;
            if (k > 0) t.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]);
            else t.push(...q[2], ...q[1], ...q[0], ...q[3], ...q[2], ...q[0]);
            const e = [
              v(k * s, a[1] - ny, a[0] - nz),
              v(k * s, a[1] + ny, a[0] + nz),
              v(k * s, b[1] + ny, b[0] + nz),
              v(k * s, b[1] - ny, b[0] - nz),
            ] as const;
            t.push(
              ...e[0],
              ...e[1],
              ...e[2],
              ...e[0],
              ...e[2],
              ...e[3],
              ...e[2],
              ...e[1],
              ...e[0],
              ...e[3],
              ...e[2],
              ...e[0],
            );
          }
        }
      },
      { gloss: 0.3, crease: 45 },
    );
    m.part(
      'ink',
      (t) => {
        for (const z of [-0.32, -0.22, -0.12]) drum(t, 0, z, 0.437, 0.442, 0.03, 8, 0);
      },
      flat,
    );
    m.toy(
      {
        name: 'wristwatch',
        kind: 'once',
        secs: 1.4,
        sound: 'click',
        says: ['It’s waterproof. The people aren’t.', 'Left behind by somebody large. We haven’t rung.'],
      },
      () =>
        m.at({ at: [0, 0.86, 0.22], lean: 7 }, () => {
          m.part('gold', (t) => pipe(t, [v(0, 0, 0.1), v(0, 0, -0.06)], [0.46, 0.44], 22), shiny);
          face(m, 0, 0, -0.075, 0.36, 2, 55);
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: -1 }, () =>
            m.part('tomato', (t) => pipe(t, [v(0, -0.06, -0.12), v(0, 0.3, -0.12)], 0.01, 4), flat),
          );
          m.part('gold', (t) => pipe(t, [v(-0.44, 0, 0.02), v(-0.56, 0, 0.02)], 0.06, 8), shiny);
        }),
    );
    m.place([0, 0.44, -0.14], 'rest', 'sit');
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C123-3',
  name: 'Clock-corner store',
  w: 11.4,
  d: 7.4,
  h: 4.3,
  floor: 'parquet',
  paper: 'half',
  paint: {
    floor: 'oak',
    floor2: 'larch',
    wall: 'powder',
    wall2: 'white',
    trim: 'verdigris',
    wood: 'oak',
    one: 'brickred',
    two: 'sunflower',
    three: 'verdigris',
  },
  says: [
    'Have you got the time? — Which one?',
    'It’s right twice a day. That’s more than me.',
    'I’d like one that goes backwards. I’m late.',
    'Shh! It’s nearly three! … No. It isn’t.',
    'Time flies. That’s why we screw them to the wall.',
    'Every tick is guaranteed. The tocks are extra.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 3.5, w: 1.7, h: 2.8, top: 'round', glass: true, c: 'pine' },
    { kind: 'window', wall: 'front', along: -1.6, w: 4.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -2.2, w: 1.5, h: 1.9, up: 0.9, top: 'arch', bars: 'cross' },
  ],
  pieces: [
    { p: 'in_c123_3_pendulum', at: [0.65, 0, -0.5], o: { r: 1.3, n: 9 } },
    { p: 'in_c123_3_works', wall: ['left', 1.05, 1.35], o: { s: 0.95 } },
    { p: 'in_c123_3_clocks', wall: ['back', -2.35, 1.3], o: { w: 4.6, h: 2.4 } },
    { p: 'in_till', at: [2.7, 0, 2.05], deg: 6, o: { w: 2.4, skin: 'brickred', front: 'plain' } },
    { p: 'in_c123_3_cuckoos', wall: ['back', 1.45], o: { n: 3 } },
    { p: 'in_c123_3_family', at: [-4.1, 0, 2.35], deg: -30 },
    { p: 'in_c123_3_eggtimer', at: [-3.35, 0, -2.45], deg: -10, o: { h: 1.3 } },
    { p: 'in_c123_3_watch', at: [-4.75, 0, -0.5], deg: -62, o: { skin: 'pine' } },
    { p: 'in_plant', at: [5.05, 0, -2.95], o: { h: 1.2, kind: 1 } },
    { p: 'in_pendant', at: [3.2, 0, 0.2], o: { kind: 'cone', drop: 0.8, skin: 'verdigris' } },
    { p: 'in_pendant', at: [-2.4, 0, 0.2], o: { kind: 'cone', drop: 0.8, skin: 'verdigris' } },
  ],
};
export default room;

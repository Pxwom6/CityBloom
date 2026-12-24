import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { around, bird, flat, matt, mouse, satin, shiny, strip, tillOn } from './_folk';

/** The jeweller: inside the jewel box, all buttoned velvet, with one stone in it. */

/** A cut stone: table, crown, girdle, point. `r` across the girdle; its point is at zero. */
function gem(m: RoomMaker, r: number, cs: readonly string[], glow = 0.45, tall = 1): void {
  const N = 8;
  const ring = (q: number, y: number, turn: number): V3[] =>
    Array.from({ length: N }, (_, i) =>
      v(cos(((i + turn) / N) * 6.28318) * r * q, y * r * tall, sin(((i + turn) / N) * 6.28318) * r * q),
    );
  const [table, crown, girdle, low] = [
    ring(0.56, 1.36, 0),
    ring(0.82, 1.2, 0.5),
    ring(1, 0.98, 0),
    ring(0.52, 0.5, 0.5),
  ];
  const faces: V3[][] = [];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    faces.push(
      [table[i]!, table[j]!, crown[i]!],
      [table[j]!, crown[j]!, crown[i]!],
      [crown[i]!, girdle[j]!, girdle[i]!],
      [crown[i]!, crown[j]!, girdle[j]!],
      [girdle[i]!, girdle[j]!, low[i]!],
      [girdle[j]!, low[j]!, low[i]!],
      [low[i]!, low[j]!, v(0, 0, 0)],
    );
  }
  const out = (f: V3[]): V3 => {
    const y = (f[0]![1] + f[1]![1] + f[2]![1]) / 3;
    return v(f[0]![0] + f[1]![0] + f[2]![0], (y - r * tall * 0.85) * 2.4, f[0]![2] + f[1]![2] + f[2]![2]);
  };
  cs.forEach((c, k) =>
    m.part(
      c,
      (t) => {
        faces.forEach((f, i) => {
          if ((i * 5 + Math.floor(i / 7)) % cs.length === k) facing(t, f, out(f));
        });
        if (k === 0) facing(t, table, [0, 1, 0]);
      },
      { gloss: 1, glow, crease: 0 },
    ),
  );
}

/** The stone, on its cushion, roped off. It turns; so does everything it shines on. */
export const stone = piece({
  id: 'in_c021_2_stone',
  name: 'Diamond as big as a pram',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('Radius', 0.62, 0.3, 1, 0.02), reach: size('How far to the walls', 3.4, 1.5, 6, 0.05) },
  build(o, m) {
    m.part(
      'cream2',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.92, 24, 0.03);
        drum(t, 0, 0, 0.12, 0.22, 0.72, 24, 0.03);
        lathe(t, [p(0.4, 0.2), p(0.3, 0.32), p(0.28, 0.56), p(0.42, 0.66), p(0, 0.66)], 20);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        lathe(t, [p(0.73, 0.14), p(0.76, 0.17), p(0.73, 0.2)], 24);
        lathe(t, [p(0.29, 0.42), p(0.33, 0.45), p(0.29, 0.48)], 20);
      },
      shiny,
    );
    m.part(
      'tomato',
      (t) => {
        soft(t, -0.56, 0.56, 0.66, 0.92, -0.56, 0.56, 0.12);
      },
      { gloss: 0.5 },
    );
    m.part(
      'gold',
      (t) => {
        for (const x of [-1, 1])
          for (const z of [-1, 1]) {
            ball(t, x * 0.53, 0.78, z * 0.53, 0.06, 1, 8, 5);
            lathe(t, [p(0.05, 0.5), p(0.03, 0.7), p(0, 0.74)], 7, x * 0.56, z * 0.56);
          }
      },
      shiny,
    );
    m.toy(
      {
        name: 'diamond',
        on: true,
        dusk: true,
        sound: 'chime',
        says: [
          'It isn’t glass. We tapped it. Once.',
          'Don’t sneeze.',
          'It came free with a much bigger one.',
          'It does the walls. We just do the hoovering.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.07 }, () => {
          m.at({ at: [0, 0.88, 0] }, () => gem(m, o.r, ['snow', 'ice', 'screen', 'powder', 'sky'], 0.5));
          // What it does to the walls, and the floor.
          const cs = ['ice', 'butter', 'icing', 'mintice', 'screen'];
          cs.forEach((c, k) =>
            m.part(
              c,
              (t) => {
                for (let i = k; i < 30; i += 5) {
                  const a = (i / 30) * 6.28318 + speck(i, 2) * 0.1;
                  const y = 0.8 + speck(i, 3) * 2.3;
                  const s = 0.09 + speck(i, 5) * 0.11;
                  const [cx, sx] = [cos(a), sin(a)];
                  const q = (u: number, w: number) => v(cx * o.reach - sx * u, y + w, sx * o.reach + cx * u);
                  facing(t, [q(-s * 0.7, 0), q(0, s * 1.5), q(s * 0.7, 0), q(0, -s * 1.5)], [-cx, 0, -sx]);
                }
                for (let i = k; i < 20; i += 5) {
                  const a = (i / 20) * 6.28318;
                  const r = 1.35 + speck(i, 7) * (o.reach - 1.9);
                  const s = 0.07 + speck(i, 9) * 0.08;
                  const [x, z] = [cos(a) * r, sin(a) * r];
                  facing(
                    t,
                    [v(x - s, 0.02, z), v(x, 0.02, z - s * 1.4), v(x + s, 0.02, z), v(x, 0.02, z + s * 1.4)],
                    [0, 1, 0],
                  );
                }
              },
              { glow: 0.9, casts: false, crease: 0 },
            ),
          );
        });
        for (let i = 0; i < 4; i++)
          m.move(
            {
              k: 'flicker',
              at: [cos(i * 1.7) * o.r * 0.9, 1.3 + (i % 3) * 0.17, sin(i * 1.7) * o.r * 0.9],
              by: 0.9,
              rate: 0.5 + i * 0.13,
            },
            () =>
              m.part(
                'snow',
                (t) => {
                  const [x, y, z] = [
                    cos(i * 1.7) * o.r * 0.95,
                    1.3 + (i % 3) * 0.17,
                    sin(i * 1.7) * o.r * 0.95 - 0.06,
                  ];
                  board(t, star(4, 0.12, 0.022, x, y), z, 0.004);
                },
                { glow: 1, casts: false },
              ),
          );
        m.lamp([0, 2.3, -0.3], 'ice', 1.8, 6);
      },
    );
    // The rope.
    const posts = [0, 1, 2, 3, 4, 5].map(
      (i) => [cos(-1.5708 + (i - 2.5) * 0.52) * 1.35, sin(-1.5708 + (i - 2.5) * 0.52) * 1.35] as const,
    );
    m.part(
      'gold',
      (t) => {
        for (const [x, z] of posts) {
          lathe(t, [p(0, 0), p(0.12, 0), p(0.1, 0.03), p(0.025, 0.05), p(0.025, 0.62), p(0, 0.62)], 10, x, z);
          ball(t, x, 0.66, z, 0.05, 1, 8, 5);
        }
      },
      shiny,
    );
    m.part(
      'red',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const [a, b] = [posts[i]!, posts[i + 1]!];
          pipe(
            t,
            bend([a[0], 0.58, a[1]], [(a[0] + b[0]) / 2, 0.34, (a[1] + b[1]) / 2], [b[0], 0.58, b[1]], 6),
            0.032,
            6,
          );
        }
      },
      satin,
    );
    m.solidRound(0, 0, 0.92, 1.9);
    for (const [x, z] of posts) m.solidRound(x, z, 0.12, 0.7);
    m.place([-1.35, 0, -1.35], 'shop', 'stand', -135);
  },
});

/** Velvet for a wall: padded, and buttoned in gold. */
export const padding = piece({
  id: 'in_c021_2_padding',
  name: 'Buttoned velvet',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.9, 0.8, 8, 0.05), h: size('Height', 1.3, 0.6, 3, 0.1), skin: skin('blue') },
  build(o, m) {
    const [nx, ny] = [Math.max(2, Math.round(o.w / 0.58)), Math.max(2, Math.round(o.h / 0.44))];
    const at = (i: number, j: number, z: number) => v((i / nx - 0.5) * o.w, 0.05 + (j / ny) * o.h, z);
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < ny; j++) {
            const c = at(i + 0.5, j + 0.5, -0.11);
            const q = [at(i, j, -0.02), at(i + 1, j, -0.02), at(i + 1, j + 1, -0.02), at(i, j + 1, -0.02)];
            for (let k = 0; k < 4; k++) facing(t, [q[k]!, q[(k + 1) % 4]!, c], [0, 0, -1]);
          }
      },
      { gloss: 0.5, crease: 50 },
    );
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i <= nx; i++)
          for (let j = 1; j < ny; j++) {
            const q = at(i, j, -0.03);
            ball(t, q[0], q[1], q[2], 0.028, 1, 6, 3);
          }
        soft(t, -o.w / 2, o.w / 2, 0.03 + o.h, 0.11 + o.h, -0.07, 0, 0.015);
      },
      shiny,
    );
  },
});

/** Pearls, in a string, as big as grapefruit, lit. */
export const pearls = piece({
  id: 'in_c021_2_pearls',
  name: 'String of pearls',
  shelf: 'lights',
  zero: 'wall',
  params: {
    w: size('Width', 2.9, 1, 8, 0.05),
    n: count('Pearls', 12, 5, 30),
    sag: size('How far it hangs', 0.5, 0, 1.2, 0.05),
  },
  build(o, m) {
    m.toy(
      {
        name: 'pearls',
        on: true,
        sound: 'tap',
        says: ['Real. From a very proud oyster.', 'Counted them? One’s a mint.'],
      },
      () => {
        const at = (i: number) => {
          const x = (i / (o.n - 1) - 0.5) * 2;
          return v((x * o.w) / 2, -o.sag * (1 - x * x), -0.12);
        };
        m.part(
          'milk',
          (t) => {
            for (let i = 0; i < o.n; i++) {
              const q = at(i);
              const x = Math.abs(i / (o.n - 1) - 0.5) * 2;
              ball(t, q[0], q[1], q[2], 0.105 - x * 0.03, 1, 10, 6);
            }
          },
          { gloss: 1, glow: 0.5 },
        );
        m.lamp([0, -o.sag - 0.2, -0.6], 'bulb', 0.6, 3.2);
      },
    );
  },
});

/** The counter: a tray, and a customer who knows what he likes. */
export const magpie = piece({
  id: 'in_c021_2_magpie',
  name: 'Magpie at the counter',
  shelf: 'shop',
  zero: 'middle',
  params: { w: size('Width', 2.1, 1.6, 3, 0.1) },
  build(o, m) {
    const { w } = o;
    m.part(
      'cream2',
      (t) => {
        soft(t, -w / 2, w / 2, 0, 0.5, -0.34, 0.32, 0.03);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        soft(t, -w / 2 - 0.03, w / 2 + 0.03, 0.48, 0.53, -0.37, 0.35, 0.012);
        soft(t, -w / 2 - 0.03, w / 2 + 0.03, 0.93, 0.98, -0.37, 0.35, 0.012);
        for (const x of [-1, 1])
          for (const z of [-1, 1])
            soft(
              t,
              x * (w / 2) - 0.03,
              x * (w / 2) + 0.03,
              0.5,
              0.95,
              z * 0.33 - 0.03,
              z * 0.33 + 0.03,
              0.01,
            );
        soft(t, -w / 2 + 0.1, w / 2 - 0.1, 0.1, 0.13, -0.35, -0.33, 0.004);
        soft(t, -w / 2 + 0.1, w / 2 - 0.1, 0.37, 0.4, -0.35, -0.33, 0.004);
      },
      shiny,
    );
    m.part('navy', (t) => box(t, -w / 2 + 0.03, w / 2 - 0.03, 0.53, 0.56, -0.3, 0.3), { gloss: 0.2 });
    // Under the glass: a stone each, on a little cushion.
    ['tomato', 'leaf', 'plum', 'sunflower', 'blue'].forEach((c, i) => {
      const x = (i - 2) * (w / 5.4);
      m.part('cream2', (t) => soft(t, x - 0.13, x + 0.13, 0.56, 0.64, -0.24, 0.0, 0.03), matt);
      m.at({ at: [x, 0.63, -0.12], deg: i * 25 }, () => gem(m, 0.1, [c, `${c}+`, c], 0.35));
    });
    m.part(
      'ice',
      (t) => {
        facing(
          t,
          [v(-w / 2, 0.53, -0.34), v(w / 2, 0.53, -0.34), v(w / 2, 0.94, -0.34), v(-w / 2, 0.94, -0.34)],
          [0, 0, -1],
        );
        facing(
          t,
          [v(-w / 2, 0.975, -0.34), v(w / 2, 0.975, -0.34), v(w / 2, 0.975, 0.32), v(-w / 2, 0.975, 0.32)],
          [0, 1, 0],
        );
      },
      { clear: true, gloss: 1, casts: false },
    );
    m.at({ at: [w / 2 - 0.32, 0.98, 0] }, () =>
      tillOn(m, 'gold', ['Ker-chinggg.', 'The till is the cheap bit.']),
    );
    // The tray of rings.
    m.at({ at: [-w / 2 + 0.52, 0.98, -0.05], deg: -6 }, () => {
      m.part('plum', (t) => soft(t, -0.27, 0.27, 0, 0.06, -0.2, 0.2, 0.02), { gloss: 0.4 });
      m.part(
        'gold',
        (t) => {
          for (let i = 0; i < 6; i++) {
            const [x, z] = [-0.17 + (i % 3) * 0.17, i < 3 ? -0.09 : 0.09];
            pipe(
              t,
              Array.from({ length: 11 }, (_, k) =>
                v(x + cos((k / 10) * 6.28318) * 0.05, 0.1 + sin((k / 10) * 6.28318) * 0.05, z),
              ),
              0.011,
              4,
            );
          }
        },
        shiny,
      );
      ['screen', 'tomato', 'leaf', 'snow', 'sunflower', 'flamingo'].forEach((c, i) =>
        m.part(c, (t) => ball(t, -0.17 + (i % 3) * 0.17, 0.17, i < 3 ? -0.09 : 0.09, 0.03, 0.9, 6, 4), {
          gloss: 1,
          glow: 0.4,
        }),
      );
    });
    // And the customer, on two boxes.
    m.at({ at: [-w / 2 + 0.55, 0, -0.95] }, () => {
      m.part(
        'sunflower',
        (t) => {
          drum(t, 0, 0, 0, 0.07, 0.2, 14, 0.015);
          drum(t, 0, 0, 0.05, 0.62, 0.035, 8, 0.004);
        },
        shiny,
      );
      m.part('red', (t) => drum(t, 0, 0, 0.6, 0.74, 0.21, 16, 0.05), satin);
      m.toy(
        {
          name: 'magpie',
          kind: 'once',
          secs: 3,
          sound: 'cluck',
          says: [
            'That one. And that one. And that one.',
            'He’d like to see it in the light. He’d like to see it at home.',
            'Just looking. He always says that.',
            'Has he paid? He’s left a bottle top.',
          ],
        },
        () =>
          m.at({ at: [0, 0.74, 0], deg: 168, scale: 1.75 }, () =>
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.1, 0], by: 0.13, every: 0.5 }, () => {
              bird(m, {
                c: 'ink',
                wing: 'navy',
                belly: 'snow',
                beak: 'gunmetal',
                legs: 0.05,
                tail: 0.34,
                tailC: 'teal',
              });
              // Pointing: a wing, out along the tray.
              m.part(
                'navy',
                (t) => {
                  pipe(
                    t,
                    [v(0.12, 0.24, -0.04), v(0.17, 0.3, -0.18), v(0.12, 0.33, -0.34)],
                    [0.055, 0.05, 0.018],
                    7,
                  );
                },
                satin,
              );
            }),
          ),
      );
      m.solidRound(0, 0, 0.22, 1.2);
    });
    m.solid(-w / 2, w / 2, -0.36, 0.34, 0.98);
    m.place([0, 0, 0.75], 'serve', 'serve', 0);
    m.place([w / 2 - 0.4, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** A ring box to sit in. Somebody has to say yes. */
export const ringbox = piece({
  id: 'in_c021_2_ringbox',
  name: 'Ring box for two',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.78, 0.78, 0, 0.4, -0.5, 0.5, 0.06);
        soft(t, -0.78, 0.78, 0.42, 1.62, 0.42, 0.62, 0.08);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        soft(t, -0.8, 0.8, 0.36, 0.41, -0.52, 0.52, 0.015);
        ball(t, 0, 0.26, -0.51, 0.045, 1, 8, 4);
      },
      shiny,
    );
    m.part(
      'cream2',
      (t) => {
        soft(t, -0.72, 0.72, 0.36, 0.52, -0.46, -0.06, 0.07);
        soft(t, -0.72, 0.72, 0.36, 0.54, 0.0, 0.4, 0.07);
        soft(t, -0.68, 0.68, 0.5, 1.54, 0.36, 0.46, 0.05);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'ring',
        kind: 'once',
        secs: 3,
        sound: 'ring',
        says: [
          'Will you? …Sit down, I mean.',
          'He asked. She said, “Is that a sofa?”',
          'It fits a lamp post. We checked.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.7 }, () => {
          m.part(
            'gold',
            (t) =>
              pipe(
                t,
                Array.from({ length: 21 }, (_, i) =>
                  v(0.36 + cos((i / 20) * 6.28318) * 0.27, 0.74 + sin((i / 20) * 6.28318) * 0.27, -0.03),
                ),
                0.045,
                7,
              ),
            shiny,
          );
          m.at({ at: [0.36, 0.98, -0.03] }, () => {
            gem(m, 0.13, ['snow', 'screen', 'ice'], 0.6);
          });
          m.part(
            'gold',
            (t) => {
              for (const x of [-1, 1])
                for (const z of [-1, 1])
                  pipe(
                    t,
                    [v(0.36 + x * 0.04, 1.0, -0.03 + z * 0.04), v(0.36 + x * 0.09, 1.12, -0.03 + z * 0.09)],
                    0.014,
                    5,
                  );
            },
            shiny,
          );
        });
      },
    );
    m.place([-0.36, 0.53, -0.1], 'rest', 'sit', 0);
  },
});

/** The safe. There is a reason it hums. */
export const safe = piece({
  id: 'in_c021_2_safe',
  name: 'Safe, with somebody in it',
  shelf: 'show',
  zero: 'back',
  params: { s: size('How big', 1, 0.7, 1.5, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'gunmetal',
        (t) => {
          soft(t, -0.72, 0.72, 0, 1.6, -0.62, 0, 0.06);
        },
        satin,
      );
      m.part('ink', (t) => board(t, round(24, 0.56, 0, 0.84), -0.632, 0.01), flat);
      m.part(
        'chrome',
        (t) =>
          pipe(
            t,
            Array.from({ length: 25 }, (_, i) =>
              v(cos((i / 24) * 6.28318) * 0.58, 0.84 + sin((i / 24) * 6.28318) * 0.58, -0.64),
            ),
            0.045,
            6,
          ),
        shiny,
      );
      m.toy(
        {
          name: 'safe',
          kind: 'switch',
          sound: 'clunk',
          says: [
            'Occupied!',
            'The number’s one, two, three. Don’t tell anyone.',
            'She’s the most valuable thing in here. Ask her.',
          ],
        },
        () => {
          m.at({ at: [0, 0.32, -0.66] }, () => {
            m.part(
              'gold',
              (t) => {
                for (let i = 0; i < 9; i++)
                  ball(t, (speck(i, 1) - 0.5) * 0.6, 0.04 + speck(i, 2) * 0.05, -0.02, 0.05, 0.5, 8, 3);
              },
              shiny,
            );
            m.at({ at: [0, 0.08, -0.06], scale: 1.9 }, () => {
              mouse(m, 'snow', 1);
              m.part(
                'gold',
                (t) => {
                  lathe(t, [p(0.05, 0.255), p(0.056, 0.285)], 10, 0, -0.03);
                  around(5, (c, s) =>
                    pipe(
                      t,
                      [v(c * 0.05, 0.27, -0.03 + s * 0.05), v(c * 0.062, 0.325, -0.03 + s * 0.062)],
                      [0.014, 0.004],
                      4,
                    ),
                  );
                },
                shiny,
              );
              m.part('tomato', (t) => ball(t, 0, 0.28, -0.085, 0.012, 1, 6, 3), { glow: 0.5 });
            });
          });
          m.move({ k: 'open', axis: [0, 1, 0], at: [0.6, 0, -0.68], by: -2.0, time: 1.1 }, () => {
            m.at({ at: [0, 0.84, -0.7] }, () => {
              m.part(
                'steel',
                (t) => {
                  board(t, round(24, 0.53), -0.1, 0.14, 0.02);
                },
                shiny,
              );
              m.part(
                'chrome',
                (t) => {
                  for (let i = 0; i < 8; i++)
                    ball(t, cos(i * 0.785) * 0.44, sin(i * 0.785) * 0.44, -0.11, 0.035, 1, 7, 4);
                  board(t, round(16, 0.2), -0.13, 0.04, 0.01);
                },
                shiny,
              );
              m.part(
                'gold',
                (t) => {
                  pipe(
                    t,
                    Array.from({ length: 17 }, (_, i) =>
                      v(cos((i / 16) * 6.28318) * 0.24, sin((i / 16) * 6.28318) * 0.24, -0.2),
                    ),
                    0.022,
                    6,
                  );
                  for (let i = 0; i < 3; i++)
                    pipe(
                      t,
                      [v(cos(i * 2.094) * 0.24, sin(i * 2.094) * 0.24, -0.2), v(0, 0, -0.17)],
                      0.018,
                      5,
                    );
                  ball(t, 0, 0, -0.18, 0.05, 1, 8, 4);
                },
                shiny,
              );
            });
          });
        },
      );
    });
    m.place([-0.6 * o.s, 0, -1.25], 'shop', 'stand', 160);
  },
});

/** The mat. It is velvet. Wipe your feet before you wipe your feet. */
export const mat = piece({
  id: 'in_c021_2_mat',
  name: 'Velvet mat',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 1.7, 0.8, 3, 0.1), d: size('Depth', 1, 0.5, 4, 0.1) },
  build(o, m) {
    const rect = (t: Tris, k: number, y: number) =>
      facing(
        t,
        [
          v(-o.w / 2 + k, y, -o.d / 2 + k),
          v(o.w / 2 - k, y, -o.d / 2 + k),
          v(o.w / 2 - k, y, o.d / 2 - k),
          v(-o.w / 2 + k, y, o.d / 2 - k),
        ],
        [0, 1, 0],
      );
    m.part('gold', (t) => rect(t, 0, 0.008), flat);
    m.part('red', (t) => rect(t, 0.07, 0.013), matt);
    m.part(
      'gold',
      (t) => {
        const q = star(8, 0.24, 0.13);
        for (let i = 0; i < q.length; i++) {
          const [a, b] = [q[i]!, q[(i + 1) % q.length]!];
          facing(t, [v(0, 0.017, 0), v(a[0], 0.017, a[1]), v(b[0], 0.017, b[1])], [0, 1, 0]);
        }
      },
      flat,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 12; i++)
            strip(
              t,
              [
                v(s * o.w * 0.5, 0.006, (i / 11 - 0.5) * o.d * 0.94),
                v(s * (o.w * 0.5 + 0.09), 0.006, (i / 11 - 0.5) * o.d * 0.94),
              ],
              0.03,
            );
      },
      flat,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C021-2',
  name: 'Jeweller',
  w: 7.9,
  d: 7.4,
  h: 3.8,
  shape: 'eight',
  dim: 0.35,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'dusk',
    floor2: 'dusk',
    wall: 'navy',
    wall2: 'blue',
    trim: 'gold',
    one: 'blue',
    two: 'red',
    three: 'sunflower',
    wood: 'cream2',
    metal: 'gold',
  },
  says: [
    'Do you have it in smaller? In much, much smaller?',
    'It’s not the price, sir. It’s how you say it. Quietly.',
    'The bird’s been in since nine. He’s narrowed it down to all of them.',
    'Mind the light. It gets in your eyes. It gets in your pockets, too.',
    'Please don’t lick the pearls.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.8, top: 'round', glass: true, c: 'gold' },
    { kind: 'window', wall: 'left', along: 0, w: 1.1, h: 1.9, up: 1.45, top: 'round', c: 'gold' },
    { kind: 'window', wall: 'right', along: 0, w: 1.1, h: 1.9, up: 1.45, top: 'round', c: 'gold' },
  ],
  pieces: [
    ...['left', 'right', 'back', 3, 5].map((w) => ({
      p: 'in_c021_2_padding',
      wall: [w, 0] as [number, number],
      o: { w: 2.95, h: 1.3 },
    })),
    ...[4, 3, 5].map((w) => ({
      p: 'in_c021_2_pearls',
      wall: [w, 0, 3.55] as [number, number, number],
      o: { w: 2.95, n: 13, sag: 0.5 },
    })),
    { p: 'in_c021_2_mat', at: [0, 0, -3.0], o: { w: 1.7, d: 0.9 } },
    { p: 'in_c021_2_stone', at: [0, 0, 0.1], o: { r: 0.66, reach: 3.45 } },
    { p: 'in_c021_2_magpie', at: [2.35, 0, 1.05], deg: -42, o: { w: 2 } },
    { p: 'in_c021_2_safe', wall: [4, -0.35], o: { s: 1 } },
    { p: 'in_c021_2_ringbox', at: [-2.5, 0, 1.25], deg: 42, o: { skin: 'teal' } },
    { p: 'in_mannequin', at: [-2.85, 0, -0.75], deg: 60, o: { kind: 'crown', skin: 'red' } },
    {
      p: 'in_glass_case',
      at: [2.85, 0, -1.15],
      deg: -100,
      o: { w: 1.3, of: 'crowns', and: 'gems', skin: 'red', top: 'gold' },
    },
  ],
};
export default room;

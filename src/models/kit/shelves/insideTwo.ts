import { pick, piece, skin } from '../../../inside/furniture';
import type { PartOptions, RoomMaker, Toy } from '../../../inside/maker';
import type { RoomSound } from '../../../inside/sounds';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  heart,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../inside/shapes';
import { teddy } from './insideCivic';
import { catSitting } from './insideHome';
import { penguin } from './insideShop';

/**
 * Something for two, small enough for any home: a mat each, side by side in front of it. One of you gets half a joke,
 * both of you get all of it (`RoomMaker.pair`). They are all of a size, 1.9 m wide and 1.4 deep with their mats, so
 * that a room has a place for one (`{ nook: 'two' }`) and the house decides which: next door has another.
 */

const shiny: PartOptions = { gloss: 1 };
const satin: PartOptions = { gloss: 0.45 };
const matt: PartOptions = { gloss: 0.05 };
const flat: PartOptions = { crease: 0, casts: false, gloss: 0.3 };
const TAU = 6.28318;

// ---- mats

/** A flat outline on the floor. */
export const laid = (t: Tris, q: readonly P2[], y: number): void =>
  facing(
    t,
    q.map(([a, b]) => [a, y, b] as V3),
    [0, 1, 0],
  );

const sole = (x: number, z: number, deg: number, k: number): P2[] => {
  const [c, s] = [cos((deg * Math.PI) / 180), sin((deg * Math.PI) / 180)];
  const q: P2[] = [
    [-0.04, -0.1],
    [0.03, -0.115],
    [0.055, -0.05],
    [0.04, 0.03],
    [0.045, 0.09],
    [0, 0.115],
    [-0.045, 0.09],
    [-0.04, 0.02],
  ];
  return q.map(([a, b]) => [x + (a * c - b * s) * k, z + (a * s + b * c) * k] as P2);
};

/**
 * A round mat for one of two, made inside its toy: only the mat is what is stepped on, and it glows while its toy is
 * on. `mark`: two soles, or a heart. It is for the player, so nobody of the
 * house is told to stand there. The soles point to `face` (0: the street, 180: into the room).
 */
export function mat(
  m: RoomMaker,
  x: number,
  z: number,
  c: string,
  o: { r?: number; ring?: string; mark?: 'soles' | 'heart'; face?: number; n?: number } = {},
): void {
  const r = o.r ?? 0.36;
  const n = o.n ?? 26;
  m.part(c, (t) => drum(t, x, z, 0.002, 0.022, r, n, 0.008), { ...flat, pad: true, glow: 0.45 });
  m.part(
    o.ring ?? 'snow',
    (t) => {
      const [a, b] = [r * 0.8, r * 0.9];
      for (let i = 0; i < n; i++) {
        const at = (j: number, q: number) =>
          v(x + cos((j / n) * TAU) * q, 0.0245, z + sin((j / n) * TAU) * q);
        facing(t, [at(i, a), at(i + 1, a), at(i + 1, b), at(i, b)], [0, 1, 0]);
      }
      if (o.mark === 'heart')
        laid(
          t,
          heart(r * 0.8).map(([a, b]) => [x + a, z + b] as P2),
          0.0245,
        );
      else
        for (const s of [-1, 1]) laid(t, sole(x + s * 0.09, z, (o.face ?? 180) + 180 + s * 8, 1.15), 0.0245);
    },
    flat,
  );
}

/** Where the mats of these are: this far to the side, and this far out in front. */
const [SIDE, FRONT] = [0.62, -0.62];

type Half = Pick<Toy, 'name' | 'says'> & { sound: RoomSound; note?: number; then?: Toy['then'] };

/** The two halves of it: a mat each (the first is to the picture's left), and what one can do alone. */
function halves(
  m: RoomMaker,
  skins: readonly [string, string],
  its: readonly [Half, Half],
  make: (side: 1 | -1) => void,
): [number, number] {
  return its.map((o, i) => {
    const s = i ? -1 : 1;
    return m.toy({ kind: 'once', secs: 8, tread: true, ...o }, () => {
      mat(m, s * SIDE, FRONT, skins[i]!, { r: 0.31, n: 18 });
      make(s);
    });
  }) as [number, number];
}
const mats = { a: skin('tomato', 'One mat'), b: skin('lagoon', 'The other mat') };

/** Bits of paper, thrown up once. */
function confetti(m: RoomMaker, x: number, y: number, z: number, wide: number): void {
  m.far(() =>
    ['sunflower', 'fuchsia', 'lagoon', 'leaf'].forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let i = 0; i < 4; i++) {
            const a = ((i + k * 0.25) / 4) * TAU;
            const [px, py] = [x + cos(a) * wide * (0.7 + (k % 2) * 0.3), y + sin(a) * wide * 0.55];
            soft(t, px - 0.03, px + 0.03, py - 0.02, py + 0.02, z - 0.01, z + 0.01, 0.004);
          }
        },
        flat,
      ),
    ),
  );
}

// ---- small animals, of a hundred triangles or two

function duck(m: RoomMaker, c = 'sunflower'): void {
  m.part(
    c,
    (t) => {
      ball(t, 0, 0.09, 0.015, 0.09, 0.9, 8, 4);
      ball(t, 0, 0.2, -0.035, 0.06, 1, 7, 4);
      pipe(t, [v(0, 0.1, 0.08), v(0, 0.15, 0.13)], [0.045, 0.01], 4);
    },
    matt,
  );
  m.part('marigold', (t) => ball(t, 0, 0.187, -0.1, 0.036, 0.4, 6, 3), satin);
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.03, 0.225, -0.083, 0.011, 1, 4, 2);
    },
    shiny,
  );
}
function frog(m: RoomMaker, c = 'leaf'): void {
  m.part(
    c,
    (t) => {
      ball(t, 0, 0.08, 0, 0.1, 0.8, 8, 4);
      for (const s of [-1, 1]) {
        ball(t, s * 0.048, 0.165, -0.03, 0.038, 1, 6, 3);
        ball(t, s * 0.09, 0.03, 0.01, 0.045, 0.6, 5, 3);
      }
    },
    satin,
  );
  m.part('snow', (t) => {
    for (const s of [-1, 1]) ball(t, s * 0.05, 0.17, -0.05, 0.026, 1, 5, 3);
  });
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.05, 0.172, -0.073, 0.012, 1, 4, 2);
      pipe(t, [v(-0.055, 0.1, -0.083), v(0, 0.08, -0.099), v(0.055, 0.1, -0.083)], 0.007, 3);
    },
    shiny,
  );
}
/** A small penguin: the shop's are too good to stand on each other. */
function chick(m: RoomMaker): void {
  m.part(
    'ink',
    (t) => {
      ball(t, 0, 0.11, 0, 0.088, 1.25, 8, 5);
      for (const s of [-1, 1]) ball(t, s * 0.088, 0.1, 0, 0.026, 2, 5, 3);
    },
    satin,
  );
  m.part('snow', (t) => ball(t, 0, 0.1, -0.03, 0.07, 1.2, 7, 4));
  m.part('marigold', (t) => {
    pipe(t, [v(0, 0.165, -0.07), v(0, 0.16, -0.12)], [0.022, 0.006], 4);
    for (const s of [-1, 1]) ball(t, s * 0.036, 0.008, -0.045, 0.03, 0.4, 5, 2);
  });
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.028, 0.192, -0.071, 0.01, 1, 4, 2);
    },
    shiny,
  );
}
function mouse(m: RoomMaker, c = 'steel'): void {
  m.part(
    c,
    (t) => {
      ball(t, 0, 0.07, 0, 0.07, 1.1, 8, 5);
      ball(t, 0, 0.175, -0.01, 0.06, 0.95, 8, 5);
      pipe(t, [v(0, 0.17, -0.05), v(0, 0.16, -0.105)], [0.035, 0.012], 6);
      for (const s of [-1, 1]) {
        ball(t, s * 0.058, 0.235, 0.005, 0.038, 1, 7, 4);
        ball(t, s * 0.055, 0.09, -0.055, 0.02, 1, 5, 3);
      }
    },
    matt,
  );
  m.part('shell', (t) => {
    for (const s of [-1, 1]) ball(t, s * 0.058, 0.235, -0.022, 0.025, 1, 6, 3);
    ball(t, 0, 0.162, -0.11, 0.013, 1, 5, 3);
  });
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.028, 0.195, -0.06, 0.01, 1, 4, 3);
    },
    shiny,
  );
}
function parrot(m: RoomMaker): void {
  m.part('tomato', (t) => {
    ball(t, 0, 0.12, 0.01, 0.08, 1.35, 8, 5);
    ball(t, 0, 0.25, -0.015, 0.062, 1, 8, 5);
  });
  m.part('lagoon', (t) => {
    for (const s of [-1, 1]) pipe(t, [v(s * 0.075, 0.18, 0), v(s * 0.085, 0.05, 0.05)], [0.035, 0.012], 5);
    pipe(t, [v(0, 0.06, 0.05), v(0, -0.06, 0.11)], [0.035, 0.018], 5);
  });
  m.part('snow', (t) => {
    for (const s of [-1, 1]) ball(t, s * 0.036, 0.26, -0.052, 0.025, 1, 6, 3);
  });
  m.part('sunflower', (t) => pipe(t, [v(0, 0.25, -0.065), v(0, 0.225, -0.115)], [0.03, 0.006], 5), satin);
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.04, 0.262, -0.075, 0.01, 1, 4, 3);
    },
    shiny,
  );
}

// ---- 1: the tin-can telephone

const LINE: Record<string, string[]> = {
  mouse: [
    '“Don’t mind me,” says the mouse. “Go on. Then what did she say?”',
    'Three on the line, and one of them is eating cheese.',
    'So that’s who has been listening in.',
  ],
  parrot: [
    '“Hello? Hello? Hello?” That wasn’t either of you.',
    'He says everything twice. He says everything twice.',
    'Tell him nothing. He’ll tell everybody.',
  ],
  frog: [
    'There’s a frog in the line. That explains the croaking.',
    '“Ribbit.” “Pardon?” “Ribbit.” It’s a bad line.',
    'He’s been on hold since Tuesday.',
  ],
};

/** Two tins and a string; and a third tin half way along it, which nobody has ever asked about. */
export const cans = piece({
  id: 'in_two_cans',
  name: 'Tin-can telephone',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { who: pick('On the line', ['mouse', 'parrot', 'frog'], 'mouse'), ...mats },
  build(o, m) {
    const [X, Y, Z] = [0.78, 0.86, 0.12];
    const can = (t: Tris, r: number, h: number) =>
      lathe(t, [p(0, 0), p(r, 0), p(r, h), p(r * 0.86, h), p(r * 0.86, 0.02), p(0, 0.02)], 12);
    const label = (t: Tris, r: number, a: number, b: number) =>
      lathe(t, [p(r, a), p(r + 0.006, a), p(r + 0.006, b), p(r, b)], 12);
    const [a, b] = halves(
      m,
      [o.a, o.b],
      [
        {
          name: 'one tin can',
          sound: 'ring',
          says: [
            'Hello? Hello? …Somebody has to be at the other end.',
            '“Hello!” said the tin. It was only you.',
            'Nobody’s there. It takes two to telephone.',
          ],
        },
        {
          name: 'the other tin can',
          sound: 'ring',
          note: 4,
          says: [
            'Ahoy? …You’ll want a friend on the other one.',
            'All you can hear is beans.',
            'It’s ringing. It’s ringing at nobody.',
          ],
        },
      ],
      (s) => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [s * X, Y, Z], by: 0.22, every: 0.3 }, () =>
          m.at({ at: [s * X, Y, Z + 0.1], lean: -68 }, () => {
            m.part('chrome', (t) => can(t, 0.115, 0.24), shiny);
            m.part(s > 0 ? o.a : o.b, (t) => label(t, 0.115, 0.05, 0.19), satin);
          }),
        );
        // What is said goes along the string, there and there.
        m.far(() => {
          for (const k of [0, 1, 2])
            m.passes(
              [-s * X * 1.8, 0, 0],
              () =>
                m.part(
                  s > 0 ? o.a : o.b,
                  (t) => ball(t, s * X * 0.9, Y - 0.02, Z + 0.1, 0.045, 1, 7, 4),
                  satin,
                ),
              { after: 0.15 + k * 0.9, lasts: 0.8, up: -0.16 },
            );
        });
      },
    );
    for (const s of [-1, 1]) {
      m.part(
        'wood',
        (t) => {
          drum(t, s * X, Z + 0.12, 0, 0.05, 0.16, 14, 0.015);
          pipe(t, [v(s * X, 0.04, Z + 0.12), v(s * X, Y - 0.09, Z + 0.12)], 0.028, 6);
        },
        satin,
      );
      m.part(
        'linen',
        (t) =>
          pipe(
            t,
            bend([s * X, Y - 0.02, Z + 0.12], [s * 0.4, Y - 0.17, Z + 0.1], [0, Y - 0.17, Z + 0.1], 4),
            0.011,
            4,
          ),
        flat,
      );
    }
    // The third.
    const y = Y - 0.44;
    m.at({ at: [0, y, Z + 0.1] }, () => {
      m.part('chrome', (t) => can(t, 0.14, 0.24), shiny);
      m.part('sunflower', (t) => label(t, 0.14, 0.05, 0.19), satin);
      m.part('linen', (t) => pipe(t, [v(-0.13, 0.22, 0), v(0, 0.27, 0), v(0.13, 0.22, 0)], 0.01, 4), flat);
    });
    m.pair(
      a,
      b,
      {
        at: [0, y + 0.12, Z + 0.1],
        after: 0.5,
        then: [
          ['pop', 0.55],
          [o.who === 'parrot' ? 'tweet' : o.who === 'frog' ? 'boing' : 'squeak', 0.9, 5],
        ],
        says: LINE[o.who]!,
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, y, Z + 0.1], by: 0.14, every: 0.9 }, () =>
          m.at({ at: [0, y + 0.2, Z + 0.08], scale: 1.9 }, () => {
            if (o.who === 'parrot') parrot(m);
            else if (o.who === 'frog') frog(m);
            else mouse(m);
            // (With earphones: he has done this before.)
            const h = o.who === 'mouse' ? 0.18 : o.who === 'frog' ? 0.1 : 0.25;
            const w = o.who === 'frog' ? 0.105 : 0.066;
            m.part('ink', (t) => pipe(t, bend([-w, h, 0], [0, h + 0.16, 0], [w, h, 0], 5), 0.009, 4), satin);
            m.part(
              'fuchsia',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * w, h, 0, 0.026, 1.2, 6, 4);
              },
              satin,
            );
          }),
        ),
    );
    for (const s of [-1, 1]) m.solidRound(s * X, Z + 0.12, 0.16, 1);
  },
});

// ---- 2: tug of war, with somebody in the middle

const TUG: Record<string, string[]> = {
  dog: [
    'Dog: one. The two of you: nil.',
    'Both ends! He has never been so happy.',
    'He’s flying. He isn’t letting go. He is never letting go.',
  ],
  goose: [
    'Goose: forty-one. Everybody else: nil.',
    'You’ve lifted her. She has noticed.',
    'She let you win that bit. Honk.',
  ],
};

/** A rope through two forks, and in the middle of it whoever won't let go. */
export const tug = piece({
  id: 'in_two_tug',
  name: 'Tug of war',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    who: pick('In the middle', ['dog', 'goose'], 'dog'),
    skin: skin('oak', 'Dog'),
    ...mats,
  },
  build(o, m) {
    const [X, Y, Z] = [0.8, 0.44, -0.08];
    const goose = o.who === 'goose';
    const n = m.toys.length;
    // One pull takes them your way and half off their feet; two pulls, all the way off, and nobody's way.
    const pull = (s: 1 | -1, inner: () => void) =>
      m.move({ k: 'open', way: [s * 0.24, 0.13, 0], time: 0.45 }, inner);
    const [a, b] = halves(
      m,
      [o.a, o.b],
      [
        {
          name: 'this end of the rope',
          sound: goose ? 'honk' : 'woof',
          says: goose
            ? [
                'She doesn’t pull. She just doesn’t let go.',
                'Honk. That means no.',
                'Fetch help. Fetch a lot of help.',
              ]
            : [
                'Grrr! (He’s smiling.)',
                'He thinks you came round to play. You did.',
                'You’d need somebody on the other end to beat him.',
              ],
        },
        {
          name: 'that end of the rope',
          sound: goose ? 'honk' : 'woof',
          note: 2,
          says: goose
            ? ['She was here first.', 'It’s her rope now.', 'Pull from both ends. It’s your only chance.']
            : [
                'Rrrrrf!',
                'He’s stronger than he looks. He looks quite strong.',
                'One of you isn’t enough for him.',
              ],
        },
      ],
      (s) => {
        // The end you hold: it jerks.
        m.move({ k: 'swing', axis: [0, 0, 1], at: [s * X, Y, Z], by: 0.2, every: 0.35 }, () =>
          m.part(
            s > 0 ? o.a : o.b,
            (t) => {
              pipe(t, [v(s * (X + 0.02), Y + 0.14, Z), v(s * (X + 0.13), Y, Z)], 0.02, 5);
              pipe(t, [v(s * (X + 0.02), Y - 0.14, Z), v(s * (X + 0.13), Y, Z)], 0.02, 5);
              pipe(t, [v(s * (X + 0.02), Y - 0.15, Z), v(s * (X + 0.02), Y + 0.15, Z)], 0.032, 7);
            },
            satin,
          ),
        );
      },
    );
    const beast = () => {
      m.part('linen', (t) => pipe(t, [v(-X + 0.02, Y, Z), v(X - 0.02, Y, Z)], 0.032, 6), matt);
      m.part('tomato', (t) => pipe(t, [v(-0.07, Y, Z), v(0.07, Y, Z)], 0.041, 6), matt);
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, Y, Z], by: 0.1, every: 0.28 }, () => {
        if (goose) {
          m.part('snow', (t) => {
            ball(t, 0, 0.25, Z + 0.34, 0.17, 0.85, 11, 7);
            pipe(
              t,
              bend([0, 0.32, Z + 0.26], [0, 0.44, Z + 0.1], [0, 0.56, Z + 0.12], 4),
              [0.075, 0.055, 0.05, 0.048, 0.05],
              7,
            );
            ball(t, 0, 0.57, Z + 0.1, 0.068, 0.95, 9, 5);
            pipe(t, [v(0, 0.28, Z + 0.45), v(0, 0.36, Z + 0.56)], [0.09, 0.02], 6);
          });
          m.part(
            'marigold',
            (t) => {
              pipe(t, [v(0, 0.55, Z + 0.05), v(0, Y + 0.02, Z)], [0.042, 0.026], 6);
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.07, 0.13, Z + 0.34), v(s * 0.07, 0.015, Z + 0.32)], 0.015, 5);
                soft(t, s * 0.07 - 0.04, s * 0.07 + 0.04, 0, 0.02, Z + 0.2, Z + 0.34, 0.008);
              }
            },
            satin,
          );
          for (const s of [-1, 1])
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: [s * 0.14, 0.3, Z + 0.34], by: s * 0.5, every: 0.3 },
              () =>
                m.part('snow-', (t) =>
                  pipe(
                    t,
                    [v(s * 0.14, 0.3, Z + 0.28), v(s * 0.2, 0.24, Z + 0.4), v(s * 0.15, 0.22, Z + 0.52)],
                    [0.03, 0.055, 0.015],
                    6,
                  ),
                ),
            );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.042, 0.59, Z + 0.052, 0.013, 1, 5, 3);
            },
            shiny,
          );
          return;
        }
        const c = o.skin;
        m.part(c, (t) => {
          soft(t, -0.12, 0.12, 0.15, 0.37, Z + 0.24, Z + 0.62, 0.09);
          ball(t, 0, 0.5, Z + 0.2, 0.135, 0.95, 11, 7);
          soft(t, -0.065, 0.065, 0.4, 0.5, Z - 0.01, Z + 0.14, 0.04);
          for (const s of [-1, 1])
            for (const z of [0.3, 0.56]) {
              pipe(t, [v(s * 0.085, 0.22, Z + z), v(s * 0.095, 0.03, Z + z - 0.03)], [0.045, 0.036], 6);
              ball(t, s * 0.095, 0.025, Z + z - 0.05, 0.043, 0.6, 6, 4);
            }
        });
        m.part(`${c}--`, (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.13, 0.5, Z + 0.22, 0.05, 1.7, 7, 5);
          ball(t, 0, 0.5, Z, 0.03, 0.9, 7, 4);
        });
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.055, 0.555, Z + 0.09, 0.017, 1.3, 6, 4);
          },
          shiny,
        );
        m.part(
          'tomato',
          (t) => lathe(t, [p(0.1, 0.355), p(0.118, 0.38), p(0.1, 0.405)], 10, 0, Z + 0.27),
          satin,
        );
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0.34, Z + 0.6], by: 0.7, every: 0.25 }, () =>
          m.part(c, (t) =>
            pipe(
              t,
              bend([0, 0.33, Z + 0.58], [0, 0.38, Z + 0.74], [0, 0.54, Z + 0.74], 4),
              [0.034, 0.028, 0.018],
              6,
            ),
          ),
        );
      });
    };
    m.of(n, () => pull(1, () => m.of(n + 1, () => pull(-1, beast), true)), true);
    for (const s of [-1, 1])
      m.part(
        'wood',
        (t) => {
          drum(t, s * (X - 0.1), Z, 0, 0.05, 0.15, 14, 0.015);
          for (const z of [-0.07, 0.07])
            pipe(
              t,
              [v(s * (X - 0.1), 0.04, Z), v(s * (X - 0.1), 0.24, Z + z), v(s * (X - 0.1), 0.82, Z + z)],
              0.022,
              6,
            );
        },
        satin,
      );
    m.pair(
      a,
      b,
      {
        at: [0, 0, Z + 0.1],
        after: 0.5,
        then: [
          [goose ? 'honk' : 'woof', 0.7, 7],
          ['cheer', 1.1],
        ],
        says: TUG[o.who]!,
      },
      () => {
        // First prize. It was engraved beforehand.
        m.far(() =>
          m.part(
            'gold',
            (t) => {
              lathe(
                t,
                [
                  p(0, 0),
                  p(0.1, 0),
                  p(0.1, 0.03),
                  p(0.022, 0.05),
                  p(0.022, 0.09),
                  p(0.09, 0.13),
                  p(0.115, 0.23),
                  p(0.1, 0.23),
                  p(0, 0.12),
                ],
                14,
                0,
                Z - 0.02,
              );
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend([s * 0.1, 0.21, Z - 0.02], [s * 0.19, 0.18, Z - 0.02], [s * 0.08, 0.13, Z - 0.02], 4),
                  0.012,
                  5,
                );
            },
            shiny,
          ),
        );
        confetti(m, 0, 1, Z, 0.5);
      },
    );
    for (const s of [-1, 1]) m.solidRound(s * (X - 0.1), Z, 0.15, 0.8);
    m.solid(-0.16, 0.16, Z + 0.1, Z + 0.62, 0.6);
  },
});

// ---- 3: a see-saw, and the ducks who sit on it

const LEVEL: Record<string, string[]> = {
  ducks: [
    'Level! Nobody breathe. Nobody…  quack.',
    'So that’s how you build a duck.',
    'One duck high is easy. This is three.',
  ],
  penguins: [
    'Level! They’ve practised this on the ice.',
    'Nobody sneeze. That one’s got a hat on.',
    'They call it the iceberg. You only see the top of it.',
  ],
  frogs: [
    'Level! It’s the highest any of them has sat still.',
    'Do NOT say “hop”.',
    'A pile of frogs. It has a name, but only frogs can say it.',
  ],
};

export const seesaw = piece({
  id: 'in_two_seesaw',
  name: 'See-saw',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    who: pick('On it', ['ducks', 'penguins', 'frogs'], 'ducks'),
    skin: skin('one', 'Plank'),
    ...mats,
  },
  build(o, m) {
    const [L, Y, Z] = [0.92, 0.42, 0.12];
    const n = m.toys.length;
    const one = (i: number) => {
      if (o.who === 'penguins') chick(m);
      else if (o.who === 'frogs') frog(m, ['leaf', 'lagoon', 'marigold'][i % 3]!);
      else duck(m, ['sunflower', 'snow', 'sunflower'][i % 3]!);
    };
    const sound: RoomSound = o.who === 'ducks' ? 'quack' : o.who === 'frogs' ? 'boing' : 'squeak';
    const its = { ducks: 'The ducks', penguins: 'The penguins', frogs: 'The frogs' }[o.who]!;
    const [a, b] = halves(
      m,
      [o.a, o.b],
      [
        {
          name: 'this end of the see-saw',
          sound: 'whee',
          then: [[sound, 0.5]],
          says: [
            `Down you go. Down everybody goes.`,
            `${its} are on your side. For now.`,
            'With one, it’s only a saw.',
          ],
        },
        {
          name: 'that end of the see-saw',
          sound: 'whee',
          note: 3,
          then: [[sound, 0.5, 4]],
          says: ['Whee! And bump.', `${its} would like it level, please.`, 'With one, it’s only a see.'],
        },
      ],
      () => {},
    );
    const tip = (s: 1 | -1, inner: () => void) =>
      m.move({ k: 'open', axis: [0, 0, 1], at: [0, Y, Z], by: -s * 0.24, time: 0.4 }, inner);
    const slide = (s: 1 | -1, inner: () => void) =>
      m.move({ k: 'open', way: [s * 0.42, 0, 0], time: 0.7 }, inner);
    m.of(
      n,
      () =>
        tip(1, () =>
          m.of(
            n + 1,
            () =>
              tip(-1, () => {
                m.part(o.skin, (t) => soft(t, -L, L, Y, Y + 0.05, Z - 0.15, Z + 0.15, 0.02), satin);
                for (const s of [-1, 1])
                  m.part(
                    s > 0 ? o.a : o.b,
                    (t) => {
                      soft(t, s * L - 0.16, s * L + 0.02, Y + 0.05, Y + 0.075, Z - 0.13, Z + 0.13, 0.012);
                      pipe(
                        t,
                        [
                          v(s * (L - 0.2), Y + 0.04, Z - 0.1),
                          v(s * (L - 0.2), Y + 0.24, Z - 0.1),
                          v(s * (L - 0.2), Y + 0.24, Z + 0.1),
                          v(s * (L - 0.2), Y + 0.04, Z + 0.1),
                        ],
                        0.016,
                        5,
                      );
                    },
                    satin,
                  );
                m.of(n, () =>
                  slide(1, () =>
                    m.of(n + 1, () =>
                      slide(-1, () => {
                        for (const i of [-1, 0, 1])
                          m.at({ at: [i * 0.19, Y + 0.05, Z], deg: i * 12 }, () => one(i + 1));
                      }),
                    ),
                  ),
                );
              }),
            true,
          ),
        ),
      true,
    );
    m.part(
      'wood',
      (t) => {
        pipe(t, [v(0, 0.2, Z - 0.2), v(0, 0.2, Z + 0.2)], 0.2, 16);
        soft(t, -0.05, 0.05, 0.36, Y, Z - 0.13, Z + 0.13, 0.02);
      },
      satin,
    );
    m.part(
      'metal',
      (t) => {
        for (const z of [-0.13, 0.11]) pipe(t, [v(0, 0.2, Z + z), v(0, 0.2, Z + z + 0.02)], 0.206, 16);
      },
      satin,
    );
    m.pair(
      a,
      b,
      {
        at: [0, Y + 0.25, Z],
        after: 0.8,
        then: [
          [sound, 0.8],
          [sound, 1.15, 4],
          [sound, 1.5, 7],
          ['cheer', 1.9],
        ],
        says: LEVEL[o.who]!,
      },
      () => {
        const up = o.who === 'penguins' ? 0.2 : o.who === 'frogs' ? 0.17 : 0.21;
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, Y, Z], by: 0.05, every: 1.1 }, () => {
          for (const i of [-1, 1]) m.at({ at: [i * 0.095, Y + 0.05 + up, Z] }, () => one(i + 1));
          m.at({ at: [0, Y + 0.05 + up * 2, Z] }, () => {
            one(1);
            m.at({ at: [0, o.who === 'penguins' ? 0.22 : o.who === 'frogs' ? 0.18 : 0.25, -0.02] }, () => {
              m.part('fuchsia', (t) => lathe(t, [p(0, 0), p(0.05, 0), p(0, 0.13)], 9), satin);
              m.part('sunflower', (t) => ball(t, 0, 0.135, 0, 0.02, 1, 6, 4), satin);
            });
          });
        });
        confetti(m, 0, 1.15, Z, 0.42);
      },
    );
    m.solid(-0.3, 0.3, Z - 0.2, Z + 0.2, 0.45);
  },
});

// ---- 4: a toaster for two

const FILLED: Record<string, string[]> = {
  cheese: [
    'Two slices! That’s not toast. That’s a SANDWICH.',
    'One of you is the top. One of you is the bottom. Don’t argue.',
    'It’s looking at you. It looks delicious.',
  ],
  ice: [
    'A toasted ice-cream sandwich. Quick, before it finds out.',
    'Hot, cold, hot. Nobody has ever stopped at one.',
    'Two slices and three scoops. That’s the sum of all sums.',
  ],
  mouse: [
    'There was somebody in it. “Do you MIND?”',
    'Mouse on toast. No! Mouse IN toast. Fast asleep.',
    '“It’s warm, it’s quiet, and there are crumbs,” says the mouse.',
  ],
};

export const toaster = piece({
  id: 'in_two_toaster',
  name: 'Toaster for two',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { with: pick('Between them', ['cheese', 'ice', 'mouse'], 'cheese'), skin: skin('two'), ...mats },
  build(o, m) {
    const [W, H, Z] = [0.5, 0.62, 0.12];
    m.part(
      o.skin,
      (t) => {
        soft(t, -W, W, 0.05, H - 0.06, Z - 0.24, Z + 0.24, 0.12);
        for (const z of [-0.18, 0.02, 0.18])
          soft(
            t,
            -W + 0.06,
            W - 0.06,
            H - 0.12,
            H,
            Z + z - (z ? 0.05 : 0.03),
            Z + z + (z ? 0.05 : 0.03),
            0.02,
          );
        for (const s of [-1, 1])
          soft(t, s * (W - 0.07) - 0.05, s * (W - 0.07) + 0.05, H - 0.12, H, Z - 0.2, Z + 0.2, 0.02);
      },
      shiny,
    );
    m.part('ink', (t) => box(t, -W + 0.1, W - 0.1, H - 0.05, H - 0.04, Z - 0.17, Z + 0.17), { gloss: 0.6 });
    m.part(
      'chrome',
      (t) => {
        soft(t, -W - 0.01, W + 0.01, 0.12, 0.17, Z - 0.25, Z + 0.25, 0.02);
        for (const s of [-1, 1])
          for (const z of [-0.14, 0.14]) drum(t, s * (W - 0.12), Z + z, 0, 0.06, 0.045, 8, 0.01);
      },
      shiny,
    );
    // A face, near enough: two knobs and a dial.
    m.part('snow', (t) => board(t, round(18, 0.1, 0, 0.36), Z - 0.262, 0.03, 0.01), shiny);
    m.part('tomato', (t) => pipe(t, [v(0, 0.36, Z - 0.27), v(0.045, 0.415, Z - 0.27)], 0.012, 5), satin);
    const slice = (z: number): P2[] => {
      const k = z;
      return (
        [
          [-0.25, 0],
          [0.25, 0],
          [0.27, 0.28],
          [0.31, 0.38],
          [0.26, 0.49],
          [0.12, 0.52],
          [-0.12, 0.52],
          [-0.26, 0.49],
          [-0.31, 0.38],
          [-0.27, 0.28],
        ] as P2[]
      ).map(([x, y]) => [x * k, y * k + 0.02] as P2);
    };
    const bread = (z: number) => {
      m.part('toast', (t) => board(t, slice(1), z - 0.04, 0.08, 0.015), matt);
      m.part(
        'bread+',
        (t) =>
          board(
            t,
            slice(0.84).map(([x, y]) => [x, y + 0.04] as P2),
            z - 0.045,
            0.09,
          ),
        matt,
      );
    };
    const [a, b] = halves(
      m,
      [o.a, o.b],
      [
        {
          name: 'one slice',
          sound: 'pop',
          then: [['ring', 0.1, 5]],
          says: [
            'Ping! One slice. That’s toast.',
            'Half a sandwich, at the most.',
            'Butter it if you can catch it.',
          ],
        },
        {
          name: 'the other slice',
          sound: 'pop',
          note: 4,
          then: [['ring', 0.1, 9]],
          says: [
            'Ping! Just the one. It looks lonely.',
            'Toast. It’s only bread that has seen things.',
            'It wants another slice and something in between.',
          ],
        },
      ],
      (s) => {
        // (Yours is the near one, or the far one.)
        const z = Z - s * 0.1;
        m.move({ k: 'open', way: [0, 0.43, 0], time: 0.09 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, H, z], by: s * 0.05, every: 0.8 }, () =>
            m.at({ at: [0, 0.2, 0] }, () => bread(z)),
          ),
        );
        m.move({ k: 'open', way: [0, -0.2, 0], time: 0.12 }, () =>
          m.part(
            s > 0 ? o.a : o.b,
            (t) =>
              soft(t, s * (W - 0.12) - 0.07, s * (W - 0.12) + 0.07, 0.42, 0.48, Z - 0.33, Z - 0.24, 0.02),
            shiny,
          ),
        );
      },
    );
    m.pair(
      a,
      b,
      {
        at: [0, H + 0.2, Z],
        after: 0.35,
        then: [
          ['pop', 0.35, 7],
          [o.with === 'mouse' ? 'snore' : 'cheer', 0.9],
        ],
        says: FILLED[o.with]!,
      },
      () => {
        const y = H + 0.02;
        const front = Z - 0.15;
        if (o.with === 'cheese') {
          m.part(
            'cheese',
            (t) =>
              board(
                t,
                [
                  p(-0.33, 0.12),
                  p(-0.2, 0.02),
                  p(0, 0.1),
                  p(0.2, 0.02),
                  p(0.33, 0.12),
                  p(0.34, 0.5),
                  p(0, 0.6),
                  p(-0.34, 0.5),
                ].map(([x, q]) => [x, q + y] as P2),
                Z - 0.055,
                0.05,
                0.01,
              ),
            satin,
          );
          m.part('lettuce', (t) => {
            for (let i = 0; i < 9; i++) {
              const [c, s] = [cos((i / 8) * Math.PI), sin((i / 8) * Math.PI)];
              ball(t, c * 0.33, y + 0.26 + s * 0.31, Z + 0.03, 0.065, 1, 6, 4);
            }
          });
          m.part('tomato2', (t) => board(t, round(12, 0.13, 0.14, y + 0.52), Z - 0.03, 0.04, 0.01), satin);
        } else if (o.with === 'ice') {
          for (const [x, c] of [
            [-0.2, 'icing'],
            [0.2, 'mintice'],
            [0, 'choc'],
          ] as const)
            m.part(c, (t) => ball(t, x, y + (x ? 0.5 : 0.62), Z, 0.15, 0.95, 11, 7), satin);
          m.part('tomato', (t) => ball(t, 0, y + 0.79, Z, 0.045, 1, 7, 4), shiny);
        } else {
          m.part('snow', (t) => soft(t, -0.32, 0.32, y + 0.16, y + 0.54, Z - 0.05, Z + 0.05, 0.03), matt);
          m.at({ at: [0, y + 0.42, Z - 0.01], scale: 1.45 }, () => mouse(m));
          m.part(
            'lagoon',
            (t) => lathe(t, [p(0, 0), p(0.085, 0), p(0.05, 0.12), p(0, 0.2)], 9, 0.0, Z),
            satin,
          );
        }
        if (o.with !== 'mouse') {
          // Two olives on sticks: it can see you.
          m.part('snow', (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.1, y + 0.32, front, 0.055, 1, 8, 5);
          });
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.095, y + 0.315, front - 0.045, 0.022, 1, 6, 4);
              pipe(
                t,
                bend([-0.09, y + 0.2, front + 0.02], [0, y + 0.12, front], [0.09, y + 0.2, front + 0.02], 4),
                0.012,
                5,
              );
            },
            shiny,
          );
        }
      },
    );
    m.solid(-W, W, Z - 0.24, Z + 0.24, H);
  },
});

// ---- 5: shadows

/** A shadow is an outline or a few, and holes the light comes through; you are the light. */
interface Shade {
  dark: readonly (readonly P2[])[];
  light?: readonly (readonly P2[])[];
}
interface Tale {
  a: Shade;
  b: Shade;
  /** What the two of them turn out to be; and something in it that has a colour. */
  both: Shade;
  bright: { c: string; of: readonly (readonly P2[])[] };
  names: readonly [string, string];
  one: readonly [string[], string[]];
  says: string[];
  sounds: readonly [RoomSound, RoomSound, RoomSound];
}
const oval = (x: number, y: number, rx: number, ry: number, n = 14): P2[] =>
  round(n, 1).map(([a, b]) => [x + a * rx, y + b * ry] as P2);
/** An outline by its corners, x and y in turn. */
const pts = (q: readonly number[]): P2[] =>
  Array.from({ length: q.length / 2 }, (_, i) => [q[i * 2]!, q[i * 2 + 1]!] as P2);
/** The same with its corners cut, twice: nothing alive has corners. */
const soften = (q: readonly number[]): P2[] => {
  let out = pts(q);
  for (let k = 0; k < 2; k++)
    out = out.flatMap(([x, y], i) => {
      const [u, w] = out[(i + 1) % out.length]!;
      return [
        [x * 0.75 + u * 0.25, y * 0.75 + w * 0.25],
        [x * 0.25 + u * 0.75, y * 0.25 + w * 0.75],
      ] as P2[];
    });
  return out;
};
/** Teeth from (x, y) to (u, w), `n` of them, `h` long, to its left or its right. */
const teeth = (x: number, y: number, u: number, w: number, n: number, h: number): P2[][] =>
  Array.from({ length: n }, (_, i) => {
    const at = (k: number) => [x + (u - x) * k, y + (w - y) * k] as const;
    const [a, b] = [at((i + 0.1) / n), at((i + 0.9) / n)];
    const l = Math.sqrt((u - x) * (u - x) + (w - y) * (w - y));
    return pts([...a, ...b, (a[0] + b[0]) / 2 - ((w - y) / l) * h, (a[1] + b[1]) / 2 + ((u - x) / l) * h]);
  });
const TALES: Record<string, Tale> = {
  crocodile: {
    names: ['a crocodile’s shadow', 'a bird’s shadow'],
    a: {
      dark: [
        // Body and tail, legs, his nose; and a smile with teeth in it.
        soften([
          0.3, 0.42, 0.46, 0.44, 0.58, 0.38, 0.63, 0.46, 0.7, 0.62, 0.74, 0.6, 0.72, 0.36, 0.62, 0.2, 0.46,
          0.18, 0.28, 0.2,
        ]),
        pts([0.54, 0.24, 0.45, 0.24, 0.44, 0.09, 0.54, 0.09]),
        pts([0.36, 0.24, 0.27, 0.24, 0.26, 0.09, 0.36, 0.09]),
        soften([
          0.34, 0.43, 0.24, 0.52, 0.17, 0.42, 0, 0.39, -0.06, 0.44, -0.12, 0.4, -0.12, 0.33, 0.34, 0.33,
        ]),
        soften([0.34, 0.3, -0.08, 0.28, -0.09, 0.22, 0.1, 0.18, 0.34, 0.18]),
        pts([0.36, 0.36, 0.26, 0.36, 0.26, 0.24, 0.36, 0.24]),
        ...teeth(-0.1, 0.34, 0.2, 0.34, 5, -0.05),
        ...teeth(0.33, 0.41, 0.56, 0.38, 4, 0.07),
      ],
      light: [oval(0.23, 0.45, 0.018, 0.022, 8)],
    },
    b: {
      dark: [
        soften([-0.26, 0.46, -0.2, 0.34, -0.3, 0.26, -0.44, 0.3, -0.64, 0.42, -0.66, 0.48, -0.44, 0.5]),
        oval(-0.25, 0.53, 0.085, 0.08),
        pts([-0.19, 0.58, -0.07, 0.52, -0.19, 0.49]),
        pts([-0.33, 0.3, -0.31, 0.3, -0.31, 0.12, -0.33, 0.12]),
        pts([-0.38, 0.3, -0.36, 0.3, -0.36, 0.12, -0.38, 0.12]),
        pts([-0.38, 0.13, -0.38, 0.1, -0.22, 0.1, -0.22, 0.13]),
      ],
      light: [oval(-0.24, 0.55, 0.016, 0.02, 8)],
    },
    both: {
      // His mouth is as wide as it goes, and the bird stands in it.
      dark: [
        soften([
          0.34, 0.46, 0.5, 0.44, 0.6, 0.36, 0.64, 0.44, 0.69, 0.6, 0.73, 0.58, 0.72, 0.34, 0.64, 0.16, 0.48,
          0.14, 0.28, 0.16,
        ]),
        pts([0.56, 0.2, 0.47, 0.2, 0.46, 0.05, 0.56, 0.05]),
        pts([0.38, 0.2, 0.29, 0.2, 0.28, 0.05, 0.38, 0.05]),
        soften([
          0.4, 0.44, 0.33, 0.6, 0.22, 0.62, 0.02, 0.86, 0, 0.95, -0.09, 0.95, -0.11, 0.86, 0.16, 0.4, 0.3,
          0.3,
        ]),
        soften([0.4, 0.34, 0.16, 0.3, -0.26, 0.27, -0.3, 0.21, -0.24, 0.16, 0.1, 0.12, 0.4, 0.14]),
        pts([0.42, 0.44, 0.2, 0.36, 0.2, 0.2, 0.42, 0.2]),
        ...teeth(0.13, 0.46, -0.08, 0.81, 6, 0.05),
        ...teeth(-0.27, 0.26, 0.12, 0.3, 6, 0.05),
        // (Her.)
        soften([-0.06, 0.52, -0.03, 0.42, -0.08, 0.37, -0.16, 0.38, -0.28, 0.47, -0.3, 0.52, -0.16, 0.53]),
        oval(-0.06, 0.55, 0.052, 0.05, 12),
        pts([-0.1, 0.39, -0.085, 0.39, -0.085, 0.27, -0.1, 0.27]),
      ],
      light: [oval(0.29, 0.54, 0.018, 0.022, 8), oval(-0.055, 0.565, 0.011, 0.013, 8)],
    },
    bright: {
      c: 'fuchsia',
      of: [
        pts([-0.12, 0.5, -0.1, 0.48, 0.02, 0.6, 0, 0.62]),
        pts([-0.01, 0.585, 0.02, 0.555, 0.09, 0.6, 0.05, 0.65]),
      ],
    },
    one: [
      [
        'Snap! …It’s a hand. It’s mostly a hand.',
        'He’s very flat, for a crocodile.',
        'He has somebody to meet. Go and stand on the other one.',
      ],
      [
        'Tweet. It’s quite a small part, for now.',
        'A bird, waiting. She has an appointment.',
        'She does teeth. She needs somebody with teeth.',
      ],
    ],
    says: [
      'He won’t eat her. She’s his dentist.',
      '“Open wide.” “Aaaah.” “Wider.” “AAAAH.”',
      'Twice a day, and once more after toffee.',
    ],
    sounds: ['clunk', 'tweet', 'swish'],
  },
  rabbit: {
    names: ['a rabbit’s shadow', 'a hat’s shadow'],
    a: {
      dark: [
        soften([0.48, 0.12, 0.54, 0.26, 0.48, 0.42, 0.34, 0.48, 0.2, 0.4, 0.18, 0.14, 0.26, 0.08]),
        oval(0.27, 0.54, 0.12, 0.1),
        soften([0.3, 0.6, 0.24, 0.78, 0.26, 0.92, 0.32, 0.94, 0.35, 0.8, 0.35, 0.6]),
        soften([0.36, 0.56, 0.38, 0.76, 0.46, 0.88, 0.52, 0.84, 0.46, 0.68, 0.38, 0.54]),
        oval(0.54, 0.18, 0.06, 0.06, 12),
        oval(0.2, 0.1, 0.08, 0.035, 10),
      ],
      light: [oval(0.22, 0.56, 0.02, 0.024, 8)],
    },
    b: {
      dark: [
        soften([-0.68, 0.18, -0.4, 0.13, -0.06, 0.18, -0.06, 0.11, -0.4, 0.06, -0.68, 0.11]),
        pts([-0.55, 0.14, -0.17, 0.14, -0.13, 0.62, -0.59, 0.62]),
      ],
      light: [pts([-0.558, 0.2, -0.162, 0.2, -0.157, 0.27, -0.563, 0.27])],
    },
    both: {
      dark: [
        soften([-0.4, 0.42, 0, 0.36, 0.4, 0.42, 0.4, 0.34, 0, 0.28, -0.4, 0.34]),
        pts([-0.26, 0.38, 0.26, 0.38, 0.2, 0.03, -0.2, 0.03]),
        oval(0, 0.54, 0.15, 0.14, 18),
        soften([-0.13, 0.6, -0.16, 0.82, -0.13, 1, -0.07, 1, -0.03, 0.82, -0.02, 0.6]),
        soften([0.13, 0.6, 0.17, 0.8, 0.26, 0.88, 0.32, 0.83, 0.24, 0.72, 0.06, 0.6]),
        oval(-0.21, 0.45, 0.065, 0.055, 12),
        oval(0.21, 0.45, 0.065, 0.055, 12),
      ],
      light: [
        oval(-0.055, 0.57, 0.022, 0.028, 10),
        oval(0.055, 0.57, 0.022, 0.028, 10),
        pts([-0.03, 0.485, 0.03, 0.485, 0.028, 0.43, -0.028, 0.43]),
      ],
    },
    bright: {
      c: 'fuchsia',
      of: [pts([-0.248, 0.31, 0.248, 0.31, 0.236, 0.24, -0.236, 0.24]), oval(0, 0.515, 0.02, 0.015, 8)],
    },
    one: [
      [
        'A rabbit! …Now you see her.',
        'Two fingers up and a thumb. Or a rabbit.',
        'She’s lost something. It’s tall and it goes on your head.',
      ],
      [
        'A hat, with nobody in it. Yet.',
        'It’s a very good hat. It’s only empty.',
        'Any second now. All it needs is a rabbit.',
      ],
    ],
    says: ['Ta-daa! Where were you hiding her?', 'It isn’t magic. It’s two of you.', 'The hat says ow.'],
    sounds: ['boing', 'thump', 'chime'],
  },
  whale: {
    names: ['a whale’s shadow', 'a boat’s shadow'],
    a: {
      dark: [
        soften([
          0.02, 0.24, 0.02, 0.42, 0.16, 0.54, 0.34, 0.5, 0.52, 0.32, 0.58, 0.44, 0.5, 0.6, 0.6, 0.58, 0.65,
          0.5, 0.7, 0.6, 0.74, 0.58, 0.7, 0.42, 0.64, 0.22, 0.46, 0.1, 0.14, 0.12,
        ]),
        soften([0.3, 0.2, 0.42, 0.06, 0.46, 0.02, 0.32, 0.06, 0.24, 0.16]),
      ],
      light: [oval(0.13, 0.34, 0.018, 0.022, 8), pts([0.04, 0.24, 0.16, 0.22, 0.16, 0.235, 0.04, 0.255])],
    },
    b: {
      dark: [
        soften([-0.66, 0.36, -0.06, 0.36, -0.12, 0.2, -0.2, 0.14, -0.54, 0.14, -0.6, 0.22]),
        pts([-0.4, 0.3, -0.37, 0.3, -0.37, 0.86, -0.4, 0.86]),
        pts([-0.35, 0.4, -0.12, 0.4, -0.35, 0.8]),
        pts([-0.42, 0.4, -0.58, 0.4, -0.42, 0.7]),
        pts([-0.39, 0.86, -0.28, 0.89, -0.39, 0.93]),
      ],
      light: [oval(-0.3, 0.27, 0.02, 0.02, 8), oval(-0.42, 0.27, 0.02, 0.02, 8)],
    },
    both: {
      dark: [
        soften([
          -0.44, 0.14, -0.46, 0.28, -0.34, 0.4, -0.12, 0.42, 0.14, 0.34, 0.34, 0.2, 0.44, 0.28, 0.38, 0.44,
          0.48, 0.42, 0.54, 0.34, 0.6, 0.46, 0.66, 0.42, 0.6, 0.26, 0.48, 0.1, 0.24, 0.02, -0.24, 0.02,
        ]),
        // (On the top of what he blows.)
        soften([-0.5, 0.8, 0.02, 0.8, -0.05, 0.67, -0.12, 0.63, -0.36, 0.63, -0.43, 0.67]),
        pts([-0.265, 0.76, -0.24, 0.76, -0.24, 1.03, -0.265, 1.03]),
        pts([-0.22, 0.82, -0.06, 0.82, -0.22, 1]),
        pts([-0.285, 0.82, -0.4, 0.82, -0.285, 0.95]),
      ],
      light: [
        oval(-0.33, 0.25, 0.018, 0.022, 8),
        pts([-0.45, 0.15, -0.3, 0.13, -0.3, 0.145, -0.44, 0.165]),
        oval(-0.19, 0.725, 0.018, 0.018, 8),
        oval(-0.29, 0.725, 0.018, 0.018, 8),
      ],
    },
    bright: {
      c: 'lagoon',
      of: [
        soften([
          -0.27, 0.4, -0.21, 0.4, -0.18, 0.56, -0.06, 0.62, 0.02, 0.54, 0.05, 0.5, 0.06, 0.6, -0.04, 0.68,
          -0.44, 0.68, -0.54, 0.6, -0.53, 0.5, -0.5, 0.54, -0.42, 0.62, -0.3, 0.56,
        ]),
        oval(0.07, 0.42, 0.02, 0.028, 8),
        oval(-0.55, 0.42, 0.02, 0.028, 8),
      ],
    },
    one: [
      ['A whale. He’s holding something in.', 'That’s not a rock.', 'He’d love a boat. To look at. He says.'],
      [
        'A little boat on a very quiet sea.',
        'Not a wave in sight. Hm.',
        'It’s going nowhere. It wants a whale behind it.',
      ],
    ],
    says: [
      'Thar she blows! …Up she goes!',
      'It was only a sneeze. “Bless you!” shout the sailors.',
      'The quickest way up is on a whale.',
    ],
    sounds: ['bubbles', 'toot', 'splash'],
  },
};

/** A sheet, two torches, and what you make of them. */
export const shadows = piece({
  id: 'in_two_shadows',
  name: 'Shadow theatre',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    of: pick('Playing', ['crocodile', 'rabbit', 'whale'], 'crocodile'),
    skin: skin('three', 'Frame'),
    ...mats,
  },
  build(o, m) {
    const [Z, Y] = [0.24, 0.13];
    const tale = TALES[o.of]!;
    const draw = (t: Tris, of: readonly (readonly P2[])[], z: number) => {
      for (const q of of) {
        const solid: Tris = [];
        board(
          solid,
          q.map(([x, y]) => [x, y + Y] as P2),
          0,
          0.001,
        );
        // (Its face only, on the sheet.)
        for (let i = 0; i < solid.length; i += 9)
          if ([2, 5, 8].every((k) => Math.abs(solid[i + k]!) < 1e-6))
            for (let k = 0; k < 9; k++) t.push(k % 3 === 2 ? z : solid[i + k]!);
      }
    };
    m.part('linen', (t) => soft(t, -0.74, 0.74, Y, Y + 1.06, Z, Z + 0.03, 0.01), matt);
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, s * 0.77 - 0.045, s * 0.77 + 0.045, 0.02, Y + 1.1, Z - 0.03, Z + 0.06, 0.02);
          soft(t, s * 0.77 - 0.05, s * 0.77 + 0.05, 0, 0.06, Z - 0.16, Z + 0.2, 0.02);
        }
        soft(t, -0.8, 0.8, Y - 0.07, Y + 0.01, Z - 0.03, Z + 0.06, 0.02);
        soft(t, -0.86, 0.86, Y + 1.05, Y + 1.15, Z - 0.05, Z + 0.07, 0.03);
      },
      satin,
    );
    // Curtains, tied back.
    m.part(
      `${o.skin}-`,
      (t) => {
        for (const s of [-1, 1])
          board(
            t,
            [
              p(s * 0.74, Y + 1.05),
              p(s * 0.4, Y + 1.05),
              p(s * 0.6, Y + 0.8),
              p(s * 0.68, Y + 0.5),
              p(s * 0.74, Y + 0.5),
            ],
            Z - 0.028,
            0.024,
            0.005,
          );
      },
      matt,
    );
    const [a, b] = halves(
      m,
      [o.a, o.b],
      tale.names.map((name, i) => ({ name, sound: tale.sounds[i]!, says: tale.one[i]! })) as [Half, Half],
      (s) => {
        // A torch each, on the floor, looking up.
        m.at({ at: [s * 0.3, 0, -0.2], lean: 50 }, () => {
          m.part(
            s > 0 ? o.a : o.b,
            (t) =>
              lathe(t, [p(0, 0), p(0.04, 0), p(0.04, 0.14), p(0.068, 0.2), p(0.068, 0.23), p(0, 0.23)], 10),
            satin,
          );
          m.part('bulb', (t) => drum(t, 0, 0, 0.228, 0.238, 0.056, 10, 0.004), { glow: 1 });
        });
        m.appear(
          [s * 0.34, Y + 0.4, Z],
          () => {
            m.part('butter', (t) => draw(t, [oval(s * 0.34, 0.42, 0.37, 0.38, 20)], Z - 0.004), {
              ...flat,
              glow: 0.7,
            });
            const own = s > 0 ? tale.a : tale.b;
            m.part('slate-', (t) => draw(t, own.dark, Z - 0.008), flat);
            m.part('butter', (t) => draw(t, own.light ?? [], Z - 0.01), { ...flat, glow: 0.7 });
          },
          { after: 0.05 },
        );
        m.cue({ after: 0.05 }, () => m.lamp([s * 0.34, Y + 0.45, Z - 0.55], 'bulb', 0.35, 2));
      },
    );
    m.pair(
      a,
      b,
      {
        at: [0, Y + 0.45, Z],
        after: 0.7,
        then: [
          [tale.sounds[2], 0.75],
          ['cheer', 1.4],
        ],
        says: tale.says,
      },
      () => {
        m.part(
          'bulb',
          (t) => draw(t, [[p(-0.72, 0.01), p(0.72, 0.01), p(0.72, 1.04), p(-0.72, 1.04)]], Z - 0.012),
          { ...flat, glow: 0.8 },
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, Y + 0.1, Z], by: 0.035, every: 0.7 }, () => {
          m.part('slate-', (t) => draw(t, tale.both.dark, Z - 0.018), flat);
          m.part('bulb', (t) => draw(t, tale.both.light ?? [], Z - 0.02), { ...flat, glow: 0.8 });
          m.part(tale.bright.c, (t) => draw(t, tale.bright.of, Z - 0.022), { ...flat, glow: 0.5 });
        });
      },
    );
    m.solid(-0.82, 0.82, Z - 0.05, Z + 0.1, Y + 1.1);
  },
});

// ---- 6: bubbles

const INSIDE: Record<string, string[]> = {
  cat: [
    'That’s not a bubble. That’s a cat with a bubble on.',
    'She isn’t cross. That’s just her face.',
    'Nobody move. Nobody sneeze. Nobody have a pin.',
  ],
  teddy: [
    'He’s the first bear in space. Nearly.',
    'He always said he’d go far. That’s about a metre.',
    'One small float for a bear.',
  ],
  penguin: [
    'He’s flying! Don’t tell him how.',
    'He’s waited his whole life for this. So have you.',
    'All the other penguins will want one.',
  ],
};

export const bubbles = piece({
  id: 'in_two_bubbles',
  name: 'Bubble tub',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    who: pick('In the big one', ['cat', 'teddy', 'penguin'], 'cat'),
    skin: skin('one', 'Tub'),
    ...mats,
  },
  build(o, m) {
    const Z = 0.14;
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.27, 0),
            p(0.33, 0.3),
            p(0.36, 0.31),
            p(0.36, 0.35),
            p(0.3, 0.35),
            p(0.27, 0.25),
            p(0, 0.25),
          ],
          16,
          0,
          Z,
        ),
      satin,
    );
    m.part(
      'metal',
      (t) => lathe(t, [p(0.3, 0.13), p(0.315, 0.14), p(0.32, 0.18), p(0.3, 0.18)], 20, 0, Z),
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 8; i++) {
          const [c, s] = [cos((i / 8) * TAU), sin((i / 8) * TAU)];
          ball(t, c * 0.2, 0.33, Z + s * 0.2, 0.075 + (i % 3) * 0.02, 0.8, 6, 3);
        }
        ball(t, 0, 0.36, Z, 0.13, 0.7, 8, 4);
      },
      { gloss: 0.8 },
    );
    const [a, b] = halves(
      m,
      [o.a, o.b],
      [
        {
          name: 'one bubble hoop',
          sound: 'bubbles',
          then: [
            ['pop', 2.2],
            ['pop', 3.1, 5],
          ],
          says: [
            'Blub. Small ones. They want more puff.',
            'Pop. Pop. That’s one of you for you.',
            'Two of you could make a BIG one.',
          ],
        },
        {
          name: 'the other bubble hoop',
          sound: 'bubbles',
          note: 4,
          then: [
            ['pop', 2.5, 3],
            ['pop', 3.4, 8],
          ],
          says: [
            'Ooh. Ah. Pop.',
            'It’s a start. It’s not a big start.',
            'Get a friend on the other hoop. Then stand back.',
          ],
        },
      ],
      (s) => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [s * 0.28, 0.35, Z], by: s * 0.3, every: 1.2 }, () =>
          m.part(
            s > 0 ? o.a : o.b,
            (t) => {
              pipe(t, [v(s * 0.24, 0.28, Z), v(s * 0.55, 0.62, Z)], 0.02, 6);
              // (The hoop stands up on the end of its stick.)
              const q = Array.from({ length: 15 }, (_, i) =>
                v(s * 0.66 + cos((i / 14) * TAU) * 0.15, 0.73 + sin((i / 14) * TAU) * 0.15, Z),
              );
              pipe(t, q, 0.02, 5);
            },
            shiny,
          ),
        );
        m.far(() => {
          for (const [k, r, x] of [
            [0, 0.1, 0.02],
            [1, 0.07, -0.1],
            [2, 0.12, 0.08],
          ] as const)
            m.passes(
              [x - s * 0.1, 1, -0.1],
              () =>
                m.part(
                  ['screen', 'icing', 'mintice'][k]!,
                  (t) => ball(t, s * 0.66 + x, 0.75, Z - 0.05, r, 1, 8, 5),
                  { clear: true, gloss: 1 },
                ),
              { after: 0.1 + k * 0.7, lasts: 2 },
            );
        });
      },
    );
    m.pair(
      a,
      b,
      {
        at: [0, 0.42, Z],
        after: 0.6,
        then: [
          ['bubbles', 0.6, -7],
          [o.who === 'cat' ? 'meow' : o.who === 'teddy' ? 'giggle' : 'squeak', 1.5],
        ],
        says: INSIDE[o.who]!,
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.2, 0], every: 2.6 }, () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1, Z], by: 0.14, every: 2.1 }, () => {
            m.at({ at: [0, o.who === 'cat' ? 0.72 : 0.76, Z], scale: o.who === 'cat' ? 1.45 : 1.3 }, () => {
              if (o.who === 'cat') catSitting(m, 'ginger');
              else if (o.who === 'teddy') teddy(m);
              else penguin(m);
            });
            // Some of it stayed on.
            const y = o.who === 'cat' ? 1.26 : 1.3;
            m.part('snow', (t) => {
              ball(t, 0, y, Z, 0.07, 0.9, 7, 4);
              ball(t, 0.05, y + 0.06, Z, 0.045, 1, 6, 4);
            });
          });
          m.part('screen', (t) => ball(t, 0, 1.02, Z, 0.46, 1, 18, 10), { clear: true, gloss: 1 });
          m.part(
            'snow',
            (t) => {
              pipe(
                t,
                bend([-0.32, 1.2, Z - 0.22], [-0.26, 1.34, Z - 0.24], [-0.12, 1.4, Z - 0.22], 4),
                0.018,
                5,
              );
              ball(t, -0.36, 1.08, Z - 0.22, 0.02, 1, 5, 3);
            },
            { ...flat, glow: 0.3 },
          );
        }),
    );
    m.solidRound(0, Z, 0.36, 0.45);
  },
});

/** All of them, as next door has the next: which piece, and how many endings each has (`household.ts`). */
export const FOR_TWO: readonly { p: string; o: string; of: readonly string[] }[] = [
  { p: 'in_two_cans', o: 'who', of: ['mouse', 'parrot', 'frog'] },
  { p: 'in_two_seesaw', o: 'who', of: ['ducks', 'penguins', 'frogs'] },
  { p: 'in_two_bubbles', o: 'who', of: ['cat', 'teddy', 'penguin'] },
  { p: 'in_two_tug', o: 'who', of: ['dog', 'goose'] },
  { p: 'in_two_shadows', o: 'of', of: ['crocodile', 'rabbit', 'whale'] },
  { p: 'in_two_toaster', o: 'with', of: ['cheese', 'ice', 'mouse'] },
];

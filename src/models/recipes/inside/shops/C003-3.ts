import { count, piece, size } from '../../../../inside/furniture';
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
  heart,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { around, bird, disc, flat, folk, glasses, matt, satin, shiny, strip, tillOn } from './_folk';

/** The pet shop. You walk in through the cat; the pets have it from there. */

/** The tongue, from the door to the middle of the shop: soft, pink, and it knows you’re there. */
export const tongue = piece({
  id: 'in_c003_3_tongue',
  name: 'Tongue',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 1.9, 1, 3, 0.1), l: size('Length', 3.2, 1.5, 6, 0.1) },
  build(o, m) {
    const { w, l } = o;
    const edge: P2[] = [
      p(-w * 0.42, -l / 2),
      p(-w * 0.5, l * 0.05),
      ...Array.from({ length: 13 }, (_, i) =>
        p(-cos((i / 12) * 3.1416) * w * 0.5, l * 0.2 + sin((i / 12) * 3.1416) * w * 0.42),
      ),
      p(w * 0.5, l * 0.05),
      p(w * 0.42, -l / 2),
    ];
    m.toy(
      {
        name: 'tongue',
        kind: 'once',
        secs: 1.6,
        sound: 'boing',
        tread: true,
        says: ['Mlem.', 'It’s a rug. It’s mostly a rug.', 'It says you taste of outside.'],
      },
      () => {
        m.part(
          'flamingo-',
          (t) =>
            facing(
              t,
              edge.map(([x, z]) => v(x, 0.007, z)),
              [0, 1, 0],
            ),
          flat,
        );
        m.part(
          'flamingo',
          (t) =>
            facing(
              t,
              edge.map(([x, z]) => v(x * 0.92, 0.014, z * 0.97 - (z < 0 ? 0.03 * l : 0) * 0)),
              [0, 1, 0],
            ),
          { ...flat, gloss: 0.8 },
        );
      },
    );
    m.part(
      'coral',
      (t) => strip(t, [v(0, 0.019, -l * 0.46), v(0.02, 0.019, 0), v(0, 0.019, l * 0.32)], 0.07),
      flat,
    );
    // Two teeth, either side of the way in.
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          lathe(
            t,
            [p(0, 0), p(0.17, 0), p(0.15, 0.16), p(0.07, 0.36), p(0, 0.42)],
            12,
            s * (w * 0.5 + 0.28),
            -l / 2 + 0.24,
          );
      },
      shiny,
    );
  },
});

/** Tabby stripes for a wall, from the corners in. */
export const tabby = piece({
  id: 'in_c003_3_tabby',
  name: 'Tabby stripes',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 4, 1, 12, 0.1),
    h: size('Height', 3.4, 2, 5, 0.1),
    n: count('Stripes', 4, 2, 8),
    l: size('How long', 1, 0.3, 3, 0.1),
  },
  build(o, m) {
    m.part(
      'ginger',
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (const s of [-1, 1]) {
            const y = ((i + 0.6) / o.n) * o.h;
            const l = o.l * (i % 2 ? 0.7 : 1);
            const x = (s * o.w) / 2;
            board(
              t,
              [
                p(x, y - 0.13),
                p(x - s * l * 0.55, y - 0.02),
                p(x - s * l, y + 0.1),
                p(x - s * l * 0.5, y + 0.12),
                p(x, y + 0.13),
              ],
              -0.014,
              0.01,
            );
          }
      },
      flat,
    );
  },
});

/** The heart of the place. */
export const beat = piece({
  id: 'in_c003_3_heart',
  name: 'Heart lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { s: size('How big', 0.95, 0.4, 2, 0.05), drop: size('How low', 0.75, 0.4, 2, 0.05) },
  build(o, m) {
    m.part('coral-', (t) =>
      pipe(t, [v(0, 0, 0), v(0.03, -o.drop * 0.5, 0), v(0, -o.drop + o.s * 0.3, 0)], 0.028, 6),
    );
    m.toy(
      {
        name: 'heart',
        on: true,
        sound: 'drum',
        says: ['Ba-dum. Ba-dum.', 'It goes faster when somebody opens a tin.', 'Purrrrrr.'],
      },
      () => {
        m.move({ k: 'flicker', at: [0, -o.drop, 0], by: 0.07, rate: 1.1 }, () => {
          m.part('tomato', (t) => board(t, heart(o.s, 0, -o.drop), -0.16, 0.32, 0.11), {
            glow: 0.8,
            gloss: 1,
            casts: false,
          });
          m.part('shell', (t) => ball(t, 0.22 * o.s, -o.drop + 0.2 * o.s, -0.16, 0.055, 1.5, 7, 4), {
            glow: 1,
          });
        });
        m.lamp([0, -o.drop - 0.5, -0.5], 'salmon', 1.8, 6.5);
      },
    );
  },
});

/** Hamsters run the lights. It is in the lease. */
export const wheel = piece({
  id: 'in_c003_3_wheel',
  name: 'Hamster power',
  shelf: 'pets',
  zero: 'back',
  params: {
    r: size('Radius', 0.72, 0.5, 1.2, 0.02),
    w: size('Wire', 3, 1, 6, 0.1),
    up: size('How high the bulbs', 2.75, 2, 4, 0.05),
  },
  build(o, m) {
    const { r } = o;
    const y = r + 0.16;
    m.part(
      'teal',
      (t) => {
        for (const z of [-0.14, -0.74]) {
          pipe(t, [v(-r * 0.7, 0.03, z), v(0, y, z), v(r * 0.7, 0.03, z)], 0.045, 7);
          soft(t, -r * 0.8, r * 0.8, 0, 0.07, z - 0.06, z + 0.06, 0.02);
        }
      },
      satin,
    );
    // The wire, round the wall.
    const wire = Array.from({ length: 13 }, (_, i) => {
      const dip = sin((i / 12) * 3.1416 * 3);
      return v((0.5 - i / 12) * o.w, o.up + 0.12 - 0.09 * dip * dip, -0.07);
    });
    m.part('navy', (t) =>
      pipe(
        t,
        [v(0, y, -0.1), v(o.w * 0.3, y + 0.7, -0.05), v(o.w / 2, o.up - 0.3, -0.05), ...wire],
        0.018,
        5,
      ),
    );
    m.toy(
      {
        name: 'hamsters',
        on: true,
        sound: 'whirr',
        says: [
          'Nineteen kilohamsters.',
          'They do an hour each, then nuts.',
          'If the lights dim, somebody’s found a sunflower seed.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, y, -0.44], rate: 0.55 }, () => {
          m.part(
            'sunflower',
            (t) => {
              for (const z of [-0.2, -0.68])
                pipe(
                  t,
                  Array.from({ length: 25 }, (_, i) =>
                    v(cos((i / 24) * 6.28318) * r, y + sin((i / 24) * 6.28318) * r, z),
                  ),
                  0.032,
                  6,
                );
              for (let i = 0; i < 4; i++)
                pipe(
                  t,
                  [
                    v(cos(i * 0.7854) * r, y + sin(i * 0.7854) * r, -0.2),
                    v(-cos(i * 0.7854) * r, y - sin(i * 0.7854) * r, -0.2),
                  ],
                  0.02,
                  4,
                );
            },
            satin,
          );
          m.part('birch', (t) => {
            for (let i = 0; i < 18; i++) {
              const [c, s] = [cos((i / 18) * 6.28318), sin((i / 18) * 6.28318)];
              pipe(t, [v(c * r, y + s * r, -0.2), v(c * r, y + s * r, -0.68)], 0.028, 4);
            }
          });
        });
        for (const [x, c, d] of [
          [-0.12, 'ginger', 0],
          [0.22, 'birch', 0.12],
        ] as const)
          m.at({ at: [x, 0.2 + (x > 0 ? 0.035 : 0), -0.46], deg: -90, tip: 0 }, () =>
            m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.28 + d }, () => {
              m.part(
                c,
                (t) => {
                  ball(t, 0, 0.13, 0.03, 0.14, 0.92, 10, 6);
                  ball(t, 0, 0.2, -0.13, 0.105, 0.95, 10, 5);
                  for (const s of [-1, 1]) ball(t, s * 0.075, 0.3, -0.11, 0.035, 1, 7, 4);
                  for (const s of [-1, 1]) ball(t, s * 0.07, 0.02, -0.06 * s, 0.035, 0.7, 6, 3);
                },
                { gloss: 0.15 },
              );
              m.part('snow', (t) => {
                ball(t, 0, 0.16, -0.19, 0.06, 0.85, 8, 4);
                ball(t, 0, 0.09, -0.05, 0.1, 0.8, 8, 4);
              });
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.05, 0.235, -0.215, 0.016, 1, 6, 3);
                },
                shiny,
              );
            }),
          );
        // What it runs.
        m.part(
          'bulb',
          (t) => {
            for (let i = 1; i < 13; i += 2) ball(t, wire[i]![0], wire[i]![1] - 0.1, -0.09, 0.085, 1.2, 9, 5);
          },
          { glow: 1 },
        );
        for (const i of [3, 9]) m.lamp([wire[i]![0], o.up - 0.2, -0.6], 'bulb', 0.9, 4.5);
      },
    );
    m.part('navy', (t) => {
      for (let i = 1; i < 13; i += 2)
        drum(t, wire[i]![0], -0.09, wire[i]![1] - 0.02, wire[i]![1] + 0.05, 0.035, 7, 0.005);
    });
    m.place([0.1, 0, -1.35], 'look', 'stand', 180);
  },
});

const HEADS = [
  'kitten',
  'puppy',
  'hedgehog',
  'tortoise',
  'guinea',
  'chick',
  'bunny',
  'mole',
  'snail',
] as const;
/** Somebody's head, looking out of somebody's hole: 0.3 m across, its chin at zero. */
function looker(m: RoomMaker, who: (typeof HEADS)[number]): void {
  const look = (x: number, y: number, z: number, r = 0.026) => {
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * x, y, z, r * 1.5, 1.1, 8, 4);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * x * 0.95, y, z - r * 0.9, r * 0.8, 1.1, 6, 3);
      },
      shiny,
    );
  };
  const base = (c: string, r = 0.15, sy = 0.95) =>
    m.part(c, (t) => ball(t, 0, r * sy, 0, r, sy, 12, 7), { gloss: 0.2 });
  const snout = (c: string, y: number, z: number, r: number, nose = 'ink') => {
    m.part(c, (t) => ball(t, 0, y, z, r, 0.78, 9, 5));
    m.part(nose, (t) => ball(t, 0, y + r * 0.45, z - r * 0.85, r * 0.3, 0.8, 7, 4), shiny);
  };
  if (who === 'kitten') {
    base('mist');
    m.part('mist', (t) => {
      for (const s of [-1, 1]) lathe(t, [p(0.055, 0.22), p(0, 0.36)], 6, s * 0.09, 0);
    });
    snout('snow', 0.1, -0.12, 0.055, 'flamingo');
    look(0.06, 0.17, -0.12);
  } else if (who === 'puppy') {
    base('crema');
    m.part('coffee', (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.155, 0.13, 0.01, 0.055, 1.9, 8, 5);
    });
    snout('snow', 0.09, -0.13, 0.07);
    look(0.06, 0.18, -0.115);
    m.part('flamingo', (t) => ball(t, 0.01, 0.03, -0.17, 0.03, 1.1, 7, 4), satin);
  } else if (who === 'hedgehog') {
    m.part(
      'coffee',
      (t) => {
        ball(t, 0, 0.16, 0.05, 0.16, 1, 10, 5);
        for (let i = 0; i < 22; i++) {
          const a = i * 2.4;
          const h = 0.1 + (i / 22) * 0.2;
          const q = 0.17 - (i / 22) * 0.1;
          pipe(
            t,
            [
              v(cos(a) * q * 0.8, h, 0.05 + sin(a) * q * 0.7),
              v(cos(a) * q * 1.4, h + 0.07, 0.06 + sin(a) * q * 1.1),
            ],
            [0.024, 0.003],
            4,
          );
        }
      },
      matt,
    );
    m.part('birch', (t) => {
      ball(t, 0, 0.11, -0.07, 0.1, 0.9, 10, 5);
      pipe(t, [v(0, 0.1, -0.13), v(0, 0.12, -0.21)], [0.05, 0.02], 7);
    });
    m.part(
      'ink',
      (t) => {
        ball(t, 0, 0.125, -0.215, 0.024, 1, 7, 4);
        for (const s of [-1, 1]) ball(t, s * 0.05, 0.155, -0.15, 0.018, 1.1, 6, 3);
      },
      shiny,
    );
  } else if (who === 'tortoise') {
    m.part(
      'moss',
      (t) => {
        dome(t, 0, 0.02, 0.07, 0.2, 0.24, 9, 4);
      },
      { gloss: 0.5, crease: 10 },
    );
    m.part('lettuce', (t) => {
      pipe(t, [v(0, 0.07, -0.05), v(0, 0.12, -0.16)], [0.06, 0.055], 8);
      ball(t, 0, 0.16, -0.19, 0.075, 0.95, 10, 5);
    });
    look(0.045, 0.19, -0.235, 0.02);
  } else if (who === 'guinea') {
    base('marigold', 0.15, 0.85);
    m.part('snow', (t) => {
      ball(t, 0, 0.12, -0.03, 0.135, 0.98, 10, 6);
    });
    m.part('choc', (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.125, 0.2, 0, 0.04, 0.8, 7, 4);
      ball(t, 0, 0.25, 0, 0.07, 0.7, 8, 4);
    });
    snout('snow', 0.08, -0.14, 0.055, 'flamingo');
    look(0.065, 0.15, -0.135);
  } else if (who === 'chick') {
    base('sunflower', 0.13, 1.05);
    m.part('marigold', (t) => lathe(t, [p(0.035, 0), p(0, 0.07)], 6, 0, 0), satin);
    m.at({ at: [0, 0.14, -0.12], lean: -90 }, () =>
      m.part('marigold', (t) => lathe(t, [p(0.04, 0), p(0, 0.08)], 7), satin),
    );
    m.part('sunflower', (t) => {
      for (const x of [-0.03, 0, 0.03])
        pipe(t, [v(x * 0.5, 0.25, 0), v(x * 1.6, 0.33, 0)], [0.016, 0.006], 4);
    });
    look(0.05, 0.18, -0.1, 0.022);
  } else if (who === 'bunny') {
    base('snow');
    m.part('snow', (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          [
            v(s * 0.05, 0.24, 0),
            v(s * 0.075, 0.4, 0),
            v(s * (s > 0 ? 0.17 : 0.08), s > 0 ? 0.46 : 0.54, -0.01),
          ],
          [0.035, 0.045, 0.02],
          7,
        );
    });
    snout('powder', 0.09, -0.12, 0.055, 'flamingo');
    look(0.06, 0.165, -0.12);
  } else if (who === 'mole') {
    base('dusk', 0.14, 1.05);
    snout('flamingo', 0.13, -0.14, 0.055, 'coral');
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) {
          ball(t, s * 0.055, 0.2, -0.115, 0.045, 0.95, 9, 4);
        }
        box(t, -0.03, 0.03, 0.195, 0.205, -0.155, -0.145);
      },
      shiny,
    );
  } else {
    m.part(
      'salmon',
      (t) => lathe(t, [p(0, 0.02), p(0.14, 0.08), p(0.17, 0.17), p(0.12, 0.27), p(0, 0.32)], 12, 0.04, 0.05),
      satin,
    );
    m.part(
      'tomato',
      (t) =>
        pipe(
          t,
          Array.from({ length: 13 }, (_, i) =>
            v(
              0.04 + cos(i * 0.8) * (0.13 - i * 0.01),
              0.17 + sin(i * 0.8) * (0.13 - i * 0.01),
              -0.1 - i * 0.003,
            ),
          ),
          0.018,
          5,
        ),
      satin,
    );
    m.part('butter', (t) => {
      ball(t, -0.12, 0.09, -0.1, 0.075, 0.9, 9, 5);
      for (const s of [-1, 1])
        pipe(t, [v(-0.12 + s * 0.03, 0.13, -0.12), v(-0.12 + s * 0.06, 0.25, -0.14)], 0.013, 4);
    });
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, -0.12 + s * 0.06, 0.26, -0.145, 0.024, 1, 6, 3);
      },
      shiny,
    );
  }
}

/** Nine round holes, nine tenants. Knock. */
export const holes = piece({
  id: 'in_c003_3_holes',
  name: 'Nine front doors',
  shelf: 'pets',
  zero: 'back',
  params: { n: count('Across', 3, 1, 3) },
  build(o, m) {
    const [S, D] = [0.68, 0.42];
    const w = o.n * S;
    m.part(
      'teal',
      (t) => {
        soft(t, -w / 2 - 0.07, w / 2 + 0.07, 0, 0.32, -D, 0, 0.03);
        soft(t, -w / 2 - 0.12, w / 2 + 0.12, 0.32 + 3 * S, 0.42 + 3 * S, -D - 0.08, 0, 0.03);
        for (const s of [-1, 1])
          soft(t, s * (w / 2 + 0.035) - 0.035, s * (w / 2 + 0.035) + 0.035, 0.3, 0.34 + 3 * S, -D, 0, 0.015);
      },
      { gloss: 0.5 },
    );
    m.part('navy', (t) => box(t, -w / 2, w / 2, 0.3, 0.33 + 3 * S, -0.07, -0.03, ['z+']), { crease: 0 });
    // A wall with round holes in it: each square less its circle.
    m.part(
      'teal',
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (let j = 0; j < 3; j++) {
            const [x, y] = [-w / 2 + (i + 0.5) * S, 0.32 + (j + 0.5) * S];
            const N = 20;
            for (let k = 0; k < N; k++) {
              const at = (q: number) => {
                const [c, s] = [cos((q / N) * 6.28318), sin((q / N) * 6.28318)];
                const g = S / 2 / Math.max(Math.abs(c), Math.abs(s));
                return [
                  v(x + c * 0.26, y + s * 0.26, -D + 0.02),
                  v(x + c * g, y + s * g, -D + 0.02),
                ] as const;
              };
              const [a, b] = [at(k), at(k + 1)];
              facing(t, [a[0], a[1], b[1], b[0]], [0, 0, -1]);
            }
          }
      },
      { gloss: 0.5, crease: 0 },
    );
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (let j = 0; j < 3; j++)
            pipe(
              t,
              Array.from({ length: 17 }, (_, k) =>
                v(
                  -w / 2 + (i + 0.5) * S + cos((k / 16) * 6.28318) * 0.265,
                  0.32 + (j + 0.5) * S + sin((k / 16) * 6.28318) * 0.265,
                  -D,
                ),
              ),
              0.03,
              5,
            );
      },
      satin,
    );
    for (let i = 0; i < o.n; i++)
      for (let j = 0; j < 3; j++) {
        const k = j * 3 + i;
        const who = HEADS[(k * 4 + 2) % 9]!;
        const at: [number, number, number] = [-w / 2 + (i + 0.5) * S, 0.32 + j * S + 0.11, -D + 0.12];
        const put = () => m.at({ at, deg: (i - 1) * -6, scale: 1.2 }, () => looker(m, who));
        if (k % 2 === 0) {
          const says = {
            kitten: 'New. Hardly any scratches.',
            puppy: 'He’s been good since four o’clock.',
            hedgehog: 'Stroke in one direction.',
            tortoise: 'He heard you. Give him a minute.',
            guinea: 'Wheek! That’s either yes or lettuce.',
            chick: 'Peep. It means you’re its mum now.',
            bunny: 'That’s the manager’s niece.',
            mole: 'He can’t see you, but he likes your voice.',
            snail: 'Comes with a house.',
          }[who];
          m.toy(
            {
              name: who,
              kind: 'once',
              secs: 1.8,
              sound:
                who === 'chick' ? 'cluck' : who === 'puppy' ? 'woof' : who === 'kitten' ? 'meow' : 'squeak',
              says: [says],
            },
            () => m.move({ k: 'open', way: [0, 0.03, -0.24], time: 0.2 }, put),
          );
        } else put();
      }
    m.place([0, 0, -1.25], 'shop', 'stand', 180);
  },
});

/** A rabbit at the till, who has done the figures and would like a word. */
export const manager = piece({
  id: 'in_c003_3_manager',
  name: 'Rabbit at the till',
  shelf: 'shop',
  zero: 'middle',
  params: { w: size('Width', 1.9, 1.4, 3, 0.1) },
  build(o, m) {
    const w = o.w;
    m.part('coral', (t) => soft(t, -w / 2, w / 2, 0, 0.9, -0.34, 0.26, 0.05), satin);
    m.part('cream2', (t) => soft(t, -w / 2 - 0.05, w / 2 + 0.05, 0.89, 0.97, -0.39, 0.31, 0.03), satin);
    m.part(
      'snow',
      (t) => {
        for (const [x, s] of [
          [-w * 0.24, 1],
          [w * 0.24, 1],
        ] as const) {
          board(t, round(12, 0.15 * s, x, 0.38), -0.35, 0.012);
          for (let i = 0; i < 4; i++)
            board(
              t,
              round(9, 0.06, x + (i - 1.5) * 0.115, 0.61 - (i === 0 || i === 3 ? 0.055 : 0)),
              -0.35,
              0.012,
            );
        }
      },
      flat,
    );
    m.at({ at: [w / 2 - 0.38, 0.97, -0.02] }, () =>
      tillOn(m, 'sunflower', ['Ker-ching. That’s eleven carrots.', 'He rounds up. To the nearest carrot.']),
    );
    m.at({ at: [-0.22, 0, 0.6] }, () => {
      m.part('crust', (t) => soft(t, -0.3, 0.3, 0, 0.42, -0.24, 0.24, 0.02));
      m.at({ at: [0, 0.42, 0] }, () =>
        m.toy(
          {
            name: 'rabbit',
            kind: 'once',
            secs: 2.4,
            sound: 'tap',
            says: [
              'Do you have a reservation? For a goldfish?',
              'I’ll need to see your garden.',
              'We don’t sell pets. We interview people.',
            ],
          },
          () =>
            folk(m, {
              c: 'snow',
              ear: 'rabbit',
              inner: 'flamingo',
              arms: 'front',
              tail: 'puff',
              nods: { k: 'swing', axis: [1, 0, 0], at: [0, 0.5, 0], by: 0.13, every: 0.8 },
              head: () => glasses(m),
              body: () =>
                m.part('navy', (t) => lathe(t, [p(0.215, 0.1), p(0.235, 0.24), p(0.18, 0.46)], 14), satin),
            }),
        ),
      );
    });
    // Its lunch, in the pending tray.
    m.at({ at: [-w / 2 + 0.3, 0.97, -0.08], deg: 20 }, () => {
      m.part('birch', (t) => {
        soft(t, -0.17, 0.17, 0, 0.03, -0.13, 0.13, 0.01);
        soft(t, -0.17, 0.17, 0.02, 0.1, 0.11, 0.135, 0.01);
      });
      m.part(
        'marigold',
        (t) => {
          for (let i = 0; i < 3; i++)
            pipe(
              t,
              [
                v(-0.13, 0.065 + (i === 1 ? 0.05 : 0), (i - 1) * 0.075),
                v(0.1, 0.065 + (i === 1 ? 0.05 : 0), (i - 1) * 0.075),
              ],
              [0.012, 0.038],
              7,
            );
        },
        satin,
      );
      m.part('lettuce', (t) => {
        for (let i = 0; i < 3; i++)
          for (const s of [-1, 1])
            pipe(
              t,
              [
                v(0.1, 0.07 + (i === 1 ? 0.05 : 0), (i - 1) * 0.075),
                v(0.2, 0.11 + (i === 1 ? 0.05 : 0), (i - 1) * 0.075 + s * 0.03),
              ],
              [0.012, 0.006],
              4,
            );
      });
    });
    m.place([0.1, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** The parrot does the telephone. He does everybody on the telephone. */
export const phone = piece({
  id: 'in_c003_3_phone',
  name: 'Parrot on the phone',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'teal',
      (t) => {
        lathe(
          t,
          [p(0, 0), p(0.36, 0), p(0.37, 0.05), p(0.1, 0.09), p(0.045, 0.16), p(0.04, 0.98), p(0, 0.98)],
          14,
        );
        soft(t, -0.46, 0.46, 0.96, 1.04, -0.05, 0.05, 0.03);
      },
      satin,
    );
    m.toy(
      {
        name: 'parrot',
        kind: 'once',
        secs: 3,
        sound: 'ring',
        says: [
          'Hello? Hello! Hello? Hello! HELLO.',
          'Who’s a pretty caller, then?',
          'He’ll have you on hold. He does the music himself.',
          'No, YOU hang up.',
        ],
      },
      () => {
        m.at({ at: [0.12, 1.04, 0], deg: 14, scale: 1.75 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 0.7 }, () => {
            bird(m, {
              c: 'tomato',
              wing: 'blue',
              belly: 'marigold',
              beak: 'ink',
              legs: 0.03,
              tail: 0.3,
              tailC: 'sunflower',
              crest: 'sunflower',
            });
            // The receiver, tucked under.
            m.part(
              'ink',
              (t) => {
                pipe(t, bend([0.12, 0.2, -0.24], [0.21, 0.3, -0.1], [0.14, 0.42, -0.06], 5), 0.021, 6);
                ball(t, 0.11, 0.2, -0.25, 0.042, 0.8, 8, 4);
                ball(t, 0.12, 0.42, -0.07, 0.042, 0.8, 8, 4);
              },
              shiny,
            );
          }),
        );
        // The telephone it belongs to.
        m.at({ at: [-0.3, 1.04, 0], scale: 1.1 }, () => {
          m.part(
            'ink',
            (t) => board(t, [p(-0.13, 0), p(0.13, 0), p(0.1, 0.14), p(-0.1, 0.14)], -0.09, 0.18, 0.02),
            shiny,
          );
          m.part('snow', (t) => board(t, round(12, 0.055, 0, 0.07), -0.1, 0.012), satin);
          m.part('ink', (t) =>
            pipe(
              t,
              Array.from({ length: 21 }, (_, i) =>
                v(
                  0.1 + i * 0.013,
                  0.05 + cos(i * 1.57) * 0.03 - sin((i / 20) * 3.14) * 0.07 + i * 0.011,
                  -0.06 + sin(i * 1.57) * 0.03,
                ),
              ),
              0.008,
              4,
            ),
          );
        });
      },
    );
    m.place([-0.35, 0, -0.95], 'look', 'stand', 160);
  },
});

/** The biggest basket in the shop, for the biggest animal: you. */
export const basket = piece({
  id: 'in_c003_3_basket',
  name: 'Basket, large',
  shelf: 'seats',
  zero: 'middle',
  params: { name: size('Radius', 0.85, 0.6, 1.4, 0.05) },
  build(o, m) {
    const r = o.name;
    m.part('crust', (t) => {
      for (const [y, q] of [
        [0.09, 1],
        [0.21, 1.04],
        [0.33, 1.06],
      ] as const) {
        const way = Array.from({ length: 25 }, (_, i) =>
          v(cos((i / 24) * 5.1 - 1.0) * r * q, y, sin((i / 24) * 5.1 - 1.0) * r * q * 0.86),
        );
        pipe(t, way, 0.075, 7);
        ball(t, way[0]![0], y, way[0]![2], 0.08, 1, 8, 4);
        ball(t, way[24]![0], y, way[24]![2], 0.08, 1, 8, 4);
      }
    });
    m.part(
      'sunflower',
      (t) => lathe(t, [p(r * 0.94, 0.02), p(r * 0.95, 0.18), p(r * 0.8, 0.27), p(0, 0.23)], 20),
      matt,
    );
    m.part(
      'marigold',
      (t) => {
        around(6, (c, s) => disc(t, c * r * 0.55, 0.256, s * r * 0.55, 0.07, 9));
        disc(t, 0, 0.243, 0, 0.09, 9);
      },
      flat,
    );
    // Its bowl.
    m.at({ at: [-r - 0.25, 0, -0.32] }, () => {
      m.part(
        'tomato',
        (t) => lathe(t, [p(0, 0), p(0.21, 0), p(0.17, 0.13), p(0.14, 0.13), p(0.12, 0.06), p(0, 0.06)], 14),
        shiny,
      );
      m.part('crust', (t) => {
        for (let i = 0; i < 5; i++)
          ball(t, cos(i * 1.26) * 0.07, 0.11, sin(i * 1.26) * 0.07, 0.04, 0.6, 7, 4);
      });
    });
    m.place([0, 0.24, 0], 'rest', 'sit', 0);
  },
});

/** A tail, curled round the corner; the shop leans on it. Scratching allowed. */
export const tail = piece({
  id: 'in_c003_3_tail',
  name: 'Tail',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 2.5, 1.2, 4, 0.1) },
  build(o, m) {
    const k = o.h / 2.5;
    const way = [
      ...bend([0, 0, 0], [-0.34, 0.5, 0], [-0.1, 1.05, 0], 6),
      ...bend([-0.1, 1.05, 0], [0.16, 1.62, 0], [0.12, 2.0, 0], 6).slice(1),
      ...bend([0.12, 2.0, 0], [0.12, 2.62, 0], [-0.34, 2.56, 0], 6).slice(1),
      ...bend([-0.34, 2.56, 0], [-0.76, 2.44, 0], [-0.5, 2.02, 0], 5).slice(1),
    ].map(([x, y, z]) => v(x, y * k, z));
    const rad = (i: number) => 0.27 - i * 0.005;
    m.toy(
      {
        name: 'tail',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: ['Purrrrr.', 'It’s holding the roof up. Tickle gently.', 'If it goes bushy, buy something.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 1.6 }, () => {
          for (const [c, on] of [
            ['apricot', 0],
            ['ginger', 1],
          ] as const)
            m.part(
              c,
              (t) => {
                for (let i = 0; i < 7; i++) {
                  if (i % 2 !== on) continue;
                  const part = way.slice(i * 3, i * 3 + 4);
                  if (part.length > 1)
                    pipe(
                      t,
                      part,
                      part.map((_, j) => rad(i * 3 + j)),
                      11,
                    );
                }
              },
              { gloss: 0.15, crease: 60 },
            );
          m.part('snow', (t) => ball(t, way[23]![0], way[23]![1], way[23]![2], 0.165, 1.2, 10, 6));
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C003-3',
  name: 'Pet shop',
  w: 9,
  d: 6.6,
  h: 3.5,
  shape: 'eight',
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'cream2',
    floor2: 'cream2',
    wall: 'apricot',
    wall2: 'ginger',
    trim: 'coral',
    one: 'coral',
    two: 'teal',
    three: 'sunflower',
    wood: 'birch',
  },
  says: [
    'You don’t choose. You sit in the basket and wait.',
    'The rabbit runs the shop. The hamsters run the lights.',
    'We’ve had complaints about the parrot. He took them all himself.',
    'Don’t pull the tail. We only just got the roof back on.',
    'Every customer is wormed and brushed.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.3, top: 'round', c: 'navy' },
    { kind: 'window', wall: 'left', along: 0, w: 1.5, h: 1.5, up: 1.15, top: 'round', c: 'navy' },
    { kind: 'window', wall: 'right', along: 0, w: 1.5, h: 1.5, up: 1.15, top: 'round', c: 'navy' },
  ],
  pieces: [
    { p: 'in_c003_3_tongue', at: [0, 0, -1.65], o: { w: 2, l: 3.1 } },
    { p: 'in_c003_3_tabby', wall: ['back', 0], o: { w: 3.6, h: 3.4, n: 4, l: 0.55 } },
    { p: 'in_c003_3_tabby', wall: [3, 0], o: { w: 3.1, h: 3.4, n: 4, l: 0.9 } },
    { p: 'in_c003_3_tabby', wall: [5, 0], o: { w: 3.1, h: 3.4, n: 4, l: 0.55 } },
    { p: 'in_c003_3_tabby', wall: ['left', 0], o: { w: 2.6, h: 3.4, n: 4, l: 0.45 } },
    { p: 'in_c003_3_tabby', wall: ['right', 0], o: { w: 2.6, h: 3.4, n: 4, l: 0.45 } },
    { p: 'in_c003_3_holes', wall: ['back', 0], o: { n: 3 } },
    { p: 'in_c003_3_wheel', wall: [5, 0.1], o: { r: 0.78, w: 2.7, up: 2.95 } },
    { p: 'in_c003_3_manager', at: [2.35, 0, 0], deg: -30, o: { w: 1.9 } },
    { p: 'in_c003_3_phone', at: [-1.75, 0, 1.35], deg: 12 },
    { p: 'in_c003_3_tail', at: [-3.35, 0, 0.95], deg: 50, o: { h: 2.5 } },
    { p: 'in_c003_3_basket', at: [-2.35, 0, -1.05], deg: 24, o: { name: 0.85 } },
    { p: 'in_aquarium', wall: ['left', -0.45], o: { w: 1.4, stand: true, skin: 'teal' } },
    { p: 'in_dog', at: [1.75, 0, -2.1], deg: 24, o: { spots: true, basket: true } },
    { p: 'in_c003_3_heart', at: [-1.8, 0, 1.75], o: { s: 0.95, drop: 0.8 } },
  ],
};
export default room;

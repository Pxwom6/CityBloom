import { pick, piece, size, skin } from '../../../inside/furniture';
import type { PartOptions, RoomMaker } from '../../../inside/maker';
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
  v,
} from '../../../inside/shapes';
import { folk } from './insideFolk';

/**
 * The see-through lamp: somebody's invention. Pull the switch and whatever stands under it is gone for as long as the
 * lamp is on, all but what was in it, on it or holding the wheel. Pull it again and there it is.
 */

const shiny: PartOptions = { gloss: 1 };
const satin: PartOptions = { gloss: 0.45 };
const matt: PartOptions = { gloss: 0.05 };
const flat: PartOptions = { crease: 0, casts: false };
const TAU = 6.28318;

const SAYS: Record<string, string[]> = {
  dog: [
    'So THAT’S where the homework went.',
    'He did eat it. And the ruler.',
    'He’s still there. Throw a ball.',
    'Good boy! Wherever you are.',
  ],
  car: [
    '“Bear. Where’s the car?” “What car?”',
    '“Don’t look down.”',
    'Best parking space in town. If only we could find it.',
    '“Toot.” “That was me.”',
  ],
  bath: [
    '“Eureka! …Do you mind?”',
    'It works! Now where did we put it?',
    '“I’ve found the soap.”',
    'He’s very clean. You can see right through it.',
  ],
};

export const seeThrough = piece({
  id: 'in_see_through',
  name: 'See-through lamp',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    of: pick('Under it', ['dog', 'car', 'bath'], 'dog'),
    skin: skin('violet'),
    s: size('How big', 1, 0.6, 1.4, 0.05),
  },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      const r = o.of === 'dog' ? 0.86 : 1.1;
      m.solidRound(0, 0, r - 0.12, 1.1);
      m.part(o.skin, (t) => lathe(t, [p(0, 0), p(r, 0), p(r, 0.07), p(r - 0.06, 0.1), p(0, 0.1)], 26), satin);
      m.part(
        'sunflower',
        (t) => {
          // A dotted line to stand it on, or nobody would know where to put things back.
          for (let i = 0; i < 16; i++) {
            const [a, b] = [(i / 16) * TAU, ((i + 0.55) / 16) * TAU];
            const at = (q: number, k: number) => v(cos(q) * k, 0.104, sin(q) * k);
            facing(t, [at(a, r - 0.2), at(b, r - 0.2), at(b, r - 0.15), at(a, r - 0.15)], [0, 1, 0]);
          }
        },
        flat,
      );
      const post = r - 0.02;
      m.part(
        'chrome',
        (t) => {
          pipe(t, bend([post, 0, 0.45], [post + 0.05, 2.35, 0.45], [0.16, 2.12, 0.12], 9), 0.045, 8);
          drum(t, post, 0.45, 0, 0.1, 0.16, 12, 0.02);
        },
        shiny,
      );
      m.toy({ name: 'see-through lamp', sound: 'zap', then: [['chime', 0.25]], says: SAYS[o.of]! }, () => {
        m.part(
          o.skin,
          (t) =>
            lathe(t, [p(0, 2.2), p(0.1, 2.19), p(0.17, 2.1), p(0.34, 1.9), p(0.32, 1.88), p(0, 2.02)], 18),
          shiny,
        );
        m.part('neongreen', (t) => ball(t, 0, 1.92, 0, 0.17, 0.7, 12, 6), { glow: 1, casts: false });
        for (const [y, k] of [
          [2.24, 0.12],
          [2.31, 0.09],
          [2.38, 0.06],
        ] as const)
          m.part(
            'neongreen',
            (t) =>
              pipe(
                t,
                Array.from({ length: 15 }, (_, i) => v(cos((i / 14) * TAU) * k, y, sin((i / 14) * TAU) * k)),
                0.018,
                5,
              ),
            { glow: 1, casts: false },
          );
        // The switch: up is seen, down is not.
        m.part('ink', (t) => soft(t, post - 0.07, post + 0.07, 0.72, 1.02, 0.29, 0.42, 0.02), satin);
        m.move({ k: 'open', axis: [1, 0, 0], at: [post, 0.87, 0.29], by: 1.3, time: 0.15 }, () =>
          m.part(
            'tomato',
            (t) => {
              pipe(t, [v(post, 0.87, 0.3), v(post, 1.02, 0.17)], 0.018, 6);
              ball(t, post, 1.04, 0.15, 0.055, 1, 9, 6);
            },
            shiny,
          ),
        );
        // Where it was: a few sparks. (It is still there. Mind your shins.)
        m.appear(
          [0, 0.6, 0],
          () => {
            for (let i = 0; i < 9; i++) {
              const [a, k] = [i * 2.4, r * (0.5 + ((i * 0.29) % 0.4))];
              const at = v(cos(a) * k, 0.35 + ((i * 0.41) % 0.85), sin(a) * k * 0.7);
              m.move({ k: 'flicker', at, by: 0.9, rate: 0.5 + (i % 3) * 0.2 }, () =>
                m.part('neongreen', (t) => ball(t, at[0], at[1], at[2], 0.032, 1.6, 4, 2), {
                  glow: 1,
                  casts: false,
                }),
              );
            }
          },
          { flat: true },
        );
        m.lamp([0, 1.55, -0.3], 'neongreen', 0.7, 2.6);
        const gone = (make: () => void) => m.vanish([0, 0.6, 0], make, { flat: true });
        m.at({ at: [0, 0.1, 0] }, () => (o.of === 'dog' ? dog : o.of === 'car' ? car : bath)(m, gone));
      });
    });
  },
});

type Gone = (make: () => void) => void;

/** What is left of him is his collar, his nose, and everything he has ever eaten. */
function dog(m: RoomMaker, gone: Gone): void {
  const fur = 'crust';
  gone(() => {
    m.part(
      fur,
      (t) => {
        pipe(
          t,
          [v(0.42, 0.5, 0), v(0.36, 0.52, 0), v(0, 0.5, 0), v(-0.3, 0.55, 0), v(-0.37, 0.57, 0)],
          [0.08, 0.2, 0.235, 0.21, 0.1],
          12,
        );
        for (const x of [-0.24, 0.3])
          for (const s of [-1, 1]) pipe(t, [v(x, 0.42, s * 0.12), v(x, 0.02, s * 0.13)], [0.09, 0.065], 8);
        pipe(t, [v(-0.3, 0.6, 0), v(-0.42, 0.84, 0)], [0.13, 0.13], 9);
        ball(t, -0.46, 0.94, 0, 0.2, 0.95, 14, 8);
      },
      { gloss: 0.12 },
    );
    m.part(`${fur}-`, (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          [v(-0.4, 1.08, s * 0.12), v(-0.4, 1.02, s * 0.23), v(-0.43, 0.8, s * 0.25)],
          [0.035, 0.07, 0.06],
          7,
        );
    });
    m.part('snow', (t) => {
      for (const x of [-0.24, 0.3])
        for (const s of [-1, 1]) ball(t, x - 0.03, 0.05, s * 0.13, 0.078, 0.7, 8, 4);
      ball(t, -0.62, 0.88, 0, 0.11, 0.8, 10, 6);
    });
  });
  m.move(
    { k: 'swing', axis: [1, 0, 0], at: [0.42, 0.55, 0], by: 0.6, every: 0.45 },
    () =>
      gone(() =>
        m.part(fur, (t) =>
          pipe(
            t,
            bend([0.4, 0.58, 0], [0.6, 0.7, 0], [0.62, 0.92, 0], 5),
            [0.05, 0.045, 0.04, 0.03, 0.025],
            7,
          ),
        ),
      ),
    false,
  );
  // His nose, his eyes, his collar.
  m.part(
    'ink',
    (t) => {
      ball(t, -0.725, 0.915, 0, 0.042, 0.8, 8, 5);
      for (const s of [-1, 1]) ball(t, -0.625, 0.99, s * 0.085, 0.03, 1.25, 8, 5);
    },
    shiny,
  );
  m.part('tomato', (t) => {
    const ring = Array.from({ length: 15 }, (_, i) => {
      const [c, s] = [cos((i / 14) * TAU), sin((i / 14) * TAU)];
      return v(-0.36 + c * 0.138, 0.73 + c * 0.055, s * 0.15);
    });
    pipe(t, ring, 0.03, 6);
  });
  m.part('gold', (t) => ball(t, -0.52, 0.64, 0, 0.045, 1, 8, 5), shiny);
  // Tuesday's maths, a ruler, a sock and a ball. (He is a good boy.)
  m.at({ at: [-0.02, 0.5, 0], tip: 12 }, () => {
    m.part('snow', (t) => box(t, -0.13, 0.13, -0.13, 0.15, -0.012, 0.012), matt);
    m.part(
      'navy',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 4; i++)
            box(
              t,
              -0.1,
              i === 3 ? 0.02 : 0.1,
              0.09 - i * 0.045,
              0.104 - i * 0.045,
              s * 0.013 - 0.002,
              s * 0.013 + 0.002,
            );
      },
      flat,
    );
    m.part(
      'poppy',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            [v(0.02, -0.075, s * 0.017), v(0.05, -0.105, s * 0.017), v(0.11, -0.03, s * 0.017)],
            0.01,
            4,
          );
      },
      flat,
    );
  });
  m.at({ at: [0.2, 0.48, 0.03], tip: -62 }, () =>
    m.part('sunflower', (t) => soft(t, -0.03, 0.03, -0.16, 0.16, -0.01, 0.01, 0.004), satin),
  );
  m.part('flamingo', (t) =>
    pipe(t, [v(-0.22, 0.62, 0.05), v(-0.2, 0.47, 0.06), v(-0.27, 0.42, 0.05)], [0.045, 0.045, 0.04], 8),
  );
  m.part('lagoon', (t) => ball(t, 0.3, 0.6, -0.05, 0.065, 1, 9, 6), satin);
}

/** Two of them, out for a drive. They haven't noticed. */
function car(m: RoomMaker, gone: Gone): void {
  gone(() => {
    m.part(
      'poppy',
      (t) => {
        soft(t, -0.92, 0.92, 0.2, 0.5, -0.42, 0.42, 0.1);
        soft(t, -0.86, -0.3, 0.42, 0.62, -0.36, 0.36, 0.08);
        soft(t, 0.62, 0.88, 0.42, 0.66, -0.38, 0.38, 0.08);
      },
      shiny,
    );
    m.part('cream', (t) => soft(t, -0.26, 0.6, 0.48, 0.53, -0.34, 0.34, 0.02), matt);
    m.part('ink', (t) => {
      for (const x of [-0.56, 0.56]) for (const s of [-1, 1]) drumAcross(t, x, 0.2, s * 0.4, 0.2, 0.14);
    });
    m.part(
      'snow',
      (t) => {
        for (const x of [-0.56, 0.56]) for (const s of [-1, 1]) drumAcross(t, x, 0.2, s * 0.475, 0.09, 0.02);
        box(t, -0.96, -0.9, 0.26, 0.31, -0.4, 0.4);
        box(t, 0.9, 0.96, 0.26, 0.31, -0.4, 0.4);
      },
      satin,
    );
    m.part(
      'bulb',
      (t) => {
        for (const s of [-1, 1]) ball(t, -0.9, 0.42, s * 0.27, 0.07, 1, 9, 5);
      },
      { glow: 0.6, casts: false },
    );
    m.part('shopglass', (t) => soft(t, -0.3, -0.27, 0.58, 0.86, -0.34, 0.34, 0.01), {
      clear: true,
      gloss: 1,
    });
  });
  m.part(
    'ink',
    (t) =>
      pipe(
        t,
        Array.from({ length: 13 }, (_, i) =>
          v(
            -0.22 + cos((i / 12) * TAU) * 0.035,
            0.7 + cos((i / 12) * TAU) * 0.11,
            sin((i / 12) * TAU) * 0.12,
          ),
        ),
        0.018,
        5,
      ),
    satin,
  );
  m.move({ k: 'bob', way: [0, 0.025, 0], every: 0.3 }, () => {
    m.at({ at: [0.1, 0.48, 0], deg: 90, scale: 0.8 }, () =>
      folk(m, {
        ...{ c: 'oak', belly: 'waffle', ear: 'round', muzzle: 'cream', fat: 1.1, sit: true, arms: 'front' },
        head: () => {
          m.part(
            'umber',
            (t) => lathe(t, [p(0.215, 0.04), p(0.19, 0.17), p(0.1, 0.24), p(0, 0.255)], 12),
            matt,
          );
          m.part(
            'aqua',
            (t) => {
              for (const s of [-1, 1]) board(t, round(10, 0.062, s * 0.08, 0.13), -0.205, 0.05);
            },
            shiny,
          );
        },
      }),
    );
  });
  // Her scarf hasn't noticed either.
  m.at({ at: [0.5, 0.5, 0], deg: 90 }, () => {
    m.part('snow', (t) => {
      ball(t, 0, 0.13, 0, 0.16, 0.85, 11, 6);
      pipe(t, [v(0, 0.2, -0.05), v(0, 0.36, -0.08)], [0.075, 0.06], 8);
      ball(t, 0, 0.42, -0.09, 0.095, 0.95, 10, 6);
    });
    m.part('marigold', (t) => ball(t, 0, 0.41, -0.195, 0.045, 0.45, 8, 4), satin);
    m.part('ink', (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.045, 0.455, -0.17, 0.014, 1.2, 6, 4);
    });
    m.part('sunflower', (t) => {
      pipe(
        t,
        Array.from({ length: 9 }, (_, i) =>
          v(cos((i / 8) * TAU) * 0.075, 0.32, -0.07 + sin((i / 8) * TAU) * 0.075),
        ),
        0.026,
        5,
      );
    });
    m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.32, 0], by: 0.25, every: 0.5 }, () =>
      m.part('sunflower', (t) =>
        pipe(t, [v(0, 0.32, 0), v(0.02, 0.37, 0.16), v(-0.02, 0.34, 0.3)], [0.03, 0.04, 0.045], 5),
      ),
    );
  });
}

/** It is only the bath that goes. The water stays, out of politeness. */
function bath(m: RoomMaker, gone: Gone): void {
  gone(() => {
    m.part(
      'snow',
      (t) => {
        const q: number[] = [];
        lathe(
          q,
          [
            p(0, 0.12),
            p(0.34, 0.12),
            p(0.43, 0.3),
            p(0.47, 0.6),
            p(0.53, 0.63),
            p(0.52, 0.67),
            p(0.44, 0.65),
            p(0.4, 0.3),
            p(0.3, 0.17),
            p(0, 0.17),
          ],
          24,
        );
        for (let i = 0; i < q.length; i += 3) t.push(q[i]! * 1.62, q[i + 1]!, q[i + 2]!);
      },
      shiny,
    );
    m.part(
      'gold',
      (t) => {
        for (const x of [-0.42, 0.42]) for (const s of [-1, 1]) ball(t, x, 0.075, s * 0.23, 0.075, 1, 8, 5);
      },
      shiny,
    );
  });
  m.part(
    'pool',
    (t) => {
      const q: number[] = [];
      lathe(q, [p(0, 0.18), p(0.29, 0.18), p(0.39, 0.31), p(0.425, 0.55), p(0, 0.55)], 24);
      for (let i = 0; i < q.length; i += 3) t.push(q[i]! * 1.62, q[i + 1]!, q[i + 2]!);
    },
    { clear: true, gloss: 1, casts: false },
  );
  // Taps with nothing to be on.
  m.part(
    'gold',
    (t) => {
      pipe(t, bend([-0.86, 0.62, 0], [-0.86, 0.94, 0], [-0.64, 0.78, 0], 6), 0.032, 7);
      for (const s of [-1, 1]) ball(t, -0.84, 0.72, s * 0.12, 0.045, 1, 8, 5);
    },
    shiny,
  );
  m.at({ at: [0.24, 0.24, 0], deg: 90, scale: 0.92 }, () =>
    folk(m, {
      ...{
        c: 'blush',
        belly: 'icing',
        ear: 'small',
        muzzle: 'rose',
        nose: 'coral',
        fat: 1.15,
        sit: true,
        arms: 'up',
      },
      head: () =>
        m.part(
          'sunflower',
          (t) => lathe(t, [p(0.218, 0.06), p(0.2, 0.17), p(0.11, 0.25), p(0, 0.265)], 14),
          shiny,
        ),
      body: () =>
        m.part(
          'navy',
          (t) => lathe(t, [p(0.17, -0.02), p(0.255, 0.12), p(0.255, 0.22), p(0.24, 0.23)], 14),
          matt,
        ),
    }),
  );
  m.part(
    'snow',
    (t) => {
      for (let i = 0; i < 11; i++) {
        const a = (i * 2.4) % TAU;
        const k = 0.18 + ((i * 0.37) % 0.5);
        ball(t, cos(a) * k * 0.95 - 0.12, 0.56, sin(a) * 0.3, 0.07 + ((i * 0.13) % 0.05), 0.8, 7, 4);
      }
    },
    matt,
  );
  m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.4 }, () =>
    m.at({ at: [-0.42, 0.55, -0.08], deg: -60 }, () => {
      m.part(
        'lemon',
        (t) => {
          ball(t, 0, 0.06, 0, 0.09, 0.8, 9, 5);
          ball(t, 0, 0.17, -0.05, 0.06, 1, 9, 5);
        },
        shiny,
      );
      m.part('marigold', (t) => ball(t, 0, 0.165, -0.115, 0.03, 0.5, 6, 3), shiny);
      m.part('ink', (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.03, 0.19, -0.1, 0.01, 1, 5, 3);
      });
    }),
  );
}

/** A wheel, lying across. */
function drumAcross(t: number[], x: number, y: number, z: number, r: number, w: number): void {
  const q: number[] = [];
  drum(q, 0, 0, -w / 2, w / 2, r, 16, 0.02);
  // (Turned up on its rim: the drum's height is across, and it is wound the same way round.)
  for (let i = 0; i < q.length; i += 3) t.push(x + q[i]!, y - q[i + 2]!, z + q[i + 1]!);
}

import { teddy } from '../../../kit/shelves/insideCivic';
import { good } from '../../../kit/shelves/insideGoods';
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
  facing,
  heart,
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
} from '../../../../inside/shapes';
import { around, bow, eyes, flat, matt, satin, shiny, tillOn } from './_folk';

/** The toy shop: made of its own blocks, with a train over it all, and a bear nobody can get out of the door. */

const SHAPES: Record<string, (s: number) => P2[]> = {
  star: (s) => star(5, s, s * 0.45),
  heart: (s) => heart(s * 1.7),
  round: (s) => round(16, s * 0.85),
  tri: (s) => [p(-s, -s * 0.8), p(s, -s * 0.8), p(0, s * 0.95)],
  moon: (s) => [
    ...Array.from({ length: 9 }, (_, i) => p(cos(1 + i * 0.52) * s, sin(1 + i * 0.52) * s)),
    ...Array.from({ length: 7 }, (_, i) =>
      p(s * 0.42 + cos(4.9 - i * 0.58) * s * 0.72, s * 0.12 + sin(4.9 - i * 0.58) * s * 0.72),
    ),
  ],
};
const KEYS = ['star', 'heart', 'round', 'tri', 'moon'];
/** One wooden block, `s` along each side, its zero in the middle of its foot. */
function block(m: RoomMaker, s: number, c: string, shape: string, frame = 'larch'): void {
  m.part(frame, (t) => soft(t, -s / 2, s / 2, 0, s, -s / 2, s / 2, s * 0.06), { gloss: 0.4 });
  m.part(
    c,
    (t) => {
      board(
        t,
        SQ(s * 0.4).map(([x, y]) => p(x, y + s / 2)),
        -s / 2 - s * 0.012,
        s * 0.02,
      );
      for (const k of [-1, 1])
        facing(
          t,
          [
            v(k * (s / 2 + 0.004), s * 0.12, -s * 0.38),
            v(k * (s / 2 + 0.004), s * 0.88, -s * 0.38),
            v(k * (s / 2 + 0.004), s * 0.88, s * 0.38),
            v(k * (s / 2 + 0.004), s * 0.12, s * 0.38),
          ],
          [k, 0, 0],
        );
      facing(
        t,
        [
          v(-s * 0.38, s + 0.003, -s * 0.38),
          v(s * 0.38, s + 0.003, -s * 0.38),
          v(s * 0.38, s + 0.003, s * 0.38),
          v(-s * 0.38, s + 0.003, s * 0.38),
        ],
        [0, 1, 0],
      );
    },
    satin,
  );
  m.part(
    'snow',
    (t) =>
      board(
        t,
        SHAPES[shape]!(s * 0.27).map(([x, y]) => p(x, y + s / 2)),
        -s / 2 - s * 0.035,
        s * 0.03,
        s * 0.008,
      ),
    satin,
  );
}
const SQ = (r: number): P2[] => [p(-r, -r), p(r, -r), p(r, r), p(-r, r)];
const CS = ['tomato', 'blue', 'sunflower', 'leaf', 'plum', 'marigold'];

/** The counter: four blocks and a plank. */
export const counter = piece({
  id: 'in_c012_counter',
  name: 'Counter of blocks',
  shelf: 'shop',
  zero: 'middle',
  params: { n: count('Blocks', 3, 2, 5) },
  build(o, m) {
    const S = 0.82;
    const w = o.n * S;
    for (let i = 0; i < o.n; i++)
      m.at({ at: [(i + 0.5) * S - w / 2, 0, 0], deg: [2, -4, 3, -2, 4][i]! }, () =>
        block(m, S * 0.97, CS[i]!, KEYS[i]!),
      );
    m.part('snow', (t) => soft(t, -w / 2 - 0.08, w / 2 + 0.08, 0.81, 0.9, -0.46, 0.44, 0.035), shiny);
    m.at({ at: [w / 2 - 0.36, 0.9, 0] }, () =>
      tillOn(m, 'tomato', [
        'Ker-ching! It’s a toy. It’s a real one. It’s both.',
        'We take pocket money, buttons and swaps.',
      ]),
    );
    m.place([0, 0, 0.85], 'serve', 'serve', 0);
    m.place([0.1, 0, -1.05], 'shop', 'stand', 180);
  },
});

/** Everybody on two shelves, and a bell. Ring it: they all look. */
export const heads = piece({
  id: 'in_c012_heads',
  name: 'Everybody looks',
  shelf: 'show',
  zero: 'back',
  params: { n: count('How many on a shelf', 4, 2, 6) },
  build(o, m) {
    const W = 0.72;
    const w = o.n * W + 0.3;
    m.part(
      'blue',
      (t) => {
        for (const s of [-1, 1])
          soft(t, s * (w / 2 - 0.04) - 0.04, s * (w / 2 - 0.04) + 0.04, 0, 2.2, -0.52, 0, 0.02);
        for (const y of [0.08, 0.86, 1.62]) soft(t, -w / 2, w / 2, y, y + 0.07, -0.54, 0, 0.02);
        soft(t, -w / 2 - 0.06, w / 2 + 0.06, 2.2, 2.3, -0.58, 0, 0.03);
      },
      satin,
    );
    m.part('sunflower', (t) => box(t, -w / 2 + 0.05, w / 2 - 0.05, 0.1, 2.2, -0.03, -0.01, ['z+']), {
      crease: 0,
    });
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 7; i++) board(t, star(5, 0.07, 0.032, (i - 3) * (w / 7.4), 2.25), -0.6, 0.03);
      },
      satin,
    );
    m.toy(
      {
        name: 'bell',
        kind: 'once',
        secs: 4,
        sound: 'bell',
        says: [
          'Everybody? Customer.',
          'They do that at night, too. We’ve stopped asking.',
          'Ding. Twelve little faces.',
        ],
      },
      () => {
        // The bell itself, on the end.
        m.at({ at: [-w / 2 - 0.02, 1.5, -0.66] }, () => {
          m.part(
            'gold',
            (t) => {
              pipe(t, bend([0.06, 0.3, 0.2], [-0.05, 0.42, 0], [-0.04, 0.2, 0], 4), 0.018, 5);
              lathe(
                t,
                [p(0.17, -0.06), p(0.15, -0.02), p(0.1, 0.12), p(0.05, 0.2), p(0, 0.21)],
                14,
                -0.04,
                0,
              );
            },
            shiny,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.04, 0.15, 0], by: 0.6, every: 0.25 }, () =>
            m.part(
              'tomato',
              (t) => {
                pipe(t, [v(-0.04, 0.12, 0), v(-0.04, -0.28, 0)], 0.012, 4);
                ball(t, -0.04, -0.29, 0, 0.045, 1, 7, 4);
              },
              shiny,
            ),
          );
        });
        for (let i = 0; i < o.n * 3; i++) {
          const [x, y] = [((i % o.n) + 0.5) * W - (o.n * W) / 2, [0.15, 0.93, 1.69][Math.floor(i / o.n)]!];
          m.at({ at: [x, y, -0.3], scale: y > 1.5 ? 0.86 : 1 }, () =>
            toyFor(m, (i * 5 + Math.floor(i / o.n)) % 8, x),
          );
        }
      },
    );
    m.place([0.3, 0, -1.25], 'shop', 'stand', 180);
  },
});
/** A toy on a shelf, half a metre tall, whose head turns to the bell (at −x, in front). */
function toyFor(m: RoomMaker, k: number, x: number): void {
  const turn = (neck: number, make: () => void) =>
    m.move(
      {
        k: 'open',
        axis: [0, 1, 0],
        at: [0, neck, 0],
        by: x < -0.5 ? 0.35 : 1.0,
        time: 0.25 + ((k * 7) % 5) * 0.06,
      },
      make,
    );
  if (k === 0) {
    // A tin robot.
    m.part(
      'lagoon',
      (t) => {
        soft(t, -0.13, 0.13, 0.1, 0.32, -0.1, 0.1, 0.02);
        for (const s of [-1, 1]) {
          soft(t, s * 0.07 - 0.045, s * 0.07 + 0.045, 0, 0.11, -0.09, 0.07, 0.015);
          pipe(t, bend([s * 0.13, 0.28, 0], [s * 0.24, 0.24, 0], [s * 0.18, 0.13, -0.08], 3), 0.028, 6);
        }
      },
      shiny,
    );
    m.part('sunflower', (t) => board(t, round(10, 0.05, 0, 0.21), -0.115, 0.02), shiny);
    turn(0.33, () => {
      m.part(
        'snow',
        (t) => {
          soft(t, -0.12, 0.12, 0.35, 0.53, -0.1, 0.1, 0.025);
        },
        shiny,
      );
      m.part(
        'tomato',
        (t) => {
          pipe(t, [v(0, 0.53, 0), v(0, 0.6, 0)], 0.01, 4);
          ball(t, 0, 0.61, 0, 0.028, 1, 7, 4);
        },
        shiny,
      );
      eyes(m, 0, 0.45, -0.1, 0.055, 0.036);
    });
  } else if (k === 1) {
    // An elephant.
    m.part(
      'dusk',
      (t) => {
        ball(t, 0, 0.2, 0.04, 0.17, 0.9, 11, 6);
        for (const s of [-1, 1]) for (const z of [-0.06, 0.13]) drum(t, s * 0.09, z, 0, 0.14, 0.05, 8, 0.01);
      },
      { gloss: 0.2 },
    );
    turn(0.28, () => {
      m.part(
        'dusk',
        (t) => {
          ball(t, 0, 0.34, -0.1, 0.125, 0.95, 11, 6);
          pipe(t, bend([0, 0.32, -0.2], [0, 0.12, -0.3], [0, 0.3, -0.38], 6), [0.05, 0.042, 0.036, 0.03], 7);
          for (const s of [-1, 1]) board(t, round(10, 0.1, s * 0.19, 0.36), -0.07, 0.03, 0.01);
        },
        { gloss: 0.2 },
      );
      eyes(m, 0, 0.39, -0.19, 0.05, 0.026);
    });
  } else if (k === 2) {
    // A doll with plaits.
    m.part(
      'flamingo',
      (t) => lathe(t, [p(0, 0.02), p(0.19, 0.04), p(0.1, 0.27), p(0.05, 0.32), p(0, 0.32)], 12),
      satin,
    );
    turn(0.32, () => {
      m.part('shell', (t) => ball(t, 0, 0.42, 0, 0.115, 1, 11, 6));
      m.part(
        'tomato',
        (t) => {
          dome(t, 0, 0.43, 0.015, 0.128, 0.13, 11, 4);
          for (const s of [-1, 1])
            for (let i = 0; i < 3; i++)
              ball(t, s * (0.14 + i * 0.012), 0.38 - i * 0.06, 0.01, 0.036, 1, 7, 4);
        },
        matt,
      );
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.042, 0.42, -0.108, 0.014, 1.1, 6, 3);
        },
        shiny,
      );
    });
  } else if (k === 3) {
    // A giraffe.
    m.part(
      'sunflower',
      (t) => {
        ball(t, 0, 0.2, 0.05, 0.12, 0.85, 10, 5);
        for (const s of [-1, 1])
          for (const z of [-0.03, 0.12]) pipe(t, [v(s * 0.07, 0, z), v(s * 0.06, 0.18, z)], 0.026, 6);
        pipe(t, [v(0, 0.22, -0.03), v(0, 0.52, -0.09)], [0.055, 0.04], 7);
      },
      satin,
    );
    turn(0.5, () => {
      m.part(
        'sunflower',
        (t) => {
          pipe(t, [v(0, 0.56, -0.05), v(0, 0.52, -0.21)], [0.062, 0.045], 8);
          for (const s of [-1, 1]) {
            pipe(t, [v(s * 0.03, 0.6, -0.05), v(s * 0.035, 0.67, -0.05)], 0.011, 4);
            ball(t, s * 0.075, 0.58, -0.04, 0.025, 0.8, 6, 3);
          }
        },
        satin,
      );
      m.part(
        'coffee',
        (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.035, 0.675, -0.05, 0.02, 1, 6, 3);
        },
        matt,
      );
      eyes(m, 0, 0.585, -0.1, 0.045, 0.022);
    });
  } else if (k === 4) {
    // A penguin on wheels.
    m.part(
      'tomato',
      (t) => {
        soft(t, -0.13, 0.13, 0.03, 0.08, -0.13, 0.13, 0.015);
        for (const s of [-1, 1])
          for (const z of [-0.08, 0.08]) pipe(t, [v(s * 0.13, 0.045, z), v(s * 0.165, 0.045, z)], 0.045, 9);
      },
      satin,
    );
    m.part('navy', (t) => ball(t, 0, 0.24, 0, 0.14, 1.15, 11, 6), satin);
    m.part('snow', (t) => ball(t, 0, 0.21, -0.045, 0.11, 1.1, 10, 5), satin);
    turn(0.36, () => {
      m.part('navy', (t) => ball(t, 0, 0.44, 0, 0.11, 0.95, 11, 6), satin);
      m.at({ at: [0, 0.42, -0.1], lean: -90 }, () =>
        m.part('marigold', (t) => lathe(t, [p(0.034, 0), p(0, 0.08)], 7), satin),
      );
      eyes(m, 0, 0.47, -0.085, 0.045, 0.03);
    });
  } else if (k === 5) {
    // A clown on a spring.
    m.part('plum', (t) => soft(t, -0.14, 0.14, 0, 0.24, -0.14, 0.14, 0.02), satin);
    m.part(
      'steel',
      (t) =>
        pipe(
          t,
          Array.from({ length: 19 }, (_, i) =>
            v(cos(i * 1.05) * 0.055, 0.24 + i * 0.0085, sin(i * 1.05) * 0.055),
          ),
          0.011,
          4,
        ),
      shiny,
    );
    turn(0.4, () => {
      m.part('snow', (t) => ball(t, 0, 0.47, 0, 0.095, 1, 10, 6), satin);
      m.part(
        'leaf',
        (t) => {
          lathe(t, [p(0.085, 0.52), p(0, 0.7)], 9);
          for (const s of [-1, 1]) ball(t, s * 0.1, 0.49, 0.01, 0.045, 1, 7, 4);
        },
        satin,
      );
      m.part(
        'tomato',
        (t) => {
          ball(t, 0, 0.46, -0.1, 0.03, 1, 7, 4);
          ball(t, 0, 0.71, 0, 0.03, 1, 7, 4);
        },
        shiny,
      );
      eyes(m, 0, 0.5, -0.075, 0.04, 0.022);
    });
  } else if (k === 6) {
    m.at({ scale: 1.05 }, () => turn(0.1, () => teddy(m)));
  } else {
    // A dinosaur, in felt.
    m.part(
      'leaf',
      (t) => {
        ball(t, 0, 0.17, 0.03, 0.14, 1.05, 10, 6);
        pipe(t, [v(0, 0.12, 0.1), v(0, 0.05, 0.22)], [0.09, 0.02], 7);
        for (const s of [-1, 1]) ball(t, s * 0.09, 0.04, -0.05, 0.055, 0.7, 7, 4);
      },
      matt,
    );
    m.part('butter', (t) => ball(t, 0, 0.16, -0.05, 0.1, 1.1, 9, 5), matt);
    turn(0.3, () => {
      m.part(
        'leaf',
        (t) => {
          ball(t, 0, 0.4, -0.02, 0.105, 0.95, 10, 6);
          ball(t, 0, 0.36, -0.12, 0.075, 0.75, 9, 5);
        },
        matt,
      );
      m.part(
        'marigold',
        (t) => {
          for (let i = 0; i < 3; i++) lathe(t, [p(0.032, 0), p(0, 0.075)], 5, 0, 0.03 * i - 0.02);
          for (let i = 0; i < 3; i++) ball(t, 0, 0.5 - i * 0.05, 0.02 + i * 0.05, 0.035, 1.2, 6, 3);
        },
        matt,
      );
      eyes(m, 0, 0.45, -0.1, 0.05, 0.026);
    });
  }
}

/** The train goes round over everybody’s heads, and is late. */
export const train = piece({
  id: 'in_c012_train',
  name: 'Train round the ceiling',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { r: size('How far round', 2.3, 1, 4, 0.1), drop: size('How low', 0.7, 0.2, 2, 0.05) },
  build(o, m) {
    const { r } = o;
    const y = -o.drop;
    m.part(
      'sky',
      (t) => {
        hoop(t, 0, y - 0.05, 0, r, 0.035, 40, 5);
      },
      satin,
    );
    m.part('larch', (t) => {
      for (let i = 0; i < 40; i++) {
        const [c, s] = [cos((i / 40) * 6.28318), sin((i / 40) * 6.28318)];
        pipe(t, [v(c * (r - 0.17), y, s * (r - 0.17)), v(c * (r + 0.17), y, s * (r + 0.17))], 0.022, 4);
      }
    });
    m.part(
      'gunmetal',
      (t) => {
        for (const q of [-0.1, 0.1]) hoop(t, 0, y + 0.03, 0, r + q, 0.014, 40, 3);
        around(
          4,
          (c, s) => pipe(t, [v(c * r, y, s * r), v(c * r, 0, s * r)], 0.01, 4),
          0.785,
          0.785 + 6.28318,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'train',
        on: true,
        sound: 'toot',
        says: [
          'Toot! Mind your heads. Mind your hat.',
          'Calling at shelf, shelf, window and shelf.',
          'It’s been late since 1974.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.055 }, () => {
          const car = (i: number, make: () => void) => {
            const a = i * (0.62 / r);
            m.at({ at: [cos(a) * r, y + 0.04, sin(a) * r], deg: -(a * 57.2958) + 180 }, make);
          };
          const wheels = (c: string) =>
            m.part(
              c,
              (t) => {
                for (const s of [-1, 1])
                  for (const z of [-0.14, 0.14])
                    pipe(t, [v(s * 0.08, 0.055, z), v(s * 0.125, 0.055, z)], 0.055, 9);
              },
              satin,
            );
          car(0, () => {
            wheels('ink');
            m.part(
              'tomato',
              (t) => {
                soft(t, -0.11, 0.11, 0.07, 0.13, -0.26, 0.26, 0.02);
                pipe(t, [v(0, 0.21, -0.24), v(0, 0.21, 0.08)], 0.09, 11);
                soft(t, -0.12, 0.12, 0.12, 0.36, 0.06, 0.25, 0.02);
              },
              shiny,
            );
            m.part(
              'sunflower',
              (t) => {
                drum(t, 0, -0.16, 0.28, 0.4, 0.035, 9, 0.006, 0.05);
                dome(t, 0, 0.29, -0.02, 0.04, 0.05, 8, 3);
                soft(t, -0.14, 0.14, 0.35, 0.39, 0.03, 0.28, 0.015);
              },
              shiny,
            );
            eyes(m, 0, 0.24, -0.25, 0.04, 0.026);
            m.move({ k: 'flicker', at: [0, 0.44, -0.16], by: 0.35, rate: 1.2, rise: 0.2 }, () =>
              m.part(
                'snow',
                (t) => {
                  ball(t, 0, 0.48, -0.16, 0.065, 1, 8, 5);
                  ball(t, 0.04, 0.55, -0.12, 0.045, 1, 7, 4);
                },
                { ...matt, casts: false },
              ),
            );
          });
          [
            ['blue', 'ducks'],
            ['leaf', 'gifts'],
            ['sunflower', 'strawberries'],
          ].forEach(([c, of], i) =>
            car(i + 1, () => {
              wheels('ink');
              m.part(
                c!,
                (t) => {
                  soft(t, -0.12, 0.12, 0.07, 0.12, -0.24, 0.24, 0.015);
                  for (const s of [-1, 1]) {
                    soft(t, s * 0.11 - 0.015, s * 0.11 + 0.015, 0.1, 0.23, -0.24, 0.24, 0.01);
                    soft(t, -0.12, 0.12, 0.1, 0.23, s * 0.225 - 0.015, s * 0.225 + 0.015, 0.01);
                  }
                },
                satin,
              );
              for (const z of [-0.1, 0.1])
                m.at({ at: [0, 0.12, z], scale: 1.1 }, () => good(m, of!, i + (z > 0 ? 1 : 0)));
            }),
          );
        });
      },
    );
  },
});

/** The bear. He came in as a small one. Steps up to his lap, for those who need it. */
export const bear = piece({
  id: 'in_c012_bear',
  name: 'Bear, too big for the stairs',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.4, 0.05), c: skin('crust') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.toy(
        {
          name: 'bear',
          kind: 'once',
          secs: 4,
          sound: 'boing',
          says: [
            'Oof. Again!',
            'He’s forty kilos of hug.',
            'He’s not for sale. He’s holding the ceiling up.',
            'We tried him on the stairs. We’ve had new stairs.',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, -0.9], by: 0.035, every: 0.9 }, () => {
            m.part(
              o.c,
              (t) => {
                ball(t, 0, 0.92, -0.86, 0.84, 1.08, 18, 10);
                for (const s of [-1, 1]) {
                  pipe(t, [v(s * 0.5, 0.36, -1.0), v(s * 0.68, 0.32, -1.75)], [0.36, 0.3], 12);
                  ball(t, s * 0.69, 0.36, -1.82, 0.33, 1.12, 13, 8);
                  pipe(
                    t,
                    bend([s * 0.62, 1.42, -0.95], [s * 1.12, 1.15, -1.15], [s * 0.86, 0.72, -1.5], 5),
                    [0.26, 0.25, 0.24, 0.23, 0.24],
                    11,
                  );
                  ball(t, s * 0.85, 0.72, -1.52, 0.25, 1, 11, 7);
                }
              },
              matt,
            );
            m.part(
              'cream2',
              (t) => {
                ball(t, 0, 0.88, -1.2, 0.6, 1.08, 14, 8);
                for (const s of [-1, 1]) ball(t, s * 0.69, 0.38, -2.02, 0.2, 1.05, 12, 6);
              },
              matt,
            );
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.8, -0.9], by: 0.09, every: 1.7 }, () => {
              m.part(
                o.c,
                (t) => {
                  ball(t, 0, 2.22, -0.95, 0.62, 0.94, 18, 10);
                  for (const s of [-1, 1]) ball(t, s * 0.47, 2.7, -0.86, 0.2, 1, 11, 7);
                },
                matt,
              );
              m.part(
                'cream2',
                (t) => {
                  ball(t, 0, 2.06, -1.43, 0.29, 0.78, 13, 7);
                  for (const s of [-1, 1]) ball(t, s * 0.47, 2.7, -0.96, 0.13, 1, 9, 5);
                },
                matt,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.23, 2.33, -1.5, 0.062, 1.15, 9, 6);
                  ball(t, 0, 2.17, -1.7, 0.085, 0.75, 9, 5);
                  pipe(t, bend([-0.12, 1.97, -1.66], [0, 1.88, -1.73], [0.12, 1.97, -1.66], 5), 0.016, 4);
                },
                shiny,
              );
              m.part(
                'coral',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.36, 2.13, -1.42, 0.075, 0.7, 8, 4);
                },
                matt,
              );
            });
            m.at({ at: [0, 1.7, -1.5], lean: 12 }, () => bow(m, 'tomato', 0.85, 0.45));
            // A price, hopefully.
            m.part(
              'snow',
              (t) =>
                board(
                  t,
                  [p(0.86, 2.62), p(1.12, 2.62), p(1.12, 2.92), p(0.99, 3.02), p(0.86, 2.92)],
                  -0.95,
                  0.03,
                  0.008,
                ),
              matt,
            );
            m.part(
              'tomato',
              (t) => {
                pipe(t, [v(0.99, 2.95, -0.95), v(0.62, 2.78, -0.9)], 0.01, 4);
                board(t, heart(0.15, 0.99, 2.78), -0.965, 0.02);
              },
              satin,
            );
          });
        },
      );
    });
    const k = o.s;
    m.solid(-0.95 * k, 0.95 * k, -1.35 * k, 0, 2.6 * k);
    for (const s of [-1, 1])
      m.solid(s * 0.69 * k - 0.32 * k, s * 0.69 * k + 0.32 * k, -2.1 * k, -1.3 * k, 0.7);
  },
});

/** Do not open. That is what it says. Well: what it says is a question mark. */
export const mystery = piece({
  id: 'in_c012_mystery',
  name: 'Box with a question',
  shelf: 'fun',
  zero: 'middle',
  params: { s: size('How big', 0.8, 0.4, 1.4, 0.05) },
  build(o, m) {
    const { s } = o;
    m.toy(
      {
        name: 'the box',
        kind: 'once',
        secs: 2.6,
        sound: 'pop',
        says: [
          'Boo! It’s a surprise. It’s a small one.',
          'Nobody knows. It ticks the box.',
          'It’s socks. No. It’s eyes.',
        ],
      },
      () => {
        m.part(
          'plum',
          (t) => {
            box(t, -s / 2, s / 2, 0, s * 0.8, -s / 2, s / 2, ['y+', 'y-']);
          },
          { crease: 0, gloss: 0.5 },
        );
        m.part(
          'ink',
          (t) =>
            facing(
              t,
              [
                v(-s / 2, s * 0.6, -s / 2),
                v(s / 2, s * 0.6, -s / 2),
                v(s / 2, s * 0.6, s / 2),
                v(-s / 2, s * 0.6, s / 2),
              ],
              [0, 1, 0],
            ),
          flat,
        );
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, s * 0.8, s / 2], by: 1.9, time: 0.16 }, () => {
          m.part(
            'plum+',
            (t) => soft(t, -s * 0.54, s * 0.54, s * 0.78, s * 0.95, -s * 0.54, s * 0.54, 0.02),
            satin,
          );
          m.part(
            'sunflower',
            (t) => {
              soft(t, -0.05, 0.05, s * 0.78, s * 0.965, -s * 0.555, s * 0.55, 0.01);
            },
            satin,
          );
          m.at({ at: [0, s * 0.95, 0], lean: 90 }, () => bow(m, 'sunflower', 0.42, 0));
        });
        m.move({ k: 'open', way: [0, s * 0.75, 0], time: 0.22 }, () => {
          m.part(
            'slime',
            (t) => {
              ball(t, 0, s * 0.33, 0, s * 0.27, 1, 12, 7);
            },
            satin,
          );
          m.part(
            'slime-',
            (t) =>
              pipe(
                t,
                Array.from({ length: 13 }, (_, i) =>
                  v(cos(i * 1.05) * s * 0.12, -s * 0.36 + i * s * 0.036, sin(i * 1.05) * s * 0.12),
                ),
                0.022,
                5,
              ),
            satin,
          );
          eyes(m, 0, s * 0.4, -s * 0.22, s * 0.11, s * 0.08);
        });
        m.part(
          'sunflower',
          (t) => {
            for (const q of [0, 1]) {
              const at = (x: number, y: number) => (q ? v(-s / 2 - 0.004, y, -x) : v(x, y, -s / 2 - 0.004));
              pipe(
                t,
                [
                  ...bend([-0.11 * s, 0.52 * s, 0], [-0.1 * s, 0.7 * s, 0], [0.02 * s, 0.66 * s, 0], 4),
                  ...bend([0.02 * s, 0.66 * s, 0], [0.18 * s, 0.6 * s, 0], [0.05 * s, 0.42 * s, 0], 4),
                  v(0, 0.3 * s, 0),
                ].map((w) => at(w[0], w[1])),
                0.036 * s + 0.008,
                6,
              );
              const d = at(0, 0.18 * s);
              ball(t, d[0], d[1], d[2], 0.055 * s, 1, 8, 5);
            }
          },
          satin,
        );
      },
    );
    m.place([-0.95, 0, -0.2], 'look', 'stand', -100);
  },
});

/** The horse that rocks. */
export const horse = piece({
  id: 'in_c012_horse',
  name: 'Rocking horse',
  shelf: 'fun',
  zero: 'middle',
  params: { c: skin('snow') },
  build(o, m) {
    m.toy(
      {
        name: 'rocking horse',
        kind: 'once',
        secs: 5,
        sound: 'creak',
        says: ['Clip. Clop. Clip. Clop. Nowhere.', 'He came second. There were two of them.'],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.9, 0], by: 0.16, every: 1.3 }, () => {
          m.part(
            'tomato',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  bend([s * 0.2, 0.26, -0.72], [s * 0.2, -0.17, 0], [s * 0.2, 0.26, 0.72], 8),
                  0.036,
                  6,
                );
              for (const z of [-0.36, 0.36]) pipe(t, [v(-0.2, 0.075, z), v(0.2, 0.075, z)], 0.026, 5);
            },
            satin,
          );
          m.part(
            o.c,
            (t) => {
              ball(t, 0, 0.66, 0.02, 0.24, 0.92, 12, 7);
              ball(t, 0, 0.68, 0.24, 0.2, 0.95, 10, 6);
              pipe(t, [v(0, 0.72, -0.14), v(0, 1.08, -0.36)], [0.17, 0.12], 9);
              pipe(t, [v(0, 1.14, -0.33), v(0, 1.0, -0.62)], [0.125, 0.085], 9);
              for (const s of [-1, 1]) {
                for (const z of [-0.33, 0.33])
                  pipe(t, [v(s * 0.13, 0.6, z * 0.6), v(s * 0.19, 0.1, z)], [0.075, 0.05], 7);
                lathe(t, [p(0.035, 1.2), p(0, 1.34)], 6, s * 0.075, -0.32);
              }
            },
            satin,
          );
          m.part(
            'blue',
            (t) => {
              soft(t, -0.17, 0.17, 0.83, 0.92, -0.1, 0.2, 0.03);
              for (const s of [-1, 1])
                soft(t, s * 0.225 - 0.02, s * 0.225 + 0.02, 0.5, 0.86, -0.04, 0.14, 0.015);
            },
            satin,
          );
          m.part(
            'marigold',
            (t) => {
              for (let i = 0; i < 6; i++) ball(t, 0, 1.22 - i * 0.085, -0.24 + i * 0.05, 0.075, 1, 8, 4);
              pipe(t, bend([0, 0.74, 0.4], [0, 0.78, 0.66], [0, 0.4, 0.64], 5), [0.05, 0.07, 0.06, 0.02], 7);
            },
            matt,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.1, 1.13, -0.42, 0.024, 1.1, 7, 4);
            },
            shiny,
          );
        }),
    );
    m.place([0, 0.86, 0.04], 'play', 'sit', 0);
  },
});

/** A floor of foam jigsaw, one piece short. */
export const jigsaw = piece({
  id: 'in_c012_jigsaw',
  name: 'Jigsaw floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { n: count('Across', 5, 2, 9), k: count('Deep', 3, 2, 7), s: size('Each', 1.05, 0.5, 1.6, 0.05) },
  build(o, m) {
    const { n, k, s } = o;
    const cs = ['periwinkle', 'marigold', 'salmon', 'lettuce'];
    const lost = Math.floor((n * k) / 2) + 2;
    const at = (i: number) => [((i % n) + 0.5 - n / 2) * s, (Math.floor(i / n) + 0.5 - k / 2) * s] as const;
    cs.forEach((c, q) =>
      m.part(
        c,
        (t) => {
          for (let i = 0; i < n * k; i++) {
            const [col, row] = [i % n, Math.floor(i / n)];
            if ((col + row * 2) % 4 !== q || i === lost) continue;
            const [x, z] = at(i);
            facing(
              t,
              [
                v(x - s / 2, 0.008, z - s / 2),
                v(x + s / 2, 0.008, z - s / 2),
                v(x + s / 2, 0.008, z + s / 2),
                v(x - s / 2, 0.008, z + s / 2),
              ],
              [0, 1, 0],
            );
            // Its knobs: one on the next piece to the right, one on the next one back.
            const knob = (kx: number, kz: number) =>
              facing(
                t,
                Array.from({ length: 12 }, (_, j) =>
                  v(kx + cos((j / 12) * 6.28318) * s * 0.15, 0.011, kz + sin((j / 12) * 6.28318) * s * 0.15),
                ),
                [0, 1, 0],
              );
            if (col < n - 1 && i + 1 !== lost) knob(x + s * 0.58, z);
            if (row < k - 1 && i + n !== lost) knob(x, z + s * 0.58);
          }
        },
        { ...flat, gloss: 0.15 },
      ),
    );
    const [lx, lz] = at(lost);
    m.toy(
      {
        name: 'missing piece',
        kind: 'once',
        secs: 1.5,
        sound: 'pop',
        tread: true,
        says: ['Has anybody seen a blue one? With knobs?', 'It’s always the last one.'],
      },
      () =>
        m.part(
          'sand',
          (t) =>
            facing(
              t,
              [
                v(lx - s / 2, 0.006, lz - s / 2),
                v(lx + s / 2, 0.006, lz - s / 2),
                v(lx + s / 2, 0.006, lz + s / 2),
                v(lx - s / 2, 0.006, lz + s / 2),
              ],
              [0, 1, 0],
            ),
          flat,
        ),
    );
  },
});

/** A tower somebody is very proud of. */
export const tower = piece({
  id: 'in_c012_tower',
  name: 'Tower of blocks',
  shelf: 'show',
  zero: 'middle',
  params: { n: count('How high', 4, 2, 6), s: size('Each', 0.5, 0.3, 0.9, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'tower',
        kind: 'once',
        secs: 2.5,
        sound: 'clunk',
        says: ['Careful. Careful! …Phew.', 'It’s been up since breakfast.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.06, every: 0.6 }, () => {
          for (let i = 0; i < o.n; i++)
            m.at({ at: [((i * 37) % 5) * 0.03 - 0.06, i * o.s, 0], deg: ((i * 53) % 40) - 20 }, () =>
              block(m, o.s, CS[(i * 2 + 1) % 6]!, KEYS[(i * 3 + 1) % 5]!),
            );
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C012',
  name: 'Toy shop',
  w: 9,
  d: 6.6,
  h: 3.8,
  floor: 'carpet',
  paper: 'dots',
  paint: {
    floor: 'sand',
    floor2: 'sand',
    wall: 'honey',
    wall2: 'butter',
    trim: 'tomato',
    one: 'blue',
    two: 'tomato',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'You break it, we all have a go at mending it.',
    'We close at six. Then they open.',
    'The bear? Third floor. No. He’s all the floors.',
    'Toot! That’s the quarter past. It’s ten to.',
    'Are you playing or buying? Good answer.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.4, h: 2.4, glass: true, c: 'blue' },
    { kind: 'window', wall: 'front', along: 2.6, w: 2, h: 1.8, up: 0.7, c: 'snow' },
    { kind: 'window', wall: 'front', along: -2.6, w: 2, h: 1.8, up: 0.7, c: 'snow' },
    { kind: 'window', wall: 'left', along: 0.4, w: 1.5, h: 1.5, up: 1.1, bars: 'cross', c: 'blue' },
    { kind: 'window', wall: 'right', along: 0.3, w: 1.5, h: 1.5, up: 1.1, bars: 'cross', c: 'blue' },
  ],
  pieces: [
    { p: 'in_c012_jigsaw', at: [-0.2, 0, -1.15], o: { n: 5, k: 3, s: 1.1 } },
    { p: 'in_c012_bear', wall: ['back', 2.75], o: { s: 1 } },
    { p: 'in_c012_heads', wall: ['back', -0.55], o: { n: 4 } },
    { p: 'in_c012_counter', at: [2.75, 0, 0.6], deg: -24, o: { n: 3 } },
    { p: 'in_c012_mystery', at: [-1.35, 0, -0.55], deg: 16, o: { s: 0.85 } },
    { p: 'in_c012_horse', at: [-3.2, 0, -1.7], deg: 38 },
    { p: 'in_c012_tower', at: [3.7, 0, -1.95], deg: 14, o: { n: 4, s: 0.55 } },
    { p: 'in_c012_train', at: [0.1, 0, 0.35], o: { r: 2.5, drop: 0.7 } },
    {
      p: 'in_island',
      at: [1.55, 0, -2.15],
      deg: 8,
      o: { kind: 'crates', of: 'balls', w: 1.1, skin: 'blue' },
    },
    { p: 'in_pendant', at: [2.3, 0, -0.4], o: { kind: 'star', skin: 'sunflower', drop: 1 } },
    { p: 'in_pendant', at: [-1.7, 0, -0.3], o: { kind: 'star', skin: 'sunflower', drop: 1 } },
  ],
};
export default room;

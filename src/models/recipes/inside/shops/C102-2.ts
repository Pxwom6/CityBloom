import { catSitting, steam } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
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
} from '../../../../inside/shapes';
import { appears, blot, flat, patch, shiny, squiggle, TAU } from './_highstreet';

/** The water-tank lofts: a comic studio under a tank that drips, and the drip is the hero. */

const drop = (s: number, x: number, y: number): P2[] => {
  const q: P2[] = [p(x, y + s * 1.25)];
  for (let i = 0; i <= 12; i++) {
    const a = 0.55 - (i / 12) * (TAU - 1.96);
    q.push(p(x + cos(a) * s * 0.72, y + sin(a) * s * 0.72));
  }
  return q;
};
/** The hero, drawn flat: a drop in a cape. */
function hero(m: RoomMaker, x: number, y: number, s: number, waves: boolean): void {
  m.part(
    'tomato',
    (t) =>
      board(
        t,
        [
          p(x - s * 0.1, y + s * 0.6),
          p(x - s * 1.5, y - s * 0.1),
          p(x - s * 1.15, y - s * 0.35),
          p(x - s * 1.35, y - s * 0.8),
          p(x, y - s * 0.4),
        ],
        -0.05,
        0.01,
      ),
    flat,
  );
  m.part('pool', (t) => board(t, drop(s, x, y), -0.062, 0.012), flat);
  m.part(
    'snow',
    (t) => {
      for (const k of [-0.22, 0.24]) board(t, round(9, s * 0.19, x + k * s, y + s * 0.15, 1.2), -0.07, 0.008);
    },
    flat,
  );
  m.part(
    'ink',
    (t) => {
      for (const k of [-0.16, 0.3]) board(t, round(7, s * 0.09, x + k * s, y + s * 0.15), -0.076, 0.006);
      pipe(
        t,
        bend(
          [x - s * 0.25, y - s * 0.22, -0.068],
          [x + s * 0.05, y - s * 0.48, -0.068],
          [x + s * 0.35, y - s * 0.2, -0.068],
          4,
        ),
        s * 0.045,
        4,
      );
    },
    flat,
  );
  const arm = () =>
    m.part(
      'pool+',
      (t) => {
        pipe(t, [v(x + s * 0.6, y, -0.06), v(x + s * 1.15, y + s * 0.65, -0.06)], s * 0.13, 6);
        board(t, round(9, s * 0.24, x + s * 1.22, y + s * 0.75), -0.075, 0.02);
      },
      flat,
    );
  if (waves) m.move({ k: 'swing', axis: [0, 0, 1], at: [x + s * 0.6, y, -0.06], by: 0.55, every: 0.7 }, arm);
  else arm();
}
const roofs = (t: number[], w: number, h: number, seed: number) => {
  for (let i = 0; i < 6; i++) {
    const a = -w / 2 + (i * w) / 6;
    box(t, a, a + w / 6, -h / 2, -h / 2 + h * (0.16 + (((i + seed) * 5) % 4) * 0.07), -0.045, -0.04);
  }
};

/** One frame of the story. Only one of them has noticed you. */
export const panel = piece({
  id: 'in_c102_2_panel',
  name: 'Page of a comic',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 1.7, 0.8, 3, 0.1),
    h: size('Height', 1.1, 0.6, 2, 0.05),
    of: count('Which', 1, 1, 6),
  },
  build(o, m) {
    const { w, h } = o;
    const k = h / 1.1;
    m.part('snow', (t) => soft(t, -w / 2, w / 2, -h / 2, h / 2, -0.035, 0, 0.01), { gloss: 0.1 });
    const [x, y] = [w / 2 - 0.07, h / 2 - 0.07];
    const back = ['navy', 'dusk', 'sunflower', 'tomato', 'pool', 'snow'][o.of - 1]!;
    m.part(back, (t) => box(t, -x, x, -y, y, -0.04, -0.03), flat);
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) {
          box(t, -x - 0.02, x + 0.02, s * y - 0.012, s * y + 0.012, -0.075, -0.03);
          box(t, s * x - 0.012, s * x + 0.012, -y, y, -0.075, -0.03);
        }
      },
      flat,
    );
    const W = x * 2;
    const H = y * 2;
    if (o.of === 1) {
      m.part('ink', (t) => roofs(t, W, H, 1), flat);
      m.part('butter', (t) => board(t, round(14, 0.17 * k, x - 0.28 * k, y - 0.26 * k), -0.046, 0.006), flat);
      m.part(
        'crust',
        (t) => {
          box(t, -0.32 * k, 0.12 * k, -0.12 * k, 0.24 * k, -0.055, -0.045);
          board(t, [p(-0.4 * k, 0.24 * k), p(0.2 * k, 0.24 * k), p(-0.1 * k, 0.42 * k)], -0.058, 0.01);
          for (const q of [-0.28, 0.08])
            box(t, (q - 0.02) * k, (q + 0.02) * k, -0.36 * k, -0.12 * k, -0.05, -0.045);
        },
        flat,
      );
      m.part('pool', (t) => board(t, drop(0.07 * k, 0.22 * k, -0.14 * k), -0.06, 0.01), flat);
    } else if (o.of === 2) {
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 7; i++)
            box(
              t,
              (i - 3) * 0.2 * k - 0.012,
              (i - 3) * 0.2 * k + 0.012,
              0.1 * k + ((i * 3) % 4) * 0.05,
              y,
              -0.046,
              -0.04,
            );
          for (const s of [-1, 1])
            board(t, [p(s * 0.4 * k, y), p(s * x, y), p(s * x, -y), p(s * 0.72 * k, -y)], -0.05, 0.008);
        },
        flat,
      );
      hero(m, 0, -0.12 * k, 0.24 * k, false);
    } else if (o.of === 3) {
      m.part(
        'marigold',
        (t) => {
          for (let i = 0; i < 10; i += 2) {
            const [a, b] = [(i / 10) * TAU, ((i + 1) / 10) * TAU];
            board(
              t,
              [p(0, -0.05), p(cos(a) * x * 0.98, sin(a) * y * 0.96), p(cos(b) * x * 0.98, sin(b) * y * 0.96)],
              -0.044,
              0.004,
            );
          }
        },
        flat,
      );
      m.part('snow', (t) => board(t, star(9, 0.42 * k, 0.24 * k), -0.055, 0.01), flat);
      m.part(
        'pool',
        (t) => {
          board(t, star(7, 0.3 * k, 0.13 * k, 0, 0, 0.2), -0.065, 0.01);
          for (let i = 0; i < 5; i++)
            board(
              t,
              drop(0.045 * k, cos(i * 1.26 + 0.4) * 0.52 * k, sin(i * 1.26 + 0.4) * 0.34 * k),
              -0.065,
              0.01,
            );
        },
        flat,
      );
    } else if (o.of === 4) {
      m.part(
        'butter',
        (t) => {
          for (let i = 0; i < 5; i++)
            box(
              t,
              -x,
              x - ((i * 3) % 5) * 0.12,
              (i - 2) * 0.17 * k - 0.01,
              (i - 2) * 0.17 * k + 0.012,
              -0.046,
              -0.04,
            );
        },
        flat,
      );
      m.part('ink', (t) => roofs(t, W, H * 0.7, 3), flat);
      m.at({ at: [0.1 * k, 0.08 * k, 0], tip: -38 }, () => hero(m, 0, 0, 0.2 * k, false));
    } else if (o.of === 5) {
      m.part(
        'snow',
        (t) => {
          for (const [a, b, r] of [
            [-0.5, 0.28, 0.14],
            [-0.34, 0.3, 0.18],
            [0.5, 0.36, 0.12],
          ] as const)
            board(t, round(10, r * k, a * k, b * k, 0.8), -0.046, 0.006);
        },
        flat,
      );
      m.part(
        'leaf',
        (t) =>
          board(
            t,
            round(18, 1.2 * k, 0, -1.5 * k)
              .filter(([a, b]) => b > -y && Math.abs(a) < x)
              .concat([p(-x, -y), p(x, -y)]),
            -0.05,
            0.006,
          ),
        flat,
      );
      m.toy(
        {
          name: 'hero of the story',
          kind: 'once',
          secs: 3.5,
          sound: 'pop',
          says: ['He waved. You saw him wave.', 'Page five. He isn’t meant to know we’re here.'],
        },
        () => {
          hero(m, -0.08 * k, -0.08 * k, 0.26 * k, true);
          appears(m, [0.5 * k, 0.2 * k, -0.06], () => {
            m.part(
              'snow',
              (t) => board(t, [...round(12, 0.2 * k, 0.52 * k, 0.24 * k, 0.75)], -0.07, 0.01),
              flat,
            );
            m.part(
              'tomato',
              (t) => board(t, star(5, 0.1 * k, 0.045 * k, 0.52 * k, 0.24 * k), -0.08, 0.008),
              flat,
            );
          });
        },
      );
    } else {
      // Not finished: pencil, and a hole where the ending goes.
      m.part(
        'steel',
        (t) => {
          const q = drop(0.25 * k, -0.05, -0.05).map(([a, b]) => v(a, b, -0.05));
          pipe(t, [...q, q[0]!], 0.009, 3);
          pipe(t, [v(-0.6 * k, -0.34 * k, -0.05), v(0.65 * k, -0.34 * k, -0.05)], 0.008, 3);
          pipe(t, [v(0.18 * k, 0.02, -0.05), v(0.42 * k, 0.3 * k, -0.05)], 0.008, 3);
          squiggle(t, x - 0.1, x - 0.45, y - 0.12, -0.05, 0.05, 2);
        },
        flat,
      );
    }
  },
});

/** A drawing board, leant for whoever sits at it, with a page on it and a lamp over that. */
export const table = piece({
  id: 'in_c102_2_table',
  name: 'Drawing board',
  shelf: 'work',
  zero: 'middle',
  params: { w: size('Width', 1.5, 1, 2.4, 0.1), skin: skin('birch'), lamp: skin('two', 'Lamp') },
  build(o, m) {
    const w = o.w;
    m.part(
      'iron',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(
            t,
            [v(s * w * 0.36, 0, -0.32), v(s * w * 0.36, 0.72, 0.06), v(s * w * 0.36, 0, 0.42)],
            0.03,
            6,
          );
          pipe(t, [v(s * w * 0.36, 0.72, 0.06), v(s * w * 0.36, 0.86, 0.06)], 0.03, 6);
        }
        pipe(t, [v(-w * 0.36, 0.3, 0.24), v(w * 0.36, 0.3, 0.24)], 0.022, 5);
      },
      { gloss: 0.6 },
    );
    m.at({ at: [0, 0.88, 0.06], lean: -36 }, () => {
      m.part(o.skin, (t) => soft(t, -w / 2, w / 2, 0, 0.05, -0.5, 0.5, 0.02), { gloss: 0.4 });
      m.part('snow', (t) => box(t, -w * 0.42, w * 0.42, 0.05, 0.058, -0.42, 0.42), { ...flat, gloss: 0.1 });
      const cs = ['pool', 'sunflower', 'tomato', 'dusk', 'mintice', 'marigold'];
      for (let i = 0; i < 6; i++) {
        const [a, b] = [((i % 3) - 1) * w * 0.27, i < 3 ? 0.2 : -0.18];
        const on = w * 0.12;
        m.part(
          i === 5 ? 'mist' : cs[i]!,
          (t) => box(t, a - on, a + on, 0.058, 0.064, b - 0.16, b + 0.16),
          flat,
        );
        m.part(
          i === 5 ? 'steel' : 'pool+',
          (t) =>
            patch(
              t,
              drop(0.07, 0, 0).map(([q, r]) => p(a + q, b + r * 0.9)),
              0.068,
            ),
          flat,
        );
      }
      m.part('oak', (t) => soft(t, -w / 2, w / 2, 0.04, 0.09, -0.54, -0.48, 0.015), { gloss: 0.4 });
      m.part('tomato', (t) => pipe(t, [v(0.1, 0.1, -0.44), v(-0.16, 0.1, -0.46)], 0.02, 6), { gloss: 0.7 });
    });
    m.toy(
      {
        name: 'lamp',
        on: true,
        dusk: true,
        sound: 'click',
        says: ['Good light. The drawings look better already.'],
      },
      () => {
        const x = w * 0.46;
        m.part(
          o.lamp,
          (t) => {
            pipe(t, [v(x, 1.0, 0.36), v(x, 1.55, 0.6), v(x - 0.34, 1.86, 0.22)], 0.022, 6);
            m.at({}, () => undefined);
            lathe(t, [p(0.17, 1.72), p(0.05, 1.9), p(0, 1.92)], 12, x - 0.36, 0.18);
          },
          shiny,
        );
        m.part('bulb', (t) => ball(t, x - 0.36, 1.75, 0.18, 0.08, 1, 9, 5), { glow: 1 });
        m.lamp([x - 0.36, 1.6, 0.1], 'bulb', 0.7, 3.2);
      },
    );
    // The stool, and whoever's deadline it is.
    m.part(
      'iron',
      (t) => {
        pipe(t, [v(0, 0.03, -0.86), v(0, 0.5, -0.86)], 0.035, 7);
        drum(t, 0, -0.86, 0, 0.05, 0.22, 12, 0.02);
      },
      { gloss: 0.6 },
    );
    m.part(o.lamp, (t) => drum(t, 0, -0.86, 0.48, 0.57, 0.22, 14, 0.03), { gloss: 0.4 });
    m.solid(-w / 2, w / 2, -0.4, 0.45, 1.1);
    m.place([0, 0.57, -0.86], 'desk', 'sit', 180);
  },
});

/** The pencil that started it all, now a bench. */
export const pencil = piece({
  id: 'in_c102_2_pencil',
  name: 'Pencil bench',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Length', 3, 1.6, 4.5, 0.1), skin: skin('sunflower') },
  build(o, m) {
    const [x, r] = [o.l / 2, 0.17];
    m.at({ at: [0, 0.31, 0], tip: 90, deg: 0 }, () => {
      m.part(o.skin, (t) => drum(t, 0, 0, -x + 0.45, x - 0.34, r, 6, 0), { gloss: 0.8, crease: 20 });
      m.part('birch', (t) => lathe(t, [p(r, x - 0.34), p(0.06, x)], 6), { crease: 20 });
      m.part('ink', (t) => lathe(t, [p(0.06, x), p(0, x + 0.12)], 6), shiny);
      m.part('chrome', (t) => drum(t, 0, 0, -x + 0.22, -x + 0.46, r * 1.04, 14, 0.02), shiny);
      m.part('icing', (t) => drum(t, 0, 0, -x, -x + 0.23, r * 0.98, 14, 0.06), { gloss: 0.3 });
    });
    m.part(
      'navy',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-1, 1])
            pipe(t, [v(s * x * 0.6, 0.22, z * 0.06), v(s * x * 0.64, 0, z * 0.26)], [0.05, 0.035], 6);
      },
      { gloss: 0.5 },
    );
    m.solid(-x, x, -0.2, 0.2, 0.48);
    m.place([x * 0.35, 0.47, 0], 'rest', 'sit');
    m.place([-x * 0.25, 0.47, 0], 'rest', 'sit');
  },
});

/** The bottom of the tank on the roof, where it comes through. Once every so often: a drip, and a bucket for it. */
export const tank = piece({
  id: 'in_c102_2_tank',
  name: 'Water tank, dripping',
  shelf: 'show',
  zero: 'ceiling',
  params: { r: size('How big', 1.15, 0.6, 1.8, 0.05), low: size('Hangs down', 1, 0.4, 2, 0.1) },
  build(o, m) {
    const { r, low } = o;
    m.part('crust', (t) => drum(t, 0, 0, -low, 0.32, r, 18, 0.04), { gloss: 0.3, crease: 12 });
    m.part(
      'iron',
      (t) => {
        for (const y of [-low + 0.16, -low * 0.35]) hoop(t, 0, y, 0, r + 0.01, 0.04, 18, 5);
      },
      { gloss: 0.6 },
    );
    m.part(
      'brass',
      (t) => {
        pipe(
          t,
          [
            v(0, -low + 0.3, -r),
            v(0, -low + 0.3, -r - 0.2),
            v(0, -low + 0.2, -r - 0.3),
            v(0, -low + 0.04, -r - 0.3),
          ],
          0.075,
          8,
        );
        pipe(t, [v(0, -low + 0.3, -r - 0.12), v(0, -low + 0.48, -r - 0.12)], 0.03, 6);
      },
      shiny,
    );
    m.part('tomato', (t) => hoop(t, 0, -low + 0.5, -r - 0.12, 0.12, 0.034, 12, 5), shiny);
    const foot = -m.high;
    const z = -r - 0.3;
    m.toy(
      {
        name: 'drip',
        kind: 'once',
        secs: 4,
        sound: 'splash',
        says: [
          'Plip.',
          'We could mend it. Then what would we draw?',
          'Every page starts with that drip. He’s paid by the drop.',
        ],
      },
      () => {
        m.part(
          'steel',
          (t) => {
            lathe(
              t,
              [
                p(0, foot),
                p(0.27, foot),
                p(0.37, foot + 0.48),
                p(0.345, foot + 0.48),
                p(0.26, foot + 0.05),
                p(0, foot + 0.05),
              ],
              16,
              0,
              z,
            );
            pipe(
              t,
              bend([-0.36, foot + 0.46, z], [-0.1, foot + 0.2, z - 0.66], [0.36, foot + 0.46, z], 6),
              0.014,
              4,
            );
          },
          shiny,
        );
        m.part('pool', (t) => drum(t, 0, z, foot + 0.33, foot + 0.36, 0.33, 16, 0), shiny);
        const from = -low - 0.04;
        m.move(
          { k: 'ride', way: [0, foot + 0.4 - from, 0], every: 1.6, phase: 0 },
          () =>
            m.part(
              'pool',
              (t) =>
                lathe(
                  t,
                  [p(0, from - 0.12), p(0.085, from - 0.03), p(0.065, from + 0.05), p(0, from + 0.2)],
                  9,
                  0,
                  z,
                ),
              {
                gloss: 1,
                glow: 0.15,
              },
            ),
          false,
        );
        for (let i = 0; i < 6; i++) {
          const [a, c] = [cos(i * 1.05) * 0.2, sin(i * 1.05) * 0.2 + z];
          m.move({ k: 'bob', way: [cos(i * 1.05) * 0.25, 0.6, sin(i * 1.05) * 0.25], every: 0.8 }, () =>
            appears(m, [a, foot + 0.4, c], () =>
              m.part('pool', (t) => ball(t, a, foot + 0.4, c, 0.055, 1.3, 7, 4), shiny),
            ),
          );
        }
      },
    );
    m.solidRound(0, z, 0.36, foot + 0.4, foot);
  },
});

/** Coffee, in the only thing that was big enough. */
export const bucket = piece({
  id: 'in_c102_2_bucket',
  name: 'Bucket of coffee',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('one') },
  build(o, m) {
    m.part(
      'oak',
      (t) => {
        drum(t, 0, 0, 0.36, 0.44, 0.36, 14, 0.02);
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [
              v(cos(i * 2.1) * 0.22, 0.38, sin(i * 2.1) * 0.22),
              v(cos(i * 2.1) * 0.32, 0, sin(i * 2.1) * 0.32),
            ],
            0.035,
            6,
          );
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'coffee',
        kind: 'once',
        secs: 4,
        sound: 'glug',
        says: [
          'One each. We’ve tried cups. They kept running out.',
          'It’s Monday’s. It’s fine. It’s nearly Monday.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            lathe(t, [p(0, 0.44), p(0.23, 0.44), p(0.31, 0.88), p(0.285, 0.88), p(0.21, 0.5), p(0, 0.5)], 16);
            pipe(t, bend([-0.3, 0.86, 0], [0, 1.5, 0], [0.3, 0.86, 0], 7), 0.016, 5);
          },
          shiny,
        );
        m.part('coffee', (t) => drum(t, 0, 0, 0.76, 0.79, 0.272, 16, 0), shiny);
        m.part('chrome', (t) => pipe(t, [v(0.08, 0.76, 0), v(0.3, 1.16, 0.05)], 0.022, 5), shiny);
        steam(m, -0.05, 0.86, 0, 3, 'snow', 1.7);
      },
    );
    m.place([-0.75, 0, -0.15], 'eat', 'stand', -80);
  },
});

/** What somebody is saying, on the floor. They never finished it. */
export const bubble = piece({
  id: 'in_c102_2_bubble',
  name: 'Speech-bubble rug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 2.8, 1.4, 5, 0.1), skin: skin('snow') },
  build(o, m) {
    const oval = (k: number): P2[] => {
      const q = Array.from({ length: 26 }, (_, i) =>
        p(cos((i / 26) * TAU) * (o.w / 2 + k), sin((i / 26) * TAU) * (o.w * 0.31 + k)),
      );
      return q;
    };
    const tail = (k: number): P2[] => [
      p(-o.w * 0.12 + k, -o.w * 0.2),
      p(-o.w * 0.38 - k, -o.w * 0.14),
      p(-o.w * 0.44 - k, -o.w * 0.46 - k),
    ];
    m.part(
      'ink',
      (t) => {
        patch(t, oval(0.05), 0.008);
        patch(t, tail(0.05), 0.008);
      },
      { ...flat, gloss: 0 },
    );
    m.part(
      o.skin,
      (t) => {
        patch(t, oval(0), 0.014);
        patch(t, tail(0), 0.014);
      },
      { ...flat, gloss: 0 },
    );
    m.toy(
      {
        name: 'rug',
        kind: 'once',
        secs: 1.5,
        sound: 'pop',
        tread: true,
        says: ['Say something. You’re standing in it.', 'Dot, dot, dot…'],
      },
      () => {
        for (let i = 0; i < 3; i++)
          m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.7, phase: i * -0.18 }, () =>
            m.part('ink', (t) => drum(t, (1 - i) * o.w * 0.2, 0, 0.014, 0.03, o.w * 0.055, 14, 0), flat),
          );
      },
    );
  },
});

/** Ink, by the barrel; and whoever knocked it over last time, in costume. */
export const ink = piece({
  id: 'in_c102_2_ink',
  name: 'Ink bottle, and cat',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 0.95, 0.5, 1.6, 0.05) },
  build(o, m) {
    const s = o.s;
    m.part('ink', (t) => patch(t, blot(0.62 * s, -0.32 * s, -0.42 * s, 2.2, 18), 0.008), {
      ...flat,
      gloss: 1,
    });
    m.part(
      'navy',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.4 * s, 0),
            p(0.44 * s, 0.05),
            p(0.44 * s, 0.4 * s),
            p(0.36 * s, 0.52 * s),
            p(0.2 * s, 0.56 * s),
            p(0.2 * s, 0.64 * s),
            p(0, 0.64 * s),
          ],
          18,
        ),
      shiny,
    );
    m.part(
      'snow',
      (t) =>
        lathe(
          t,
          [p(0.444 * s, 0.11 * s), p(0.45 * s, 0.13 * s), p(0.45 * s, 0.32 * s), p(0.444 * s, 0.34 * s)],
          18,
        ),
      { gloss: 0.2 },
    );
    m.part('mahogany', (t) => drum(t, 0, 0, 0.62 * s, 0.76 * s, 0.24 * s, 14, 0.03), { gloss: 0.5 });
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2.4,
        sound: 'meow',
        says: [
          'By day, a cat. By night, also a cat, but in the cape.',
          'It’s in every panel, if you look. It insisted.',
        ],
      },
      () =>
        m.at({ at: [0, 0.76 * s, 0.02], deg: -16, scale: 1.3 }, () => {
          catSitting(m, 'black');
          m.part(
            'tomato',
            (t) => {
              hoop(t, 0, 0.215, -0.045, 0.062, 0.018, 9, 4);
              soft(t, -0.1, 0.1, 0.0, 0.05, 0.1, 0.16, 0.02);
            },
            { gloss: 0.1 },
          );
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.22, 0.05], by: 0.35, every: 0.7 }, () =>
            m.part(
              'tomato',
              (t) =>
                board(
                  t,
                  [
                    p(-0.07, 0.22),
                    p(0.07, 0.22),
                    p(0.17, -0.02),
                    p(0.06, 0.02),
                    p(-0.05, -0.03),
                    p(-0.16, 0.01),
                  ],
                  0.09,
                  0.012,
                ),
              { gloss: 0.1 },
            ),
          );
        }),
    );
  },
});

/** Everything that wasn't good enough. */
export const bin = piece({
  id: 'in_c102_2_bin',
  name: 'Wastepaper bin',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('three') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => lathe(t, [p(0, 0), p(0.18, 0), p(0.25, 0.5), p(0.23, 0.5), p(0.17, 0.04), p(0, 0.04)], 14),
      { gloss: 0.5 },
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, y, z, r] of [
          [0, 0.46, 0, 0.13],
          [0.11, 0.52, 0.04, 0.1],
          [-0.09, 0.54, -0.05, 0.11],
          [0.4, 0.09, -0.1, 0.1],
          [-0.34, 0.08, -0.24, 0.09],
          [0.28, 0.08, -0.36, 0.085],
        ] as const)
          ball(t, x, y, z, r, 0.9, 7, 4);
      },
      { gloss: 0.05, crease: 5 },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C102-2',
  name: 'Water-tank lofts',
  w: 10,
  d: 6.6,
  h: 3.9,
  floor: 'boards',
  paper: 'brick',
  paint: {
    floor: 'birch',
    floor2: 'waffle',
    wall: 'terracotta',
    trim: 'pine',
    wood: 'oak',
    one: 'sunflower',
    two: 'teal',
    three: 'pool',
  },
  says: [
    'He can’t beat the villain till page nine. We’ve only got eight pages.',
    'Can you draw hands? Nobody here can draw hands.',
    'That drip’s on the payroll.',
    'Due Friday. It didn’t say which Friday.',
    'Splash has two esses. Sometimes nine.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.8, w: 1.5, h: 2.4, glass: true, c: 'teal' },
    { kind: 'window', wall: 'back', along: -2.7, w: 1.9, h: 1.75, up: 0.55, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'back', along: 0, w: 1.9, h: 1.75, up: 0.55, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'left', along: 0, w: 1.9, h: 1.75, up: 0.55, top: 'arch', bars: 'grid' },
  ],
  pieces: [
    // The story so far, round the walls.
    { p: 'in_c102_2_panel', wall: ['left', -2.1, 3.1], o: { of: 1, w: 1.9, h: 1.25 } },
    { p: 'in_c102_2_panel', wall: ['left', 0, 3.1], o: { of: 2, w: 1.9, h: 1.25 } },
    { p: 'in_c102_2_panel', wall: ['left', 2.1, 3.1], o: { of: 3, w: 1.9, h: 1.25 } },
    { p: 'in_c102_2_panel', wall: ['back', -3.85, 3.1], o: { of: 4, w: 1.9, h: 1.25 } },
    { p: 'in_c102_2_panel', wall: ['back', -1.65, 3.1], o: { of: 5, w: 2.1, h: 1.25 } },
    { p: 'in_c102_2_panel', wall: ['back', 0.5, 3.1], o: { of: 6, w: 1.8, h: 1.25 } },
    // Where it is drawn.
    { p: 'in_c102_2_table', at: [2.7, 0, 1.4], deg: -10, o: { w: 1.6, lamp: 'teal' } },
    { p: 'in_c102_2_table', at: [0.45, 0, 1.6], deg: 6, o: { w: 1.6, lamp: 'tomato' } },
    { p: 'in_c102_2_bin', at: [1.55, 0, 0.65], o: { skin: 'pool' } },
    // Where it comes from.
    { p: 'in_c102_2_tank', at: [-3.0, 0, 1.75], o: { r: 1.2, low: 1.0 } },
    { p: 'in_c102_2_bucket', at: [-1.15, 0, 0.3], o: { skin: 'sunflower' } },
    { p: 'in_c102_2_bubble', at: [2.2, 0, -1.65], deg: -8, o: { w: 2.7 } },
    { p: 'in_c102_2_pencil', at: [-2.3, 0, -1.9], deg: 10, o: { l: 3 } },
    { p: 'in_c102_2_ink', at: [4.2, 0, -0.35], deg: 20, o: { s: 1.05 } },
    { p: 'in_drawers', wall: ['right', 0.5], o: { w: 1.6, h: 0.95, rows: 4, skin: 'teal', on: 'things' } },
    { p: 'in_plant', at: [4.4, 0, 2.75], o: { h: 1.2, kind: 1 } },
    { p: 'in_pendant', at: [-0.6, 0, -0.9], o: { kind: 'cone', drop: 1.1, skin: 'teal' } },
    { p: 'in_pendant', at: [-3.9, 0, -0.8], o: { kind: 'cone', drop: 1.1, skin: 'teal' } },
  ],
};
export default room;

import type { Once } from './streetOnce';

/** Ten friendly animals, as a child does them rather than as they are: none of them would frighten anybody. */
export const ANIMALS = {
  /** A lion who has just woken up. */
  lion: {
    make(k) {
      const f = k.about(128, 0.06);
      k.sing(0, {
        ...{
          f: [
            [0, f * 0.85],
            [0.35, f * 1.35],
            [1.3, f * 0.7],
          ],
          say: [
            [0, 'u'],
            [0.3, 'a'],
            [1.0, 'o'],
            [1.3, 'u'],
          ],
        },
        ...{ gain: 1, a: 0.2, hold: 0.45, d: 0.7, mouth: 0.72, rough: [27, 0.65], breath: 0.6 },
      } as const);
    },
    trim: 0,
    near: 22,
    gap: 0.4,
  },
  elephant: {
    make(k) {
      const f = k.about(410, 0.05);
      // A trumpet with a lip that flutters.
      k.sing(0, {
        ...{
          f: [
            [0, f],
            [0.14, f * 1.5],
            [0.5, f * 1.62],
            [0.95, f * 1.1],
          ],
          say: [
            [0, 'o'],
            [0.15, 'a'],
            [0.8, 'o'],
          ],
        },
        ...{
          gain: 1,
          a: 0.05,
          hold: 0.45,
          d: 0.45,
          mouth: 1.1,
          rough: [31, 0.4],
          vib: [31, 0.03],
          breath: 0.3,
        },
      } as const);
      k.tone(0, {
        type: 'triangle',
        f: [
          [0, f],
          [0.14, f * 1.5],
          [0.5, f * 1.62],
          [0.95, f * 1.1],
        ],
        gain: 0.14,
        a: 0.05,
        hold: 0.45,
        d: 0.4,
      });
    },
    trim: 0,
    near: 26,
    gap: 0.4,
  },
  monkey: {
    make(k) {
      const f = k.about(360, 0.08);
      for (let i = 0; i < 3; i++)
        k.sing(i * 0.2, {
          f: [
            [0, f * 0.95],
            [0.12, f * 1.25],
          ],
          say: 'u',
          gain: 0.75,
          a: 0.03,
          hold: 0.05,
          d: 0.07,
          breath: 0.25,
        });
      for (let i = 0; i < 4; i++) {
        const g = f * (1.55 + 0.1 * i);
        k.sing(0.66 + i * 0.15, {
          f: [
            [0, g],
            [0.05, g * 1.3],
            [0.12, g * 0.95],
          ],
          say: 'a',
          gain: 0.8,
          a: 0.015,
          hold: 0.04,
          d: 0.06,
          breath: 0.2,
        });
      }
    },
    trim: 0,
    near: 18,
    gap: 0.3,
  },
  seal: {
    make(k) {
      const f = k.about(300, 0.07);
      for (const [i, at] of [0, 0.3, 0.58].entries())
        k.sing(at, {
          ...{
            f: [
              [0, f],
              [0.05, f * 1.28],
              [0.19, f * 0.78],
            ],
            say: [
              [0, 'o'],
              [0.05, 'a'],
              [0.18, 'o'],
            ],
          },
          ...{ gain: 1 - i * 0.12, a: 0.02, hold: 0.07, d: 0.1, mouth: 0.95, rough: [46, 0.45], breath: 0.3 },
        } as const);
    },
    trim: 0,
    near: 18,
    gap: 0.3,
  },
  penguin: {
    make(k) {
      const f = k.about(275, 0.06);
      for (let i = 0; i < 3; i++)
        k.sing(i * 0.17, {
          f: [
            [0, f],
            [0.1, f * 1.12],
          ],
          say: 'e',
          gain: 0.7,
          a: 0.015,
          hold: 0.05,
          d: 0.05,
          rough: [38, 0.4],
          breath: 0.15,
        });
      k.sing(0.56, {
        ...{
          f: [
            [0, f * 1.05],
            [0.18, f * 1.42],
            [0.6, f * 1.0],
          ],
          say: [
            [0, 'e'],
            [0.25, 'a'],
            [0.6, 'o'],
          ],
        },
        ...{ gain: 0.9, a: 0.04, hold: 0.3, d: 0.25, rough: [38, 0.4], breath: 0.15 },
      } as const);
    },
    trim: 0,
    near: 16,
    gap: 0.3,
  },
  /** A squawk, and then it says hello. */
  parrot: {
    make(k) {
      const f = k.about(720, 0.06);
      k.sing(0, {
        f: [
          [0, f],
          [0.06, f * 1.35],
          [0.24, f * 0.85],
        ],
        say: 'a',
        gain: 0.75,
        a: 0.015,
        hold: 0.1,
        d: 0.12,
        rough: [58, 0.5],
        breath: 0.3,
        mouth: 1.15,
      });
      k.sing(0.42, {
        f: [
          [0, f * 0.62],
          [0.12, f * 0.74],
        ],
        say: 'e',
        gain: 0.9,
        a: 0.02,
        hold: 0.06,
        d: 0.06,
        mouth: 1.2,
      });
      k.sing(0.58, {
        f: [
          [0, f * 0.8],
          [0.28, f * 0.52],
        ],
        say: [
          [0, 'o'],
          [0.26, 'u'],
        ],
        gain: 0.9,
        a: 0.02,
        hold: 0.14,
        d: 0.14,
        mouth: 1.2,
      });
    },
    trim: 0,
    near: 16,
    gap: 0.3,
  },
  /** A bear with its mouth full of honey. */
  bear: {
    make(k) {
      const f = k.about(112, 0.06);
      k.sing(0, {
        ...{
          f: [
            [0, f],
            [0.3, f * 1.22],
            [1.05, f * 0.82],
          ],
          say: [
            [0, 'w'],
            [0.22, 'o'],
            [0.7, 'a'],
            [1.05, 'u'],
          ],
        },
        ...{ gain: 1, a: 0.12, hold: 0.5, d: 0.5, mouth: 0.8, rough: [21, 0.5], breath: 0.45 },
      } as const);
    },
    trim: 0,
    near: 20,
    gap: 0.4,
  },
  zebra: {
    make(k) {
      const f = k.about(430, 0.05);
      for (let i = 0; i < 6; i++) {
        const g = f * (i % 2 ? 0.8 : 1.45) * (1 - i * 0.035);
        k.sing(i * 0.145, {
          f: [
            [0, g * 0.92],
            [0.05, g * 1.08],
            [0.11, g * 0.9],
          ],
          say: i % 2 ? 'a' : 'i',
          gain: 0.85 - i * 0.07,
          a: 0.018,
          hold: 0.045,
          d: 0.06,
          rough: [44, 0.25],
          breath: 0.3,
        });
      }
    },
    trim: 0,
    near: 18,
    gap: 0.3,
  },
  goat: {
    make(k) {
      const f = k.about(330, 0.08);
      k.sing(0, {
        ...{
          f: [
            [0, f * 0.95],
            [0.12, f * 1.08],
            [0.8, f * 0.9],
          ],
          say: [
            [0, 'i'],
            [0.08, 'e'],
            [0.7, 'a'],
          ],
        },
        ...{ gain: 1, a: 0.04, hold: 0.45, d: 0.35, rough: [8.5, 0.75], vib: [8.5, 0.035], breath: 0.12 },
      } as const);
    },
    trim: 0,
    near: 16,
    gap: 0.3,
  },
  duck: {
    make(k) {
      const f = k.about(245, 0.06);
      for (let i = 0; i < 4; i++)
        k.sing(i * 0.185, {
          ...{
            f: [
              [0, f * 1.12],
              [0.12, f * 0.86],
            ],
            say: [
              [0, 'a'],
              [0.1, 'e'],
            ],
          },
          ...{ gain: 1 - i * 0.17, a: 0.012, hold: 0.05, d: 0.07, mouth: 1.18, rough: [62, 0.3] },
        } as const);
    },
    trim: 0,
    near: 16,
    gap: 0.25,
  },
} satisfies Record<string, Once>;

export type AnimalName = keyof typeof ANIMALS;

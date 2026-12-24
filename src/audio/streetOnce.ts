import { ANIMALS, type AnimalName } from './streetAnimals';
import { BAR, BRASS, semis, WOOD, type Kit } from './streetKit';

/** A sound made once and over: how it is made, and how it is heard. */
export interface Once {
  make(k: Kit): void;
  /** Decibels up or down from how it was made, so that each is as loud beside the others as it should be. */
  trim: number;
  /** Half as loud this far off (m). */
  near: number;
  /** The shortest time between two of it (s). */
  gap?: number;
}

/** The six floors, a foot at a time. `how`: 0 walks, 1 runs. Left and right differ, and no two are quite the same. */
const foot = (k: Kit) => (k.nth % 2 ? 1 : 1.07) * k.about(1, 0.07);

const STEPS = {
  stepStone: {
    make(k: Kit) {
      const f = foot(k);
      const quick = 1 - 0.25 * k.how;
      k.puff(0, {
        f: [
          [0, 2300 * f],
          [0.03, 1100],
        ],
        q: 1,
        gain: 0.55 + 0.3 * k.how,
        d: 0.032,
      });
      k.tone(0, {
        f: [
          [0, 660 * f],
          [0.045, 430],
        ],
        gain: 0.2,
        d: 0.05,
      });
      k.tone(0, {
        f: [
          [0, 200 * f],
          [0.06, 115],
        ],
        gain: 0.5,
        d: 0.065,
      });
      // The toe comes after the heel.
      k.puff((0.055 + 0.02 * k.r()) * quick, { f: 3100 * f, q: 0.8, gain: 0.1 + 0.12 * k.r(), d: 0.024 });
    },
    trim: 0,
    near: 5,
  },
  stepGrass: {
    make(k: Kit) {
      const f = foot(k);
      k.puff(0, {
        colour: 'pink',
        f: [
          [0, 1150 * f],
          [0.09, 560],
        ],
        q: 0.7,
        gain: 1,
        a: 0.012,
        d: 0.1,
      });
      k.tone(0, {
        f: [
          [0, 170],
          [0.05, 105],
        ],
        gain: 0.22,
        d: 0.06,
      });
      const blades = 2 + Math.floor(k.r() * 3);
      for (let i = 0; i < blades; i++)
        k.puff(0.012 + k.r() * 0.09, { f: 2600 + k.r() * 2000, q: 2.5, gain: 0.16 + 0.12 * k.how, d: 0.014 });
    },
    trim: 0,
    near: 4,
  },
  stepSand: {
    make(k: Kit) {
      const f = foot(k);
      k.puff(0, {
        colour: 'pink',
        f: [
          [0, 620 * f],
          [0.05, 980 * f],
          [0.17, 480],
        ],
        q: 0.8,
        gain: 1,
        a: 0.03,
        d: 0.15,
      });
      k.puff(0.03 + 0.02 * k.r(), { f: 3400 * f, q: 0.6, gain: 0.07 + 0.05 * k.how, a: 0.02, d: 0.09 });
    },
    trim: 0,
    near: 4,
  },
  stepWood: {
    make(k: Kit) {
      const f = foot(k);
      k.tone(0, {
        f: [
          [0, 262 * f],
          [0.09, 214],
        ],
        gain: 0.7,
        d: 0.1,
      });
      k.tone(0, { f: 455 * f, gain: 0.3, d: 0.055 });
      k.tone(0, { f: 790 * f, gain: 0.1, d: 0.03 });
      k.puff(0, { f: 1500 * f, q: 1, gain: 0.25 + 0.2 * k.how, d: 0.018 });
      // Now and then a board gives.
      if (k.r() < 0.12)
        k.tone(0.06, {
          type: 'triangle',
          f: [
            [0, 380],
            [0.12, 520],
          ],
          gain: 0.05,
          a: 0.03,
          d: 0.1,
        });
    },
    trim: 0,
    near: 5,
  },
  stepSnow: {
    make(k: Kit) {
      const f = foot(k);
      const long = 0.13 - 0.035 * k.how;
      // A crunch is a lot of small breaks, closing up.
      for (let i = 0; i < 8; i++)
        k.puff((i / 8) * long + k.r() * 0.012, {
          f: (900 + i * 170) * f,
          q: 1.3,
          gain: (0.35 + 0.5 * k.r()) * (1 - i * 0.06),
          d: 0.022,
        });
      k.puff(0, { colour: 'pink', f: 700 * f, q: 0.7, gain: 0.5, a: 0.02, d: long });
    },
    trim: 0,
    near: 4,
  },
  stepWater: {
    make(k: Kit) {
      const f = foot(k);
      k.puff(0, {
        ...{
          colour: 'pink',
          f: [
            [0, 620 * f],
            [0.06, 1700 * f],
            [0.24, 900],
          ],
          q: 0.7,
        },
        ...{ gain: 0.8 + 0.4 * k.how, a: 0.02, d: 0.2 + 0.1 * k.how },
      } as const);
      const drops = 3 + Math.floor(k.r() * 3);
      for (let i = 0; i < drops; i++) {
        const b = 480 + k.r() * 700;
        k.tone(0.05 + k.r() * 0.2, {
          f: [
            [0, b],
            [0.045, b * 1.7],
          ],
          gain: 0.14,
          d: 0.045,
        });
      }
    },
    trim: 0,
    near: 6,
  },
} satisfies Record<string, Once>;

/** A horn: a chord of two or three through a small tin trumpet, and when it is pressed. */
function horn(
  notes: readonly number[],
  presses: readonly (readonly [number, number])[],
  o: { lp: number; sag?: number; buzz?: number },
) {
  return (k: Kit): void => {
    for (const [at, long] of presses)
      notes.forEach((f, i) => {
        const x = f * k.about(1, 0.006);
        const note = o.sag
          ? ([
              [0, x],
              [long * 0.6, x],
              [long + 0.06, x * o.sag],
            ] as const)
          : x;
        const shape = { f: note, a: 0.014, hold: long * 0.75, d: long * 0.25 + 0.07, lp: o.lp };
        k.tone(at, { ...shape, type: 'triangle', gain: 0.5 - i * 0.08 });
        k.tone(at, { ...shape, type: 'square', gain: (o.buzz ?? 0.16) * (1 - i * 0.2) });
      });
  };
}

const HORNS = {
  hornCar: {
    make: horn(
      [440, 554.4],
      [
        [0, 0.09],
        [0.17, 0.2],
      ],
      { lp: 2200 },
    ),
    trim: 0,
    near: 22,
  },
  hornTaxi: { make: horn([370, 466.2], [[0, 0.32]], { lp: 1900, sag: 0.93, buzz: 0.22 }), trim: 0, near: 22 },
  hornVan: {
    make: horn(
      [330, 392],
      [
        [0, 0.13],
        [0.21, 0.13],
      ],
      { lp: 1700 },
    ),
    trim: 0,
    near: 22,
  },
  hornBus: { make: horn([220, 277.2, 330], [[0, 0.42]], { lp: 1500, buzz: 0.24 }), trim: 0, near: 28 },
  hornFire: {
    make: horn(
      [196, 246.9, 293.7],
      [
        [0, 0.24],
        [0.36, 0.55],
      ],
      { lp: 1500, buzz: 0.26 },
    ),
    trim: 0,
    near: 32,
  },
  hornTram: {
    make(k: Kit) {
      for (const at of [0, 0.24]) k.bell(at, 784 * k.about(1, 0.004), 0.5, 0.75, BRASS);
    },
    trim: 0,
    near: 24,
  },
  hornBoat: {
    make(k: Kit) {
      horn([146.8, 220], [[0, 0.85]], { lp: 1100, buzz: 0.3, sag: 0.985 })(k);
      k.puff(0, { colour: 'pink', f: 700, q: 0.8, gain: 0.12, a: 0.08, hold: 0.6, d: 0.4 });
    },
    trim: 0,
    near: 45,
  },
  hornScooter: {
    make: horn(
      [740],
      [
        [0, 0.06],
        [0.12, 0.1],
      ],
      { lp: 2500, buzz: 0.2 },
    ),
    trim: 0,
    near: 16,
  },
  bikeBell: {
    make(k: Kit) {
      const f = 1760 * k.about(1, 0.02);
      // A thumb's flick twice over: the little hammer goes round.
      for (const at of [0, 0.3])
        for (let i = 0; i < 5; i++)
          k.bell(at + i * 0.042, f * (i % 2 ? 1.005 : 1), 0.32 - i * 0.03, i === 4 ? 0.5 : 0.09, BAR);
    },
    trim: 0,
    near: 14,
  },
} satisfies Record<string, Once>;

const DOORS = {
  jump: {
    make(k: Kit) {
      const f = k.about(300, 0.06);
      k.tone(0, {
        type: 'triangle',
        f: [
          [0, f],
          [0.11, f * 1.9],
        ],
        gain: 0.5,
        a: 0.012,
        d: 0.12,
      });
      k.puff(0, {
        colour: 'pink',
        f: [
          [0, 700],
          [0.1, 1500],
        ],
        q: 0.8,
        gain: 0.25,
        a: 0.02,
        d: 0.09,
      });
    },
    trim: 0,
    near: 6,
  },
  land: {
    make(k: Kit) {
      const h = 0.5 + 0.5 * k.how;
      for (const at of [0, 0.028]) {
        k.tone(at, {
          f: [
            [0, 230 * k.about(1)],
            [0.08, 110],
          ],
          gain: 0.55 * h,
          d: 0.09,
        });
        k.puff(at, {
          colour: 'pink',
          f: [
            [0, 1300],
            [0.07, 500],
          ],
          q: 0.7,
          gain: 0.7 * h,
          d: 0.07,
        });
      }
    },
    trim: 0,
    near: 6,
  },
  carOpen: {
    make(k: Kit) {
      k.puff(0, { f: 2100, q: 2.5, gain: 0.5, d: 0.016 });
      k.tone(0.006, {
        f: [
          [0, 520],
          [0.04, 380],
        ],
        gain: 0.25,
        d: 0.045,
      });
      k.puff(0.05, {
        colour: 'pink',
        f: [
          [0, 500],
          [0.14, 900],
        ],
        q: 1.2,
        gain: 0.3,
        a: 0.05,
        d: 0.12,
      });
    },
    trim: 0,
    near: 10,
  },
  carShut: {
    make(k: Kit) {
      k.tone(0, {
        f: [
          [0, 175],
          [0.09, 88],
        ],
        gain: 0.9,
        d: 0.13,
      });
      k.tone(0, {
        f: [
          [0, 390],
          [0.05, 260],
        ],
        gain: 0.35,
        d: 0.06,
      });
      k.puff(0, {
        colour: 'pink',
        f: [
          [0, 900],
          [0.08, 380],
        ],
        q: 0.7,
        gain: 0.8,
        d: 0.08,
      });
      k.puff(0.03, { f: 1900, q: 2.2, gain: 0.25, d: 0.02 });
    },
    trim: 0,
    near: 12,
  },
  carDrop: {
    make(k: Kit) {
      k.tone(0, {
        f: [
          [0, 1250],
          [0.38, 430],
        ],
        gain: 0.22,
        a: 0.03,
        d: 0.38,
      });
      for (const [at, g] of [
        [0.4, 1],
        [0.68, 0.45],
      ] as const) {
        k.tone(at, {
          f: [
            [0, 210],
            [0.1, 105],
          ],
          gain: 0.7 * g,
          d: 0.13,
        });
        k.puff(at, {
          colour: 'pink',
          f: [
            [0, 1000],
            [0.1, 420],
          ],
          q: 0.7,
          gain: 0.7 * g,
          d: 0.1,
        });
        // Its springs.
        k.tone(at + 0.01, {
          type: 'triangle',
          f: [
            [0, 300],
            [0.06, 480],
            [0.2, 350],
          ],
          gain: 0.16 * g,
          d: 0.22,
          vib: [17, 0.09],
        });
      }
    },
    trim: 0,
    near: 14,
  },
  bump: {
    make(k: Kit) {
      const h = 0.35 + 0.65 * k.how;
      // Two plastic toys: a hollow knock, a little rattle, and a squeak if it was a good one.
      k.tone(0, {
        f: [
          [0, 310 * k.about(1)],
          [0.08, 180],
        ],
        gain: 0.7 * h,
        d: 0.11,
      });
      k.tone(0, { f: 610 * k.about(1, 0.06), gain: 0.22 * h, d: 0.06 });
      k.tone(0, {
        f: [
          [0, 150],
          [0.1, 80],
        ],
        gain: 0.7 * h,
        d: 0.14,
      });
      k.puff(0, {
        colour: 'pink',
        f: [
          [0, 1400],
          [0.09, 450],
        ],
        q: 0.7,
        gain: 0.8 * h,
        d: 0.09,
      });
      for (let i = 0; i < 2 + 3 * k.how; i++)
        k.puff(0.06 + i * 0.045 + k.r() * 0.02, {
          f: 1500 + k.r() * 900,
          q: 3,
          gain: 0.14 * h * (1 - i / 7),
          d: 0.018,
        });
      if (k.how > 0.45)
        k.tone(0.03, {
          type: 'triangle',
          f: [
            [0, 520],
            [0.07, 830],
            [0.16, 600],
          ],
          gain: 0.1,
          a: 0.02,
          d: 0.14,
        });
    },
    trim: 0,
    near: 14,
    gap: 0.12,
  },
  brakes: {
    make(k: Kit) {
      const f = k.about(980, 0.05);
      k.tone(0, {
        type: 'triangle',
        f: [
          [0, f],
          [0.2, f * 1.07],
          [0.34, f * 0.9],
        ],
        gain: 0.16,
        a: 0.05,
        hold: 0.12,
        d: 0.17,
        vib: [31, 0.012],
        lp: 2300,
      });
      k.puff(0, {
        colour: 'pink',
        f: [
          [0, 1500],
          [0.3, 700],
        ],
        q: 0.9,
        gain: 0.35,
        a: 0.03,
        d: 0.3,
      });
    },
    trim: 0,
    near: 12,
    gap: 0.8,
  },
  airBrakes: {
    make(k: Kit) {
      k.puff(0, {
        f: [
          [0, 2600],
          [0.35, 1300],
        ],
        q: 0.6,
        gain: 0.5,
        a: 0.012,
        hold: 0.08,
        d: 0.32,
      });
      k.puff(0.44, {
        f: [
          [0, 2200],
          [0.12, 1500],
        ],
        q: 0.7,
        gain: 0.26,
        a: 0.01,
        d: 0.13,
      });
    },
    trim: 0,
    near: 14,
    gap: 1,
  },
  doorOpen: {
    make(k: Kit) {
      k.puff(0, { f: 1700, q: 2.5, gain: 0.4, d: 0.018 });
      k.tone(0, { f: 420, gain: 0.25, d: 0.035 });
      const f = k.about(340, 0.1);
      k.tone(0.06, {
        type: 'triangle',
        f: [
          [0, f],
          [0.16, f * 1.4],
          [0.34, f * 1.2],
        ],
        gain: 0.13,
        a: 0.06,
        hold: 0.1,
        d: 0.2,
        vib: [23, 0.03],
        lp: 1500,
      });
    },
    trim: 0,
    near: 8,
  },
  doorShut: {
    make(k: Kit) {
      k.tone(0, {
        f: [
          [0, 230],
          [0.09, 130],
        ],
        gain: 0.8,
        d: 0.13,
      });
      k.tone(0, { f: 480, gain: 0.22, d: 0.05 });
      k.puff(0, {
        colour: 'pink',
        f: [
          [0, 800],
          [0.07, 400],
        ],
        q: 0.8,
        gain: 0.6,
        d: 0.08,
      });
      k.puff(0.045, { f: 1800, q: 2.5, gain: 0.22, d: 0.016 });
    },
    trim: 0,
    near: 10,
  },
  shopBell: {
    make(k: Kit) {
      const f = k.about(1568, 0.02);
      for (const [at, g] of [
        [0, 1],
        [0.11, 0.7],
        [0.2, 0.85],
        [0.34, 0.45],
        [0.5, 0.3],
      ] as const)
        k.bell(at + k.r() * 0.015, f * (at === 0.11 || at === 0.34 ? 1.122 : 1), 0.4 * g, 0.55, BAR);
    },
    trim: 0,
    near: 10,
  },
  liftDing: {
    make(k: Kit) {
      k.bell(0, 880, 0.5, 1.1, BAR);
      k.tone(0, { f: 1318.5, gain: 0.16, d: 0.8 });
    },
    trim: 0,
    near: 10,
  },
  liftDoors: {
    make(k: Kit) {
      k.puff(0, {
        colour: 'pink',
        f: [
          [0, 520],
          [0.35, 820],
          [0.7, 560],
        ],
        q: 1.4,
        gain: 0.7,
        a: 0.12,
        hold: 0.35,
        d: 0.22,
      });
      k.tone(0, {
        type: 'triangle',
        f: [
          [0, 190],
          [0.3, 236],
          [0.7, 205],
        ],
        gain: 0.16,
        a: 0.12,
        hold: 0.35,
        d: 0.2,
      });
      k.tone(0.68, {
        f: [
          [0, 260],
          [0.06, 170],
        ],
        gain: 0.45,
        d: 0.08,
      });
      k.puff(0.68, { f: 1300, q: 1.4, gain: 0.2, d: 0.025 });
    },
    trim: 0,
    near: 8,
  },
  schoolBell: {
    make(k: Kit) {
      for (let i = 0; i < 16; i++)
        k.bell(
          i * 0.085,
          1046.5 * (i % 2 ? 1.004 : 1),
          0.3 * Math.min(1, (17 - i) / 5),
          i === 15 ? 0.7 : 0.16,
          BRASS,
        );
    },
    trim: 0,
    near: 25,
  },
  stationChime: {
    make(k: Kit) {
      // Four notes in a big hall, each heard again from its far end.
      for (const [i, n] of [3, 10, 8, 0].entries())
        for (const [late, g] of [
          [0, 1],
          [0.17, 0.3],
          [0.36, 0.13],
        ] as const)
          k.bell(i * 0.36 + late, semis(n), 0.36 * g, i === 3 ? 1.3 : 0.75, BAR);
    },
    trim: 0,
    near: 30,
  },
} satisfies Record<string, Once>;

const JOBS = {
  wave: {
    make(k: Kit) {
      const f = k.about(330, 0.16);
      // "Yoo-hoo!"
      k.sing(0, {
        f: [
          [0, f],
          [0.16, f * 1.35],
        ],
        say: [
          [0, 'i'],
          [0.09, 'u'],
        ],
        gain: 1,
        a: 0.03,
        hold: 0.09,
        d: 0.1,
        breath: 0.15,
      });
      k.sing(0.2, {
        f: [
          [0, f * 1.3],
          [0.24, f * 1.02],
        ],
        say: [
          [0, 'w'],
          [0.05, 'u'],
        ],
        gain: 0.9,
        a: 0.03,
        hold: 0.12,
        d: 0.16,
        breath: 0.15,
      });
    },
    trim: 0,
    near: 12,
  },
  hup: {
    make(k: Kit) {
      const f = k.about(400, 0.18);
      k.sing(0, {
        f: [
          [0, f],
          [0.09, f * 1.55],
        ],
        say: [
          [0, 'a'],
          [0.08, 'o'],
        ],
        gain: 1,
        a: 0.015,
        hold: 0.03,
        d: 0.08,
        breath: 0.2,
      });
      k.tone(0, {
        f: [
          [0, f * 1.5],
          [0.12, f * 2.6],
        ],
        gain: 0.12,
        a: 0.01,
        d: 0.12,
      });
    },
    trim: 0,
    near: 10,
    gap: 0.12,
  },
  hail: {
    make(k: Kit) {
      // Two fingers in the mouth: short, and long.
      for (const [at, long] of [
        [0, 0.1],
        [0.19, 0.26],
      ] as const) {
        k.tone(at, {
          f: [
            [0, 1450],
            [0.05, 1980],
            [long + 0.1, 1900],
          ],
          gain: 0.42,
          a: 0.02,
          hold: long,
          d: 0.07,
          vib: [38, 0.012],
        });
        k.puff(at, { f: 1950, q: 3, gain: 0.2, a: 0.015, hold: long, d: 0.06 });
      }
    },
    trim: 0,
    near: 24,
  },
  coins: {
    make(k: Kit) {
      const n = 3 + Math.round(k.how * 6);
      for (let i = 0; i < n; i++) {
        const f = k.one([1318.5, 1568, 1760, 2093]) * k.about(1, 0.015);
        k.bell(i * 0.062 + k.r() * 0.02, f, 0.3 + 0.1 * k.r(), i === n - 1 ? 0.4 : 0.16, [
          [2.41, 0.35],
          [3.9, 0.12],
        ]);
      }
    },
    trim: 0,
    near: 8,
  },
  parcel: {
    make(k: Kit) {
      // Cardboard into two hands, and a pat on the top.
      k.tone(0, {
        f: [
          [0, 240],
          [0.08, 150],
        ],
        gain: 0.7,
        d: 0.1,
      });
      k.tone(0, { f: 410, gain: 0.25, d: 0.055 });
      k.puff(0, {
        colour: 'pink',
        f: [
          [0, 1100],
          [0.09, 480],
        ],
        q: 0.8,
        gain: 0.8,
        d: 0.09,
      });
      k.puff(0.1, {
        colour: 'pink',
        f: [
          [0, 1600],
          [0.09, 2300],
        ],
        q: 1.4,
        gain: 0.3,
        a: 0.03,
        d: 0.07,
      });
      k.tone(0.24, {
        f: [
          [0, 330],
          [0.05, 250],
        ],
        gain: 0.4,
        d: 0.07,
      });
      k.puff(0.24, { f: 1400, q: 1, gain: 0.25, d: 0.022 });
    },
    trim: 0,
    near: 8,
  },
  countTick: {
    make(k: Kit) {
      k.bell(0, 587.3, 0.5, 0.2, WOOD);
      k.tone(0, { type: 'triangle', f: 587.3, gain: 0.25, a: 0.004, hold: 0.05, d: 0.1 });
    },
    trim: 0,
    near: 15,
  },
  countGo: {
    make(k: Kit) {
      for (const [f, g] of [
        [880, 0.42],
        [1174.7, 0.26],
        [1480, 0.18],
      ] as const)
        k.tone(0, { type: 'triangle', f, gain: g, a: 0.006, hold: 0.2, d: 0.35 });
      k.bell(0, 1174.7, 0.3, 0.6, BAR);
    },
    trim: 0,
    near: 15,
  },
  wellDone: {
    make(k: Kit) {
      // Up the steps of a xylophone and a skip on to the top.
      const up = [-5, 0, 4, 7, 4, 12];
      const when = [0, 0.1, 0.2, 0.3, 0.42, 0.52];
      up.forEach((n, i) => k.bell(when[i]!, semis(n, 523.25), 0.42, i === 5 ? 0.9 : 0.24, BAR));
      for (const n of [4, 7])
        k.tone(0.52, { type: 'triangle', f: semis(n, 523.25), gain: 0.14, a: 0.01, d: 0.8 });
      // And some small hands clapping.
      for (let i = 0; i < 9; i++)
        k.puff(0.58 + i * 0.07 + k.r() * 0.05, {
          f: 1100 + k.r() * 700,
          q: 1.4,
          gain: 0.22 * (1 - i / 12),
          d: 0.022,
        });
    },
    trim: 0,
    near: 15,
    gap: 0.4,
  },
  neverMind: {
    make(k: Kit) {
      // Two sighs of a little trumpet with a hat over it, and a pat on the back.
      for (const [at, n, long] of [
        [0, -5, 0.17],
        [0.25, -7, 0.3],
      ] as const) {
        const f = semis(n);
        k.tone(at, {
          type: 'sawtooth',
          f: [
            [0, f],
            [long, f * 0.985],
            [long + 0.12, f * 0.93],
          ],
          gain: 0.4,
          a: 0.04,
          hold: long * 0.6,
          d: 0.17,
          lp: [
            [0, 500],
            [0.08, 1250],
            [long + 0.1, 480],
          ],
        });
      }
      k.bell(0.74, semis(-5), 0.34, 0.3, WOOD);
      k.bell(0.86, semis(-1), 0.3, 0.4, WOOD);
    },
    trim: 0,
    near: 15,
    gap: 0.4,
  },
  whee: {
    make(k: Kit) {
      const f = k.about(480, 0.14);
      k.sing(0, {
        f: [
          [0, f],
          [0.25, f * 1.75],
          [0.55, f * 1.6],
          [1.05, f * 0.85],
        ],
        say: [
          [0, 'w'],
          [0.1, 'i'],
          [0.9, 'e'],
        ],
        gain: 1,
        a: 0.08,
        hold: 0.55,
        d: 0.4,
        vib: [6.5, 0.03],
        breath: 0.2,
      });
    },
    trim: 0,
    near: 18,
    gap: 0.15,
  },
} satisfies Record<string, Once>;

export type OnceName =
  keyof typeof STEPS | keyof typeof HORNS | keyof typeof DOORS | keyof typeof JOBS | AnimalName;

/** Everything that is made once (`docs/plans/street-sounds.md` says when). */
export const ONCE: Record<OnceName, Once> = { ...STEPS, ...HORNS, ...DOORS, ...JOBS, ...ANIMALS };

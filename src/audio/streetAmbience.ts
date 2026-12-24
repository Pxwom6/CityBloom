import { BAR, BRASS, Kit, lazy, semis, WOOD } from './streetKit';
import type { LoopKit, Running } from './streetLoops';
import { noise, type NoiseColour } from './synth';

/** What is heard round about: something that never stops, something now and then, or both. */
export interface Around {
  /** The part that never stops; its `set` is given the amount, 0 to 1. */
  bed?: (k: LoopKit) => Running;
  /** One of the things heard now and then, and the seconds until the next. */
  now?: (k: Kit, amount: number) => number;
  /** Decibels, as `Once.trim`: for all of it. */
  trim: number;
  /** Half as loud this far off, when it has a place (m). */
  near: number;
  /** How far to either side its now-and-thens lie, 0 (in front) to 1. */
  wide: number;
  /** Out in the street: hardly heard indoors. */
  outside?: boolean;
}

/** Noise through a band, its loudness the amount's; it may breathe, slowly, up and down. */
function bed(
  ...layers: readonly [
    colour: NoiseColour,
    type: BiquadFilterType,
    f: number,
    q: number,
    gain: number,
    breathe?: readonly [number, number],
  ][]
) {
  return (k: LoopKit): Running => {
    const { ctx } = k;
    const sources: AudioScheduledSourceNode[] = [];
    const loud = ctx.createGain();
    loud.gain.value = 0;
    loud.connect(k.out);
    for (const [colour, type, f, q, gain, breathe] of layers) {
      const src = ctx.createBufferSource();
      src.buffer = noise(ctx, colour);
      src.loop = true;
      src.start(0, k.r() * 1.9);
      const b = ctx.createBiquadFilter();
      b.type = type;
      lazy(b.frequency).value = f;
      b.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(b).connect(g).connect(loud);
      sources.push(src);
      if (breathe) {
        const o = ctx.createOscillator();
        o.frequency.value = breathe[0];
        const far = ctx.createGain();
        far.gain.value = f * breathe[1];
        o.connect(far).connect(b.frequency);
        const swell = ctx.createGain();
        swell.gain.value = gain * breathe[1] * 0.8;
        o.connect(swell).connect(g.gain);
        o.start();
        sources.push(o);
      }
    }
    return { sources, set: (n) => loud.gain.setTargetAtTime(n, ctx.currentTime, 0.45) };
  };
}

/** Five notes that go with one another whatever their order. */
const FIVE = [0, 2, 4, 7, 9, 12, 14, 16];

/** Each bird has a song of its own. */
const SONGS: ((k: Kit) => void)[] = [
  // A quick trill, going up.
  (k) => {
    const f = 2500 * k.about(1, 0.12);
    const n = 4 + Math.floor(k.r() * 4);
    for (let i = 0; i < n; i++)
      k.tone(i * 0.075, {
        f: [
          [0, f * (1 + i * 0.03)],
          [0.045, f * (1.22 + i * 0.03)],
        ],
        gain: 0.3,
        a: 0.012,
        d: 0.045,
      });
  },
  // Two notes, over and over.
  (k) => {
    const f = 2900 * k.about(1, 0.08);
    for (let i = 0; i < 5; i++)
      k.tone(i * 0.21, {
        f:
          i % 2
            ? f * 0.8
            : [
                [0, f * 1.08],
                [0.06, f],
              ],
        gain: 0.26,
        a: 0.012,
        d: 0.1,
      });
  },
  // A whistle with a curl at the end.
  (k) => {
    const f = 1900 * k.about(1, 0.1);
    k.tone(0, {
      f: [
        [0, f],
        [0.18, f * 1.12],
      ],
      gain: 0.3,
      a: 0.03,
      hold: 0.08,
      d: 0.1,
    });
    k.tone(0.26, {
      f: [
        [0, f * 1.5],
        [0.07, f * 1.18],
        [0.16, f * 1.62],
      ],
      gain: 0.28,
      a: 0.02,
      hold: 0.05,
      d: 0.1,
    });
  },
  // Sparrows, squabbling.
  (k) => {
    for (let i = 0; i < 6; i++) {
      const f = 3000 * k.about(1, 0.2);
      k.tone(i * 0.11 + k.r() * 0.05, {
        f: [
          [0, f * 1.2],
          [0.035, f * 0.85],
        ],
        gain: 0.2,
        a: 0.006,
        d: 0.04,
      });
    }
  },
  // A pigeon on a roof: hoo-HOO-hoo.
  (k) => {
    const f = 430 * k.about(1, 0.06);
    for (const [at, up, long, g] of [
      [0, 1, 0.14, 0.5],
      [0.24, 1.14, 0.3, 0.9],
      [0.64, 1, 0.16, 0.5],
    ] as const) {
      const note = [
        [0, f * up * 0.94],
        [long * 0.4, f * up],
        [long + 0.1, f * up * 0.95],
      ] as const;
      k.tone(at, { f: note, gain: 0.5 * g, a: 0.05, hold: long * 0.5, d: 0.12, vib: [24, 0.025] });
    }
  },
];

const hammer = (k: Kit): number => {
  const n = 3 + Math.floor(k.r() * 3);
  const f = 640 * k.about(1, 0.2);
  for (let i = 0; i < n; i++) {
    const at = i * 0.27 + k.r() * 0.02;
    k.bell(at, f * (1 + i * 0.012), 0.3, 0.09, BRASS);
    k.tone(at, {
      f: [
        [0, 260],
        [0.05, 170],
      ],
      gain: 0.5,
      d: 0.06,
    });
    k.puff(at, { f: 1500, q: 1.2, gain: 0.4, d: 0.02 });
  }
  return n * 0.27;
};

const saw = (k: Kit): number => {
  const n = 3 + Math.floor(k.r() * 3);
  for (let i = 0; i < n * 2; i++)
    k.puff(i * 0.23, {
      colour: 'pink',
      f:
        i % 2
          ? [
              [0, 1500],
              [0.17, 1000],
            ]
          : [
              [0, 950],
              [0.17, 1550],
            ],
      q: 2.4,
      gain: 0.75,
      a: 0.04,
      hold: 0.07,
      d: 0.08,
    });
  return n * 0.46;
};

/** Somebody who likes their work: a tune made up on the spot. */
const whistler = (k: Kit): number => {
  let at = 0;
  let i = 2 + Math.floor(k.r() * 3);
  const n = 5 + Math.floor(k.r() * 4);
  for (let j = 0; j < n; j++) {
    const long = k.one([0.16, 0.16, 0.32]);
    const f = semis(FIVE[i]!, 1046.5);
    k.tone(at, {
      f: [
        [0, f * 0.97],
        [0.04, f],
      ],
      gain: 0.2,
      a: 0.025,
      hold: long * 0.6,
      d: 0.08,
      vib: [6, 0.008],
    });
    at += long;
    i = Math.max(0, Math.min(FIVE.length - 1, i + k.one([-2, -1, -1, 1, 1, 2])));
  }
  return at;
};

/** Boards put down, one on another. */
const boards = (k: Kit): number => {
  for (const at of [0, 0.13]) {
    k.tone(at, { f: 290 * k.about(1, 0.1), gain: 0.6, d: 0.1 });
    k.tone(at, { f: 620 * k.about(1, 0.1), gain: 0.25, d: 0.05 });
    k.puff(at, { colour: 'pink', f: 900, q: 0.8, gain: 0.6, d: 0.05 });
  }
  return 0.3;
};

const drip = (k: Kit, at: number, low: number, high: number, g: number): void => {
  const f = low * Math.pow(high / low, k.r());
  k.tone(at, {
    f: [
      [0, f],
      [0.04, f * 1.5],
    ],
    gain: g,
    a: 0.002,
    d: 0.045,
  });
};

/** Small fingers at a keyboard. */
const typing = (k: Kit, n: number, g: number): number => {
  let at = 0;
  for (let i = 0; i < n; i++) {
    k.puff(at, { f: 1700 + k.r() * 1300, q: 2.2, gain: g * (0.6 + 0.4 * k.r()), d: 0.013 });
    k.tone(at, { f: 340 + k.r() * 120, gain: g * 0.35, d: 0.02 });
    at += 0.07 + k.r() * 0.1;
  }
  return at;
};

export const AROUND = {
  chatter: {
    now(k, amount) {
      const f = k.one([150, 190, 230, 270, 330]);
      k.babble(0, {
        f,
        n: 3 + Math.floor(k.r() * 6),
        gain: 0.8,
        mouth: f > 300 ? 1.2 : f < 170 ? 0.92 : 1.05,
        ask: k.r() < 0.3,
      });
      return (0.35 + k.r() * 1.3) / (0.25 + amount);
    },
    trim: 0,
    near: 10,
    wide: 0.8,
    outside: true,
  },
  birds: {
    now(k, amount) {
      SONGS[Math.floor(Math.pow(k.r(), 1.15) * SONGS.length)]!(k);
      return (0.7 + k.r() * 3) / (0.3 + amount);
    },
    trim: 0,
    near: 25,
    wide: 0.95,
    outside: true,
  },
  crickets: {
    now(k, amount) {
      const f = 3500 * k.about(1, 0.12);
      const n = 3 + Math.floor(k.r() * 2);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < n; i++)
          k.tone(j * 0.34 + i * 0.05, { f, gain: 0.2, a: 0.008, hold: 0.008, d: 0.026 });
      return (0.35 + k.r() * 0.9) / (0.35 + amount);
    },
    trim: 0,
    near: 25,
    wide: 0.95,
    outside: true,
  },
  wind: {
    bed: bed(
      ['pink', 'bandpass', 460, 0.8, 0.9, [0.11, 0.35]],
      ['pink', 'bandpass', 980, 3.5, 0.45, [0.17, 0.3]],
    ),
    trim: 0,
    near: 60,
    wide: 0.3,
    outside: true,
  },
  water: {
    bed: bed(['pink', 'lowpass', 620, 0.5, 0.45, [0.13, 0.3]]),
    now(k) {
      // A small wave comes in, turns over, and draws back.
      const f = k.about(1, 0.15);
      k.puff(0, {
        colour: 'pink',
        f: [
          [0, 420 * f],
          [1.0, 1150 * f],
          [2.2, 600 * f],
        ],
        q: 0.6,
        gain: 0.9,
        a: 0.95,
        d: 1.5,
      });
      for (let i = 0; i < 3; i++) drip(k, 0.8 + k.r() * 1.1, 420, 900, 0.09);
      return 2.1 + k.r() * 2.2;
    },
    trim: 0,
    near: 18,
    wide: 0.5,
    outside: true,
  },
  rain: {
    bed: bed(['white', 'bandpass', 2300, 0.4, 0.32], ['pink', 'bandpass', 850, 0.7, 0.6]),
    now(k, amount) {
      for (let i = 0; i < 3; i++) drip(k, k.r() * 0.3, 700, 1700, 0.09 + 0.05 * k.r());
      return (0.12 + k.r() * 0.25) / (0.3 + amount);
    },
    trim: 0,
    near: 60,
    wide: 0.8,
    outside: true,
  },
  rainRoof: {
    bed: bed(['pink', 'bandpass', 520, 0.6, 0.9], ['pink', 'bandpass', 1400, 0.8, 0.22]),
    now(k, amount) {
      // Drops on the slates, one by one if you listen.
      for (let i = 0; i < 4; i++) {
        const at = k.r() * 0.3;
        k.tone(at, {
          f: [
            [0, 520 * k.about(1, 0.35)],
            [0.03, 330],
          ],
          gain: 0.13 * k.r() + 0.04,
          d: 0.035,
        });
        k.puff(at, { f: 1300 * k.about(1, 0.4), q: 1.6, gain: 0.14, d: 0.012 });
      }
      return (0.14 + k.r() * 0.2) / (0.4 + amount);
    },
    trim: 0,
    near: 60,
    wide: 0.6,
  },
  fountain: {
    bed: bed(['pink', 'bandpass', 1500, 0.45, 0.7], ['white', 'bandpass', 2700, 0.7, 0.12]),
    now(k) {
      for (let i = 0; i < 3; i++) drip(k, k.r() * 0.3, 520, 1500, 0.14);
      return 0.16 + k.r() * 0.2;
    },
    trim: 0,
    near: 11,
    wide: 0.15,
    outside: true,
  },
  works: {
    now(k) {
      const what = k.r();
      const long = what < 0.45 ? hammer(k) : what < 0.68 ? saw(k) : what < 0.85 ? boards(k) : whistler(k);
      return long + 0.5 + k.r() * 1.6;
    },
    trim: 0,
    near: 18,
    wide: 0.4,
    outside: true,
  },
  fire: {
    bed: bed(
      ['brown', 'bandpass', 210, 0.7, 0.9, [0.7, 0.2]],
      ['pink', 'bandpass', 620, 0.8, 0.3, [0.43, 0.3]],
    ),
    now(k) {
      const pops = 1 + Math.floor(k.r() * 4);
      for (let i = 0; i < pops; i++) {
        const at = k.r() * 0.22;
        k.puff(at, { f: 900 + k.r() * 1900, q: 2, gain: 0.25 + 0.45 * k.r(), d: 0.012 + 0.014 * k.r() });
      }
      // A log settles.
      if (k.r() < 0.08) {
        k.tone(0.1, {
          f: [
            [0, 240],
            [0.09, 150],
          ],
          gain: 0.45,
          d: 0.1,
        });
        k.puff(0.1, { colour: 'pink', f: 800, q: 0.8, gain: 0.5, a: 0.02, d: 0.2 });
      }
      return 0.08 + k.r() * 0.34;
    },
    trim: 0,
    near: 6,
    wide: 0.1,
  },
  kitchen: {
    bed: bed(
      ['white', 'bandpass', 2900, 0.6, 0.16, [0.6, 0.12]],
      ['pink', 'bandpass', 520, 1.2, 0.4, [3.1, 0.14]],
    ),
    now(k) {
      const what = k.r();
      if (what < 0.35) {
        // Carrots.
        const n = 4 + Math.floor(k.r() * 5);
        for (let i = 0; i < n; i++) {
          k.tone(i * 0.13, {
            f: [
              [0, 430],
              [0.03, 310],
            ],
            gain: 0.4,
            d: 0.04,
          });
          k.puff(i * 0.13, { f: 1700, q: 1.2, gain: 0.25, d: 0.014 });
        }
        return n * 0.13 + 0.6 + k.r();
      }
      if (what < 0.65) {
        const f = 980 * k.about(1, 0.25);
        k.bell(0, f, 0.3, 0.32, BRASS);
        if (k.r() < 0.6) k.bell(0.11, f * 1.19, 0.2, 0.25, BRASS);
        return 0.8 + k.r() * 1.8;
      }
      if (what < 0.93) {
        // A pot on the boil.
        for (let i = 0; i < 6; i++) drip(k, k.r() * 0.6, 260, 560, 0.3);
        return 0.7 + k.r();
      }
      // It is done.
      for (const at of [0, 0.16]) k.bell(at, 1396.9, 0.3, 0.4, BAR);
      return 2.5;
    },
    trim: 0,
    near: 8,
    wide: 0.6,
  },
  arcade: {
    now(k) {
      const what = k.r();
      const key = k.one([0, 3, 5, -2]);
      const note = (n: number) => semis(n + key, 392);
      if (what < 0.5) {
        // Somebody's game, a run of notes up or down.
        const up = k.r() < 0.6;
        const from = Math.floor(k.r() * 3);
        for (let i = 0; i < 5; i++)
          k.tone(i * 0.085, {
            type: 'square',
            f: note(FIVE[up ? from + i : from + 4 - i]!),
            gain: 0.16,
            a: 0.004,
            hold: 0.03,
            d: 0.05,
            lp: 1900,
          });
        return 0.35 + k.r() * 0.7;
      }
      if (what < 0.68) {
        // Hop.
        const f = note(4);
        k.tone(0, {
          type: 'square',
          f: [
            [0, f],
            [0.16, f * 2.1],
          ],
          gain: 0.15,
          a: 0.006,
          hold: 0.06,
          d: 0.1,
          lp: 1800,
        });
        return 0.3 + k.r() * 0.6;
      }
      if (what < 0.84) {
        // A ball among the pins.
        for (let i = 0; i < 5; i++)
          k.bell(i * (0.11 - i * 0.008), semis(k.one(FIVE), 1046.5), 0.18, 0.13, BAR);
        return 0.6 + k.r() * 0.8;
      }
      // Won.
      for (const [i, n] of [0, 4, 7, 12, 7, 12].entries())
        k.tone(i * 0.1, {
          type: 'square',
          f: note(n + 12),
          gain: 0.13,
          a: 0.004,
          hold: 0.04,
          d: i === 5 ? 0.25 : 0.05,
          lp: 2100,
        });
      return 1 + k.r();
    },
    trim: 0,
    near: 9,
    wide: 0.8,
  },
  office: {
    bed: bed(['pink', 'bandpass', 380, 0.8, 0.35]),
    now(k) {
      const what = k.r();
      if (what < 0.55) return typing(k, 5 + Math.floor(k.r() * 9), 0.45) + 0.2 + k.r() * 0.9;
      if (what < 0.75) {
        k.babble(0, { f: k.one([160, 210, 250]), n: 4 + Math.floor(k.r() * 4), gain: 0.5 });
        return 1.6 + k.r();
      }
      if (what < 0.88) {
        // The copier.
        for (let i = 0; i < 3; i++) {
          k.puff(i * 0.42, {
            colour: 'pink',
            f: [
              [0, 700],
              [0.3, 1150],
            ],
            q: 1.8,
            gain: 0.45,
            a: 0.08,
            hold: 0.14,
            d: 0.1,
          });
          k.tone(i * 0.42 + 0.34, { f: 330, gain: 0.25, d: 0.05 });
        }
        return 2 + k.r();
      }
      // A telephone, across the room.
      for (const at of [0, 0.5])
        for (let i = 0; i < 6; i++)
          k.tone(at + i * 0.05, { f: i % 2 ? 1046.5 : 1318.5, gain: 0.2, a: 0.004, hold: 0.02, d: 0.03 });
      return 2.6 + k.r() * 2;
    },
    trim: 0,
    near: 8,
    wide: 0.7,
  },
  school: {
    now(k, amount) {
      const what = k.r();
      if (what < 0.72) {
        const f = k.one([300, 340, 380, 430]);
        k.babble(0, {
          f,
          n: 3 + Math.floor(k.r() * 5),
          gain: 0.7,
          mouth: 1.25,
          quick: 1.15,
          ask: k.r() < 0.4,
        });
        return (0.25 + k.r() * 0.9) / (0.4 + amount);
      }
      if (what < 0.86) {
        // Chalk.
        for (let i = 0; i < 5; i++)
          k.puff(i * 0.15 + k.r() * 0.03, {
            f: 1500 * k.about(1, 0.15),
            q: 1.8,
            gain: 0.35,
            a: 0.01,
            hold: 0.03,
            d: 0.04,
          });
        return 1 + k.r();
      }
      // The music room, down the passage: somebody practises.
      let i = Math.floor(k.r() * 3);
      const n = 5 + Math.floor(k.r() * 4);
      for (let j = 0; j < n; j++) {
        k.bell(j * 0.24, semis(FIVE[i]!, 523.25), 0.3, 0.4, WOOD);
        i = Math.max(0, Math.min(FIVE.length - 1, i + k.one([1, 1, 1, -1, 2])));
      }
      return n * 0.24 + 0.6;
    },
    trim: 0,
    near: 10,
    wide: 0.8,
  },
  station: {
    bed: bed(
      ['pink', 'bandpass', 560, 0.6, 0.75, [0.19, 0.12]],
      ['pink', 'bandpass', 1250, 1.2, 0.14, [0.31, 0.2]],
    ),
    now(k, amount) {
      const what = k.r();
      if (what < 0.62) {
        // Voices, heard again from the roof.
        const f = k.one([160, 200, 250, 310]);
        const n = 3 + Math.floor(k.r() * 5);
        k.babble(0, { f, n, gain: 0.5 });
        k.babble(0.21, { f: f * 0.99, n, gain: 0.16, mouth: 0.95 });
        return (0.5 + k.r() * 1.4) / (0.4 + amount);
      }
      if (what < 0.85) {
        // Somebody's case, over the tiles.
        const n = 7 + Math.floor(k.r() * 6);
        for (let i = 0; i < n; i++)
          k.puff(i * 0.09, {
            f: 850 * k.about(1, 0.1),
            q: 1.6,
            gain: 0.32 * Math.sin(((i + 1) / (n + 1)) * Math.PI),
            d: 0.03,
          });
        return n * 0.09 + 0.8 + k.r();
      }
      // The next train, in a voice nobody ever understood.
      for (const [i, s] of [7, 3].entries()) k.bell(i * 0.3, semis(s, 523.25), 0.22, 0.7, BAR);
      k.babble(0.9, { f: 220, n: 12, gain: 0.42, mouth: 1.35, quick: 0.95 });
      k.babble(1.12, { f: 219, n: 12, gain: 0.13, mouth: 1.3, quick: 0.95 });
      return 5 + k.r() * 5;
    },
    trim: 0,
    near: 14,
    wide: 0.7,
  },
} satisfies Record<string, Around>;

export type AroundName = keyof typeof AROUND;

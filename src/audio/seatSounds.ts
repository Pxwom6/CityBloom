import { FAIR_NOTES, notesIn, SAD_NOTES, type FairNote } from './fairTune';
import { Kit, line } from './streetKit';
import { noise } from './synth';

/**
 * What a coaster sounds like from its front seat: the wheels and the wind, which follow how fast it goes; the chain, a
 * link at a time; the bell, the bar, the brakes and the camera; and everybody in the train shouting "Wheee!" on the way
 * down. Toys, all of them: nobody here is frightened.
 */

export interface SeatBus {
  ctx: AudioContext;
  out: AudioNode;
}

export type SeatSound =
  | 'bell'
  | 'bar'
  | 'clack'
  | 'brakes'
  | 'cheer'
  | 'mine'
  | 'snap'
  | 'home'
  | 'creak'
  | 'gasp'
  | 'boing'
  | 'quack'
  | 'clop'
  | 'snort'
  | 'crunch'
  | 'whinny'
  | 'mwah'
  | 'pop'
  | 'froth'
  | 'sneeze'
  | 'pad'
  | 'boo'
  | 'cuckoo'
  | 'teeth'
  | 'slurp'
  | 'snore'
  | 'yell'
  | 'miaow'
  | 'pip'
  | 'bop'
  | 'suds'
  | 'squelch'
  | 'flump'
  | 'fanfare'
  | 'cluck'
  | 'bump'
  | 'hat'
  | 'swap';

/** One of them, made into `k` (tests make them without a loudspeaker). `how` is 0 to 1. */
export const SEAT_SOUNDS: Record<SeatSound, (k: Kit) => void> = {
  bell(k) {
    k.bell(0, 1175, 0.085, 0.9);
    k.bell(0.22, 1568, 0.09, 1.3);
  },
  bar(k) {
    k.puff(0, { colour: 'pink', filter: 'bandpass', f: 900, q: 1.5, gain: 0.35, d: 0.06 });
    k.tone(0, { f: line(0, 210, 0.08, 120), type: 'triangle', gain: 0.3, d: 0.1 });
    k.tone(0.09, { f: 1850, type: 'triangle', gain: 0.12, d: 0.07 });
  },
  clack(k) {
    const f = k.about(k.nth % 2 ? 640 : 760, 0.05);
    k.tone(0, { f: line(0, f, 0.03, f * 0.6), type: 'triangle', gain: 0.25, d: 0.045 });
    k.puff(0, { colour: 'white', filter: 'bandpass', f: 2600, q: 2, gain: 0.17, d: 0.025 });
  },
  brakes(k) {
    k.puff(0, { colour: 'white', filter: 'bandpass', f: line(0, 5200, 0.7, 2300), q: 0.8, gain: 0.15, a: 0.03, hold: 0.25, d: 0.6 }); // prettier-ignore
  },
  /** The rest of the train: up as it tips over, and all the way down with it. More of them, the further it falls. */
  cheer(k) {
    const many = 3 + Math.round(k.how * 4);
    const long = 0.9 + k.how * 0.9;
    for (let i = 0; i < many; i++) {
      const f = k.about(430 + (i % 3) * 95, 0.12);
      k.sing(k.r() * 0.22, {
        f: line(0, f * 0.8, 0.25, f * 1.55, 0.25 + long * 0.5, f * 1.4, 0.3 + long, f * 0.9),
        say: [
          [0, 'u'],
          [0.14, 'i'],
        ],
        gain: (0.42 + 0.22 * k.how) / Math.sqrt(many),
        a: 0.08,
        hold: long * 0.55,
        d: long * 0.6,
        mouth: k.about(1.05, 0.15),
        breath: 0.22,
        vib: [k.about(6.5, 0.15), 0.025],
      });
    }
  },
  /** The player's own, with their hands up. */
  mine(k) {
    k.sing(0, {
      f: line(0, 420, 0.2, 880, 0.8, 790, 1.5, 470),
      say: [
        [0, 'u'],
        [0.13, 'i'],
      ],
      gain: 0.72,
      a: 0.06,
      hold: 0.75,
      d: 0.6,
      breath: 0.18,
      vib: [6.8, 0.03],
    });
  },
  snap(k) {
    k.puff(0, { colour: 'white', filter: 'highpass', f: 3000, q: 0.7, gain: 0.44, d: 0.03 });
    k.puff(0.07, { colour: 'white', filter: 'bandpass', f: 1800, q: 1.2, gain: 0.36, d: 0.05 });
    k.tone(0.02, { f: line(0, 2400, 0.35, 5200), gain: 0.03, a: 0.05, d: 0.3 });
  },
  /** It gave a little, and that wasn't it yet: "ooh!" */
  gasp(k) {
    const many = 1 + Math.round(k.how * 4);
    for (let i = 0; i < many; i++) {
      const f = k.about(470 + (i % 3) * 90, 0.1);
      k.sing(0.04 + k.r() * 0.1, {
        f: line(0, f, 0.09, f * 1.5, 0.42, f * 1.12),
        say: [[0, 'u']],
        gain: 0.4 / Math.sqrt(many),
        a: 0.03,
        hold: 0.16,
        d: 0.26,
        mouth: k.about(1.05, 0.12),
        breath: 0.3,
        vib: [k.about(6, 0.15), 0.02],
      });
    }
  },
  /** The cushion of air that catches them: a spring, and a puff under it. */
  boing(k) {
    const long = 0.55 + 0.35 * k.how;
    const spring = (f: number, gain: number) =>
      k.tone(0, {
        f: line(0, f * 1.5, 0.12, f * 0.8, 0.3, f * 2.1, long, f * 2.6),
        type: 'triangle',
        gain: gain * (0.55 + 0.45 * k.how),
        a: 0.02,
        hold: long * 0.45,
        d: long * 0.55,
      });
    // (The upper of the two is the one a phone's little speaker has a voice for.)
    const f = 128 + 70 * (1 - k.how);
    spring(f, 0.13);
    spring(f * 3, 0.11);
    k.puff(0, { colour: 'pink', filter: 'lowpass', f: line(0, 900, 0.5, 260), q: 0.7, gain: 0.12 + 0.2 * k.how, a: 0.03, hold: 0.1, d: 0.45 }); // prettier-ignore
  },
  /** HMS Quack has a word to say. */
  quack(k) {
    for (const [at, f] of [
      [0, 330],
      [0.34, 290],
    ] as const)
      k.sing(at, {
        f: line(0, f * 1.25, 0.05, f * 1.1, 0.24, f * 0.72),
        say: [
          [0, 'a'],
          [0.16, 'e'],
        ],
        gain: 0.42,
        a: 0.012,
        hold: 0.13,
        d: 0.12,
        mouth: 1.25,
        breath: 0.5,
        vib: [31, 0.06],
      });
  },
  /** A hoof on a wooden floor: two halves of a coconut, the louder the more it runs. */
  clop(k) {
    const f = [620, 480, 560, 430][k.nth % 4]!;
    for (const [at, g] of k.how > 0.35
      ? ([
          [0, 1],
          [0.085, 0.7],
        ] as const)
      : ([[0, 1]] as const)) {
      // prettier-ignore
      const gain = (0.1 + 0.08 * k.how) * g;
      k.tone(at, { f: line(0, k.about(f, 0.04) * 1.5, 0.03, f), type: 'sine', gain, a: 0.002, d: 0.07 });
      k.puff(at, { colour: 'pink', filter: 'bandpass', f: f * 2.6, q: 5, gain: gain * 1.1, d: 0.04 });
    }
  },
  /** Its nostrils flutter: it has seen the carrot, and means it. */
  snort(k) {
    for (let i = 0; i < 9; i++)
      k.puff(i * 0.045, { colour: 'pink', filter: 'bandpass', f: 700 - i * 28, q: 1.3, gain: (2.1 - i * 0.14) * (0.4 + 0.6 * k.how), a: 0.008, d: 0.03 }); // prettier-ignore
  },
  /** Three bites. */
  crunch(k) {
    for (const [i, at] of [0, 0.32, 0.62, 0.94].entries()) {
      const g = (i ? 0.62 : 1) * (0.35 + 0.65 * k.how);
      for (let j = 0; j < 4; j++)
        k.puff(at + j * 0.022 + k.r() * 0.01, { colour: 'white', filter: 'bandpass', f: k.about(2100 - j * 260, 0.2), q: 1.4, gain: 1.5 * g, a: 0.002, d: 0.028 }); // prettier-ignore
      k.tone(at, { f: line(0, 330, 0.06, 170), type: 'triangle', gain: 0.5 * g, d: 0.07 });
    }
  },
  /** "Eeeheheheh!" */
  whinny(k) {
    k.sing(0, {
      f: line(0, 620, 0.12, 1050, 0.45, 980, 1.05, 470),
      say: [
        [0, 'i'],
        [0.5, 'e'],
        [0.9, 'a'],
      ],
      gain: 0.42 * (0.4 + 0.6 * k.how),
      a: 0.03,
      hold: 0.6,
      d: 0.45,
      mouth: 1.1,
      breath: 0.35,
      vib: [11, 0.12],
    });
  },
  /** A smacker of a kiss, and an "aww!" from everybody. */
  mwah(k) {
    k.sing(0, { f: line(0, 300, 0.2, 420), say: [[0, 'u']], gain: 0.22, a: 0.05, hold: 0.1, d: 0.06, mouth: 0.95 }); // prettier-ignore
    k.tone(0.25, { f: line(0, 900, 0.05, 2300), gain: 0.2, a: 0.004, d: 0.05 });
    k.puff(0.25, { colour: 'white', filter: 'bandpass', f: 2700, q: 2.2, gain: 0.4, a: 0.002, d: 0.04 });
    for (const [i, f] of [392, 494, 587].entries())
      k.sing(0.5 + k.r() * 0.06, {
        f: line(0, f * 0.9, 0.18, f * 1.12, 0.8, f * 0.82),
        say: [
          [0, 'a'],
          [0.4, 'o'],
        ],
        gain: 0.12,
        a: 0.09,
        hold: 0.35,
        d: 0.4,
        mouth: 1.05 + i * 0.06,
        breath: 0.25,
        vib: [5.6, 0.018],
      });
  },
  /** A bubble comes up, the higher the more of them there are. */
  pop(k) {
    const f = k.about(420 + 380 * k.how, 0.3);
    k.tone(0, {
      f: line(0, f * 0.7, 0.05, f * 1.9),
      type: 'sine',
      gain: 0.1 + 0.06 * k.how,
      a: 0.004,
      d: 0.06,
    });
  },
  /** It all comes up at once, and over the rim. */
  froth(k) {
    k.puff(0, { colour: 'white', filter: 'bandpass', f: line(0, 1400, 0.5, 4200, 2.2, 3000), q: 0.6, gain: 0.21 * k.how, a: 0.15, hold: 1.1, d: 1.3 }); // prettier-ignore
    for (let i = 0; i < 16; i++) {
      const at = 0.04 + i * 0.09 + k.r() * 0.05;
      const f = k.about(360 + i * 34, 0.25);
      k.tone(at, { f: line(0, f * 0.7, 0.07, f * 2), gain: 0.12 * k.how, a: 0.004, d: 0.08 });
    }
  },
  /** "Ah ... ah ... tchoo!", as a teapot does it. */
  sneeze(k) {
    for (const [at, f] of [
      [0, 250],
      [0.3, 300],
    ] as const)
      k.sing(at, { f: line(0, f, 0.2, f * 1.35), say: [[0, 'a']], gain: 0.22 * k.how, a: 0.03, hold: 0.08, d: 0.12, mouth: 0.8, breath: 0.45 }); // prettier-ignore
    k.puff(0.66, { colour: 'white', filter: 'bandpass', f: line(0, 4200, 0.3, 1700), q: 0.8, gain: 0.36 * k.how, a: 0.005, hold: 0.06, d: 0.25 }); // prettier-ignore
    k.sing(0.7, { f: line(0, 520, 0.28, 210), say: [[0, 'u']], gain: 0.29 * k.how, a: 0.01, hold: 0.1, d: 0.2, mouth: 0.8, breath: 0.3 }); // prettier-ignore
    k.tone(0.72, {
      f: line(0, 1300, 0.4, 700),
      type: 'triangle',
      gain: 0.07 * k.how,
      a: 0.02,
      hold: 0.15,
      d: 0.3,
    });
  },
  /** A slipper that is a rabbit, on a carpet. */
  pad(k) {
    const f = k.about(k.nth % 2 ? 190 : 230, 0.06);
    k.puff(0, {
      colour: 'pink',
      filter: 'bandpass',
      f: 620,
      q: 0.9,
      gain: 0.16 + 0.12 * k.how,
      a: 0.008,
      d: 0.07,
    });
    k.tone(0, {
      f: line(0, f * 1.5, 0.06, f),
      type: 'triangle',
      gain: 0.07 + 0.04 * k.how,
      a: 0.004,
      d: 0.07,
    });
  },
  /** A lid, a spring, and a small ghost that is delighted: "Boo!" */
  boo(k) {
    k.puff(0, { colour: 'white', filter: 'bandpass', f: 2400, q: 2, gain: 0.16 * k.how, a: 0.002, d: 0.03 });
    for (let i = 0; i < 5; i++)
      k.tone(0.02 + i * 0.075, { f: line(0, 520 + i * 60, 0.05, 780 + i * 60), type: 'triangle', gain: 0.1 * k.how * (1 - i * 0.16), a: 0.004, d: 0.07 }); // prettier-ignore
    k.sing(0.06, {
      f: line(0, 330, 0.1, 620, 0.3, 560, 0.75, 480),
      say: [
        [0, 'o'],
        [0.12, 'u'],
      ],
      gain: 0.29 * k.how,
      a: 0.02,
      hold: 0.4,
      d: 0.35,
      mouth: 1.35,
      breath: 0.2,
      vib: [7.5, 0.05],
    });
  },
  /** A bat that thinks it is one of those: "cuck-oo". */
  cuckoo(k) {
    for (const [at, f] of [
      [0, 1245],
      [0.26, 988],
    ] as const)
      k.sing(at, { f: line(0, f, 0.16, f * 0.97), say: [[0, 'u']], gain: 0.42 * k.how, a: 0.012, hold: 0.1, d: 0.1, mouth: 1.7, breath: 0.12 }); // prettier-ignore
  },
  /** A set of them, in a glass, with nobody round them. */
  teeth(k) {
    for (let i = 0; i < 7; i++) {
      const f = k.about(i % 2 ? 1650 : 1950, 0.05);
      k.tone(i * 0.075, {
        f: line(0, f, 0.02, f * 0.7),
        type: 'triangle',
        gain: 0.28 * k.how,
        a: 0.001,
        d: 0.028,
      });
      k.puff(i * 0.075, { colour: 'white', filter: 'bandpass', f: 3100, q: 2.5, gain: 0.3 * k.how, a: 0.001, d: 0.016 }); // prettier-ignore
    }
  },
  /** Tea, and where it goes. */
  slurp(k) {
    k.puff(0, { colour: 'white', filter: 'bandpass', f: line(0, 900, 0.45, 2900), q: 3.2, gain: 0.5 * k.how, a: 0.06, hold: 0.25, d: 0.16 }); // prettier-ignore
    for (let i = 0; i < 6; i++) {
      const f = k.about(900 - i * 60, 0.2);
      k.tone(0.75 + i * 0.09 + k.r() * 0.04, { f: line(0, f, 0.04, f * 1.7), gain: 0.17 * k.how, a: 0.003, d: 0.05 }); // prettier-ignore
    }
  },
  /** Ready… (1: go!) */
  pip(k) {
    const f = k.how ? 1320 : 660;
    k.tone(0, { f, type: 'triangle', gain: 0.12, a: 0.004, hold: k.how ? 0.32 : 0.12, d: 0.1 });
    k.tone(0, { f: f * 2, gain: 0.04, a: 0.004, hold: k.how ? 0.3 : 0.1, d: 0.1 });
  },
  /** A hen has sat down on somebody: "Pock, pock, pock, pogaaak!" */
  cluck(k) {
    for (const at of [0, 0.13, 0.25])
      k.tone(at, { f: line(0, 520, 0.03, 760, 0.07, 430), type: 'triangle', gain: 0.16 * k.how, a: 0.004, hold: 0.02, d: 0.05 }); // prettier-ignore
    k.sing(0.4, {
      f: line(0, 430, 0.1, 620, 0.2, 980, 0.42, 720),
      say: [
        [0, 'o'],
        [0.12, 'a'],
        [0.4, 'a'],
      ],
      gain: 0.2 * k.how,
      a: 0.012,
      hold: 0.26,
      d: 0.14,
      mouth: 1.7,
      breath: 0.25,
      vib: [13, 0.05],
    });
  },
  /** A mat on somebody's hat: "Poff!" */
  bop(k) {
    k.puff(0, { colour: 'pink', filter: 'lowpass', f: line(0, 1500, 0.12, 380), q: 0.8, gain: 0.7 * k.how, a: 0.003, hold: 0.02, d: 0.16 }); // prettier-ignore
    k.tone(0, { f: line(0, 260, 0.11, 95), type: 'triangle', gain: 0.32 * k.how, a: 0.002, d: 0.13 });
    k.tone(0.07, { f: line(0, 700, 0.09, 1150), gain: 0.07 * k.how, a: 0.01, d: 0.08 });
  },
  /** Over the soap: quick, and squeaky. */
  suds(k) {
    const f = k.about(880, 0.08);
    k.tone(0, { f: line(0, f, 0.09, f * 1.7, 0.16, f * 1.3, 0.3, f * 2.3), type: 'triangle', gain: 0.075 * k.how, a: 0.01, hold: 0.14, d: 0.14 }); // prettier-ignore
    k.puff(0, { colour: 'white', filter: 'bandpass', f: line(0, 2400, 0.4, 5200), q: 0.9, gain: 0.13 * k.how, a: 0.03, hold: 0.1, d: 0.3 }); // prettier-ignore
  },
  /** Into the jam. */
  squelch(k) {
    k.puff(0, { colour: 'pink', filter: 'bandpass', f: line(0, 260, 0.1, 900, 0.28, 330), q: 3.4, gain: 0.68 * k.how, a: 0.02, hold: 0.09, d: 0.18 }); // prettier-ignore
    k.tone(0.05, { f: line(0, 190, 0.12, 330, 0.24, 120), type: 'triangle', gain: 0.16 * k.how, a: 0.02, hold: 0.08, d: 0.14 }); // prettier-ignore
    k.tone(0.26, { f: line(0, 420, 0.05, 860), gain: 0.09 * k.how, a: 0.004, d: 0.05 });
  },
  /** Into a heap of cushions, and what flies up comes down again. */
  flump(k) {
    k.puff(0, { colour: 'brown', filter: 'lowpass', f: line(0, 900, 0.35, 180), q: 0.7, gain: 0.6 * k.how, a: 0.008, hold: 0.06, d: 0.36 }); // prettier-ignore
    k.tone(0, { f: line(0, 170, 0.16, 62), type: 'triangle', gain: 0.26 * k.how, a: 0.004, d: 0.2 });
    for (const [i, t] of [0.42, 0.56, 0.68].entries())
      k.puff(t, { colour: 'pink', filter: 'lowpass', f: 620 - i * 90, q: 0.7, gain: 0.26 * k.how, a: 0.006, d: 0.1 }); // prettier-ignore
  },
  /** Rubber on rubber: "Boing!", with a squeak in it that a phone's small speaker has a voice for. */
  bump(k) {
    const f = k.about(235 - 60 * k.how, 0.1);
    k.puff(0, { colour: 'pink', filter: 'bandpass', f: line(0, 1300, 0.09, 420), q: 0.9, gain: 0.85 * k.how, a: 0.002, hold: 0.012, d: 0.11 }); // prettier-ignore
    k.tone(0, { f: line(0, f * 1.9, 0.07, f * 0.75, 0.16, f * 1.5, 0.27, f * 1.05, 0.38, f * 1.3), type: 'triangle', gain: 0.27 * k.how, a: 0.002, hold: 0.08, d: 0.27 }); // prettier-ignore
    k.tone(0.01, { f: line(0, f * 6.2, 0.08, f * 3.6, 0.17, f * 5), type: 'triangle', gain: 0.075 * k.how, a: 0.003, hold: 0.05, d: 0.13 }); // prettier-ignore
  },
  /** One hat goes over: up like a cork, and down onto the pile. */
  hat(k) {
    k.tone(0.03, { f: line(0, 430, 0.05, 900, 0.36, 1650), type: 'triangle', gain: 0.13 * k.how, a: 0.006, hold: 0.2, d: 0.16 }); // prettier-ignore
    k.puff(0.02, { colour: 'white', filter: 'bandpass', f: 1500, q: 1.6, gain: 0.32 * k.how, a: 0.002, d: 0.035 }); // prettier-ignore
    k.tone(0.62, { f: line(0, 520, 0.05, 330), type: 'triangle', gain: 0.24 * k.how, a: 0.002, d: 0.08 });
    k.puff(0.62, {
      colour: 'pink',
      filter: 'bandpass',
      f: 900,
      q: 1.1,
      gain: 0.38 * k.how,
      a: 0.002,
      d: 0.05,
    });
  },
  /** All of them, both ways at once: one whistle goes up while the other comes down. */
  swap(k) {
    for (const [a, b] of [
      [520, 1500],
      [1420, 480],
    ] as const)
      k.tone(0.05, {
        f: line(0, a, 0.5, b),
        type: 'triangle',
        gain: 0.12 * k.how,
        a: 0.02,
        hold: 0.38,
        d: 0.14,
      });
    for (let i = 0; i < 5; i++)
      k.tone(0.6 + i * 0.05, { f: line(0, 700 - i * 60, 0.03, 440 - i * 40), type: 'triangle', gain: 0.17 * k.how, a: 0.002, d: 0.05 }); // prettier-ignore
  },
  /** For whoever has the crown. */
  fanfare(k) {
    for (const [t, f, d] of [
      [0, 523, 0.1],
      [0.14, 523, 0.06],
      [0.24, 659, 0.1],
      [0.38, 784, 0.5],
    ] as const)
      for (const [n, g] of [
        [1, 0.1],
        [1.5, 0.045],
        [2, 0.04],
      ] as const)
        k.tone(t, { f: f * n, type: 'triangle', gain: g, a: 0.012, hold: d, d: 0.14 });
  },
  /** In, with a rattle; and out, with a whistle. */
  snore(k) {
    k.sing(0, { f: line(0, 95, 0.6, 118, 0.9, 100), say: [[0, 'o']], gain: 0.3 * k.how, a: 0.18, hold: 0.5, d: 0.25, mouth: 0.62, breath: 0.9, vib: [24, 0.16] }); // prettier-ignore
    k.puff(0, { colour: 'pink', filter: 'bandpass', f: line(0, 420, 0.9, 760), q: 1.6, gain: 0.5 * k.how, a: 0.25, hold: 0.4, d: 0.25 }); // prettier-ignore
    k.tone(1.25, { f: line(0, 900, 0.3, 1350, 0.9, 620), gain: 0.07 * k.how, a: 0.12, hold: 0.4, d: 0.4 });
  },
  /** Somebody very large with a very small voice, who has just seen people: "Aaaah!" */
  yell(k) {
    k.sing(0.05, {
      f: line(0, 420, 0.16, 930, 0.6, 1010, 1.1, 890, 1.7, 520),
      say: [
        [0, 'a'],
        [1.2, 'o'],
      ],
      gain: 0.31 * k.how,
      a: 0.04,
      hold: 0.95,
      d: 0.6,
      mouth: 0.88,
      breath: 0.22,
      vib: [8.5, 0.06],
    });
    k.puff(0, { colour: 'pink', filter: 'lowpass', f: line(0, 700, 0.3, 200), q: 0.7, gain: 0.3 * k.how, a: 0.01, d: 0.3 }); // prettier-ignore
  },
  /** Whose door that was. */
  miaow(k) {
    k.sing(0, {
      f: line(0, 560, 0.16, 860, 0.5, 780, 0.8, 480),
      say: [
        [0, 'i'],
        [0.18, 'a'],
        [0.5, 'u'],
      ],
      gain: 0.2 * k.how,
      a: 0.05,
      hold: 0.4,
      d: 0.3,
      mouth: 1.5,
      breath: 0.15,
      vib: [6, 0.03],
    });
  },
  /** A pot on its bar, where it turns back. */
  creak(k) {
    const f = k.about(k.nth % 2 ? 310 : 365, 0.06);
    k.tone(0, { f: line(0, f, 0.09, f * 1.35, 0.2, f * 1.12), type: 'triangle', gain: 0.035 + 0.05 * k.how, a: 0.03, hold: 0.06, d: 0.13 }); // prettier-ignore
    k.puff(0, {
      colour: 'pink',
      filter: 'bandpass',
      f: f * 3.4,
      q: 9,
      gain: 0.05 + 0.08 * k.how,
      a: 0.03,
      d: 0.2,
    });
  },
  home(k) {
    for (const [i, f] of [784, 988, 1175, 1568].entries()) k.bell(i * 0.1, f, 0.085, 0.7);
  },
};

/** One note of the organ. */
export function pipe(k: Kit, at: number, n: FairNote, loud: number): void {
  const gain = (n.of === 'tune' ? 0.03 : n.of === 'bass' ? 0.03 : 0.011) * loud;
  const type = n.of === 'bass' ? 'sine' : 'triangle';
  k.tone(at, { f: n.f, type, gain, a: 0.015, hold: n.long * 0.55, d: 0.16 });
  // (A second pipe, a hair sharp, as an old organ has.)
  if (n.of === 'tune')
    k.tone(at, { f: n.f * 2.006, gain: gain * 0.35, a: 0.02, hold: n.long * 0.5, d: 0.14 });
}

export class SeatSounds {
  private wheels: { rumble: BiquadFilterNode; loud: GainNode; wind: GainNode; air: BiquadFilterNode } | null =
    null;
  /** The wheels on the rails, joint after joint, on a ride that has any. */
  private rails: { rattle: BiquadFilterNode; loud: GainNode; joints: OscillatorNode; deep: GainNode } | null =
    null;
  private going: AudioScheduledSourceNode[] = [];
  private ctx: AudioContext | null = null;
  private nth = 0;

  constructor(private readonly bus: () => SeatBus | null) {}

  /** How fast it goes (m/s), every frame; `rails`: on wheels, with a rattle that a phone's small speaker plays as well. */
  speed(v: number, rails = false): void {
    const b = this.bus();
    if (!b) return this.stop();
    if (this.ctx !== b.ctx || !this.wheels) this.start(b);
    const w = this.wheels!;
    const now = b.ctx.currentTime;
    const k = Math.min(1, v / 24);
    const to = (p: AudioParam, x: number) => p.setTargetAtTime(x, now, 0.07);
    to(w.loud.gain, (rails ? 0.24 : 0.3) * Math.sqrt(k));
    to(w.rumble.frequency, 110 + 520 * k);
    // (Half of the way up already: a phone plays nothing of the rumble.)
    to(w.wind.gain, 0.26 * k * k + 0.18 * k * (1 - k));
    to(w.air.frequency, 420 + 1500 * k);
    if (!rails) return;
    const r = (this.rails ??= this.wheel(b));
    const loud = 0.5 * k ** 0.6;
    to(r.loud.gain, loud);
    to(r.deep.gain, -0.7 * loud);
    to(r.rattle.frequency, 620 + 620 * k);
    // (A joint every other metre, and never so many that it is one note.)
    to(r.joints.frequency, 1 + 12 * k);
  }

  /** What rattles: noise in the middle of what a phone plays, that comes with every joint and goes again. */
  private wheel({ ctx, out }: SeatBus): NonNullable<SeatSounds['rails']> {
    const [rattle, loud] = this.loop(ctx, out, 'pink', 'bandpass', 620, 1.4);
    const joints = ctx.createOscillator();
    joints.type = 'sawtooth';
    joints.frequency.value = 1;
    const deep = ctx.createGain();
    deep.gain.value = 0;
    joints.connect(deep).connect(loud.gain);
    joints.start();
    this.going.push(joints);
    return { rattle, loud, joints, deep };
  }

  /** An electric motor, from standing by to flat out (0 to 1): in the middle of what a phone plays. */
  hums(k: number): void {
    const b = this.bus();
    if (!b || (!k && !this.motor)) return;
    if (!this.motor || this.motor.ctx !== b.ctx) {
      const { ctx, out } = b;
      const loud = ctx.createGain();
      loud.gain.value = 0;
      loud.connect(out);
      const tones = [1, 2.01, 3.02].map((n) => {
        const tone = ctx.createOscillator();
        tone.type = 'triangle';
        tone.frequency.value = 130 * n;
        tone.connect(loud);
        tone.start();
        this.going.push(tone);
        return { tone, n };
      });
      this.motor = { ctx, loud, tones };
    }
    const now = b.ctx.currentTime;
    this.motor.loud.gain.setTargetAtTime(0.016 * Math.min(1, k * 1.5), now, 0.08);
    for (const { tone, n } of this.motor.tones)
      tone.frequency.setTargetAtTime((120 + 150 * Math.min(1.2, k)) * n, now, 0.12);
  }
  private motor: { ctx: AudioContext; loud: GainNode; tones: { tone: OscillatorNode; n: number }[] } | null =
    null;

  /** On a slow ride: the wind, from none on the ground to a breeze as high as it goes (0 to 1). */
  air(high: number): void {
    this.speed(0);
    const b = this.bus();
    const w = this.wheels;
    if (!b || !w) return;
    const now = b.ctx.currentTime;
    w.wind.gain.setTargetAtTime(0.02 + 0.09 * high, now, 0.4);
    w.air.frequency.setTargetAtTime(420 + 260 * high, now, 0.4);
  }

  /** The organ, from one moment of its waltz to the next; `loud` 0 to 1, `high`: so much higher than written; `sad`: as in a haunted house. */
  tune(from: number, to: number, loud: number, high = 1, sad = false): void {
    const notes = notesIn(from, to, sad ? SAD_NOTES : FAIR_NOTES);
    const b = notes.length ? this.bus() : null;
    if (!b) return;
    // (Every note as long after its moment as the next, however far apart the pictures are: a waltz limps otherwise.)
    this.with(b, 0, (k) => {
      for (const { note, late } of notes)
        pipe(k, Math.max(0, 0.06 - late), high === 1 ? note : { ...note, f: note.f * high, long: note.long / high }, loud); // prettier-ignore
    });
  }

  play(name: SeatSound, how = 0): void {
    const b = this.bus();
    if (b) this.with(b, how, SEAT_SOUNDS[name]);
  }
  private with(b: SeatBus, how: number, make: (k: Kit) => void): void {
    const out = b.ctx.createGain();
    out.connect(b.out);
    const k = new Kit(b.ctx, out, b.ctx.currentTime + 0.01, Math.random, 1, how, this.nth++);
    make(k);
    const last = k.sources[k.sources.length - 1];
    setTimeout(() => out.disconnect(), Math.max(0.05, k.end - b.ctx.currentTime) * 1000 + 250);
    if (!last) out.disconnect();
  }

  private start({ ctx, out }: SeatBus): void {
    this.stop();
    this.ctx = ctx;
    const [rumble, loud] = this.loop(ctx, out, 'brown', 'lowpass', 120, 0.8);
    const [air, wind] = this.loop(ctx, out, 'pink', 'bandpass', 500, 0.5);
    this.wheels = { rumble, loud, wind, air };
  }
  /** Noise that goes on and on, through a filter, as loud as it is told. */
  private loop(
    ctx: AudioContext,
    out: AudioNode,
    colour: 'brown' | 'pink',
    type: BiquadFilterType,
    f: number,
    q: number,
  ) {
    // prettier-ignore
    const s = ctx.createBufferSource();
    s.buffer = noise(ctx, colour);
    s.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = 0;
    s.connect(filter).connect(g).connect(out);
    s.start(0, Math.random() * 1.9);
    this.going.push(s);
    return [filter, g] as const;
  }

  stop(): void {
    for (const s of this.going) {
      s.stop();
      s.disconnect();
    }
    this.wheels?.loud.disconnect();
    this.wheels?.wind.disconnect();
    this.rails?.loud.disconnect();
    this.motor?.loud.disconnect();
    this.motor = null;
    this.going = [];
    this.wheels = this.rails = this.ctx = null;
  }
}

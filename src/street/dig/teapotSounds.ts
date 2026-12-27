import { Kit, line } from '../../audio/streetKit';
import type { Bus } from '../sound';

/** The teapot's own noises (docs/plans/the-dig.md): steam, and china, and somebody who has been waiting for this cup. */
export const POT_SOUNDS = {
  /** Steam past a thumb, a moment of it (`how`: how much of it there is). */
  hiss(k: Kit) {
    k.puff(0, { f: 1900 + 2600 * k.how, q: 1.1, gain: 0.42 + 0.24 * k.how, a: 0.03, d: 0.16 });
  },
  /** Any more and it goes by itself: a kettle. */
  whistle(k: Kit) {
    const f = 1150 + 420 * k.how;
    k.tone(0, { f: line(0, f, 0.12, f * 1.05), gain: 0.13, a: 0.02, hold: 0.06, d: 0.08, vib: [23, 0.012] });
    k.tone(0, { f: f * 1.5, gain: 0.04, a: 0.02, hold: 0.06, d: 0.08 });
  },
  /** Off it comes: the longer it was held, the more there was behind it. */
  pop(k: Kit) {
    const f = 300 + 170 * k.how;
    k.tone(0, { f: line(0, f, 0.05, f * 3.2), gain: 0.38, a: 0.002, d: 0.09 });
    k.puff(0.02, { colour: 'pink', f: line(0, 1700, 0.25, 600), q: 0.7, gain: 0.5, a: 0.01, d: 0.24 });
    for (let i = 0; i < 5; i++) k.puff(0.14 + k.r() * 0.4, { colour: 'brown', f: 500 + k.r() * 700, q: 1, gain: 0.3, d: 0.05 }); // prettier-ignore
  },
  /** Not long enough. */
  pff(k: Kit) {
    k.puff(0, { colour: 'pink', f: line(0, 2300, 0.18, 900), q: 0.8, gain: 0.85, a: 0.01, d: 0.18 });
  },
  /** Far too long: past the thumb, all round it. */
  rude(k: Kit) {
    for (let i = 0; i < 11; i++) {
      const f = (210 - i * 7) * k.about(1, 0.1);
      k.tone(i * 0.045, { f: line(0, f * 1.5, 0.035, f), type: 'sawtooth', gain: 0.2, d: 0.035, lp: 1500 });
    }
    k.puff(0, { colour: 'pink', f: 1500, q: 0.6, gain: 0.25, a: 0.02, hold: 0.3, d: 0.2 });
  },
  /** All of it, shaking. */
  rattle(k: Kit) {
    for (let i = 0; i < 16; i++)
      k.tone(i * 0.065, { f: k.about(1500 + i * 45, 0.06), type: 'triangle', gain: 0.07 + i * 0.006, d: 0.05 }); // prettier-ignore
    k.puff(0, { f: line(0, 1300, 1, 3400), q: 0.8, gain: 0.22, a: 0.5, hold: 0.4, d: 0.2 });
  },
  /** China on earth, as big as a house (`how`: 1 is for the last time). */
  clink(k: Kit) {
    for (const [f, gain, d] of [[620, 0.2, 0.5], [1490, 0.12, 0.36], [2380, 0.07, 0.24]] as const) k.tone(0, { f: f * (1 + 0.12 * k.how), gain, d }); // prettier-ignore
    k.puff(0, { colour: 'brown', f: 420, q: 0.8, gain: 0.8, d: 0.14 });
  },
  /** Round and round, and something is on its way down. */
  saucer(k: Kit) {
    for (let i = 0; i < 9; i++) {
      const f = 420 + 260 * Math.sin((i / 8) * Math.PI);
      k.tone(i * 0.28, { f: line(0, f, 0.14, f * 1.35, 0.27, f), gain: 0.11, a: 0.06, hold: 0.1, d: 0.12 });
    }
  },
  clatter(k: Kit) {
    for (let i = 0; i < 9; i++) {
      const at = 0.36 * (1 - 0.72 ** i);
      k.tone(at, { f: k.about(1750, 0.05), type: 'triangle', gain: 0.24 * 0.84 ** i, d: 0.1 });
      k.tone(at, { f: k.about(790, 0.04), gain: 0.2 * 0.84 ** i, d: 0.14 });
    }
  },
  /** Toot. */
  toot(k: Kit) {
    for (const [at, long] of [
      [0, 0.13],
      [0.24, 0.42],
    ] as const) {
      // prettier-ignore
      for (const [f, gain] of [[523, 0.1], [659, 0.07], [1046, 0.025]] as const) k.tone(at, { f: line(0, f * 0.94, 0.05, f), gain, a: 0.03, hold: long, d: 0.09 }); // prettier-ignore
      k.puff(at, { f: 2100, q: 0.9, gain: 0.08, a: 0.03, hold: long, d: 0.1 });
    }
  },
  /** The lid, by one side or by both. */
  lid(k: Kit) {
    for (let i = 0; i < 4; i++) k.tone(i * 0.07, { f: 560 + i * 120 * (0.4 + k.how), type: 'triangle', gain: 0.2, d: 0.07 }); // prettier-ignore
    k.puff(0, { f: 1500, q: 3, gain: 0.25, d: 0.06 });
  },
  /** Four of them, at once. */
  moles(k: Kit) {
    for (let i = 0; i < 9; i++) {
      const f = k.about(980, 0.35);
      k.tone(i * 0.085, { f: line(0, f, 0.04, f * 1.4, 0.08, f * 0.9), type: 'triangle', gain: 0.15, a: 0.01, d: 0.06 }); // prettier-ignore
    }
    for (let i = 0; i < 6; i++) k.puff(0.15 + k.r() * 0.7, { colour: 'pink', f: 900 + k.r() * 1200, q: 1.2, gain: 0.3, a: 0.01, d: 0.09 }); // prettier-ignore
  },
  /** Tea, into a cup. */
  pour(k: Kit) {
    k.puff(0, { colour: 'pink', f: 1100, q: 0.7, gain: 0.28, a: 0.2, hold: 2, d: 0.4 });
    for (let i = 0; i < 30; i++) {
      const f = k.about(430 + i * 15, 0.25);
      k.tone(0.2 + i * 0.075 * k.about(1, 0.2), {
        f: line(0, f, 0.04, f * 1.6),
        gain: 0.13,
        a: 0.004,
        d: 0.05,
      });
    }
  },
  /** Somebody very big has been waiting for this; and a good long breath after it. */
  slurp(k: Kit) {
    for (let i = 0; i < 26; i++) {
      const f = 260 + i * 30;
      k.puff(i * 0.045, { colour: 'pink', f: k.about(f * 3, 0.15), q: 3, gain: 0.24, a: 0.008, d: 0.05 });
      k.tone(i * 0.045, { f: line(0, f, 0.03, f * 1.5), type: 'sawtooth', gain: 0.07, d: 0.04, lp: 1700 });
    }
    k.tone(1.7, { f: line(0, 235, 0.2, 262, 1.1, 175), type: 'sawtooth', gain: 0.16, a: 0.12, hold: 0.55, d: 0.6, lp: 1050 }); // prettier-ignore
    k.puff(1.7, {
      colour: 'pink',
      f: line(0, 1100, 1.2, 700),
      q: 0.9,
      gain: 0.3,
      a: 0.15,
      hold: 0.5,
      d: 0.6,
    });
  },
  moo(k: Kit) {
    k.tone(0, { f: line(0, 215, 0.18, 265, 0.8, 205), type: 'sawtooth', gain: 0.13, a: 0.08, hold: 0.5, d: 0.25, lp: 950 }); // prettier-ignore
    k.tone(0, { f: line(0, 430, 0.18, 530, 0.8, 410), gain: 0.04, a: 0.08, hold: 0.5, d: 0.25 });
  },
  /** In. */
  plunge(k: Kit) {
    k.puff(0, { colour: 'pink', f: line(0, 700, 0.2, 1900), q: 0.7, gain: 0.9, a: 0.02, d: 0.35 });
    for (let i = 0; i < 6; i++) {
      const f = k.about(520, 0.3);
      k.tone(0.12 + i * 0.07, { f: line(0, f, 0.05, f * 1.7), gain: 0.2, d: 0.06 });
    }
  },
} satisfies Record<string, (k: Kit) => void>;

let nth = 0;
/** `after` so many seconds; `how`: 0 to 1; `gain`: 1 is the player's own. */
export function potSound(
  bus: Bus | null,
  name: keyof typeof POT_SOUNDS,
  o: { how?: number; after?: number; gain?: number } = {},
): void {
  if (!bus) return;
  const out = bus.ctx.createGain();
  out.gain.value = 0.6 * (o.gain ?? 1);
  out.connect(bus.out);
  const at = bus.ctx.currentTime + 0.01 + (o.after ?? 0);
  const k = new Kit(bus.ctx, out, at, Math.random, 1, o.how ?? 0, nth++);
  POT_SOUNDS[name](k);
  setTimeout(() => out.disconnect(), (k.end - bus.ctx.currentTime) * 1000 + 250);
}

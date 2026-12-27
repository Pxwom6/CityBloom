import { Kit, line } from '../../audio/streetKit';
import type { Bus } from '../sound';

/** The High Street's own noises (docs/plans/high-street.md). */
export const HIGH_SOUNDS = {
  /** Into the fountain. */
  splash(k: Kit) {
    k.puff(0, { colour: 'white', f: line(0, 900, 0.18, 2600), q: 0.5, gain: 0.7, a: 0.01, d: 0.4 });
    k.puff(0.05, { colour: 'pink', f: line(0, 500, 0.2, 260), q: 0.7, gain: 0.7, d: 0.3 });
    for (let i = 0; i < 9; i++) {
      const f = 700 + k.r() * 900;
      k.tone(0.16 + k.r() * 0.55, { f: line(0, f, 0.04, f * 1.7), gain: 0.09, d: 0.05 });
    }
  },
  /** Some of it over somebody. */
  kick(k: Kit) {
    k.puff(0, { colour: 'white', f: line(0, 1500, 0.12, 3200), q: 0.7, gain: 0.5, a: 0.02, d: 0.16 });
    for (let i = 0; i < 4; i++)
      k.tone(0.1 + k.r() * 0.2, { f: line(0, 900, 0.04, 1500), gain: 0.08, d: 0.05 });
  },
  /** A lantern comes on overhead. */
  lamp(k: Kit) {
    k.bell(0, 523, 0.2, 1.1);
    k.puff(0, { f: 3400, q: 1.5, gain: 0.08, a: 0.02, d: 0.06 });
  },
  /** Here you are! */
  served(k: Kit) {
    k.tone(0, { f: 190, type: 'triangle', gain: 0.35, d: 0.07 });
    k.bell(0.09, 1568, 0.18, 0.7);
  },
  munch(k: Kit) {
    for (let i = 0; i < 3; i++)
      k.puff(i * 0.13, {
        colour: 'pink',
        f: k.about(750 + i * 90, 0.15),
        q: 1.4,
        gain: 0.5,
        a: 0.01,
        d: 0.06,
      });
  },
  burp(k: Kit) {
    k.sing(0, { f: line(0, 130, 0.2, 105, 0.42, 88), say: [[0, 'o'], [0.3, 'u']], gain: 0.5, hold: 0.25, d: 0.16, mouth: 0.8, rough: [34, 0.7] }); // prettier-ignore
  },
  /** Money in the tin. */
  till(k: Kit) {
    k.puff(0, { f: 3600, q: 3, gain: 0.25, d: 0.03 });
    k.bell(0.05, 1319, 0.2, 0.35);
    k.bell(0.13, 1760, 0.22, 0.6);
  },
  /** That isn't what they asked for. */
  nope(k: Kit) {
    k.sing(0, { f: line(0, 260, 0.16, 215), say: 'e', gain: 0.4, hold: 0.06, d: 0.1 });
    k.sing(0.24, { f: line(0, 215, 0.2, 170), say: 'o', gain: 0.4, hold: 0.1, d: 0.12 });
  },
  /** Somebody comes up to the counter. */
  hello(k: Kit) {
    const f = k.about(250, 0.3);
    k.sing(0, { f: line(0, f, 0.1, f * 1.3), say: k.one(['a', 'e', 'o'] as const), gain: 0.32, hold: 0.04, d: 0.09, mouth: k.about(1, 0.2) }); // prettier-ignore
  },
  /** The clock strikes. */
  bong(k: Kit) {
    k.bell(0, 196, 0.5, 2.6);
    k.tone(0, { f: line(0, 150, 0.1, 98), type: 'triangle', gain: 0.3, d: 0.3 });
  },
  creak(k: Kit) {
    for (let i = 0; i < 7; i++) k.tone(i * 0.055 * k.about(1, 0.2), { f: k.about(300 + i * 22, 0.06), type: 'sawtooth', gain: 0.1, d: 0.04, lp: 1500 }); // prettier-ignore
  },
  // --- what comes out of it at noon
  goose(k: Kit) {
    for (const at of [0, 0.34, 0.52])
      k.sing(at, { f: line(0, 330, 0.06, 440, 0.2, 340), say: 'a', gain: 0.5, a: 0.01, hold: 0.08, d: 0.08, mouth: 1.25, rough: [62, 0.6] }); // prettier-ignore
  },
  cow(k: Kit) {
    k.sing(0, { f: line(0, 118, 0.3, 150, 1.2, 108), say: [[0, 'u'], [0.35, 'o'], [1, 'u']], gain: 0.55, a: 0.09, hold: 0.8, d: 0.3, mouth: 0.6 }); // prettier-ignore
    k.bell(1.25, 880, 0.1, 0.5);
  },
  /** Somebody sings in the bath, and not badly. */
  bath(k: Kit) {
    const up = [262, 330, 392, 523, 494, 392];
    up.forEach((f, i) => k.sing(i * 0.24, { f, say: i % 2 ? 'a' : 'o', gain: 0.42, a: 0.03, hold: 0.14, d: 0.08, vib: [6.5, 0.025] })); // prettier-ignore
    for (let i = 0; i < 6; i++) k.tone(0.2 + k.r() * 1.2, { f: line(0, 500 + k.r() * 400, 0.05, 1100), gain: 0.07, d: 0.05 }); // prettier-ignore
  },
  washer(k: Kit) {
    for (let i = 0; i < 12; i++) k.puff(i * 0.11, { colour: 'brown', f: 420 + (i % 3) * 60, q: 1.2, gain: 0.6, d: 0.08 }); // prettier-ignore
    k.tone(0, { f: line(0, 160, 1.3, 330), type: 'sawtooth', gain: 0.1, a: 0.2, hold: 1, d: 0.2, lp: 900 });
  },
  snowman(k: Kit) {
    k.sing(0, { f: line(0, 300, 0.3, 360, 0.7, 240), say: [[0, 'u'], [0.4, 'i']], gain: 0.35, hold: 0.5, d: 0.2, vib: [11, 0.05] }); // prettier-ignore
    for (const at of [0.8, 1.05, 1.4]) k.tone(at, { f: line(0, 1100, 0.05, 1700), gain: 0.14, d: 0.06 });
  },
  // --- the band
  ting(k: Kit) {
    k.bell(0, 2637, 0.16, 0.9);
  },
  drum(k: Kit) {
    // (The skin of it, and the stick: a phone plays next to nothing of the drum below them.)
    k.tone(0, { f: line(0, 190, 0.07, 92), gain: 0.4, d: 0.16 });
    k.tone(0, { f: line(0, 620, 0.05, 400), type: 'triangle', gain: 0.3, d: 0.09 });
    k.puff(0, { colour: 'pink', f: 1500, q: 0.7, gain: 0.8, d: 0.06 });
  },
  /** Off the beat: one hits one's own thumb. */
  clonk(k: Kit) {
    k.tone(0, { f: line(0, 420, 0.05, 260), type: 'triangle', gain: 0.35, d: 0.07 });
    k.puff(0, { f: 1200, q: 2, gain: 0.25, d: 0.03 });
  },
  clap(k: Kit) {
    for (let i = 0; i < 22; i++)
      k.puff(k.r() * 1.3, { f: 1300 + k.r() * 1100, q: 1.3, gain: 0.16, d: 0.025 });
  },
  coin(k: Kit) {
    k.bell(0, 2093, 0.14, 0.25);
    k.bell(0.08, 2794, 0.1, 0.3);
  },
} satisfies Record<string, (k: Kit) => void>;
export type HighSoundName = keyof typeof HIGH_SOUNDS;

/** Brought to where the street's own noises lie (−25 to −36 dB as an ear weighs them, `streetCheck.ts`), as measured. */
export const HIGH_TRIM: Partial<Record<HighSoundName, number>> = {
  ...{ clap: 7, munch: 3, creak: 2.6, hello: 2, kick: 1.7, goose: 1.5 },
  ...{ lamp: 0.7, bath: 0.75, snowman: 0.75, bong: 0.6, till: 0.6, ting: 0.5 },
};

let nth = 0;
/** `after` so many seconds; `how`: 0 to 1; `gain`: 1 is right beside the player; `pitch`: 2 is an octave up. */
export function highSound(
  bus: Bus | null,
  name: HighSoundName,
  o: { how?: number; after?: number; gain?: number; pitch?: number } = {},
): void {
  play(bus, (k) => HIGH_SOUNDS[name](k), o, HIGH_TRIM[name]);
}

/** Anything a kit can play, as those are. */
export function play(
  bus: Bus | null,
  what: (k: Kit) => void,
  o: { how?: number; after?: number; gain?: number; pitch?: number } = {},
  trim = 1,
): void {
  const { gain = 1 } = o;
  if (!bus || gain < 0.02) return;
  const out = bus.ctx.createGain();
  out.gain.value = 0.6 * gain * trim;
  out.connect(bus.out);
  const at = bus.ctx.currentTime + 0.01 + (o.after ?? 0);
  const k = new Kit(bus.ctx, out, at, Math.random, o.pitch ?? 1, o.how ?? 0, nth++);
  what(k);
  setTimeout(() => out.disconnect(), (k.end - bus.ctx.currentTime) * 1000 + 250);
}

/** How loud something is so far off (m): as good as nothing beyond `far`. */
export const loud = (away: number, far = 45): number => {
  const t = Math.max(0, 1 - away / far);
  return t * t;
};

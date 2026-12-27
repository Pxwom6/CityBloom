import { Kit, line } from '../../audio/streetKit';
import type { Bus } from '../sound';

/** The ship's own noises (docs/plans/the-dig.md): old rope, old wood, and something that lets go at last. */
export const SHIP_SOUNDS = {
  /** A rope takes the strain: higher the more there is on it (`how`). */
  haul(k: Kit) {
    const f = k.about(150 + 130 * k.how, 0.08);
    for (let i = 0; i < 5; i++) {
      const at = i * 0.045 * k.about(1, 0.25);
      k.tone(at, { f: line(0, f * (1 + i * 0.05), 0.03, f * 0.7), type: 'triangle', gain: 0.16, d: 0.04 });
      k.puff(at, { f: 1300 + 900 * k.how, q: 5, gain: 0.12, d: 0.02 });
    }
  },
  /** It hangs on, and then it doesn't. */
  plop(k: Kit) {
    k.puff(0, { colour: 'pink', f: line(0, 320, 0.09, 900), q: 1.4, gain: 0.5, a: 0.03, d: 0.08 });
    k.tone(0.09, { f: line(0, 190, 0.07, 620), gain: 0.55, a: 0.004, d: 0.1 });
    k.tone(0.12, { f: line(0, 1150, 0.05, 1700), gain: 0.1, d: 0.05 });
  },
  /** All of her, on her way up. */
  groan(k: Kit) {
    for (let i = 0; i < 9; i++) {
      const at = i * 0.1 * k.about(1, 0.15);
      const f = 78 + i * 9;
      k.tone(at, { f: line(0, f, 0.09, f * 1.25), type: 'sawtooth', gain: 0.13, d: 0.12, lp: 700 });
      k.puff(at, { colour: 'brown', f: 260 + i * 40, q: 1, gain: 0.3, d: 0.1 });
    }
  },
  cork(k: Kit) {
    k.tone(0, { f: line(0, 95, 0.16, 330), gain: 0.8, a: 0.005, d: 0.24 });
    k.puff(0, { colour: 'pink', f: line(0, 500, 0.3, 1600), q: 0.6, gain: 0.7, a: 0.01, d: 0.45 });
    for (let i = 0; i < 12; i++) k.puff(0.25 + k.r() * 0.9, { colour: 'brown', f: 300 + k.r() * 500, q: 1, gain: 0.25, d: 0.05 }); // prettier-ignore
  },
  /** One more length of mast (`how`: how far up). */
  mast(k: Kit) {
    const f = 240 * (1 + k.how * 0.9);
    k.tone(0, { f: line(0, f * 0.7, 0.1, f * 1.5), type: 'triangle', gain: 0.4, d: 0.14 });
    k.tone(0.13, { f: f * 2, gain: 0.35, d: 0.5, vib: [17, 0.06] });
    k.puff(0.13, { f: 2100, q: 2, gain: 0.25, d: 0.03 });
  },
  sail(k: Kit) {
    k.puff(0, { colour: 'pink', f: line(0, 1300, 0.12, 380), q: 0.7, gain: 0.8, a: 0.04, d: 0.16 });
    k.tone(0.14, { f: line(0, 170, 0.08, 90), gain: 0.5, d: 0.12 });
  },
  /** One sock. */
  bang(k: Kit) {
    k.tone(0, { f: line(0, 210, 0.12, 70), gain: 0.8, d: 0.18 });
    k.puff(0, { colour: 'pink', f: line(0, 900, 0.15, 300), q: 0.6, gain: 0.7, d: 0.2 });
    k.tone(0.05, { f: line(0, 500, 0.75, 1250, 1.05, 640), gain: 0.09, a: 0.05, hold: 0.7, d: 0.3 });
  },
  /** It has got there. */
  flump(k: Kit) {
    k.puff(0, { colour: 'pink', f: line(0, 700, 0.08, 350), q: 0.8, gain: 0.7, a: 0.006, d: 0.09 });
    k.tone(0, { f: line(0, 260, 0.06, 150), gain: 0.35, d: 0.08 });
  },
  wheel(k: Kit) {
    for (let i = 0; i < 9; i++) k.tone(i * (0.09 + i * 0.012), { f: 520 - i * 14, type: 'triangle', gain: 0.16, d: 0.03 }); // prettier-ignore
  },
} satisfies Record<string, (k: Kit) => void>;

let nth = 0;
/** `after` so many seconds; `how`: 0 to 1; `gain`: 1 is the player's own. */
export function shipSound(
  bus: Bus | null,
  name: keyof typeof SHIP_SOUNDS,
  o: { how?: number; after?: number; gain?: number } = {},
): void {
  if (!bus) return;
  const out = bus.ctx.createGain();
  out.gain.value = 0.6 * (o.gain ?? 1);
  out.connect(bus.out);
  const at = bus.ctx.currentTime + 0.01 + (o.after ?? 0);
  const k = new Kit(bus.ctx, out, at, Math.random, 1, o.how ?? 0, nth++);
  SHIP_SOUNDS[name](k);
  setTimeout(() => out.disconnect(), (k.end - bus.ctx.currentTime) * 1000 + 250);
}

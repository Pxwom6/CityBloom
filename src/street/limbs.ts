/** How somebody holds themselves this frame. */
export interface Stance {
  /** Metres walked (their legs go by it) and how fast they go (m/s). */
  gone: number;
  speed: number;
  /** Up in the air, or sitting. */
  air?: boolean;
  sit?: boolean;
  /** Sitting, how far forward their legs go (radians). */
  legs?: number;
  /** Seconds into a wave, or less than nothing. */
  wave: number;
  /** Seconds of the page's clock, for standing about (0: stand like a post). */
  time: number;
  /** Less motion was asked for: nothing they wear moves by itself. */
  still?: boolean;
}

export interface Limbs {
  armL: number;
  armR: number;
  /** The right arm held out to the side as it waves. */
  out: number;
  legL: number;
  legR: number;
  bob: number;
  lean: number;
}

const STRIDE = 1.55;
export const WAVE = 1.5;

/** Where the limbs are: swings from the hip and the shoulder (radians, forward positive), a bob and a lean. */
export function limbs(s: Stance, out: Limbs): Limbs {
  const run = Math.min(1, s.speed / 5.6);
  const go = Math.min(1, s.speed / 1.2);
  const step = (s.gone / (STRIDE * (0.8 + 0.5 * run))) * Math.PI;
  const swing = Math.sin(step) * go;
  out.legL = swing * (0.5 + 0.45 * run);
  out.legR = -out.legL;
  out.armL = -swing * (0.45 + 0.6 * run);
  out.armR = swing * (0.45 + 0.6 * run);
  out.out = 0;
  out.bob = Math.abs(Math.cos(step)) * go * (0.025 + 0.05 * run);
  out.lean = run * 0.16;
  if (go < 0.05 && s.time) {
    out.bob = Math.sin(s.time * 1.9) * 0.006;
    out.armL = out.armR = Math.sin(s.time * 1.3) * 0.04;
  }
  if (s.air) {
    [out.legL, out.legR, out.armL, out.armR] = [0.65, -0.45, -1.1, 1.15];
    out.lean = 0.1;
  }
  if (s.sit) {
    const legs = s.legs ?? 1.5;
    [out.legL, out.legR, out.armL, out.armR] = [legs, legs, 1.05, 1.05];
    out.lean = out.bob = 0;
  }
  if (s.wave >= 0 && s.wave < WAVE) {
    const up = Math.min(1, s.wave / 0.18, (WAVE - s.wave) / 0.2);
    out.armR = out.armR * (1 - up) + 2.75 * up;
    out.out = (0.25 + 0.4 * Math.sin(s.wave * 13)) * up;
  }
  return out;
}

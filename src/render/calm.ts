import { prefersReducedMotion } from '../client/settings';

/**
 * How much the picture may shake and flash (the polish update): the one place that says, asked by
 * the disasters, the weather and the atom bomb alike.
 *
 * Flashes are soft when the player ticked "Soften flashes" (it starts ticked where the system asks
 * for less motion). The view shakes only if neither that setting nor the system asks for less, and
 * never while the city's clock stands still: a paused game holds its picture still.
 */
export class Calm {
  /** The "Soften flashes" setting. */
  reduceFlashes = false;
  /** Has the city's clock moved since the last frame? (Not while the game is paused.) */
  moving = true;
  private tick = NaN;

  constructor(private readonly lessMotion: () => boolean = prefersReducedMotion) {}

  /** Once a frame, before anything asks: the display clock now. */
  frame(displayTick: number): void {
    this.moving = displayTick !== this.tick;
    this.tick = displayTick;
  }

  /** Lightning and the bomb glow gently instead of flashing. */
  get soft(): boolean {
    return this.reduceFlashes;
  }

  /** The player asked for less movement: wheels, sails and flags stand still too. */
  get rest(): boolean {
    return this.lessMotion();
  }

  /** The view may not shake now. */
  get still(): boolean {
    return !this.moving || this.reduceFlashes || this.lessMotion();
  }
}

/** What the "Soften flashes" setting does, for its line in Settings. */
export const SOFTEN_FLASHES_HINT =
  'Lightning, fireworks and the atom bomb glow gently in place of a flash, and the screen doesn’t shake';

/** A lightning strike's light (s of real time): the flicker's fade, and the soft one's rise, fade and peak. */
export const LIGHTNING = { fade: 0.11, softPeak: 0.3, softRise: 0.12, softFade: 0.6 };

/**
 * How bright a lightning strike is `t` seconds after it began, 0 to 1: a double flicker for `lasts`
 * seconds and a quick fade, or with flashes softened one slow glow that never flickers. By time, not by
 * the frame, so it lasts as long at 30 frames a second as at 120.
 */
export function strikeFlash(t: number, lasts: number, storm: number, soft: boolean): number {
  if (t < 0) return 0;
  if (soft) {
    const ease = (k: number) => k * k * (3 - 2 * k);
    const { softPeak, softRise, softFade } = LIGHTNING;
    if (t < softRise) return softPeak * storm * ease(t / softRise);
    return softPeak * storm * (1 - ease(Math.min(1, (t - softRise) / softFade)));
  }
  if (t < lasts) return (Math.sin((lasts - t) * 90) > -0.3 ? 1 : 0.4) * storm;
  return storm * Math.max(0, 1 - (t - lasts) / LIGHTNING.fade);
}

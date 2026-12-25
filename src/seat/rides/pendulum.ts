/**
 * A basket that hangs from a bar and swings: pushed by whoever leans in it, and by the bar when that sets off or stops.
 * Leaning in time with it makes it swing further, up to a point; nobody can turn it over. Pure: every page reckons its own,
 * from the same leaning, so two friends see their pot swing much alike without a word sent about it.
 */

/** What pulls it back over how long it is (1/s²: it goes to and fro in about two and a half seconds), and what slows it (1/s). */
const PULL = 6.5;
const SLOWS = 0.16;
/** Leaning moves where it would hang still by this much (radians), */
export const LEANS = 0.085;
/** … and near this far out (radians) the air gets thick. */
export const FAR_OUT = 0.4;
const STEP = 1 / 120;

export class Pendulum {
  /** How far out it is (radians, the right-hand way about the bar), and how fast it goes (radians a second). */
  out = 0;
  goes = 0;

  /**
   * `lean`: which way they lean, and how much of them (-1 to 1 each, added up; + is the bar's own +x). `ax`, `ay`: how
   * the bar itself is hurried along (m/s²), over the length it hangs (1.5 m). `held`: somebody on the ground has a
   * hand on it, while people get on and off.
   */
  step(dt: number, lean: number, ax = 0, ay = 0, held = false): void {
    for (let left = Math.min(dt, 0.25); left > 0; left -= STEP) {
      const h = Math.min(STEP, left);
      const { out } = this;
      // (Whoever leans to one side brings the pot's middle there: it hangs a little to the other.)
      const at = out + lean * LEANS;
      const thick = (held ? 4 : SLOWS) + 8 * (Math.abs(out) / FAR_OUT) ** 8;
      const push = -(PULL + ay / 1.5) * Math.sin(at) - (ax / 1.5) * Math.cos(out) - thick * this.goes;
      this.goes += push * h;
      this.out += this.goes * h;
    }
  }
}

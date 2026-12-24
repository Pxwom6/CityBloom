import { DMath } from '../sim/dmath';

/**
 * The maths the buildings are made with. A kit building is made on the player's device from its recipe and has to
 * come out as the build's own, to the last bit, in every browser: engines disagree in the last place of `Math.hypot`,
 * `Math.sin` and the rest (tried in Chromium and WebKit: a model in two came out different), so none of them is
 * used in the kit or the conversion (ESLint keeps it so).
 */

export const { sin, cos, atan2 } = DMath;
export const tan = (x: number): number => sin(x) / cos(x);
export const asin = (x: number): number => DMath.atan2(x, Math.sqrt(1 - x * x));

/** The length of (x, y) or (x, y, z), reckoned as V8's `Math.hypot` does: the models of before keep every bit. */
export function hypot(x: number, y: number, z?: number): number {
  const [a, b, c] = [Math.abs(x), Math.abs(y), z === undefined ? 0 : Math.abs(z)];
  const max = Math.max(a, b, c);
  if (max === 0) return 0;
  // Scaled to the largest, then added up with what each addition rounds off carried to the next.
  let n = a / max;
  let sum = n * n;
  n = b / max;
  let term = n * n;
  let next = sum + term;
  const lost = next - sum - term;
  sum = next;
  if (z !== undefined) {
    n = c / max;
    term = n * n - lost;
    next = sum + term;
    sum = next;
  }
  return Math.sqrt(sum) * max;
}

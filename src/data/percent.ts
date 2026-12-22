/**
 * How the game writes a percentage, everywhere: the number and the sign with nothing between them, as
 * in "69%". A share runs from 0 to 1; `digits` keeps decimals ("3.5%") where a whole number would
 * hide the difference.
 */
export function percent(share: number, digits = 0): string {
  return percentPoints(share * 100, digits);
}

/** The same for a number that is already in hundredths (69 for "69%"). */
export function percentPoints(points: number, digits = 0): string {
  return `${digits ? points.toFixed(digits) : Math.round(points)}%`;
}

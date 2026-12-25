/** How high the town stands within `r` metres of a place (m above the sea). */
export type Highest = (x: number, z: number, r: number) => number;

/** To either side of the way one would like to look (radians), the least turned first; last of all from behind. */
const TURNS = [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, Math.PI, Math.PI - 0.6, Math.PI + 0.6];
/** How far towards the camera the houses are looked at (m), and in what steps. */
const [FAR, STEP] = [210, 12];

/**
 * The way to look at some places so that no tall building stands in between: `yaw` if that is open, else as little
 * turned from it as helps. `pitch` is how steeply the camera looks down.
 */
export function openYaw(
  highest: Highest,
  places: readonly { x: number; y: number; z: number }[],
  yaw: number,
  pitch: number,
): number {
  const slope = Math.tan(pitch);
  let [best, least] = [yaw, Infinity];
  for (const turn of TURNS) {
    const [dx, dz] = [Math.sin(yaw + turn), Math.cos(yaw + turn)];
    let hidden = 0;
    for (const p of places)
      for (let m = STEP; m <= FAR; m += STEP)
        if (highest(p.x + dx * m, p.z + dz * m, 5) > p.y + 3 + m * slope) {
          hidden++;
          break;
        }
    // (To be turned right round is worth it only for most of the view.)
    const cost = hidden / places.length + Math.abs(turn) * 0.12;
    if (cost < least - 1e-6) [best, least] = [yaw + turn, cost];
  }
  return best;
}

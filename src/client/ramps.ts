import { Color } from 'three';

/**
 * The data maps' colours: one list per ramp, which the map, the tint on the roads and the legend all
 * read. Every ramp reads without telling red from green (about one man in twelve can't): it runs
 * steadily from light to dark, or from red through grey to blue (`tests/ramps.test.ts` looks at each
 * as someone red-green colour-blind sees it).
 */
export type Ramp = 'diverging' | 'sequential' | 'traffic' | 'hazard';

export const RAMP_STOPS: Record<Ramp, readonly string[]> = {
  /** Amounts: a little (pale blue) to a lot (navy). */
  sequential: ['#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#256abf', '#184f95', '#0d366b'],
  /** Bad (red) to good (blue). */
  diverging: ['#e34948', '#f0efec', '#2a78d6'],
  /** Congestion: flowing (pale blue, clear of the ground's grey-green), busy, full, jammed, gridlock (dark red). */
  traffic: ['#a6d8f2', '#d2b242', '#d37427', '#ac3524', '#6a1120'],
  /** Fallout (M40): a haze in the air, amber on open ground, red where the ground is closed, dark at the core. */
  hazard: ['#fff0a8', '#ffd24a', '#f08a24', '#d12a1f', '#5a0f2e'],
};

const stops = Object.fromEntries(
  Object.entries(RAMP_STOPS).map(([k, list]) => [k, list.map((h) => new Color(h))]),
) as Record<Ramp, Color[]>;

/** The colour at `v` (0–1) along a ramp. */
export function rampColor(ramp: Ramp, v: number, out = new Color()): Color {
  const list = stops[ramp];
  const f = Math.max(0, Math.min(1, v)) * (list.length - 1);
  const i = Math.min(list.length - 2, Math.floor(f));
  return out.copy(list[i]!).lerp(list[i + 1]!, f - i);
}

/** The ramp as a CSS gradient for the legend, sampled between the stops so it blends as the map does. */
export function rampGradient(ramp: Ramp): string {
  const n = (RAMP_STOPS[ramp].length - 1) * 4;
  const at = Array.from({ length: n + 1 }, (_, i) => `#${rampColor(ramp, i / n).getHexString()}`);
  return `linear-gradient(90deg, ${at.join(', ')})`;
}

/** A mark drawn over a tinted road (the one-way chevrons): white on the dark colours, ink on the pale. */
export function markOver(tint: Color): '#ffffff' | '#24303c' {
  return 0.2126 * tint.r + 0.7152 * tint.g + 0.0722 * tint.b > 0.3 ? '#24303c' : '#ffffff';
}

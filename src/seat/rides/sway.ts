/**
 * The way of the swing ship (docs/plans/theme-park.md, "The other rides, sat in"): to and fro, a bit higher every time,
 * until whoever sits at an end is as high as the axle it hangs from; there a few times over; and slower and lower again.
 * Everybody on it works out where it is from when it set out, so this is all there is to know. Pure.
 */
const TAU = Math.PI * 2;
const G = 9.81;

/** To and fro once (s): as something swings that hangs seven metres down. */
export const BEAT = 5.4;
/** How far out it goes (radians); and seconds in which it gets there, stays there, and is stopped again. */
export const MOST = 0.98;
const GROWS = BEAT * 4.5;
const STAYS = BEAT * 3;
const STOPS = BEAT * 2;
const RESTS = 0.7;

export const SWAY = { seconds: GROWS + STAYS + STOPS + RESTS } as const;

const smooth = (u: number) => u * u * (3 - 2 * u);

/** How far out it would go just now (radians). */
export function wideAt(t: number): number {
  if (t <= 0 || t >= SWAY.seconds - RESTS) return 0;
  // (Off gently; then by as much more each time.)
  if (t < GROWS) return MOST * smooth(t / GROWS) ** 0.8;
  if (t < GROWS + STAYS) return MOST;
  return MOST * (1 - smooth((t - GROWS - STAYS) / STOPS));
}

/** How far round it is (radians, the right-hand way about its axle: the end at +x goes up first). */
export const swayAt = (t: number): number => wideAt(t) * Math.sin((TAU * t) / BEAT);

/** How fast it goes round (radians a second). */
export const goesAt = (t: number, h = 0.01): number => (swayAt(t + h) - swayAt(t - h)) / (2 * h);

/**
 * How heavy somebody feels who sits `far` from the axle, `off` round from the middle of the boat (radians): 1 as ever,
 * nothing where they hang still at an end of it, more through the middle.
 */
export function weightAt(t: number, far: number, off: number): number {
  return Math.cos(swayAt(t) + off) + (goesAt(t) ** 2 * far) / G;
}

/** Every time an end is up (s), and which: 1 the one at +x, −1 the other. Those that are worth a shout. */
export const HIGHS: readonly { t: number; end: 1 | -1 }[] = Array.from(
  { length: Math.floor((SWAY.seconds / BEAT) * 2) },
  (_, i) => ({ t: (i + 0.5) * (BEAT / 2), end: (i % 2 ? -1 : 1) as 1 | -1 }),
).filter(({ t }) => wideAt(t) > 0.5);

/** The best of them for a picture: as high as it goes, for the first time. */
export const photoOf = (end: 1 | -1): number =>
  HIGHS.filter((h) => h.end === end && wideAt(h.t) >= MOST)[0]!.t;

/**
 * How many frames a second to draw (M49), kept pure so tests can pin it: the player's cap, 30 with
 * the battery saver, fewer while nothing on screen moves, and next to none while a video is made.
 */

/** Frames a second while the scene is still: normally, and with the battery saver. */
export const STILL_FPS = { normal: 10, saver: 5 };
/** The battery saver's ceiling. */
export const SAVER_FPS = 30;
/**
 * While a timelapse video is made (M45): each of its pictures waits its turn behind the city's frames on
 * the same graphics chip, so on a slow one a 15 second video took over ten minutes; with the city
 * (dimmed behind the card) held to a frame every two seconds it takes ten seconds.
 */
export const VIDEO_FPS = 0.5;
/** Behind the builder, which covers all of it: enough for the page to go on by itself, and no more. */
export const BEHIND_FPS = 1;
/** A frame within this many ms of due is drawn (the screen's frames come a little early or late). */
export const DUE_SLACK_MS = 4;

/** The most frames a second to draw now; 0 draws every frame the screen offers. */
export function frameCap(o: {
  fpsCap: number;
  batterySaver: boolean;
  still: boolean;
  makingVideo?: boolean;
}): number {
  if (o.makingVideo) return VIDEO_FPS;
  let cap = o.batterySaver ? Math.min(o.fpsCap || SAVER_FPS, SAVER_FPS) : o.fpsCap;
  if (o.still) {
    const still = o.batterySaver ? STILL_FPS.saver : STILL_FPS.normal;
    cap = cap ? Math.min(cap, still) : still;
  }
  return cap;
}

/**
 * Is a frame due at `now`, under `cap`? `turn` is the last drawn frame's place in the schedule
 * (`frameTurn`), not when it was drawn.
 */
export function frameDue(now: number, turn: number, cap: number): boolean {
  return !cap || now - turn >= 1000 / cap - DUE_SLACK_MS;
}

/**
 * The place in the schedule of a frame drawn at `now`, the last one's having been `turn`: a frame's
 * length on from it, however late the screen's own frame came. (Counted from when the last was drawn,
 * only whole numbers of the screen's frames fit between two, and 60 on a 90 Hz screen was 45.) More
 * than a frame behind, the schedule starts again from now.
 */
export function frameTurn(now: number, turn: number, cap: number): number {
  if (!cap) return now;
  const every = 1000 / cap;
  return now - (turn + every) > every ? now : turn + every;
}

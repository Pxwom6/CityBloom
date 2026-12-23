/**
 * The page's frames, one after another for as long as it is open. The next is asked for before this one is drawn: a
 * single frame that threw was the last, and the city stood still on the screen while its clock ran on.
 */
export function runFrames(o: {
  next(f: (now: number) => void): void;
  /** Draw a frame, or answer false: this one is skipped (the frame cap). */
  draw(now: number): boolean;
  /** Whether the latest frame that was drawn, or should have been, went wrong. */
  failed(yes: boolean): void;
}): void {
  const frame = (now: number) => {
    o.next(frame);
    let drew: boolean | null = null;
    // (Not caught: what went wrong is for the problem reports, which listen for it.)
    try {
      drew = o.draw(now);
    } finally {
      if (drew !== false) o.failed(drew === null);
    }
  };
  o.next(frame);
}

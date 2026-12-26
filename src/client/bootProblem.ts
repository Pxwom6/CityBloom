/** Part of the game's own code never came: a line that dropped as the page opened. */
export class NotDownloaded extends Error {
  constructor(what: string) {
    super(`${what} didn’t download`);
    this.name = 'NotDownloaded';
  }
}

/** The browser took the graphics away as often as they were asked for (`src/render/chip.ts`). */
export class GraphicsTaken extends Error {
  constructor() {
    super('The browser keeps taking the graphics away');
    this.name = 'GraphicsTaken';
  }
}

/**
 * Why the game can't start, for the loading screen, which stayed at "Growing the landscape…" for good
 * (December 2026). The screen has a Try again button beside it.
 */
export function bootProblem(err: unknown): string {
  if (err instanceof NotDownloaded)
    return 'Part of the game didn’t arrive. Check your connection, then try again.';
  if (err instanceof GraphicsTaken)
    return 'There isn’t room for the picture just now. Close some other tabs or apps, then try again.';
  if (/webgl/i.test(err instanceof Error ? err.message : String(err)))
    return 'This browser can’t draw 3D, so Citybloom can’t start. Turn on its hardware acceleration, or try another browser.';
  return 'Something went wrong, and Citybloom couldn’t start.';
}

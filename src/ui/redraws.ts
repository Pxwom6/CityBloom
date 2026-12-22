/**
 * How often a panel redraws as the city's news comes in: at most every `ms`, the last of a run never
 * more than `ms` after the one before it. What the player just did is drawn at once.
 */
export class Redraws {
  private last = -Infinity;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private ms: number,
    private draw: () => void,
  ) {}

  ask(atOnce = answersPress()): void {
    const left = this.ms - (performance.now() - this.last);
    if (atOnce || left <= 0) this.now();
    else this.timer ??= setTimeout(() => this.now(), left);
  }

  private now(): void {
    this.stop();
    this.last = performance.now();
    this.draw();
  }

  stop(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }
}

const PRESSES = new Set(['click', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'keydown', 'change']);

/** Is this code running because of a click, a tap or a key (not one held down)? */
export function answersPress(e: Event | undefined = globalThis.window?.event): boolean {
  return !!e && PRESSES.has(e.type) && !(e as KeyboardEvent).repeat;
}

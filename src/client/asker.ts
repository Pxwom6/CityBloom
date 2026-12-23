/** Waits after an answer that didn't come: twice as long each time, up to this (ms). */
const WAIT_MOST = 30_000;

/**
 * A question put to the city again and again while something shows its answer: each `every` ms, or once (null).
 * The next one waits for the last one's answer: a worker held up for a minute (a slow phone, a big save) had a
 * question put to it every second meanwhile, by every panel that was open. One that fails is asked again, less
 * and less often, and `failed` hears how many have in a row.
 */
export class Asker<T> {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private over = false;
  private fails = 0;

  constructor(
    private readonly put: () => Promise<T>,
    private readonly every: number | null,
    private readonly heard: (answer: T) => void,
    private readonly failed: (times: number) => void = () => undefined,
  ) {
    void this.ask();
  }

  private async ask(): Promise<void> {
    this.timer = null;
    const at = performance.now();
    let answer: T;
    try {
      answer = await this.put();
    } catch {
      if (this.over) return;
      const wait = Math.min(WAIT_MOST, Math.max(this.every ?? 0, 1000) * 2 ** this.fails++);
      this.timer = setTimeout(() => void this.ask(), wait);
      this.failed(this.fails);
      return;
    }
    if (this.over) return;
    this.fails = 0;
    if (this.every !== null)
      this.timer = setTimeout(() => void this.ask(), Math.max(0, at + this.every - performance.now()));
    this.heard(answer);
  }

  /** Nobody is looking any more: an answer still on its way is let go. */
  stop(): void {
    this.over = true;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }
}

/** Silence from the worker for this long, with the page on show, and the city has stopped (ms). */
export const SILENT_MS = 20_000;
/** How often it is looked at, and the most of a gap between two looks that counts (a laptop asleep is no silence). */
export const LOOK_MS = 2_000;
const LOOK_MOST = 2_500;
/** The browser gives the graphics back within a second or two of taking them, or not at all (ms). */
export const BLIND_MS = 8_000;

/** What of the game it needs (tests stand one in). */
export interface HealthHost {
  /** Messages heard from the city's worker so far; it speaks at least once a second, whatever the city does. */
  messages(): number;
  /** The city can't be drawn: the browser has taken the graphics away, or drawing goes wrong. */
  blind(): boolean;
  /** The page is on show (a hidden one's timers and workers are the browser's to slow down). */
  visible(): boolean;
  /** Wait for the worker no longer (`SimClient.giveUp`). */
  giveUp(why: Error): void;
  /** The trouble began or ended. */
  changed(): void;
}

/**
 * Whether the city still runs (December 2026). Its simulation lives in a worker, and when that failed at every
 * tick, or the browser stopped it, the page went on as if nothing had happened: the clock stood still with Play
 * lit, panels waited for figures that never came, and saving never ended. Now the page knows, says so and has
 * the way back (`src/ui/Stopped.tsx`).
 *
 * - `stopped`: the worker answers, but time can't go on (it says so itself). It can still be saved.
 * - `silent`: nothing has been heard from it. What was asked of it fails; if it speaks again, all is well.
 * - `blind`: the city goes on, but its picture has gone and hasn't come back (a phone short of memory takes the
 *   graphics from a page; or every frame fails).
 */
export class CityHealth {
  trouble: 'stopped' | 'silent' | 'blind' | null = null;
  private heard = 0;
  private dark = 0;
  private quiet = 0;
  private lookedAt: number | null = null;

  constructor(private readonly host: HealthHost) {}

  /** The worker says that time can't go on, or (null) that it does again. */
  stuck(why: string | null): void {
    this.set(why === null ? null : 'stopped');
  }

  /** The player has chosen a speed, or the city is another one: it gets another try. */
  again(): void {
    if (this.trouble === 'stopped') this.set(null);
  }

  /** Every `LOOK_MS`: has anything been heard since the last look? */
  look(now: number): void {
    const messages = this.host.messages();
    const since = this.lookedAt === null ? 0 : Math.min(LOOK_MOST, now - this.lookedAt);
    this.lookedAt = now;
    this.lookForPicture(since);
    if (messages !== this.heard || !this.host.visible()) {
      this.heard = messages;
      this.quiet = 0;
      if (this.trouble === 'silent' && this.host.visible()) this.set(null);
      return;
    }
    this.quiet += since;
    if (this.quiet < SILENT_MS || this.trouble === 'silent') return;
    this.host.giveUp(new Error('The city isn’t answering'));
    this.set('silent');
  }

  private lookForPicture(since: number): void {
    if (!this.host.blind()) {
      this.dark = 0;
      if (this.trouble === 'blind') this.set(null);
    } else if (this.host.visible()) {
      this.dark += since;
      if (this.dark >= BLIND_MS && !this.trouble) this.set('blind');
    }
  }

  private set(trouble: CityHealth['trouble']): void {
    if (this.trouble === trouble) return;
    this.trouble = trouble;
    this.host.changed();
  }
}

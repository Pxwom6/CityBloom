import type { Speed } from '../sim/time';

/** How often a city that goes on without its page on screen is offered an autosave (ms). */
export const AWAY_SAVE_MS = 30_000;
/** Away for less than this (ms), a glance at another tab, nothing is said about the wait. */
export const AWAY_TELL_MS = 2_000;

/** What of the game it needs (tests stand one in). */
export interface AwayCity {
  /** The speed the player chose. */
  speed(): Speed;
  /** A city only this player is in: no room, region, match or video that has to carry on. */
  playedAlone(): boolean;
  /** Tell the worker how fast to go, leaving the player's chosen speed as it is. */
  run(speed: Speed): void;
  /** Autosave as the page goes, and now and then (`Game.saveOnHide`, `Game.autosave`). */
  saveOnHide(): Promise<boolean>;
  autosave(now: number): Promise<boolean>;
  say(text: string): void;
  /** The page is back after more than a glance away, since `at` (ms since 1970). */
  cameBack?(at: number): void;
}

/**
 * The page goes out of sight (another tab, another app, the lock screen) and comes back (December 2026).
 * A city played alone waits: it went on, and an hour at the fastest speed was five years of fires, raids
 * and debts nobody saw. The speed the player chose stays chosen, and the city takes it up again when the
 * page is back. Whatever others share goes on, as does a video being made; its autosaves, which come with
 * drawn frames, come from a timer meanwhile.
 */
export class PageAway {
  /** The city is waiting for its page. */
  waits = false;
  private since: number | null = null;
  /** The same moment by the calendar, as saves are dated. */
  private at = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(private readonly city: AwayCity) {}

  /** The page is out of sight. */
  get gone(): boolean {
    return this.since !== null;
  }

  /** `opening`: the page was out of sight already when the city opened, so there is nothing to save yet. */
  hide(opening = false, now = performance.now()): void {
    if (this.since === null) {
      this.since = now;
      this.at = Date.now();
      this.timer = setInterval(() => void this.city.autosave(performance.now()), AWAY_SAVE_MS);
      this.rest();
    }
    // A phone may close a hidden page: bring the autosave up to date while there's time.
    if (!opening) void this.city.saveOnHide();
  }

  /**
   * A city played alone waits, from now on if its page is away. Asked again when what had to go on is done: the
   * video was made in a minute, and the city ran on for as long as its player stayed in the other tab. Saved as
   * it stands, as it is when its page goes: nothing offers it an autosave until the page is back.
   */
  wait(): void {
    if (this.rest()) void this.city.saveOnHide();
  }

  /** The city stops for its page, if it may; says whether it did just now. */
  private rest(): boolean {
    if (this.since === null || this.waits || !this.city.playedAlone()) return false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.waits = true;
    this.city.run(0);
    return true;
  }

  show(now = performance.now()): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    const away = this.since === null ? 0 : now - this.since;
    // (The page's own clock stands still while a phone sleeps.)
    if (this.since !== null && Date.now() - this.at >= AWAY_TELL_MS) this.city.cameBack?.(this.at);
    this.since = null;
    if (!this.waits) return;
    this.waits = false;
    // (The game may have stopped by itself meanwhile, or been shared: its speed is the room's then.)
    const speed = this.city.speed();
    if (speed === 0) return;
    this.city.run(speed);
    if (away >= AWAY_TELL_MS && this.city.playedAlone())
      this.city.say('Your city waited while you were away.');
  }
}

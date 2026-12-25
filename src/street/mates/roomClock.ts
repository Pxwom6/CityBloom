/** Later than this isn't the line any more: the room's clock has jumped, or a word was held up on its way (ms). */
const JUMP = 5000;
/** Words so late for so long (ms) weren't held up: it is another room's clock. */
const SURE = 3000;

/** The room's clock, told by the words that come from it, each of them somewhat late. */
export class RoomClock {
  /** The room's time less this page's own. */
  private off = -Infinity;
  /** Since when every word has been far too late; null: they aren't. */
  private late: number | null = null;

  /** A word that said it was `room`, heard at `at` by this page's own clock. */
  hear(room: number, at: number): void {
    const off = room - at;
    // (The quickest word there has been is nearest the truth.)
    if (off > this.off) this.set(off);
    else if (off > this.off - JUMP) this.late = null;
    // (The line stood still for a while, and all that was on it comes at once: the clock is what it was.)
    else if (this.late === null) this.late = at;
    else if (at - this.late > SURE) this.set(off);
  }

  private set(off: number): void {
    this.off = off;
    this.late = null;
  }

  /** What it is there when it is `at` here. */
  at(at: number): number {
    return at + this.off;
  }
}

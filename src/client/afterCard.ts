/**
 * One thing at a time on a phone's small screen: while a card asks something of the player, notices that can wait do. They
 * come once it is answered, the newest two; whatever is older than that is in the list of notices, and nowhere else.
 */
const KEPT = 2;
/** News is news for so long (ms). */
const FRESH = 45_000;

export class AfterCard {
  private held: { say: () => void; at: number }[] = [];

  /** `busy`: is there such a card now? */
  constructor(private readonly busy: () => boolean) {}

  say(urgent: boolean, say: () => void, now = performance.now()): void {
    if (urgent || !this.busy()) return say();
    this.held = [...this.held, { say, at: now }].slice(-KEPT);
  }

  /** Asked every frame: the card is gone, so they are told now. */
  look(now = performance.now()): void {
    if (!this.held.length || this.busy()) return;
    const { held } = this;
    this.held = [];
    for (const h of held) if (now - h.at < FRESH) h.say();
  }
}

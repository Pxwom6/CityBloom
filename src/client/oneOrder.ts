/** How long a button that has sent an order rests after the answer (ms), while what it says changes. */
export const ORDER_REST_MS = 500;

/**
 * One order at a time (polish, December 2026): buttons that spend the city's money and stay on screen
 * while the answer is out (a loan, war bonds, tram track, a roundabout) sent a second order on a double
 * click, which borrowed twice, or took up the track just paid for. While one of them is `busy` they are
 * all off: from the click until a moment after the answer. (`useOneOrder` in `src/ui/hooks.ts`.)
 */
export class OneOrder {
  busy = false;

  constructor(
    /** Something to draw again: `busy` changed. */
    private changed: () => void,
    /** Is this click the second of a double click (`Presses.again`)? */
    private again: () => boolean = () => false,
    private rest = ORDER_REST_MS,
  ) {}

  /** Send an order, unless one is out or was only just answered. False when it wasn't sent. */
  send(order: () => Promise<unknown>): boolean {
    if (this.busy || this.again()) return false;
    this.busy = true;
    this.changed();
    const answered = () =>
      setTimeout(() => {
        this.busy = false;
        this.changed();
      }, this.rest);
    order().then(answered, answered);
    return true;
  }
}

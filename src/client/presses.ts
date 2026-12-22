/**
 * Fast hands (polish, December 2026): telling the second press of a double click from a press the
 * player meant.
 *
 * Many people double-click everything. The first click does what was wanted, and the second lands on
 * whatever is there by then: the map behind a card that has gone, the house behind the one just
 * cleared, a button that has turned into its opposite. So every press is told to `Presses` before
 * anything acts on it, and what would be spoilt by a second one asks.
 *
 * An accident is a press on the same spot as the last, within a double click's time of it. A press
 * anywhere else (two houses cleared one after the other, a road laid click by click) or a moment
 * later is meant, however quick the hand.
 */

/** The longest between the two presses of a double click (ms). */
export const DOUBLE_CLICK_MS = 400;
/** How far apart (px) they may land: a mouse hardly moves, a finger comes down a little off. */
export const DOUBLE_CLICK_SLOP = 6;
export const DOUBLE_TAP_SLOP = 24;
/** A press is acted on (its click) while it is this fresh (ms); after that a click came from elsewhere. */
const FRESH_MS = 1500;

export class Presses {
  private last: { x: number; y: number; at: number } | null = null;
  /** The last press carried on from the one before it, and the first of that run was on the interface. */
  private repeat = false;
  private onUi = false;

  constructor(private now: () => number = () => performance.now()) {}

  /** A press, wherever it landed: `ui` on a panel, a card or a button, else on the map. */
  press(e: { clientX: number; clientY: number; timeStamp: number; pointerType: string }, ui: boolean): void {
    const p = this.last;
    const slop = e.pointerType === 'mouse' ? DOUBLE_CLICK_SLOP : DOUBLE_TAP_SLOP;
    this.repeat =
      !!p && e.timeStamp - p.at <= DOUBLE_CLICK_MS && Math.hypot(e.clientX - p.x, e.clientY - p.y) <= slop;
    if (!this.repeat) this.onUi = ui;
    this.last = { x: e.clientX, y: e.clientY, at: e.timeStamp };
  }

  /** A key was pressed: what follows is no part of a double click. */
  key(): void {
    this.last = null;
    this.repeat = false;
  }

  /**
   * Is what is being done now the second click of a double click (or a later one of a burst)? What a
   * first click brought out isn't put away by it, and an order isn't sent twice.
   */
  again(): boolean {
    return this.repeat && !!this.last && this.now() - this.last.at < FRESH_MS;
  }

  /**
   * Did this press on the map begin on the interface: the second click of a double click on a card, a
   * panel's × or a button that has gone? It is no press on the map.
   */
  fellThrough(): boolean {
    return this.repeat && this.onUi;
  }
}

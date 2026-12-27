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
/** And when a whole building had to be drawn before it was heard. */
const LATE_MS = 6000;

export class Presses {
  private last: { x: number; y: number; at: number } | null = null;
  /** The last press carried on from the one before it. */
  private repeat = false;
  /** Where the run of presses began, if that was on the interface. */
  private began: { x: number; y: number } | null = null;
  /** And when (by the events' clock, the page's own). */
  private beganAt = 0;
  /** The last press was on the map, not on the interface. */
  private onMap = false;

  constructor(private now: () => number = () => performance.now()) {}

  /** A press, wherever it landed: `ui` on a panel, a card or a button, else on the map. */
  press(e: { clientX: number; clientY: number; timeStamp: number; pointerType: string }, ui: boolean): void {
    const p = this.last;
    const slop = e.pointerType === 'mouse' ? DOUBLE_CLICK_SLOP : DOUBLE_TAP_SLOP;
    this.repeat =
      !!p && e.timeStamp - p.at <= DOUBLE_CLICK_MS && Math.hypot(e.clientX - p.x, e.clientY - p.y) <= slop;
    if (!this.repeat) {
      this.began = ui ? { x: e.clientX, y: e.clientY } : null;
      this.beganAt = e.timeStamp;
    }
    this.last = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    this.onMap = !ui;
  }

  /**
   * Is this click (or the mouse button going down that a browser makes of a tap), on the interface, a tap's that was
   * on the map? The browser aims it only once the finger has lifted, at whatever is there by then: tap a street low
   * on an upright phone, and its card opened under the finger and the same tap pressed "One-way south-west" on it.
   * Every press of a button begins on the button. (A key's click counts no presses, and a script's isn't trusted.)
   */
  fellThrough(e: { detail: number; isTrusted: boolean }): boolean {
    return this.onMap && e.isTrusted && e.detail > 0;
  }

  /** A key was pressed: what follows is no part of a double click. */
  key(): void {
    this.forget();
  }

  /**
   * The last press was none (the first of two fingers that pinch, and only that one is told of here; a touch the
   * browser took for a scroll; a click taken back with the other button): what is pressed next is a first press,
   * wherever it lands. A park put down right after a pinch, on the spot where the pinch began, wasn't built.
   */
  forget(): void {
    this.last = null;
    this.repeat = false;
  }

  /**
   * Is what is being done now the second click of a double click (or a later one of a burst)? What a
   * first click brought out isn't put away by it, and an order isn't sent twice. `at`: when the click was
   * made (its `timeStamp`), for what can't be taken back: a page slow to get to it would call it stale.
   */
  again(at = this.now()): boolean {
    return this.repeat && !!this.last && at - this.last.at < FRESH_MS;
  }

  /**
   * As `again`, for a button's own click: it follows a press of its own, however late a busy page hears of it. (A
   * building taken up by a double tap was put down again by its second, once the first had taken long to draw.)
   */
  second(): boolean {
    return this.repeat && !!this.last && this.now() - this.last.at < LATE_MS;
  }

  /**
   * Is this click a double click's, on something that came on show (`shown`) only after its first press? That was
   * for what stood there before. (It may be heard late: what the first brought out can take seconds to draw.)
   */
  notFor(shown: number): boolean {
    return this.second() && shown > this.beganAt;
  }

  /**
   * For a press on the map: where on the interface the double click it belongs to began, or null. If
   * there is only map at that spot now, what was pressed there (a card, a panel's ×) has gone, and this
   * is no press on the map. (If it is still there, this one came down beside it, and was meant.)
   */
  cameThrough(): { x: number; y: number } | null {
    return this.repeat ? this.began : null;
  }
}

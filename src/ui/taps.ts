/** A real click this soon after one made here is the same tap, told twice (ms). */
const TWICE = 700;

/**
 * A phone clicks with one finger only: while a thumb is on the stick, or on Go, a tap of the other on a button is no
 * click, and nothing happens. Within `root` it is one: whoever drives can go up to the city, take a job or put its card
 * away without letting go first. (Not for buttons that answer as they are touched: `data-now`.) Returns the way to stop.
 */
export function tapsOfAnyFinger(root: HTMLElement): () => void {
  /** Every finger on the glass here, the button it went down on, and whether it was ever one of several. */
  const fingers = new Map<number, { on: HTMLButtonElement | null; several: boolean }>();
  let made: { on: Element; at: number } | null = null;
  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    const on = (e.target as Element).closest?.('button') ?? null;
    fingers.set(e.pointerId, { on: on && !on.hasAttribute('data-now') ? on : null, several: false });
    if (fingers.size > 1) for (const f of fingers.values()) f.several = true;
  };
  const up = (e: PointerEvent) => {
    const f = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (!f?.on || !f.several || e.type !== 'pointerup' || !f.on.isConnected || f.on.disabled) return;
    // (Slid off it, it was let go of.)
    const r = f.on.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
    made = null;
    f.on.click();
    made = { on: f.on, at: performance.now() };
  };
  const click = (e: MouseEvent) => {
    if (!made || !made.on.contains(e.target as Node) || performance.now() - made.at > TWICE) return;
    made = null;
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  root.addEventListener('pointerdown', down, true);
  root.addEventListener('pointerup', up, true);
  root.addEventListener('pointercancel', up, true);
  root.addEventListener('click', click, true);
  return () => {
    root.removeEventListener('pointerdown', down, true);
    root.removeEventListener('pointerup', up, true);
    root.removeEventListener('pointercancel', up, true);
    root.removeEventListener('click', click, true);
  };
}

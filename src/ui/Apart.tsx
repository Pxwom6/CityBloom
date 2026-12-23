import { Component, type ComponentChildren } from 'preact';
import { reportProblem } from '../client/reports';

/** A part that failed is drawn again after this long (ms), twice as long each time it fails again. */
const AGAIN_MS = 1_000;
const AGAIN_MOST_MS = 60_000;
/** One that has held for this long starts from the beginning again (ms). */
const HELD_MS = 5 * 60_000;

/** One part of the screen: if it can't be drawn it is left out, and tried again before long. */
class Part extends Component<{ children?: ComponentChildren }, { out: boolean }> {
  override state = { out: false };
  private wait = AGAIN_MS;
  private at = -Infinity;
  private timer: ReturnType<typeof setTimeout> | null = null;

  override componentDidCatch(err: unknown): void {
    console.error('Part of the screen couldn’t be drawn; it is tried again.', err);
    reportProblem('error', err, { message: 'Part of the screen couldn’t be drawn' });
    const now = performance.now();
    if (now - this.at > HELD_MS) this.wait = AGAIN_MS;
    this.at = now;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.setState({ out: false }), this.wait);
    this.wait = Math.min(AGAIN_MOST_MS, this.wait * 2);
    this.setState({ out: true });
  }

  override componentWillUnmount(): void {
    if (this.timer) clearTimeout(this.timer);
  }

  render() {
    return this.state.out ? null : this.props.children;
  }
}

/**
 * Parts of the screen that stand or fall by themselves. An error in one while it is drawn again takes with it
 * whatever else was waiting to be drawn, for good: with one inspector that couldn't show a building, the
 * clock, the money and the tools stood still until the page was loaded again.
 */
export function Apart({ children }: { children?: ComponentChildren }) {
  // (Each keeps its place, whether or not the ones before it have anything to show.)
  const all = Array.isArray(children) ? children : [children];
  return (
    <>
      {all.map((c, n) => (
        <Part key={n}>{c}</Part>
      ))}
    </>
  );
}

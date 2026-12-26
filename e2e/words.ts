import { expect, type Page } from '@playwright/test';

/**
 * What is said in a room, as it stands on the page: how much of what is in use is under it (lines of sight through forty
 * spots of it), and which button it lies over, if any. The page looks for itself, seven times a second from the moment
 * something is said until it has gone, and at most `most` times: asked from here each time, a busy one had said it before
 * it was asked twice.
 */
const looks = (page: Page, most: number, wait: number) =>
  page.evaluate(
    async ([most, wait]) => {
      const look = () => {
        const el = document.querySelector<HTMLElement>('[data-testid="inside-said"]');
        if (!el || el.style.visibility !== 'visible') return null;
        const b = el.getBoundingClientRect();
        const c = document.querySelector('[data-testid="inside-canvas"]')!.getBoundingClientRect();
        const spots = Array.from({ length: 40 }, (_, i): [number, number] => [
          b.left - c.left + 2 + ((b.width - 4) * (i % 8)) / 7,
          b.top - c.top + 2 + ((b.height - 4) * Math.floor(i / 8)) / 4,
        ]);
        const { under, inUse, by, toys } = window.__game!.getInside(spots)!;
        // (Somebody who lives here has begun to talk: that is about no toy.)
        if (!toys.some((t) => t.name === by?.name)) return null;
        const button = [
          ...document.querySelectorAll('[data-testid="inside"] button, .ins-stick, .ins-plate'),
        ].find((q) => {
          const r = q.getBoundingClientRect();
          return b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top;
        });
        return {
          hides: under.filter((t) => inUse.includes(t)).length / spots.length,
          inUse: inUse.length,
          button: button ? button.className : null,
          off: b.left < c.left || b.right > c.right || b.top < c.top || b.bottom > c.bottom,
          text: el.textContent!,
        };
      };
      const seen: NonNullable<ReturnType<typeof look>>[] = [];
      // (One line gives way to the next, which is a moment coming.)
      let last = performance.now();
      while (seen.length < most!) {
        const w = look();
        if (w) last = performance.now();
        if (w) seen.push(w);
        else if (performance.now() - last > (seen.length ? 400 : wait!)) break;
        if (seen.length < most!) await new Promise((done) => setTimeout(done, w ? 140 : 20));
      }
      return seen;
    },
    [most, wait],
  );

/**
 * While it is read, what is said hides nothing of what it is about: looked at many times as the thing goes on, whichever line
 * is up. (A toy's own line gives way to the one for two, and the page draws that a moment after.)
 */
export async function wordsAreClear(page: Page, what: string): Promise<void> {
  const seen = await looks(page, 18, 6000);
  for (const w of seen) {
    expect(w.inUse, `${what}: “${w.text}” is about something`).toBeGreaterThan(0);
    // (A tail feather, for a frame.)
    expect(w.hides, `${what}: “${w.text}” is over it`).toBeLessThan(0.06);
    expect([w.button, w.off], `${what}: “${w.text}” is over a button, or off the page`).toEqual([
      null,
      false,
    ]);
  }
  expect(
    seen.length,
    `${what}: looked at while it was said (${seen.map((w) => w.text).join(' | ')})`,
  ).toBeGreaterThan(1);
}

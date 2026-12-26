import { expect, type Page } from '@playwright/test';

/**
 * What is said in a room, as it stands on the page: how much of what is in use is under it at this moment (lines of sight
 * through forty spots of it), and which button it lies over, if any. Null: nothing is being said.
 */
export const wordsHide = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector<HTMLElement>('[data-testid="inside-said"]');
    if (!el || el.style.visibility !== 'visible') return null;
    const b = el.getBoundingClientRect();
    const c = document.querySelector('[data-testid="inside-canvas"]')!.getBoundingClientRect();
    const spots = Array.from({ length: 40 }, (_, i): [number, number] => [
      b.left - c.left + 2 + ((b.width - 4) * (i % 8)) / 7,
      b.top - c.top + 2 + ((b.height - 4) * Math.floor(i / 8)) / 4,
    ]);
    const { under, inUse } = window.__game!.getInside(spots)!;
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
  });

/**
 * The same, once the line there is has its place: one line gives way to the next (a toy's own to the one for two), and until
 * the page has drawn that it can't be seen. Null: nothing is being said any more.
 */
async function wordsNow(page: Page): ReturnType<typeof wordsHide> {
  let w: Awaited<ReturnType<typeof wordsHide>> = null;
  await expect
    .poll(
      async () =>
        !!(w = await wordsHide(page)) || !(await page.evaluate(() => window.__game!.getInside()?.said)),
      {
        intervals: [50],
        message: 'what is said has its place',
      },
    )
    .toBe(true);
  return w;
}

/**
 * While it is read, what is said hides nothing of what it is about: looked at several times as the thing goes on, whichever line
 * is up. (A toy's own line gives way to the one for two, and the page draws that a moment after.)
 */
export async function wordsAreClear(page: Page, what: string): Promise<void> {
  await expect.poll(() => wordsHide(page), { intervals: [50] }).not.toBeNull();
  const seen: string[] = [];
  for (let i = 0; i < 6; i++) {
    const w = await wordsNow(page);
    if (!w) break;
    seen.push(w.text);
    expect(w.inUse, `${what}: “${w.text}” is about something`).toBeGreaterThan(0);
    // (A tail feather, for a frame.)
    expect(w.hides, `${what}: “${w.text}” is over it`).toBeLessThan(0.06);
    expect([w.button, w.off], `${what}: “${w.text}” is over a button, or off the page`).toEqual([
      null,
      false,
    ]);
    await page.evaluate(() => new Promise((done) => setTimeout(done, 420)));
  }
  expect(seen.length, `${what}: looked at while it was said (${seen.join(' | ')})`).toBeGreaterThan(1);
}

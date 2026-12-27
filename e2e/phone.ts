import { devices, expect, type Page } from '@playwright/test';
import { covered } from '../scripts/dev/covered.mjs';
import { settled } from './helpers';
import { frames, screen, settledHint } from './ui';

/**
 * Phones (M49): Playwright's phone profiles for Chromium (their WebKit default dropped: the suite runs
 * in Chromium), upright or sideways, and real touches through Chrome's input pipeline.
 */
export type Orient = 'portrait' | 'landscape';

/** A phone profile (`iPhone 13`, `Pixel 7`) held upright or sideways, to pass to `test.use`. */
export function phone(name: string, orient: Orient) {
  const { defaultBrowserType: _browser, viewport, ...rest } = devices[name]!;
  return {
    ...rest,
    viewport: orient === 'landscape' ? { width: viewport.height, height: viewport.width } : viewport,
  };
}

/**
 * As `phone`, but with the window the phone's own browser leaves held sideways (its bars stay: an iPhone 13
 * shows 750 by 342, not 664 by 390).
 */
export function phoneInHand(name: string, orient: Orient) {
  const { defaultBrowserType: _browser, ...rest } =
    devices[orient === 'landscape' ? `${name} landscape` : name]!;
  return rest;
}

/** How far a phone's own parts reach in from each side of the screen (px). */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * The owner's phone (December 2026): an iPhone with a Dynamic Island, whose screen is 402 by 874, played with the
 * whole of it (`page`) or with Safari's bars taking their share. Held sideways both sides are kept clear for the
 * island, which is at the left.
 */
export function ownersPhone(orient: Orient, page: 'whole' | 'bars' = 'whole') {
  const { defaultBrowserType: _browser, viewport: _viewport, ...rest } = devices['iPhone 13']!;
  const bars = page === 'bars';
  return orient === 'landscape'
    ? {
        use: {
          ...rest,
          viewport: { width: 874, height: bars ? 340 : 402 },
          screen: { width: 874, height: 402 },
        },
        insets: { left: 62, right: 62, bottom: 20, top: 0 },
      }
    : {
        use: {
          ...rest,
          viewport: { width: 402, height: bars ? 714 : 874 },
          screen: { width: 402, height: 874 },
        },
        insets: bars ? { left: 0, right: 0, bottom: 0, top: 0 } : { left: 0, right: 0, bottom: 34, top: 62 },
      };
}

/**
 * What a real phone's browser says of the notch and the home bar (`env(safe-area-inset-…)`), which its emulation
 * leaves at nothing: Chrome is told them; WebKit has no such door, so there the styles are read with these in their
 * place (open that page with `serviceWorkers: 'block'`). Before the page is opened.
 */
export async function insets(page: Page, at: Partial<Insets>): Promise<void> {
  if (page.context().browser()?.browserType().name() === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    const all = { top: 0, right: 0, bottom: 0, left: 0, ...at };
    await cdp.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: all } as never);
    return;
  }
  await page.route(/\.css(\?.*)?$/, async (route) => {
    const response = await route.fetch().catch((e: unknown) => {
      // (A panel's styles, fetched while nobody waits, may outlast the test: the page has gone.)
      if (String(e).includes('has been closed')) return null;
      throw e;
    });
    if (!response) return;
    const body = (await response.text()).replace(
      /env\(\s*safe-area-inset-(top|right|bottom|left)[^)]*\)/g,
      (_, side: keyof Insets) => `${at[side] ?? 0}px`,
    );
    await route.fulfill({ response, body });
  });
}

/**
 * Nothing on show is covered, off the screen or lying on something else (`scripts/dev/covered.mjs`).
 * Looked at once, as it stands: a notice that covers a button is gone a few seconds later.
 */
export async function nothingCovered(page: Page, what: string): Promise<void> {
  await frames(page, 2);
  await page.waitForTimeout(300);
  // (A card or a notice just come lets a finger through to the map for a moment, on purpose.)
  await page.waitForFunction(() => !document.querySelector('.arriving'));
  expect(await page.evaluate(covered), what).toEqual([]);
}

type Pt = { x: number; y: number };

type TouchKind = 'touchStart' | 'touchMove' | 'touchEnd';
type Finger = Pt & { id: number };

/**
 * Touches as the page gets them, `points` the fingers on the screen after each (of a `touchEnd`: those that are
 * lifted, or, with none named, all): through Chrome's input pipeline (CDP), or, in WebKit, which has no such door, as
 * the same pointer and touch events made in the page (nothing scrolls by those; a plain tap is `page.touchscreen`'s in
 * either). `at`: when it was made (ms), for what goes by how long a press lasts: on a busy computer the messages of a
 * tap come half a second apart.
 */
export async function touches(
  page: Page,
): Promise<(type: TouchKind, points: Finger[], at?: number) => Promise<unknown>> {
  if (page.context().browser()?.browserType().name() === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    return (type, points, at) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        ...(at ? { timestamp: at / 1000 } : {}),
        touchPoints: points.map((p) => ({ x: p.x, y: p.y, id: p.id, radiusX: 3, radiusY: 3, force: 1 })),
      });
  }
  return (type, points) =>
    page.evaluate(
      ([type, points]) => {
        type Down = { id: number; x: number; y: number; on: Element; first: boolean };
        const w = window as unknown as { fakeFingers?: Map<number, Down> };
        if (!w.fakeFingers) {
          // (A made-up pointer can't be captured: a finger's events go to where it came down anyway.)
          const down = (w.fakeFingers = new Map<number, Down>());
          const real = Element.prototype.setPointerCapture;
          Element.prototype.setPointerCapture = function (id: number) {
            const f = down.get(id - 100);
            if (f) f.on = this;
            else real.call(this, id);
          };
        }
        const down = w.fakeFingers;
        const send = (f: Down, pointer: string, touch: string) => {
          const at = { bubbles: true, cancelable: true, composed: true, clientX: f.x, clientY: f.y };
          f.on.dispatchEvent(
            new PointerEvent(pointer, {
              ...at,
              pointerId: f.id + 100,
              pointerType: 'touch',
              isPrimary: f.first,
              button: pointer === 'pointermove' ? -1 : 0,
              buttons: pointer === 'pointerup' ? 0 : 1,
              width: 6,
              height: 6,
            }),
          );
          // (Where the engine lets a page make a touch at all.)
          try {
            const as = (d: Down) =>
              new Touch({
                identifier: d.id,
                target: d.on,
                clientX: d.x,
                clientY: d.y,
                radiusX: 3,
                radiusY: 3,
              });
            const still = [...down.values()].filter((d) => touch !== 'touchend' || d !== f).map(as);
            f.on.dispatchEvent(
              new TouchEvent(touch, { ...at, touches: still, targetTouches: still, changedTouches: [as(f)] }),
            );
          } catch {
            // No touch events here: the pointer's are what the game reads.
          }
        };
        if (type === 'touchEnd') {
          for (const f of [...down.values()]) {
            if (points.length && !points.some((p) => p.id === f.id)) continue;
            send(f, 'pointerup', 'touchend');
            down.delete(f.id);
          }
          return;
        }
        for (const p of points) {
          const f = down.get(p.id);
          if (!f) {
            const on = document.elementFromPoint(p.x, p.y) ?? document.body;
            const n = { ...p, on, first: down.size === 0 };
            down.set(p.id, n);
            send(n, 'pointerdown', 'touchstart');
          } else if (f.x !== p.x || f.y !== p.y) {
            Object.assign(f, { x: p.x, y: p.y });
            send(f, 'pointermove', 'touchmove');
          }
        }
      },
      [type, points] as const,
    );
}

/** Fingers on the screen (`touches`: they arrive as pointer events of type 'touch'). */
export async function fingers(page: Page) {
  const send = await touches(page);
  const chromium = page.context().browser()?.browserType().name() === 'chromium';
  const lerp = (a: Pt, b: Pt, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  return {
    /** `times`: 2 for a double tap. */
    async tap(p: Pt, times = 1) {
      const t = Date.now();
      for (let i = 0; i < times; i++) {
        if (!chromium) await page.touchscreen.tap(p.x, p.y);
        else {
          await send('touchStart', [{ ...p, id: 1 }], t + i * 150);
          await send('touchEnd', [], t + i * 150 + 40);
        }
      }
    },
    /** One finger held still for `ms` (a long press is half a second). */
    async hold(p: Pt, ms = 800) {
      await send('touchStart', [{ ...p, id: 1 }]);
      await page.waitForTimeout(ms);
      await send('touchEnd', []);
    },
    /** One finger along the points, `steps` moves between each. */
    async drag(points: Pt[], steps = 6) {
      await send('touchStart', [{ ...points[0]!, id: 1 }]);
      for (let i = 1; i < points.length; i++)
        for (let k = 1; k <= steps; k++)
          await send('touchMove', [{ ...lerp(points[i - 1]!, points[i]!, k / steps), id: 1 }]);
      await send('touchEnd', []);
    },
    /** Two fingers from `a0`, `b0` to `a1`, `b1` together (a pinch, a twist or a two-finger slide). */
    async two(a0: Pt, b0: Pt, a1: Pt, b1: Pt, steps = 8) {
      await send('touchStart', [{ ...a0, id: 1 }]);
      await send('touchStart', [
        { ...a0, id: 1 },
        { ...b0, id: 2 },
      ]);
      for (let k = 1; k <= steps; k++)
        await send('touchMove', [
          { ...lerp(a0, a1, k / steps), id: 1 },
          { ...lerp(b0, b1, k / steps), id: 2 },
        ]);
      await send('touchEnd', [{ ...a1, id: 1 }]);
      await send('touchEnd', []);
    },
  };
}
export type Fingers = Awaited<ReturnType<typeof fingers>>;

/**
 * Is the screen point free of the interface, a finger's width around it too (so a tap there lands on the
 * map)? Chrome gives a touch to a button or card within 10 px of it, as a finger that close means it.
 */
export async function onMap(page: Page, p: Pt): Promise<boolean> {
  return page.evaluate(({ x, y }) => {
    if (document.elementFromPoint(x, y)?.tagName !== 'CANVAS') return false;
    // (Past the edge of the screen there is nothing to take the touch.)
    for (const dx of [-12, 0, 12])
      for (const dy of [-12, 0, 12]) {
        const near = document.elementFromPoint(x + dx, y + dy);
        if (near && near.tagName !== 'CANVAS') return false;
      }
    return true;
  }, p);
}

/**
 * A click on the map itself: once nothing lies over that spot. (After days gone by at once a column of notices covers a
 * corner of it for a while, and a click there is a notice's: the camera flies to what it speaks of.)
 */
export async function clickMap(page: Page, p: Pt): Promise<void> {
  await expect.poll(() => onMap(page, p), { message: 'something lies over the map there' }).toBe(true);
  await page.mouse.click(p.x, p.y);
}

/**
 * The first of the spots where the tool that's out would build, found as a phone player does: hold
 * a finger on it (a long press shows what the tool would do there, as hovering does with a mouse)
 * and read the hint. Spots hidden under the interface are skipped.
 */
export async function holdForSpot(page: Page, f: Fingers, spots: [number, number][], what: string) {
  const seen: string[] = [];
  for (const [x, z] of spots) {
    const p = await screen(page, x, z);
    if (!(await onMap(page, p))) {
      seen.push(`${x},${z}: under the interface`);
      continue;
    }
    await f.hold(p);
    const h = await settledHint(page);
    seen.push(`${x},${z}: ${h.tone} ${h.text}`);
    if (/\bok\b/.test(h.tone) && !h.text.includes('replaces')) return p;
  }
  expect(null, `nowhere for ${what}:\n${seen.join('\n')}`).not.toBeNull();
  return null as never;
}

/**
 * Answer the card a finger's tap puts with a tool that builds or clears (a real phone: the tap shows
 * what would happen and asks first). `says` is part of what the card must say.
 */
export async function answerTap(page: Page, says: string | RegExp = /costs? \$/, yes = true): Promise<void> {
  const card = page.getByTestId('tool-question');
  await expect(card).toBeVisible({ timeout: 15_000 });
  await expect(card).toContainText(says);
  await page.getByTestId(yes ? 'tool-question-yes' : 'tool-question-no').tap();
  await expect(card).toHaveCount(0);
}

/** Tap a building of the toolbar's Build sheet (the phone bar's Build, a category, then the building). */
export async function pickBuilding(page: Page, category: string, def: string): Promise<void> {
  await page.getByTestId('tool-build').tap();
  await expect(page.getByTestId('build-sheet')).toBeVisible();
  await page.getByTestId(`tool-${category}`).tap();
  await expect(page.getByTestId('place-options')).toBeVisible();
  await page.getByTestId(`place-${def}`).tap();
  await frames(page);
}

/**
 * Take the road tool up again. By touch a road that is built puts it down, so that one finger moves the map,
 * and leaves its row open: another road is one tap on its kind away (else the bar's Roads).
 */
export async function takeRoad(page: Page, kind = 'street'): Promise<void> {
  if ((await page.evaluate(() => window.__game!.getTools().active)) === 'road') return;
  const row = page.getByTestId(`road-${kind}`);
  if (!(await row.isVisible())) await page.getByTestId('tool-road').tap();
  else await row.tap();
  await expect.poll(() => page.evaluate(() => window.__game!.getTools().active)).toBe('road');
  await frames(page);
}

/** What on the page a finger couldn't use: controls under 44 px, or anything running off the screen. */
export async function phoneProblems(page: Page, scope: string): Promise<string[]> {
  return page.evaluate((scope) => {
    const root = document.querySelector<HTMLElement>(scope);
    if (!root) return [`nothing matches ${scope}`];
    const bad: string[] = [];
    const vw = innerWidth;
    const name = (el: Element) =>
      (el as HTMLElement).dataset.testid ??
      el.getAttribute('aria-label') ??
      `${el.tagName.toLowerCase()} “${(el.textContent ?? '').trim().slice(0, 24)}”`;
    if (document.documentElement.scrollWidth > vw + 1) bad.push(`the page scrolls sideways`);
    const sideways = (el: Element) => {
      for (let p = el.parentElement; p && p !== root.parentElement; p = p.parentElement) {
        const o = getComputedStyle(p).overflowX;
        if ((o === 'auto' || o === 'scroll') && p.scrollWidth > p.clientWidth + 1) return true;
      }
      return false;
    };
    for (const el of root.querySelectorAll<HTMLElement>(
      'button, select, input:not([type=hidden]), [role=tab]',
    )) {
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || el.closest('[hidden]')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue;
      if ((r.right > vw + 1 || r.left < -1) && !sideways(el)) bad.push(`${name(el)} runs off the screen`);
      // A checkbox or radio is pressed by its label.
      const target =
        (el as HTMLInputElement).type === 'checkbox' || (el as HTMLInputElement).type === 'radio'
          ? (el.closest('label') ?? el)
          : el;
      const t = target.getBoundingClientRect();
      if (Math.min(t.height, Math.max(t.width, 44)) < 43.5)
        bad.push(`${name(el)} is ${Math.round(t.width)}×${Math.round(t.height)} px`);
    }
    return bad;
  }, scope);
}

/** A picture for docs/screenshots at the phone's CSS size (a phone's 3× pixels would be ten times the file). */
export async function phoneShot(page: Page, name: string): Promise<void> {
  await settled(page);
  await frames(page, 2);
  await page.screenshot({ path: `docs/screenshots/${name}.png`, scale: 'css', animations: 'disabled' });
}

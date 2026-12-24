import { expect, test, type Page } from '@playwright/test';
import { clickMain, watchErrors } from './helpers';
import { fingers, phone, touches } from './phone';
import { frames, settings } from './ui';

/**
 * A real iPhone in Safari (the owner's phone, December 2026): what its browser does that the phone
 * emulation doesn't, each stood in for here.
 * - Safari sends its own gesture events for two fingers beside their pointer events: the camera
 *   moved twice for one pinch (stuttering zoom and turn).
 * - A pinch or a double tap on a bar or panel zoomed the whole page, and so did tapping a text field.
 * - A swipe in from the left edge is the browser's Back: it left the city, unsaved.
 * - A tapped button stays "hovered" until the next touch elsewhere: the tool just chosen went pale
 *   with a white label.
 * - Sound may start as a finger lifts, never as it comes down, and stops for good when a call or another
 *   app takes it, until the next tap: the game was silent on every iPhone (seen in the iOS simulator).
 * - The last pages left are kept whole, to go Back to: a town opened four times over held 1 GB.
 */
test.use(phone('iPhone 13', 'portrait'));

type Pt = { x: number; y: number };
const LIGHT = { reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near' };

async function openCity(page: Page): Promise<void> {
  await settings(page, LIGHT);
  // (Playwright's WebKit is a Mac's: a phone has five.)
  await page.addInitScript(() => {
    if (!navigator.maxTouchPoints) Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
  });
  await page.goto('./?paused=1&seed=phone');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  await frames(page, 3);
}

/** Safari's gesture event for two fingers `scale` times as far apart and turned `rotation` degrees. */
const gesture = (page: Page, type: string, scale: number, rotation: number) =>
  page.evaluate(
    ([type, scale, rotation]) => {
      const e = Object.assign(new Event(type as string, { bubbles: true, cancelable: true }), {
        scale,
        rotation,
      });
      document.getElementById('scene')!.dispatchEvent(e);
      return e.defaultPrevented;
    },
    [type, scale, rotation] as const,
  );

/** Two fingers from `a0`, `b0` to `a1`, `b1` as an iPhone reports them: touches, and a gesture event after each move. */
async function safariTwo(page: Page, a0: Pt, b0: Pt, a1: Pt, b1: Pt, steps = 8): Promise<void> {
  const send = await touches(page);
  const lerp = (a: Pt, b: Pt, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const apart = (a: Pt, b: Pt) => Math.hypot(b.x - a.x, b.y - a.y);
  const angle = (a: Pt, b: Pt) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  await send('touchStart', [{ ...a0, id: 1 }]);
  await send('touchStart', [
    { ...a0, id: 1 },
    { ...b0, id: 2 },
  ]);
  await gesture(page, 'gesturestart', 1, 0);
  for (let k = 1; k <= steps; k++) {
    const a = lerp(a0, a1, k / steps);
    const b = lerp(b0, b1, k / steps);
    await send('touchMove', [
      { ...a, id: 1 },
      { ...b, id: 2 },
    ]);
    await gesture(page, 'gesturechange', apart(a, b) / apart(a0, b0), angle(a, b) - angle(a0, b0));
  }
  await send('touchEnd', [{ ...a1, id: 1 }]);
  await gesture(page, 'gestureend', apart(a1, b1) / apart(a0, b0), angle(a1, b1) - angle(a0, b0));
  await send('touchEnd', []);
  await frames(page, 3);
}

test('iPhone: a pinch moves the camera once, the page never zooms, a tapped tool stays readable', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await openCity(page);
  const cam = () => page.evaluate(() => window.__game!.getCamera());
  const frame = async () => {
    await page.evaluate(() =>
      window.__game!.setCamera({ x: 600, z: 1000, distance: 600, yaw: 0, tilt: 0.6 }),
    );
    await frames(page, 3);
  };
  const vw = page.viewportSize()!;
  const c = { x: vw.width / 2, y: vw.height * 0.5 };

  // A pinch, fingers 80 px apart spread to 240: three times closer, exactly, and no turn. (With the
  // gesture events also read, each step zoomed again and the view ended 7 % too close.)
  await frame();
  await safariTwo(
    page,
    { x: c.x - 40, y: c.y },
    { x: c.x + 40, y: c.y },
    { x: c.x - 120, y: c.y },
    { x: c.x + 120, y: c.y },
  );
  const pinched = await cam();
  expect(pinched.distance / 200, 'the pinch zooms once').toBeCloseTo(1, 2);
  expect(pinched.yaw).toBeCloseTo(0, 3);

  // A twist of 40 degrees turns the view once: 28 degrees, the view following from where the
  // fingers passed the 12 degree threshold (read twice, it flipped back and forth on the way).
  await frame();
  const at = (deg: number, r = 80) => ({
    x: c.x + r * Math.cos((deg * Math.PI) / 180),
    y: c.y + r * Math.sin((deg * Math.PI) / 180),
  });
  await safariTwo(page, at(180), at(0), at(220), at(40));
  const twisted = await cam();
  expect(Math.abs(twisted.yaw - (28 * Math.PI) / 180), 'the twist turns once').toBeLessThan(0.06);
  expect(twisted.distance / 600).toBeCloseTo(1, 1);

  // A trackpad's gesture (a Mac's Safari: no finger on the screen) still zooms.
  await frame();
  await gesture(page, 'gesturestart', 1, 0);
  await gesture(page, 'gesturechange', 1.5, 0);
  await gesture(page, 'gestureend', 1.5, 0);
  await frames(page, 2);
  expect((await cam()).distance, 'a trackpad pinch zooms').toBeLessThan(450);

  // The page itself never zooms: every part of the interface lets fingers scroll and nothing else,
  // the map takes its touches itself, and Safari's "may I zoom?" is turned down anywhere.
  const touch = await page.evaluate(() => {
    const of = (el: Element | null) => (el ? getComputedStyle(el).touchAction : 'missing');
    const asked = Object.assign(new Event('gesturestart', { bubbles: true, cancelable: true }), { scale: 1 });
    document.querySelector('.phone-bar')!.dispatchEvent(asked);
    return {
      page: of(document.documentElement),
      bar: of(document.querySelector('.phone-bar')),
      button: of(document.querySelector('[data-testid="tool-road"]')),
      topbar: of(document.querySelector('.topbar')),
      map: of(document.getElementById('scene')),
      zoomRefused: asked.defaultPrevented,
      viewport: document.querySelector('meta[name=viewport]')!.getAttribute('content'),
      textSize: getComputedStyle(document.documentElement).getPropertyValue('-webkit-text-size-adjust'),
    };
  });
  expect(touch).toMatchObject({
    page: 'pan-x pan-y',
    bar: 'pan-x pan-y',
    button: 'pan-x pan-y',
    topbar: 'pan-x pan-y',
    map: 'none',
    zoomRefused: true,
  });
  expect(touch.viewport).toContain('maximum-scale=1');
  // A real pinch on the bottom bar: the page stays at its size.
  const f = await fingers(page);
  const bar = (await page.locator('.phone-bar').boundingBox())!;
  const by = bar.y + bar.height / 2;
  await f.two({ x: 150, y: by }, { x: 240, y: by }, { x: 60, y: by }, { x: 330, y: by });
  await frames(page, 2);
  expect(await page.evaluate(() => window.visualViewport!.scale), 'a pinch on a bar').toBe(1);

  // A tapped tool is the tool that's out, in its own colours (not the hover's pale ones).
  await page.getByTestId('tool-road').tap();
  await frames(page, 2);
  const colours = () =>
    page.evaluate(() => {
      const probe = document.createElement('div');
      probe.style.background = 'var(--color-accent)';
      document.getElementById('ui')!.appendChild(probe);
      const accent = getComputedStyle(probe).backgroundColor;
      probe.remove();
      const btn = document.querySelector('[data-testid="tool-road"]')!;
      return {
        accent,
        button: getComputedStyle(btn).backgroundColor,
        hovers: matchMedia('(hover: hover)').matches,
      };
    });
  // (Once its 120 ms fade is over: on a GPU two frames are only 30 ms.)
  await expect
    .poll(async () => ((c) => c.button === c.accent)(await colours()), {
      message: 'the tapped tool keeps its blue',
      timeout: 5000,
    })
    .toBe(true);
  await page.waitForTimeout(300);
  const settled = await colours();
  expect(settled.button, 'the tapped tool keeps its blue').toBe(settled.accent);
  await page.screenshot({ path: 'test-results/phone-safari-tapped-tool.png', scale: 'css' });
  await page.getByTestId('tool-select').tap();

  // Fields a player types in are 16 px or more (Safari zooms in on smaller ones).
  await page.getByTestId('menu-button').tap();
  await page.getByTestId('pause-save').tap();
  const field = page.getByTestId('save-name');
  await expect(field).toBeVisible();
  expect(
    await field.evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
    'the save name field',
  ).toBeGreaterThanOrEqual(16);
  errs.check();
});

test('iPhone: Back in a city steps out of what is open and never leaves; a hidden page saves', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await openCity(page);
  const shell = () => page.evaluate(() => window.__game!.getShell());
  const tool = () => page.evaluate(() => window.__game!.getTools().active);
  await page.evaluate(() => ((window as unknown as { stayed: boolean }).stayed = true));
  const stayed = () => page.evaluate(() => (window as unknown as { stayed?: boolean }).stayed === true);

  // Hidden as the city opens (another app, the lock screen): nothing to save yet.
  const hide = () =>
    page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
  await hide();
  expect((await shell()).app.hideSaves, 'the city only just opened').toBe(0);

  // The city's step in the history comes with the player's first press.
  expect((await shell()).app.back).toEqual({ armed: false, caught: 0 });
  await page.getByTestId('tool-road').tap();
  expect((await shell()).app.back.armed).toBe(true);
  expect(await tool()).toBe('road');

  // Back (a swipe in from the left edge on a phone): out of the tool,
  await page.goBack();
  await expect.poll(tool).toBe('select');
  // then out of an open panel,
  await page.getByTestId('open-budget').tap();
  await expect(page.getByTestId('budget')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('budget')).toBeHidden();
  // then the pause menu, and out of that again: the page never leaves the city.
  await page.goBack();
  await expect.poll(async () => (await shell()).screens).toEqual(['pause']);
  await expect(page.getByTestId('pause-quit')).toBeVisible();
  await page.goBack();
  await expect.poll(async () => (await shell()).screens).toEqual([]);
  expect((await shell()).app.back.caught).toBe(4);
  expect((await shell()).mode).toBe('play');
  expect(await stayed(), 'the page was never left or reloaded').toBe(true);

  // A finger that starts on the map at the screen's side belongs to the game: the browser isn't
  // offered it as a swipe (the touch's default is refused); one in the middle is left alone.
  const refused = await page.evaluate(() => {
    const scene = document.getElementById('scene')!;
    const touchAt = (x: number) => {
      // (A plain event with its touch on it: a page can't make a real one in every browser.)
      const e = Object.assign(new Event('touchstart', { bubbles: true, cancelable: true }), {
        changedTouches: [{ identifier: 9, target: scene, clientX: x, clientY: 300 }],
      });
      scene.dispatchEvent(e);
      return e.defaultPrevented;
    };
    return { edge: touchAt(6), far: touchAt(innerWidth - 6), middle: touchAt(innerWidth / 2) };
  });
  expect(refused).toEqual({ edge: true, far: true, middle: false });

  // The page is hidden later on: the city is saved, once.
  expect(await page.evaluate(() => window.__game!.slotSavedAt('auto'))).toBeNull();
  // (Not within a quarter minute of the city opening, when there is nothing to lose yet: that was
  // tried as the city opened, above.)
  await expect
    .poll(
      async () => {
        await hide();
        return (await shell()).app.hideSaves;
      },
      { timeout: 60_000, intervals: [2000] },
    )
    .toBe(1);
  await expect
    .poll(() => page.evaluate(() => window.__game!.slotSavedAt('auto')), { timeout: 30_000 })
    .not.toBeNull();
  // Hidden again straight away: it was only just saved.
  await hide();
  expect((await shell()).app.hideSaves).toBe(1);
  errs.check();
});

test('iPhone: a tap starts the sound, and the next one brings it back after a call', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  // Safari's rule: a context begins, or begins again, only while a finger lifts, a click or a key is dealt with.
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    const may = () => {
      const e = window.event;
      if (!e) return false;
      if (e.type === 'pointerdown') return (e as PointerEvent).pointerType === 'mouse';
      return ['pointerup', 'touchend', 'click', 'keydown'].includes(e.type);
    };
    const all: AudioContext[] = [];
    window.AudioContext = class extends Real {
      constructor() {
        super();
        all.push(this);
        if (!may()) void super.suspend();
      }
      override resume(): Promise<void> {
        return may() ? super.resume() : new Promise(() => undefined);
      }
    };
    // A call comes in: the sound stops, whatever the page wants.
    (window as unknown as { call: () => unknown }).call = () =>
      Promise.all(all.map((c) => Real.prototype.suspend.call(c)));
  });
  await openCity(page);
  const running = () => page.evaluate(() => window.__game!.getAudio().running);
  expect(await running(), 'nothing before the first tap').toBe(false);
  await page.getByTestId('tool-road').tap();
  await expect.poll(running, { message: 'the first tap' }).toBe(true);
  await page.evaluate(() => (window as unknown as { call: () => unknown }).call());
  await expect.poll(running).toBe(false);
  await page.getByTestId('tool-select').tap();
  await expect.poll(running, { message: 'a tap after a call' }).toBe(true);
  errs.check();
});

test('iPhone: a photo goes to the share sheet, says so, and hidden controls come back at a tap', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await openCity(page);
  // The share sheet, stood in for: what it was handed, and what the player did with it.
  await page.evaluate(() => {
    const w = window as unknown as { shared: { name: string; type: string; size: number }[]; does: string };
    w.shared = [];
    w.does = 'save';
    navigator.canShare = (d) => !!d?.files?.length;
    navigator.share = (d) => {
      const f = d!.files![0]!;
      w.shared.push({ name: f.name, type: f.type, size: f.size });
      return w.does === 'save' ? Promise.resolve() : Promise.reject(new DOMException('', w.does));
    };
  });
  const shared = () =>
    page.evaluate(
      () => (window as unknown as { shared: { name: string; type: string; size: number }[] }).shared,
    );
  const does = (what: string) =>
    page.evaluate((what) => ((window as unknown as { does: string }).does = what), what);
  await page.getByTestId('tool-more').tap();
  await page.getByTestId('tool-photo').tap();
  await expect(page.getByTestId('photo-panel')).toContainText('pinch to zoom');

  // Closed again: nothing was saved, and nothing says so.
  await does('AbortError');
  await page.getByTestId('photo-save').tap();
  await expect.poll(async () => (await shared()).length, { timeout: 60_000 }).toBe(1);
  await frames(page, 2);
  await expect(page.getByTestId('photo-saved')).toHaveCount(0);
  // Save Image: a PNG as big as the screen, and the words for it where they can be read.
  await does('save');
  await page.getByTestId('photo-save').tap();
  const [w, h] = await page.evaluate(() => [innerWidth * devicePixelRatio, innerHeight * devicePixelRatio]);
  await expect(page.getByTestId('photo-saved')).toContainText(`Done: ${w} × ${h}`, { timeout: 60_000 });
  await expect(page.getByTestId('photo-saved')).toBeInViewport({ ratio: 1 });
  const [, photo] = await shared();
  expect(photo).toMatchObject({ type: 'image/png' });
  expect(photo!.name).toMatch(/\.png$/);
  expect(photo!.size).toBeGreaterThan(20_000);
  // No share sheet to be had: a download, as ever.
  await does('NotAllowedError');
  const [file] = await Promise.all([
    page.waitForEvent('download', { timeout: 60_000 }),
    page.getByTestId('photo-save').tap(),
  ]);
  expect(file.suggestedFilename()).toBe(photo!.name);
  await expect(page.getByTestId('photo-saved')).toContainText(`Saved ${w} × ${h}`);

  // Hidden for a clear view: a tap on the picture has them back.
  await page.getByTestId('photo-hide').tap();
  await expect(page.getByTestId('photo-panel')).toHaveCount(0);
  await expect(page.getByTestId('photo-hint')).toContainText('Tap the picture');
  await page.touchscreen.tap(195, 300);
  await expect(page.getByTestId('photo-panel')).toBeVisible();
  errs.check();
});

test('iPhone: from the menu to a city and back leaves no page behind to be kept', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await settings(page, LIGHT);
  // (Each page notes as it goes whether the browser means to keep it.)
  await page.addInitScript(() => {
    addEventListener('pagehide', (e) => {
      const kept = JSON.parse(sessionStorage.getItem('kept') ?? '[]') as boolean[];
      sessionStorage.setItem('kept', JSON.stringify([...kept, e.persisted]));
    });
  });
  const mode = (want: string) =>
    page.waitForFunction(
      (want) => window.__game?.ready === true && window.__game.getShell().mode === want,
      want,
      { timeout: 120_000 },
    );
  await page.goto('./');
  await mode('menu');
  const steps = () => page.evaluate(() => history.length);
  await clickMain(page, 'main-new', { tap: true });
  if (await page.getByTestId('new-tutorial').isChecked()) await page.getByTestId('new-tutorial').tap();
  const first = await steps();
  await page.getByTestId('new-start').tap();
  await mode('play');
  expect(await steps(), 'the city stands where the menu stood').toBe(first);
  await page.evaluate(() => window.__game!.autosaveNow());
  await page.getByTestId('menu-button').tap();
  await page.getByTestId('pause-quit').tap();
  await mode('menu');
  // (One step more: the city's own, which keeps Back from leaving it.)
  expect(await steps(), 'and the menu where the city stood').toBe(first + 1);
  expect(await page.evaluate(() => sessionStorage.getItem('kept'))).toBe('[false,false]');
  errs.check();
});

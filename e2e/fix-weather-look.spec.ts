import { expect, test, type Page } from '@playwright/test';
import { openGame, watchErrors } from './helpers';
import { untilHour } from './ui';

/**
 * The polish update's finds in the picture itself, which only a drawn frame can show: no stripes across
 * the ground, falling snow that stays in the town when the map moves, a town that can still be made out
 * in the thickest fog, and nothing shaking or pulsing for a player who paused or asked for less motion.
 */
const summer = {
  season: [0, 1, 0, 0] as [number, number, number, number],
  kind: 'clear' as const,
  strength: 0,
};

/**
 * How far each row of the picture strays from the rows round it, on the open ground in its middle (0–255):
 * stripes across the screen, whatever is under them.
 */
const stripes = (page: Page) =>
  page.evaluate(() => {
    const px = window.__game!.framePixels();
    const cv = document.querySelector('canvas')!;
    const rows: number[] = [];
    for (let y = Math.floor(cv.height * 0.35); y < cv.height * 0.9; y++) {
      let s = 0;
      let n = 0;
      for (let x = Math.floor(cv.width * 0.1); x < cv.width * 0.9; x++, n++)
        s += px[((cv.height - 1 - y) * cv.width + x) * 4 + 1]!;
      rows.push(s / n);
    }
    let e = 0;
    let n = 0;
    for (let i = 12; i < rows.length - 12; i++, n++) {
      const near = rows.slice(i - 12, i + 13).reduce((a, b) => a + b, 0) / 25;
      e += (rows[i]! - near) ** 2;
    }
    return Math.sqrt(e / n);
  });

test('the ground has no stripes across it, on High and Medium', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await openGame(page, '&seed=x&sandbox=1');
  await untilHour(page, 13);
  await page.addStyleTag({ content: '#ui { visibility: hidden }' });
  for (const quality of ['high', 'medium'] as const) {
    await page.evaluate(
      async ([quality, summer]) => {
        const g = window.__game!;
        g.setSettings({ quality });
        g.setWeatherLook({ ...summer, season: [0, 0, 0, 1], snow: 1, wet: 0, winter: 0 });
        const s = await g.getState();
        g.setCamera({ x: 1300, z: s.highwayZ + 300, distance: 90, yaw: 0.6, tilt: 0.1 });
        await g.waitFrames(3);
      },
      [quality, summer] as const,
    );
    const on = await stripes(page);
    await page.evaluate(() => window.__game!.setPost({ aoSamples: 0 }));
    const off = await stripes(page);
    await page.evaluate(() => window.__game!.setPost(null));
    console.log(`[look] ${quality}: rows stray ${on.toFixed(2)} with the shading, ${off.toFixed(2)} without`);
    expect(on).toBeLessThan(off + 0.3);
  }
  errs.check();
});

test('falling snow and rain stay in the town when the map moves', async ({ page }) => {
  test.setTimeout(300_000);
  await openGame(page, '&seed=x&sandbox=1');
  await untilHour(page, 23);
  for (const kind of ['snow', 'rain'] as const) {
    const r = await page.evaluate(
      async ([kind, summer]) => {
        const g = window.__game!;
        g.setWeatherLook({ ...summer, kind, strength: 1, snow: 0, wet: 0, winter: 0 });
        g.setCamera({ x: 700, z: 900, distance: 150, yaw: 0, tilt: 0.2 });
        await g.waitFrames(3);
        // Nothing but the drops, on the night sky's black.
        const groups = g.renderBreakdown().map((x) => x.name);
        for (const n of groups) if (n !== 'weather' && n !== 'sky') g.showGroup(n, false);
        g.setPost({ off: true });
        const drops = () => {
          const px = g.framePixels();
          const at = new Set<number>();
          for (let i = 0; i < px.length; i += 4) if (px[i]! + px[i + 1]! + px[i + 2]! > 240) at.add(i);
          return at;
        };
        const before = drops();
        g.setCamera({ x: 760, z: 880 });
        const after = drops();
        for (const n of groups) g.showGroup(n, true);
        g.setPost(null);
        return {
          before: before.size,
          after: after.size,
          same: [...after].filter((i) => before.has(i)).length,
        };
      },
      [kind, summer] as const,
    );
    console.log(`[look] ${kind}: ${r.same} of ${r.after} pixels where they were before the map moved`);
    expect(r.before).toBeGreaterThan(1000);
    expect(r.after).toBeGreaterThan(1000);
    expect(r.same).toBeLessThan(r.after / 5);
  }
});

test('the whole-city view still shows the map in the thickest fog', async ({ page }) => {
  test.setTimeout(300_000);
  await openGame(page, '&seed=x&sandbox=1');
  await untilHour(page, 9);
  await page.addStyleTag({ content: '#ui { visibility: hidden }' });
  const spread = (strength: number) =>
    page.evaluate(
      async ([strength, summer]) => {
        const g = window.__game!;
        g.setWeatherLook({
          ...summer,
          kind: strength ? 'fog' : 'clear',
          strength,
          snow: 0,
          wet: 0,
          winter: 0,
        });
        g.setCamera('overview');
        await g.waitFrames(3);
        const px = g.framePixels();
        let s = 0;
        let q = 0;
        let n = 0;
        for (let i = 1; i < px.length; i += 16, n++) {
          s += px[i]!;
          q += px[i]! * px[i]!;
        }
        return Math.sqrt(q / n - (s / n) ** 2);
      },
      [strength, summer] as const,
    );
  const clear = await spread(0);
  const fog = await spread(1);
  console.log(
    `[look] overview: contrast ${clear.toFixed(1)} on a clear morning, ${fog.toFixed(1)} in full fog`,
  );
  // It was a blank sheet, a tenth of a clear morning's; fog still takes some of it.
  expect(fog).toBeGreaterThan(clear * 0.3);
  expect(fog).toBeLessThan(clear);
});

test('an earthquake stops shaking the view when the game is paused', async ({ page }) => {
  test.setTimeout(300_000);
  await openGame(page, '&seed=x&sandbox=1');
  await page.evaluate(async () => {
    const g = window.__game!;
    g.setCamera({ x: 700, z: 900, distance: 420, yaw: 0, tilt: 0.3 });
    const r = await g.dispatch({ type: 'disaster', kind: 'earthquake', at: { x: 700, z: 900 }, size: 7 });
    if (!r.ok) throw new Error(r.reason);
    // Into the middle of it, a few ticks at a time as a playing game goes.
    await g.advance(3);
    await g.waitFrames(1);
  });
  const quake = await page.evaluate(() => window.__game!.getDisasters().active.map((d) => d.kind));
  expect(quake).toContain('earthquake');
  const moved = await page.evaluate(async () => {
    const g = window.__game!;
    await g.waitFrames(2);
    const xs: number[] = [];
    for (let i = 0; i < 12; i++) {
      await g.waitFrames(1);
      const p = g.worldToScreen(700, 900);
      xs.push(p.x, p.y);
    }
    return Math.max(...xs.map((v, i) => Math.abs(v - xs[i % 2]!)));
  });
  expect(moved).toBeLessThan(0.01);
});

test.describe('with less motion asked for', () => {
  test('the tutorial’s ring and arrow stand still', async ({ page }) => {
    test.setTimeout(300_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // (A town in play at High is a few frames a minute in software.)
    await page.addInitScript(() =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({
          quality: 'low',
          shadows: false,
          graphicsChecked: true,
          reportsNotice: true,
          tips: false,
        }),
      ),
    );
    await page.goto('./?lesson=traffic');
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
    const ring = page.locator('[data-guide]').first();
    const next = page.getByTestId('tutorial-next');
    for (let i = 0; i < 6 && !(await ring.isVisible()); i++) {
      if (await next.isVisible()) await next.click();
      await page.waitForTimeout(500);
    }
    await expect(ring).toBeVisible();
    await expect(ring).toHaveCSS('animation-name', 'none');
    await expect(ring).not.toHaveCSS('box-shadow', 'none');
    const arrow = page.locator('.guide-pointer').first();
    await expect(arrow).toBeVisible();
    await expect(arrow).toHaveCSS('animation-name', 'none');
  });
});

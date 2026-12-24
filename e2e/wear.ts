import { expect, type Page } from '@playwright/test';
import { blackShare, clickMain } from './helpers';
import { frames, settings } from './ui';

/** What the tests of a town's colours (`paints.spec.ts`) and of what it is dressed up with (`dress-up.spec.ts`) share. */

export type Box = { x: number; y: number; width: number; height: number };

/** The menu's demo town, stopped at one in the afternoon, seen from where most homes are. */
export async function town(
  page: Page,
  extra: Record<string, unknown> = {},
): Promise<{ x: number; z: number }> {
  await settings(page, { reportsNotice: true, ...extra });
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000 });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page.getByTestId('import-file').setInputFiles('public/demo.citybloom'),
  ]);
  await page.waitForFunction(
    () => window.__game?.ready === true && window.__game.getShell().mode === 'play',
    null,
    { timeout: 180_000 },
  );
  const at = await page.evaluate(async () => {
    const g = window.__game!;
    g.setSpeed(0);
    g.setHour(13);
    // Where the homes stand closest.
    const homes = (await g.getBuildings()).filter((b) => b.zone === 1 && b.state === 1);
    const near = (h: { x: number; z: number }) =>
      homes.filter((o) => Math.abs(o.x - h.x) < 70 && Math.abs(o.z - h.z) < 70).length;
    const { x, z } = homes.reduce((best, h) => (near(h) > near(best) ? h : best));
    return { x, z };
  });
  await look(page, at, 200);
  // (A month's notices go by themselves, and would be in the pictures.)
  for (const id of ['toast', 'sticker-note'])
    await expect(page.getByTestId(id)).toHaveCount(0, { timeout: 60_000 });
  return at;
}
export const look = async (page: Page, at: { x: number; z: number }, distance: number) => {
  await page.evaluate((p) => window.__game!.setCamera({ ...p, yaw: 0.4, tilt: 0.25 }), { ...at, distance });
  await frames(page, 6);
};

/** The part of the map nothing covers, as a picture without a black building in it. */
export async function picture(page: Page, clip: Box): Promise<string> {
  const png = await page.screenshot({ clip });
  expect(await blackShare(page, png)).toBeLessThan(0.02);
  return `data:image/png;base64,${png.toString('base64')}`;
}
/** The share of a picture that has plainly changed colour in another. */
export const changed = (page: Page, a: string, b: string): Promise<number> =>
  page.evaluate(
    async ([a, b]) => {
      const [p, q] = await Promise.all(
        [a!, b!].map(async (src) => {
          const img = new Image();
          img.src = src;
          await img.decode();
          const c = document.createElement('canvas');
          [c.width, c.height] = [img.naturalWidth, img.naturalHeight];
          const x = c.getContext('2d')!;
          x.drawImage(img, 0, 0);
          return x.getImageData(0, 0, c.width, c.height).data;
        }),
      );
      let n = 0;
      for (let i = 0; i < p!.length; i += 4)
        if ([0, 1, 2].reduce((s, k) => s + Math.abs(p![i + k]! - q![i + k]!), 0) > 60) n++;
      return n / (p!.length / 4);
    },
    [a, b],
  );

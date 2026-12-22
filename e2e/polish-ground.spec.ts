import { expect, test, type Page } from '@playwright/test';
import { openGame, watchErrors } from './helpers';
import { untilHour } from './ui';

/**
 * The ground on screen (polish update): what only a finished frame can show. Zoned squares read at
 * night and in a storm while the zoning tool is out, and the city limit is one line over water.
 * (The shapes themselves are measured in tests/roadGround, zoneGround, lotGround and streetLamps.)
 */

/** Luminance contrast of the ground at some points with one thing drawn there and without it. */
function contrastOf(page: Page, group: string, points: { x: number; z: number }[]): Promise<number> {
  return page.evaluate(
    async ([group, points]) => {
      const g = window.__game!;
      const canvas = document.querySelector('canvas')!;
      const box = canvas.getBoundingClientRect();
      const lum = (px: Uint8Array, x: number, z: number) => {
        const p = g.worldToScreen(x, z);
        const cx = Math.round(((p.x - box.left) / box.width) * canvas.width);
        const cy = canvas.height - 1 - Math.round(((p.y - box.top) / box.height) * canvas.height);
        let sum = 0;
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++) {
            const i = ((cy + dy) * canvas.width + cx + dx) * 4;
            const lin = [0, 1, 2].map((k) => {
              const c = px[i + k]! / 255;
              return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
            });
            sum += 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
          }
        return sum / 25;
      };
      const on = g.framePixels();
      g.showGroup(group, false);
      const off = g.framePixels();
      g.showGroup(group, true);
      const ratios = points
        .map(({ x, z }) => {
          const a = lum(on, x, z) + 0.05;
          const b = lum(off, x, z) + 0.05;
          return Math.max(a, b) / Math.min(a, b);
        })
        .sort((a, b) => a - b);
      return ratios[Math.floor(ratios.length / 2)]!;
    },
    [group, points] as const,
  );
}

test('zoned squares read while zoning on a stormy night, as they do by day', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await openGame(page, '&seed=ground&preset=river&sandbox=1&disasters=0');
  const z = await page.evaluate(async () => {
    const g = window.__game!;
    const z = (await g.getState()).highwayZ;
    await g.dispatch({
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: 24, z },
        { x: 344, z },
      ],
    });
    await g.dispatch({
      type: 'zone',
      zone: 'R',
      area: {
        kind: 'brush',
        points: [
          { x: 60, z: z - 20 },
          { x: 320, z: z - 20 },
        ],
        radius: 20,
      },
    });
    g.setCamera({ x: 190, z: z - 10, distance: 190, yaw: 0, tilt: 0.5 });
    return z;
  });
  await page.getByTestId('tool-zone').click();
  // Cells of the front rows, away from the gaps between them; and the free ones over the road.
  const row = (dz: number) => Array.from({ length: 21 }, (_, k) => ({ x: 130 + k * 5.7, z: z + dz }));
  const light = async (hour: number, storm: boolean) => {
    await untilHour(page, hour);
    await page.evaluate(async (storm) => {
      const g = window.__game!;
      g.setWeatherLook(
        storm
          ? { kind: 'storm', strength: 1, wet: 1, snow: 0 }
          : { kind: 'clear', strength: 0, wet: 0, snow: 0 },
      );
      await g.waitFrames(4);
    }, storm);
    return {
      zoned: await contrastOf(page, 'zones', row(-18)),
      free: await contrastOf(page, 'zones', row(18)),
    };
  };
  const day = await light(13, false);
  const night = await light(23, false);
  const storm = await light(23.2, true);
  for (const dark of [night, storm]) {
    expect(dark.zoned).toBeGreaterThan(1.35);
    expect(dark.free).toBeGreaterThan(1.2);
  }
  // By day they are what they were.
  expect(day.free).toBeGreaterThan(1.1);
  errs.check();
});

test('the city limit is one line where it crosses the sea', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await openGame(page, '&seed=b&preset=coast');
  await untilHour(page, 13);
  const lines = await page.evaluate(async () => {
    const g = window.__game!;
    // (Under cloud: by clear day the sun's glitter on the water would count as lines too.)
    g.setWeatherLook({ kind: 'cloudy', strength: 1, wet: 0, snow: 0 });
    g.showGroup('icons', false);
    // Out over the bay, the map's edge running across the view, its bed well under water.
    g.setCamera({ x: 1950, z: 1950, distance: 700, yaw: 2.4, tilt: -0.1 });
    await g.waitFrames(4);
    const canvas = document.querySelector('canvas')!;
    const px = g.framePixels();
    const w = canvas.width;
    const counts: number[] = [];
    // Bright narrow runs along rows of the frame's middle, against the water a little either side (a glint
    // on the water is a pixel or two wide, the line several).
    for (let y = Math.round(canvas.height * 0.08); y < canvas.height * 0.4; y += 6) {
      const at = (x: number) => px[(y * w + x) * 4]!;
      let runs = 0;
      let wide = 0;
      for (let x = 60; x < w - 60; x++) {
        const lit = at(x) - Math.min(at(x - 9), at(x + 9)) > 12;
        wide = lit ? wide + 1 : 0;
        if (wide === 4) runs++;
      }
      counts.push(runs);
    }
    return { counts, deep: g.heightAt(2040, 1800) };
  });
  expect(lines.deep).toBeLessThan(-1);
  const one = lines.counts.filter((n) => n === 1).length;
  expect(one / lines.counts.length, JSON.stringify(lines.counts)).toBeGreaterThan(0.8);
  errs.check();
});

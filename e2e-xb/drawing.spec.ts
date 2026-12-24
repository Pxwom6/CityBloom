import { expect, test } from '@playwright/test';
import { build, type Rolldown } from 'vite';
import { blocksOfBuildings } from '../tests/drawing/browserEntry';

/**
 * A city's buildings come out of every browser as they go in: Safari's engine once lost where they stand, after
 * some two thousand of them (`Arrays.pushLook`), and most of a town was gone from an iPhone with no word of it.
 */
const BLOCKS = 600;

/** Built as the game is: a browser's mistake with one bundler's code needn't be one with another's. */
async function bundle(): Promise<string> {
  const out = await build({
    configFile: false,
    logLevel: 'error',
    build: {
      write: false,
      lib: { entry: 'tests/drawing/browserEntry.ts', formats: ['iife'], name: 'drawing' },
    },
  });
  return ((Array.isArray(out) ? out[0]! : out) as Rolldown.RolldownOutput).output[0].code;
}

test('seven thousand buildings stand where Node puts them', async ({ page, browserName }) => {
  const want = blocksOfBuildings(BLOCKS);
  expect(want.bad).toBe(0);
  await page.goto('about:blank');
  await page.addScriptTag({ content: await bundle() });
  for (let again = 0; again < 2; again++) {
    const got = await page.evaluate(
      (n) => (globalThis as unknown as { blocksOfBuildings: typeof blocksOfBuildings }).blocksOfBuildings(n),
      BLOCKS,
    );
    expect(got, browserName).toEqual(want);
  }
});

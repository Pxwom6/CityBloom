import { expect, test } from '@playwright/test';
import { buildSync } from 'esbuild';
import { played, storyOf } from '../tests/park/thumbs';

/**
 * One round of the dodgems from the same thumbs in every browser (docs/plans/theme-park.md, "The dodgems"): every page
 * reckons all the cars by itself, so a last digit that is another one in Safari would be another score there.
 */
const ROUNDS = [
  [1, 0],
  [2, 1],
  [3, 2],
  [4, 5],
  [5, 8],
] as const;

const bundle = buildSync({
  stdin: {
    contents: `import { played, storyOf } from './tests/park/thumbs';
      globalThis.dodgems = (rounds) => rounds.map(([seed, n]) => storyOf(played(seed, n)));`,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  ...{ bundle: true, format: 'iife', write: false, target: 'es2022', logLevel: 'silent' },
}).outputFiles[0]!.text;

test('the dodgems come to the same number from the same thumbs as in Node', async ({ page, browserName }) => {
  const want = ROUNDS.map(([seed, n]) => storyOf(played(seed, n)));
  await page.goto('about:blank');
  await page.addScriptTag({ content: bundle });
  const got = await page.evaluate(
    (rounds) => (globalThis as unknown as { dodgems: (r: typeof rounds) => string[] }).dodgems(rounds),
    ROUNDS,
  );
  console.log(`[xb] ${browserName}: ${got[4]}`);
  expect(got).toEqual(want);
});

import { expect, test } from '@playwright/test';
import { build, type Rolldown } from 'vite';
import { loadRecipes } from '../scripts/kit/recipes';
import type { BakedModel } from '../src/models/baked';
import { makeDesign } from '../src/models/kit/design';
import { targetOf } from '../src/models/spec';
import { blocksOfBuildings, dressedUp } from '../tests/drawing/browserEntry';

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

/** Typed arrays as plain ones, to be sent to a page and made up again there. */
type Sent = { [k in keyof BakedModel]: BakedModel[k] | { of: string; list: number[] } };
const sent = (m: BakedModel): Sent =>
  Object.fromEntries(
    Object.entries(m).map(([k, v]) => [
      k,
      ArrayBuffer.isView(v) ? { of: v.constructor.name, list: [...(v as Uint8Array)] } : (v as unknown),
    ]),
  ) as Sent;

test('buildings are dressed up alike', async ({ page, browserName }) => {
  const designs = (
    await loadRecipes(['R001', 'R013', 'R023-2', 'R113', 'R211', 'C013', 'C113', 'I011', 'I111'])
  ).map((r) => {
    const { kind, def, design } = targetOf(r.id)!;
    return makeDesign(r, { kind, def, design });
  });
  const want = dressedUp(designs);
  expect(new Set(want.map((w) => w.split(' ').at(-1))).size).toBe(want.length);
  await page.goto('about:blank');
  await page.addScriptTag({ content: await bundle() });
  const got = await page.evaluate((list) => {
    const back = list.map((m) =>
      Object.fromEntries(
        Object.entries(m).map(([k, v]) => {
          const a = v as { of?: string; list?: number[] } | null;
          if (!a || typeof a !== 'object' || !a.of || !a.list) return [k, v];
          const Of = (globalThis as unknown as Record<string, { from(l: number[]): unknown }>)[a.of]!;
          return [k, Of.from(a.list)];
        }),
      ),
    );
    return (globalThis as unknown as { dressedUp: (m: unknown) => string[] }).dressedUp(back);
  }, designs.map(sent));
  expect(got, browserName).toEqual(want);
});

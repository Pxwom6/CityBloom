import { expect, test } from '@playwright/test';
import { createServer, build, type Rolldown } from 'vite';
import type { roomsAsTold } from '../tests/inside/browserEntry';

/**
 * The same building has the same room for everybody, whatever they play in: its furniture, its paint and who is
 * sitting where are told from the city, never from the browser (docs/plans/inside.md).
 */
async function bundle(): Promise<string> {
  const out = await build({
    configFile: false,
    logLevel: 'error',
    build: { write: false, lib: { entry: 'tests/inside/browserEntry.ts', formats: ['iife'], name: 'rooms' } },
  });
  return ((Array.isArray(out) ? out[0]! : out) as Rolldown.RolldownOutput).output[0].code;
}

/** Node's own answer, through Vite, which gathers the rooms' files as the game's build does. */
async function wanted(): Promise<string[]> {
  const server = await createServer({
    configFile: false,
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  });
  try {
    const m = (await server.ssrLoadModule('/tests/inside/browserEntry.ts')) as {
      roomsAsTold: typeof roomsAsTold;
    };
    return m.roomsAsTold();
  } finally {
    await server.close();
  }
}

test('every room comes out as it does in Node', async ({ page, browserName }) => {
  const want = await wanted();
  expect(want.length).toBeGreaterThan(100);
  await page.goto('about:blank');
  await page.addScriptTag({ content: await bundle() });
  const got = await page.evaluate(() =>
    (globalThis as unknown as { roomsAsTold: typeof roomsAsTold }).roomsAsTold(),
  );
  expect(got.length, browserName).toBe(want.length);
  got.forEach((line, i) => expect(line, browserName).toBe(want[i]));
});

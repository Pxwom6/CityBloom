// Dev (paints, dressing up): what a paint, or something to dress up in (`dress:winter`), costs a page. A saved city is opened as built and in each paint, turn and turn about:
// how long it takes to open, what the page holds once the whole city, a quarter and a street have been looked at
// (JavaScript heap after a collection, and the geometry handed to the GPU), and what a frame costs. Then, on a phone
// of a quarter of this computer's speed, how long a change of paint takes and its slowest frames.
// Usage: npx tsx scripts/dev/paintcost.ts <city> [--dist dist-test] [--paints none,seaside,…] [--times 3]
//          [--port 4503] [--repaint] [--quality high]
//          npx tsx scripts/dev/paintcost.ts <city> --paints none,dress:winter,dress:blossom
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { chromium, devices, type Page } from '@playwright/test';
import { decodeSave, encodeSave } from '../../src/client/saves';
import type { DressId } from '../../src/data/dress';
import { PAINTS, type PaintId } from '../../src/data/paints';
import { Sim } from '../../src/sim/sim';
// @ts-expect-error (a plain script)
import { clickMain } from './menu.mjs';

const argv = process.argv.slice(2);
const flag = (name: string, d: string) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1]! : d;
};
const PORT = Number(flag('port', '4503'));
const paints = flag('paints', ['none', ...PAINTS.map((p) => p.id)].join(',')).split(',');
const times = Number(flag('times', '3'));
const repaint = argv.includes('--repaint');
const quality = flag('quality', repaint ? 'phone' : 'high');
const base = `http://127.0.0.1:${PORT}/`;

const save = decodeSave(new Uint8Array(readFileSync(argv[0]!)));
const painted = (paint: string): Buffer => {
  const sim = Sim.fromSave(structuredClone(save));
  const [kind, set] = paint.split(':');
  if (set && kind === 'dress') sim.dispatch({ type: 'setDress', dress: set as DressId });
  else if (paint !== 'none') sim.dispatch({ type: 'setPaint', paint: paint as PaintId });
  return Buffer.from(encodeSave(sim.save()));
};

const server = spawn(
  'npx',
  [
    'vite',
    'preview',
    '--outDir',
    flag('dist', 'dist-test'),
    '--port',
    `${PORT}`,
    '--strictPort',
    '--host',
    '127.0.0.1',
  ],
  { stdio: 'ignore', detached: true },
);
const browser = await chromium.launch({ args: ['--use-angle=metal', '--js-flags=--expose-gc'] });
const median = (list: number[]) => [...list].sort((a, b) => a - b)[list.length >> 1]!;
const ready = (page: Page) =>
  page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });

try {
  for (let t = 0; t < 120; t++) {
    if (
      await fetch(base).then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await new Promise((r) => setTimeout(r, 250));
  }
  const context = await browser.newContext({
    ...(repaint ? devices['iPhone 13 landscape'] : { viewport: { width: 1440, height: 900 } }),
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => e.message.includes('localStorage') || console.log(`page error: ${e.message}`));
  await page.addInitScript(
    (q) =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({
          tips: false,
          graphicsChecked: true,
          reportsNotice: true,
          timelapse: false,
          quality: q,
        }),
      ),
    quality,
  );
  // (tsx names the functions it compiles with a helper the page hasn't got.)
  await page.addInitScript('globalThis.__name = (f) => f');
  const cdp = await context.newCDPSession(page);
  /** Import a city, and the address it opens at from then on. */
  const store = async (file: Buffer): Promise<string> => {
    await page.goto(base);
    await clickMain(page, 'main-load');
    await Promise.all([
      page.waitForURL(/\?load=/),
      page
        .getByTestId('import-file')
        .setInputFiles({ name: 'c.citybloom', mimeType: 'application/gzip', buffer: file }),
    ]);
    const url = page.url();
    await ready(page);
    return url.includes('paused') ? url : `${url}&paused=1`;
  };

  if (repaint) {
    await store(painted('none'));
    await page.evaluate(() => {
      window.__game!.setSpeed(0);
      window.__game!.setCamera('city');
    });
    await page.evaluate(() => window.__game!.waitFrames(20));
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    for (const paint of paints) {
      const r = await page.evaluate(async (paint) => {
        const g = window.__game!;
        const frames: number[] = [];
        let last = performance.now();
        let on = true;
        const tick = (t: number) => {
          frames.push(t - last);
          last = t;
          if (on) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        await new Promise((r) => setTimeout(r, 2000));
        const still = frames.splice(0).slice(5);
        const from = performance.now();
        const set = paint.startsWith('dress:') ? paint.slice(6) : null;
        if (!set) g.tryPaint(paint === 'none' ? null : (paint as never));
        g.tryDress((set ?? undefined) as never);
        while (performance.now() - from < 60_000) {
          await new Promise((r) => setTimeout(r, 50));
          if (!g.getPaint().busy && (!set || g.getDress().worn[set])) break;
        }
        const took = performance.now() - from;
        on = false;
        const s = [...frames].sort((a, b) => b - a);
        const usual = [...still].sort((a, b) => a - b);
        return {
          took,
          frames: frames.length,
          worst: s.slice(0, 3),
          p95: s[Math.floor(s.length * 0.05)]!,
          usual: usual[usual.length >> 1]!,
          usualWorst: usual.at(-1)!,
        };
      }, paint);
      const f = (n: number) => n.toFixed(0);
      console.log(
        `${paint.padEnd(14)} up in ${(r.took / 1000).toFixed(1)} s over ${r.frames} frames: worst ${r.worst.map(f).join(', ')} ms, ` +
          `p95 ${f(r.p95)} ms (before: ${f(r.usual)} ms, at worst ${f(r.usualWorst)})`,
      );
    }
  } else {
    const urls = new Map<string, string>();
    for (const paint of paints) urls.set(paint, await store(painted(paint)));
    const got = new Map(paints.map((p) => [p, [] as Record<string, number>[]]));
    for (let k = 0; k < times; k++)
      for (const paint of k % 2 ? [...paints].reverse() : paints) {
        // (A page of its own each time: nothing left of the last.)
        await page.goto('about:blank');
        const from = Date.now();
        await page.goto(urls.get(paint)!, { waitUntil: 'commit' });
        await ready(page);
        await page.evaluate(() => window.__game!.waitFrames(3));
        const open = Date.now() - from;
        const rest = await page.evaluate(async () => {
          const g = window.__game!;
          g.setSpeed(0);
          for (const view of ['overview', 'city', 'street'] as const) {
            g.setCamera(view);
            await g.waitFrames(40);
          }
          g.setCamera('city');
          await g.waitFrames(40);
          const f = await g.recordFrames(1500);
          const groups = g.memoryBreakdown();
          return {
            work: [...f.work].sort((a, b) => a - b)[f.work.length >> 1]!,
            gpu: groups.reduce((s, x) => s + x.gpu, 0),
            kept: groups.reduce((s, x) => s + x.cpu, 0),
          };
        });
        await cdp.send('HeapProfiler.collectGarbage');
        const { usedSize, backingStorageSize = 0 } = (await cdp.send('Runtime.getHeapUsage')) as {
          usedSize: number;
          backingStorageSize?: number;
        };
        got
          .get(paint)!
          .push({ open, heap: usedSize / 1048576, arrays: backingStorageSize / 1048576, ...rest });
      }
    const of = (paint: string, k: string) => median(got.get(paint)!.map((r) => r[k]!));
    for (const paint of paints) {
      const against = (k: string, digits: number) => {
        const [v, b] = [of(paint, k), of(paints[0]!, k)];
        return `${v.toFixed(digits)} (${v >= b ? '+' : ''}${((100 * (v - b)) / b).toFixed(1)} %)`;
      };
      console.log(
        `${paint.padEnd(14)} open ${against('open', 0)} ms, heap ${against('heap', 1)} MB, arrays ${against('arrays', 1)} MB, ` +
          `on the GPU ${against('gpu', 1)} MB, a frame's work ${against('work', 2)} ms`,
      );
    }
  }
} finally {
  await browser.close();
  process.kill(-server.pid!);
}
process.exit(0);

// Does anything grow without end (City Life's last round)? An hour of play at 3x, which is sixty game months, in a
// saved city: each month a stretch of it runs at 3x with the camera on the move and every panel opened and
// closed, and the rest is played at once. After the rubbish has been collected it writes down the page's and
// the sim worker's heaps, the elements and listeners in the page, what the graphics card holds and the number
// of geometries, textures and shader programs, and at the end how fast each has grown over the second half.
// Usage: npm run build:test && node scripts/dev/hour.mjs <save> [--months 60] [--run 8] [--quality phone]
//          [--device "iPhone 13"] [--gpu] [--json out.json]
//   --run: seconds of each month played as they pass; --gpu: headless on the Mac's own graphics (Metal)
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { chromium, devices } from 'playwright';
import { clickMain } from './menu.mjs';

const arg = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const save = process.argv[2];
const months = Number(arg('months', '60'));
const run = Number(arg('run', '8'));
const quality = arg('quality', 'phone');
const device = arg('device', 'iPhone 13');
const PORT = Number(process.env.PORT || 4191);
const dist = process.env.DIST || 'dist-test';
const server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', String(PORT), '--strictPort'], {
  stdio: 'ignore',
  detached: true,
});
process.on('exit', () => {
  try {
    process.kill(-server.pid);
  } catch {
    /* gone */
  }
});
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(`http://localhost:${PORT}/`)).ok) break;
  } catch {
    /* not yet */
  }
  await new Promise((r) => setTimeout(r, 250));
}
const browser = await chromium.launch({
  args: process.argv.includes('--gpu')
    ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']
    : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
const mb = (b) => Math.round((b / 1048576) * 10) / 10;
try {
  const ctx = await browser.newContext(device === 'none' ? {} : { ...devices[device] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((quality) => {
    localStorage.setItem(
      'citybloom.settings',
      JSON.stringify({
        tips: false,
        graphicsChecked: true,
        crashReports: false,
        reportsNotice: true,
        quality,
        shadows: quality === 'high' || quality === 'medium',
        drawDistance: quality === 'high' ? 'medium' : 'near',
      }),
    );
    // Bytes handed to the graphics card and not given back.
    let bytes = 0;
    const sizes = new Map();
    const P = WebGL2RenderingContext.prototype;
    const { bufferData, deleteBuffer } = P;
    P.bufferData = function (target, src, ...rest) {
      const b = this.getParameter(target === 0x8893 ? 0x8895 : 0x8894);
      const n = typeof src === 'number' ? src : (src?.byteLength ?? 0);
      bytes += n - (sizes.get(b) ?? 0);
      sizes.set(b, n);
      return bufferData.call(this, target, src, ...rest);
    };
    P.deleteBuffer = function (b) {
      bytes -= sizes.get(b) ?? 0;
      sizes.delete(b);
      return deleteBuffer.call(this, b);
    };
    window.__buffers = () => ({ bytes, n: sizes.size });
  }, quality);
  const cdp = await ctx.newCDPSession(page);
  const workers = [];
  cdp.on('Target.attachedToTarget', (e) => {
    if (e.targetInfo.type === 'worker') workers.push(e.sessionId);
  });
  await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: false });
  const ask = (session, method) =>
    new Promise((resolve) => {
      const id = Math.floor(Math.random() * 1e9);
      const on = (e) => {
        const m = e.sessionId === session ? JSON.parse(e.message) : {};
        if (m.id !== id) return;
        cdp.off('Target.receivedMessageFromTarget', on);
        resolve(m.result ?? {});
      };
      cdp.on('Target.receivedMessageFromTarget', on);
      setTimeout(() => resolve({}), 20_000);
      void cdp
        .send('Target.sendMessageToTarget', { sessionId: session, message: JSON.stringify({ id, method }) })
        .catch(() => resolve({}));
    });
  await page.goto(`http://localhost:${PORT}/`);
  await clickMain(page, 'main-load', { timeout: 180_000 });
  await Promise.all([
    page.waitForURL(/\?load=/, { timeout: 180_000 }),
    page.getByTestId('import-file').setInputFiles(save),
  ]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 300_000,
  });
  await cdp.send('Performance.enable');
  /** Everything counted, once the rubbish has gone. */
  const look = async (month) => {
    for (let k = 0; k < 2; k++) {
      await cdp.send('HeapProfiler.collectGarbage');
      for (const w of workers) await ask(w, 'HeapProfiler.collectGarbage');
    }
    const heap = await cdp.send('Runtime.getHeapUsage');
    const { metrics } = await cdp.send('Performance.getMetrics');
    const of = (n) => metrics.find((m) => m.name === n)?.value ?? 0;
    const sims = [];
    for (const w of workers) sims.push(mb((await ask(w, 'Runtime.getHeapUsage')).usedSize ?? 0));
    const own = await page.evaluate(async () => {
      const g = window.__game;
      const st = await g.getState();
      const parts = g.memoryBreakdown();
      return {
        population: st.population,
        buffers: window.__buffers(),
        scene: Math.round(parts.reduce((n, p) => n + p.gpu, 0) * 10) / 10,
        geometries: parts.reduce((n, p) => n + p.geometries, 0),
        parts: Object.fromEntries(parts.map((p) => [p.name, p.gpu])),
        saved: Object.keys(localStorage).reduce((n, k) => n + (localStorage.getItem(k)?.length ?? 0), 0),
      };
    });
    return {
      month,
      page: mb(heap.usedSize),
      sim: sims.reduce((a, b) => a + b, 0),
      nodes: of('Nodes'),
      listeners: of('JSEventListeners'),
      gpu: mb(own.buffers.bytes),
      buffers: own.buffers.n,
      ...own,
    };
  };
  const rows = [];
  const say = (r) =>
    console.log(
      `month ${String(r.month).padStart(2)}: ${r.population} residents | heap page ${r.page} sim ${r.sim} MB | ${r.nodes} elements, ${r.listeners} listeners | buffers ${r.gpu} MB in ${r.buffers} | scene ${r.scene} MB, ${r.geometries} geometries | kept ${Math.round(r.saved / 1024)} KB`,
    );
  rows.push(await look(0));
  say(rows[0]);
  for (let m = 1; m <= months; m++) {
    const r = await page.evaluate(
      async ({ m, run }) => {
        const g = window.__game;
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const from = (await g.getState()).tick;
        const press = (id) => {
          const el = document.querySelector(`[data-testid="${id}"]`);
          el?.click();
          return !!el;
        };
        const until = performance.now() + run * 1000;
        const opened = [];
        g.setSpeed(3);
        g.setCamera(['overview', 'city', 'street'][m % 3]);
        const ids = [
          'people',
          'paper',
          'stickers',
          'city',
          'history',
          'region',
          'budget',
          'advisors',
          'notifications',
        ];
        for (const id of ids) {
          if (performance.now() > until) break;
          if (!document.querySelector(`[data-testid="open-${id}"]`)) press('more-open');
          await wait(60);
          if (press(`open-${id}`)) {
            await wait(run * 60);
            opened.push(id);
            for (const t of document.querySelectorAll('aside.panel [role="tab"], aside.panel .tabs button')) {
              t.click();
              await wait(30);
            }
            document.querySelector('aside.panel button[aria-label="Close"]')?.click();
          }
        }
        g.setCamera(['street', 'overview', 'city'][m % 3]);
        while (performance.now() < until) await wait(100);
        g.setSpeed(0);
        const played = (await g.getState()).tick - from;
        if (played < 1440) await g.advance(1440 - played);
        await g.waitFrames(5);
        return { opened, played };
      },
      { m, run },
    );
    if (m === 1) console.log(`panels: ${r.opened.join(', ')}; ${r.played} ticks of a month as they pass`);
    if (m % 5 === 0 || m === months) {
      rows.push(await look(m));
      say(rows.at(-1));
    }
  }
  const half = rows.filter((r) => r.month >= months / 2);
  const slope = (k) => {
    const n = half.length;
    const mx = half.reduce((a, r) => a + r.month, 0) / n;
    const my = half.reduce((a, r) => a + r[k], 0) / n;
    const v = half.reduce((a, r) => a + (r.month - mx) ** 2, 0) || 1;
    return (half.reduce((a, r) => a + (r.month - mx) * (r[k] - my), 0) / v) * months;
  };
  console.log('\ngrowth over an hour, from the second half of it:');
  for (const k of [
    'population',
    'page',
    'sim',
    'nodes',
    'listeners',
    'gpu',
    'buffers',
    'geometries',
    'saved',
  ])
    console.log(`  ${k.padEnd(11)} ${slope(k).toFixed(1).padStart(9)}  (${rows[0][k]} -> ${rows.at(-1)[k]})`);
  const parts = Object.keys(rows.at(-1).parts)
    .map((k) => [k, rows.at(-1).parts[k] - (rows[1]?.parts[k] ?? 0)])
    .filter(([, d]) => Math.abs(d) >= 0.5)
    .sort((a, b) => b[1] - a[1]);
  console.log(
    `  scene parts that changed (MB): ${parts.map(([k, d]) => `${k} ${d.toFixed(1)}`).join(', ') || 'none'}`,
  );
  if (errors.length) console.log(`errors: ${errors.slice(0, 5).join(' | ')}`);
  const json = arg('json', '');
  if (json) writeFileSync(json, JSON.stringify(rows, null, 1));
} finally {
  await browser.close();
}
process.exit(0);

// Pictures of the street's jobs, each played for real by a plain driver (`__game.street.pilot`): the offers by the kerb,
// the ride, the hose, the robber and the cards at the end.
// Usage: npx vite build --mode test --outDir dist-street-jobs && node scripts/dev/streetjobshot.mjs <out>
//   [--only idle,taxi,delivery,fire,chase] [--device phone|upright|laptop] [--hour 13] [--city Saves/Ashton.citybloom]
//   [--at x,z] [--port 4250] [--dist dist-street-jobs] [--quality phone]
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright';
import { clickMain } from './menu.mjs';

const out = process.argv[2] ?? 'shots';
const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const device = flag('device', 'phone');
const phone = device !== 'laptop';
const only = flag('only', 'idle,taxi,delivery,fire,chase').split(',');
const PORT = Number(flag('port', '4250'));
const [width, height] = { phone: [874, 402], upright: [402, 874], laptop: [1280, 800] }[device];
const quality = flag('quality', phone ? 'phone' : 'high');
mkdirSync(out, { recursive: true });
const args = ['vite', 'preview', '--outDir', flag('dist', 'dist-street-jobs'), '--host', '127.0.0.1'];
const server = spawn('npx', [...args, '--port', `${PORT}`, '--strictPort'], {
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
for (let k = 0; k < 60; k++) {
  if (await fetch(`http://127.0.0.1:${PORT}/`).catch(() => null)) break;
  await new Promise((r) => setTimeout(r, 300));
}
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
try {
  const { defaultBrowserType: _b, viewport: _v, ...iphone } = devices['iPhone 13'];
  const size = { viewport: { width, height } };
  const ctx = await browser.newContext(
    phone ? { ...iphone, ...size, screen: { width, height } } : { ...size, deviceScaleFactor: 1.5 },
  );
  const page = await ctx.newPage();
  if (phone) {
    // (The owner's: an island at the left, a home bar at the foot.)
    const insets =
      device === 'phone'
        ? { left: 62, right: 62, bottom: 20, top: 0 }
        : { top: 59, bottom: 34, left: 0, right: 0 };
    await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets });
  }
  page.on('pageerror', (e) => console.log('page error:', e.message));
  page.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
  await page.addInitScript((s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)), {
    ...{ tips: false, graphicsChecked: true, crashReports: false, reportsNotice: true, streetCard: true },
    ...{ quality, shadows: quality === 'high' || quality === 'medium' },
    drawDistance: phone ? 'near' : 'medium',
  });
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await clickMain(page, 'main-load', { timeout: 120_000 });
  const city = flag('city', 'Saves/Ashton.citybloom');
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(city)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await page.evaluate(
    async ({ h, at }) => {
      const g = window.__game;
      g.setSpeed(0);
      const now = ((await g.getState()).tick + 7 * 60) % 1440;
      await g.advance((h * 60 - now + 1440) % 1440 || 1);
      const [x, z] = at ? at.split(',').map(Number) : [];
      const spot = at ? { x, z } : g.street.spot(3);
      g.setCamera({ x: spot.x, z: spot.z, distance: 260, yaw: 0.4, tilt: 0 });
      await g.waitFrames(20);
      g.setSpeed(1);
      await g.street.goDown(spot);
    },
    { h: Number(flag('hour', '13')), at: flag('at', '') },
  );
  const until = (f, arg = null, timeout = 150_000) =>
    page.waitForFunction(f, arg, { timeout, polling: 60 }).then(
      () => true,
      () => (console.log('never:', `${f}`.slice(0, 120)), false),
    );
  const shot = async (name) => {
    await page.screenshot({ path: `${out}/${name}.png` });
    const s = await page.evaluate(() => window.__game.street.jobs());
    console.log(name, s.kind, s.line, `coins ${s.coins}`, s.way && `${Math.round(s.way.left)} m`);
  };
  const wait = (ms) => page.waitForTimeout(ms);
  const jobs = () => page.evaluate(() => window.__game.street.jobs());
  await until(() => window.__game.street.now()?.phase === 'on');
  await wait(1500);

  if (only.includes('idle')) {
    await shot('idle');
    await page.getByTestId('jobs-open').click();
    await wait(300);
    await shot('list');
    await page.getByTestId('jobs-open').click();
    const s = await jobs();
    console.log('waiting', s.waiting.map((w) => `${w.kind} at ${w.stop.name}`).join(', '));
    // Beside each of those who wait, a little way off.
    for (const w of s.waiting.slice(0, 3)) {
      const { px, pz, faces } = w.stop;
      const at = [px + Math.cos(faces + 0.9) * 5, pz + Math.sin(faces + 0.9) * 5];
      await page.evaluate(([x, z, h]) => window.__game.street.put(x, z, h), [...at, faces + 0.9 + Math.PI]);
      await wait(900);
      await shot(`offer-${w.kind}`);
    }
  }
  const pilot = (yes) => page.evaluate((y) => window.__game.street.pilot(y), yes);
  const done = async (kind) => {
    await until(() => window.__game.street.jobs().card);
    await wait(900);
    await shot(`${kind}-card`);
    const { result } = await jobs();
    console.log(kind, JSON.stringify(result));
    await pilot(false);
    await page.getByTestId('jobs-done').click();
    await wait(500);
  };
  const take = async (kind) => {
    await page.getByTestId('jobs-open').click();
    await page.getByTestId(`jobs-${kind}`).click();
    await wait(450);
    await shot(`${kind}-drop`);
    await wait(1600);
    await shot(`${kind}-start`);
    await pilot(true);
  };
  if (only.includes('idle')) {
    const ms = await page.evaluate(() => window.__game.street.timeJobs());
    console.log('waiting, ms:', ms.mean.toFixed(3), 'p95', ms.p95.toFixed(2), 'max', ms.max.toFixed(1));
  }
  if (only.includes('taxi')) {
    await take('taxi');
    await until(() => /to /.test(window.__game.street.jobs().line));
    await wait(200);
    await shot('taxi-hop');
    await wait(1800);
    await shot('taxi-ride');
    const ms = await page.evaluate(() => window.__game.street.timeJobs());
    console.log('a frame of it, ms:', ms.mean.toFixed(3), 'p95', ms.p95.toFixed(2), 'max', ms.max.toFixed(1));
    await until(() => (window.__game.street.jobs().way?.left ?? 0) < 45);
    await shot('taxi-near');
    await until(() => !!window.__game.street.jobs().result);
    await wait(800);
    await shot('taxi-there');
    await done('taxi');
  }
  if (only.includes('delivery')) {
    await take('delivery');
    await until(() => !/Fetch/.test(window.__game.street.jobs().line ?? ''));
    await wait(350);
    await shot('delivery-load');
    await wait(1500);
    await shot('delivery-go');
    for (let k = 0; k < 3; k++) {
      if (
        !(await until(
          () => window.__game.street.jobs().card || !!document.querySelector('[data-testid=street-offer]'),
        ))
      )
        break;
      if ((await jobs()).card) break;
      await shot(`delivery-reach${k}`);
      await page.getByTestId('street-offer').click();
      await wait(330);
      await shot(`delivery-throw${k}`);
      await wait(600);
      await shot(`delivery-caught${k}`);
    }
    await done('delivery');
  }
  if (only.includes('fire')) {
    await take('fire');
    await wait(1500);
    await shot('fire-way');
    await until(() => (window.__game.street.jobs().way?.left ?? 99) < 40);
    await shot('fire-near');
    await until(() => window.__game.street.jobs().far === null);
    await wait(1300);
    await shot('fire-hose');
    // The other thumb looks from flame to flame.
    for (let k = 0; k < 40; k++) {
      const s = await page.evaluate(() => window.__game.street.aimAtFire());
      if (!s) break;
      await wait(450);
      if (k === 1 || k === 4) await shot(`fire-soak${k}`);
    }
    await done('fire');
  }
  if (only.includes('chase')) {
    await take('chase');
    for (let k = 0; k < 6; k++) {
      await wait(2500);
      if ((await jobs()).result) break;
      await shot(`chase-${k}`);
    }
    await until(() => !!window.__game.street.jobs().result);
    await wait(500);
    await shot('chase-caught');
    await done('chase');
  }
} finally {
  await browser.close();
}
process.exit(0);

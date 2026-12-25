// Dev (paints, dressing up): choosing a paint, or what to dress up in (`--dress winter`), as a player sees it: on a laptop, and on the owner's phone upright and sideways.
// Usage: node scripts/dev/paintuishot.mjs <outDir> --save city.citybloom [--dist dist-test] [--port 4501]
//          [--url http://127.0.0.1:4230/] [--only laptop,side,up] [--paint seaside | --dress winter --hour 21.5]
//          [--district]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { clickMain } from './menu.mjs';
import { covered } from './covered.mjs';

const argv = process.argv.slice(2);
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const out = argv[0];
const save = flag('save', 'Saves/Ashton.citybloom');
const paint = flag('paint', 'seaside');
const dress = flag('dress', '');
const PORT = Number(flag('port', '4501'));
const url = flag('url', `http://127.0.0.1:${PORT}/`);
const only = flag('only', 'laptop,side,up').split(',');
mkdirSync(out, { recursive: true });
const SIZES = {
  laptop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  side: {
    viewport: { width: 874, height: 402 },
    insets: { left: 62, right: 62, bottom: 20, top: 0 },
    phone: true,
  },
  up: {
    viewport: { width: 402, height: 874 },
    insets: { left: 0, right: 0, bottom: 34, top: 62 },
    phone: true,
  },
};
const server = argv.includes('--url')
  ? null
  : spawn(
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
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
try {
  for (let t = 0; t < 120; t++) {
    if (
      await fetch(url).then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await new Promise((r) => setTimeout(r, 250));
  }
  for (const name of only) {
    const { phone, insets, ...size } = SIZES[name];
    const context = await browser.newContext({
      ...size,
      ...(phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}),
      serviceWorkers: 'block',
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => console.log(`${name}: ${e}`));
    if (insets)
      await (await context.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets });
    await page.addInitScript(
      (phone) =>
        localStorage.setItem(
          'citybloom.settings',
          JSON.stringify({
            tips: false,
            graphicsChecked: true,
            reportsNotice: true,
            ...(phone ? { quality: 'phone' } : { quality: 'high', shadows: true, drawDistance: 'far' }),
          }),
        ),
      !!phone,
    );
    const press = (id) => (phone ? page.getByTestId(id).tap() : page.getByTestId(id).click());
    await page.goto(url);
    await clickMain(page, 'main-load', { tap: !!phone });
    await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(save)]);
    await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
      timeout: 180_000,
    });
    await page.evaluate(() => {
      window.__game.setHour(13);
      window.__game.setCamera({ x: 285, z: 1345, distance: 230, yaw: 2.5, tilt: 0.1 });
    });
    const shoot = async (what) => {
      await page.evaluate(() => window.__game.waitFrames(12));
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${out}/${name}-${what}.png` });
      const bad = await page.evaluate(covered).catch(() => []);
      if (bad.length) console.log(`${name}-${what}`, bad);
      const wide = await page.evaluate(() =>
        [...document.querySelectorAll('.tabs')]
          .map((t) => t.scrollWidth - t.clientWidth)
          .filter((n) => n > 0),
      );
      if (wide.length) console.log(`${name}-${what}: tabs too wide by`, wide);
    };
    await page.evaluate(() => window.__game.openPanel('city'));
    await press('city-tab-paint');
    if (dress) {
      await press('wear-dress');
      await page.waitForFunction(() => document.querySelectorAll('.paint-picture > img').length > 5, null, {
        timeout: 60_000,
      });
      await shoot('dress-cards');
      await page.evaluate((h) => window.__game.setHour(h), Number(flag('hour', '21.5')));
      await press(`dress-${dress}`);
      await page.waitForFunction(
        (d) => window.__game.getDress().worn[d] > 0 && !window.__game.getDress().busy,
        dress,
        {
          timeout: 60_000,
        },
      );
      await shoot('dress-trying');
      await context.close();
      continue;
    }
    await page.waitForFunction(() => document.querySelectorAll('.paint-picture img').length > 8, null, {
      timeout: 60_000,
    });
    await shoot('cards');
    await press(`paint-${paint}`);
    await page.waitForFunction(() => !window.__game.getPaint().busy, null, { timeout: 60_000 });
    await shoot('trying');
    await press('paint-keep');
    await page.waitForFunction((p) => window.__game.getPaint().city === p, paint);
    await shoot('kept');
    if (argv.includes('--district')) {
      const made = await page.evaluate(async () => {
        const g = window.__game;
        const r = await g.dispatch({ type: 'createDistrict', name: 'Harbour' });
        const id = r.created[0];
        await g.dispatch({
          type: 'paintDistrict',
          district: id,
          area: { kind: 'brush', points: [{ x: 300, z: 1300 }], radius: 90 },
        });
        g.openPanel('districts');
        return id;
      });
      await press(`district-${made}`);
      await press('district-paint-open');
      await press('paint-sweets');
      await page.waitForFunction(() => !window.__game.getPaint().busy, null, { timeout: 60_000 });
      await shoot('district');
    }
    await context.close();
  }
} finally {
  await browser.close();
  if (server) process.kill(-server.pid);
}

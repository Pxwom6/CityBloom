// Dev: rooms as they are in the game, with its buttons over them, in a real town's buildings:
//   npx vite build --mode test --base /CityBloom/ --outDir dist-rooms && node scripts/dev/roomgame.mjs <out> [--city save.citybloom]
//     [--doors R,C,I,primary,firestation] [--rooms R001,C022@21] [--on phone,upright,laptop] [--hour 10]
//     [--dist dist-rooms] [--port 4520] [--hint] [--say]
// A door is the first building of a zone (R, R2 …, C, I) or of a kind of the city's own; a room is a design's, with
// made-up people (`@21`: at that hour). `--hint` shows how to walk, as on a first visit; `--say` has somebody speak.
// It prints what each room says of itself, and photographs it.
import { chromium, devices } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { clickMain } from './menu.mjs';

const [out, ...rest] = process.argv.slice(2);
if (!out) throw new Error('usage: node scripts/dev/roomgame.mjs <out> …');
const opt = (name, or) => (rest.includes(`--${name}`) ? rest[rest.indexOf(`--${name}`) + 1] : or);
const list = (name, or) => opt(name, or).split(',').filter(Boolean);
const port = Number(opt('port', 4520));
const city = opt('city', '');
mkdirSync(out, { recursive: true });

const plain = ({ defaultBrowserType: _, ...d }) => d;
const views = {
  laptop: { viewport: { width: 1280, height: 800 } },
  upright: plain(devices['iPhone 13']),
  phone: plain(devices['iPhone 13 landscape']),
};
const server = spawn('node', ['e2e/serve.mjs', opt('dist', 'dist-rooms'), String(port), '/CityBloom/'], {
  stdio: 'ignore',
});
const browser = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
try {
  for (const on of list('on', 'phone,laptop')) {
    const page = await (await browser.newContext(views[on])).newPage();
    page.on('console', (m) => m.type() === 'error' && console.log(`${on} console:`, m.text().slice(0, 600)));
    page.on('pageerror', (e) => console.log(`${on} page error:`, e.stack));
    await page.addInitScript((hint) => {
      if (location.protocol !== 'http:') return;
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({ tips: false, graphicsChecked: true, reportsNotice: true, installOffered: true }),
      );
      if (!hint) localStorage.setItem('citybloom.insideTold', '1');
    }, rest.includes('--hint'));
    const url = `http://127.0.0.1:${port}/CityBloom/`;
    const playing = () =>
      page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
        timeout: 120_000,
      });
    for (let k = 0; ; k++)
      try {
        await page.goto(city ? url : `${url}?seed=rooms&paused=1`);
        break;
      } catch (e) {
        if (k > 20) throw e;
        await page.waitForTimeout(250);
      }
    if (city) {
      await clickMain(page, 'main-load', { tap: !!views[on].hasTouch });
      await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(city)]);
    }
    await playing();
    if (city && opt('hour', ''))
      await page.evaluate(
        async (hour) => {
          const now = (((await window.__game.getState()).tick + 420) % 1440) / 60;
          await window.__game.advance(Math.round(((((hour - now) % 24) + 24) % 24) * 60));
        },
        Number(opt('hour', 10)),
      );
    const photograph = async (name) => {
      await page.waitForFunction(() => window.__game.getInside()?.phase !== 'coming', null, {
        timeout: 60_000,
      });
      await page.waitForFunction(
        () =>
          (window.__game.getInside()?.view.frames ?? 0) > 20 || window.__game.getInside()?.phase !== 'open',
      );
      await page.waitForTimeout(500);
      if (rest.includes('--say')) {
        const at = await page.evaluate(() => {
          const names = [...document.querySelectorAll('.ins-name')].filter((e) => e.style.opacity === '1');
          const r = names[names.length >> 1]?.getBoundingClientRect();
          return r && [r.x + r.width / 2, r.bottom + 16];
        });
        if (at) await (views[on].hasTouch ? page.touchscreen.tap(...at) : page.mouse.click(...at));
        await page.waitForTimeout(600);
      }
      const { toys, people, view, ...r } = await page.evaluate(() => window.__game.getInside());
      console.log(on, name, JSON.stringify(r));
      console.log('  ', people.map((p) => `${p.name} (${p.as}, ${p.role}, ${p.pose})`).join('; '));
      console.log('  ', toys.map((t) => t.name).join(', '), JSON.stringify(view));
      await page.screenshot({ path: `${out}/${on}-${name}.png`, scale: 'device' });
      await page
        .getByTestId(r.phase === 'open' ? 'inside-out' : 'inside-shut')
        .getByRole('button')
        .or(page.getByTestId('inside-out'))
        .first()
        .click();
      await page.waitForFunction(() => !window.__game.getInside());
    };
    for (const what of city ? list('doors', 'R,C,I') : []) {
      const [kind, n] = what.split(':');
      const door = await page.evaluate((kind) => {
        const g = window.__game;
        if (/^[RCI]\d*$/.test(kind)) {
          const b = g.getBuildings().find((b) => b.def.startsWith(kind) && b.state === 1);
          return b && { building: b.id };
        }
        const c = g.getCivics().find((c) => c.def === kind);
        return c && { civic: c.id };
      }, kind);
      if (!door) {
        console.log(`no ${kind} in this town`);
        continue;
      }
      await page.evaluate(([d, n]) => window.__game.goInside(d, n), [door, Number(n ?? 0)]);
      await photograph(what.replace(':', '-'));
    }
    for (const what of list('rooms', '')) {
      const [design, hour] = what.split('@');
      await page.evaluate(
        ([design, hour]) => window.__game.goInside({ design, when: { hour } }),
        [design, Number(hour ?? 11)],
      );
      await photograph(what.replace('@', '-'));
    }
    await page.context().close();
  }
} finally {
  await browser.close();
  server.kill();
}

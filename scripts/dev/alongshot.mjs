// Two in one car (docs/plans/two-in-a-car.md): Ada drives, Sam sits beside her, Mia looks on from the pavement.
// Usage: VITE_RELAY_URL=ws://127.0.0.1:9001 npx vite build --mode test --outDir dist-along
//   node scripts/dev/alongshot.mjs <out> [--only offer,seat,street,taxi,throw,fire,vans,porch] [--vans van,ambulance] [--device phone|laptop|upright]
//   [--hour 13] [--name day] [--dist dist-along] [--port 4501] [--relay 9001] [--city Saves/Ashton.citybloom] [--quality phone]
//   [--sheet file.jpg] (all of the folder's pictures on one, 1,600 px wide)
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { chromium, devices } from 'playwright';
import { clickMain } from './menu.mjs';

const out = process.argv[2] ?? 'shots';
const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const only = flag('only', 'offer,seat,street,taxi,throw,fire').split(',');
const device = flag('device', 'phone');
const name = flag('name', device);
const [PORT, RELAY] = [Number(flag('port', '4501')), Number(flag('relay', '9001'))];
const [width, height] = { phone: [844, 390], upright: [390, 844], laptop: [1280, 800] }[device];
const phone = device !== 'laptop';
const quality = flag('quality', phone ? 'phone' : 'high');
mkdirSync(out, { recursive: true });

const run = (cmd, args) => spawn(cmd, args, { stdio: 'ignore', detached: true });
const kids = [
  run('npx', [
    ...['vite', 'preview', '--outDir', flag('dist', 'dist-along'), '--host', '127.0.0.1'],
    ...['--port', `${PORT}`, '--strictPort'],
  ]),
  run('npx', ['tsx', 'relay/local.ts', `${RELAY}`]),
];
process.on('exit', () => {
  for (const k of kids)
    try {
      process.kill(-k.pid);
    } catch {
      /* gone */
    }
});
const up = async (url) => {
  for (let k = 0; k < 80; k++) {
    if (await fetch(url).catch(() => null)) return;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`${url} never came up`);
};
await up(`http://127.0.0.1:${PORT}/`);
await up(`http://127.0.0.1:${RELAY}/health`);

const browser = await chromium.launch({ args: ['--use-angle=metal'] });
async function player(who, color) {
  const { defaultBrowserType: _b, viewport: _v, ...iphone } = devices['iPhone 13'];
  const ctx = await browser.newContext(
    phone
      ? { ...iphone, deviceScaleFactor: 2, viewport: { width, height }, screen: { width, height } }
      : { viewport: { width, height } },
  );
  await ctx.addInitScript(
    ([n, c, s]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      localStorage.setItem('citybloom.settings', JSON.stringify(s));
    },
    [
      ...[who, color],
      {
        ...{ tips: false, graphicsChecked: true, crashReports: false, reportsNotice: true, streetCard: true },
        ...{ roomIntro: true, quality, shadows: quality === 'high' || quality === 'medium' },
        drawDistance: phone ? 'near' : 'medium',
      },
    ],
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`${who}: page error:`, e.message));
  page.on('console', (m) => m.type() === 'error' && console.log(`${who}:`, m.text()));
  if (device === 'phone') {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { left: 47, right: 47, bottom: 21, top: 0 },
    });
  }
  return page;
}
const until = (p, f, arg, timeout = 60_000) => p.waitForFunction(f, arg, { timeout });
const playing = (p) => until(p, () => window.__game?.getNet?.()?.state === 'playing', null, 180_000);
const now = (p) => p.evaluate(() => window.__game.street.now());
const jobs = (p) => p.evaluate(() => window.__game.street.jobs());
const shot = async (p, what) => {
  await p.screenshot({ path: `${out}/${name}-${what}.png` });
  console.log(`${name}-${what}.png`);
};
const down = async (p, at) => {
  await p.evaluate((s) => window.__game.street.goDown(s), at);
  await until(p, () => window.__game.street.now()?.phase === 'on', null, 90_000);
};
const pilot = (p, on) => p.evaluate((o) => window.__game.street.pilot(o), on);
const take = (p, kind) => p.evaluate((k) => window.__game.street.takeJob(k), kind);
/** So far ahead of Ada's car and to its side, facing it. */
async function beside(p, ada, ahead, side) {
  const { x, z, heading: h } = await now(ada);
  const at = [x + Math.cos(h) * ahead - Math.sin(h) * side, z + Math.sin(h) * ahead + Math.cos(h) * side];
  await p.evaluate(
    ([x, z, h]) => window.__game.street.put(x, z, h),
    [...at, Math.atan2(z - at[1], x - at[0])],
  );
}
/** Round by so much, and up or down (radians). */
const look = (p, x, y = 0) =>
  p.evaluate(([x, y]) => window.__game.street.game().street.controls.look(x, y), [x, y]);

try {
  const ada = await player('Ada', 1);
  await ada.goto(`http://127.0.0.1:${PORT}/`);
  await clickMain(ada, 'main-load', { timeout: 120_000 });
  await Promise.all([
    ada.waitForURL(/\?load=/),
    ada.getByTestId('import-file').setInputFiles(flag('city', 'Saves/Ashton.citybloom')),
  ]);
  await until(ada, () => window.__game?.ready && window.__game.getShell().mode === 'play', null, 180_000);
  await ada.evaluate(
    async (h) => {
      const g = window.__game;
      const t = ((await g.getState()).tick + 7 * 60) % 1440;
      await g.advance((h * 60 - t + 1440) % 1440 || 1);
    },
    Number(flag('hour', '13')),
  );
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await playing(ada);
  const { invite } = await ada.evaluate(() => window.__game.getNet());
  const [sam, mia] = [await player('Sam', 3), await player('Mia', 5)];
  for (const p of [sam, mia]) {
    await p.goto(`http://127.0.0.1:${PORT}/?join=${invite}`);
    await playing(p);
  }
  for (const p of [ada, sam, mia])
    for (let k = 0; k < 3 && (await p.evaluate(() => window.__game.getShell().screens.length)); k++)
      await p.keyboard.press('Escape');
  // (The hour stands still for the pictures.)
  await ada.evaluate(() => window.__game.street.game().setSpeed?.(0));
  for (const p of [ada, sam, mia]) await down(p, { x: 257, z: 1401 });

  const getIn = async () => {
    await until(ada, () => {
      const s = window.__game.street.now();
      return s.doing === 'drive' && Math.abs(s.speed) < 0.4;
    });
    // (While she hops in she is still on her way to it.)
    await ada.waitForTimeout(1200);
    for (let k = 0; k < 8; k++) {
      await beside(sam, ada, 0.4, 2.3);
      const there = await until(
        sam,
        () => window.__game.street.now().offer?.label.startsWith('Ride with'),
        null,
        4000,
      ).catch(() => null);
      if (there) break;
    }
    if (only.includes('offer')) {
      await sam.waitForTimeout(500);
      await shot(sam, 'offer');
      only.splice(only.indexOf('offer'), 1);
    }
    await sam.keyboard.press('g');
    await until(sam, () => window.__game.street.now().rides && !window.__game.street.now().offer, null);
    await ada.waitForTimeout(900);
  };

  if (only.some((o) => ['offer', 'seat', 'street', 'taxi'].includes(o))) {
    await take(ada, 'taxi');
    await getIn();
    if (only.includes('street')) {
      await beside(mia, ada, 5.2, 2.6);
      await sam.keyboard.press('v');
      await mia.waitForTimeout(900);
      await shot(mia, 'street');
      await sam.waitForTimeout(1500);
    }
    if (only.includes('seat')) {
      await shot(sam, 'seat');
      await look(sam, 2.6, -0.05);
      await sam.waitForTimeout(700);
      await shot(sam, 'seat-round');
      await shot(ada, 'driver');
      await look(sam, -2.6, 0.05);
    }
    if (only.includes('taxi')) {
      await pilot(ada, true);
      await until(sam, () => / to /.test(window.__game.street.jobs()?.line ?? ''), null, 240_000);
      await until(sam, () => window.__game.street.now().speed > 7, null, 60_000);
      await shot(sam, 'taxi');
      await shot(ada, 'taxi-driver');
      await pilot(ada, false);
      await ada.evaluate(() => window.__game.street.game().street.car.body.stop?.());
      await beside(mia, ada, 5.2, 2.6);
      await mia.waitForTimeout(700);
      await shot(mia, 'taxi-street');
    }
  }
  if (only.includes('throw')) {
    await take(ada, 'delivery');
    if (!(await now(sam)).rides) await getIn();
    await pilot(ada, true);
    await until(sam, () => window.__game.street.now().offer?.label === 'Throw it!', null, 240_000);
    await shot(sam, 'throw');
    await sam.keyboard.press('g');
    await sam.waitForTimeout(350);
    await shot(sam, 'thrown');
    await shot(ada, 'thrown-driver');
    await pilot(ada, false);
  }
  if (only.includes('vans')) {
    // Whoever sits in what has a box behind its cab: from behind (as both of them see it), and from the pavement.
    if (!(await now(ada)).car) await take(ada, 'taxi');
    if (!(await now(sam)).rides) await getIn();
    for (const model of flag('vans', 'delivery,van,icecream,fire,ambulance,truck,bus').split(',')) {
      await ada.evaluate((m) => {
        const s = window.__game.street.game().street;
        const paint = { delivery: '#2f8f9d', icecream: '#f7a8c4', fire: '#d0342c', ambulance: '#f4f4f2' };
        s.swap(new s.car.constructor(m, paint[m] ?? '#4f8fd0'));
      }, model);
      await until(
        mia,
        (m) => window.__game.street.mates().friends.some((f) => f.car === m || f.car?.model === m),
        model,
        20_000,
      ).catch(() => {});
      await sam.waitForTimeout(1500);
      await shot(sam, `van-${model}-behind`);
      await beside(mia, ada, 5.4, 4.2);
      await mia.waitForTimeout(500);
      await look(mia, 0.35);
      await mia.waitForTimeout(600);
      await shot(mia, `van-${model}-street`);
    }
  }
  if (only.includes('fire')) {
    await take(ada, 'fire');
    await ada.waitForTimeout(2500);
    if (!(await now(sam)).rides) await getIn();
    await shot(sam, 'fire-seat');
    await pilot(ada, true);
    await until(ada, () => window.__game.street.jobs()?.goals.length === 0, null, 300_000);
    await pilot(ada, false);
    if ((await now(ada)).car) await ada.keyboard.press('f');
    await until(sam, () => !window.__game.street.now().rides, null, 30_000);
    await sam.waitForTimeout(1200);
    for (let k = 0; k < 12; k++) {
      for (const p of [ada, sam]) await p.evaluate(() => window.__game.street.aimAtFire());
      await sam.waitForTimeout(160);
    }
    await shot(sam, 'fire');
    await shot(ada, 'fire-driver');
    const { goals } = await jobs(ada);
    console.log('goals left', goals.length);
    const a = await now(ada);
    await mia.evaluate(
      ([x, z, h]) => window.__game.street.put(x, z, h),
      [a.x - Math.cos(a.heading) * 9, a.z - Math.sin(a.heading) * 9, a.heading],
    );
    for (let k = 0; k < 6; k++) {
      for (const p of [ada, sam]) await p.evaluate(() => window.__game.street.aimAtFire());
      await mia.waitForTimeout(160);
    }
    await shot(mia, 'fire-street');
  }
  if (only.includes('porch')) {
    // Out of a house with a deep porch (R013's second and third looks), as the door shuts behind him.
    const homes = await mia.evaluate(() => {
      const { world, street } = window.__game.street.game();
      const what = (b) => street.place.city.stood('building', b.id)?.design;
      return [...world.buildings.values()]
        .filter((b) => b.state === 1 && ['R013-3', 'R013-2'].includes(what(b)))
        .map((b) => ({ id: b.id, x: b.x, z: b.z, design: what(b) }));
    });
    for (const design of ['R013-3', 'R013-2']) {
      const home = homes.find((h) => h.design === design);
      if (!home) {
        console.log(`no ${design} here`);
        continue;
      }
      await mia.evaluate(([x, z]) => window.__game.street.put(x, z, 0), [home.x, home.z]);
      await mia.waitForTimeout(3000);
      const door = await mia.evaluate(
        (id) => window.__game.street.doors(80, 1).find((d) => d.kind === 'building' && d.id === id),
        home.id,
      );
      if (!door) {
        console.log(`no way to the door of ${design}`);
        continue;
      }
      // (From no higher than that, or he stands on its roof.)
      await mia.evaluate(
        ([x, z, h, up]) => window.__game.street.put(x, z, h, up),
        [...[door.from.x, door.from.z, door.out + Math.PI, door.y + 0.6]],
      );
      await until(mia, () => window.__game.street.now().offer?.label, null, 20_000);
      await mia.keyboard.press('g');
      // (Several live there: the first bell.)
      const inside = mia.getByTestId('inside');
      await until(mia, () =>
        /bells|open/.test(document.querySelector('[data-testid=inside]')?.dataset.phase ?? ''),
      );
      if ((await inside.getAttribute('data-phase')) === 'bells')
        await mia.getByTestId('inside-bells').getByRole('button').first().click();
      await until(mia, () => document.querySelector('[data-testid=inside]')?.dataset.phase === 'open');
      await until(mia, () => window.__game.street.now().indoors === 'in', null, 60_000);
      await mia.evaluate(() => window.__game.street.game().comeOut());
      await until(mia, () => window.__game.street.now().indoors === 'out', null, 30_000);
      await mia.waitForTimeout(1500);
      await shot(mia, `porch-${design}`);
    }
  }
  if (flag('sheet')) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 400 } });
    const files = readdirSync(out).filter((f) => f.endsWith('.png'));
    const pic = (f) =>
      `<figure><img src="data:image/png;base64,${readFileSync(`${out}/${f}`).toString('base64')}"><figcaption>${f.replace('.png', '')}</figcaption></figure>`;
    await page.setContent(
      `<style>body{margin:0;columns:3;column-gap:6px;background:#24303c;color:#fff;font:600 14px system-ui}figure{margin:0 0 6px;break-inside:avoid}img{width:100%;display:block}figcaption{padding:2px 6px 5px}</style>${files.map(pic).join('')}`,
    );
    await page.screenshot({ path: flag('sheet'), fullPage: true, quality: 82, type: 'jpeg' });
  }
} finally {
  await browser.close();
}
process.exit(0);

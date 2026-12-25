// Two friends in one city, down in the street together (Step Inside, with mates): pictures of each page.
// Usage: VITE_RELAY_URL=ws://127.0.0.1:8910 npx vite build --mode test --outDir dist-mates
//   node scripts/dev/matesshot.mjs <out> [--only meet,cars,night,panel,race,hide,above,heights,crowd] [--device phone|laptop|upright]
//   [--dist dist-mates] [--port 4310] [--relay 8910] [--city Saves/Ashton.citybloom] [--seed 3] [--quality phone]
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright';
import { clickMain } from './menu.mjs';

const out = process.argv[2] ?? 'shots';
const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const only = flag('only', 'meet,cars,panel,race,hide,above,night').split(',');
const device = flag('device', 'phone');
const phone = device !== 'laptop';
const [PORT, RELAY] = [Number(flag('port', '4310')), Number(flag('relay', '8910'))];
const [width, height] = { phone: [844, 390], upright: [390, 844], laptop: [1280, 800] }[device];
const quality = flag('quality', phone ? 'phone' : 'high');
mkdirSync(out, { recursive: true });

const kids = [
  [
    'npx',
    [
      'vite',
      'preview',
      '--outDir',
      flag('dist', 'dist-mates'),
      '--host',
      '127.0.0.1',
      '--port',
      `${PORT}`,
      '--strictPort',
    ],
  ],
  ['npx', ['tsx', 'relay/local.ts', `${RELAY}`]],
].map(([cmd, args]) => spawn(cmd, args, { stdio: 'ignore', detached: true }));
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
const insets = { left: 47, right: 47, bottom: 21, top: 0 };
async function player(name, color) {
  const { defaultBrowserType: _b, viewport: _v, ...iphone } = devices['iPhone 13'];
  const ctx = await browser.newContext(
    phone
      ? { ...iphone, viewport: { width, height }, screen: { width, height } }
      : { viewport: { width, height }, deviceScaleFactor: 2 },
  );
  await ctx.addInitScript(
    ([n, c, s]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      localStorage.setItem('citybloom.settings', JSON.stringify(s));
    },
    [
      name,
      color,
      {
        ...{ tips: false, graphicsChecked: true, crashReports: false, reportsNotice: true, streetCard: true },
        ...{ roomIntro: true, quality, shadows: quality === 'high' || quality === 'medium' },
        drawDistance: phone ? 'near' : 'medium',
      },
    ],
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`${name}: page error:`, e.message));
  page.on('console', (m) => m.type() === 'error' && console.log(`${name}:`, m.text()));
  if (device === 'phone') {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
  }
  return page;
}
const playing = (p) =>
  p.waitForFunction(() => window.__game?.getNet?.()?.state === 'playing', null, { timeout: 180_000 });
const mates = (p) => p.evaluate(() => window.__game.street.mates());
const shot = async (p, name) => {
  await p.screenshot({ path: `${out}/${name}.png` });
  console.log(`${name}.png`);
};
const key = async (p, code, ms) => {
  await p.keyboard.down(code);
  await p.waitForTimeout(ms);
  await p.keyboard.up(code);
};
const down = async (p, at) => {
  const went = await p.evaluate((s) => window.__game.street.goDown(s), at);
  if (!went)
    throw new Error(
      `not let down: ${JSON.stringify(await p.evaluate(() => window.__game.getShell().screens))}`,
    );
  await p.waitForFunction(() => window.__game.street.now()?.phase === 'on', null, { timeout: 90_000 });
};
const goUp = async (p) => {
  await p.getByTestId('street-up').click();
  await p.waitForFunction(() => !window.__game.street.now(), null, { timeout: 30_000 });
};
const put = (p, x, z, h) => p.evaluate(([x, z, h]) => window.__game.street.put(x, z, h), [x, z, h]);
/** F calls a car if there is none by them; then it hops in. */
const hopIn = async (p) => {
  if ((await p.evaluate(() => window.__game.street.now().act)) === 'call') await p.keyboard.press('f');
  await p.waitForFunction(() => window.__game.street.now()?.act === 'in', null, { timeout: 20_000 });
  await p.keyboard.press('f');
  await p.waitForFunction(() => window.__game.street.now()?.doing === 'drive', null, { timeout: 20_000 });
};
const hour = (p, h) =>
  p.evaluate(async (h) => {
    const g = window.__game;
    const now = ((await g.getState()).tick + 7 * 60) % 1440;
    await g.advance((h * 60 - now + 1440) % 1440 || 1);
  }, h);

try {
  const ada = await player('Ada', 1);
  await ada.goto(`http://127.0.0.1:${PORT}/`);
  await clickMain(ada, 'main-load', { timeout: 120_000 });
  await Promise.all([
    ada.waitForURL(/\?load=/),
    ada.getByTestId('import-file').setInputFiles(flag('city', 'Saves/Ashton.citybloom')),
  ]);
  await ada.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await hour(ada, only.includes('night') && only.length === 1 ? 22 : 13);
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await playing(ada);
  const { invite } = await ada.evaluate(() => window.__game.getNet());
  const sam = await player('Sam', 3);
  await sam.goto(`http://127.0.0.1:${PORT}/?join=${invite}`);
  await playing(sam);
  // (With nothing open Escape would open the menu.)
  for (const p of [ada, sam])
    for (let k = 0; k < 3 && (await p.evaluate(() => window.__game.getShell().screens.length)); k++)
      await p.keyboard.press('Escape');
  const seed = Number(flag('seed', '3'));
  const spot = await ada.evaluate((s) => window.__game.street.spot(s), seed);
  for (const p of [ada, sam])
    await p.evaluate(
      (s) => window.__game.setCamera({ x: s.x, z: s.z, distance: 300, yaw: 0.4, tilt: 0.4 }),
      spot,
    );
  await ada.waitForTimeout(1500);
  if (only.includes('above')) {
    await down(sam, spot);
    await ada.waitForFunction(() => window.__game.street.mates()?.friends.length === 1, null, {
      timeout: 30_000,
    });
    await ada.waitForTimeout(1200);
    await shot(ada, 'above');
    await goUp(sam);
    await down(ada, spot);
    // Sam looks at the spot from above: Ada steps back along the pavement and looks that way.
    await ada.evaluate(
      ([seed, at]) => {
        const g = window.__game.street;
        const p = g.spot(seed, 78);
        g.put(p.x, p.z, Math.atan2(at.z - p.z, at.x - p.x));
      },
      [seed, spot],
    );
    await ada.waitForTimeout(2600);
    console.log('balloon', JSON.stringify((await mates(ada)).balloons));
    await shot(ada, 'balloon');
    await goUp(ada);
  }
  // `--looks`: each of them out of the wardrobe (src/look), a list of numbers for either.
  if (process.argv.includes('--looks')) {
    const [a, b] = flag('looks', '').split('/');
    for (const [p, l] of [
      [ada, a],
      [sam, b],
    ])
      await p.evaluate((l) => window.__game.street.look(l), l.split(',').map(Number));
  }
  await down(ada, spot);
  await down(sam, spot);
  const me = await ada.evaluate(() => window.__game.street.now());
  const [c, s] = [Math.cos(me.heading), Math.sin(me.heading)];
  const ahead = (m, side = 0) => [me.x + c * m - s * side, me.z + s * m + c * side];
  await put(sam, ...ahead(4.6, -0.7), me.heading + Math.PI * 0.85);
  await ada.waitForFunction(() => window.__game.street.mates()?.friends[0]?.at, null, { timeout: 30_000 });
  await sam.waitForTimeout(900);
  if (only.includes('meet') || only.includes('night')) {
    await sam.keyboard.press('v');
    await ada.waitForTimeout(650);
    await shot(ada, only.includes('meet') ? 'meet-ada' : 'night-ada');
    await shot(sam, only.includes('meet') ? 'meet-sam' : 'night-sam');
  }
  if (only.includes('panel')) {
    await ada.getByTestId('mates-chip').click();
    await ada.waitForTimeout(400);
    await shot(ada, 'panel');
    await ada.getByTestId('mates-emote-4').click();
    await sam.waitForTimeout(500);
    await shot(sam, 'emote');
  }
  if (only.includes('cars')) {
    await hopIn(sam);
    await sam.waitForTimeout(700);
    await key(sam, 'KeyW', 500);
    await ada.waitForTimeout(700);
    await shot(ada, 'cars');
    console.log(JSON.stringify((await mates(ada)).friends[0]));
  }
  if (only.includes('crowd'))
    for (const n of [1, 3, 7])
      console.log(JSON.stringify(await ada.evaluate((n) => window.__game.street.crowd(n), n)));
  // Ten friends on foot before the player, all as everybody was and then each in their own things (`--shot` for a picture).
  if (only.includes('walkers')) {
    const plain = [3, 1, 2, 0, 1, 1, 0, 0, 17, 0, 9, 0, 0, 1, 0, 0, 0];
    const looks = [
      [4, 5, 7, 2, 7, 0, 0, 0, 17, 0, 9, 0, 0, 1, 0, 4, 0],
      [8, 8, 0, 1, 0, 0, 12, 0, 17, 5, 17, 5, 0, 3, 0, 0, 0],
      [0, 12, 4, 0, 22, 0, 3, 1, 17, 1, 9, 2, 0, 5, 1, 0, 0],
      [10, 7, 0, 4, 0, 0, 2, 5, 17, 4, 19, 0, 0, 6, 0, 0, 0],
      [2, 4, 13, 0, 0, 0, 10, 19, 3, 6, 9, 1, 0, 7, 0, 0, 0],
      [6, 6, 1, 7, 10, 0, 0, 0, 17, 0, 9, 0, 0, 0, 0, 2, 0],
      [5, 9, 1, 0, 1, 7, 13, 14, 17, 0, 17, 7, 0, 10, 0, 0, 0],
      [3, 16, 11, 3, 0, 0, 16, 0, 17, 0, 10, 2, 0, 4, 0, 0, 0],
      [1, 13, 6, 0, 23, 0, 5, 1, 17, 3, 8, 6, 0, 8, 0, 0, 0],
      [9, 17, 14, 7, 0, 0, 14, 5, 17, 0, 19, 0, 0, 9, 0, 0, 0],
    ];
    for (const [name, l] of [
      ['plain', [plain]],
      ['own', looks],
    ]) {
      const going = ada.evaluate((l) => window.__game.street.crowd(10, 4, l), l);
      await ada.waitForTimeout(2600);
      await shot(ada, `walkers-${name}`);
      console.log(name, JSON.stringify(await going));
    }
  }
  if (only.includes('heights')) {
    // A friend stands as high as this page's own floor is there: on a pavement, a bridge and a slope.
    if ((await sam.evaluate(() => window.__game.street.now().doing)) === 'drive') {
      await sam.keyboard.press('f');
      await sam.waitForFunction(() => window.__game.street.now()?.doing === 'stand', null, {
        timeout: 20_000,
      });
    }
    const places = await ada.evaluate(() => window.__game.street.heights());
    for (const [name, p] of Object.entries(places)) {
      if (!p) {
        console.log(`no ${name} in this city`);
        continue;
      }
      const at = (m, side) => [
        p.x + Math.cos(p.h) * m - Math.sin(p.h) * side,
        p.z + Math.sin(p.h) * m + Math.cos(p.h) * side,
      ];
      const set = (who, [x, z], h) =>
        who.evaluate(([x, z, h, up]) => window.__game.street.put(x, z, h, up), [x, z, h, p.up]);
      await set(ada, at(0, p.side), p.h);
      await set(sam, at(5, p.side), p.h + 2.6);
      await ada.waitForTimeout(2600);
      const f = (await mates(ada)).friends[0];
      const own = (await sam.evaluate(() => window.__game.street.now())).y;
      console.log(
        `${name}: sam at ${own.toFixed(2)}, shown at ${f.at.y.toFixed(2)}, floor there ${f.floor?.toFixed(2)}`,
      );
      await shot(ada, `height-${name}`);
    }
  }
  if (only.includes('race')) {
    await ada.evaluate(() => window.__game.street.mate('race'));
    await sam.getByTestId('mates-join').waitFor({ timeout: 20_000 });
    await shot(sam, 'invite');
    await sam.getByTestId('mates-join').click();
    await ada.getByTestId('mates-start').click();
    await ada.getByTestId('mates-count').waitFor({ timeout: 20_000 });
    await ada.waitForTimeout(2600);
    await shot(ada, 'grid');
    await ada.waitForFunction(() => window.__game.street.mates().game.phase === 'go', null, {
      timeout: 20_000,
    });
    await Promise.all([key(sam, 'KeyW', 1900), key(ada, 'KeyW', 1500)]);
    await shot(ada, 'race');
    // To the line: set down just short of it, and over.
    await ada.waitForTimeout(2500);
    for (const [p, name] of [
      [sam, 'home'],
      [ada, 'result'],
    ]) {
      await p.evaluate(() => window.__game.street.short(28));
      await p.waitForTimeout(700);
      if (name === 'home') await shot(p, 'finish');
      await key(p, 'KeyW', 2600);
    }
    await ada.getByTestId('mates-result').waitFor({ timeout: 60_000 });
    await shot(ada, 'result');
    await shot(sam, 'result-sam');
    for (const p of [ada, sam]) await p.getByTestId('mates-done').click();
  }
  if (only.includes('hide')) {
    await ada.waitForTimeout(1000);
    console.log(await ada.evaluate(() => window.__game.street.mate('hide')));
    await sam.getByTestId('mates-join').click();
    await ada.getByTestId('mates-start').click();
    await ada.waitForFunction(() => window.__game.street.mates().game.phase === 'ready', null, {
      timeout: 20_000,
    });
    await ada.waitForTimeout(1500);
    await shot(ada, 'hide-ada');
    await shot(sam, 'hide-sam');
  }
} finally {
  await browser.close();
}
process.exit(0);

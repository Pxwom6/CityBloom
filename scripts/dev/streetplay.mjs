// A page kept open to play down in the street by touch, told what to do over HTTP: for hunting faults by hand.
// Usage: node scripts/dev/streetplay.mjs <out> [--dist dist-test] [--port 4470] [--ask 4471] [--webkit] [--size 844x390]
//   then: curl -s --data-binary 'await city("Saves/Ashton.citybloom"); await down(3); return shot("a")' 127.0.0.1:4471
// What is sent is the body of a function with everything of `kit` in scope (see `kit` below).
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { chromium, devices, webkit } from 'playwright';
import { clickMain } from './menu.mjs';

const out = process.argv[2] ?? 'shots';
const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const PORT = Number(flag('port', '4470'));
const ASK = Number(flag('ask', '4471'));
const safari = process.argv.includes('--webkit');
const [width, height] = flag('size', '844x390').split('x').map(Number);
mkdirSync(out, { recursive: true });
let relay = null;
const vite = spawn(
  'npx',
  [
    ...['vite', 'preview', '--outDir', flag('dist', 'dist-test'), '--host', '127.0.0.1'],
    ...['--port', `${PORT}`, '--strictPort'],
  ],
  { stdio: 'ignore', detached: true },
);
const stop = () => {
  for (const k of [vite, relay])
    try {
      if (k) process.kill(-k.pid);
    } catch {
      /* gone */
    }
};
process.on('exit', stop);
for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => process.exit(1));
for (let k = 0; k < 60; k++) {
  if (await fetch(`http://127.0.0.1:${PORT}/`).catch(() => null)) break;
  await new Promise((r) => setTimeout(r, 300));
}
const browser = await (safari ? webkit.launch() : chromium.launch({ args: ['--use-angle=metal'] }));
const { defaultBrowserType: _b, viewport: _v, ...iphone } = devices['iPhone 13'];
const log = [];

/** A page of a player's own, with their hands on it. */
async function player(name = 'a', o = {}) {
  const ctx = await browser.newContext({
    ...iphone,
    viewport: { width: o.width ?? width, height: o.height ?? height },
    screen: { width: o.width ?? width, height: o.height ?? height },
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => log.push(`${name} page error: ${e.message}\n${e.stack?.slice(0, 600)}`));
  page.on(
    'console',
    (m) =>
      m.type() === 'error' &&
      !/REFUSED/.test(m.text()) &&
      log.push(`${name} console: ${m.text().slice(0, 400)}`),
  );
  await page.addInitScript(
    ({ settings, name, color }) => {
      if (!localStorage.getItem('citybloom.settings'))
        localStorage.setItem('citybloom.settings', JSON.stringify(settings));
      if (!localStorage.getItem('citybloom.player') && name)
        localStorage.setItem('citybloom.player', JSON.stringify({ name, color }));
    },
    {
      name: o.name,
      color: o.color ?? 0,
      settings: {
        ...{ tips: false, graphicsChecked: true, crashReports: false, reportsNotice: true, streetCard: true },
        ...{ quality: 'phone', shadows: false, drawDistance: 'near', ...o.settings },
      },
    },
  );
  const cdp = safari ? null : await ctx.newCDPSession(page);
  const on = new Map();
  // (A touchEnd names the fingers that are lifted, the other two those that are down.)
  const touch = (type, points = [...on]) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([id, p]) => ({ id, x: p.x, y: p.y })),
    });
  const send = (type, id, p) =>
    page.evaluate(
      ([type, id, x, y]) => {
        const held = (window.__held ??= {});
        const el = type === 'pointerdown' ? (held[id] = document.elementFromPoint(x, y)) : held[id];
        if (!el) return;
        if (type === 'pointerdown') el.setPointerCapture = () => undefined;
        const at = { clientX: x, clientY: y, bubbles: true, cancelable: true };
        el.dispatchEvent(new PointerEvent(type, { pointerId: id + 10, pointerType: 'touch', ...at }));
        if (type === 'pointerup' && document.elementFromPoint(x, y) === el) el.click?.();
      },
      [type, id, p.x, p.y],
    );
  const finger = {
    async down(id, x, y) {
      on.set(id, { x, y });
      await (cdp ? touch('touchStart') : send('pointerdown', id, { x, y }));
    },
    async move(id, x, y) {
      on.set(id, { x, y });
      await (cdp ? touch('touchMove') : send('pointermove', id, { x, y }));
    },
    async up(id) {
      const p = on.get(id);
      on.delete(id);
      if (p) await (cdp ? touch('touchEnd', [[id, p]]) : send('pointerup', id, p));
    },
  };
  const size = () => page.viewportSize();
  const wait = (s) => page.waitForTimeout(s * 1000);
  const mid = async (id) => {
    const b = await page.getByTestId(id).boundingBox({ timeout: 1500 });
    if (!b) throw new Error(`no box for ${id}`);
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  const me = {
    ...{ page, ctx, cdp, finger, wait, mid },
    G: (f, a) => page.evaluate(f, a),
    now: () => page.evaluate(() => window.__game.street.now()),
    async shot(n) {
      const path = `${out}/${n}.jpg`;
      await page.screenshot({ path, type: 'jpeg', quality: 80, scale: 'css' });
      return path;
    },
    /** Open a saved city from the menu. */
    async city(file) {
      await page.goto(`http://127.0.0.1:${PORT}/`);
      await clickMain(page, 'main-load');
      await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(file)]);
      await me.playing();
    },
    async open(url) {
      await page.goto(`http://127.0.0.1:${PORT}/${url}`);
      await me.playing();
    },
    playing: () =>
      page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
        timeout: 180_000,
      }),
    /** The clock on to an hour of the day. */
    hour: (h) =>
      page.evaluate(async (h) => {
        const g = window.__game;
        const was = (await g.getState()).speed ?? 1;
        g.setSpeed(0);
        const now = ((await g.getState()).tick + 7 * 60) % 1440;
        await g.advance((h * 60 - now + 1440) % 1440 || 1);
        g.setSpeed(was || 1);
      }, h),
    /** Down into the street: a tour's start, or a place. */
    async down(at) {
      await page.evaluate(async (at) => {
        const g = window.__game;
        const spot = typeof at === 'number' ? g.street.spot(at) : at;
        g.setCamera({ x: spot.x, z: spot.z, distance: 260, yaw: 0.4, tilt: 0 });
        await g.waitFrames(10);
        if ((await g.getState()).speed === 0) g.setSpeed(1);
        await g.street.goDown(spot);
      }, at);
      await page.waitForFunction(() => window.__game.street.now()?.phase === 'on', null, { timeout: 60_000 });
      return me.now();
    },
    up: async () => {
      await page.getByTestId('street-up').tap();
      await page.waitForFunction(() => !window.__game.street.now(), null, { timeout: 15_000 });
    },
    put: (x, z, h) => page.evaluate(([x, z, h]) => window.__game.street.put(x, z, h), [x, z, h]),
    /** The left thumb: pushed so far to the right and up, for so long. */
    async stick(x, y, s) {
      const v = size();
      const [sx, sy] = [v.width * 0.2, v.height * 0.7];
      await finger.down(1, sx, sy);
      await finger.move(1, sx + x * 52, sy - y * 52);
      if (s === undefined) return;
      await wait(s);
      await finger.up(1);
    },
    let: () => finger.up(1),
    async hold(id, s, wheel = 0) {
      await finger.down(2, ...(await mid(`street-${id}`)));
      if (wheel) await me.stick(wheel, 0);
      await wait(s);
      if (wheel) await finger.up(1);
      await finger.up(2);
    },
    async press(id) {
      await finger.down(2, ...(await mid(id.includes('-') ? id : `street-${id}`)));
      await wait(0.06);
      await finger.up(2);
    },
    async look(deg, up = 0) {
      const v = size();
      const px = ((deg * Math.PI) / 180 / 0.0058) | 0;
      const py = ((up * Math.PI) / 180 / (0.0058 * 0.8)) | 0;
      const [x, y] = [v.width * 0.62, v.height * 0.35];
      await finger.down(3, x, y);
      for (let k = 1; k <= 8; k++) await finger.move(3, x + (px * k) / 8, y - (py * k) / 8);
      await finger.up(3);
    },
    drive: (kind, at) => page.evaluate(([kind, at]) => window.__game.street.drive(kind, at), [kind, at]),
    /** A script of the page's own out of a file (one function), with what it is to know. */
    file: async (path, a) =>
      page.evaluate(`(${readFileSync(path, 'utf8').replace(/^\/\/.*$/m, '')})(${JSON.stringify(a) ?? ''})`),
    /** The names of every button on show, where it is, and whether something lies over it. */
    buttons: () =>
      page.evaluate(() =>
        [...document.querySelectorAll('button')]
          .map((b) => ({ b, r: b.getBoundingClientRect() }))
          .filter(({ b, r }) => r.width && getComputedStyle(b).visibility !== 'hidden')
          .map(({ b, r }) => {
            const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
            const under = top && !b.contains(top) && !top.contains(b) ? top.className || top.tagName : '';
            const at = [r.x, r.y, r.width, r.height].map(Math.round).join(',');
            return `${b.dataset.testid ?? b.getAttribute('aria-label') ?? b.textContent} ${at}${under ? ` UNDER ${under}` : ''}`;
          }),
      ),
  };
  return me;
}
const players = {};
/** A relay of its own for friends (the build's `VITE_RELAY_URL` names its port). */
async function friends(port = Number(flag('relay', '8970'))) {
  if (relay) return;
  relay = spawn('npx', ['tsx', 'relay/local.ts', `${port}`], { stdio: 'ignore', detached: true });
  for (let k = 0; k < 80; k++) {
    if (await fetch(`http://127.0.0.1:${port}/health`).catch(() => null)) return;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error('no relay');
}
const kit = { player, players, browser, log, out, PORT, friends };
players.a = await player('a');
const AsyncFunction = (async () => {}).constructor;
const run = async (body) => {
  const scope = { ...kit, ...players.a, ...players };
  const names = Object.keys(scope);
  const r = await new AsyncFunction(...names, `{\n${body}\n}`)(...names.map((n) => scope[n]));
  return typeof r === 'string' ? r : (JSON.stringify(r, null, 1) ?? 'ok');
};
// (--do file.js[,file.js …]: those one after another, each one's answer beside its pictures, and done.)
for (const file of flag('do', '').split(',').filter(Boolean)) {
  const name = file.replace(/^.*\//, '').replace(/\.js$/, '');
  const said = await run(readFileSync(file, 'utf8')).catch((e) => `FAILED ${e.stack}`);
  writeFileSync(`${out}/${name}.txt`, `${said}\n${log.splice(0).join('\n')}\n`);
  console.log(`== ${name}\n${said}`);
}
if (flag('do', '')) {
  await browser.close();
  process.exit(0);
}
createServer((req, res) => {
  let body = '';
  req.on('data', (d) => (body += d));
  req.on('end', async () => {
    if (body.trim() === 'quit') {
      res.end('bye\n');
      await browser.close();
      process.exit(0);
    }
    try {
      res.end(`${await run(body)}\n`);
    } catch (e) {
      res.end(`FAILED ${e.message}\n`);
    }
    if (log.length) console.log(log.splice(0).join('\n'));
  });
}).listen(ASK, '127.0.0.1', () => console.log(`ready: pages ${PORT}, orders ${ASK}`));

// Pictures from down in the street (Step Inside), played by a little script of moves with real touches or keys.
// Usage: npm run build:test && node scripts/dev/streetshot.mjs <out> [--city Saves/Ashton.citybloom] [--device phone]
//   (phone: the owner's, sideways; upright; laptop) [--hour 13] [--seed 3] [--at x,z,heading] [--card] [--webkit] [--throttle 4]
//   [--quality phone] [--port 4511] [--slow 1]
//   "tap <test id>" and "dress hat=22 suit=5" (places in src/look/wardrobe.ts) are moves too
//   --do "walk 2; shot a; look 90; run 2; act; wait 1; go 3; steer 0.5 1; brake 1; shot b; act; jump; wave; horn"
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium, devices, webkit } from 'playwright';
import { clickMain } from './menu.mjs';

const out = process.argv[2] ?? 'shots';
const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const on = (name) => process.argv.includes(`--${name}`);
const device = flag('device', 'phone');
const phone = device !== 'laptop';
const PORT = Number(flag('port', '4511'));
const SIZE = { phone: [874, 402], upright: [402, 874], laptop: [1280, 800] }[device];
const quality = flag('quality', phone ? 'phone' : 'high');
mkdirSync(out, { recursive: true });
const server = spawn(
  'npx',
  [
    'vite',
    'preview',
    '--outDir',
    flag('dist', 'dist-test'),
    '--host',
    '127.0.0.1',
    '--port',
    `${PORT}`,
    '--strictPort',
  ],
  { stdio: 'ignore', detached: true },
);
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
const safari = on('webkit');
const browser = await (safari ? webkit.launch() : chromium.launch({ args: ['--use-angle=metal'] }));
try {
  const { defaultBrowserType: _b, viewport: _v, ...iphone } = devices['iPhone 13'];
  const [width, height] = SIZE;
  const ctx = await browser.newContext(
    phone
      ? { ...iphone, viewport: { width, height }, screen: { width, height } }
      : { viewport: { width, height }, deviceScaleFactor: 2 },
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  page.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
  await page.addInitScript((s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)), {
    ...{
      tips: false,
      graphicsChecked: true,
      crashReports: false,
      reportsNotice: true,
      streetCard: !on('card'),
    },
    ...{ quality, shadows: quality === 'high' || quality === 'medium' },
    ...{ drawDistance: phone ? 'near' : 'medium', leftHanded: on('left') },
  });
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await clickMain(page, 'main-load', { timeout: 120_000 });
  const city = flag('city', 'Saves/Ashton.citybloom');
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(city)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  const at = flag('at', '');
  await page.evaluate(
    async ({ h, seed, at, insets }) => {
      if (insets)
        for (const [k, v] of Object.entries(insets)) document.documentElement.style.setProperty(k, v);
      const g = window.__game;
      g.setSpeed(0);
      const now = ((await g.getState()).tick + 7 * 60) % 1440;
      await g.advance((h * 60 - now + 1440) % 1440 || 1);
      const [x, z] = at ? at.split(',').map(Number) : [];
      const spot = at ? { x, z } : g.street.spot(seed);
      g.setCamera({ x: spot.x, z: spot.z, distance: 260, yaw: 0.4, tilt: 0 });
      await g.waitFrames(20);
      g.setSpeed(1);
      await g.street.goDown(spot);
    },
    { h: Number(flag('hour', '13')), seed: Number(flag('seed', '3')), at },
  );
  if (on('glide')) {
    for (let k = 0; k < 5; k++) {
      await page.waitForTimeout(250);
      await page.screenshot({ path: `${out}/glide${k}.png` });
    }
  }
  await page.waitForFunction(() => window.__game.street.now()?.phase === 'on', null, { timeout: 60_000 });
  const heading = at.split(',')[2];
  if (heading !== undefined)
    await page.evaluate(([x, z, h]) => window.__game.street.put(x, z, h), at.split(',').map(Number));
  await page.waitForTimeout(700);
  // Fingers: Chromium takes real touches through its protocol; WebKit has the same moves sent as pointer events.
  const cdp = safari ? null : await ctx.newCDPSession(page);
  const down = new Map();
  const touch = async (type) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: [...down].map(([id, p]) => ({ id, x: p.x, y: p.y })),
    });
  const send = (type, id, p) =>
    page.evaluate(
      ([type, id, x, y]) => {
        const held = (window.__held ??= {});
        const el = type === 'pointerdown' ? (held[id] = document.elementFromPoint(x, y)) : held[id];
        if (type === 'pointerdown') el.setPointerCapture = () => undefined;
        const o = {
          pointerId: id + 10,
          pointerType: 'touch',
          clientX: x,
          clientY: y,
          bubbles: true,
          cancelable: true,
        };
        el.dispatchEvent(new PointerEvent(type, o));
      },
      [type, id, p.x, p.y],
    );
  const finger = {
    async down(id, x, y) {
      down.set(id, { x, y });
      if (cdp) await touch('touchStart');
      else await send('pointerdown', id, { x, y });
    },
    async move(id, x, y) {
      down.set(id, { x, y });
      if (cdp) await touch('touchMove');
      else await send('pointermove', id, { x, y });
    },
    async up(id) {
      const p = down.get(id);
      down.delete(id);
      if (cdp) await touch('touchEnd');
      else await send('pointerup', id, p);
    },
  };
  const [sx, sy] = on('left') ? [width * 0.8, height * 0.72] : [width * 0.2, height * 0.72];
  const mid = async (id) => {
    const b = await page.getByTestId(`street-${id}`).boundingBox({ timeout: 2500 });
    return [b.x + b.width / 2, b.y + b.height / 2];
  };
  const stick = async (x, y, s) => {
    await finger.down(1, sx, sy);
    await finger.move(1, sx + x * 52, sy - y * 52);
    await page.waitForTimeout(s * 1000);
    await finger.up(1);
  };
  const hold = async (id, s, wheel = 0) => {
    await finger.down(2, ...(await mid(id)));
    if (wheel) {
      await finger.down(1, sx, sy);
      await finger.move(1, sx + wheel * 52, sy);
    }
    await page.waitForTimeout(s * 1000);
    if (wheel) await finger.up(1);
    await finger.up(2);
  };
  const keys = async (codes, s) => {
    for (const c of codes) await page.keyboard.down(c);
    await page.waitForTimeout(s * 1000);
    for (const c of codes) await page.keyboard.up(c);
  };
  const MOVES = {
    // Any button by its test id, and what they have on by its numbers (`dress 3 5 2 …`) or by its places (`hat=22`).
    tap: async (id) => {
      const b = page.getByTestId(id);
      await (phone ? b.tap() : b.click());
    },
    dress: (...what) =>
      page.evaluate((what) => {
        const s = window.__game.street;
        const list = s.look().list;
        const slots =
          'skin hair hairDye face hat hatDye top topDye trim legs legsDye shoes shoeDye back backDye suit suitDye';
        what.forEach((w, i) => {
          const [k, v] = `${w}`.split('=');
          if (v === undefined) list[i] = Number(w);
          else list[slots.split(' ').indexOf(k)] = Number(v);
        });
        s.look(list);
      }, what),
    wait: (s) => page.waitForTimeout(s * 1000),
    shot: async (name) => {
      await page.screenshot({ path: `${out}/${name}.png` });
      const n = await page.evaluate(() => window.__game.street.now());
      const r = (v) => Math.round(v * 100) / 100;
      console.log(
        `${name}: ${n ? `${n.doing} at ${r(n.x)},${r(n.z)} y ${r(n.y)} heading ${r(n.heading)} v ${r(n.speed)} act ${n.act} view ${r(n.view.distance)} cars ${n.cars}/${n.waiting} gear ${n.gear}` : 'up in the city'}`,
      );
    },
    walk: (s) => (phone ? stick(0, 0.62, s) : keys(['KeyW'], s)),
    run: (s) => (phone ? stick(0, 1, s) : keys(['KeyW', 'ShiftLeft'], s)),
    push: (x, y, s) => stick(Number(x), Number(y), s),
    look: async (deg, up = 0) => {
      const px = ((deg * Math.PI) / 180 / (phone ? 0.0058 : 0.0034)) | 0;
      const py = ((up * Math.PI) / 180 / (phone ? 0.0058 * 0.8 : 0.0034 * 0.8)) | 0;
      const [x, y] = [width * 0.68, height * 0.35];
      if (phone) await finger.down(3, x, y);
      else {
        await page.mouse.move(x, y);
        await page.mouse.down();
      }
      for (let k = 1; k <= 8; k++)
        if (phone) await finger.move(3, x + (px * k) / 8, y - (py * k) / 8);
        else await page.mouse.move(x + (px * k) / 8, y - (py * k) / 8);
      if (phone) await finger.up(3);
      else await page.mouse.up();
    },
    go: (s, wheel = 0) =>
      phone
        ? hold('go', s, Number(wheel))
        : keys(['KeyW', ...(wheel > 0 ? ['KeyD'] : wheel < 0 ? ['KeyA'] : [])], s),
    brake: (s, wheel = 0) => (phone ? hold('brake', s, Number(wheel)) : keys(['KeyS'], s)),
    press: async (id) => {
      if (phone) {
        await finger.down(2, ...(await mid(id)));
        await page.waitForTimeout(60);
        await finger.up(2);
      } else await page.getByTestId(`street-${id}`).click();
    },
    // The frames of the real thing while a move is made: `time 8 go`, with the CPU slowed (--throttle 4).
    time: async (s, move, ...args) => {
      const slow = async (rate) => {
        if (safari || !flag('throttle', '')) return;
        const cdp = await ctx.newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate });
        await cdp.detach();
      };
      await slow(Number(flag('throttle', '1')));
      const [f] = await Promise.all([
        page.evaluate((ms) => window.__game.recordFrames(ms), s * 1000),
        MOVES[move](s, ...args),
      ]);
      await slow(1);
      const at = (a, q) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)]?.toFixed(1);
      const { calls, triangles, gear } = await page.evaluate(async () => {
        const { calls, triangles } = (await window.__game.getState()).renderStats;
        return { calls, triangles, gear: window.__game.street.now()?.gear };
      });
      console.log(
        `${move} ${s} s: ${f.work.length} frames, work p50 ${at(f.work, 0.5)} p95 ${at(f.work, 0.95)} worst ${at(f.work, 0.9999)} ms, ` +
          `apart p50 ${at(f.interval, 0.5)} p95 ${at(f.interval, 0.95)} worst ${at(f.interval, 0.9999)} ms, ` +
          `${calls} calls, ${(triangles / 1e6).toFixed(2)}M triangles, gear ${gear}`,
      );
    },
    // A run of pictures while a move is made: `film w 6 3 walk` shoots w0 to w5 over three seconds of walking.
    film: async (name, n, s, move, ...args) => {
      const going = MOVES[move](s, ...args);
      for (let k = 0; k < n; k++) {
        const next = page.waitForTimeout((s * 900) / n);
        await page.screenshot({ path: `${out}/${name}${k}.png` });
        await next;
      }
      await going;
    },
    // Into a car, whichever way: called for, or one that is near.
    car: async () => {
      for (let k = 0; k < 5; k++) {
        if ((await page.evaluate(() => window.__game.street.now()?.doing)) === 'drive') return;
        await MOVES.press('act');
        await page.waitForTimeout(1300);
      }
    },
    up: () => page.getByTestId('street-up').click(),
    eval: (...js) => page.evaluate(js.join(' ')),
  };
  for (const line of flag('do', 'shot a; walk 2; shot b').split(';')) {
    const [name, ...args] = line.trim().split(/\s+/);
    if (!name) continue;
    const move = MOVES[name] ?? ((...a) => MOVES.press(name, ...a));
    try {
      await move(...args);
    } catch (e) {
      console.log(`${line.trim()}: ${e.message.split('\n')[0]}`);
    }
  }
} finally {
  await browser.close();
  try {
    process.kill(-server.pid);
  } catch {
    /* gone */
  }
}
process.exit(0);

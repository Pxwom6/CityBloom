// Dev (theme park): the front seat, as a player gets to it: a park built by touch, a ride's card, "Ride it!".
// Usage: npm run build:test && node scripts/dev/park/seatshot.mjs <out> [--ride wheel|tower|ship|carousel|teacups|haunted|slide|dodgems] [--coaster dipper|caterpillar|noodle] [--held side|up|laptop]
//        [--map distance,yaw,tilt] (nobody rides: the ride on the map, --moments 8 of them, --every 1.6 seconds)
//        [--steady] (somebody who has said "Dizzy?")
//        [--drive 1,4,12.5] (the dodgems, driven with a real thumb after the nearest hat: a picture at each of these seconds)
//        [--hitch 5] (the longest frames from "Ride it!" on for --till 12 seconds of the round, the page's processor so many times slower; --profile: and what they were at)
//        [--hour 13] [--at 0.1,0.35,…] (shares of the round) [--calm] (less motion) [--winter] [--film] (no stops: a picture every second) [--rock] (pressing whenever the button says so) [--perf] (how long its frames take) [--holds 0,1.2,2.4] (a carrot held out so long before each picture, by turns) (env PORT 4273, DIST dist-test)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { clickMain } from '../menu.mjs';

const args = process.argv.slice(2);
const out = args[0];
const opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const kind = opt('held', 'side');
const coaster = opt('coaster', 'dipper');
/** Where to stop for a picture: shares of the round. */
const AT = { coaster: '0.12,0.3,0.36,0.42,0.5,0.6,0.7,0.8', wheel: '0.05,0.12,0.23,0.35,0.44,0.56,0.7,0.85', tower: '0.1,0.28,0.45,0.555,0.64,0.675,0.695,0.715,0.77,0.95', teacups: '0.1,0.2,0.24,0.3,0.6,0.95', slide: '0.01,0.06,0.1,0.16,0.21,0.27,0.31,0.35,0.42,0.5,0.6,0.7,0.76,0.8,0.86,0.93', haunted: '0.01,0.07,0.092,0.14,0.193,0.215,0.3,0.365,0.4,0.474,0.54,0.62,0.722,0.752,0.768,0.8,0.838,0.87', ship: '0.1,0.234,0.39,0.44,0.468,0.493,0.52,0.545,0.65,0.95', carousel: '0.12,0.2,0.27,0.34,0.41,0.5,0.6,0.72,0.95', dodgems: '0.01,0.05,0.12,0.3,0.55,0.8,0.9,0.935,0.96' }; // prettier-ignore
const port = Number(process.env.PORT ?? 4273);
const HELD = {
  side: { use: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, insets: { left: 47, right: 47, bottom: 21, top: 0 } }, // prettier-ignore
  up: { use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, insets: { left: 0, right: 0, bottom: 34, top: 47 } }, // prettier-ignore
  laptop: { use: { viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 }, insets: null },
};
mkdirSync(out, { recursive: true });
const server = spawn('npx', ['vite', 'preview', '--outDir', process.env.DIST ?? 'dist-test', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true }); // prettier-ignore
// (A busy machine takes its time.)
for (
  let i = 0;
  i < 240 &&
  !(await fetch(`http://127.0.0.1:${port}/`).then(
    (r) => r.ok,
    () => false,
  ));
  i++
)
  await new Promise((r) => setTimeout(r, 250));
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
const { use, insets } = HELD[kind];
const touch = !!use.hasTouch;
try {
  const ctx = await browser.newContext({ ...use, reducedMotion: args.includes('--calm') ? 'reduce' : 'no-preference' }); // prettier-ignore
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
  page.on('pageerror', (e) => console.log('page error:', String(e.stack ?? e).slice(0, 600)));
  if (insets) await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets });
  if (args.includes('--hitch'))
    await page.addInitScript(() => {
      // Every program that is made, what for, and how long the page stood still for it.
      const w = (window.__made = []);
      const src = new WeakMap();
      const { shaderSource, linkProgram, attachShader, getProgramParameter, getProgramInfoLog } = WebGL2RenderingContext.prototype; // prettier-ignore
      const of = new WeakMap();
      WebGL2RenderingContext.prototype.shaderSource = function (sh, text) {
        src.set(sh, text);
        return shaderSource.call(this, sh, text);
      };
      WebGL2RenderingContext.prototype.attachShader = function (p, sh) {
        const text = src.get(sh) ?? '';
        const o = of.get(p) ?? { at: 0, waited: 0, name: '' };
        if (!o.name) o.name = `${/#define SHADER_TYPE (\w+)/.exec(text)?.[1]}${['USE_SKINNING', 'USE_INSTANCING ', 'USE_COLOR ', 'uLamps', 'USE_SHADOWMAP ', 'USE_FOG', 'DOUBLE_SIDED', 'USE_MAP '].filter((d) => text.includes(d.includes('USE') || d.includes('SIDED') ? `#define ${d.trim()}` : d)).map((d) => ` ${d.replace('USE_', '').trim().toLowerCase()}`).join('')}`; // prettier-ignore
        of.set(p, o);
        return attachShader.call(this, p, sh);
      };
      WebGL2RenderingContext.prototype.linkProgram = function (p) {
        const o = of.get(p);
        o.at = performance.now();
        w.push(o);
        return linkProgram.call(this, p);
      };
      for (const [name, f] of Object.entries({ getProgramParameter, getProgramInfoLog }))
        WebGL2RenderingContext.prototype[name] = function (p, q) {
          const from = performance.now();
          const got = f.call(this, p, q);
          const o = of.get(p);
          if (o) o.waited += performance.now() - from;
          return got;
        };
    });
  await page.addInitScript(
    (steadySeat) =>
      localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true, steadySeat })), // prettier-ignore
    args.includes('--steady'),
  );
  await page.goto(`http://127.0.0.1:${port}/`);
  await clickMain(page, 'main-load', { tap: touch });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(opt('save', 'Saves/Town20k.citybloom'))]); // prettier-ignore
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, { timeout: 180_000 }); // prettier-ignore
  await page.evaluate(() => window.__game.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 2_000_000 }));
  const press = (id) => (touch ? page.getByTestId(id).tap() : page.getByTestId(id).click());
  const park = () => page.evaluate(() => window.__game.getPark());
  // (Asked from here: a page's own wait takes a promise for a yes.)
  const until = async (fn, arg = null, timeout = 60_000) => {
    const end = Date.now() + timeout;
    while (!(await page.evaluate(fn, arg))) {
      if (Date.now() > end) throw new Error(`waited ${timeout} ms for ${String(fn).slice(0, 120)}`);
      await page.waitForTimeout(60);
    }
  };
  if (touch) await press('tool-build');
  else await press('tool-parks');
  await press('tool-park');
  if (!touch) {
    await page.waitForTimeout(1500);
    search: for (let y = 240; y < 640; y += 26)
      for (let x = 320; x < 1200; x += 60) {
        await page.mouse.move(x, y);
        await page.waitForTimeout(110);
        const g = (await park()).tool?.gate;
        if (g?.ok && g.squares >= 30) break search;
      }
    await page.mouse.down().then(() => page.mouse.up());
  } else {
    await until(() => window.__game.getPark().then((p) => !!p.tool?.gate));
    await press('park-gate');
  }
  await until(() => window.__game.getPark().then((p) => p.things.length === 1));
  const put = async (tab, id) => {
    await press(`park-tab-${tab}`);
    await press(`park-${id}`);
    await until(() => window.__game.getPark().then((p) => p.tool?.said || document.querySelector('[data-testid=tool-question]'))); // prettier-ignore
    if (await page.getByTestId('tool-question').isVisible()) {
      await press('tool-question-yes');
      await until(() => window.__game.getPark().then((p) => p.tool?.said));
    }
    const n = (await park()).things.length;
    // (Upright the button comes up where the card just was: a press sooner than this is a double tap's second.)
    await page.waitForTimeout(450);
    await page.getByTestId('park-build').click();
    await until((k) => window.__game.getPark().then((p) => p.things.length > k), n);
    // (A mouse has another of the same in hand by then.)
    if (!touch && (await park()).tool?.hand) await page.keyboard.press('Escape');
  };
  await put('coasters', coaster);
  for (const [t, r] of [['rides', ['tower', 'ship', 'teacups', 'haunted', 'slide', 'dodgems'].includes(opt('ride', '')) ? opt('ride', '') : 'wheel'], ['rides', 'carousel'], ['stalls', 'icecream']]) await put(t, r).catch(async (e) => { console.log(r, String(e).slice(0, 120), JSON.stringify((await park()).tool)); await page.screenshot({ path: `${out}/failed-${r}.png` }); }); // prettier-ignore
  await until(() => window.__game.getPark().then((p) => !p.drawn.waiting));
  await page.evaluate((h) => window.__game.setHour(h), Number(opt('hour', '13')));
  if (args.includes('--winter'))
    await page.evaluate(() =>
      window.__game.setWeatherLook({ season: [0, 0, 0, 1], kind: 'snow', strength: 0.5, snow: 1, wet: 0 }),
    );
  await page.evaluate(() => window.__game.setSpeed(1));
  if (touch) await press('tool-select');
  else await press('tool-select');
  await page.waitForTimeout(1500);
  if (args.includes('--gate')) {
    // Down in the street: outside the gate, just inside it, and beside the signpost; no ride.
    const { gateway: g } = await park();
    await page.evaluate((g) => void window.__game.street.goDown(g), g.out);
    await page.waitForFunction(() => window.__game.street.now()?.phase === 'on', null, { timeout: 60_000 });
    await page.waitForTimeout(500);
    if (await page.getByTestId('street-card-go').isVisible()) await press('street-card-go');
    const [c, s] = [Math.cos(g.heading), Math.sin(g.heading)];
    for (const [k, [inn, left, turn]] of [
      [0, 0, 0],
      [g.through + 1, 0, -0.5],
      [g.through + 7, 1, -2],
      [g.through - 1.5, 3, -0.1],
    ].entries()) {
      // prettier-ignore
      const [x, z] = [g.out.x + c * inn + s * left, g.out.z + s * inn - c * left];
      await page.evaluate(([x, z, h]) => window.__game.street.put(x, z, h), [x, z, g.heading + turn]);
      await page.waitForTimeout(1600);
      await page.screenshot({ path: `${out}/gate-${kind}-${k}.png` });
    }
  }
  const c = (await park()).things.find((t) => t.kind === opt('ride', 'coaster'));
  await page.evaluate((id) => window.__game.pickPark(id), c.id);
  let i = 0;
  let nth = 0;
  const shot = async (name) => {
    await page.screenshot({ path: `${out}/${String(++i).padStart(2, '0')}-${kind}-${name}.png` });
    const { floor, ...s } = (await park()).seat ?? {};
    console.log(name, JSON.stringify(s), floor ? `hats ${floor.cars.map((c) => c.hats.length)}, bumps ${floor.bumps}, ${floor.triangles} triangles` : ''); // prettier-ignore
  };
  if (args.includes('--map')) {
    // Nobody on it: how it goes by itself on the map.
    const [distance, yaw, tilt] = opt('map', '').split(',').map(Number);
    await page.keyboard.press('Escape').catch(() => undefined);
    const st = (await park()).stations.find((q) => q.id === c.id);
    const at = { x: st.x + Math.cos(st.heading) * 7, z: st.z + Math.sin(st.heading) * 7 };
    // (Seen from its front, and round from there by `yaw`.)
    const front = Math.atan2(-Math.cos(st.heading), -Math.sin(st.heading));
    await page.evaluate((o) => window.__game.setCamera(o), { ...at, distance, yaw: front + yaw, tilt });
    for (let k = 0; k < Number(opt('moments', '8')); k++) {
      await page.waitForTimeout(Number(opt('every', '1.6')) * 1000);
      await shot('map');
    }
    await browser.close();
    process.kill(-server.pid);
    process.exit(0);
  }
  if (args.includes('--gate')) await browser.close().then(() => (process.kill(-server.pid), process.exit(0)));
  await page.getByTestId('park-ride').waitFor();
  await page.waitForTimeout(800);
  await shot('card');
  if (args.includes('--hitch')) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(opt('hitch', '5')) });
    await page.waitForTimeout(3000);
    if (args.includes('--profile')) await cdp.send('Profiler.enable').then(() => cdp.send('Profiler.start'));
    await page.evaluate(() => {
      const w = (window.__long = { from: performance.now(), all: [], tasks: [] });
      let was = performance.now();
      const step = () => {
        const now = performance.now();
        w.all.push([was - w.from, now - was]);
        was = now;
        if (!w.over) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      new PerformanceObserver((l) => l.getEntries().forEach((e) => w.tasks.push([e.startTime - w.from, e.duration]))).observe({ entryTypes: ['longtask'] }); // prettier-ignore
      document.querySelector('[data-testid=park-ride]').click();
    });
    const till = Number(opt('till', '12'));
    let s = null;
    while (!s || s.phase !== 'on' || s.t < till) {
      await page.waitForTimeout(1500);
      s = (await park()).seat;
    }
    if (args.includes('--profile')) {
      const { profile } = await cdp.send('Profiler.stop');
      writeFileSync(`${out}/hitch.cpuprofile`, JSON.stringify(profile));
    }
    const got = await page.evaluate(async () => {
      window.__long.over = true;
      const { t } = (await window.__game.getPark()).seat;
      return { ...window.__long, zero: performance.now() - window.__long.from - t * 1000 };
    });
    const said = ([at, ms]) => `${ms.toFixed(0)} ms at ${((at - got.zero) / 1000).toFixed(1)}`;
    const top = (all) => [...all].sort((a, b) => b[1] - a[1]).slice(0, 14).sort((a, b) => a[0] - b[0]).map(said).join(', '); // prettier-ignore
    const sorted = got.all.map((q) => q[1]).sort((a, b) => a - b);
    console.log(`frames ${sorted.length}, median ${sorted[sorted.length >> 1].toFixed(1)} ms; the longest (at so many seconds of the round): ${top(got.all)}`); // prettier-ignore
    console.log(`tasks: ${top(got.tasks)}`);
    const made = await page.evaluate(() => window.__made.filter((o) => o.at > window.__long.from).map((o) => [o.at - window.__long.from, o.waited, o.name])); // prettier-ignore
    for (const [at, ms, name] of made) console.log(`  a program at ${((at - got.zero) / 1000).toFixed(2)}, waited ${ms.toFixed(0)} ms: ${name}`); // prettier-ignore
    await browser.close();
    process.kill(-server.pid);
    process.exit(0);
  }
  await press('park-ride');
  await until(() => window.__game.getPark().then((p) => !!p.seat));
  await page.waitForTimeout(700);
  await shot('way-in');
  // (With less movement there is no way in: it may be off already.)
  await until(() => window.__game.getPark().then((p) => p.seat?.phase !== 'in'));
  await page.waitForTimeout(500);
  await shot('station');
  await until(() => window.__game.getPark().then((p) => p.seat?.phase === 'on'));
  if (args.includes('--rock'))
    await page.evaluate(() => setInterval(() => document.querySelector('[data-testid=seat-hands][data-now]')?.click(), 60)); // prettier-ignore
  else if (args.includes('--spin'))
    await page.evaluate(() => setInterval(async () => { const b = document.querySelector('[data-testid=seat-hands][aria-pressed=false]'); if (b && (await window.__game.getPark()).seat?.t > 4) b.click(); }, 400)); // prettier-ignore
  else if (!args.includes('--still') && !['carousel', 'dodgems'].includes(opt('ride', '')))
    await press('seat-hands');
  const all = (await park()).seat.seconds;
  if (args.includes('--drive')) {
    const cdp = await ctx.newCDPSession(page);
    const left = opt('drive', '').split(',').map(Number);
    const at = { x: use.viewport.width * 0.22, y: use.viewport.height * 0.62 };
    const finger = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] }); // prettier-ignore
    let down = false;
    for (let s = (await park()).seat; s?.phase === 'on'; s = (await park()).seat) {
      const { floor: f, seat } = s;
      const me = f.cars[seat];
      const near = f.cars
        .map((c, i) => ({ c, i, far: Math.hypot(c.x - me.x, c.z - me.z) - Math.min(4, c.hats.length) }))
        .filter((o) => o.i !== seat && o.c.hats.length)
        .sort((a, b) => a.far - b.far)[0];
      if (near && s.t > 2.5 && s.t < 78) {
        // Round from the way they look, to the right.
        const a = Math.atan2(near.c.z - me.z, near.c.x - me.x) - f.yaw;
        const [x, y] = [at.x + Math.sin(a) * 40, at.y - Math.cos(a) * 40];
        if (touch) {
          if (!down) await finger('touchStart', at.x, at.y);
          await finger('touchMove', x, y);
        } else {
          await page.mouse.move(at.x, at.y);
          if (!down) await page.mouse.down();
          await page.mouse.move(x, y);
        }
        down = true;
      } else if (down) {
        await (touch ? finger('touchEnd') : page.mouse.up());
        down = false;
      }
      if (left.length && s.t >= left[0]) {
        const t = left.shift();
        await shot(`t-${t}`);
      } else await page.waitForTimeout(110);
    }
  } else if (args.includes('--film')) {
    while ((await park()).seat?.phase === 'on') {
      if (args.includes('--perf')) {
        const { t } = (await park()).seat;
        const all = Object.entries(await page.evaluate(() => window.__game.recordFrames(2500)));
        console.log(t.toFixed(1), all.map(([what, ms]) => `${what} ${(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(1)} ms`).join(', ')); // prettier-ignore
        continue;
      }
      await page.waitForTimeout(900);
      await shot('film');
    }
  } else
    for (const k of opt('at', AT[opt('ride', 'coaster')]).split(',').map(Number)) {
      await page.evaluate((t) => window.__game.seatAt(t), k * all);
      const holds =
        opt('ride', '') === 'carousel' ? opt('holds', '0,1.4,2.6,0,3.4').split(',').map(Number) : [];
      const hold = holds.length ? holds[nth++ % holds.length] : 0;
      await page.waitForTimeout(hold ? 1500 : 900);
      if (hold && !(await park()).seat.hands) await press('seat-hands');
      await page.waitForTimeout(hold * 1000);
      await shot(`at-${Math.round(k * 100)}`);
      if (hold && (await park()).seat.hands) await press('seat-hands');
      if (args.includes('--perf')) for (const [what, all] of Object.entries(await page.evaluate(() => window.__game.recordFrames(3000)))) { const s = all.sort((a, b) => a - b); console.log(`${what}: ${(s.reduce((a, b) => a + b, 0) / s.length).toFixed(1)} ms, 95 of 100 under ${s[Math.floor(s.length * 0.95)]?.toFixed(1)} (${s.length} frames)`); } // prettier-ignore
    }
  await page.evaluate(() => window.__game.seatAt(null));
  await until(() => window.__game.getPark().then((p) => p.seat?.phase === 'home'), null, 180_000);
  await page.waitForTimeout(900);
  await shot('home');
  await press('seat-off');
  await until(() => window.__game.getPark().then((p) => !p.seat));
  await page.waitForTimeout(600);
  await shot('back');
} finally {
  await browser.close();
  process.kill(-server.pid);
}

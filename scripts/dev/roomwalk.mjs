// Dev: every room walked through by touch, as on a phone held sideways, and what doesn't answer:
//   npx vite build --mode test --base /CityBloom/ --outDir dist-walk && node scripts/dev/roomwalk.mjs [--rooms R001,C212]
//     [--part 1/3] [--pages 3] [--hour 11] [--look] [--dist dist-walk] [--port 4480] [--webkit] [--slow 4] [--out report.json] [--shots dir]
// In each room: how long the door takes (`--slow`: on a processor so many times slower), a walk in from the mat, and a
// finger on every toy (one of a name): does it answer to its own name, is there something to be seen, and to be heard.
import { chromium, webkit } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';

const rest = process.argv.slice(2);
const opt = (name, or) => (rest.includes(`--${name}`) ? rest[rest.indexOf(`--${name}`) + 1] : or);
const port = Number(opt('port', 4480));
const hour = Number(opt('hour', 11));
const slow = Number(opt('slow', 1));
const shots = opt('shots', '');
if (shots) mkdirSync(shots, { recursive: true });
const all = readdirSync('src/models/recipes/inside', { recursive: true })
  .filter((f) => /\.ts$/.test(f) && !basename(f).startsWith('_'))
  .map((f) => basename(f, '.ts'))
  .sort();
const [part, of] = opt('part', '1/1').split('/').map(Number);
const rooms = (opt('rooms', '') ? opt('rooms', '').split(',') : all).filter((_, i) => i % of === part - 1);

const server = spawn('node', ['e2e/serve.mjs', opt('dist', 'dist-walk'), String(port), '/CityBloom/'], {
  stdio: 'ignore',
});
const safari = rest.includes('--webkit');
const browser = await (safari
  ? webkit.launch()
  : chromium.launch({
      args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'],
    }));
const found = [];
const report = [];
let next = 0;
const walk = async () => {
  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => found.push(`page error: ${e.stack}`));
  page.on('console', (m) => m.type() === 'error' && found.push(`console: ${m.text().slice(0, 300)}`));
  await page.addInitScript(() => {
    if (location.protocol !== 'http:') return;
    localStorage.setItem(
      'citybloom.settings',
      JSON.stringify({
        tips: false,
        graphicsChecked: true,
        reportsNotice: true,
        installOffered: true,
        quality: 'phone',
      }),
    );
    localStorage.setItem('citybloom.insideTold', '1');
    // What is heard, counted.
    window.__heard = 0;
    for (const k of ['AudioBufferSourceNode', 'OscillatorNode']) {
      const start = window[k]?.prototype.start;
      if (!start) continue;
      window[k].prototype.start = function (...a) {
        window.__heard++;
        return start.apply(this, a);
      };
    }
    // The room's picture, small: taken in the frame it was drawn in.
    const small = document.createElement('canvas');
    [small.width, small.height] = [211, 98];
    const ctx = small.getContext('2d', { willReadFrequently: true });
    window.__snap = () =>
      new Promise((done) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            const c = document.querySelector('[data-testid="inside-canvas"] canvas');
            ctx.drawImage(c, 0, 0, 211, 98);
            done(ctx.getImageData(0, 0, 211, 98).data);
          }),
        ),
      );
    // Dots that changed: in all, and in the forty pixels round a spot.
    window.__differ = (a, b, x, y) => {
      let [n, near] = [0, 0];
      for (let i = 0; i < a.length; i += 4) {
        if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) <= 36)
          continue;
        n++;
        if (Math.abs(((i / 4) % 211) * 4 - x) < 44 && Math.abs(Math.floor(i / 844) * 4 - y) < 44) near++;
      }
      return [n, near];
    };
  });
  for (let k = 0; ; k++)
    try {
      await page.goto(`http://127.0.0.1:${port}/CityBloom/?seed=rooms&paused=1`);
      break;
    } catch (e) {
      if (k > 40) throw e;
      await page.waitForTimeout(250);
    }
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 120_000,
  });
  await page.touchscreen.tap(420, 200);
  if (slow > 1) {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  }
  const now = () => page.evaluate(() => window.__game.getInside());
  let first = true;
  for (let design; (design = rooms[next++]);) {
    const say = (text) => (found.push(`${design}: ${text}`), console.log(`${design}: ${text}`));
    try {
      const ms = await page.evaluate(
        async ([design, hour]) => {
          const t = performance.now();
          window.__game.goInside({ design, when: { hour } });
          for (;;) {
            await new Promise((r) => requestAnimationFrame(r));
            const r = window.__game.getInside();
            if (r?.phase === 'open' && r.view.frames >= 2) return performance.now() - t;
            if (performance.now() - t > 30_000) return Infinity;
          }
        },
        [design, hour],
      );
      const line = { design, ms: Math.round(ms), toys: {} };
      report.push(line);
      if (!first && ms > 1500) say(`took ${Math.round(ms)} ms to come up`);
      first = false;
      const quick = rest.includes('--quick');
      await page.waitForTimeout(quick ? 300 : 900);
      let r = await now();
      line.tris = r.view.tris;
      line.calls = r.view.calls;
      line.draw = r.view.ms;
      if (shots)
        await page.screenshot({ path: `${shots}/${design}.jpg`, type: 'jpeg', quality: 80, scale: 'css' });
      if (!r.own) say('opened on a dressed room, not its own');
      if (!quick) {
        // In from the mat: a thumb on the left, up the screen.
        const from = (await now()).you;
        const at = { x: 160, y: 270 };
        const cdp = safari ? null : await context.newCDPSession(page);
        const touch = (type, x, y) =>
          cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }],
          });
        if (cdp) {
          await touch('touchStart', at.x, at.y);
          await touch('touchMove', at.x + 3, at.y - 50);
          await page.waitForTimeout(700);
          await touch('touchEnd');
          await page.waitForTimeout(250);
          const { you } = await now();
          line.walked = Math.hypot(you.x - from.x, you.z - from.z);
          if (line.walked < 0.6) say(`a thumb walks them ${line.walked.toFixed(2)} m in from the mat`);
        }
        const free = r.free;
        const seen = new Set();
        for (const toy of r.toys) {
          if (toy.tread || seen.has(toy.name)) continue;
          seen.add(toy.name);
          // (A name shared by several: any of them will do.)
          const mine = r.toys.map((t, k) => (t.name === toy.name ? k : -1)).filter((k) => k >= 0);
          r = await now();
          // Its middle first, then here and there on it, as anybody would.
          let spots = mine.slice(0, 4).flatMap((k) => {
            const t = r.toys[k];
            const over = t.spots.flatMap(([x0, y0, x1, y1]) =>
              [
                [0.5, 0.5],
                [0.25, 0.5],
                [0.75, 0.5],
                [0.5, 0.2],
                [0.5, 0.8],
                [0.1, 0.3],
                [0.9, 0.3],
              ].map(([a, b]) => [x0 + (x1 - x0) * a, y0 + (y1 - y0) * b]),
            );
            return [[t.x, t.y], ...over].slice(0, 15);
          });
          // (Where it can be seen behind others, a player's eye finds it at once: the same places, those first where a
          // finger would be on it, and a finer look if none of them is.)
          const on = async (at) => {
            const found = await page.evaluate((at) => window.__game.getInside(at).found, at);
            return at.filter((_, i) => mine.includes(found[i]));
          };
          let good = await on(spots);
          if (!good.length)
            for (const k of mine.slice(0, 2)) {
              const s = r.toys[k].spots;
              const [x0, y0] = [0, 1].map((q) => Math.min(...s.map((b) => b[q])));
              const [x1, y1] = [2, 3].map((q) => Math.max(...s.map((b) => b[q])));
              const fine = Array.from({ length: 96 }, (_, i) => [
                x0 + ((x1 - x0) * ((i % 12) + 0.5)) / 12,
                y0 + ((y1 - y0) * (Math.floor(i / 12) + 0.5)) / 8,
              ]);
              good.push(...(await on(fine)).slice(0, 6));
            }
          spots = [...good, ...spots.filter((p) => !good.includes(p))].slice(0, 20);
          let answer = null;
          const others = new Set();
          for (const [x, y] of spots) {
            if (x < free.x + 2 || y < free.y + 2 || x > free.x + free.w - 2 || y > free.y + free.h - 2)
              continue;
            const clear = await page.evaluate(
              ([x, y]) => document.elementFromPoint(x, y)?.closest('button') === null,
              [x, y],
            );
            if (!clear) continue;
            const before = await page.evaluate(
              async ([x, y]) => {
                const g = window.__game.getInside();
                const [a, heard] = [await window.__snap(), window.__heard];
                await new Promise((r) => setTimeout(r, 170));
                const b = await window.__snap();
                window.__was = b;
                return {
                  on: g.toys.map((t) => t.on),
                  by: g.by,
                  heard,
                  still: window.__differ(a, b, x, y),
                };
              },
              [x, y],
            );
            await page.touchscreen.tap(x, y);
            const after = await page.evaluate(
              async ([x, y]) => {
                await new Promise((r) => setTimeout(r, 200));
                const b = await window.__snap();
                let most = window.__differ(window.__was, b, x, y);
                const g = window.__game.getInside();
                const heard = window.__heard;
                for (const wait of [350, 450]) {
                  await new Promise((r) => setTimeout(r, wait));
                  const more = window.__differ(window.__was, await window.__snap(), x, y);
                  most = most.map((n, k) => Math.max(n, more[k]));
                }
                return { on: g.toys.map((t) => t.on), by: g.by, heard, most };
              },
              [x, y],
            );
            // (Another may just have come to its own end.)
            const turned = after.on.map((on, k) => (on !== before.on[k] ? k : -1)).filter((k) => k >= 0);
            const spoke = after.by && after.by.n !== before.by?.n ? after.by.name : null;
            if (turned.some((k) => mine.includes(k)) || spoke === toy.name) {
              answer = {
                seen: after.most,
                still: before.still,
                heard: after.heard - before.heard,
                was: mine.some((k) => before.on[k]),
              };
              break;
            }
            const other = turned.find((k) => after.on[k]);
            others.add(other !== undefined ? r.toys[other].name : (spoke ?? 'nothing'));
          }
          line.toys[toy.name] = answer ?? [...others];
          if (!answer)
            say(
              `no finger finds “${toy.name}” (${[...others].join(', ') || 'off the screen'})${toy.reached ? '' : ', nor can it be walked to'}`,
            );
          else {
            const [seen, still] = [answer.seen, answer.still];
            // (One that was going already is stopped by a tap: that is seen by its standing still.)
            if (!answer.was && seen.every((n, k) => n <= still[k] * 1.25 + (k ? 5 : 12)))
              say(
                `“${toy.name}” shows little: ${seen[0]} dots of 20678 (${still[0]} without it), ${seen[1]} close by (${still[1]})`,
              );
            if (!answer.heard) say(`“${toy.name}” is not heard`);
          }
        }
        // Round about and close up: is a wall ever between the player and the picture?
        if (cdp && rest.includes('--look'))
          for (let k = 0; k < 4; k++) {
            await touch('touchStart', 520, 210);
            for (let q = 1; q <= 8; q++) await touch('touchMove', 520 + q * 28, 210);
            await touch('touchEnd');
            if (k === 1)
              await page.evaluate(() => {
                const c = document.querySelector('[data-testid="inside-canvas"] canvas');
                for (let q = 0; q < 12; q++)
                  c.dispatchEvent(
                    new WheelEvent('wheel', {
                      deltaY: -120,
                      bubbles: true,
                      cancelable: true,
                      clientX: 420,
                      clientY: 200,
                    }),
                  );
              });
            await page.waitForTimeout(700);
            await page.screenshot({
              path: `${shots}/${design}-turn${k}.jpg`,
              type: 'jpeg',
              quality: 78,
              scale: 'css',
            });
          }
        await cdp?.detach();
      }
      console.log(
        design,
        line.ms,
        'ms',
        line.tris,
        line.calls,
        'calls',
        Object.keys(line.toys).length,
        'toys',
        (line.walked ?? 0).toFixed(1),
        'm',
      );
      await page.getByTestId('inside-out').tap({ timeout: 5_000 });
      await page.waitForFunction(() => !window.__game.getInside(), null, { timeout: 10_000 });
    } catch (e) {
      say(`stopped: ${String(e).split('\n')[0]}`);
      await page
        .evaluate(() => document.querySelector('[data-testid="inside-out"]')?.click())
        .catch(() => {});
      await page.waitForTimeout(500);
    }
  }
};
try {
  await Promise.all(Array.from({ length: Number(opt('pages', 1)) }, walk));
  const t = report.map((r) => r.ms).sort((a, b) => a - b);
  console.log(
    `${report.length} rooms; opening: median ${t[t.length >> 1]} ms, slowest ${t.at(-1)} ms; ${found.length} found`,
  );
} finally {
  if (opt('out', '')) writeFileSync(opt('out', ''), JSON.stringify({ found, report }, null, 1));
  await browser.close();
  server.kill();
}

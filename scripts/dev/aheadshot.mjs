// What a player of a shared city sees at the press (net-smooth, part two), in pictures: a mate's town, the line
// held so that the room can't answer, and then let go. One picture before, one at the press, one with the answer.
//
//   VITE_RELAY_URL=ws://127.0.0.1:8901 npx vite build --mode test --outDir dist-feel
//   node scripts/dev/aheadshot.mjs <out> [--dist dist-feel] [--port 4500] [--relay 8901] [--phone] [--hour 22]
//     [--save public/demo.citybloom]
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { clickMain } from './menu.mjs';

const out = process.argv[2];
const arg = (name, or) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? or : process.argv[i + 1];
};
const [PAGES, RELAY] = [Number(arg('port', '4500')), Number(arg('relay', '8901'))];
const dist = arg('dist', 'dist-feel');
const phone = process.argv.includes('--phone');
const hour = Number(arg('hour', '14'));
await mkdir(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const pages = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try {
    const body = await readFile(join(dist, path === '/' ? 'index.html' : path));
    res.writeHead(200, { 'content-type': TYPES[extname(path === '/' ? '.html' : path)] ?? 'text/html' });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(PAGES, '127.0.0.1');
const relay = spawn(process.execPath, ['--import', 'tsx', 'relay/local.ts', String(RELAY)], {
  stdio: ['ignore', 'pipe', 'inherit'],
});
process.on('exit', () => relay.kill());
await new Promise((r) => relay.stdout.once('data', r));
const browser = await chromium.launch({
  args: ['--use-angle=metal', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'],
});
async function player(name, color, small) {
  const ctx = await browser.newContext(
    small
      ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }
      : { viewport: { width: 1280, height: 800 } },
  );
  await ctx.addInitScript(
    ([name, color]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name, color }));
      const s = { tips: false, graphicsChecked: true, quality: 'high', autosave: false, reportsNotice: true };
      localStorage.setItem('citybloom.settings', JSON.stringify(s));
      const send = WebSocket.prototype.send;
      const held = [];
      WebSocket.prototype.send = function (data) {
        if (window.__line) held.push([this, data]);
        else send.call(this, data);
      };
      window.__letGo = () => {
        window.__line = false;
        for (const [ws, data] of held.splice(0)) send.call(ws, data);
      };
    },
    [name, color],
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error(`${name}: ${e.message}`));
  return page;
}
const until = async (what, fn, ms = 90_000) => {
  const t = Date.now();
  while (!(await fn())) {
    if (Date.now() - t > ms) throw new Error(`waited too long for ${what}`);
    await sleep(100);
  }
};
const net = (p) => p.evaluate(() => window.__game?.getNet() ?? null);
const ready = (p) => p.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });

const ada = await player('Ada', 0, false);
await ada.goto(`http://127.0.0.1:${PAGES}/`);
await clickMain(ada, 'main-load', { timeout: 90_000 });
await ada.getByTestId('import-file').setInputFiles(arg('save', 'public/demo.citybloom'));
await ada.waitForURL(/\?load=/, { timeout: 90_000 }).catch(() => undefined);
await ready(ada);
await ada.evaluate(async () => {
  const g = window.__game;
  await g.setSpeed?.(0);
  await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 500_000 });
});
await ada.keyboard.press('Escape');
await ada.getByTestId('pause-invite').click();
await until('the room', async () => (await net(ada))?.state === 'playing');
const sam = await player('Sam', 1, phone);
await sam.goto(`http://127.0.0.1:${PAGES}/?join=${(await net(ada)).invite}`);
await ready(sam);
await until('Sam', async () => (await net(sam))?.state === 'playing');
for (const id of ['room-panel', 'room-intro']) {
  const close = sam.getByTestId(id).getByRole('button').last();
  if (await close.isVisible().catch(() => false)) await close.click();
}

/** A new road from a street of the town through the thickest trees, one the city would take. */
const plan = await sam.evaluate(async () => {
  const g = window.__game;
  const civic = g.getCivics().filter((c) => !/pylon|pump|plant/.test(c.def));
  const cx = civic.reduce((a, c) => a + c.x, 0) / civic.length;
  const cz = civic.reduce((a, c) => a + c.z, 0) / civic.length;
  const found = [];
  for (let x = cx - 500; x <= cx + 500; x += 5)
    for (let z = cz - 500; z <= cz + 500; z += 5) {
      if (!/^(street|avenue)$/.test(g.onShow(x, z).kind)) continue;
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        let trees = 0;
        for (let s = 30; s <= 150 && trees > -1; s += 10) {
          const o = g.onShow(x + dx * s, z + dz * s);
          trees = o.road || o.building ? -1 : trees + o.trees;
        }
        // (From the middle of a street, for a junction of three.)
        const through = [-24, 24].every((d) => g.onShow(x + dz * d, z + dx * d).road);
        if (trees > 0 && through) found.push({ trees, x, z, dx, dz });
      }
    }
  found.sort((a, b) => b.trees - a.trees);
  for (const f of found.slice(0, 400)) {
    const { x, z, dx, dz } = f;
    const points = [
      { x, z },
      { x: x + dx * 150, z: z + dz * 150 },
    ];
    const cmd = { type: 'buildRoad', road: 'avenue', points };
    if ((await g.preview(cmd)).ok) return { ...f, cmd };
  }
  return null;
});
if (!plan) throw new Error('No road through the trees fits in this town');
const [mx, mz] = [plan.x + plan.dx * 60, plan.z + plan.dz * 60];
for (const p of [ada, sam])
  await p.evaluate(
    ([x, z, d, h]) => {
      window.__game.setHour(h);
      window.__game.setCamera({ x, z, distance: d, yaw: 0.5, tilt: 0.75 });
    },
    [mx, mz, phone ? 250 : 300, hour],
  );
const tag = `${phone ? 'phone' : 'laptop'}-${hour}`;
const shoot = async (p, what) => {
  await sleep(2500);
  await p.evaluate(() => window.__game.waitFrames(4));
  await p.screenshot({ path: join(out, `${tag}-${what}.png`) });
};
await shoot(sam, '1-before');
await sam.evaluate(() => void (window.__line = true));
// The road; then a street off it, whichever way the land lets it go, and homes along that.
const count = await sam.evaluate(async (plan) => {
  const g = window.__game;
  window.__done = 0;
  let n = 0;
  const go = (c) => (n++, void g.dispatch(c).then((r) => (window.__done += r.ok ? 1 : 100)));
  go(plan.cmd);
  await new Promise((r) => setTimeout(r, 800));
  for (const along of [80, 60, 100, 40])
    for (const d of [1, -1]) {
      const at = (s) => ({
        x: plan.x + plan.dx * along + plan.dz * s * d,
        z: plan.z + plan.dz * along + plan.dx * s * d,
      });
      const street = { type: 'buildRoad', road: 'street', points: [at(0), at(90)] };
      if (n > 1 || !(await g.preview(street)).ok) continue;
      go(street);
      await new Promise((r) => setTimeout(r, 800));
      go({ type: 'zone', zone: 'R', area: { kind: 'brush', points: [at(55)], radius: 34 } });
    }
  return n;
}, plan);
await shoot(sam, '2-at-the-press');
await ada.getByTestId('room-panel').getByRole('button', { name: 'Close' }).click();
await shoot(ada, '2-the-others-meanwhile');
console.log('answered while the line was held:', await sam.evaluate(() => window.__done));
await sam.evaluate(() => window.__letGo());
await until('the answers', () => sam.evaluate((n) => window.__done >= n, count));
console.log('taken by the room:', await sam.evaluate(() => window.__done), 'of', count);
await shoot(sam, '3-answered');
await browser.close();
pages.close();
relay.kill();
process.exit(0);

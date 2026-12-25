// How direct a shared city feels in real pages (net-smooth): two players in one room over lines slowed by so
// many milliseconds there and back. Presses what a player presses (a road, a street made wider and that undone,
// a stop, the ground raised, a zone, a building put down, moved and cleared away, a road bulldozed, pause) and
// times it from the press to the frame that shows it, on the player's own screen and on the mate's; then how
// evenly the time on show and the mate's cursor move while the city runs.
//
//   VITE_RELAY_URL=ws://127.0.0.1:8901 npx vite build --mode test --outDir dist-feel
//   node scripts/dev/netfeel.mjs [--dist dist-feel] [--port 4500] [--relay 8900] [--lines 60,150,400] [--rounds 4] [--slow 4] [--shots dir]
//
// --slow: the guest's page runs on a processor so many times slower. Ports 4500 (pages), 8900 (relay), 8901
// (the slowed line in front of it).
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { chromium } from 'playwright';
import { WebSocket, WebSocketServer } from 'ws';

const arg = (name, or) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? or : process.argv[i + 1];
};
const dist = arg('dist', 'dist-feel');
const lines = arg('lines', '60,150,400').split(',').map(Number);
const rounds = Number(arg('rounds', '4'));
const slow = Number(arg('slow', '1'));
const shots = arg('shots', '');
const PAGES = Number(arg('port', '4500'));
const RELAY = Number(arg('relay', '8900'));
const LINE = RELAY + 1;
if (shots) await mkdir(shots, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- the pages, the relay and the slowed line
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
};
const pages = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path === '/' ? 'index.html' : path;
  try {
    const body = await readFile(join(dist, file));
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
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
let rtt = 0;
let sent = 0;
const line = new WebSocketServer({ port: LINE, host: '127.0.0.1' });
line.on('connection', (near, req) => {
  const far = new WebSocket(`ws://127.0.0.1:${RELAY}${req.url}`);
  const open = new Promise((r) => far.once('open', r));
  // In order, each way, half the time there and back plus some jitter.
  const way = (to) => {
    const queue = [];
    let at = 0;
    return (data, binary) => {
      const now = performance.now();
      at = Math.max(at, now + rtt / 2 + Math.random() ** 3 * rtt * 0.5);
      queue.push([data, binary]);
      setTimeout(() => {
        const [d, b] = queue.shift();
        if (to.readyState === 1) to.send(d, { binary: b });
      }, at - now);
    };
  };
  const up = way(far);
  const down = way(near);
  near.on('message', (d, b) => (sent++, void open.then(() => up(d, b))));
  far.on('message', (d, b) => down(d, b));
  near.on('close', () => far.close());
  far.on('close', () => near.close());
  far.on('error', () => near.close());
});

const browser = await chromium.launch({
  args: [
    '--use-angle=metal',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--disable-background-timer-throttling',
  ],
});
const problems = [];
const t00 = performance.now();
async function player(name, color) {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 700 } });
  await ctx.addInitScript(
    ([name, color]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name, color }));
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({ tips: false, graphicsChecked: true, quality: 'medium', autosave: false }),
      );
    },
    [name, color],
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  return page;
}
const ready = (p) => p.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
const net = (p) => p.evaluate(() => window.__game.getNet());
const until = async (what, fn, ms = 60_000) => {
  const t = Date.now();
  while (!(await fn())) {
    if (Date.now() - t > ms) throw new Error(`waited too long for ${what}`);
    await sleep(50);
  }
};

const host = await player('Ada', 0);
await host.goto(`http://127.0.0.1:${PAGES}/?paused=1&seed=rooms&preset=river&name=Roomsby`);
await ready(host);
const cz = await host.evaluate(async () => {
  const g = window.__game;
  const z = (await g.getState()).highwayZ;
  await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  await g.dispatch({
    type: 'buildRoad',
    road: 'avenue',
    points: [
      { x: 24, z },
      { x: 624, z },
    ],
  });
  return z;
});
await host.keyboard.press('Escape');
await host.getByTestId('pause-invite').click();
await until('the room', async () => (await net(host))?.state === 'playing');
const room = await net(host);
const guest = await player('Sam', 1);
await guest.goto(`http://127.0.0.1:${PAGES}/?join=${room.invite}`);
await ready(guest);
await until('the guest', async () => (await net(guest))?.state === 'playing');
if (slow > 1)
  await (await guest.context().newCDPSession(guest)).send('Emulation.setCPUThrottlingRate', { rate: slow });
for (const p of [host, guest]) {
  if (await p.getByTestId('room-panel').isVisible())
    await p.getByTestId('room-panel').getByRole('button', { name: 'Close' }).click();
  await p.evaluate((cz) => window.__game.setCamera({ x: 330, z: cz, distance: 620, yaw: 0, tilt: 0.5 }), cz);
  // The time of a press, and a watch for the first frame that shows what it did.
  await p.evaluate(() => {
    for (const k of ['pointerdown', 'pointerup', 'keydown'])
      window.addEventListener(
        k,
        () => (window.__press = { ...window.__press, [k]: performance.timeOrigin + performance.now() }),
        true,
      );
    window.__watch = (kind, x, z, want) => {
      window.__seen = null;
      const t0 = performance.now();
      const look = () => {
        const s = window.__game.onShow(x, z);
        // (Seen before this frame is drawn: it is on the screen with it.)
        if (kind === 'height' ? s.height > want : s[kind] === want)
          window.__seen = performance.timeOrigin + performance.now();
        else if (performance.now() - t0 < 20_000) requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    };
  });
}
/** On the guest's map: is the tool in hand happy with where it is? */
const happy = () =>
  guest.evaluate(() => /\bok\b/.test(document.querySelector('[data-testid="tool-hint"]')?.className ?? ''));
const choose = async (id) => {
  const b = guest.getByTestId(id);
  if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click();
};
const at = (p, x, z) => p.evaluate(([x, z]) => window.__game.worldToScreen(x, z), [x, z]);

/** Press on the guest's page, watch both: ms until each shows it. */
async function timed(kind, x, z, want, press, by = 'pointerup') {
  for (const p of [host, guest]) await p.evaluate((a) => window.__watch(...a), [kind, x, z, want]);
  await press();
  const seen = [];
  for (const p of [guest, host]) {
    await until(`${kind} at ${x},${z}`, () => p.evaluate(() => window.__seen !== null), 25_000).catch((e) =>
      problems.push(String(e)),
    );
    seen.push(await p.evaluate(() => window.__seen));
  }
  const pressed = await guest.evaluate((by) => window.__press[by], by);
  return seen.map((s) => (s === null ? NaN : s - pressed));
}

const mid = (l) => [...l].filter((v) => !Number.isNaN(v)).sort((a, b) => a - b);
const say = (l) => {
  const s = mid(l);
  return s.length
    ? `${s[Math.floor(s.length / 2)].toFixed(0).padStart(5)} (${s.at(-1).toFixed(0)})`
    : '    -';
};
let k = 0;
await host.getByTestId('speed-1').click();
await until('the city to run', async () => (await net(guest)).speed === 1);
await sleep(4000);
console.log('From the press to the picture, ms: median (worst), on the own screen | on the mate’s');
for (const ms of lines) {
  rtt = ms;
  await sleep(2500);
  const got = {};
  const add = (what, [own, mate]) => {
    if (process.env.LOG) console.error(`${ms} ms, ${k}: ${what} ${Math.round(own)} | ${Math.round(mate)}`);
    if (Number.isNaN(own) && shots)
      void guest.screenshot({ path: join(shots, `missed-${ms}-${k}-${what}.png`) });
    got[what] ??= [[], []];
    got[what][0].push(own);
    got[what][1].push(mate);
  };
  for (let r = 0; r < rounds; r++, k++) {
    // (Clear of the cards that come up on the left.)
    const x = 230 + (k % 9) * 40;
    const south = k % 18 < 9 ? 1 : -1;
    const end = cz + south * 70;
    // A road: from the avenue, two clicks.
    await guest.getByTestId('tool-road').click();
    const street = guest.getByTestId('road-street');
    if ((await street.getAttribute('aria-pressed')) !== 'true') await street.click();
    const a = await at(guest, x, cz);
    const b = await at(guest, x, end);
    await guest.mouse.click(a.x, a.y);
    await guest.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
    await guest.mouse.move(b.x, b.y, { steps: 4 });
    await sleep(300 + ms);
    add('road', await timed('road', x, cz + south * 45, true, () => guest.mouse.click(b.x, b.y)));
    await guest.keyboard.press('Escape');
    await sleep(200 + ms);
    const m = await at(guest, x, cz + south * 45);
    // Made wider, and that undone.
    await choose('road-avenue');
    await guest.getByTestId('mode-upgrade').click();
    await guest.mouse.move(m.x + 3, m.y, { steps: 3 });
    await sleep(300 + ms);
    add('widen', await timed('kind', x, cz + south * 45, 'avenue', () => guest.mouse.click(m.x, m.y)));
    await sleep(300 + ms);
    add(
      'undo',
      await timed('kind', x, cz + south * 45, 'street', () => guest.keyboard.press('Control+z'), 'keydown'),
    );
    await choose('road-street');
    await guest.getByTestId('mode-straight').click();
    await sleep(200 + ms);
    // A bus stop on the avenue, and the ground raised well away from it all.
    await guest.getByTestId('tool-transit').click();
    await choose('place-busstop');
    const st = await at(guest, x + 20, cz);
    await guest.mouse.move(st.x, st.y, { steps: 3 });
    await sleep(300);
    // (Too near the last one, now and then.)
    const free = await guest.evaluate(([x, z]) => !window.__game.onShow(x, z).stop, [x + 20, cz]);
    if (free && k % 2 === 0)
      add('stop', await timed('stop', x + 20, cz, true, () => guest.mouse.click(st.x, st.y)));
    await guest.getByTestId('tool-terrain').click();
    await choose('terrain-raise');
    const [gx, gz] = [x, cz - south * 150];
    const g = await at(guest, gx, gz);
    await guest.mouse.move(g.x, g.y, { steps: 3 });
    await sleep(300);
    const low = await guest.evaluate(([x, z]) => window.__game.onShow(x, z).height, [gx, gz]);
    add('ground', await timed('height', gx, gz, low + 0.2, () => guest.mouse.click(g.x, g.y), 'pointerdown'));
    await guest.getByTestId('tool-select').click();
    await sleep(200 + ms);
    // Homes beside it.
    await guest.getByTestId('tool-zone').click();
    const homes = guest.getByTestId('zone-R');
    if ((await homes.getAttribute('aria-pressed')) !== 'true') await homes.click();
    const h = await at(guest, x + 12, cz + south * 45);
    await guest.mouse.move(h.x, h.y, { steps: 3 });
    add(
      'zone',
      await timed('zone', x + 12, cz + south * 45, 1, () => guest.mouse.click(h.x, h.y), 'pointerdown'),
    );
    await guest.getByTestId('tool-select').click();
    if (shots && r === 0) await guest.screenshot({ path: join(shots, `zone-${ms}.png`) });
    // A small park beside the road, further along, and away with it.
    await guest.getByTestId('tool-parks').click();
    const park = guest.getByTestId('place-park_small');
    if ((await park.getAttribute('aria-pressed')) !== 'true') await park.click();
    let spot = null;
    for (const [dx, dz] of [
      [-16, 40],
      [16, 40],
      [-16, 24],
      [16, 24],
      [-16, 56],
      [16, 56],
    ]) {
      const p = await at(guest, x + dx, cz + south * dz);
      await guest.mouse.move(p.x, p.y, { steps: 3 });
      await sleep(250);
      if (await happy()) {
        spot = { p, x: x + dx, z: cz + south * dz };
        break;
      }
    }
    if (!spot) problems.push(`no room for a park at ${x}`);
    else {
      const before = await guest.evaluate(() => window.__game.getCivics().map((c) => c.id));
      // (Its middle isn't under the pointer: it snaps to the road, so where it stands is asked of the sim's own.)
      const count = before.length;
      for (const p of [host, guest])
        await p.evaluate((n) => {
          window.__seen = null;
          const t0 = performance.now();
          const look = () => {
            if (window.__game.getCivics().length > n)
              window.__seen = performance.timeOrigin + performance.now();
            else if (performance.now() - t0 < 20_000) requestAnimationFrame(look);
          };
          requestAnimationFrame(look);
        }, count);
      await guest.mouse.click(spot.p.x, spot.p.y);
      const seen = [];
      for (const p of [guest, host]) {
        await until('the park', () => p.evaluate(() => window.__seen !== null), 25_000).catch((e) =>
          problems.push(String(e)),
        );
        seen.push(await p.evaluate(() => window.__seen));
      }
      const pressed = await guest.evaluate(() => window.__press.pointerup);
      add(
        'building',
        seen.map((v) => (v === null ? NaN : v - pressed)),
      );
      if (shots && r === 0) await guest.screenshot({ path: join(shots, `park-${ms}.png`) });
      await sleep(600 + ms * 2);
      const mine = () =>
        guest.evaluate((ids) => window.__game.getCivics().find((c) => !ids.includes(c.id)), before);
      let c = await mine();
      // Picked up, and put down on the other side of the road.
      if (c) {
        await guest.getByTestId('tool-select').click();
        const q = await at(guest, c.x, c.z);
        await guest.mouse.click(q.x, q.y);
        const pick = guest.getByTestId('move-civic');
        const up = await pick.click({ timeout: 4000 }).then(
          () => true,
          () => false,
        );
        if (!up) problems.push(`the park at ${c.x},${c.z} was not picked up`);
        if (!up && shots) await guest.screenshot({ path: join(shots, `not-picked-${k}.png`) });
        for (const dz of up ? [24, 40, 56, 64] : []) {
          const to = await at(guest, x + (spot.x > x ? -16 : 16), cz + south * dz);
          await guest.mouse.move(to.x, to.y, { steps: 3 });
          await sleep(250);
          if (!(await happy())) continue;
          for (const p of [host, guest])
            await p.evaluate(
              ([id, x]) => {
                window.__seen = null;
                const t0 = performance.now();
                const look = () => {
                  const c = window.__game.getCivics().find((c) => c.id === id);
                  if (c && Math.abs(c.x - x) > 2) window.__seen = performance.timeOrigin + performance.now();
                  else if (performance.now() - t0 < 20_000) requestAnimationFrame(look);
                };
                requestAnimationFrame(look);
              },
              [c.id, c.x],
            );
          await guest.mouse.click(to.x, to.y);
          const seen = [];
          for (const p of [guest, host]) {
            await until('the park moved', () => p.evaluate(() => window.__seen !== null), 25_000).catch((e) =>
              problems.push(String(e)),
            );
            seen.push(await p.evaluate(() => window.__seen));
          }
          const pressed = await guest.evaluate(() => window.__press.pointerup);
          add(
            'move',
            seen.map((v) => (v === null ? NaN : v - pressed)),
          );
          break;
        }
        await guest.getByTestId('tool-select').click();
        await sleep(600 + ms * 2);
        c = await mine();
      }
      await guest.getByTestId('tool-bulldoze').click();
      if (c) {
        const q = await at(guest, c.x, c.z);
        await guest.mouse.move(q.x, q.y, { steps: 3 });
        await sleep(250);
        add('bulldoze', await timed('building', c.x, c.z, false, () => guest.mouse.click(q.x, q.y)));
      }
    }
    // And the road, with all that stands on it.
    await guest.getByTestId('tool-bulldoze').click();
    await sleep(200 + ms);
    await guest.mouse.move(m.x + 3, m.y, { steps: 3 });
    await sleep(250);
    add('road gone', await timed('road', x, cz + south * 45, false, () => guest.mouse.click(m.x, m.y)));
    await guest.getByTestId('tool-select').click();
    // Pause, and on again.
    for (const [what, to] of [
      ['pause', 0],
      ['go on', 1],
    ]) {
      add(what, await timed('speed', x, cz, to, () => guest.getByTestId(`speed-${to}`).click()));
      await sleep(800);
    }
  }
  // Fifteen seconds of the city running and the guest pointing about.
  const watch = (p) =>
    p.evaluate(
      () =>
        new Promise((done) => {
          const t0 = performance.now();
          let last = null;
          const r = { frames: 0, still: 0, leaps: 0, moves: 0, far: 0 };
          const look = (now) => {
            const s = window.__game.onShow(0, 0);
            if (last) {
              const dt = (now - last.now) / 1000;
              r.frames++;
              const by = s.time - last.time;
              // Under a fifth of its pace for a frame: it stands; four times it: it leaps (eight ticks a second).
              if (by < dt * 8 * 0.2) r.still++;
              if (by > dt * 8 * 4 + 0.5) r.leaps++;
              if (s.mates.length && last.mates.length) {
                const d = Math.hypot(s.mates[0] - last.mates[0], s.mates[1] - last.mates[1]);
                if (d > 0.05) r.moves++;
                r.far = Math.max(r.far, d);
              }
            }
            last = { ...s, now };
            if (now - t0 < 15_000) requestAnimationFrame(look);
            else done(r);
          };
          requestAnimationFrame(look);
        }),
    );
  const seen = Promise.all([watch(host), watch(guest)]);
  const c = await at(guest, 330, cz);
  const t1 = performance.now();
  while (performance.now() - t1 < 15_000) {
    const a = (performance.now() - t1) / 1500;
    await guest.mouse.move(c.x + 220 * Math.cos(a), c.y + 120 * Math.sin(a));
    await sleep(30);
  }
  const [h, g] = await seen;
  const pc = (v, r) => `${((v / r.frames) * 100).toFixed(0)} %`;
  console.log(
    `${String(ms).padStart(4)} ms the time on show stands still ${pc(h.still, h)} of the host's frames, ${pc(g.still, g)} of the guest's; leaps ${h.leaps} and ${g.leaps}; ` +
      `the guest's cursor moves in ${pc(h.moves, h)} of the host's frames, at most ${h.far.toFixed(0)} m at once (${(h.frames / 15).toFixed(0)} frames a second)`,
  );
  for (const what of Object.keys(got))
    console.log(`${String(ms).padStart(4)} ms ${what.padEnd(9)} ${say(got[what][0])} | ${say(got[what][1])}`);
}
console.log(
  `${((sent / (performance.now() - t00)) * 1000).toFixed(1)} messages a second to the relay from both`,
);
for (const p of problems) console.log('problem:', p);
await browser.close();
line.close();
relay.kill();
pages.close();
process.exit(0);

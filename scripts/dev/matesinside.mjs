// Friends in one room of a shared city (docs/plans/mates-inside.md): pictures of every page, and what each knows.
// Usage: VITE_RELAY_URL=ws://127.0.0.1:8990 npx vite build --mode test --outDir dist-mates-inside
//   node scripts/dev/matesinside.mjs <out> [--n 2] [--hour 13] [--only room,sit,dance,street,panel] [--def C121,R0]
//   [--device phone|laptop|upright] [--dist dist-mates-inside] [--port 4490] [--relay 8990] [--city Saves/Ashton.citybloom]
//   --only beat [--lines 10,90] [--clocks 0,700]: how far apart the pages play the dance tune, and hear it, in ms; each
//   page on a line that takes so long there and back (with jitter), its own clock so far out.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright';
import { WebSocket, WebSocketServer } from 'ws';
import { clickMain } from './menu.mjs';

const out = process.argv[2] ?? 'shots';
const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const N = Number(flag('n', '2'));
// (Before anybody else is in it: a shared city's clock is the room's.)
const hour = Number(flag('hour', '13'));
const only = flag('only', 'room').split(',');
const defs = flag('def', 'C').split(',');
const device = flag('device', 'phone');
const [PORT, RELAY] = [Number(flag('port', '4490')), Number(flag('relay', '8990'))];
const [width, height] = { phone: [844, 390], upright: [390, 844], laptop: [1280, 800] }[device];
const phone = device !== 'laptop';
mkdirSync(out, { recursive: true });

const vite = ['vite', 'preview', '--outDir', flag('dist', 'dist-mates-inside'), '--host', '127.0.0.1'];
const kids = [
  ['npx', [...vite, '--port', `${PORT}`, '--strictPort']],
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

const PEOPLE = [
  ['Ada', 0, null],
  ['Sam', 3, [4, 5, 7, 2, 7, 0, 0, 0, 17, 0, 9, 0, 0, 1, 0, 4, 0]],
  ['Mia', 2, [8, 8, 0, 1, 0, 0, 12, 0, 17, 5, 17, 5, 0, 3, 0, 0, 0]],
  ['Kit', 1, [2, 4, 13, 0, 0, 0, 10, 19, 3, 6, 9, 1, 0, 7, 0, 0, 0]],
];
const each = (name) => (flag(name, null) ?? '').split(',').filter(Boolean).map(Number);
const [lines, clocks] = [each('lines'), each('clocks')];
/** A player's own way to the relay, so long there and back and in order, with jitter. */
lines.forEach((rtt, k) => {
  const server = new WebSocketServer({ port: RELAY + 1 + k, host: '127.0.0.1' });
  server.on('connection', (near, req) => {
    const far = new WebSocket(`ws://127.0.0.1:${RELAY}${req.url}`);
    const open = new Promise((r) => far.once('open', r));
    const way = (to) => {
      let at = 0;
      return (data, binary) => {
        const now = performance.now();
        at = Math.max(at, now + rtt / 2 + Math.random() ** 3 * rtt * 0.5);
        setTimeout(() => to.readyState === 1 && to.send(data, { binary }), at - now);
      };
    };
    const [up, down] = [way(far), way(near)];
    near.on('message', (d, b) => void open.then(() => up(d, b)));
    far.on('message', (d, b) => down(d, b));
    near.on('close', () => far.close());
    far.on('close', () => near.close());
    far.on('error', () => near.close());
  });
});
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
let players = 0;
async function player(name, color) {
  const nth = players++;
  const { defaultBrowserType: _b, viewport: _v, ...iphone } = devices['iPhone 13'];
  const ctx = await browser.newContext(
    phone
      ? { ...iphone, deviceScaleFactor: 2, viewport: { width, height }, screen: { width, height } }
      : { viewport: { width, height }, deviceScaleFactor: 1 },
  );
  await ctx.addInitScript(
    ([n, c, s]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      localStorage.setItem('citybloom.settings', JSON.stringify(s));
      localStorage.setItem('citybloom.insideTold', '1');
    },
    [
      name,
      color,
      {
        ...{ tips: false, graphicsChecked: true, crashReports: false, reportsNotice: true, streetCard: true },
        ...{ roomIntro: true, quality: phone ? 'phone' : 'high', shadows: false, drawDistance: 'near' },
      },
    ],
  );
  if (only.includes('beat'))
    await ctx.addInitScript(
      ([relay, port, wrong]) => {
        // Every note as it goes to the loudspeaker: when it is heard, by this machine's own time.
        const [now, W, heard] = [Date.now, WebSocket, (window.heard = [])];
        const start = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function (t) {
          const { contextTime: c, performanceTime: p } = this.context.getOutputTimestamp();
          heard.push(performance.timeOrigin + p + (t - c) * 1000);
          return start.call(this, t);
        };
        Date.now = () => now() + wrong;
        if (port)
          window.WebSocket = class extends W {
            constructor(url, ...more) {
              super(String(url).replace(`:${relay}`, `:${port}`), ...more);
            }
          };
      },
      [RELAY, lines.length ? RELAY + 1 + nth : 0, clocks[nth] ?? 0],
    );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`${name}: page error:`, e.message));
  page.on('console', (m) => m.type() === 'error' && console.log(`${name}:`, m.text()));
  if (device === 'phone') {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', {
      insets: { left: 47, right: 47, bottom: 21, top: 0 },
    });
  }
  return page;
}
const playing = (p) =>
  p.waitForFunction(() => window.__game?.getNet?.()?.state === 'playing', null, { timeout: 180_000 });
const room = (p) => p.evaluate(() => window.__game.getInside());
const shot = async (p, name) => {
  await p.screenshot({ path: `${out}/${name}.png` });
  console.log(`${name}.png`);
};
const untilHour = (p, h) =>
  p.evaluate(async (h) => {
    const g = window.__game;
    const now = ((await g.getState()).tick + 7 * 60) % 1440;
    await g.advance((h * 60 - now + 1440) % 1440 || 1);
  }, h);
const inside = async (p, on) => {
  await p.evaluate((on) => window.__game.goInside(on, 0), on);
  await p.waitForFunction(() => (window.__game.getInside()?.view.frames ?? 0) > 20, null, {
    timeout: 60_000,
  });
};
/** Each of them to a place of their own on the floor, by a tap as a finger would. */
const spread = async (pages) => {
  const r = await room(pages[0]);
  const { free } = r;
  for (const [k, p] of pages.entries()) {
    const at = [
      [0.36, 0.62],
      [0.52, 0.72],
      [0.62, 0.58],
      [0.45, 0.5],
    ][k];
    await p.mouse.click(free.x + free.w * at[0], free.y + free.h * at[1]);
    await p.waitForTimeout(150);
  }
  await pages[0].waitForTimeout(2600);
};
const told = async (p, name) =>
  console.log(
    name,
    JSON.stringify(
      (await room(p)).friends.map((f) => [
        f.name,
        f.state,
        +f.x.toFixed(2),
        +f.z.toFixed(2),
        f.doing,
        f.seen,
      ]),
    ),
  );

try {
  const pages = [];
  const ada = await player(...PEOPLE[0]);
  pages.push(ada);
  await ada.goto(`http://127.0.0.1:${PORT}/`);
  await clickMain(ada, 'main-load', { timeout: 120_000 });
  await Promise.all([
    ada.waitForURL(/\?load=/),
    ada.getByTestId('import-file').setInputFiles(flag('city', 'Saves/Ashton.citybloom')),
  ]);
  await ada.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await untilHour(ada, hour);
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await playing(ada);
  const { invite } = await ada.evaluate(() => window.__game.getNet());
  for (const who of PEOPLE.slice(1, N)) {
    const p = await player(...who);
    pages.push(p);
    await p.goto(`http://127.0.0.1:${PORT}/?join=${invite}`);
    await playing(p);
  }
  for (const [k, p] of pages.entries()) {
    for (let k = 0; k < 3 && (await p.evaluate(() => window.__game.getShell().screens.length)); k++)
      await p.keyboard.press('Escape');
    if (PEOPLE[k][2]) await p.evaluate((l) => window.__game.street.look(l), PEOPLE[k][2]);
  }
  for (const def of defs) {
    const on = await ada.evaluate((def) => {
      const g = window.__game;
      const b = g.getBuildings().find((b) => b.def.startsWith(def) && b.state === 1);
      return b ? { building: b.id } : null;
    }, def);
    if (!on) {
      console.log(`no ${def} in this city`);
      continue;
    }
    const tag = `${def}-${hour}`;
    if (only.includes('street')) {
      // Out before the door, with friends behind it: their names over it, the list, a call, and in after them.
      for (const p of pages.slice(1)) await inside(p, on);
      await ada.evaluate((id) => {
        const g = window.__game;
        const b = g.getBuildings().find((b) => b.id === id);
        g.street.goDown({ x: b.x, z: b.z });
      }, on.building);
      await ada.waitForFunction(() => window.__game.street.now()?.phase === 'on', null, { timeout: 90_000 });
      await ada.evaluate((id) => {
        const { street } = window.__game;
        const d = street.doors(60, 5).find((d) => d.id === id);
        if (d) street.put(d.from.x, d.from.z, d.out + Math.PI, d.y + 1);
      }, on.building);
      await ada.waitForTimeout(1500);
      await shot(ada, `${tag}-street-door`);
      await ada.getByTestId('mates-chip').click();
      await ada.waitForTimeout(500);
      await shot(ada, `${tag}-street-list`);
      await ada.getByTestId('mates-chip').click();
      await pages[1].getByTestId('inside-mates').click();
      await shot(pages[1], `${tag}-street-call`);
      await pages[1].getByTestId('inside-call').click();
      await ada.getByTestId('mates-called').waitFor();
      await ada.waitForTimeout(400);
      await shot(ada, `${tag}-street-called`);
      await ada.getByTestId('mates-call-go').click();
      await ada.waitForFunction(() => (window.__game.getInside()?.view.frames ?? 0) > 20, null, {
        timeout: 60_000,
      });
      await shot(ada, `${tag}-street-in`);
    }
    if (!only.includes('street')) await inside(ada, on);
    console.log(tag, (await room(ada)).design, (await room(ada)).name);
    if (!only.includes('street')) for (const p of pages.slice(1)) await inside(p, on);
    await pages.at(-1).waitForTimeout(1500);
    await spread(pages);
    for (const [k, p] of pages.entries()) await told(p, PEOPLE[k][0]);
    if (only.includes('room')) {
      await pages[1].getByTestId('inside-wave').click();
      await ada.waitForTimeout(350);
      await Promise.all(pages.map((p, k) => shot(p, `${tag}-room-${PEOPLE[k][0]}`)));
    }
    if (only.includes('sit')) {
      for (const p of pages) {
        const seat = (await room(p)).seats.find((s) => !s.taken && s.x > 60 && s.x < width - 60);
        if (seat) await p.mouse.click(seat.x, seat.y);
        await p.waitForTimeout(500);
      }
      await ada.waitForTimeout(3000);
      await Promise.all(pages.map((p, k) => shot(p, `${tag}-sit-${PEOPLE[k][0]}`)));
    }
    if (only.includes('dance')) {
      await spread(pages);
      for (const p of pages) await p.getByTestId('inside-dance').click();
      await ada.waitForTimeout(2500);
      await Promise.all(pages.map((p, k) => shot(p, `${tag}-dance-${PEOPLE[k][0]}`)));
    }
    if (only.includes('beat')) {
      // They dance for a while; every page is asked which beat it last played, and when.
      for (const p of pages) await p.getByTestId('inside-dance').click();
      const beats = pages.map(() => new Map());
      const from = Date.now();
      const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
      const told = (since, until) => {
        const off = [];
        for (const [beat, [at, asked]] of beats[0])
          if (asked >= since && asked < until)
            for (const b of beats.slice(1)) if (b.has(beat)) off.push(Math.abs(b.get(beat)[0] - at));
        return `${off.length} beats, ${middle(off)?.toFixed(1)} apart, ${Math.max(...off).toFixed(1)} at worst`;
      };
      await Promise.all(pages.map((p) => p.evaluate(() => (window.heard.length = 0))));
      while (Date.now() - from < 45_000)
        await Promise.all(
          pages.map(async (p, k) => {
            const { tune } = await room(p);
            beats[k].set(tune.beat, [tune.at, Date.now() - from]);
            await p.waitForTimeout(60);
          }),
        );
      console.log(`${tag} the first 12 s: ${told(0, 12_000)}`);
      console.log(`${tag} after that: ${told(12_000, 1e9)}`);
      // What was sent to the loudspeakers lies on quarters of a second: how far apart two pages' quarters are.
      const heard = await Promise.all(pages.map((p) => p.evaluate(() => window.heard)));
      const quarter = heard.map((l) => {
        const late = l.filter((t) => t > from + 12_000);
        const at = late[0] ?? 0;
        return at + middle(late.map((t) => ((((t - at + 125) % 250) + 250) % 250) - 125));
      });
      const apart = quarter.map((t) => Math.abs(((((t - quarter[0] + 125) % 250) + 250) % 250) - 125));
      console.log(
        `${tag} heard: ${heard.map((l) => l.length)} notes, ${apart.map((d) => d.toFixed(1))} apart`,
      );
    }
    if (only.includes('panel')) {
      await ada.getByTestId('inside-mates').click();
      await ada.waitForTimeout(400);
      await shot(ada, `${tag}-panel`);
      await ada.getByTestId('inside-emote-4').click();
      await pages[1].waitForTimeout(500);
      await shot(pages[1], `${tag}-emote`);
      await shot(ada, `${tag}-emote-own`);
    }
    if (only.includes('leave')) {
      await pages[1].evaluate(() => window.__game.comeOut());
      for (let k = 0; k < 4; k++) {
        await ada.waitForTimeout(180);
        await shot(ada, `${tag}-leave-${k}`);
      }
    }
    for (const p of pages) await p.evaluate(() => window.__game.comeOut());
    await ada.waitForTimeout(900);
  }
} finally {
  await browser.close();
}
process.exit(0);

// What Step Inside costs a phone (docs/plans/light-feet.md): opens saved cities as the owner's phone would, held
// sideways, on this Mac's graphics without a window, and measures over the city, in the street and behind doors.
//   memory  the page's heap after a collection, its process (footprint) and what is on the graphics chip, over the
//           city, down in the street, in a room, out, up, and after so many times round (--rounds 30); --groups adds what of the scene grew,
//           --about a drive all about town
//   times   from the tap to the street and from the door to the room, the first time and the next, with the page's
//           CPU so many times slower (--throttle 4,6), and the longest the page stood still on the way
//   work    the game's own work a frame, draw calls and triangles: over the city by day and by night, in the busiest
//           street, at a crossing at night in the rain, with ten friends, dressed up at night, in
//           a room, and in a zoo, a theme park and a coaster's front seat if the city has them (zootown.ts and
//           parktown.ts beside this make one); --profile adds what the time went on,
//           --series how it went from second to second
// Usage: npm run build:test && node scripts/dev/lightfeet.mjs memory|times|work [--dist dist-test,dist-live]
//          [--cities 20k] [--throttle 4] [--rounds 30] [--seconds 4] [--turns 2] [--scenes city,street,…]
//          [--port 4500] [--shots dir] [--json out.json] [--shadows]
// Builds are measured turn about. One without the street (the live game before it) is measured over the city only.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { originalPositionFor, TraceMap } from '@jridgewell/trace-mapping';
import { chromium, devices } from 'playwright';
import { clickMain } from './menu.mjs';
import { gpuTracker, processRss } from './pageMemory.mjs';

const what = process.argv[2] ?? 'memory';
const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const on = (name) => process.argv.includes(`--${name}`);
const dists = flag('dist', 'dist-test').split(',');
const cities = flag('cities', '20k').split(',');
const FILES = {
  demo: 'public/demo.citybloom',
  ashton: 'Saves/Ashton.citybloom',
  '20k': 'Saves/Town20k.citybloom',
  bench: process.env.BENCH ?? 'bench-results/city.gz',
};
const throttles = flag('throttle', '4').split(',').map(Number);
const seconds = Number(flag('seconds', '4'));
const turns = Number(flag('turns', '1'));
const rounds = Number(flag('rounds', '30'));
const shots = flag('shots', '');
const PORT = Number(flag('port', '4500'));
if (shots) mkdirSync(shots, { recursive: true });

const servers = dists.map((d, i) =>
  spawn(
    'npx',
    ['vite', 'preview', '--outDir', d, '--host', '127.0.0.1', '--port', String(PORT + i), '--strictPort'],
    { stdio: 'ignore', detached: true },
  ),
);
process.on('exit', () => {
  for (const s of servers)
    try {
      process.kill(-s.pid);
    } catch {
      /* gone */
    }
});
for (let i = 0; i < dists.length; i++)
  for (let k = 0; k < 80; k++) {
    if (await fetch(`http://127.0.0.1:${PORT + i}/`).catch(() => null)) break;
    await new Promise((r) => setTimeout(r, 250));
  }

const pct = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0;
};
const mb = (b) => b / 1048576;
const f = (v, n = 1) => v.toFixed(n);
const out = [];

async function open(i, city, uncapped) {
  const browser = await chromium.launch({
    args: [
      '--use-angle=metal',
      ...(uncapped ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []),
      '--js-flags=--expose-gc',
    ],
  });
  const { defaultBrowserType: _b, viewport: _v, ...iphone } = devices['iPhone 13'];
  const size = { width: 874, height: 402 };
  const ctx = await browser.newContext({ ...iphone, viewport: size, screen: size, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.addInitScript((s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)), {
    ...{ tips: false, graphicsChecked: true, crashReports: false, reportsNotice: true, streetCard: true },
    ...{ quality: 'phone', shadows: on('shadows'), drawDistance: 'near', fpsCap: uncapped ? 0 : 60 },
  });
  await page.addInitScript(gpuTracker);
  await page.goto(`http://127.0.0.1:${PORT + i}/`);
  await clickMain(page, 'main-load', { timeout: 180_000 });
  await Promise.all([
    page.waitForURL(/\?load=/, { timeout: 180_000 }),
    page.getByTestId('import-file').setInputFiles(FILES[city] ?? city),
  ]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 300_000,
  });
  await page.evaluate(() => window.__game.waitFrames(20));
  const cdp = await ctx.newCDPSession(page);
  // (The first card a new city shows would lie over it.)
  const has = await page.evaluate(() => !!window.__game.street?.goDown);
  return { browser, page, cdp, has };
}

const slow = (cdp, rate) => cdp.send('Emulation.setCPUThrottlingRate', { rate });
const wait = (page, ms) => page.waitForTimeout(ms);
const toHour = (page, h) =>
  page.evaluate(async (h) => {
    const g = window.__game;
    g.setSpeed(0);
    const now = ((await g.getState()).tick + 7 * 60) % 1440;
    await g.advance((h * 60 - now + 1440) % 1440 || 1);
    await g.waitFrames(8);
    g.setSpeed(1);
  }, h);

/** The spot with the most cars about it, and the nearest crossing of four streets to it: the first build's, for all. */
const pinned = new Map();
let scene = '';
const busiest = async (page) => {
  if (!pinned.has(scene)) pinned.set(scene, await lookForCars(page));
  return pinned.get(scene);
};
const lookForCars = (page) =>
  page.evaluate(() => {
    const g = window.__game;
    const cars = g.getCars();
    let best = { n: -1, x: 0, z: 0 };
    for (const c of cars) {
      const n = cars.filter((o) => Math.hypot(o.x - c.x, o.z - c.z) < 70).length;
      if (n > best.n) best = { n, x: c.x, z: c.z };
    }
    let cross = null;
    let far = Infinity;
    for (let dx = -160; dx <= 160; dx += 8)
      for (let dz = -160; dz <= 160; dz += 8) {
        const away = Math.hypot(dx, dz);
        if (away >= far) continue;
        const j = g.junctionAt(best.x + dx, best.z + dz);
        if (j && j.arms >= 4) [cross, far] = [{ x: best.x + dx, z: best.z + dz }, away];
      }
    return { ...best, cross: cross ?? { x: best.x, z: best.z } };
  });

const down = async (page, at) => {
  await page.evaluate((at) => window.__game.street.goDown(at), at);
  await page.waitForFunction(() => window.__game.street.now()?.phase === 'on', null, { timeout: 90_000 });
};
const up = async (page) => {
  await page.keyboard.press('Escape');
  await page
    .waitForFunction(() => window.__game.street.now() === null, null, { timeout: 8_000 })
    .catch(async () => {
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => window.__game.street.now() === null, null, { timeout: 60_000 });
    });
};
/** Doors near by that somebody can stand before, facing them. */
const doorsNear = (page, reach = 200) =>
  page.evaluate((reach) => window.__game.street.doors(reach, 3.2).slice(0, 200), reach);
/** Before a door until the button offers to go in (null: it doesn't). */
const stand = async (page, d) => {
  await page.evaluate((d) => window.__game.street.put(d.from.x, d.from.z, d.out + Math.PI, d.y + 1), d);
  return page
    .waitForFunction(() => window.__game.street.now()?.offer?.label, null, { timeout: 2_500 })
    .then(
      // (Once they have landed, and where somebody is let in: elsewhere there is only a knocker.)
      async () => {
        await wait(page, 700);
        return page.evaluate(() => window.__game.street.now()?.offer?.label === 'Go in');
      },
      () => false,
    );
};
/** Doors that open, about `at` and further and further from it: at most `most` of them, and three of a kind. */
const openDoors = async (page, at, most) => {
  const out = [];
  const kinds = new Map();
  const seen = new Set();
  for (let r = 0; r <= 600 && out.length < most; r += 100)
    for (let k = 0; k < Math.max(1, r / 50) && out.length < most; k++) {
      const a = (k / Math.max(1, r / 50)) * 2 * Math.PI;
      await page.evaluate(
        ([x, z]) => window.__game.street.put(x, z, 0),
        [at.x + Math.cos(a) * r, at.z + Math.sin(a) * r],
      );
      await wait(page, 300);
      let tries = 0;
      for (const d of await doorsNear(page)) {
        const kind = d.kind === 'civic' ? 'town' : d.kind;
        const key = `${d.from.x.toFixed()},${d.from.z.toFixed()}`;
        if (out.length >= most || seen.has(key) || (kinds.get(kind) ?? 0) >= 3) continue;
        if (tries++ >= 5) break;
        seen.add(key);
        if (!(await stand(page, d))) continue;
        kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
        out.push(d);
      }
    }
  return out;
};
/** In by the button; the first of several bells. */
const goIn = async (page) => {
  const here = page.getByTestId('inside');
  for (let k = 0; ; k++) {
    await page.keyboard.press('KeyG');
    const in_ = await here.waitFor({ timeout: 12_000 }).then(
      () => true,
      () => false,
    );
    if (in_) break;
    if (k > 3)
      throw new Error(`no way in: ${JSON.stringify(await page.evaluate(() => window.__game.street.now()))}`);
  }
  await page.waitForFunction(
    () => /bells|open|shut/.test(document.querySelector('[data-testid=inside]')?.dataset.phase ?? ''),
    null,
    { timeout: 60_000 },
  );
  if ((await here.getAttribute('data-phase')) === 'bells')
    await page.getByTestId('inside-bells').getByRole('button').first().click();
  await page.waitForFunction(() => (window.__game.getInside()?.view.frames ?? 0) > 2, null, {
    timeout: 60_000,
  });
};
const comeOut = async (page) => {
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => !window.__game.getInside() && window.__game.street.now()?.indoors === 'out',
    null,
    { timeout: 60_000 },
  );
};

// ---- memory

async function held(page, cdp) {
  await cdp.send('HeapProfiler.enable');
  for (let k = 0; k < 2; k++) await cdp.send('HeapProfiler.collectGarbage');
  await wait(page, 400);
  await cdp.send('HeapProfiler.collectGarbage');
  const heap = await cdp.send('Runtime.getHeapUsage');
  const dom = await cdp.send('Memory.getDOMCounters');
  const [gpu, objects] = await page.evaluate(() => [window.__gpuBytes(), window.__gpuObjects()]);
  return {
    heap: mb(heap.usedSize),
    ...{ buffers: mb(heap.backingStorageSize ?? 0), page: processRss().private },
    ...{ gpu: mb(gpu), objects, nodes: dom.nodes, listeners: dom.jsEventListeners },
  };
}

async function memory(i, city) {
  scene = city;
  const { browser, page, cdp, has } = await open(i, city, false);
  const rows = [];
  let was = new Map();
  const note = async (name) => {
    const r = { stage: name, ...(await held(page, cdp)) };
    rows.push(r);
    if (on('groups')) {
      // What of the scene has grown or shrunk since the last line, on the chip and as the page's own arrays (MB).
      const now = new Map(
        (await page.evaluate(() => window.__game.memoryBreakdown())).map((g) => [g.name, g]),
      );
      const none = { cpu: 0, gpu: 0, geometries: 0 };
      const turn = (n) => (n > 0 ? '+' : '') + f(n);
      const moved = [...new Set([...was.keys(), ...now.keys()])].flatMap((n) => {
        const [a, b] = [was.get(n) ?? none, now.get(n) ?? none];
        const big = Math.abs(b.gpu - a.gpu) > 0.2 || Math.abs(b.cpu - a.cpu) > 0.2;
        return big ? [`${n} ${turn(b.gpu - a.gpu)}/${turn(b.cpu - a.cpu)} (${b.geometries})`] : [];
      });
      console.log(`    ${moved.join(', ')}`);
      was = now;
      const blocks = await page.evaluate(() => {
        const by = {};
        for (const g of ['buildings', 'civics'])
          for (const m of window.__game.inspectGroup(g)) {
            const level = /-(plain|near|far|sky)-/.exec(m.name)?.[1];
            if (!level) continue;
            const b = (by[level] ??= { n: 0, shown: 0, triangles: 0 });
            b.n++;
            b.shown += m.visible;
            b.triangles += m.triangles;
          }
        return by;
      });
      console.log(
        `    blocks held (on show), thousands of triangles: ${Object.entries(blocks)
          .map(([l, b]) => `${l} ${b.n} (${b.shown}) ${f(b.triangles / 1e3, 0)}`)
          .join(', ')}`,
      );
    }
    console.log(
      `  ${name.padEnd(26)} page ${f(r.page, 0).padStart(4)} MB, chip ${f(r.gpu, 0).padStart(4)} MB, together ${f(r.page + r.gpu, 0).padStart(4)}; ` +
        `heap ${f(r.heap)} + ${f(r.buffers)} MB, ${r.objects} things on the chip, ${r.nodes} nodes, ${r.listeners} listeners`,
    );
  };
  console.log(`\n${dists[i]}, ${city}`);
  await toHour(page, 13);
  await page.evaluate(() => window.__game.setCamera('city'));
  await wait(page, 5000);
  await note('over the city');
  if (has) {
    const spot = await busiest(page);
    await down(page, spot.cross);
    await wait(page, 4000);
    await note('in the street');
    if (on('about')) {
      // All round the middle of town, as far as a quarter of an hour's driving takes them.
      const spots = [];
      for (let r = 90; r <= 900; r += 90)
        for (let k = 0; k < Math.round(r / 22); k++) spots.push([r, (k / Math.round(r / 22)) * 2 * Math.PI]);
      for (const [r, a] of spots) {
        await page.evaluate(
          ([x, z]) => window.__game.street.put(x, z, 0),
          [spot.cross.x + Math.cos(a) * r, spot.cross.z + Math.sin(a) * r],
        );
        await wait(page, 250);
      }
      await note('after going all about');
      await wait(page, 30_000);
      await note('half a minute later');
      await up(page);
      await page.evaluate(() => window.__game.setCamera('city'));
      await wait(page, 4000);
      await note('up again');
      out.push({ dist: dists[i], city, rows });
      return browser.close();
    }
    const doors = await openDoors(page, spot.cross, 6);
    if (!doors.length) throw new Error('no door here opens');
    for (const d of doors) if (await stand(page, d)) break;
    await goIn(page);
    await wait(page, 2500);
    await note('in a room');
    await comeOut(page);
    await wait(page, 2000);
    await note('out again');
    await up(page);
    await page.evaluate(() => window.__game.setCamera('city'));
    await wait(page, 4000);
    await note('up again');
    for (let k = 1; k <= rounds; k++) {
      await down(page, spot.cross);
      const d = doors[k % doors.length];
      if (await stand(page, d)) {
        await goIn(page);
        await wait(page, 300);
        await comeOut(page);
      }
      await up(page);
      if (k % 10 === 0 || k === rounds) {
        await page.evaluate(() => window.__game.setCamera('city'));
        await wait(page, 4000);
        await note(`up, after ${k} times`);
      }
    }
  }
  out.push({ dist: dists[i], city, rows });
  await browser.close();
}

// ---- times

/** Runs `go` and waits for `done`, both in the page: how long it took, and the longest the page stood still. */
const timed = (page, go, done, arg) =>
  page.evaluate(
    async ([go, done, arg]) => {
      const act = new Function('arg', go);
      const over = new Function('arg', `return (${done})`);
      const t0 = performance.now();
      let last = t0;
      let still = 0;
      act(arg);
      return new Promise((resolve) => {
        const look = () => {
          const t = performance.now();
          still = Math.max(still, t - last);
          last = t;
          if (over(arg)) resolve({ ms: t - t0, still });
          else if (t - t0 > 60_000) resolve({ ms: Infinity, still });
          else requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      });
    },
    [go, done, arg],
  );

async function times(i, city) {
  scene = city;
  for (const rate of throttles) {
    const { browser, page, cdp, has } = await open(i, city, false);
    if (!has) return void (await browser.close());
    await toHour(page, 13);
    const spot = await busiest(page);
    await page.evaluate(
      (s) => window.__game.setCamera({ ...s, distance: 260, yaw: 0.4, tilt: 0 }),
      spot.cross,
    );
    await page.evaluate(() => window.__game.waitFrames(20));
    await slow(cdp, rate);
    const row = { dist: dists[i], city, rate };
    const show = (r) => `${f(r.ms / 1000, 2)} s (still for ${f(r.still, 0)} ms)`;
    for (const which of ['first', 'next']) {
      if (on('profile')) {
        await cdp.send('Profiler.enable');
        await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
        await cdp.send('Profiler.start');
      }
      row[`${which}Down`] = await timed(
        page,
        'void window.__game.street.goDown(arg)',
        "window.__game.street.now()?.phase === 'on'",
        spot.cross,
      );
      if (on('profile')) {
        const { profile } = await cdp.send('Profiler.stop');
        console.log(
          `\n${dists[i]} ${city}, down the ${which} time, ${rate} times slower (all of it as one frame)`,
        );
        costs(profile, dists[i], 1);
      }
      await wait(page, 1500);
      if (which === 'first') {
        await slow(cdp, 1);
        // (One of each kind of building: homes, shops, works, the town's own.)
        row.doors = await openDoors(page, spot.cross, 5);
        // Their part of the game must not be here already because somebody stood by a door.
        await slow(cdp, rate);
      }
      await up(page);
      await wait(page, 1000);
    }
    await down(page, spot.cross);
    row.rooms = [];
    for (const d of row.doors) {
      if (!(await stand(page, d))) continue;
      await wait(page, 600);
      const before = await page.evaluate(() => performance.getEntriesByType('resource').length);
      const first = on('profile') && !row.rooms.length;
      if (first) {
        await cdp.send('Profiler.enable');
        await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
        await cdp.send('Profiler.start');
      }
      const r = await timed(
        page,
        "window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyG', key: 'g', bubbles: true }));" +
          "window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyG', key: 'g', bubbles: true }))",
        "(() => { const b = document.querySelector('[data-testid=inside-bells] button'); if (b) b.click();" +
          ' return (window.__game.getInside()?.view.frames ?? 0) > 0 ||' +
          " document.querySelector('[data-testid=inside]')?.dataset.phase === 'shut'; })()",
      );
      if (first) {
        const { profile } = await cdp.send('Profiler.stop');
        console.log(
          `\n${dists[i]} ${city}, in at the first door, ${rate} times slower (all of it as one frame)`,
        );
        costs(profile, dists[i], 1);
      }
      const at = await page.evaluate(() => {
        const phase = document.querySelector('[data-testid=inside]')?.dataset.phase ?? 'not in';
        return phase === 'open'
          ? ''
          : ` (${phase}: ${JSON.stringify(window.__game.street.now()?.offer ?? null)})`;
      });
      const got = await page.evaluate(
        (n) =>
          performance
            .getEntriesByType('resource')
            .slice(n)
            .map((e) => e.name.split('/').pop()),
        before,
      );
      row.rooms.push({ name: d.name + at, ...r, got });
      await comeOut(page);
      await wait(page, 500);
    }
    out.push(row);
    console.log(`\n${dists[i]}, ${city}, ${rate} times slower`);
    console.log(`  to the street: first ${show(row.firstDown)}, next ${show(row.nextDown)}`);
    for (const r of row.rooms)
      console.log(`  to ${r.name}: ${show(r)}${r.got.length ? `, fetched ${r.got.length} files` : ''}`);
    await browser.close();
  }
}

// ---- work

/** Each gets the page to where it is measured; false: this city has no such place. */
const SCENES = {
  city: async (page) => {
    await toHour(page, 13);
    await page.evaluate(() => window.__game.setCamera('city'));
  },
  close: async (page) => {
    await toHour(page, 13);
    await page.evaluate(() => window.__game.setCamera('street'));
  },
  night: async (page) => {
    await toHour(page, 22);
    await page.evaluate(() => window.__game.setCamera('city'));
  },
  dressed: async (page) => {
    await toHour(page, 22);
    await page.evaluate(async () => {
      window.__game.setCamera('city');
      window.__game.tryDress?.('winter');
      // (What it is dressed with is fetched first, and then put up block by block.)
      const up = () => ((d) => !d || (d.worn.winter > 0 && !d.busy))(window.__game.getDress?.());
      for (let k = 0; k < 3000 && !up(); k++) await window.__game.waitFrames(2);
      await window.__game.waitFrames(60);
    });
  },
  street: async (page) => {
    await toHour(page, 17);
    await page.evaluate(() => window.__game.setCamera('city'));
    await wait(page, 1500);
    const s = await busiest(page);
    await down(page, s);
    await stay(page, s);
  },
  rain: async (page) => {
    await toHour(page, 21.5);
    await page.evaluate(() => window.__game.setWeatherLook({ kind: 'rain', strength: 1 }));
    await page.evaluate(() => window.__game.setCamera('city'));
    await wait(page, 1500);
    const s = await busiest(page);
    await down(page, s.cross);
    await stay(page, s.cross);
  },
  friends: async (page) => {
    await toHour(page, 17);
    await page.evaluate(() => window.__game.setCamera('city'));
    await wait(page, 1500);
    const s = await busiest(page);
    await down(page, s);
    await stay(page, s);
    // (Made up on this page; they stay for as long as they are timed.)
    await page.evaluate(() => void window.__game.street.crowd(10, 40));
  },
};
/** On the very spot and looking the same way, whichever build it is (a way down ends facing where it likes). */
const stay = async (page, at) => {
  const y = await page.evaluate(() => window.__game.street.now()?.y);
  await page.evaluate(([x, z, y]) => window.__game.street.put(x, z, 0.6, y), [at.x, at.z, y]);
  await wait(page, 1200);
};
const zooGate = (page) =>
  page.evaluate(() => window.__game.getCivics().find((c) => c.def === 'zoogate') ?? null);
/** Before a zoo's gate, and over it. Null: the city has none. */
const zoo = async (page, go) => {
  await toHour(page, 14);
  const gate = await zooGate(page);
  if (!gate) return false;
  await page.evaluate(
    (g) => window.__game.setCamera({ x: g.x, z: g.z, distance: 150, yaw: 0.4, tilt: 0.2 }),
    gate,
  );
  await wait(page, 4000);
  if (go) await down(page, gate);
  return true;
};
SCENES.zooabove = (page) => zoo(page, false);
SCENES.zoo = (page) => zoo(page, true);
/** In a room near the busiest street: the same door for every build. */
const room = { door: null };
SCENES.room = async (page) => {
  await SCENES.street(page);
  room.door ??= (await openDoors(page, await busiest(page), 1))[0] ?? null;
  if (!room.door || !(await stand(page, room.door))) return false;
  await goIn(page);
};
/** Over a theme park, at its gate on foot, and in the front seat of its first coaster. Null: the city has none. */
const parkOf = (page) => page.evaluate(() => window.__game.getPark?.().then((p) => (p.gateway ? p : null)));
/** (`waitForFunction` takes a promise for a yes: it is asked for, and looked at here.) */
const parkIs = async (page, so) => {
  for (let k = 0; k < 600; k++) {
    if (so(await page.evaluate(() => window.__game.getPark()))) return;
    await wait(page, 100);
  }
  throw new Error('The park never got there');
};
const park = async (page, go) => {
  await toHour(page, 14);
  const p = await parkOf(page);
  if (!p) return false;
  await page.evaluate(
    (m) => window.__game.setCamera({ x: m.x, z: m.z, distance: 210, yaw: m.yaw, tilt: 0.45 }),
    p.mid,
  );
  await parkIs(page, (p) => p.drawn.things > 0 && !p.drawn.waiting);
  await wait(page, 3000);
  if (go) await down(page, p.gateway.out);
  return p;
};
SCENES.parkabove = async (page) => !!(await park(page, false));
SCENES.park = async (page) => {
  const p = await park(page, true);
  if (!p) return false;
  // (Just inside, with all of it ahead.)
  await page.evaluate((p) => window.__game.street.put(p.mid.x, p.mid.z, p.gateway.heading), p);
};
SCENES.ride = async (page) => {
  const p = await park(page, true);
  const [s] = p ? p.stations : [];
  if (!s) return false;
  await page.evaluate((s) => window.__game.street.put(s.x, s.z, 0), s);
  await page.getByTestId('street-offer').click({ timeout: 60_000 });
  await parkIs(page, (p) => p.seat?.phase === 'on');
};
/** Back up over the city, from wherever a scene was. */
const leave = async (page) => {
  if (await page.evaluate(() => window.__game.getPark?.().then((p) => !!p.seat))) {
    await page.keyboard.press('Escape');
    await parkIs(page, (p) => !p.seat);
    await wait(page, 1000);
  }
  if (await page.evaluate(() => !!window.__game.getInside?.())) await comeOut(page);
  if (await page.evaluate(() => !!window.__game.street?.now?.())) await up(page);
};
/** Scenes only a build with the street has. */
const LATER = new Set(
  ['street', 'rain', 'friends', 'dressed', 'room', 'zoo', 'zooabove', 'park', 'parkabove', 'ride'],
); // prettier-ignore

/** What a profile's time went on, a frame: by function (as the source has it) and by file. */
const maps = new Map();
function costs(prof, dist, frames) {
  const place = ({ url, lineNumber: line, columnNumber: column, functionName }) => {
    if (!url) return [functionName || '(idle)', functionName || '(idle)'];
    const file = `${dist}/assets/${url.split('/').pop()}.map`;
    if (!maps.has(file)) {
      let map = null;
      try {
        map = new TraceMap(readFileSync(file, 'utf8'));
      } catch {
        /* none was built */
      }
      maps.set(file, map);
    }
    const map = line >= 0 && maps.get(file);
    const at = map && originalPositionFor(map, { line: line + 1, column });
    if (!at?.source) return [`${functionName} ${url.split('/').pop()}`, url.split('/').pop()];
    const source = at.source.replace(/^.*?(src|node_modules|relay)\//, '$1/');
    return [`${source}:${at.line} ${at.name ?? functionName}`, source];
  };
  const [self, files] = [new Map(), new Map()];
  const add = (m, k, v) => m.set(k, (m.get(k) ?? 0) + v);
  const nodes = new Map(prof.nodes.map((n) => [n.id, place(n.callFrame)]));
  prof.samples.forEach((id, k) => {
    const ms = (prof.timeDeltas[k + 1] ?? 0) / 1000 / frames;
    const [fn, file] = nodes.get(id);
    add(self, fn, ms);
    add(files, file, ms);
  });
  const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n);
  for (const [name, m, n] of [
    ['files', files, 22],
    ['functions', self, 40],
  ])
    console.log(
      `  ms a frame, by ${name}:\n${top(m, n)
        .map(([k, v]) => `    ${v.toFixed(3).padStart(8)}  ${k}`)
        .join('\n')}`,
    );
}

async function work(i, city, into) {
  const rate = throttles[0];
  const scenes = flag('scenes', Object.keys(SCENES).join(',')).split(',');
  const { browser, page, cdp, has } = await open(i, city, true);
  const spot = {};
  for (const name of scenes) {
    if (LATER.has(name) && !has) continue;
    scene = `${city} ${name}`;
    if ((await SCENES[name](page, spot)) === false) continue;
    await page.evaluate(() => window.__game.waitFrames(30));
    await wait(page, 1500);
    await slow(cdp, rate);
    await wait(page, 700);
    if (on('profile')) {
      await cdp.send('Profiler.enable');
      await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
      await cdp.send('Profiler.start');
      const { work } = await page.evaluate((ms) => window.__game.recordFrames(ms), seconds * 1000);
      const { profile } = await cdp.send('Profiler.stop');
      console.log(`\n${dists[i]} ${city} ${name}, ${work.length} frames`);
      costs(profile, dists[i], work.length);
    }
    const r = await page.evaluate((ms) => window.__game.recordFrames(ms), seconds * 1000);
    // (Shadows aren't drawn anew in every frame: the middle of some. And how sharp a phone's gear has it in the street.)
    const st = await page.evaluate(async () => {
      const all = [];
      for (let k = 0; k < 24; k++) {
        await window.__game.waitFrames(1);
        all.push((await window.__game.getState()).renderStats);
      }
      const mean = (k) => all.reduce((n, s) => n + s[k], 0) / all.length;
      const canvas = document.getElementById('scene');
      return {
        ...{
          calls: Math.round(mean('calls')),
          triangles: mean('triangles'),
          sharp: canvas.width / canvas.clientWidth,
        },
        ...{ cars: all[0].cars, walkers: all[0].walkers },
      };
    });
    await slow(cdp, 1);
    if (on('groups')) {
      const all = await page.evaluate(() => window.__game.memoryBreakdown());
      const none = [0, 0];
      const sum = (k) => all.reduce((n, g) => n + (g.objects ?? none)[k], 0);
      console.log(
        `${dists[i]} ${city} ${name}: ${sum(0)} objects in the scene, ${sum(1)} placed anew each frame: ` +
          all
            .filter((g) => g.objects?.[0] > 2)
            .sort((a, b) => b.objects[1] - a.objects[1])
            .map((g) => `${g.name} ${g.objects[1]}/${g.objects[0]}`)
            .join(', '),
      );
    }
    const short = (path) => path.split('/').pop();
    if (shots) await page.screenshot({ path: `${shots}/${short(dists[i])}-${short(city)}-${name}.png` });
    const key = `${dists[i]}|${city}|${name}`;
    const row = (into[key] ??= { work: [], interval: [], stats: [], best: Infinity });
    row.work.push(...r.work);
    if (on('series')) {
      const each = [];
      for (let a = 0; a + 120 <= r.work.length; a += 120) each.push(f(pct(r.work.slice(a, a + 120), 0.5)));
      console.log(`${dists[i]} ${city} ${name}, every 120 frames: ${each.join(' ')}`);
    }
    // (The Mac is never quiet: of several goes, the one that was disturbed least says the most.)
    for (let a = 0; a + 60 <= r.work.length; a += 30)
      row.best = Math.min(row.best, pct(r.work.slice(a, a + 60), 0.5));
    row.interval.push(...r.interval);
    row.stats.push(st);
    await leave(page);
    await page.evaluate(() => {
      window.__game.setWeatherLook(null);
      window.__game.tryDress?.();
    });
  }
  await browser.close();
}

if (what === 'work') {
  const rows = {};
  for (let t = 0; t < turns; t++)
    for (const city of cities)
      for (let k = 0; k < dists.length; k++) await work(t % 2 ? dists.length - 1 - k : k, city, rows);
  for (const [key, r] of Object.entries(rows).sort(([a], [b]) => {
    const [da, ca, sa] = a.split('|');
    const [db, cb, sb] = b.split('|');
    return ca.localeCompare(cb) || sa.localeCompare(sb) || dists.indexOf(da) - dists.indexOf(db);
  })) {
    const [dist, city, scene] = key.split('|');
    const most = (k) => Math.max(...r.stats.map((s) => s[k]));
    const row = {
      ...{
        dist,
        city,
        scene,
        frames: r.work.length,
        p50: pct(r.work, 0.5),
        p95: pct(r.work, 0.95),
        best: r.best,
      },
      ...{ worst: Math.max(...r.work), interval: pct(r.interval, 0.5), intervalP95: pct(r.interval, 0.95) },
      ...{ calls: most('calls'), triangles: most('triangles'), cars: most('cars'), walkers: most('walkers') },
      ...{ sharp: r.stats.map((s) => s.sharp.toFixed(2)).join(' ') },
    };
    out.push(row);
    console.log(
      `${city.padEnd(7)} ${scene.padEnd(8)} ${dist.padEnd(10)} work ${f(row.p50)} / ${f(row.p95)} / ${f(row.worst)} ms (best ${f(row.best)}), ` +
        `a frame every ${f(row.interval)} / ${f(row.intervalP95)} ms, sharp ${row.sharp}, ${row.calls} calls, ${f(row.triangles / 1e6, 2)} M triangles, ${row.cars} cars, ${row.walkers} walkers`,
    );
  }
} else
  for (let t = 0; t < turns; t++)
    for (const city of cities)
      for (let k = 0; k < dists.length; k++)
        await (what === 'times' ? times : memory)(t % 2 ? dists.length - 1 - k : k, city);
if (flag('json', '')) writeFileSync(flag('json', ''), JSON.stringify(out, null, 1));
process.exit(0);

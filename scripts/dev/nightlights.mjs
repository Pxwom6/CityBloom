// Dev: whatever flies and sails, by night: planes coming in, on the runway and climbing out, ships at sea and at the
// quay, ferries, a marina, and sails at dusk, from the map and from down in the street. The same save stands at the
// same tick in any build, so pictures of two builds (DIST) go side by side.
// Usage: npm run build:test && npx tsx scripts/dev/regiontown.ts port.citybloom && npx tsx scripts/dev/watertown.ts
//          water.citybloom && node scripts/dev/nightlights.mjs <out> --port port.citybloom --water water.citybloom
//   [--quality phone,high] [--only airport,landing,…] [--calm] (less motion and soft flashes) [--sheet] (DIST, PORT)
//   [--cost Saves/Town20k.citybloom] (that city at half past nine from three heights: numbers, no pictures)
// Prints calls, triangles and points of light of every picture. `NIGHT=1 node scripts/dev/unitshot.mjs <out>` has the
// helicopters and patrol boats.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { clickMain } from './menu.mjs';

const args = process.argv.slice(2);
const out = args[0];
const opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const only = opt('only', '')?.split(',').filter(Boolean);
const want = (k) => !only.length || only.includes(k);
const qualities = opt('quality', 'phone,high').split(',');
const calm = args.includes('--calm');
const port = process.env.PORT ?? '4276';
mkdirSync(out, { recursive: true });
const server = spawn(
  'npx',
  ['vite', 'preview', '--outDir', process.env.DIST ?? 'dist-test', '--port', port, '--strictPort', '--host', '127.0.0.1'], // prettier-ignore
  { stdio: 'ignore', detached: true },
);
const up = () =>
  fetch(`http://127.0.0.1:${port}/`).then(
    (r) => r.ok,
    () => false,
  );
for (let i = 0; i < 240 && !(await up()); i++) await new Promise((r) => setTimeout(r, 250));
const browser = await chromium.launch({ args: ['--use-angle=metal'] });

/** A page with a save open, its clock held. */
async function open(file) {
  // (The owner's own way of playing: a phone held sideways.)
  const ctx = await browser.newContext({
    ...{ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
    reducedMotion: calm ? 'reduce' : 'no-preference',
  });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
  page.on('pageerror', (e) => console.log('page error:', String(e.stack ?? e).slice(0, 600)));
  await page.addInitScript(
    (soft) =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({ tips: false, graphicsChecked: true, crashReports: false, reportsNotice: true, streetCard: true, reduceFlashes: soft, weather: 0 }), // prettier-ignore
      ),
    calm,
  );
  await page.goto(`http://127.0.0.1:${port}/`);
  await clickMain(page, 'main-load', { tap: true, timeout: 120_000 });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(file)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await page.addStyleTag({ content: '#ui { visibility: hidden !important; }' });
  await page.evaluate(() => {
    window.__game.setSpeed(0);
    return window.__game.dispatch({
      type: 'cheat',
      cheat: 'weather',
      kind: 'clear',
      strength: 0.5,
      hours: 400,
    });
  });
  return page;
}

function tools(page) {
  const frames = (n = 3) => page.evaluate((n) => window.__game.waitFrames(n), n);
  /** On to the next time the clock shows `h`. */
  const hour = (h) =>
    page.evaluate(async (h) => {
      const g = window.__game;
      const now = ((await g.getState()).tick + 420) % 1440;
      await g.advance((h * 60 - now + 1440) % 1440 || 1);
      await g.waitFrames(1);
    }, h);
  /** Tick by tick, by night only, until a plane or ship does what is asked; where it is then. */
  const until = (kind, test, arg = null) =>
    page.evaluate(
      async ([kind, test, arg]) => {
        const g = window.__game;
        const ok = new Function('p', 'was', 'arg', `return ${test}`);
        let was = [];
        for (let k = 0; k < 4000; k++) {
          const now = ((await g.getState()).tick + 420) % 1440;
          if (now > 4 * 60 && now < 20.5 * 60) {
            await g.advance(20.5 * 60 - now);
            was = [];
          } else await g.advance(1);
          await g.waitFrames(1);
          const { shown } = g.getPorts();
          for (const p of shown.filter((o) => o.kind === kind)) {
            const last = was.find((o) => o.kind === kind && Math.hypot(o.x - p.x, o.z - p.z) < 40);
            if (last && ok(p, last, arg)) return { ...p, vx: p.x - last.x, vz: p.z - last.z };
          }
          was = shown;
        }
        return null;
      },
      [kind, test, arg],
    );
  const shot = async (name, pose) => {
    for (const q of qualities) {
      await page.evaluate((q) => window.__game.setSettings({ quality: q, shadows: q === 'high' }), q);
      if (pose) await page.evaluate((p) => window.__game.setCamera(p), pose);
      await frames(6);
      await page.waitForTimeout(500);
      await frames(3);
      await page.screenshot({ path: `${out}/${name}-${q}.png` });
      const s = await page.evaluate(async () => {
        const { renderStats: r, tick } = await window.__game.getState();
        const lit = window.__game.getLights?.() ?? null;
        return { tick, calls: r.calls, triangles: r.triangles, ports: r.ports, lit };
      });
      console.log(name, q, JSON.stringify(s));
    }
    // (The search for the next one goes quicker.)
    await page.evaluate((q) => window.__game.setSettings({ quality: q, shadows: false }), qualities[0]);
  };
  return { frames, hour, until, shot };
}
const pose = (at, distance, yaw, tilt) => ({ x: at.x, z: at.z, distance, yaw, tilt });
/** The camera's yaw to look at something from the side it moves to: `off` from right ahead of it. */
const ahead = (p, off) => Math.atan2(p.vx, p.vz) + off;

try {
  const region = opt('port', '');
  const PORTS = ['airport', 'landing', 'runway', 'takeoff', 'map', 'ship', 'shipfar', 'quay', 'street-plane', 'street-quay']; // prettier-ignore
  if (region && PORTS.some(want)) {
    const page = await open(region);
    const { until, shot, hour } = tools(page);
    const civ = await page.evaluate(() => window.__game.getCivics());
    const airport = civ.find((c) => c.def === 'airport');
    const seaport = civ.find((c) => c.def === 'seaport');
    const down = 'p.y < was.y - 0.05';
    if (want('airport')) {
      const p = await until('plane', `${down} && p.y < arg + 45`, airport.y);
      if (p) await shot('airport', pose(airport, 430, ahead(p, 0.9), 0.5));
    }
    if (want('landing')) {
      const p = await until('plane', `${down} && p.y < arg + 14 && p.y > arg + 4`, airport.y);
      if (p) await shot('landing', pose(p, 120, ahead(p, 0.6), 0.2));
    }
    if (want('runway')) {
      const p = await until(
        'plane',
        `Math.abs(p.y - was.y) < 0.01 && p.y < arg + 4 && Math.hypot(p.x - was.x, p.z - was.z) > 5`,
        airport.y,
      );
      if (p) await shot('runway', pose(p, 95, ahead(p, 0.8), 0.35));
    }
    if (want('takeoff')) {
      const p = await until('plane', `p.y > was.y + 0.2 && p.y > arg + 12 && p.y < arg + 60`, airport.y);
      if (p) {
        await shot('takeoff', pose(p, 150, ahead(p, 2.4), 0.3));
        if (want('map')) await shot('map', pose({ x: airport.x, z: airport.z + 260 }, 1500, 0.3, 0.7));
      }
    }
    if (want('ship')) {
      const p = await until('ship', `Math.hypot(p.x - was.x, p.z - was.z) > 1.5 && p.x > 60 && p.x < 1980 && Math.hypot(p.x - arg.x, p.z - arg.z) < 420`, seaport); // prettier-ignore
      if (p) {
        await shot('ship', pose(p, 210, ahead(p, 0.9), 0.35));
        if (want('shipfar')) await shot('shipfar', pose(p, 800, ahead(p, 0.9), 0.55));
      }
    }
    if (want('quay')) {
      const p = await until('ship', `Math.hypot(p.x - was.x, p.z - was.z) < 0.01`);
      if (p) await shot('quay', pose(p, 260, seaport.angle + 2.4, 0.45));
    }
    if (want('street-plane')) {
      // On the pavement by the airport, looking up along the way it comes down.
      const p = await until('plane', `${down} && p.y < arg + 24 && p.y > arg + 12`, airport.y);
      // (The town's avenue runs along x, its shore street along z.)
      if (p)
        await street(
          page,
          shot,
          'street-plane',
          [airport.x + Math.sign(p.x - airport.x) * 300, airport.z],
          [0, 1],
          p,
        );
    }
    if (want('street-quay')) {
      const p = await until('ship', `Math.hypot(p.x - was.x, p.z - was.z) > 0.6 && Math.hypot(p.x - arg.x, p.z - arg.z) > 190 && Math.hypot(p.x - arg.x, p.z - arg.z) < 300`, seaport); // prettier-ignore
      if (p)
        await street(
          page,
          shot,
          'street-quay',
          [seaport.x, seaport.z + Math.sign(p.z - seaport.z) * 150],
          [1, 0],
          p,
        );
    }
    void hour;
    await page.context().close();
  }
  const water = opt('water', '');
  if (water && ['ferry', 'bay', 'marina', 'dusk', 'berth'].some(want)) {
    const page = await open(water);
    const { shot, hour } = tools(page);
    const civ = await page.evaluate(() => window.__game.getCivics());
    const marina = civ.find((c) => c.def === 'marina');
    const pier = civ.find((c) => c.def === 'ferrypier');
    const ferry = (test) =>
      page.evaluate(async (test) => {
        const g = window.__game;
        const ok = new Function('f', `return ${test}`);
        for (let k = 0; k < 500; k++) {
          const f = (await g.getWaterLife()).ferries.find((f) => ok(f));
          if (f) return f;
          await g.advance(1);
          await g.waitFrames(1);
        }
        return null;
      }, test);
    if (want('dusk')) {
      await hour(19.5);
      const f = await ferry('f.speed > 0.9');
      if (f) await shot('dusk', pose(marina ?? f, 420, -1.2, 0.5));
    }
    await hour(21.5);
    if (want('ferry')) {
      const f = await ferry('f.speed > 0.95');
      if (f) await shot('ferry', pose(f, 62, f.heading + 0.9, 0.3));
    }
    if (want('bay')) await shot('bay', pose(marina ?? pier, 620, -1.2, 0.55));
    if (want('marina') && marina) await shot('marina', pose(marina, 130, marina.angle + 2.4, 0.4));
    if (want('berth')) {
      const f = await ferry('f.speed === 0');
      if (f) await shot('berth', pose(f, 85, f.heading + 0.5, 0.36));
    }
    await page.context().close();
  }
  const cost = opt('cost', '');
  if (cost) {
    const page = await open(cost);
    const { hour, frames } = tools(page);
    await hour(21.5);
    const has = await page.evaluate(() => {
      const n = {};
      for (const c of window.__game.getCivics())
        if (/airport|seaport|ferry|marina|fishing/.test(c.def)) n[c.def] = (n[c.def] ?? 0) + 1;
      return n;
    });
    console.log('cost of', cost, JSON.stringify(has));
    for (const q of qualities) {
      await page.evaluate((q) => window.__game.setSettings({ quality: q, shadows: q === 'high' }), q);
      for (const view of ['overview', 'city', 'street']) {
        await page.evaluate((v) => window.__game.setCamera(v), view);
        // (The town is built up in the background: until two looks a second apart agree.)
        let was = '';
        for (let k = 0; k < 40; k++) {
          await page.waitForTimeout(1000);
          await frames(2);
          const now = await page.evaluate(async () => {
            const { renderStats: r } = await window.__game.getState();
            return JSON.stringify({
              calls: r.calls,
              triangles: r.triangles,
              lit: window.__game.getLights?.(),
            });
          });
          if (now === was) break;
          was = now;
        }
        const work = await page.evaluate(async () => {
          const work = (await window.__game.recordFrames(3000)).work.sort((a, b) => a - b);
          return [0.5, 0.95].map((s) => +work[Math.floor(work.length * s)].toFixed(2));
        });
        console.log('cost', view, q, was, 'work', JSON.stringify(work));
      }
    }
    await page.context().close();
  }
} finally {
  await browser.close();
  try {
    process.kill(-server.pid);
  } catch {
    /* gone */
  }
}

/** Down on the road nearest to `near`, looked for along `way`, the clock still held, looking at `p`. */
async function street(page, shot, name, near, way, p) {
  const by = await page.evaluate(
    ([[x, z], [u, v]]) => {
      for (let d = 0; d < 160; d += 4)
        for (const s of [-1, 1]) {
          const at = { x: x + u * d * s, z: z + v * d * s };
          if (window.__game.segmentAt(at.x, at.z)) return at;
        }
      return { x, z };
    },
    [near, way],
  );
  await page.evaluate((q) => window.__game.setSettings({ quality: q }), qualities[0]);
  await page.evaluate(
    (c) => window.__game.setCamera({ x: c.x, z: c.z, distance: 260, yaw: 0.4, tilt: 0 }),
    by,
  );
  await page.evaluate(() => window.__game.waitFrames(20));
  await page.evaluate((c) => window.__game.street.goDown({ x: c.x, z: c.z }), by);
  await page.waitForFunction(() => window.__game.street.now()?.phase === 'on', null, { timeout: 60_000 });
  await page.evaluate((p) => {
    const game = window.__game.street.game();
    const s = game.street;
    const eye = game.renderer.camera.position;
    const yaw = Math.atan2(p.z - eye.z, p.x - eye.x) - s.view.yaw;
    const pitch = Math.atan2(p.y + 4 - eye.y, Math.hypot(p.x - eye.x, p.z - eye.z)) - s.view.pitch;
    s.controls.look(Math.atan2(Math.sin(yaw), Math.cos(yaw)), pitch);
  }, p);
  await page.waitForTimeout(600);
  await shot(name, null);
  await page.evaluate(() => window.__game.street.game().street?.leave());
  await page.waitForFunction(() => !window.__game.street.now(), null, { timeout: 30_000 });
}

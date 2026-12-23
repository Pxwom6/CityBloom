// What City Life's busiest scenes cost a frame (its budget: 0.5 ms at High, and at most a third of High's on
// Phone): the cup final, a match, the street fair, New Year and the beach, each drawn with the life in it shown
// and hidden by turns, the frame rate let go, on this Mac's own graphics without a window (Metal). Beside the
// milliseconds, which want a quiet machine, it counts what no other program can disturb: the draw calls, the
// triangles, and the sends to the graphics card and their bytes. Builds are measured turn about.
// Usage: npm run build:test && node scripts/dev/scenecost.mjs --town fest.citybloom --shore water.citybloom
//          [--dist dist-test,dist-before] [--quality high,phone] [--scenes final,match,fair,newyear,beach]
//          [--turns 10] [--ms 1200] [--shots dir]      (env PORTS=4296,4297: one for each build)
//   --town: from scripts/dev/festivaltown.ts (a park, a plaza and a stadium); --shore: from watertown.ts
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { clickMain } from './menu.mjs';

const arg = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const dists = arg('dist', 'dist-test').split(',');
const qualities = arg('quality', 'high,phone').split(',');
const scenes = arg('scenes', 'final,match,fair,newyear,beach').split(',');
const turns = Number(arg('turns', '10'));
const ms = Number(arg('ms', '1200'));
const shots = arg('shots', '');
/** One for each build. */
const ports = (process.env.PORTS ?? '4296,4297').split(',').map(Number);
if (shots) mkdirSync(shots, { recursive: true });
const servers = dists.map((d, i) =>
  spawn('npx', ['vite', 'preview', '--outDir', d, '--port', String(ports[i]), '--strictPort'], {
    stdio: 'ignore',
    detached: true,
  }),
);
process.on('exit', () => {
  for (const s of servers)
    try {
      process.kill(-s.pid);
    } catch {
      /* gone */
    }
});
await new Promise((r) => setTimeout(r, 2500));
const PRESET = {
  phone: { quality: 'phone', shadows: false, drawDistance: 'near', fpsCap: 0 },
  low: { quality: 'low', shadows: false, drawDistance: 'near' },
  medium: { quality: 'medium', shadows: true, drawDistance: 'medium' },
  high: { quality: 'high', shadows: true, drawDistance: 'medium' },
};

/** Counts what is sent to the graphics card. */
function counter() {
  const P = WebGL2RenderingContext.prototype;
  window.__sent = { calls: 0, bytes: 0 };
  for (const name of ['bufferSubData', 'bufferData', 'texSubImage2D', 'texImage2D']) {
    const was = P[name];
    P[name] = function (...a) {
      window.__sent.calls++;
      const src = a.find((x) => ArrayBuffer.isView(x));
      const n =
        name === 'bufferSubData' && a[4] ? a[4] * (src?.BYTES_PER_ELEMENT ?? 1) : (src?.byteLength ?? 0);
      window.__sent.bytes += n;
      return was.apply(this, a);
    };
  }
}

async function open(dist, quality, file) {
  const browser = await chromium.launch({
    args: ['--use-angle=metal', '--disable-gpu-vsync', '--disable-frame-rate-limit'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.addInitScript((p) => localStorage.setItem('citybloom.settings', JSON.stringify(p)), {
    tips: false,
    graphicsChecked: true,
    reportsNotice: true,
    ...PRESET[quality],
  });
  await page.addInitScript(counter);
  await page.goto(`http://localhost:${ports[dists.indexOf(dist)]}/`);
  await clickMain(page, 'main-load', { timeout: 180_000 });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(file)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await page.evaluate(() => {
    const g = window.__game;
    g.setSpeed(0);
    g.showGroup('icons', false);
    g.setWeatherLook({ season: [0, 1, 0, 0], kind: 'clear', strength: 0, snow: 0, wet: 0 });
  });
  await page.addStyleTag({ content: '#ui { visibility: hidden !important; }' });
  return { browser, page };
}

/** Bring a scene on: the hour, what is held, and the view. */
async function stage(page, scene) {
  await page.evaluate(async (scene) => {
    const g = window.__game;
    const toHour = async (h) => {
      const { tick } = await g.getState();
      await g.advance((h * 60 - ((tick + 420) % 1440) + 1440) % 1440 || 1);
    };
    const last = async (def) => (await g.getCivics()).filter((c) => c.def === def).at(-1);
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    if (scene === 'beach') {
      await g.dispatch({ type: 'cheat', cheat: 'weather', kind: 'heat', strength: 1, hours: 60 });
      await toHour(11);
      const { sand } = await g.getWaterLife();
      g.setCamera({ x: sand.x, z: sand.z, distance: 150, yaw: -1.1, tilt: 0.5 });
      return;
    }
    if (scene === 'match' || scene === 'final') {
      const on = async () => {
        const m = (await g.getFestivals()).summary?.match;
        return m && (scene === 'match' || m.final) ? m : null;
      };
      for (let h = 0; h < 700 && !(await on()); h++) await g.advance(60);
      const m = await on();
      if (!m) throw new Error(`no ${scene} came`);
      const { tick } = await g.getState();
      await g.advance(Math.max(1, m.kickOff + 25 - tick));
      const c = await last('stadium');
      g.setCamera({ x: c.x, z: c.z, distance: 120, yaw: 0.7, tilt: 0.75 });
      return;
    }
    const [festival, def, hour, age] =
      scene === 'fair' ? ['harvest', 'park_large', 15, 3] : ['newyear', 'park_large', 23.2, 5];
    const c = await last(def);
    await toHour(hour - age);
    await g.dispatch({ type: 'setFestival', festival, size: 'big', at: c?.id ?? null });
    await g.dispatch({ type: 'cheat', cheat: 'festival', festival, size: 'big' });
    await toHour(hour);
    g.setCamera({ x: c.x, z: c.z, distance: 110, yaw: 0.7, tilt: 0.85 });
  }, scene);
  // (Held there but while it is measured: another build's page may take minutes to get to the same moment.)
  await page.evaluate(async () => {
    const g = window.__game;
    g.setSpeed(1);
    await g.waitFrames(40);
    g.setSpeed(0);
    await g.waitFrames(4);
  });
}

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
/** The quietest third of the turns: whatever else the machine is doing only ever adds. */
const quiet = (a) => mean([...a].sort((x, y) => x - y).slice(0, Math.max(3, Math.ceil(a.length / 3))));
const table = [];
for (const scene of scenes) {
  const file = scene === 'beach' ? arg('shore') : arg('town');
  if (!file) continue;
  for (const quality of qualities) {
    const open_ = [];
    for (const d of dists) open_.push({ d, ...(await open(d, quality, file)) });
    for (const o of open_) await stage(o.page, scene);
    for (const o of open_) {
      Object.assign(o, { shown: [], hidden: [], work: { shown: [], hidden: [] }, drawn: {} });
      if (shots) {
        const name = `${scene}-${quality}-${dists.indexOf(o.d)}`;
        await o.page.screenshot({ path: `${shots}/${name}.png` });
      }
    }
    for (let k = 0; k < turns; k++)
      for (const o of open_)
        for (const how of k % 2 ? ['hidden', 'shown'] : ['shown', 'hidden']) {
          const r = await o.page.evaluate(
            async ({ v, ms }) => {
              const g = window.__game;
              g.showGroup('life', v);
              g.setSpeed(1);
              await g.waitFrames(10);
              window.__sent = { calls: 0, bytes: 0 };
              const s = await g.recordFrames(ms);
              const sent = { ...window.__sent };
              g.setSpeed(0);
              const st = (await g.getState()).renderStats;
              return { ...s, sent, calls: st.calls, triangles: st.triangles };
            },
            { v: how === 'shown', ms },
          );
          o[how].push(mean(r.interval));
          o.work[how].push(mean(r.work));
          const n = r.interval.length;
          (o.drawn[how] ??= []).push([r.calls, r.triangles, r.sent.calls / n, r.sent.bytes / n]);
        }
    for (const o of open_) {
      const d = (k) => mean(o.drawn.shown.map((x) => x[k])) - mean(o.drawn.hidden.map((x) => x[k]));
      const cost = quiet(o.shown) - quiet(o.hidden);
      const own = await o.page.evaluate(async (beach) => {
        const g = window.__game;
        return (beach ? await g.getWaterLife() : await g.getFestivals()).drawn;
      }, scene === 'beach');
      table.push({ scene, quality, dist: o.d, cost });
      console.log(
        `${scene.padEnd(8)} ${quality.padEnd(6)} ${o.d.split('/').at(-1).padEnd(12)} adds ${cost.toFixed(3)} ms (${quiet(o.shown).toFixed(2)} with, ${quiet(o.hidden).toFixed(2)} without; spread ${Math.min(...o.shown).toFixed(2)}-${Math.max(...o.shown).toFixed(2)}) | ${d(0).toFixed(0)} draw calls, ${(d(1) / 1000).toFixed(1)}k triangles, ${d(2).toFixed(1)} sends, ${(d(3) / 1024).toFixed(1)} KB a frame | its own work ${own.ms.toFixed(3)} ms | ${JSON.stringify(own)}`,
      );
      await o.browser.close();
    }
  }
}
for (const d of dists)
  for (const s of scenes) {
    const of = (q) => table.find((t) => t.scene === s && t.quality === q && t.dist === d)?.cost;
    if (of('high') !== undefined && of('phone') !== undefined)
      console.log(
        `${d.split('/').at(-1)} ${s}: Phone ${of('phone').toFixed(3)} is ${((of('phone') / of('high')) * 100).toFixed(0)}% of High's ${of('high').toFixed(3)}`,
      );
  }
process.exit(0);

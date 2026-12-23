// Dev: what turns on the buildings, as strips of pictures taken a little apart while the city runs.
// Usage: npx vite build --mode test --outDir dist-turn && node scripts/dev/turnshot.mjs outDir what … [--dist dist-turn]
//        [--frames 4] [--every 1.1] [--speed 1] [--far 1] [--yaw 0.45] [--tilt 0.3] [--size 460x400] [--hour 11]
//        [--lod far|sky] [--weather storm] [--port 4490] [--still] [--swift] [--sheet name.jpg]
//   what: civic ids (wind, oremine), war ones too (radar), and designs (I223-3), each with `:0.6` for its own distance,
//   `:0.6:0.9` for its yaw and `:0.6:0.9:-0.1` for its tilt (below 0: from lower down). `--still`: less movement asked for. `--swift`: the software renderer.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const VALUES = ['dist', 'frames', 'every', 'speed', 'far', 'yaw', 'tilt', 'size', 'hour', 'lod', 'weather', 'port', 'sheet', 'look']; // prettier-ignore
const [out, ...what] = argv.filter((a, i) => !a.startsWith('--') && !VALUES.includes(argv[i - 1]?.slice(2)));
if (!out || !what.length) throw new Error('usage: node scripts/dev/turnshot.mjs outDir what …');
mkdirSync(out, { recursive: true });
const num = (name, d) => Number(flag(name, d));
const [W, H] = flag('size', '460x400').split('x').map(Number);
const port = num('port', 4490);
const server = spawn('npx', ['vite', 'preview', '--outDir', flag('dist', 'dist-turn'), '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true }); // prettier-ignore
const browser = await chromium.launch({
  args: argv.includes('--swift')
    ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
    : ['--use-angle=metal'],
});
const strips = [];
// Each design on a lot of its own size.
const lots = {};
for (const id of what.map((w) => w.split(':')[0]).filter((id) => /^[RCI]\d{3}(-\d+)?$/.test(id))) {
  const r = readFileSync(`src/models/recipes/${id}.ts`, 'utf8');
  lots[id] = ['w', 'd'].map((k) => Number(new RegExp(`\\b${k}: (\\d+)`).exec(r)[1]) / 8);
}
try {
  for (let i = 0; i < 60; i++) {
    if (await fetch(`http://127.0.0.1:${port}/`).then((r) => r.ok, () => false)) break; // prettier-ignore
    await new Promise((r) => setTimeout(r, 250));
  }
  const page = await browser.newPage({
    viewport: { width: W, height: H },
    reducedMotion: argv.includes('--still') ? 'reduce' : 'no-preference',
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() =>
    localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
  );
  await page.goto(`http://127.0.0.1:${port}/?paused=1&seed=models&preset=lakes`);
  await page.waitForFunction(() => window.__game?.ready, null, { timeout: 60000 });
  await page.addStyleTag({ content: '#ui { display: none !important; }' });
  const shots = await page.evaluate(
    async ({ what, hour, weather, lots }) => {
      const g = window.__game;
      const now = (((await g.getState()).tick + 420) % 1440) / 60;
      await g.advance(Math.round((((hour - now) % 24) + 24) % 24) * 60);
      if (weather)
        g.setWeatherLook({ season: [0, 1, 0, 0], kind: weather, strength: 1, snow: 0, wet: 0, winter: 0 });
      const parts = what.map((w) => w.split(':'));
      const isDesign = (id) => /^[RCI]\d{3}(-\d+)?$/.test(id);
      const war = await g.loadWarModels().catch(() => null);
      void war;
      const civics = parts.filter(([id]) => !isDesign(id)).map(([def]) => ({ def }));
      const placed = civics.length ? g.showCivics(civics, { x: 300, z: 900 }, 420) : [];
      const list = [];
      let row = 0;
      for (const [id, far, yaw, tilt] of parts) {
        if (!isDesign(id)) {
          const c = placed.find((p) => p.def === id);
          if (c) list.push({ id, x: c.x, z: c.z, ...g.civicSize(id), far, yaw, tilt });
          continue;
        }
        // Twelve lots of its kind far enough apart: one of them wears it.
        const def = `${id.slice(0, 4)}@${lots[id].join('x')}`;
        const z = 300 + 90 * row++;
        g.showGallery([def], { x: 300, z }, 12);
        await g.waitFrames(6);
        const here = g.getBuildings().filter((b) => b.id >= 9_000_000 && b.id < 9_100_000);
        const wears = new Map(g.getModels().map((m) => [m.id, m.hand]));
        const b = here.find((b) => wears.get(b.id) === id);
        if (!b) {
          list.push({ id, none: [...new Set(here.map((b) => wears.get(b.id)))].join(' ') });
          continue;
        }
        list.push({
          id,
          x: b.x,
          z: b.z,
          w: lots[id][0] * 8,
          d: lots[id][1] * 8,
          far,
          yaw,
          again: { def, z },
        });
      }
      return list;
    },
    { what, hour: num('hour', 11), weather: flag('weather', null), lots },
  );
  const tile = await browser.newPage({ viewport: { width: W, height: H } });
  for (const s of shots) {
    if (s.none !== undefined) {
      console.log(`${s.id}: none here wears it (${s.none})`);
      continue;
    }
    await page.evaluate(
      async ({ s, lod, tilt, yaw, far }) => {
        const g = window.__game;
        g.setSpeed(0);
        if (s.again) g.showGallery([s.again.def], { x: 300, z: s.again.z }, 12);
        const d = (Math.max(s.w, s.d) * 1.1 + 18) * Number(s.far ?? far);
        g.setCamera({ x: s.x, z: s.z, distance: d, yaw: Number(s.yaw ?? yaw), tilt: Number(s.tilt ?? tilt) });
        if (lod) g.setLod(lod);
        await g.waitFrames(12);
      },
      { s, lod: flag('lod', null), tilt: num('tilt', 0.3), yaw: num('yaw', 0.45), far: num('far', 1) },
    );
    await page.evaluate((v) => window.__game.setSpeed(v), num('speed', 1));
    const shotsOf = [];
    const every = num('every', 1.1) * 1000;
    const from = Date.now();
    for (let i = 0; i < num('frames', 4); i++) {
      await page.waitForTimeout(Math.max(0, from + i * every - Date.now()));
      shotsOf.push((await page.screenshot({ type: 'jpeg', quality: 88 })).toString('base64'));
    }
    await page.evaluate(() => window.__game.setSpeed(0));
    strips.push({ id: s.id, shots: shotsOf });
    console.log(`${s.id}: ${shotsOf.length} pictures`);
  }
  const n = num('frames', 4);
  const sheet = async (list, file) => {
    await tile.setViewportSize({ width: W * n + 2 * (n - 1), height: 200 });
    await tile.setContent(
      `<style>body{margin:0;background:#fff;display:grid;grid-template-columns:repeat(${n},${W}px);gap:2px}img{display:block;width:${W}px}</style>${list.flatMap((s) => s.shots.map((b) => `<img src="data:image/jpeg;base64,${b}">`)).join('')}`,
    );
    await tile.waitForFunction(() => [...document.images].every((i) => i.complete));
    await tile.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 84 });
  };
  const name = flag('sheet', null);
  if (name) await sheet(strips, `${out}/${name}`);
  else for (const s of strips) await sheet([s], `${out}/${s.id}.jpg`);
  if (errors.length) console.log(`ERRORS:\n${errors.slice(0, 5).join('\n')}`);
} finally {
  await browser.close();
  process.kill(-server.pid);
}

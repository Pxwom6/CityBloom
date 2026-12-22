// Scenario pictures (M18, retaken for the menu refresh): opens each scenario's starting city in the test
// build, frames what it is about as photo mode does (no interface, problem icons or zone paint, clear
// weather) and saves public/scenarios/<id>.jpg for the scenario screen, the brief and the end card.
// Usage: npm run build:test && node scripts/dev/scenarioshots.mjs [id,id...]
// (OUT=dir writes elsewhere; DIST=dir PORT=n use another build and port; PW_CHROMIUM=path launches that
// browser. On a Mac it draws on the GPU; elsewhere on the software renderer, slowly.)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const src = readFileSync('src/data/scenarios.ts', 'utf8');
const all = [...src.matchAll(/^ {4}id: '([a-z]+)',$/gm)].map((m) => m[1]);
const ids = (process.argv[2] ?? all.join(',')).split(',');

// Each town from close enough to see its houses, a little sky over it, and what it's about in the middle.
// Yaw 0 looks north, 1.57 west, 3.14 south, 4.71 east. `hour` is 16.2 and the season summer unless given.
const VIEW = {
  // The turbines among the trees, the mills and homes they run behind.
  cleanslate: { x: 880, z: 1045, yaw: 1.05, distance: 125 },
  // The towers, hospital and schools the last mayor couldn't afford.
  brink: { x: 200, z: 1005, yaw: 3.7, distance: 170, tilt: -0.08 },
  vote: { x: 250, z: 1020, yaw: 5.3, distance: 175 },
  stadium: { x: 684, z: 1480, yaw: 3.7, distance: 260 },
  // The one dirt track between the homes and the jobs.
  gridlock: { x: 330, z: 1165, yaw: 4.95, distance: 210 },
  crossroads: { x: 458, z: 985, yaw: 0.75, distance: 210, tilt: 0.02 },
  // The ironworks' chimneys, the river behind.
  railhead: { x: 1000, z: 1060, yaw: 4.2, distance: 260 },
  // The shops along the avenue every lorry comes down.
  market: { x: 250, z: 885, yaw: 5.2, distance: 170 },
  winter: { x: 540, z: 1085, yaw: 5.5, distance: 140, hour: 14, season: 'winter' },
  // The town at sunset, lights coming on, and the sea it could ship from.
  harbour: { x: 820, z: 850, yaw: 4.9, distance: 330, tilt: -0.1, hour: 18.6 },
  // The town filling its shelf, the ridge over it.
  terraces: { x: 430, z: 800, yaw: 4.7, distance: 250, tilt: -0.1 },
  smokestack: { x: 380, z: 1190, yaw: 5.6, distance: 210 },
  flood: { x: 850, z: 880, yaw: 0.65, distance: 330, tilt: -0.06 },
  resort: { x: 1440, z: 860, yaw: 3.6, distance: 260 },
  // The factories the raiders are after, the bunkers by the road.
  holdline: { x: 360, z: 1150, yaw: 5.2, distance: 125 },
  // The headquarters and barracks.
  cleanwar: { x: 335, z: 1190, yaw: 5.4, distance: 120 },
  liberation: { x: 310, z: 1365, yaw: 0.5, distance: 120 },
};

const out = process.env.OUT ?? 'public/scenarios';
const dist = process.env.DIST ?? 'dist-test';
const port = process.env.PORT ?? '4197';
const server = spawn('npx', ['vite', 'preview', '--outDir', dist, '--port', port, '--strictPort'], {
  stdio: 'ignore',
  detached: true,
});
await new Promise((r) => setTimeout(r, 2000));
const browser = await chromium.launch({
  ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}),
  args:
    process.platform === 'darwin'
      ? ['--use-angle=metal']
      : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
try {
  for (const id of ids) {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    await page.addInitScript(() =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({
          graphicsChecked: true,
          reportsNotice: true,
          tips: false,
          quality: 'high',
          drawDistance: 'far',
        }),
      ),
    );
    await page.goto(`http://localhost:${port}/?scenario=${id}`);
    await page.getByTestId('scenario-begin').click({ timeout: 120_000 });
    await page.evaluate(() => window.__game.setSpeed(0));
    // Photo mode, from its key: it hides what isn't the town, and lights the scene at any hour.
    await page.keyboard.press('k');
    await page.waitForFunction(() => window.__game.getPhoto().on);
    await page.addStyleTag({ content: '#ui { display: none !important; }' });
    // A scenario without a view of its own: the middle of its buildings.
    const middle = await page.evaluate(() => {
      const b = window.__game.getBuildings().filter((x) => x.state !== 3);
      const mid = (a) => a.sort((p, q) => p - q)[Math.floor(a.length / 2)];
      return { x: mid(b.map((x) => x.x)), z: mid(b.map((x) => x.z)) };
    });
    const { hour, season, ...pose } = { ...middle, yaw: 0.6, distance: 220, tilt: -0.05, ...VIEW[id] };
    await page.evaluate((l) => window.__game.setPhoto({ weather: 'clear', panel: false, ...l }), {
      hour: hour ?? 16.2,
      season: season ?? 'summer',
    });
    await page.evaluate((p) => window.__game.setCamera(p), pose);
    // Contact shadows draw faint bands across open snow and grass, which a small picture shows up.
    await page.evaluate(() => window.__game.setPost({ aoSamples: 0 }));
    await page.evaluate((n) => window.__game.waitFrames(n), process.platform === 'darwin' ? 40 : 3);
    await page
      .locator('#scene')
      .screenshot({ path: `${out}/${id}.jpg`, type: 'jpeg', quality: 78, timeout: 240_000 });
    console.log(id, JSON.stringify(pose));
    await page.close();
  }
} finally {
  await browser.close();
  process.kill(-server.pid);
}

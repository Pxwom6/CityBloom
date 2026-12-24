// Dev: the two new lands (City Life) as the game draws them, on this computer's GPU without a window:
// from above, from the highway, along a shore or the river, at the volcano or a mesa.
// Usage (after `npm run build:test`, or DIST=dir):
//   npx tsx scripts/dev/landshot.ts <outDir> [--land islands,desert] [--seeds a,b] [--views whole,start,low,water,peak,wash]
//     [--flood] (a flash flood running down each desert's riverbed) [--hours 13] [--season summer] [--quality high] [--size 1280x800] [--save city.citybloom] [--look '{"kind":"storm"}'] [--sheet n] [--stats] (draw calls and triangles of each view)
import { chromium } from '@playwright/test';
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { MAP_SIZE, type MapPreset } from '../../src/data/world';
// @ts-expect-error (a plain script)
import { clickMain } from './menu.mjs';
import { TerrainGen } from '../../src/sim/terrain/generate';

const argv = process.argv.slice(2);
const flag = (n: string, d: string) => (argv.includes(`--${n}`) ? argv[argv.indexOf(`--${n}`) + 1]! : d);
const out = argv[0]!;
mkdirSync(out, { recursive: true });
const lands = flag('land', 'islands,desert').split(',') as MapPreset[];
const seeds = flag('seeds', 'land1').split(',');
const views = flag('views', 'whole,start,low,water,peak').split(',');
const hours = flag('hours', '13').split(',').map(Number);
const seasons = flag('season', 'summer').split(',');
const quality = flag('quality', 'high');
const [w, h] = flag('size', '1280x800').split('x').map(Number) as [number, number];
const save = flag('save', '');
const extra = JSON.parse(flag('look', '{}')) as object;
const PORT = Number(process.env.PORT ?? 4281);

interface Pose {
  x: number;
  z: number;
  distance: number;
  yaw: number;
  tilt: number;
}
/** Where to stand for each view of this map: the generator says where its features are. */
function pose(view: string, gen: TerrainGen): Pose {
  const hz = gen.params.highway.connectZ;
  const land = gen.params.land;
  const at = (x: number, z: number, distance: number, yaw: number, tilt: number) => ({
    x,
    z,
    distance,
    yaw,
    tilt,
  });
  if (view === 'whole') return at(MAP_SIZE / 2, MAP_SIZE / 2, 2300, 0, 0.95);
  if (view === 'far') return at(700, hz, 1500, 0.9, 0.3);
  if (view === 'start') return at(260, hz, 620, 0, 0.6);
  if (view === 'low') return at(360, hz, 420, 0.75, 0.2);
  if (view === 'causeway') return at(60, hz, 380, -0.9, 0.25);
  if (view === 'town') return at(520, hz + 40, 900, 0.75, 0.28);
  if (view === 'street') return at(300, hz + 60, 120, 0.7, 0.22);
  if (view === 'near')
    return at(
      land?.kind === 'desert' ? land.pool.x - 90 : 150,
      land?.kind === 'desert' ? land.pool.z : hz + 160,
      60,
      0.5,
      0.15,
    );
  if (land?.kind === 'islands') {
    const isles = [...land.main, ...land.others];
    if (view === 'peak') {
      const v = isles.find((i) => i.crater) ?? isles[1]!;
      return at(v.x, v.z, 560, 0.5, 0.3);
    }
    // The nearest shore east of the town.
    let x = 600;
    while (x < MAP_SIZE && gen.height(x, hz) > 0.6) x += 8;
    return at(x - 20, hz, view === 'water' ? 230 : 90, 0.6, view === 'water' ? 0.5 : 0.3);
  }
  if (land?.kind === 'desert') {
    if (view === 'peak') {
      const m = land.mesas[0]!;
      return at(m.x, m.z, 620, 0.5, 0.3);
    }
    if (view === 'wash') {
      const [x, z] = land.washes[1]!.points[9]!;
      return at(x, z, 260, 0.9, 0.4);
    }
    // Where the river leaves the map, from over the last of it.
    if (view === 'edge') {
      let at0 = { x: 0, z: 0, h: Infinity };
      for (let v = 100; v < MAP_SIZE - 100; v += 8)
        for (const [x, z] of [
          [v, 0],
          [v, MAP_SIZE],
          [MAP_SIZE, v],
        ] as const)
          if (gen.height(x, z) < at0.h) at0 = { x, z, h: gen.height(x, z) };
      const yaw = at0.x === MAP_SIZE ? Math.PI * 1.5 : at0.z === 0 ? 0 : Math.PI;
      return at(at0.x, at0.z, 420, yaw + 0.3, 0.4);
    }
    if (view === 'table') return at(MAP_SIZE - 330, land.table.z ? MAP_SIZE - 330 : 330, 700, 2.2, 0.25);
    if (view === 'dunes') return at(MAP_SIZE - 200, land.dunes.z ? MAP_SIZE - 200 : 200, 500, 0.8, 0.35);
    const p = land.pool;
    return at(p.x, p.z, view === 'water' ? 330 : 110, 0.6, view === 'water' ? 0.45 : 0.3);
  }
  return at(1000, 1000, 900, 0.5, 0.5);
}

const server = spawn(
  'npx',
  ['vite', 'preview', '--outDir', process.env.DIST ?? 'dist-test', '--port', String(PORT), '--strictPort'],
  { stdio: 'ignore', detached: true },
);
// (Up when it answers: on a busy machine that takes a while.)
for (let k = 0; k < 120; k++) {
  if (
    await fetch(`http://localhost:${PORT}/`).then(
      (r) => r.ok,
      () => false,
    )
  )
    break;
  await new Promise((r) => setTimeout(r, 500));
}
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
const files: string[] = [];
const S: Record<string, number[]> = {
  spring: [1, 0, 0, 0],
  summer: [0, 1, 0, 0],
  autumn: [0, 0, 1, 0],
  winter: [0, 0, 0, 1],
};
try {
  for (const land of lands)
    for (const seed of seeds) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
      page.on('pageerror', (e) => console.log('page error:', String(e)));
      await page.addInitScript(
        (q) =>
          localStorage.setItem(
            'citybloom.settings',
            JSON.stringify({
              tips: false,
              graphicsChecked: true,
              quality: q,
              shadows: q !== 'low' && q !== 'phone',
            }),
          ),
        quality,
      );
      if (save) {
        await page.goto(`http://localhost:${PORT}/`);
        await page.waitForFunction(() => (window as never as { __game?: { ready: boolean } }).__game?.ready);
        await clickMain(page, 'main-load');
        await Promise.all([
          page.waitForURL(/\?load=/),
          page.getByTestId('import-file').setInputFiles({
            name: 'city.citybloom',
            mimeType: 'application/octet-stream',
            buffer: readFileSync(save),
          }),
        ]);
      } else await page.goto(`http://localhost:${PORT}/?seed=${seed}&preset=${land}&paused=1`);
      type G = {
        ready: boolean;
        getShell(): { mode: string };
        setCamera(p: Pose): void;
        waitFrames(n: number): Promise<void>;
        setWeatherLook(l: object): void;
        getState(): Promise<{ tick: number }>;
        setPhoto(p: { hour?: number; panel?: boolean }): void;
        getPhoto(): { on: boolean };
        renderStats(): object;
        showGroup(n: string, on: boolean): void;
      };
      await page.waitForFunction(
        () => {
          const g = (window as never as { __game?: G }).__game;
          return g?.ready && g.getShell().mode === 'play';
        },
        null,
        { timeout: 120_000 },
      );
      // Photo mode holds the hour still, and hides the icons and the city limit.
      await page.keyboard.press('k');
      await page.addStyleTag({ content: '#ui, #boot { display: none !important; }' });
      const gen = TerrainGen.create(seed, land);
      if (argv.includes('--flood') && gen.params.land?.kind === 'desert') {
        // The sim's own way (`flashWarning`) needs a town: this is the water it sends, at its height.
        const [x, z] = gen.params.land.washes[1]!.points[13]!;
        await page.evaluate(
          async (at) => {
            const g = (
              window as never as {
                __game: G & { dispatch(c: object): Promise<object>; advance(n: number): Promise<void> };
              }
            ).__game;
            await g.dispatch({ type: 'disaster', kind: 'flood', at, size: 5.4 });
            await g.advance(60 * 5);
          },
          { x, z },
        );
      }
      for (const season of seasons)
        for (const hour of hours) {
          await page.evaluate(
            ([look, hr]) => {
              const g = (window as never as { __game: G }).__game;
              g.setWeatherLook(look as object);
              g.setPhoto({ hour: hr as number, panel: false });
            },
            [{ kind: 'clear', strength: 0, snow: 0, wet: 0, season: S[season], ...extra }, hour] as const,
          );
          for (const view of views) {
            await page.evaluate(
              (p) => {
                const g = (window as never as { __game: G }).__game;
                g.setCamera(p);
                return g.waitFrames(4);
              },
              pose(view, gen),
            );
            if (argv.includes('--stats')) {
              const r = await page.evaluate(
                async () =>
                  (
                    await (
                      window as never as {
                        __game: {
                          getState(): Promise<{ renderStats: { calls: number; triangles: number } }>;
                        };
                      }
                    ).__game.getState()
                  ).renderStats,
              );
              console.log(
                `${land} ${seed} ${view}: ${r.calls} calls, ${Math.round(r.triangles / 1000)}k triangles`,
              );
            }
            const file = `${out}/${land}-${seed}-${view}-${season}-${hour}.png`;
            await page.screenshot({ path: file });
            files.push(file);
          }
        }
      await page.close();
    }
} finally {
  await browser.close();
  if (server.pid) process.kill(-server.pid);
}
console.log(files.join('\n'));
const cols = Number(flag('sheet', '0'));
if (cols) execFileSync('node', ['scripts/dev/montage.mjs', `${out}/sheet.png`, String(cols), ...files]);

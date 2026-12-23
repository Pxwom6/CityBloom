// Dev (new buildings): the city's own buildings (services, schools, parks, sights), each on its site: a row of
// pictures each to go over them with, or a sheet of old beside new.
// Usage: npx tsx scripts/dev/civicshots.ts out.jpg --ids police,police+patrolWing,hospital+ambulanceBay+ward
//          [--dist dist-next] [--fresh dist-old] [--views street,above,back,night,sky] [--cell 380] [--cols 1]
//          [--variant 0] [--port 4410] [--quality 82]     (`convention@1`: a big project at its second stage;
//          `clinic+ambulanceBay+ward#1`: close to its second add-on, wherever the game puts it;
//          `#1/side`: seen from that view whatever the others are; `landfill%0.25`: that full, three quarters
//          if it doesn't say)
//        npx tsx scripts/dev/civicshots.ts out.jpg --sheet "police=Police station,…" --old dist-old --dist dist-next
//          [--cols 3] [--title …]
//   --fresh dist-old   first puts the models of that build into `--dist`, with a design made from every recipe in
//                      place of the one it takes the place of (both are builds with `--mode test`, without MODELS_NEXT)
import { chromium, type Browser, type Page } from '@playwright/test';
import { spawn, type ChildProcess } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { decodeModels, encodeModels } from '../../src/models/codec';
import { makeDesign } from '../../src/models/kit/design';
import { targetOf } from '../../src/models/spec';
import { clearPlace } from '../../src/render/assets/handmade';
import { annexPlace } from '../../src/render/assets/registry';
import { loadRecipes } from '../kit/recipes';
import { loadWide } from '../kit/wide';
import { readSkylines, skylineOf } from '../lib/designPipeline';

const argv = process.argv.slice(2);
const flag = (name: string, d: string): string => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1]! : d;
};
const out = argv[0]!;
const dist = flag('dist', 'dist-next');
const sheet = flag('sheet', '')
  .split(',')
  .filter(Boolean)
  .map((s) => s.split('=') as [string, string]);
const ids = sheet.length ? sheet.map(([id]) => id) : flag('ids', '').split(',').filter(Boolean);
if (!out || out.startsWith('--') || !ids.length)
  throw new Error('usage: npx tsx scripts/dev/civicshots.ts out.jpg --ids police,hospital');
const CELL = Number(flag('cell', sheet.length ? '300' : '380'));
const PORT = Number(flag('port', '4410'));
const VARIANT = Number(flag('variant', '0'));

const binOf = (dir: string): string => {
  const packed = readdirSync(join(dir, 'assets')).filter((f) => /^models-.*\.bin$/.test(f));
  if (packed.length !== 1) throw new Error(`${dir} has ${packed.length} models files`);
  return join(dir, 'assets', packed[0]!);
};
const modelsOf = (dir: string) => decodeModels(new Uint8Array(readFileSync(binOf(dir))));
if (argv.includes('--fresh')) {
  const models = modelsOf(flag('fresh', 'dist-old'));
  const was = readSkylines();
  for (const r of [...(await loadRecipes()), ...(await loadWide())]) {
    const t = targetOf(r.id)!;
    const at = models.findIndex((m) => m.id === r.id);
    models[at < 0 ? models.length : at] = makeDesign(r, {
      kind: t.kind,
      def: t.def,
      design: t.design,
      skyline: skylineOf(r.id, was) || undefined,
    });
  }
  writeFileSync(binOf(dist), encodeModels(models));
}

/** Where the game puts the `k`th add-on of a building, from its middle, as the building stands here. */
function addOn(dir: string, id: string, k: number): { x: number; z: number } {
  const site = modelsOf(dir).find((m) => m.id === id)!;
  const taken: { x: number; z: number; w: number; d: number }[] = [];
  let p = { x: 0, z: 0 };
  for (let i = 0; i <= k; i++) {
    const c = clearPlace(site, annexPlace(site.w, site.d, i), taken);
    taken.push({ x: c.x, z: c.z, w: 9 * c.scale, d: 8 * c.scale });
    p = c;
  }
  return { x: -p.x, z: -p.z };
}

interface View {
  yaw: number;
  pitch: number;
  hour: number;
  lod: 'near' | 'far' | 'sky';
}
const VIEWS: Record<string, View> = {
  street: { yaw: 0.62, pitch: 0.3, hour: 13, lod: 'near' },
  other: { yaw: -0.62, pitch: 0.3, hour: 13, lod: 'near' },
  side: { yaw: -1.35, pitch: 0.5, hour: 13, lod: 'near' },
  above: { yaw: 0.45, pitch: 0.85, hour: 13, lod: 'near' },
  back: { yaw: Math.PI - 0.6, pitch: 0.42, hour: 13, lod: 'near' },
  far: { yaw: 0.62, pitch: 0.4, hour: 13, lod: 'far' },
  sky: { yaw: 0.62, pitch: 0.4, hour: 13, lod: 'sky' },
  night: { yaw: 0.62, pitch: 0.3, hour: 21.5, lod: 'near' },
};
const views = sheet.length
  ? [flag('view', 'other')]
  : flag('views', 'street,above,back,night,sky').split(',');
/** The camera's own lean at a distance (src/render/camera.ts), which `tilt` is added to. */
const lean = (d: number): number => {
  const t = Math.min(1, Math.max(0, (d - 25) / 2575));
  return 0.32 + 0.68 * t * t * (3 - 2 * t);
};

async function serve(dir: string, port: number): Promise<ChildProcess> {
  const server = spawn(
    'npx',
    ['vite', 'preview', '--outDir', dir, '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
    { stdio: 'ignore', detached: true },
  );
  for (let k = 0; k < 120; k++) {
    const up = await fetch(`http://127.0.0.1:${port}/`).then(
      (r) => r.ok,
      () => false,
    );
    if (up) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  return server;
}

/** Every building asked for from every side, as pictures by `id-view`. */
async function shoot(browser: Browser, dir: string, port: number, tall: Map<string, number>) {
  const server = await serve(dir, port);
  const shots = new Map<string, string>();
  try {
    const H = CELL * 2;
    const page: Page = await browser.newPage({
      viewport: { width: CELL, height: H },
      deviceScaleFactor: sheet.length ? 2 : 1.5,
    });
    page.on('pageerror', (e) => console.log(`page: ${String(e)}`));
    await page.addInitScript(() =>
      localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
    );
    await page.goto(`http://127.0.0.1:${port}/?editor=new&flat=1&seed=models&preset=lakes&name=Studio`);
    await page.waitForFunction(() => window.__game?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(2500); // the loading screen's fade
    await page.addStyleTag({ content: '#ui { display: none !important; }' });
    for (const hour of [...new Set(views.map((v) => VIEWS[v]!.hour))].sort((a, b) => a - b)) {
      await page.evaluate((h) => window.__game!.setHour(h), hour);
      for (const id of ids) {
        const [all, nearer] = id.split('#');
        const [close, from] = (nearer ?? '').split('/');
        const [built, fill] = all!.split('%');
        const [what, stage] = built!.split('@');
        const [def, ...modules] = what!.split('+');
        const at = await page.evaluate(
          async ({ def, modules, variant, stage, fill }) => {
            const g = window.__game!;
            const [c] = g.showCivics([{ def, modules, variant, stage, fill }], { x: 900, z: 900 }, 400);
            await g.waitFrames(6);
            return { ...c!, ...g.civicSize(def) };
          },
          {
            def: def!,
            modules,
            variant: VARIANT,
            stage: stage === undefined ? undefined : Number(stage),
            fill: Number(fill ?? (def === 'landfill' ? 0.75 : 0)),
          },
        );
        if (close) {
          const p = addOn(dir, def!, Number(close));
          Object.assign(at, { x: at.x! + p.x, z: at.z! + p.z, w: 10, d: 10 });
        }
        const h = close ? 6 : (tall.get(def!) ?? 8);
        for (const v of views.filter((x) => VIEWS[x]!.hour === hour)) {
          const o = VIEWS[from ?? v]!;
          const wide =
            Math.hypot(at.w, at.d) * (Math.min(at.w, at.d) / Math.max(at.w, at.d) > 0.8 ? 0.98 : 0.92);
          const high = h * Math.cos(o.pitch) + Math.hypot(at.w, at.d) * 0.85 * Math.sin(o.pitch);
          const size = Math.max(wide, high) * 1.04 + 1.5;
          // (A field of view of 45 degrees up and down the whole window.)
          const distance = (size * H) / CELL / 0.828;
          const up = ((h / 2) * Math.cos(o.pitch) * CELL) / size;
          await page.evaluate(
            async ({ at, yaw, distance, tilt, lod }) => {
              const g = window.__game!;
              g.setLod(lod);
              g.setCamera({ x: at.x, z: at.z, distance, yaw, tilt });
              await g.waitFrames(6);
            },
            { at, yaw: o.yaw, distance, tilt: o.pitch - lean(distance), lod: o.lod },
          );
          const shot = await page.screenshot({
            type: 'jpeg',
            quality: 90,
            clip: { x: 0, y: Math.max(0, (H - CELL) / 2 - up), width: CELL, height: CELL },
          });
          shots.set(`${id}-${v}`, `data:image/jpeg;base64,${shot.toString('base64')}`);
        }
      }
    }
    await page.close();
  } finally {
    process.kill(-server.pid!);
  }
  return shots;
}

const heights = (dir: string) => new Map(modelsOf(dir).map((m) => [m.id, m.h]));
const browser = await chromium.launch({
  args:
    process.env.METAL === '0'
      ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
      : ['--use-angle=metal'],
});
try {
  const tall = heights(dist);
  if (sheet.length)
    for (const [id, h] of heights(flag('old', 'dist-old'))) tall.set(id, Math.max(h, tall.get(id) ?? 0));
  const now = await shoot(browser, dist, PORT, tall);
  const was = sheet.length ? await shoot(browser, flag('old', 'dist-old'), PORT + 1, tall) : null;
  const cols = Number(flag('cols', sheet.length ? '3' : '1'));
  const quality = Number(flag('quality', sheet.length ? '80' : '82'));
  if (was) {
    const page = await browser.newPage({
      viewport: { width: Math.round(60 + cols * (2 * CELL * 0.92) + (cols - 1) * 28), height: 1000 },
    });
    await page.setContent(`<!doctype html><meta charset="utf8"><style>
      body { margin: 0; padding: 26px 30px 34px; box-sizing: border-box; background: #fbf7ee; color: #2f3a46;
        font: 600 20px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; }
      h1 { font-size: 40px; font-weight: 800; margin: 0 0 4px; }
      p { margin: 0 0 14px; opacity: 0.75; }
      main { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 16px 28px; }
      h2 { font-size: 22px; font-weight: 800; margin: 0 0 6px; }
      div { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
      img { display: block; width: 100%; border-radius: 14px; }
    </style><h1>${flag('title', 'Old and new')}</h1>
    <p>The old one on the left, the new one on the right: same site, same light, same angle.</p>
    <main>${sheet
      .map(
        ([id, name]) =>
          `<section><h2>${name}</h2><div><img src="${was.get(`${id}-${views[0]}`)}"><img src="${now.get(`${id}-${views[0]}`)}"></div></section>`,
      )
      .join('')}</main>`);
    await page.waitForTimeout(500);
    await page.screenshot({ path: out, fullPage: true, type: 'jpeg', quality });
  } else {
    const page = await browser.newPage({
      viewport: { width: cols * (views.length * CELL + 12), height: 800 },
    });
    await page.setContent(`<!doctype html><style>
      body { margin: 0; background: #fff; font: 700 16px system-ui; }
      main { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 4px 12px; }
      section { position: relative; display: grid; grid-template-columns: repeat(${views.length}, ${CELL}px); }
      h2 { position: absolute; left: 6px; top: 4px; margin: 0; font-size: 16px; background: #fffc; padding: 1px 6px; }
      img { width: ${CELL}px; height: ${CELL}px; display: block; }
    </style><main>${ids
      .map(
        (id) =>
          `<section><h2>${id}</h2>${views.map((v) => `<img src="${now.get(`${id}-${v}`)}">`).join('')}</section>`,
      )
      .join('')}</main>`);
    await page.waitForTimeout(300);
    await page.screenshot({ path: out, fullPage: true, type: 'jpeg', quality });
  }
  console.log(`${out}: ${ids.join(', ')}`);
} finally {
  await browser.close();
}

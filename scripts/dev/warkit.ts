// Dev (new buildings): the kit's war buildings, each on its site: a row of pictures each to go over them with, or a
// sheet of old beside new. They are made from their recipes as they stand and slipped into the page in place of
// the war models file, so one build (`npx vite build --mode test --outDir dist-test`) does for old and new alike.
// Usage: npx tsx scripts/dev/warkit.ts out.jpg --ids barracks,radar [--dist dist-test] [--old] [--cell 380] [--cols 1]
//          [--views street,other,above,back,side,night,far,sky] [--port 4450] [--quality 82]
//        npx tsx scripts/dev/warkit.ts out.jpg --sheet "barracks=Barracks,…" [--cols 3] [--title …]
//        `radar@1.2,0.3,30,13`: your own look at it: which way round, how steeply, how far off, and the hour
import { chromium, type Browser, type Page } from '@playwright/test';
import { spawn } from 'node:child_process';
import { decodeWarModels, encodeWarModels } from '../../src/models/warCodec';
import { loadWar, makeWarDesign, readWarSkylines } from '../kit/war';
import { buildWarModels } from '../lib/modelPipeline';

const argv = process.argv.slice(2);
const flag = (name: string, d: string): string => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1]! : d;
};
const out = argv[0]!;
const sheet = flag('sheet', '')
  .split(',')
  .filter(Boolean)
  .map((s) => s.split('=') as [string, string]);
const ids = sheet.length
  ? sheet.map(([id]) => id)
  : flag('ids', '')
      .split(/,(?=[a-z])/)
      .filter(Boolean);
if (!out || out.startsWith('--') || !ids.length)
  throw new Error('usage: npx tsx scripts/dev/warkit.ts out.jpg --ids barracks,radar');
const dist = flag('dist', 'dist-test');
const CELL = Number(flag('cell', sheet.length ? '300' : '380'));
const PORT = Number(flag('port', '4450'));

const old = buildWarModels();
const skylines = readWarSkylines();
const made = argv.includes('--old') ? [] : (await loadWar()).map((r) => makeWarDesign(r, skylines));
const now = old.models.map((m) => made.find((k) => k.id === m.id) ?? m);
const files = { old: old.bytes, new: encodeWarModels(now, old.units) };

interface View {
  yaw: number;
  pitch: number;
  hour: number;
  lod: 'near' | 'far' | 'sky';
  distance?: number;
}
const VIEWS: Record<string, View> = {
  street: { yaw: 0.62, pitch: 0.3, hour: 13, lod: 'near' },
  other: { yaw: -0.62, pitch: 0.3, hour: 13, lod: 'near' },
  front: { yaw: 0, pitch: 0.24, hour: 13, lod: 'near' },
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

/** Every building asked for from every side, as pictures by `id-view`. */
async function shoot(browser: Browser, bytes: Uint8Array, tall: Map<string, number>) {
  const shots = new Map<string, string>();
  const H = CELL * 2;
  const context = await browser.newContext({
    viewport: { width: CELL, height: H },
    deviceScaleFactor: sheet.length ? 2 : 1.5,
    serviceWorkers: 'block',
  });
  const page: Page = await context.newPage();
  page.on('pageerror', (e) => console.log(`page: ${String(e)}`));
  await page.route(/war-models-\w+\.bin/, (route) =>
    route.fulfill({ body: Buffer.from(bytes), contentType: 'application/octet-stream' }),
  );
  await page.addInitScript(() =>
    localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
  );
  await page.goto(`http://127.0.0.1:${PORT}/?editor=new&flat=1&seed=models&preset=lakes&name=Studio`);
  await page.waitForFunction(() => window.__game?.ready, null, { timeout: 180000 });
  await page.evaluate(() => window.__game!.loadWarModels());
  await page.waitForTimeout(2500); // the loading screen's fade
  await page.addStyleTag({ content: '#ui { display: none !important; }' });
  const looks = ids.flatMap((id) => {
    const [def, own] = id.split('@');
    if (!own) return views.map((v) => ({ id, def: def!, v, o: VIEWS[v]! }));
    const [yaw, pitch, distance, hour = 13] = own.split(',').map(Number);
    const o: View = { yaw: yaw!, pitch: pitch!, distance, hour, lod: 'near' };
    return [{ id, def: def!, v: 'own', o }];
  });
  for (const hour of [...new Set(looks.map((l) => l.o.hour))].sort((a, b) => a - b)) {
    await page.evaluate((h) => window.__game!.setHour(h), hour);
    let shown = '';
    let at = { x: 0, z: 0, w: 0, d: 0 };
    for (const { id, def, v, o } of looks.filter((l) => l.o.hour === hour)) {
      if (def !== shown)
        at = await page.evaluate(async (def) => {
          const g = window.__game!;
          const [c] = g.showCivics([{ def }], { x: 900, z: 900 }, 400);
          await g.waitFrames(6);
          return { x: c!.x, z: c!.z, ...g.civicSize(def) };
        }, def);
      shown = def;
      const h = tall.get(def) ?? 8;
      const square = Math.min(at.w, at.d) / Math.max(at.w, at.d) > 0.8;
      const wide = Math.hypot(at.w, at.d) * (square ? 0.98 : 0.92);
      const high = h * Math.cos(o.pitch) + Math.hypot(at.w, at.d) * 0.85 * Math.sin(o.pitch);
      const size = Math.max(wide, high) * 1.04 + 1.5;
      // (A field of view of 45 degrees up and down the whole window.)
      const distance = o.distance ?? (size * H) / CELL / 0.828;
      const up = o.distance ? 0 : ((h / 2) * Math.cos(o.pitch) * CELL) / size;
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
  await context.close();
  return shots;
}

const server = spawn(
  'npx',
  ['vite', 'preview', '--outDir', dist, '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
  { stdio: 'ignore', detached: true },
);
const browser = await chromium.launch({
  args:
    process.env.METAL === '0'
      ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
      : ['--use-angle=metal'],
});
try {
  for (let k = 0; k < 120; k++) {
    const up = await fetch(`http://127.0.0.1:${PORT}/`).then(
      (r) => r.ok,
      () => false,
    );
    if (up) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  const tall = new Map(now.map((m) => [m.def, m.h]));
  if (sheet.length)
    for (const m of decodeWarModels(files.old).models) tall.set(m.def, Math.max(m.h, tall.get(m.def)!));
  const pictures = await shoot(browser, files.new, tall);
  const was = sheet.length ? await shoot(browser, files.old, tall) : null;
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
          `<section><h2>${name}</h2><div><img src="${was.get(`${id}-${views[0]}`)}"><img src="${pictures.get(`${id}-${views[0]}`)}"></div></section>`,
      )
      .join('')}</main>`);
    await page.waitForTimeout(500);
    await page.screenshot({ path: out, fullPage: true, type: 'jpeg', quality });
  } else {
    const own = ids.some((id) => id.includes('@'));
    const n = own ? 1 : views.length;
    const page = await browser.newPage({ viewport: { width: cols * (n * CELL + 12), height: 800 } });
    await page.setContent(`<!doctype html><style>
      body { margin: 0; background: #fff; font: 700 16px system-ui; }
      main { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 4px 12px; }
      section { position: relative; display: grid; grid-template-columns: repeat(${n}, ${CELL}px); }
      h2 { position: absolute; left: 6px; top: 4px; margin: 0; font-size: 16px; background: #fffc; padding: 1px 6px; }
      img { width: ${CELL}px; height: ${CELL}px; display: block; }
    </style><main>${ids
      .map((id) => {
        const mine = id.includes('@') ? ['own'] : views;
        return `<section><h2>${id}</h2>${mine.map((v) => `<img src="${pictures.get(`${id}-${v}`)}">`).join('')}</section>`;
      })
      .join('')}</main>`);
    await page.waitForTimeout(300);
    await page.screenshot({ path: out, fullPage: true, type: 'jpeg', quality });
  }
  console.log(`${out}: ${ids.join(', ')}`);
} finally {
  await browser.close();
  process.kill(-server.pid!);
}

// Dev (new buildings): any designs, zoned or the city's own, filling their pictures: a row of views each to go over
// them with, or a sheet of an earlier make beside this one.
// Usage: npx tsx scripts/dev/againsheet.ts out.jpg --ids R001,C113-2:1,outflow --dist dist-next [--fresh dist-live]
//          [--views street,other,above,back,night,sky] [--cell 330] [--cols 1] [--port 4480] [--quality 82]
//          (`C113-2:1` is its second paint; `clinic+ward#0` stands close to its first add-on)
//        npx tsx scripts/dev/againsheet.ts out.jpg --pairs "R001=Loaf cottage/back,…" --first dist-first --dist dist-next
//          [--title …] [--note …] [--cols 4]     (`/back`: seen from there, not from the street)
//   --fresh dist-live   first puts a design made from every recipe (the wide ones too) into `--dist`, a copy of that
//                       build (`--mode test`, without MODELS_NEXT); `--only` makes the ones asked for and no others
import { chromium, type Browser } from '@playwright/test';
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
const list = (name: string) => flag(name, '').split(',').filter(Boolean);
const out = argv[0]!;
const dist = flag('dist', 'dist-next');
const first = flag('first', '');
const PORT = Number(flag('port', '4480'));

interface Shot {
  /** What to stand there: `clinic+ward#0`, `C113-2:1`. */
  what: string;
  name: string;
  views: string[];
}
const pairs = list('pairs').map((s): Shot => {
  const [what, name] = s.split('=');
  const [label, view] = name!.split('/');
  return { what: what!, name: label!, views: [view ?? 'street'] };
});
const views = flag('views', 'street,other,above,back,night,sky').split(',');
const shots = pairs.length ? pairs : list('ids').map((what): Shot => ({ what, name: what, views }));
if (!out || out.startsWith('--') || !shots.length)
  throw new Error('usage: npx tsx scripts/dev/againsheet.ts out.jpg --ids R001,outflow');
const CELL = Number(flag('cell', pairs.length ? '300' : '330'));

const binOf = (dir: string): string => {
  const packed = readdirSync(join(dir, 'assets')).filter((f) => /^models-.*\.bin$/.test(f));
  if (packed.length !== 1) throw new Error(`${dir} has ${packed.length} models files`);
  return join(dir, 'assets', packed[0]!);
};
const modelsOf = (dir: string) => decodeModels(new Uint8Array(readFileSync(binOf(dir))));
if (argv.includes('--fresh')) {
  const models = modelsOf(argv.includes('--only') ? dist : flag('fresh', 'dist-live'));
  const was = readSkylines();
  // (`clinic+ward#0` asks for the clinic and for its add-on, annex-ward.)
  const asked = new Set(
    shots.flatMap((s) => {
      const [site, more] = s.what.split(/[:#]/)[0]!.split('+');
      return more ? [site!, `annex-${more}`] : [site!];
    }),
  );
  for (const r of [...(await loadRecipes()), ...(await loadWide())]) {
    if (argv.includes('--only') && !asked.has(r.id)) continue;
    const t = targetOf(r.id)!;
    const at = models.findIndex((m) => m.id === r.id);
    const skyline = skylineOf(r.id, was) || undefined;
    const made = makeDesign(r, { kind: t.kind, def: t.def, design: t.design, skyline });
    models[at < 0 ? models.length : at] = made;
    if (asked.has(r.id))
      console.log(
        `${r.id} ${r.name}: ${made.counts.file} in the file, near ${made.counts.near}, far ${made.counts.far}, sky ${made.counts.sky} of ${skyline ?? '∞'}`,
      );
  }
  writeFileSync(binOf(dist), encodeModels(models));
}

interface View {
  yaw: number;
  pitch: number;
  hour: number;
  lod?: 'far' | 'sky';
}
const VIEWS: Record<string, View> = {
  street: { yaw: 0.62, pitch: 0.28, hour: 13 },
  other: { yaw: -0.62, pitch: 0.28, hour: 13 },
  front: { yaw: 0, pitch: 0.22, hour: 13 },
  side: { yaw: -1.35, pitch: 0.4, hour: 13 },
  above: { yaw: 0.45, pitch: 0.85, hour: 13 },
  back: { yaw: Math.PI - 0.6, pitch: 0.38, hour: 13 },
  over: { yaw: Math.PI - 0.6, pitch: 0.8, hour: 13 },
  far: { yaw: 0.62, pitch: 0.4, hour: 13, lod: 'far' },
  sky: { yaw: 0.62, pitch: 0.4, hour: 13, lod: 'sky' },
  night: { yaw: 0.62, pitch: 0.28, hour: 21.5 },
  darkback: { yaw: Math.PI - 0.6, pitch: 0.38, hour: 21.5 },
};
/** The camera's own lean at a distance (src/render/camera.ts), which `tilt` is added to. */
const lean = (d: number): number => {
  const t = Math.min(1, Math.max(0, (d - 25) / 2575));
  return 0.32 + 0.68 * t * t * (3 - 2 * t);
};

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

/** Every one asked for, as pictures by `what-view`. */
async function shoot(browser: Browser, dir: string, port: number, tall: Map<string, number>) {
  const server = await serve(dir, port);
  const got = new Map<string, string>();
  try {
    const H = CELL * 2;
    const page = await browser.newPage({
      viewport: { width: CELL, height: H },
      deviceScaleFactor: pairs.length ? 2 : 1.5,
    });
    page.on('pageerror', (e) => console.log(`page: ${String(e)}`));
    await page.addInitScript(() =>
      localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
    );
    await page.goto(`http://127.0.0.1:${port}/?editor=new&flat=1&seed=models&preset=lakes&name=Studio`);
    await page.waitForFunction(() => window.__game?.ready, null, { timeout: 180000 });
    await page.waitForTimeout(2500); // the loading screen's fade
    await page.addStyleTag({
      content:
        'body > *:not(canvas):not(#app), #ui, .map-labels, .editor-label { display: none !important; }',
    });
    const stood = [];
    for (const [k, s] of shots.entries()) {
      const [all, close] = s.what.split('#');
      const [what, look] = all!.split(':');
      const [id, ...modules] = what!.split('+');
      const at = await page.evaluate(
        async ({ id, modules, look, k }) => {
          const g = window.__game!;
          const at = { x: 260 + (k % 8) * 200, z: 260 + Math.floor(k / 8) * 200 };
          const d = g.getHandDesigns().find((x) => x.id === id);
          if (d?.kind !== 'zoned') {
            const size = g.civicSize(id);
            return { ...at, ...size, zoned: false, modules };
          }
          // Paint by paint in its own place until it wears this design. A building keeps its look while its
          // type and lot stay the same, so another type stands there in between.
          const other = d.def === 'R001' ? 'C001' : 'R001';
          for (let variant = 0, met = 0; variant < 400; variant++) {
            g.standBuildings([{ def: other, w: 1, d: 1, at }], k);
            await g.waitFrames(1);
            g.standBuildings([{ def: d.def, w: d.w / 8, d: d.d / 8, at, variant }], k);
            await g.waitFrames(1);
            if (g.getModels().find((m) => m.id === 9_100_000 + k)?.hand === id && met++ === look) break;
          }
          return { ...at, w: d.w, d: d.d, zoned: true, modules };
        },
        { id: id!, modules, look: Number(look ?? 0), k },
      );
      stood.push({ ...at, id: id!, close, look: Number(look ?? 0), s });
    }
    const civics = stood.filter((s) => !s.zoned);
    if (civics.length)
      await page.evaluate(
        async (items) => {
          window.__game!.showCivics(items, { x: 200, z: 200 }, 400);
          await window.__game!.waitFrames(6);
        },
        civics.map((c) => ({
          def: c.id,
          modules: c.modules,
          variant: c.look,
          fill: c.id === 'landfill' ? 0.75 : 0,
          on: { x: c.x, z: c.z, angle: 0 },
        })),
      );
    await page.evaluate(() => window.__game!.waitFrames(10));
    // The hours in order, so the clock only ever runs on.
    const hours = [...new Set(shots.flatMap((s) => s.views).map((v) => VIEWS[v]!.hour))].sort(
      (a, b) => a - b,
    );
    for (const hour of hours) {
      await page.evaluate((h) => window.__game!.setHour(h), hour);
      for (const b of stood)
        for (const v of b.s.views.filter((x) => VIEWS[x]!.hour === hour)) {
          const o = VIEWS[v]!;
          const at = { x: b.x, z: b.z, w: b.w, d: b.d, h: tall.get(b.id) ?? 8 };
          if (b.close) {
            const p = addOn(dir, b.id, Number(b.close));
            Object.assign(at, { x: b.x + p.x, z: b.z + p.z, w: 10, d: 10, h: 6 });
          }
          const wide = Math.hypot(at.w, at.d) * 0.95;
          const high = at.h * Math.cos(o.pitch) + Math.hypot(at.w, at.d) * 0.85 * Math.sin(o.pitch);
          // (The top of a tower comes nearer the camera than its foot.)
          const span = (Math.max(wide, high) * 1.04 + 1) * (at.h > 30 ? 1.16 : 1);
          // (A field of view of 45 degrees up and down the whole window.)
          const distance = (span * H) / CELL / 0.828;
          const up = ((at.h / 2) * Math.cos(o.pitch) * CELL * (at.h > 30 ? 1.1 : 1)) / span;
          await page.evaluate(
            async ({ at, yaw, distance, tilt, lod }) => {
              const g = window.__game!;
              g.setLod(lod as 'sky' | null);
              g.setCamera({ x: at.x, z: at.z, distance, yaw, tilt });
              await g.waitFrames(5);
            },
            {
              at,
              yaw: o.yaw,
              distance,
              tilt: o.pitch - lean(distance),
              lod: o.lod ?? (pairs.length ? 'near' : null),
            },
          );
          const shot = await page.screenshot({
            type: 'jpeg',
            quality: 90,
            clip: { x: 0, y: Math.max(0, (H - CELL) / 2 - up), width: CELL, height: CELL },
          });
          got.set(`${b.s.what}-${v}`, `data:image/jpeg;base64,${shot.toString('base64')}`);
        }
    }
    await page.close();
  } finally {
    process.kill(-server.pid!);
  }
  return got;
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
  if (first) for (const [id, h] of heights(first)) tall.set(id, Math.max(h, tall.get(id) ?? 0));
  const was = first ? await shoot(browser, first, PORT, tall) : null;
  const now = await shoot(browser, dist, PORT + 1, tall);
  const cols = Number(flag('cols', pairs.length ? '4' : '1'));
  const quality = Number(flag('quality', pairs.length ? '78' : '82'));
  const n = shots[0]!.views.length;
  const card = (s: Shot): string =>
    `<section><h2>${s.name}</h2><div>${s.views
      .map(
        (v) =>
          `${was ? `<img src="${was.get(`${s.what}-${v}`)}">` : ''}<img src="${now.get(`${s.what}-${v}`)}">`,
      )
      .join('')}</div></section>`;
  const each = n * (was ? 2 : 1);
  const page = await browser.newPage({
    viewport: {
      width: Math.round(48 + cols * (each * CELL * (pairs.length ? 0.9 : 1)) + (cols - 1) * 24),
      height: 900,
    },
  });
  await page.setContent(`<!doctype html><meta charset="utf8"><style>
    body { margin: 0; padding: ${pairs.length ? '22px 24px 28px' : '0'}; box-sizing: border-box; background: #fbf7ee;
      color: #2f3a46; font: 600 19px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; }
    h1 { font-size: 38px; font-weight: 800; margin: 0 0 4px; }
    p { margin: 0 0 14px; opacity: 0.75; }
    main { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: ${pairs.length ? '16px 24px' : '4px 10px'}; }
    h2 { font-size: ${pairs.length ? 20 : 15}px; font-weight: 800; margin: 0 0 6px; }
    div { display: grid; grid-template-columns: repeat(${each}, 1fr); gap: ${pairs.length ? 5 : 2}px; }
    img { display: block; width: 100%; border-radius: ${pairs.length ? 12 : 0}px; }
    ${pairs.length ? '' : 'section { position: relative; } h2 { position: absolute; z-index: 1; left: 4px; top: 3px; background: #fffc; padding: 0 5px; }'}
  </style>${pairs.length ? `<h1>${flag('title', 'A second go')}</h1><p>${flag('note', 'The first try on the left, the second on the right: same place, same light, same camera.')}</p>` : ''}
  <main>${shots.map(card).join('')}</main>`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: out, fullPage: true, type: 'jpeg', quality });
  console.log(`${out}: ${shots.map((s) => s.what).join(', ')}`);
} finally {
  await browser.close();
}

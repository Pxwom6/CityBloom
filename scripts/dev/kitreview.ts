// Dev (new buildings): a contact sheet of many designs at once, a row each: from the front corner, from above as
// a player looks down, from behind, at night, on the skyline and in other paints.
// Usage: npx tsx scripts/dev/kitreview.ts out.jpg --ids I101,I102 [--dist dist-next] [--fresh]
//        [--views street,above,back,night,sky] [--looks 0,2] [--cell 380] [--cols 1] [--port 4360] [--quality 82]
//   --fresh   first puts the models of assets/models and assets/models/next into that build again, in place
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildModels, MODELS_DIR, NEXT_MODELS_DIR } from '../lib/modelPipeline';

const argv = process.argv.slice(2);
const flag = (name: string, d: string): string => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1]! : d;
};
const out = argv[0];
const ids = flag('ids', '').split(',').filter(Boolean);
if (!out || out.startsWith('--') || !ids.length)
  throw new Error('usage: npx tsx scripts/dev/kitreview.ts out.jpg --ids I101,I102');
const dist = flag('dist', 'dist-next');
const CELL = Number(flag('cell', '380'));
const PORT = Number(flag('port', '4360'));
const looks = flag('looks', '0').split(',').map(Number);

interface View {
  yaw: number;
  pitch: number;
  far: number;
  hour: number;
  lod?: string;
}
const VIEWS: Record<string, View> = {
  street: { yaw: 0.62, pitch: 0.26, far: 1.2, hour: 13 },
  other: { yaw: -0.62, pitch: 0.26, far: 1.2, hour: 13 },
  above: { yaw: 0.45, pitch: 0.82, far: 1.25, hour: 13 },
  back: { yaw: Math.PI - 0.6, pitch: 0.34, far: 1.2, hour: 13 },
  far: { yaw: 0.62, pitch: 0.4, far: 1.2, hour: 13, lod: 'far' },
  sky: { yaw: 0.62, pitch: 0.4, far: 1.2, hour: 13, lod: 'sky' },
  night: { yaw: 0.62, pitch: 0.26, far: 1.2, hour: 21.5 },
};
const views = flag('views', 'street,above,back,night,sky').split(',');
/** The camera's own lean at a distance (src/render/camera.ts), which `tilt` is added to. */
const lean = (d: number): number => {
  const t = Math.min(1, Math.max(0, (d - 25) / 2575));
  return 0.32 + 0.68 * t * t * (3 - 2 * t);
};

if (argv.includes('--fresh')) {
  const packed = readdirSync(join(dist, 'assets')).filter((f) => /^models-.*\.bin$/.test(f));
  if (packed.length !== 1) throw new Error(`${dist} has ${packed.length} models files`);
  const { bytes } = buildModels('.', MODELS_DIR, NEXT_MODELS_DIR);
  writeFileSync(join(dist, 'assets', packed[0]!), bytes);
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
const shots = new Map<string, string>();
try {
  for (let k = 0; k < 120; k++) {
    const up = await fetch(`http://127.0.0.1:${PORT}/`).then(
      (r) => r.ok,
      () => false,
    );
    if (up) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  const page = await browser.newPage({
    viewport: { width: CELL, height: Math.round(CELL * 1.4) },
    deviceScaleFactor: 1.5,
  });
  page.on('pageerror', (e) => console.log(`page: ${String(e)}`));
  await page.addInitScript(() =>
    localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
  );
  await page.goto(`http://127.0.0.1:${PORT}/?editor=new&flat=1&seed=models&preset=lakes&name=Studio`);
  await page.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 });
  await page.waitForTimeout(2500); // the loading screen's fade
  await page.addStyleTag({ content: '#ui { display: none !important; }' });
  const stood = await page.evaluate(
    async ({ ids, looks }) => {
      const g = window.__game!;
      const designs = new Map(g.getHandDesigns().map((d) => [d.id, d]));
      const res: { id: string; look: number; x: number; z: number; w: number; d: number }[] = [];
      for (const id of ids) {
        const d = designs.get(id);
        if (!d) continue;
        for (const look of looks) {
          const n = res.length;
          const at = { x: 250 + (n % 10) * 150, z: 250 + Math.floor(n / 10) * 150 };
          // Paint by paint in its own place until it wears this design. A building keeps its look while its
          // type and lot stay the same, so another type stands there in between.
          const other = d.def === 'R001' ? 'C001' : 'R001';
          for (let variant = 0, met = 0; variant < 200; variant++) {
            g.standBuildings([{ def: other, w: 1, d: 1, at }], n);
            await g.waitFrames(2);
            g.standBuildings([{ def: d.def, w: d.w / 8, d: d.d / 8, at, variant }], n);
            await g.waitFrames(2);
            if (g.getModels().find((m) => m.id === 9_100_000 + n)?.hand === id && met++ === look) break;
          }
          res.push({ id, look, ...at, w: d.w, d: d.d });
        }
      }
      await g.waitFrames(5);
      return res;
    },
    { ids, looks },
  );
  // The hours in order, so the clock only ever runs on.
  for (const v of [...views].sort((a, b) => VIEWS[a]!.hour - VIEWS[b]!.hour)) {
    const o = VIEWS[v]!;
    await page.evaluate(async (o) => {
      window.__game!.setHour(o.hour);
      window.__game!.setLod((o.lod ?? null) as 'sky' | null);
      await window.__game!.waitFrames(5);
    }, o);
    for (const at of stood) {
      const distance = (Math.hypot(at.w, at.d) * 0.75 + 17) * o.far + 8;
      await page.evaluate(
        async ({ at, yaw, distance, tilt }) => {
          window.__game!.setCamera({ x: at.x, z: at.z, distance, yaw, tilt });
          await window.__game!.waitFrames(6);
        },
        { at, yaw: o.yaw, distance, tilt: o.pitch - lean(distance) },
      );
      const shot = await page.screenshot({
        type: 'jpeg',
        quality: 88,
        clip: { x: 0, y: CELL * (o.pitch > 0.6 ? 0.2 : 0.06), width: CELL, height: CELL },
      });
      shots.set(`${at.id}-${at.look}-${v}`, `data:image/jpeg;base64,${shot.toString('base64')}`);
    }
  }
  const cols = Number(flag('cols', '1'));
  const card = (at: (typeof stood)[number]): string =>
    `<section><h2>${at.id}${looks.length > 1 ? ` paint ${at.look}` : ''}</h2>${views
      .map((v) => `<img src="${shots.get(`${at.id}-${at.look}-${v}`)}">`)
      .join('')}</section>`;
  const sheet = await browser.newPage({
    viewport: { width: cols * (views.length * CELL + 12), height: 800 },
  });
  await sheet.setContent(`<!doctype html><style>
    body { margin: 0; background: #fff; font: 700 16px system-ui; }
    main { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 4px 12px; }
    section { position: relative; display: grid; grid-template-columns: repeat(${views.length}, ${CELL}px); }
    h2 { position: absolute; left: 6px; top: 4px; margin: 0; font-size: 16px; background: #fffc; padding: 1px 6px; }
    img { width: ${CELL}px; height: ${CELL}px; display: block; }
  </style><main>${stood.map(card).join('')}</main>`);
  await sheet.waitForTimeout(300);
  await sheet.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: Number(flag('quality', '82')) });
  console.log(`${out}: ${stood.map((s) => s.id).join(', ')}`);
} finally {
  await browser.close();
  process.kill(-server.pid!);
}

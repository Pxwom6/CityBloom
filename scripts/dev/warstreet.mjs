// Dev (new buildings): a city's edge with the war buildings on real streets, homes and shops behind them and
// units at their bases, photographed through the game. The naval yard and the coastal gun need a shore: see
// scripts/dev/unitshot.mjs, which plays a coast town.
// Usage: node scripts/dev/warstreet.mjs outDir [--dist dist-next] [--views street,above,night,…] [--port 4451]
//        [--size 1600x1000] [--name war] [--look x,z,yaw,pitch,distance,hour] [--atom '{"hatch":1}']
//        [--quality high|medium|low] [--plain] (no units) [--wait 90] (game minutes on, the units about their day)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const argv = process.argv.slice(2);
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const out = argv[0];
if (!out || out.startsWith('--')) throw new Error('usage: node scripts/dev/warstreet.mjs outDir');
const [W, H] = flag('size', '1600x1000').split('x').map(Number);
const PORT = Number(flag('port', '4451'));
const name = flag('name', 'war');
mkdirSync(out, { recursive: true });

/** The streets, the nearest first; `_8` leaves 8 m free. */
const TOWN = [
  {
    z: 0,
    from: -138,
    north:
      'R013-2 R003-3 C013 _4 militaryhq _4 barracks _4 vehicledepot _4 spyagency _4 bunker _4 radar _4 C022-3 R002 R012-2',
    south: 'R012-2 R001-3 R021 _78 antiair _18 shelter _56 R011-2 R021 R003-2',
  },
  {
    z: -80,
    from: -146,
    north:
      'C111-2 _4 interceptor _4 shieldgen _4 armsfactory _4 militarylab _4 domeshield _4 blackouttower C101 C113-2',
    south:
      'R003-2 R013-4 R011 R002-2 R012-3 R003-3 R001-2 R013-3 R022-2 C002 R012-2 R023-3 R013-2 R001 R003-2 R002 R022-3 R013-4 R012-3 R011-2 R023-2 R003-3 C022 R001-3',
  },
  {
    z: -170,
    from: -146,
    north: 'R123 _6 expressgate _8 enrichment _8 atomsilo _8 provingground C123',
    south:
      'R113-2 R113-3 R112-2 R103 R103-3 C112-2 R113-4 R123-2 R102-2 C113-3 R112-3 R113-2 R113-4 R122-2 C121-2 R103-4 R123-3',
  },
  { z: -262, from: -120, north: 'airfield', south: 'R013-2 R012 R011-2 R013-3 _160 R021 R022-2 R013-4' },
];
/** Who is at home. */
const UNITS = {
  barracks: ['infantry', 'infantry', 'infantry', 'infantry', 'infantry', 'infantry', 'infantry', 'infantry'],
  vehicledepot: [
    'tank',
    'tank',
    'transport',
    'artillery',
    'heavytank',
    'repair',
    'tank',
    'transport',
    'windupbot',
  ],
  airfield: [
    'fighter',
    'bomber',
    'fighter',
    'helicopter',
    'helicopter',
    'drone',
    'drone',
    'drone',
    'skyfortress',
  ],
};

const VIEWS = {
  street: { x: 0, z: -34, yaw: 0.3, pitch: 0.27, distance: 190, top: 0.14, hour: 13 },
  left: { x: -56, z: -18, yaw: 0.3, pitch: 0.24, distance: 95, hour: 13 },
  right: { x: 46, z: -18, yaw: 0.34, pitch: 0.24, distance: 95, hour: 13 },
  second: { x: 0, z: -104, yaw: 0.34, pitch: 0.42, distance: 170, hour: 13 },
  third: { x: 0, z: -196, yaw: 0.34, pitch: 0.42, distance: 180, hour: 13 },
  fourth: { x: -10, z: -308, yaw: 0.34, pitch: 0.5, distance: 200, hour: 13 },
  above: { x: 8, z: -128, yaw: 0.4, pitch: 0.78, distance: 470, hour: 13 },
  far: { x: 0, z: -140, yaw: 0.45, pitch: 0.5, distance: 900, hour: 13 },
  night: { x: 0, z: -34, yaw: 0.3, pitch: 0.27, distance: 190, top: 0.14, hour: 21.5 },
  aboveNight: { x: 8, z: -128, yaw: 0.4, pitch: 0.78, distance: 470, hour: 21.5 },
};
const own = flag('look');
if (own)
  for (const [i, one] of own.split(';').entries()) {
    const [x, z, yaw, pitch, distance, hour = 13] = one.split(',').map(Number);
    VIEWS[`look${i || ''}`] = { x, z, yaw, pitch, distance, hour };
  }
const views = flag(
  'views',
  own
    ? Object.keys(VIEWS)
        .filter((v) => v.startsWith('look'))
        .join()
    : 'street,above,night',
);
const lean = (d) => {
  const t = Math.min(1, Math.max(0, (d - 25) / (2600 - 25)));
  return 0.32 + (1 - 0.32) * t * t * (3 - 2 * t);
};

const args = [
  'vite',
  'preview',
  '--outDir',
  flag('dist', 'dist-next'),
  '--port',
  String(PORT),
  '--strictPort',
];
const server = spawn('npx', [...args, '--host', '127.0.0.1'], { stdio: 'ignore', detached: true });
const browser = await chromium.launch({
  args:
    process.env.METAL === '0'
      ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
      : ['--use-angle=metal'],
});
try {
  for (let k = 0; k < 60; k++) {
    const up = await fetch(`http://127.0.0.1:${PORT}/`).then(
      (r) => r.ok,
      () => false,
    );
    if (up) break;
    await new Promise((r) => setTimeout(r, 500));
  }
  const page = await browser.newPage({
    viewport: { width: W, height: Math.round(H * 1.5) },
    deviceScaleFactor: 1.5,
  });
  page.on('pageerror', (e) => console.log(`page: ${e}`));
  await page.addInitScript(
    (quality) =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({ tips: false, graphicsChecked: true, ...(quality ? { quality } : {}) }),
      ),
    flag('quality', ''),
  );
  await page.goto(`http://127.0.0.1:${PORT}/?paused=1&rivals=1&seed=models&preset=lakes`);
  await page.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 });
  await page.evaluate(() => window.__game.loadWarModels());
  await page.waitForTimeout(2500); // the loading screen's fade
  await page.addStyleTag({ content: '#ui { display: none !important; }' });
  const mid = await page.evaluate(
    async ({ streets, units }) => {
      const g = window.__game;
      const z0 = (await g.getState()).highwayZ;
      await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9_000_000 });
      const road = async (...points) =>
        (await g.dispatch({ type: 'buildRoad', road: 'street', points })).ok ? 1 : 0;
      const c = { x: 270, z: z0 };
      const [west, east] = [c.x - 162, c.x + 162];
      const laid = [];
      await road({ x: 24, z: z0 }, { x: east, z: z0 });
      let last = z0;
      for (const s of streets) {
        const z = z0 + s.z;
        if (z !== last) await road({ x: west, z: last }, { x: west, z });
        const ok = z === z0 || (await road({ x: west, z }, { x: east, z }));
        laid.push(`${s.z}${ok ? '' : ' (no road)'}`);
        if (ok) last = z;
      }
      await g.waitFrames(10);
      const width = 8.4;
      const designs = new Map(g.getHandDesigns().map((d) => [d.id, d]));
      const [homes, civics, missing, names] = [[], [], [], []];
      const row = (text, z, north, from) => {
        let x = c.x + from;
        for (const token of text.split(' ').filter(Boolean)) {
          if (token.startsWith('_')) {
            x += Number(token.slice(1));
            continue;
          }
          const home = /^[A-Z]/.test(token);
          const d = home ? designs.get(token) : { def: token, ...g.civicSize(token) };
          if (!d?.w) {
            missing.push(token);
            continue;
          }
          const at = { x: x + d.w / 2, z: z + (north ? -1 : 1) * (width + d.d / 2) };
          const angle = north ? 0 : Math.PI;
          x += d.w;
          if (home) {
            homes.push({ def: d.def, w: d.w / 8, d: d.d / 8, at, angle, variant: homes.length });
            names.push(token);
          } else civics.push({ def: token, on: { ...at, angle } });
        }
      };
      for (const s of streets) {
        row(s.north, z0 + s.z, true, s.from);
        row(s.south, z0 + s.z, false, s.from);
      }
      // A type wears any of its designs: try paints until each home is the one asked for.
      for (let round = 0; round < 40; round++) {
        g.standBuildings(homes);
        await g.waitFrames(3);
        const worn = new Map(g.getModels().map((m) => [m.id, m.hand]));
        const wrong = homes.filter((_, i) => worn.get(9_100_000 + i) !== names[i]);
        if (!wrong.length) break;
        for (const h of wrong) h.variant += 1;
      }
      const stood = g.showCivics(civics, c, 1);
      await g.waitFrames(3);
      const at = (def) => stood.find((s) => s.def === def)?.id;
      const shown = g.showUnits(
        Object.entries(units).flatMap(([def, kinds]) => kinds.map((kind) => ({ kind, base: at(def) }))),
      );
      g.showGroup('icons', false);
      await g.waitFrames(20);
      return { ...c, laid, missing, homes: homes.length, stood, units: shown.length };
    },
    { streets: TOWN, units: argv.includes('--plain') ? {} : UNITS },
  );
  console.log(
    `${mid.homes} homes and shops, ${mid.stood.length} war buildings, ${mid.units} units, on streets at ${mid.laid.join(', ')}` +
      (mid.missing.length ? `; no such building: ${mid.missing.join(', ')}` : ''),
  );
  if (argv.includes('--where'))
    for (const s of mid.stood) console.log(s.def, Math.round(s.x - mid.x), Math.round(s.z - mid.z));
  if (flag('wait')) await page.evaluate((n) => window.__game.advance(n), Number(flag('wait')));
  const atom = flag('atom');
  if (atom) console.log(await page.evaluate((a) => window.__game.showAtom(JSON.parse(a)), atom));
  for (const v of views.split(',').sort((a, b) => VIEWS[a].hour - VIEWS[b].hour)) {
    const o = VIEWS[v];
    await page.evaluate(
      async ({ o, mid, tilt }) => {
        const g = window.__game;
        g.setHour(o.hour);
        g.setCamera({ x: mid.x + o.x, z: mid.z + o.z, distance: o.distance, yaw: o.yaw, tilt });
        await g.waitFrames(30);
      },
      { o, mid, tilt: o.pitch - lean(o.distance) },
    );
    await page.screenshot({
      path: `${out}/${name}-${v}.png`,
      clip: { x: 0, y: Math.round(H * (o.top ?? 0.25)), width: W, height: H },
    });
  }
} finally {
  await browser.close();
  process.kill(-server.pid);
}

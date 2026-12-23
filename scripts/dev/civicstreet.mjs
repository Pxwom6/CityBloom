// Dev (new buildings): a town centre with the city's own buildings in it (services, schools, parks and sights, with
// their add-ons), among homes and shops on real streets, photographed through the game.
// Usage: node scripts/dev/civicstreet.mjs outDir [--dist dist-next] [--views street,above,night,…] [--port 4411]
//        [--size 1600x1000] [--name civic] [--town town.json] [--look x,z,yaw,pitch,distance,hour,top]
//        `--town` reads other streets: [{ z, north, south, from }], each side a row of buildings with a space between:
//        a home or shop and which of its paints ("C111:1"), a civic building with its add-ons ("police+patrolWing")
//        and how full it is ("landfill%0.75+garbageTruck"), or `_8` for 8 m left free. `{ land, streets }` shapes the ground first, on a map of its own: `land` is the map
//        editor's brushes, [{ brush, points: [[x, z], …], radius, strength, times }], from the first street's middle
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const out = argv[0];
if (!out || out.startsWith('--')) throw new Error('usage: node scripts/dev/civicstreet.mjs outDir');
const [W, H] = flag('size', '1600x1000').split('x').map(Number);
const PORT = Number(flag('port', '4411'));
const name = flag('name', 'civic');
mkdirSync(out, { recursive: true });

/** The streets, the nearest first: the taller things behind, homes with their backs to the services. */
const TOWN = [
  {
    z: 0,
    from: -136,
    north:
      'C123-4 C022-3 firestation+engineBay C111-2 library C013 police+patrolWing C101 plaza clocktower hotel C112-3 C113-2 C011-2',
    south:
      'R013-2 R003-3 R001-3 R012-2 _8 park_small _8 R023-2 R002-3 R013-3 R011-2 R021 R001 _24 R012 R003-2 R002-2 _24 park_small _8 R022-3 R012-3 R001-2 R013-4 R003-3 R011 R002',
  },
  {
    z: -64,
    from: -136,
    north:
      'R122-3 primary+classrooms R003-3 C021-2 hospital+ambulanceBay+ward R121-2 clinic+ambulanceBay+ward park_large R023-2 highschool+classrooms R101 R111-2',
    south:
      'R003-2 R013-4 R011 R002-2 R012-3 R003-3 R001-2 R013-3 R022-2 C002 R012-2 R023-3 R013-2 R001 R003-2 R002 R022-3 R013-4 R012-3 R011-2 R023-2 R003-3 C022 R001-3 R013-3 R021 R002-3 R012-2 R013-2 R022 R003-2',
  },
  {
    z: -148,
    from: -136,
    north: 'R123 university+lectureHall C103 wheel conservatory grandarch C123',
    south:
      'R113-2 R113-3 R112-2 R103 R103-3 C112-2 R113-4 R123-2 R102-2 C113-3 R112-3 R113-2 R113-4 R122-2 C121-2 R103-4 R123-3 R102-3 R113-3 R111-2 C122-3 R121',
  },
  {
    z: -232,
    from: -136,
    north: 'convention gardenexpo',
    south:
      'R013-2 R012 R011-2 R013-3 R021 R022-2 R013-4 R003-2 R003-3 R023-2 R001 R012-3 R022 R013-2 R002-2 R011 R023-3 R012-2 R013-4 R003-2 R021-2 R022-3 R013-3 R001-2 R002 R012-3 R003-3',
  },
];
const given = flag('town') ? JSON.parse(readFileSync(flag('town'), 'utf8')) : TOWN;
const streets = given.streets ?? given;
const land = given.land ?? [];

/**
 * Where the camera looks (from the first street's middle), from which side, how steeply, how far off, and when.
 * The window is half as tall again as the picture, which starts `top` of its own height down (a quarter: its middle).
 */
const VIEWS = {
  street: { x: 8, z: -22, yaw: 0.3, pitch: 0.27, distance: 186, top: 0.1, hour: 13 },
  left: { x: -56, z: -16, yaw: 0.3, pitch: 0.2, distance: 82, hour: 13 },
  right: { x: 50, z: -16, yaw: 0.34, pitch: 0.2, distance: 82, hour: 13 },
  second: { x: 0, z: -88, yaw: 0.34, pitch: 0.42, distance: 150, hour: 13 },
  third: { x: 0, z: -170, yaw: 0.34, pitch: 0.4, distance: 170, hour: 13 },
  fourth: { x: 0, z: -290, yaw: 0.34, pitch: 0.5, distance: 230, hour: 13 },
  above: { x: 0, z: -128, yaw: 0.4, pitch: 0.75, distance: 470, hour: 13 },
  far: { x: 0, z: -130, yaw: 0.45, pitch: 0.5, distance: 900, hour: 13 },
  night: { x: 8, z: -22, yaw: 0.3, pitch: 0.27, distance: 186, top: 0.1, hour: 21.5 },
  aboveNight: { x: 0, z: -128, yaw: 0.4, pitch: 0.75, distance: 470, hour: 21.5 },
};
const own = flag('look');
if (own) {
  const [x, z, yaw, pitch, distance, hour = 13, top = 0.25] = own.split(',').map(Number);
  VIEWS.look = { x, z, yaw, pitch, distance, hour, top };
}
const views = flag('views', own ? 'look' : 'street,above,night').split(',');
const lean = (d) => {
  const t = Math.min(1, Math.max(0, (d - 25) / (2600 - 25)));
  return 0.32 + (1 - 0.32) * t * t * (3 - 2 * t);
};

const server = spawn(
  'npx',
  [
    'vite',
    'preview',
    '--outDir',
    flag('dist', 'dist-next'),
    '--port',
    String(PORT),
    '--strictPort',
    '--host',
    '127.0.0.1',
  ],
  { stdio: 'ignore', detached: true },
);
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
  await page.addInitScript(() =>
    localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
  );
  const ready = () => page.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 });
  if (land.length) {
    // A river and a hill: drawn in the map editor, and a city founded on that map.
    await page.goto(`http://127.0.0.1:${PORT}/?editor=new&flat=1&seed=models&preset=lakes&name=Edge`);
    await ready();
    const refused = await page.evaluate(async (land) => {
      const g = window.__game;
      const z0 = (await g.getState()).highwayZ;
      const no = [];
      for (const b of land)
        for (let k = 0; k < (b.times ?? 1); k++) {
          const points = b.points.map(([x, z]) => ({ x: 260 + x, z: z0 + z }));
          const done = await g.dispatch({
            type: 'editMap',
            brush: b.brush,
            points,
            radius: b.radius,
            strength: b.strength ?? 1,
          });
          if (!done.ok) no.push(`${b.brush}: ${done.reason}`);
        }
      return no;
    }, land);
    if (refused.length) console.log(refused.join('; '));
    await page.getByTestId('editor-save').click();
    await page.waitForTimeout(1500);
    const id = await page.evaluate(
      () =>
        new Promise((done, fail) => {
          const open = indexedDB.open('citybloom');
          open.onerror = () => fail(open.error);
          open.onsuccess = () => {
            const all = open.result.transaction('maps').objectStore('maps').getAllKeys();
            all.onsuccess = () => done(all.result[0]);
            all.onerror = () => fail(all.error);
          };
        }),
    );
    await page.goto(`http://127.0.0.1:${PORT}/?new=1&map=${id}&name=Edge&sandbox=1&disasters=0`);
  } else await page.goto(`http://127.0.0.1:${PORT}/?paused=1&seed=models&preset=lakes`);
  await ready();
  await page.evaluate(() => window.__game.setSpeed(0));
  await page.waitForTimeout(2500); // the loading screen's fade
  await page.addStyleTag({ content: '#ui { display: none !important; }' });
  const mid = await page.evaluate(async (streets) => {
    const g = window.__game;
    const z0 = (await g.getState()).highwayZ;
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9_000_000 });
    const road = async (...points) =>
      (await g.dispatch({ type: 'buildRoad', road: 'street', points })).ok ? 1 : 0;
    const c = { x: 260, z: z0 };
    const [west, east] = [c.x - 152, c.x + 152];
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
    const homes = [];
    const civics = [];
    const missing = [];
    const names = [];
    const row = (text, z, north, from) => {
      let x = c.x + from;
      for (const token of text.split(' ').filter(Boolean)) {
        if (token.startsWith('_')) {
          x += Number(token.slice(1));
          continue;
        }
        const [id, k] = token.split(':');
        const [what, ...modules] = id.split('+');
        const [def, fill] = what.split('%');
        const d = designs.get(def);
        if (!d) {
          missing.push(def);
          continue;
        }
        const at = { x: x + d.w / 2, z: z + (north ? -1 : 1) * (width + d.d / 2) };
        const angle = north ? 0 : Math.PI;
        x += d.w;
        if (/^[A-Z]/.test(def)) {
          homes.push({ def: d.def, w: d.w / 8, d: d.d / 8, at, angle, variant: Number(k ?? homes.length) });
          names.push(def);
        } else
          civics.push({
            def,
            modules,
            fill: Number(fill ?? 0),
            variant: Number(k ?? 0),
            on: { ...at, angle },
          });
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
    g.showCivics(civics, c, 1);
    g.showGroup('icons', false);
    await g.waitFrames(20);
    return { ...c, laid, missing, homes: homes.length, civics: civics.length };
  }, streets);
  console.log(
    `${mid.homes} homes and shops, ${mid.civics} of the city's, on streets at ${mid.laid.join(', ')}` +
      (mid.missing.length ? `; no such building: ${mid.missing.join(', ')}` : ''),
  );
  for (const v of [...views].sort((a, b) => VIEWS[a].hour - VIEWS[b].hour)) {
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

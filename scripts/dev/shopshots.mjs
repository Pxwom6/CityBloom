// Dev (new buildings): the small shops' pictures, from two builds of the game: `dist-test` (the models as they
// are) and `dist-next` (`MODELS_NEXT=1`, the remodelled ones standing in, see kitshot.mjs).
//   shops-sheet.jpg         every shop, today's beside the new one, with a plain label
//   shops-street.jpg        a street of them among houses, by day
//   shops-street-night.jpg  another, after dark
// Usage: node scripts/dev/shopshots.mjs outDir [--old dist-test] [--new dist-next] [--only sheet,street,night]
//        (env PORT, 4340 unless told; the page is served to this machine alone)
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';

const argv = process.argv.slice(2);
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const out = argv[0];
if (!out || out.startsWith('--')) throw new Error('usage: node scripts/dev/shopshots.mjs outDir');
const dists = { old: flag('old', 'dist-test'), new: flag('new', 'dist-next') };
const only = flag('only', 'sheet,street,night').split(',');
const PORT = Number(process.env.PORT ?? 4340);
mkdirSync(out, { recursive: true });

/** Every shop: what it sells, and the idea of it in a few words. */
const SHOPS = {
  C001: ['Bakery', 'giant golden loaf'],
  'C001-2': ['Ice-cream kiosk', 'dropped ice cream'],
  C002: ['Launderette', 'washing on roof'],
  'C002-2': ['Paint shop', 'giant paint tin'],
  'C002-3': ['Bookshop', 'open book roof'],
  C003: ['Street market', 'three striped tents'],
  'C003-2': ['Fish shop', 'breaking wave roof'],
  'C003-3': ['Pet shop', 'cat-faced front'],
  C011: ['Barber', 'tall striped pole'],
  'C011-2': ['Corner café', 'steaming corner cup'],
  C012: ['Toy shop', 'stacked toy blocks'],
  'C012-2': ['Camera shop', 'one big lens'],
  'C012-3': ['Shoe shop', 'giant laced boot'],
  C013: ['Cinema', 'lit film canopy'],
  'C013-2': ['Fruit shop', 'apple on top (the sample)'],
  'C013-3': ['Record shop', 'giant black record'],
  C021: ['Gift shop', 'box with bow'],
  'C021-2': ['Jeweller', 'diamond in claws'],
  'C021-3': ['Hat shop', 'giant top hat'],
  C022: ['Piano shop', 'open grand piano'],
  'C022-2': ['Gallery', 'golden picture frame'],
  'C022-3': ['Chocolatier', 'chocolate bar roof'],
  C023: ['Food hall', 'great glass vault'],
  'C023-2': ['Tea house', 'tiered tea roofs'],
  'C023-3': ['Florist', 'glasshouse on top'],
};

/**
 * Two streets, one behind the other, both seen from the front: where each row starts (m from the middle), then
 * each design and which of its paints.
 */
const STREETS = {
  street: {
    file: 'shops-street.jpg',
    hour: 13,
    front: [
      -58,
      'C003:3 C002-3:1 C012-3:2 C001:3 R013-2:0 C011:1 C021-3:0 C003-2:2 C001-2:2 R013-2:2 C022-3:1 C003-3:1',
    ],
    behind: [
      -76,
      'R013-2:3 C012:3 C022:0 C013-2:1 R013-2:1 C021:1 C023-2:0 C002-2:1 C023-3:2 R013-2:0 C012-2:2 C013-3:3 C011-2:3 C022-2:3 R013-2:2 C002:1',
    ],
  },
  night: {
    file: 'shops-street-night.jpg',
    hour: 21.5,
    front: [
      -58,
      'C013:0 C021-2:1 C002:1 R013-2:3 C011-2:0 C023-3:2 C022:0 C002-3:1 R013-2:1 C022-2:3 C023:1',
    ],
    behind: [
      -76,
      'C001:3 R013-2:2 C003-2:1 C012:3 C021:2 R013-2:0 C013-3:1 C021-3:0 C022-3:2 C001-2:0 R013-2:1 C012-3:1 C003-3:2 C011:2 C013-2:0',
    ],
  },
};
const VIEW = { x: 0, z: -20, yaw: 0.3, pitch: 0.38, distance: 90, top: 0.15 };
/** How far behind the first street the second one runs, in metres. */
const BEHIND = 44;

/** The engine's own lean at a distance (cameraController.ts): the view's tilt is on top of it. */
const lean = (d) => {
  const t = Math.min(1, Math.max(0, (d - 25) / (2600 - 25)));
  return 0.32 + (1 - 0.32) * t * t * (3 - 2 * t);
};

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
/** A build, served to this machine alone. */
const serve = (dir, port) =>
  new Promise((ok) => {
    const root = resolve(dir);
    const server = createServer(async (req, res) => {
      const path = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
      const file = path === root || path.endsWith(sep) ? join(path, 'index.html') : path;
      const body = file.startsWith(root + sep) ? await readFile(file).catch(() => null) : null;
      res.writeHead(body ? 200 : 404, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
      res.end(body ?? '');
    });
    server.listen(port, '127.0.0.1', () => ok(server));
  });

/** In the page: which looks of a type wear each design, by trying them far apart; they stay found. */
const finder = () => {
  window.__wears = async (ids, far) => {
    const g = window.__game;
    const designs = new Map(g.getHandDesigns().map((d) => [d.id, d]));
    const wears = {};
    for (const [n, id] of ids.entries()) {
      const d = designs.get(id);
      const base = 100_000 + n * 100;
      g.standBuildings(
        Array.from({ length: 24 }, (_, k) => ({
          def: d.def,
          w: d.w / 8,
          d: d.d / 8,
          at: { x: far.x + k * 60, z: far.z + n * 24 },
          variant: k,
        })),
        base,
      );
      await g.waitFrames(2);
      const looks = g
        .getModels()
        .filter((m) => m.hand === id)
        .map((m) => m.id - 9_100_000 - base);
      wears[id] = { ...d, looks: looks.filter((k) => k >= 0 && k < 24).sort((a, b) => a - b) };
    }
    return wears;
  };
};

const browser = await chromium.launch({ args: ['--use-angle=metal'] });
const open = async (port, query, size, scale) => {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: scale });
  page.on('pageerror', (e) => console.log(String(e)));
  await page.addInitScript(() =>
    localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
  );
  await page.addInitScript(finder);
  await page.goto(`http://127.0.0.1:${port}/${query}`);
  await page.waitForFunction(() => window.__game?.ready, null, { timeout: 120_000 });
  await page.waitForTimeout(2500); // the loading screen's fade
  await page.addStyleTag({ content: '#ui { display: none !important; }' });
  return page;
};

/** One picture of each shop on its own, from its front corner, as this build has it. */
async function portraits(port) {
  const S = 300;
  const page = await open(
    port,
    '?editor=new&flat=1&seed=models&preset=lakes&name=Studio',
    { width: S, height: S * 2 },
    1.5,
  );
  const at = await page.evaluate(async (ids) => {
    const g = window.__game;
    const wears = await window.__wears(ids, { x: 300, z: 1300 });
    const at = {};
    g.standBuildings(
      ids.map((id, k) => {
        const { def, w, d, looks } = wears[id];
        at[id] = { x: 400 + (k % 10) * 90, z: 700 + Math.floor(k / 10) * 90, reach: Math.hypot(w, d) };
        return { def, w: w / 8, d: d / 8, at: at[id], variant: looks[(k * 2) % looks.length] };
      }),
    );
    g.setHour(13);
    await g.waitFrames(5);
    return at;
  }, Object.keys(SHOPS));
  const shots = {};
  for (const [id, p] of Object.entries(at)) {
    const distance = p.reach * 1.42 + 19.5;
    await page.evaluate(
      async ({ p, distance, tilt }) => {
        window.__game.setCamera({ x: p.x, z: p.z, distance, yaw: 0.6, tilt });
        await window.__game.waitFrames(5);
      },
      { p, distance, tilt: 0.42 - lean(distance) },
    );
    const shot = await page.screenshot({
      clip: { x: 0, y: S * 0.27, width: S, height: S },
      type: 'jpeg',
      quality: 92,
    });
    shots[id] = `data:image/jpeg;base64,${shot.toString('base64')}`;
  }
  await page.close();
  return shots;
}

async function sheet(shots) {
  const cells = Object.entries(SHOPS).map(
    ([id, [name, words]]) =>
      `<figure><div><img src="${shots.old[id]}"><img src="${shots.new[id]}"></div>
       <figcaption><b>${name}</b> ${words}<i>${id}</i></figcaption></figure>`,
  );
  const page = await browser.newPage({ viewport: { width: 2200, height: 1200 } });
  await page.setContent(
    `<style>
      body { margin: 0; padding: 28px 30px 30px; background: #f6f1e6; color: #2f3a45; font: 19px/1.3 system-ui; }
      h1 { margin: 0 0 18px; font-size: 32px; } h1 span { font-size: 21px; font-weight: 400; margin-left: 14px; }
      main { display: grid; grid-template-columns: repeat(5, 1fr); gap: 18px; }
      figure { margin: 0; background: #fff; border-radius: 14px; overflow: hidden; }
      figure div { display: grid; grid-template-columns: 1fr 1fr; gap: 3px; } img { width: 100%; display: block; }
      figcaption { padding: 7px 12px 9px; } figcaption i { float: right; font-style: normal; color: #6b7681; font-size: 16px; }
    </style>
    <h1>The small shops <span>today’s on the left, the new one on the right</span></h1>
    <main>${cells.join('')}</main>`,
    { waitUntil: 'load' },
  );
  await page.screenshot({ path: join(out, 'shops-sheet.jpg'), fullPage: true, type: 'jpeg', quality: 82 });
  await page.close();
}

async function street(port, o) {
  const [W, H] = [1440, 900];
  const page = await open(port, '?paused=1&seed=models&preset=lakes', { width: W, height: H * 1.5 }, 1.5);
  const mid = await page.evaluate(
    async ({ front, behind, BEHIND }) => {
      const g = window.__game;
      const z = (await g.getState()).highwayZ;
      await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
      const roads = [
        [24, 0, 440, 0],
        [104, 0, 104, -BEHIND],
        [104, -BEHIND, 440, -BEHIND],
      ];
      for (const [x0, z0, x1, z1] of roads) {
        const points = [
          { x: x0, z: z + z0 },
          { x: x1, z: z + z1 },
        ];
        await g.dispatch({ type: 'buildRoad', road: 'street', points });
      }
      await g.waitFrames(10);
      const rows = [front, behind].map(([from, list]) => [from, list.split(' ').map((x) => x.split(':'))]);
      const ids = [...new Set(rows.flatMap(([, list]) => list.map(([id]) => id)))];
      const wears = await window.__wears(ids, { x: 200, z: z + 900 });
      const items = [];
      rows.forEach(([from, list], row) => {
        let x = 260 + from;
        for (const [id, k] of list) {
          const { def, w, d, looks } = wears[id];
          items.push({
            def,
            w: w / 8,
            d: d / 8,
            at: { x: x + w / 2, z: z - row * BEHIND - 8.4 - d / 2 },
            angle: 0,
            variant: looks[Number(k) % looks.length],
          });
          x += w;
        }
      });
      g.standBuildings(items);
      await g.waitFrames(10);
      return { x: 260, z };
    },
    { ...o, BEHIND },
  );
  await page.evaluate(
    async ({ v, mid, tilt, hour }) => {
      const g = window.__game;
      g.setHour(hour);
      g.setCamera({ x: mid.x + v.x, z: mid.z + v.z, distance: v.distance, yaw: v.yaw, tilt });
      await g.waitFrames(20);
    },
    { v: VIEW, mid, tilt: VIEW.pitch - lean(VIEW.distance), hour: o.hour },
  );
  const clip = { x: 0, y: Math.round(H * VIEW.top), width: W, height: H };
  await page.screenshot({ path: join(out, o.file), clip, type: 'jpeg', quality: 86 });
  await page.close();
}

const servers = [];
try {
  const port = {};
  for (const [k, label] of ['old', 'new'].entries()) {
    port[label] = PORT + k;
    servers.push(await serve(dists[label], port[label]));
  }
  if (only.includes('sheet')) await sheet({ old: await portraits(port.old), new: await portraits(port.new) });
  for (const [name, o] of Object.entries(STREETS)) if (only.includes(name)) await street(port.new, o);
} finally {
  await browser.close();
  for (const s of servers) {
    s.close();
    s.closeAllConnections();
  }
}

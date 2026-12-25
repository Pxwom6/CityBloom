// Sheets of people out of the wardrobe (src/look), without a build of the game: everything on every shelf.
// Usage: node scripts/dev/looksheet.mjs <out> [--only hats,backs,suits,tops,legs,shoes,hair,faces,dice,skins,move] [--back] [--night]
import { mkdirSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const out = process.argv[2] ?? 'shots';
const flag = (n, d) =>
  process.argv.includes(`--${n}`) ? process.argv[process.argv.indexOf(`--${n}`) + 1] : d;
const on = (n) => process.argv.includes(`--${n}`);
mkdirSync(out, { recursive: true });
const bundle = async (entry, name) =>
  (
    await build({
      ...{
        entryPoints: [entry],
        bundle: true,
        write: false,
        format: 'iife',
        globalName: name,
        platform: 'browser',
      },
      define: { 'import.meta.env': '{}' },
    })
  ).outputFiles[0].text;
const page_ = await bundle('scripts/dev/looksheet.page.ts', 'page');
const shelf = await bundle('src/look/look.ts', 'look');
const names = await bundle('src/look/wardrobe.ts', 'things');
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('page error:', e.message));
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text()));
for (const content of [page_, shelf, names]) await page.addScriptTag({ content });
const back = on('back');
const SETS = {
  hats: ['HATS', 'hat', { back: 0 }, { only: 'head', turn: back ? 160 : 28 }, 9],
  hair: ['HAIRS', 'hair', { hat: 0, back: 0 }, { only: 'head', turn: back ? 150 : 28 }, 9],
  under: ['HAIRS', 'hair', { hat: 1, back: 0 }, { only: 'head', turn: back ? 150 : 28 }, 9],
  crowned: ['HAIRS', 'hair', { hat: 10, hatDye: 0, back: 0 }, { only: 'head', turn: back ? 150 : 28 }, 9],
  faces: ['FACES', 'face', { hat: 0 }, { only: 'head', turn: 22 }, 6],
  tops: ['TOPS', 'top', { hat: 0, back: 0 }, { turn: back ? 160 : 25 }, 9],
  legs: ['LEGS', 'legs', { hat: 0, back: 0 }, { turn: back ? 160 : 25 }, 7],
  shoes: ['SHOES', 'shoes', { hat: 0, back: 0 }, { turn: 40 }, 8],
  backs: ['BACKS', 'back', { hat: 0 }, { turn: back ? 25 : 155 }, 6],
  suits: ['SUITS', 'suit', { hat: 0, back: 0 }, { turn: Number(flag('turn', back ? 150 : 25)) }, 8],
};
const only = flag('only', '').split(',').filter(Boolean);
for (const [name, [list, slot, base, cell, cols]] of Object.entries(SETS)) {
  if (only.length && !only.includes(name)) continue;
  const url = await page.evaluate(
    ({ list, slot, base, cell, cols, o }) =>
      window.sheet(
        window.things[list].map(([id], i) => ({
          ...cell,
          name: id,
          look: { ...base, [slot]: i, ...(slot === 'hat' ? { hatDye: 0 } : {}) },
        })),
        cols,
        o,
      ),
    { list, slot, base, cell, cols, o: { night: on('night'), size: Number(flag('size', '200')) } },
  );
  writeFileSync(`${out}/${name}${back ? '-back' : ''}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
}
if (!only.length || only.includes('dice')) {
  const url = await page.evaluate(
    (o) => {
      let s = 7;
      const roll = () => (s = (s * 48271) % 2147483647) / 2147483647;
      const cells = [];
      let l = window.look.PLAIN;
      for (let i = 0; i < 32; i++) {
        l = window.look.surprise({ ...l, skin: Math.floor(roll() * 12) }, roll);
        const go = i % 4 === 3;
        cells.push({
          look: l,
          name: `${i}`,
          turn: i % 3 === 2 ? 150 : 25,
          stance: go ? { speed: 5, gone: 0.35 + i } : {},
        });
      }
      return window.sheet(cells, 8, o);
    },
    { night: on('night'), size: 200 },
  );
  writeFileSync(`${out}/dice.jpg`, Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();

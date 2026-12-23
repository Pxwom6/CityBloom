// Dev (new buildings): one sheet from the pictures of kitshot.mjs and kitstreet.mjs, the old models on the
// left and the new on the right. Usage: node scripts/dev/kitsheet.mjs picturesDir out.jpg [quality]
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';

const [dir, out, quality = '82'] = process.argv.slice(2);
if (!dir || !out) throw new Error('usage: node scripts/dev/kitsheet.mjs picturesDir out.jpg [quality]');
const ROWS = [
  ['R013-2', 'House'],
  ['C013-2', 'Shop'],
  ['R201-2', 'Tower of flats'],
  ['I101-2', 'Factory'],
];
const VIEWS = [
  ['street', 'from the street'],
  ['above', 'from above'],
  ['night', 'at night'],
];
const src = (name) => `data:image/png;base64,${readFileSync(`${dir}/${name}.png`).toString('base64')}`;
// Close in on the building: the pictures leave room round it.
const zoom = { street: [1.35, 50, 40], above: [1.5, 47, 64], night: [1.35, 50, 40] };
const cell = (id, view, label) => {
  const [k, x, y] =
    id === 'R201-2'
      ? { street: [1.25, 49, 24], above: [1.7, 49, 62], night: [1.25, 49, 24] }[view]
      : zoom[view];
  return `<div class="cell"><img src="${src(`${id}-${view}-${label}`)}" style="transform:scale(${k});transform-origin:${x}% ${y}%"></div>`;
};
const half = (label, make) => `<div class="half">${make(label)}</div>`;
const pair = (title, make, cls = '') =>
  `<h2>${title}</h2><div class="pair ${cls}">${half('old', make)}${half('new', make)}</div>`;
const html = `<!doctype html><meta charset="utf8"><style>
  body { margin: 0; padding: 26px 30px 30px; width: 1860px; box-sizing: border-box; background: #fbf7ee; color: #2f3a46;
    font: 600 20px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; }
  .heads, .pair { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; }
  .heads b { font-size: 40px; font-weight: 800; }
  .heads span { font-size: 20px; margin-left: 12px; opacity: 0.75; }
  h2 { font-size: 26px; font-weight: 800; margin: 18px 0 8px; }
  .half { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .wide .half { grid-template-columns: 1fr; }
  .cell { overflow: hidden; border-radius: 14px; aspect-ratio: 1; }
  .wide .cell { aspect-ratio: 1.6; }
  img { display: block; width: 100%; height: 100%; object-fit: cover; }
</style>
<div class="heads"><div><b>Old</b><span>from the street, from above, at night</span></div><div><b>New</b><span>same place, same light, same camera</span></div></div>
${ROWS.map(([id, name]) => pair(name, (l) => VIEWS.map(([v]) => cell(id, v, l)).join(''))).join('')}
${[
  ['street', 'All four in a real street'],
  ['above', 'The same street from above'],
  ['night', 'The same street at night'],
]
  .map(([v, title]) =>
    pair(title, (l) => `<div class="cell"><img src="${src(`street-${v}-${l}`)}"></div>`, 'wide'),
  )
  .join('')}`;
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1860, height: 1000 } });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: Number(quality) });
} finally {
  await browser.close();
}

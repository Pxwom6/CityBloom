// Dev (City Life): every sticker on one sheet, to look at together: as won, as its silver outline and at
// 64 px, page by page, and how much the drawings weigh.
// Usage: npx tsx scripts/dev/stickersheet.tsx out.png [--ids a,b] [--size 120] [--small]
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import type { VNode } from 'preact';
import { ALL_STICKERS, STICKER_PAGES } from '../../src/data/stickers';
import { ART, StickerArt } from '../../src/ui/stickerArt';

const args = process.argv.slice(2);
const opt = (name: string, d: string) =>
  args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1]! : d;
const out = args.find((a) => a.endsWith('.png')) ?? 'stickers.png';
const ids = opt('ids', '').split(',').filter(Boolean);
const size = Number(opt('size', '120'));
const small = args.includes('--small');

/** Preact's nodes as markup (the drawings are plain SVG elements). */
function html(v: unknown): string {
  if (v === null || v === undefined || v === false || v === true) return '';
  if (typeof v !== 'object') return String(v);
  if (Array.isArray(v)) return v.map(html).join('');
  const { type, props } = v as VNode<Record<string, unknown>>;
  const { children, dangerouslySetInnerHTML: raw, ...rest } = props as Record<string, unknown>;
  const attrs = Object.entries(rest)
    .filter(([, x]) => x !== undefined && x !== false)
    .map(([k, x]) => ` ${k}="${String(x)}"`)
    .join('');
  return `<${type as string}${attrs}>${raw ? (raw as { __html: string }).__html : html(children)}</${type as string}>`;
}

const cell = (s: (typeof ALL_STICKERS)[number]) => {
  const art = (state: 'won' | 'todo', px: number) =>
    `<div style="width:${px}px;height:${px}px">${html(StickerArt({ id: s.id, state, shiny: s.shiny }))}</div>`;
  const pics = small ? art('won', 64) : `${art('won', size)}${art('todo', 64)}${art('won', 40)}`;
  return `<figure><div class="row">${pics}</div><figcaption>${s.id}${s.riddle ? ' (secret)' : ''}</figcaption></figure>`;
};
const css = readFileSync('src/ui/styles/life/stickers.css', 'utf8');
const pages = STICKER_PAGES.map((p) => {
  const list = ALL_STICKERS.filter((s) => s.page === p.id && (!ids.length || ids.includes(s.id)));
  return list.length
    ? `<h2 style="color:${p.colour}">${p.name}</h2><section>${list.map(cell).join('')}</section>`
    : '';
});
const doc = `<style>${css}
body{margin:16px;background:#f6f0e2;font:12px system-ui}h2{margin:10px 0 2px;font-size:15px}
section{display:flex;flex-wrap:wrap;gap:12px}figure{margin:0}.row{display:flex;align-items:end;gap:6px}
figcaption{text-align:center;color:#555}</style>${pages.join('')}`;
const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: small ? 640 : 1500, height: 800 },
  deviceScaleFactor: 1,
});
await page.setContent(doc);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
const art = Object.values(ART).join('');
console.log(
  `${out}: ${ALL_STICKERS.length} stickers; the art is ${(art.length / 1024).toFixed(1)} KB (${(gzipSync(art).length / 1024).toFixed(1)} KB gzipped)`,
);
for (const s of ALL_STICKERS) if (!ART[s.id]) console.log(`no art: ${s.id}`);
for (const id of Object.keys(ART))
  if (!ALL_STICKERS.some((s) => s.id === id)) console.log(`no sticker: ${id}`);

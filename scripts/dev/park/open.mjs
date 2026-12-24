// Dev (theme park): a quiet field in the game with the park's things known to it, and a sheet made of pictures of them.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { serve } from './serve.mjs';

/** Opens the game in an empty, flat map without its interface; `close` puts everything away. */
export async function open({ port, width, height, scale = 2, phone = false }) {
  const { url, stop } = await serve(port);
  const browser = await chromium.launch({ args: ['--use-angle=metal'] });
  const close = async () => {
    await browser.close();
    stop();
  };
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: phone, isMobile: phone }); // prettier-ignore
    page.on('pageerror', (e) => console.log(`page: ${e}`));
    await page.addInitScript(() =>
      localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
    );
    await page.goto(`${url}/?editor=new&flat=1&seed=models&preset=lakes&name=Studio`);
    await page.waitForFunction(() => window.__game?.ready, null, { timeout: 240000 });
    await page.waitForTimeout(2500);
    await page.addStyleTag({ content: '#ui, .editor-label { display: none !important; }' });
    const all = await page.evaluate(async () => {
      window.__stage = await import('/scripts/dev/park/stage.ts');
      return window.__stage.rides();
    });
    await page.evaluate((s) => window.__game.setSpeed?.(s), 1);
    return { page, browser, all, close };
  } catch (e) {
    await close();
    throw e;
  }
}

/** Pictures side by side under a title: `[file, words]` each. */
export async function sheet(browser, path, { title, cols, pictures, wide = 1600, note = '' }) {
  const src = (f) => `data:image/png;base64,${readFileSync(f).toString('base64')}`;
  const html = `<!doctype html><meta charset="utf8"><style>
    body { margin: 0; padding: 24px; width: ${wide}px; box-sizing: border-box; background: #fbf7ee; color: #2f3a46;
      font: 700 19px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; }
    h1 { font-size: 34px; margin: 0 0 14px; }
    h2 { font-size: 18px; margin: -8px 0 14px; opacity: 0.75; }
    .grid { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 14px; }
    img { display: block; width: 100%; border-radius: 14px; }
    p { margin: 5px 4px 8px; }</style>
    <h1>${title}</h1>${note ? `<h2>${note}</h2>` : ''}<div class="grid">${pictures
      .map(([f, words]) => `<div><img src="${src(f)}"><p>${words || '&nbsp;'}</p></div>`)
      .join('')}</div>`;
  const p = await browser.newPage({ viewport: { width: wide, height: 200 } });
  await p.setContent(html, { waitUntil: 'load' });
  await p.screenshot({ path, fullPage: true, type: 'jpeg', quality: 84 });
  await p.close();
}

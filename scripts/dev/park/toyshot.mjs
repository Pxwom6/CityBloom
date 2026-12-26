// Dev (theme park): toys side by side without the game (scripts/dev/park/toys.ts), quickly.
// Usage: node scripts/dev/park/toyshot.mjs out.png '[{"what":["bed"],"far":6,"round":0.6,"up":0.4}]' [cols] [w] [h] (env PORT)
import { chromium } from '@playwright/test';
import { serve } from './serve.mjs';

const [out, list, cols = '4', w = '460', h = '400'] = process.argv.slice(2);
const { url, stop } = await serve(Number(process.env.PORT ?? 4278));
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
try {
  const shown = JSON.parse(list);
  const size = { width: cols * w, height: Math.ceil(shown.length / cols) * h };
  const page = await browser.newPage({ viewport: size });
  page.on('pageerror', (e) => console.log(`page: ${e}`));
  page.on('console', (m) => (m.type() === 'error' || m.text().startsWith('inside')) && console.log(m.text()));
  await page.goto(`${url}/scripts/dev/park/toys.html`);
  await page.waitForFunction(() => window.show, null, { timeout: 60_000 });
  // (Inside the haunted house, if what is asked for says when.)
  await page.evaluate(
    ([l, c, a, b]) => (l[0].t === undefined ? window.show(l, c, a, b) : window.inside(l, c, a, b)),
    [shown, +cols, +w, +h],
  );
  await page.screenshot({ path: out });
} finally {
  await browser.close();
  stop();
}

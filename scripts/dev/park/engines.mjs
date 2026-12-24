// The park section in Chromium and WebKit against Node, to the last bit.
import { build } from 'esbuild';
import { chromium, webkit } from '@playwright/test';
const root = process.cwd();
const r = await build({
  stdin: {
    contents: `import { runParkSection } from './tests/park/parkSection.ts'; globalThis.park = runParkSection;`,
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
});
const code = r.outputFiles[0].text;
(0, eval)(code);
const node = JSON.stringify(globalThis.park());
for (const [name, b] of [
  ['chromium', chromium],
  ['webkit', webkit],
]) {
  const browser = await b.launch();
  const page = await browser.newPage();
  await page.addScriptTag({ content: code });
  const { out, ms } = await page.evaluate(() => {
    const t = performance.now();
    const out = JSON.stringify(globalThis.park());
    return { out, ms: performance.now() - t };
  });
  console.log(name, out === node ? 'the same as Node' : 'DIFFERENT', ms.toFixed(0) + ' ms');
  await browser.close();
}

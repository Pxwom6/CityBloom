/**
 * Photographs rooms without the game around them, in a few seconds and without a build:
 *   node scripts/dev/roomshot.mjs <out.jpg> R001 C011-2 … [--hours 15,21] [--seeds 1,2] [--phone] [--across 2]
 *     [--season winter] [--weather rain] [--high 0.7] [--yaw 0.22] [--tilt 0.62] [--near 1] [--empty] [--dressed]
 *     [--tap | --tap=bell,till] [--after 1.2]
 * Several rooms, hours or households make one sheet, room by room; `--phone` is an iPhone held sideways. `--tap`:
 * everything has been tapped, or only the toys with those words in their names, `--after` so many seconds ago. A design with
 * no room of its own is shown as it is dressed; `--dressed` shows that for one that has. It prints what each is made of.
 *   node scripts/dev/roomshot.mjs <out.jpg> --furniture seats,in_bed,_mine [--across 6] [--apart 2.4x2.6]
 * shows furniture in rows: whole shelves, or pieces by name (`in_two_tug:who=goose`: made that way), and with `--tap`
 * in use, as above.
 */
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const root = resolve(import.meta.dirname, '../..');
const [out, ...rest] = process.argv.slice(2);
const opt = {};
const ids = [];
for (let i = 0; i < rest.length; i++) {
  if (!rest[i].startsWith('--')) ids.push(rest[i]);
  else if (rest[i].startsWith('--tap=')) opt.tap = rest[i].slice(6);
  else if (['--phone', '--empty', '--dressed', '--tap'].includes(rest[i])) opt[rest[i].slice(2)] = true;
  else opt[rest[i].slice(2)] = rest[++i];
}
if (!out || (!ids.length && !opt.furniture)) throw new Error('What of, and where to?');

const real = (f) => f.endsWith('.ts') && !/ \d+\.ts$/.test(f);
const inDir = (d) =>
  readdirSync(join(root, d))
    .filter(real)
    .map((f) => join(root, d, f));
const zones = readdirSync(join(root, 'src/models/recipes/inside')).filter((d) => !d.startsWith('.'));
const rooms = zones.flatMap((z) => inDir(`src/models/recipes/inside/${z}`));
const houses = [...inDir('src/models/recipes'), ...inDir('src/models/recipes/war')];
const all = (name, files) =>
  files.map((f, i) => `import * as ${name}${i} from ${JSON.stringify(f)};`).join('\n') +
  `\nglobalThis.${name.toUpperCase()} = [${files.map((_, i) => name + i).join(',')}];\n`;
const bundle = await build({
  stdin: {
    contents: `${all('rooms', rooms)}${all('houses', houses)}import ${JSON.stringify(join(root, 'scripts/dev/roomstage.ts'))};`,
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'iife',
  target: 'es2022',
});

const phone = !!opt.phone;
const [w, h] = opt.furniture ? [1600, 1000] : phone ? [874, 402] : [1200, 700];
const browser = await chromium.launch({
  args: process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1 });
page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 900)));
page.on('pageerror', (e) => console.log(e.stack));
await page.setContent(
  '<body style="margin:0"><canvas style="width:100vw;height:100vh;display:block"></canvas>',
);
await page.addScriptTag({ content: bundle.outputFiles[0].text });

const pics = [];
const list = (v, or) => (v ?? or).split(',');
if (opt.furniture) {
  const [ax, az] = (opt.apart ?? '2.4x2.6').split('x').map(Number);
  const names = await page.evaluate(
    ([want, across, apart, tilt, hour, tap, after]) => {
      const s = window.stage;
      const all = s.furniture();
      const ids = want.flatMap((w) => {
        const [id, ...o] = w.split(':');
        const made = Object.fromEntries(o.map((q) => q.split('=')));
        return all.filter((p) => p[0] === id || p[1] === id).map((p) => [p[0], made]);
      });
      s.sheet(ids, across, apart);
      s.when({ hour, season: 'summer', weather: 'clear' });
      s.view.setPose({ yaw: 0.15, tilt, near: 1.06 });
      s.draw(tap ? 4 : 40);
      if (tap) {
        s.view.room.toys.forEach((t, i) => {
          if (tap !== true && !tap.split(',').some((w) => t.name.includes(w))) return;
          s.view.press(i);
          s.view.toys[i].until = Infinity;
        });
        s.draw(Math.round(after * 60));
      }
      return ids.map(([id]) => id);
    },
    [
      list(opt.furniture),
      Number(opt.across ?? 6),
      [ax, az],
      Number(opt.tilt ?? 0.6),
      Number(opt.hours ?? 13),
      opt.tap ?? null,
      Number(opt.after ?? 1.2),
    ],
  );
  console.log(names.join(' '));
  pics.push(await page.screenshot({ type: 'png' }));
} else
  for (const id of ids)
    for (const seed of list(opt.seeds, '1'))
      for (const hour of list(opt.hours, '15')) {
        const when = {
          hour: Number(hour),
          season: opt.season ?? 'summer',
          weather: opt.weather ?? 'clear',
          ...(opt.high ? { high: Number(opt.high) } : {}),
        };
        const said = await page.evaluate(
          ([id, when, seed, o]) => {
            const s = window.stage;
            const made = s.open(id, when, seed, o);
            const pose = {};
            for (const k of ['yaw', 'tilt', 'near']) if (o[k]) pose[k] = Number(o[k]);
            s.view.setPose(pose);
            // (Everything in use: the toys on, and a second or so for doors to open.)
            if (o.tap) {
              s.draw(4);
              const of = o.tap === true ? [''] : o.tap.split(',');
              s.view.room.toys.forEach((t, i) => {
                if (
                  !of.some((w) => t.name.includes(w)) ||
                  (t.kind !== 'once' && s.view.toys[i].on && o.tap === true)
                )
                  return;
                s.view.press(i);
                s.view.toys[i].until = Infinity;
              });
            }
            return { ...made, ...s.draw(o.tap ? Math.round(Number(o.after ?? 1.2) * 60) : 8) };
          },
          [id, when, Number(seed), opt],
        );
        const { notes, own, room, size, toys, unreached, calls, people } = said;
        console.log(
          `${id}${own ? '' : ' (dressed)'} at ${hour}: ${room} triangles, ${calls} draw calls, ${size.join(' x ')} m, ${toys} toys; ${people.join(', ') || 'nobody in'}${notes.length ? `\n  ${notes.join('\n  ')}` : ''}${unreached.length ? `\n  can't be walked to: ${unreached.join(', ')}` : ''}`,
        );
        pics.push(await page.screenshot({ type: 'png' }));
      }

// One sheet of them all.
const across = Math.min(pics.length, opt.furniture ? 1 : Number(opt.across ?? (pics.length > 1 ? 2 : 1)));
const wide = Math.min(1600, across * w * (phone ? 2 : 1));
const sheet = await browser.newPage({ viewport: { width: wide, height: 400 } });
await sheet.setContent(
  `<body style="margin:0;background:#fff"><div style="display:grid;grid-template-columns:repeat(${across},1fr);gap:6px">${pics.map((p) => `<img style="width:100%;display:block" src="data:image/png;base64,${p.toString('base64')}">`).join('')}</div>`,
);
await sheet.waitForFunction(() => [...document.images].every((i) => i.complete));
await sheet
  .locator('div')
  .screenshot({ path: out, ...(out.endsWith('.jpg') ? { type: 'jpeg', quality: 87 } : {}) });
await browser.close();

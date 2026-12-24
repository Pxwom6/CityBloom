// Dev (theme park): what becomes of a line drawn with a finger: the line, and the gentle, the classic and the wild
// coaster the game makes of it. Usage: node scripts/dev/linesshot.mjs outDir [--port 4270] [--sheet sheet.jpg]
import { mkdirSync } from 'node:fs';
import { open, sheet } from './park/open.mjs';

const argv = process.argv.slice(2);
const flag = (name, d) => (argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : d);
const out = argv[0];
if (!out || out.startsWith('--')) throw new Error('usage: node scripts/dev/linesshot.mjs outDir');
mkdirSync(out, { recursive: true });
const [width, height] = [900, 560];

const { page, browser, all, close } = await open({ port: Number(flag('port', '4270')), width, height });
try {
  await page.evaluate(() => window.__game.setHour(13));
  const pictures = [];
  for (const { id, name, line } of await page.evaluate(() => window.__stage.lines())) {
    // Seen from above with the road at the bottom, as the thumb sees it.
    const at = line.map(([x, z]) => [450 - x * 3.7, 280 - z * 3.7]);
    const flat = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
    await flat.setContent(`<style>body{margin:0}</style><svg width="${width}" height="${height}" style="background:#8fc46f">
      <path d="M${at.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#fff" stroke-width="13"
        stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${at[0][0]}" cy="${at[0][1]}" r="26" fill="#f2b21d" stroke="#fff" stroke-width="7"/></svg>`);
    await flat.screenshot({ path: `${out}/${id}.png` });
    await flat.close();
    pictures.push([`${out}/${id}.png`, `${name}, by a finger`]);
    for (const mood of ['gentle', 'classic', 'wild']) {
      const r = all.find((q) => q.id === `line-${id}-${mood}`);
      if (!r) throw new Error(`no ${mood} ${id}`);
      await page.evaluate(
        async ({ r }) => {
          const g = window.__game;
          const st = window.__stage;
          st.clear();
          const [c] = g.showCivics([{ def: r.id }], { x: 1000, z: 900 }, 100);
          await st.board(r.id, c.x, c.z);
          const y = await st.ground(c.x, c.z);
          g.setCamera({ x: c.x, z: c.z, distance: 200, yaw: 0.4, tilt: 0 });
          await st.look({ eye: [c.x, y + 92, c.z + 98], at: [c.x, y + 4, c.z + 8], fov: 44 });
          await g.waitFrames(14);
        },
        { r },
      );
      await page.waitForTimeout(300);
      const file = `${out}/${id}-${mood}.png`;
      await page.screenshot({ path: file });
      const f = r.facts;
      pictures.push([file, `${mood[0].toUpperCase()}${mood.slice(1)}: ${f.score}, ${f.drop} m drop${f.over ? `, ${['', 'once', 'twice'][f.over] ?? `${f.over} times`} upside down` : ''}`]); // prettier-ignore
      console.log(`${r.id}: near ${r.near}, far ${r.far}, sky ${r.sky}; ${JSON.stringify(f)}`);
    }
  }
  const to = flag('sheet');
  if (to)
    await sheet(browser, to, { title: 'Draw a line, get a coaster', note: 'Each line as a finger drew it, and what the game makes of it in each mood. The dot is where it began: the station goes there.', cols: 4, pictures }); // prettier-ignore
} finally {
  await close();
}

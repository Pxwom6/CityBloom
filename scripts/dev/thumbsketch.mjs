// Dev (theme park): the three steps of laying out a coaster by thumb, sketched over the game's own picture at an
// iPhone's size held sideways. A sketch: the coaster, its numbers and what each trick would do are the real sums, the
// buttons are drawings. Usage: node scripts/dev/thumbsketch.mjs outDir [--port 4270] [--sheet sheet.jpg]
import { mkdirSync } from 'node:fs';
import { open, sheet } from './park/open.mjs';

const argv = process.argv.slice(2);
const flag = (name, d) => (argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : d);
const out = argv[0];
if (!out || out.startsWith('--')) throw new Error('usage: node scripts/dev/thumbsketch.mjs outDir');
mkdirSync(out, { recursive: true });
const [W, H] = [844, 390];
const { page, browser, close } = await open({ port: Number(flag('port', '4270')), width: W, height: H, scale: 3, phone: true }); // prettier-ignore

const CSS = `
  #sketch { position: fixed; inset: 0; z-index: 99; font-family: var(--font-display); color: var(--color-text); }
  #sketch svg.lines { position: absolute; inset: 0; width: 100%; height: 100%; }
  #sketch .say { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); padding: 9px 20px; border-radius: 99px;
    background: var(--color-surface-strong); box-shadow: var(--shadow-md); font-weight: 700; font-size: 17px; white-space: nowrap; }
  #sketch .row { position: absolute; bottom: 27px; left: 59px; display: flex; gap: 8px; }
  #sketch .row.up { flex-direction: column; }
  #sketch .pill { min-width: 92px; height: 48px; display: grid; place-items: center; border-radius: 99px; padding: 0 16px;
    background: var(--color-surface-strong); box-shadow: var(--shadow-md); font-weight: 700; font-size: 17px; }
  #sketch .pill.on { background: var(--color-accent-strong); color: #fff; }
  #sketch .card { position: absolute; top: 14px; right: 59px; width: 186px; padding: 12px 14px; border-radius: 18px;
    background: var(--color-surface-strong); box-shadow: var(--shadow-lg); }
  #sketch .card b { font-size: 18px; line-height: 1.15; display: block; }
  #sketch .score { font-size: 34px; font-weight: 800; line-height: 1; margin: 8px 0 2px; }
  #sketch .score small { font-size: 15px; font-weight: 700; color: var(--color-text-muted); }
  #sketch .facts { font: 560 14px/1.45 var(--font-family); color: var(--color-text-muted); }
  #sketch .go { margin-top: 10px; height: 48px; border-radius: 99px; background: #1d7541; color: #fff; display: grid;
    place-items: center; font-weight: 800; font-size: 17px; }
  #sketch .trick { width: 84px; height: 84px; border-radius: 18px; background: var(--color-surface-strong);
    box-shadow: var(--shadow-md); display: grid; place-items: center; align-content: center; gap: 1px; font-weight: 700; font-size: 14px; }
  #sketch .trick svg { width: 40px; height: 30px; fill: none; stroke: var(--color-accent-strong); stroke-width: 4;
    stroke-linecap: round; stroke-linejoin: round; }
  #sketch .trick i { font-style: normal; color: var(--color-text-muted); font-size: 14px; } #sketch .trick i.good { color: #1d7541; }
  #sketch .trick.no { opacity: 0.55; } #sketch .trick.no svg { stroke: #7b858f; } #sketch .trick.no i { color: var(--color-text-muted); }
  #sketch .arrows { position: absolute; right: 59px; bottom: 27px; display: grid; gap: 8px; }
  #sketch .arrows div { width: 60px; height: 56px; border-radius: 18px; background: var(--color-surface-strong); box-shadow: var(--shadow-md);
    display: grid; place-items: center; font-size: 26px; font-weight: 800; color: var(--color-accent-strong); }`;
const ART = {
  hill: 'M2 27C12 27 12 5 20 5S28 27 38 27',
  drop: 'M2 5C16 5 14 27 38 27',
  loop: 'M2 27H24A11 11 0 1 0 14 24C17 27 22 27 38 27',
  corkscrew: 'M2 16C6 2 12 2 14 16S22 30 26 16S34 2 38 16',
  brakes: 'M2 15H38M12 6V24M20 6V24M28 6V24',
  smooth: 'M2 18C12 12 28 24 38 18',
};
const finger = ([x, y]) =>
  `<circle cx="${x}" cy="${y}" r="30" fill="#fff" fill-opacity="0.35"/><circle cx="${x}" cy="${y}" r="21" fill="#fff" fill-opacity="0.75" stroke="#24303c" stroke-opacity="0.35" stroke-width="2"/>`; // prettier-ignore
const worth = (g) =>
  g === null ? 'no room' : Math.abs(g) < 0.05 ? 'the same' : `${g < 0 ? '−' : '+'}${Math.abs(g).toFixed(1)}`;
const path = (at) => `M${at.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}`;
const pills = (on) =>
  `<div class="row up">${['Gentle', 'Classic', 'Wild'].map((t) => `<div class="pill${t === on ? ' on' : ''}">${t}</div>`).join('')}</div>`; // prettier-ignore
const cardOf = (name, f, b) => `<div class="card"><b>${name}</b>
  <div class="score">${f.score.toFixed(1)} <small>${b.word}</small></div>
  <div class="facts">${f.drop} m drop · ${f.speed} km/h<br>${f.length} m long</div>
  <div class="go">Build $${b.price.toLocaleString('en-US')}</div></div>`;
const put = (html) =>
  page.evaluate(
    ({ html, CSS }) => {
      document.getElementById('sketch')?.remove();
      const el = document.createElement('div');
      el.id = 'sketch';
      el.innerHTML = `<style>${CSS}</style>${html}`;
      document.body.append(el);
    },
    { html, CSS },
  );
const spots = (c, at) => page.evaluate(({ c, at }) => window.__stage.onScreen(c.x, c.z, at), { c, at });

try {
  await page.evaluate(() => window.__game.setHour(13));
  const all = await page.evaluate(() => window.__stage.rides());
  const { line } = (await page.evaluate(() => window.__stage.lines())).find((l) => l.id === 'heart');
  const id = 'line-heart-classic';
  const f = all.find((r) => r.id === id).facts;
  const stand = (show) =>
    page.evaluate(
      async ({ id, show }) => {
        const g = window.__game;
        const st = window.__stage;
        await st.empty();
        if (show) {
          const [c] = g.showCivics([{ def: id }], { x: 1000, z: 900 }, 100);
          await st.board(id, c.x, c.z);
          window.__at = { x: c.x, z: c.z };
        }
        const { x, z } = (window.__at ??= { x: 1068, z: 968 });
        const y = await st.ground(x, z);
        g.setCamera({ x, z, distance: 200, yaw: 0, tilt: 0 });
        // (Between the words on the left and the card on the right, and clear of the line of words above.)
        await st.look({ eye: [x + 19, y + 174, z + 33], at: [x + 19, y, z - 6], fov: 45 });
        await g.waitFrames(16);
        return { x, z };
      },
      { id, show },
    );

  // 1. The line, nearly round again.
  let c = await stand(true);
  c = await stand(false);
  const drawn = await spots(c, line.slice(0, 73).map(([x, z]) => [x, 0, z])); // prettier-ignore
  await put(`<svg class="lines"><path d="${path(drawn)}" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" opacity="0.95"/>
      <circle cx="${drawn[0][0]}" cy="${drawn[0][1]}" r="25" fill="#f2b21d" stroke="#fff" stroke-width="6"/>${finger(drawn[72])}</svg>
    <div class="say">Draw a loop, and end where you began</div>${pills('Classic')}`);
  await page.screenshot({ path: `${out}/1-draw.png` });

  // 2. What it became, with a bead at each corner.
  await put('');
  c = await stand(true);
  const b = await page.evaluate((id) => window.__stage.bending(id, 0), id);
  const beads = await spots(c, b.corners.map(([x, , z]) => [x, 1, z])); // prettier-ignore
  const held = beads.reduce((a, p, i) => (p[0] < beads[a][0] ? i : a), 0);
  await put(`<svg class="lines">${beads.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="15" fill="${i === held ? '#2f86c9' : '#fff'}" stroke="${i === held ? '#fff' : '#2f86c9'}" stroke-width="5"/>`).join('')}${finger(beads[held])}</svg>
    <div class="say">Pull a dot to bend it</div>${pills('Classic')}${cardOf('The Hasty Heart', f, b)}`);
  await page.screenshot({ path: `${out}/2-bend.png` });

  // 3. Beside one run, with what can be put on it: the emptiest long one.
  await put('');
  const run = await page.evaluate(
    ({ id, runs }) => {
      const fits = runs.map((_, k) => window.__stage.bending(id, k).tricks.filter((t) => t.gain !== null && t.gain > 0).length); // prettier-ignore
      return fits.indexOf(Math.max(...fits));
    },
    { id, runs: b.runs },
  );
  const { tricks } = await page.evaluate(({ id, run }) => window.__stage.bending(id, run), { id, run });
  const [p, q] = [b.corners[run], b.corners[(run + 1) % b.corners.length]];
  await page.evaluate(
    async ({ c, p, q }) => {
      const st = window.__stage;
      const y = await st.ground(c.x, c.z);
      // (The site stands turned half round.)
      const [a, d] = [p, q].map(([x, , z]) => [c.x - x, c.z - z]);
      const mid = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2];
      const l = Math.hypot(d[0] - a[0], d[1] - a[1]);
      let out = [-(d[1] - a[1]) / l, (d[0] - a[0]) / l];
      if (out[0] * (mid[0] - c.x) + out[1] * (mid[1] - c.z) < 0) out = out.map((v) => -v);
      const far = Math.max(44, l * 0.72);
      await st.look({
        eye: [mid[0] + out[0] * far, y + 15, mid[1] + out[1] * far],
        at: [mid[0], y + 3, mid[1]],
        fov: 45,
      });
      await window.__game.waitFrames(16);
    },
    { c, p, q },
  );
  await put(`<div class="say">Tap one to put it here</div>
    <div class="row">${tricks.map((t) => `<div class="trick${t.gain === null ? ' no' : ''}"><svg viewBox="0 0 40 32"><path d="${ART[t.trick]}"/></svg>${t.trick[0].toUpperCase()}${t.trick.slice(1)}<i${t.gain > 0.05 ? ' class="good"' : ''}>${worth(t.gain)}</i></div>`).join('')}</div>
    <div class="arrows"><div>▲</div><div>▼</div></div>`);
  await page.screenshot({ path: `${out}/3-tricks.png` });
  console.log(JSON.stringify({ run, tricks, price: b.price, f }));
  const to = flag('sheet');
  if (to)
    await sheet(browser, to, {
      title: 'Laying out a coaster with a thumb: a sketch',
      note: 'An iPhone held sideways. The coaster and its numbers are worked out by the game’s own sums; the buttons are drawings, nothing here can be pressed yet.',
      cols: 3,
      pictures: [
        [`${out}/1-draw.png`, '1. Draw a line, round and back'],
        [`${out}/2-bend.png`, '2. It is a coaster. Pull it into shape'],
        [`${out}/3-tricks.png`, '3. Tap a stretch, tap a trick'],
      ],
    });
} finally {
  await close();
}

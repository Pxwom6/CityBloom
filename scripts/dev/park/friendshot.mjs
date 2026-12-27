// Dev (theme park): friends on one ride, in a grown town: what each of them sees, and what somebody on the map sees.
// Usage: VITE_RELAY_URL=ws://127.0.0.1:8875 npx vite build --mode test --outDir dist-k7rel
//   node scripts/dev/park/friendshot.mjs <out> [--n 4] [--held side|up|laptop] [--hour 13] [--ride wheel|tower|ship|carousel|teacups|haunted|slide|dodgems] [--coaster dipper] [--at 0.12,0.36,…]
//   [--late 5] (nobody waits: the others get on so many seconds into the round, a picture of it every quarter second)
//   [--hats] (Ada in the widest hat there is) [--one] (only Ada has her hands up) [--rock] (pressing whenever the button says so) [--kiss] (two on the carousel) [--spin] (all of them on the teacups) [--street --stand 4,2 --turn 0.3] (the last of them down in the street, so far back and aside of the station) [--near 45,0.6,0.2] (or on the map, so far off and from there) (env PORT 4276, DIST dist-k7rel, RELAY 8875). The last of them stays up over the map; the one before says yes from its card.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { clickMain } from '../menu.mjs';

const args = process.argv.slice(2);
const out = args[0];
const opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const N = Number(opt('n', '4'));
const ride = opt('ride', 'coaster');
const held = opt('held', 'side');
const PORT = Number(process.env.PORT ?? 4276);
const RELAY = Number(process.env.RELAY ?? 8875);
const phone = held !== 'laptop';
const [width, height] = { side: [844, 390], up: [390, 844], laptop: [1280, 800] }[held];
const insets = { side: { left: 47, right: 47, bottom: 21, top: 0 }, up: { left: 0, right: 0, bottom: 34, top: 47 } }[held]; // prettier-ignore
mkdirSync(out, { recursive: true });
const kids = [
  ['npx', ['vite', 'preview', '--outDir', process.env.DIST ?? 'dist-k7rel', '--host', '127.0.0.1', '--port', `${PORT}`, '--strictPort']], // prettier-ignore
  ['npx', ['tsx', 'relay/local.ts', `${RELAY}`]],
].map(([cmd, a]) => spawn(cmd, a, { stdio: 'ignore', detached: true }));
const up = async (url) => {
  for (let k = 0; k < 200; k++) {
    if (await fetch(url).catch(() => null)) return;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`${url} never came up`);
};
// (The widest brim there is, for whoever sits beside her.)
const STRAW = [3, 1, 2, 0, 5, 0, 0, 0, 17, 0, 9, 0, 0, 1, 0, 0, 0];
const PEOPLE = [
  ['Ada', 0, args.includes('--hats') ? STRAW : null],
  ['Sam', 3, [4, 5, 7, 2, 7, 0, 0, 0, 17, 0, 9, 0, 0, 1, 0, 4, 0]],
  ['Mia', 2, [8, 8, 0, 1, 0, 0, 12, 0, 17, 5, 17, 5, 0, 3, 0, 0, 0]],
  ['Kit', 1, [2, 4, 13, 0, 0, 0, 10, 19, 3, 6, 9, 1, 0, 7, 0, 0, 0]],
  ['Bo', 4, null],
  ['Zoe', 5, null],
];
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
async function player([name, color]) {
  const size = { viewport: { width, height }, screen: { width, height } };
  const ctx = await browser.newContext(
    phone ? { ...size, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : size,
  );
  await ctx.addInitScript(
    ([n, c, s]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      localStorage.setItem('citybloom.settings', JSON.stringify(s));
    },
    [
      ...[name, color],
      {
        ...{ tips: false, graphicsChecked: true, crashReports: false, reportsNotice: true, streetCard: true },
        ...{ roomIntro: true, quality: phone ? 'phone' : 'high' },
      },
    ],
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`${name}: page error:`, String(e.stack ?? e).slice(0, 500)));
  page.on('console', (m) => m.type() === 'error' && console.log(`${name}:`, m.text()));
  if (insets) await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets });
  return page;
}
const park = (p) => p.evaluate(() => window.__game.getPark());
const seat = async (p) => (await park(p)).seat;
const until = async (p, fn, what, ms = 90_000) => {
  for (const end = Date.now() + ms; !(await fn(await park(p))); await p.waitForTimeout(80))
    if (Date.now() > end) throw new Error(`waited for ${what}: ${JSON.stringify(await seat(p))}`);
};
const press = (p, id) => (phone ? p.getByTestId(id).tap() : p.getByTestId(id).click());
const playing = (p) =>
  p.waitForFunction(() => window.__game?.getNet?.()?.state === 'playing', null, { timeout: 180_000 });
let n = 0;
const shot = async (p, name) => {
  await p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${held}-${name}.png` });
  const s = await seat(p);
  console.log(name, s && JSON.stringify({ phase: s.phase, t: +s.t.toFixed(2), seat: s.seat, mates: s.mates, in: s.leavesIn, off: +((s.now - s.left) / 1000 - s.t).toFixed(3) })); // prettier-ignore
};
try {
  await up(`http://127.0.0.1:${PORT}/`);
  await up(`http://127.0.0.1:${RELAY}/health`);
  const ada = await player(PEOPLE[0]);
  await ada.goto(`http://127.0.0.1:${PORT}/`);
  await clickMain(ada, 'main-load', { tap: phone, timeout: 120_000 });
  await Promise.all([ada.waitForURL(/\?load=/), ada.getByTestId('import-file').setInputFiles(opt('save', 'Saves/Town20k.citybloom'))]); // prettier-ignore
  await ada.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, { timeout: 180_000 }); // prettier-ignore
  // A park with the coaster in it, put there from the row.
  await ada.evaluate(() => window.__game.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 2_000_000 }));
  await press(ada, phone ? 'tool-build' : 'tool-parks');
  await press(ada, 'tool-park');
  if (phone) {
    await until(ada, (p) => p.tool?.gate, 'a place for the gate');
    await press(ada, 'park-gate');
  } else {
    await ada.waitForTimeout(1500);
    search: for (let y = 240; y < 620; y += 26)
      for (let x = 280; x < 1100; x += 60) {
        await ada.mouse.move(x, y);
        await ada.waitForTimeout(110);
        const g = (await park(ada)).tool?.gate;
        if (g?.ok && g.squares >= 30) break search;
      }
    await ada.mouse.down().then(() => ada.mouse.up());
  }
  await until(ada, (p) => p.things.length === 1, 'the gate');
  await press(ada, ride === 'coaster' ? 'park-tab-coasters' : 'park-tab-rides');
  await press(ada, `park-${ride === 'coaster' ? opt('coaster', 'dipper') : ride}`);
  const more = ada.getByTestId('tool-question-yes');
  await until(ada, async (p) => p.tool?.said || (await more.isVisible()), 'room for it');
  if (await more.isVisible()) await press(ada, 'tool-question-yes');
  await until(ada, (p) => p.tool?.said?.ok, 'room for it');
  await ada.waitForTimeout(450);
  await press(ada, 'park-build');
  await until(ada, (p) => p.things.length === 2, 'the coaster');
  await press(ada, 'tool-select');
  const { id } = (await park(ada)).things.find((t) => t.kind === ride);
  await until(ada, (p) => !p.drawn.waiting, 'the park to be drawn');
  await ada.evaluate(
    async (h) => {
      const g = window.__game;
      const now = ((await g.getState()).tick + 7 * 60) % 1440;
      await g.advance((h * 60 - now + 1440) % 1440 || 1);
    },
    Number(opt('hour', '13')),
  );
  await press(ada, 'menu-button').catch(() => ada.keyboard.press('Escape'));
  await press(ada, 'pause-invite');
  await playing(ada);
  const { code } = await ada.evaluate(() => window.__game.getNet());
  const all = [ada];
  for (const who of PEOPLE.slice(1, N)) {
    const p = await player(who);
    all.push(p);
    await p.goto(`http://127.0.0.1:${PORT}/?join=${code}`);
    await playing(p);
    await until(p, (o) => !o.drawn.waiting, 'the park to be drawn');
  }
  for (const [k, p] of all.entries()) {
    for (let j = 0; j < 3 && (await p.evaluate(() => window.__game.getShell().screens.length)); j++)
      await p.keyboard.press('Escape');
    if (PEOPLE[k][2]) await p.evaluate((l) => window.__game.street.look(l), PEOPLE[k][2]);
  }
  const map = N > 2 ? all.at(-1) : null;
  const riders = map ? all.slice(0, -1) : all;
  if (map) {
    const { mid } = await park(map);
    await map.evaluate((m) => window.__game.setCamera({ x: m.x, z: m.z, distance: 210, yaw: m.yaw, tilt: 0.35 }), mid); // prettier-ignore
  }
  const others = riders.slice(1);
  // Close by the friends' train, as somebody looks at it from the map: a little behind it by the time it is drawn.
  const beside = async (yaw, name) => {
    const { train: a } = await park(map);
    if (!a) return console.log(name, 'no train to see');
    // (High up as it is, it is in the middle when the ground behind it is looked at.)
    const at = { x: a.x + Math.sin(yaw) * -a.y * 1.2, z: a.z + Math.cos(yaw) * -a.y * 1.2 };
    await map.evaluate(({ x, z, yaw }) => window.__game.setCamera({ x, z, distance: 85, yaw, tilt: 0.2 }), { ...at, yaw }); // prettier-ignore
    await shot(map, name);
  };
  await ada.evaluate((id) => window.__game.pickPark(id), id);
  await press(ada, 'park-ride');
  await others[0].getByTestId('mates-ride-go').waitFor({ timeout: 30_000 });
  await shot(others[0], 'card');
  if (map) await shot(map, 'map-card');
  await shot(ada, 'waits');
  if (args.includes('--late')) {
    await press(ada, 'seat-go');
    await until(ada, (o) => o.seat.t >= Number(opt('late', '5')), 'the ride to be on its way');
    await press(others[0], 'mates-ride-go');
    await until(ada, (o) => o.seat.mates.length, 'whoever comes late');
    for (let k = 0; k < 14; k++) {
      await Promise.all(
        [ada, ...(map ? [map] : [])].map((p) => shot(p, `late-${k}-${p === map ? 'map' : 'Ada'}`)),
      );
      await ada.waitForTimeout(120);
    }
    throw new Error('that was all of it');
  }
  // (All at once: the train stands there for a few seconds only.)
  await Promise.all(others.map((p) => p.getByTestId('mates-ride-go').waitFor().then(() => press(p, 'mates-ride-go')))); // prettier-ignore
  for (const p of riders)
    await until(p, (o) => o.seat?.mates.length === riders.length - 1, 'all of them in it');
  await ada.waitForTimeout(400);
  await Promise.all(riders.map((p, k) => shot(p, `station-${PEOPLE[k][0]}`)));
  for (const p of riders) await until(p, (o) => o.seat?.phase === 'on', 'the train to go');
  const { seconds } = await seat(ada);
  if (args.includes('--one'))
    // (Only the first of them has their hands up: whoever holds on gets the hen.)
    await press(riders[0], 'seat-hands');
  else if (args.includes('--rock'))
    for (const p of riders)
      await p.evaluate(() => setInterval(() => document.querySelector('[data-testid=seat-hands][data-now]')?.click(), 60)); // prettier-ignore
  else if (args.includes('--spin'))
    // (On the teacups: hands on the wheel, all of them, whenever it is there.)
    for (const p of riders)
      await p.evaluate(() => setInterval(async () => { const b = document.querySelector('[data-testid=seat-hands][aria-pressed=false]'); if (b && (await window.__game.getPark()).seat?.t > 4) b.click(); }, 400)); // prettier-ignore
  else if (args.includes('--kiss')) await ada.waitForTimeout(10);
  else if (ride === 'dodgems')
    // (Each of them after whoever has the most hats near them, by the arrow keys.)
    for (const p of riders)
      await p.evaluate(() => {
        let held = [];
        const key = (type, code) =>
          document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
        setInterval(async () => {
          const s = (await window.__game.getPark()).seat;
          let want = [];
          if (s?.phase === 'on' && s.floor && s.t > 2 && s.t < 78) {
            const me = s.floor.cars[s.seat];
            const [o] = s.floor.cars
              .map((c, i) => ({ c, i, far: Math.hypot(c.x - me.x, c.z - me.z) - c.hats.length }))
              .filter((q) => q.i !== s.seat && q.c.hats.length)
              .sort((a, b) => a.far - b.far);
            const a = Math.atan2(o.c.z - me.z, o.c.x - me.x) - s.floor.yaw;
            const [x, y] = [Math.sin(a), Math.cos(a)];
            want = [x > 0.38 && 'ArrowRight', x < -0.38 && 'ArrowLeft', y > 0.38 && 'ArrowUp', y < -0.38 && 'ArrowDown'].filter(Boolean); // prettier-ignore
          }
          for (const k of held) if (!want.includes(k)) key('keyup', k);
          for (const k of want) if (!held.includes(k)) key('keydown', k);
          held = want;
        }, 130);
      });
  else if (ride === 'carousel')
    // (Everybody's carrot out for two seconds, and back; by turns, so that some go for each other and some don't.)
    for (const [k, p] of riders.entries())
      await p.evaluate((k) => setTimeout(() => setInterval(() => { const b = document.querySelector('[data-testid=seat-hands]'); if (!b) return; if (b.ariaPressed !== 'true') b.click(); setTimeout(() => b.ariaPressed === 'true' && b.click(), 2100); }, 3700 + k * 500), k * 700), k); // prettier-ignore
  else await Promise.all(riders.map((p) => press(p, 'seat-hands')));
  if (args.includes('--kiss')) {
    // (On the carousel, with everybody's carrot out at once.)
    await until(ada, (o) => o.seat.t >= 9, 'it to go');
    await Promise.all(riders.map((p) => p.evaluate(() => { const b = document.querySelector('[data-testid=seat-hands]'); if (b.ariaPressed !== 'true') b.click(); }))); // prettier-ignore
    await ada.getByText('Mwah!').waitFor();
    await Promise.all(riders.map((p, i) => shot(p, `kiss-${PEOPLE[i][0]}`)));
  }
  if (args.includes('--street')) {
    // (The last of them watches it from the pavement beside the way in.)
    const st = (await park(map)).stations[0];
    await press(map, 'mates-ride-no');
    const [back, aside] = opt('stand', '0,0').split(',').map(Number);
    const at = { x: st.x - Math.cos(st.heading) * back - Math.sin(st.heading) * aside, z: st.z - Math.sin(st.heading) * back + Math.cos(st.heading) * aside, heading: st.heading + Number(opt('turn', '0')) }; // prettier-ignore
    await map.evaluate(({ x, z }) => void window.__game.street.goDown({ x, z }), at);
    await map.waitForFunction(() => window.__game.street.now()?.phase === 'on', null, { timeout: 60_000 });
    await map.evaluate(({ x, z, heading }) => window.__game.street.put(x, z, heading), at);
  }
  if (args.includes('--near')) {
    // (Or from the map, as near as that.)
    const [distance, yaw, tilt] = opt('near').split(',').map(Number);
    await press(map, 'mates-ride-no');
    const { x, z } = (await park(map)).stations[0];
    await map.evaluate((c) => window.__game.setCamera(c), { x, z, distance, yaw, tilt });
  }
  for (const k of opt('at', '0.1,0.3,0.4,0.55,0.7').split(',').map(Number)) {
    await until(ada, (o) => o.seat.t >= k * seconds, `${k} of the round`);
    await Promise.all([...riders, ...(map ? [map] : [])].map((p, i) => shot(p, `at-${Math.round(k * 100)}-${p === map ? 'map' : PEOPLE[i][0]}`))); // prettier-ignore
  }
  if (map && !args.includes('--street') && !args.includes('--near')) {
    for (const [i, yaw] of [0.6, 2.4, 4.2].entries()) await beside(yaw, `train-${i}`);
    await press(map, 'mates-ride-no');
    await beside(1.5, 'train-3');
    // Down in the street, beside the station: the card there, and the train as it comes by.
    const st = (await park(map)).stations[0];
    await map.evaluate(({ x, z }) => void window.__game.street.goDown({ x, z }), st);
    await map.waitForFunction(() => window.__game.street.now()?.phase === 'on', null, { timeout: 60_000 });
    await map.evaluate(({ x, z, heading }) => window.__game.street.put(x, z, heading), st);
    await map.waitForTimeout(900);
    await shot(map, 'street');
  }
  for (const p of riders) await until(p, (o) => o.seat?.phase === 'home', 'the ride to end');
  await ada.waitForTimeout(900);
  for (const [k, p] of riders.entries()) await shot(p, `home-${PEOPLE[k][0]}`);
  await press(others[0], 'seat-again');
  await ada.waitForTimeout(700);
  await shot(ada, 'wants-again');
  await shot(others[0], 'waits-again');
} catch (e) {
  console.log('failed:', String(e).slice(0, 700));
  for (const [i, c] of browser.contexts().entries())
    for (const p of c.pages()) await p.screenshot({ path: `${out}/failed-${i}.png` }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
  for (const k of kids)
    try {
      process.kill(-k.pid);
    } catch {
      /* gone */
    }
}

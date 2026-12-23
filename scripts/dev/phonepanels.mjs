// Every panel on a phone (M49): opens each of the game's panels, sheets, menus and screens in turn in
// a phone's emulation, upright and sideways, and saves a picture of each, plus contact sheets
// (`sheet-<orient>-<n>.png`) for one-look review. Each picture is also checked for controls a finger
// can't use (under 44 px, or off the screen), and for buttons and cards lying under something else
// (`covered.mjs`): those are printed. The `+` scenes are what can be up at once: a raid, a battle or a bomb
// with a sheet, a data map, a tool's options or a lesson.
// `--device owner` is an iPhone with a Dynamic Island and its safe areas (402 by 874, the whole screen).
// Usage: npm run build:test && node scripts/dev/phonepanels.mjs <outDir> [--device iphone|se|pixel|owner]
//   [--orient portrait,landscape] [--only name,…] [--gpu]
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright';
import { covered } from './covered.mjs';
import { clickMain } from './menu.mjs';

const out = process.argv[2] ?? 'phone-panels';
const arg = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const device =
  { iphone: 'iPhone 13', se: 'iPhone SE (3rd gen)', pixel: 'Pixel 7' }[arg('device', 'iphone')] ??
  arg('device', 'iphone');
const owner = device === 'owner';
/** The owner's phone (December 2026), as in e2e/phone.ts. */
const OWNER = {
  portrait: { viewport: { width: 402, height: 874 }, insets: { left: 0, right: 0, bottom: 34, top: 62 } },
  landscape: { viewport: { width: 874, height: 402 }, insets: { left: 62, right: 62, bottom: 20, top: 0 } },
};
const orients = arg('orient', 'portrait,landscape').split(',');
const only = arg('only', '').split(',').filter(Boolean);
const PORT = Number(process.env.PORT || 4196);
mkdirSync(out, { recursive: true });

const server = spawn(
  'npx',
  ['vite', 'preview', '--outDir', process.env.DIST || 'dist-test', '--port', String(PORT), '--strictPort'],
  { stdio: 'ignore', detached: true },
);
process.on('exit', () => {
  try {
    process.kill(-server.pid);
  } catch {
    /* gone */
  }
});
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(`http://localhost:${PORT}/`)).ok) break;
  } catch {
    /* not yet */
  }
  await new Promise((r) => setTimeout(r, 250));
}
const base = `http://localhost:${PORT}/`;

const SETTINGS = {
  tips: false,
  graphicsChecked: true,
  reportsNotice: true,
  quality: 'phone',
  shadows: false,
  drawDistance: 'near',
};

async function open(page, url, mode = 'play') {
  await page.goto(base + url);
  await page.waitForFunction((m) => window.__game?.ready && window.__game.getShell().mode === m, mode, {
    timeout: 180_000,
  });
  await page.evaluate(() => window.__game.waitFrames(3));
}

const tap = (page, id) => page.getByTestId(id).tap({ timeout: 15_000 });
const panel = (page, name) => page.evaluate((n) => window.__game.openPanel(n), name);

/** Tap the first of a kind of thing near the middle of the screen (for its inspector). */
async function tapThing(page, kind) {
  const at = await page.evaluate(async (kind) => {
    const g = window.__game;
    const list = kind === 'civic' ? await g.getCivics() : await g.getBuildings();
    for (const b of list) {
      const s = g.worldToScreen(b.x, b.z);
      const el = document.elementFromPoint(s.x, s.y);
      if (el?.tagName === 'CANVAS' && s.y > innerHeight * 0.2 && s.y < innerHeight * 0.6) return s;
    }
    return null;
  }, kind);
  if (at) await page.touchscreen.tap(at.x, at.y);
}

const cheat = (page, cmd) =>
  page.evaluate((cmd) => window.__game.dispatch({ type: 'cheat', ...cmd }).then(() => {}), cmd);
const advance = (page, ticks) => page.evaluate((n) => window.__game.advance(n), ticks);
/** Hold the Line with trouble on: the clock stopped, a raid, a battle or a bomb. */
async function trouble(page, kind) {
  await tap(page, 'speed-0');
  if (kind === 'bomb') await cheat(page, { cheat: 'bombIn', hours: 20 });
  else await cheat(page, { cheat: 'raidIn', hours: kind === 'raid' ? 3 : 0 });
  for (let i = 0; i < 12 && !(await page.getByTestId('raid-chip').count()); i++) await advance(page, 15);
}
async function dataMap(page, map) {
  await tap(page, 'tool-maps');
  await tap(page, `map-${map}`);
}
/** A lesson's card, up long enough to take taps. */
async function lesson(page, step) {
  await page.evaluate((s) => window.__game.showTutorialStep(s), step);
  await page.waitForTimeout(1000);
}
const war = (name, kind, then = async () => {}) => [
  name,
  '?scenario=holdline',
  'play',
  async (p) => {
    await trouble(p, kind);
    await then(p);
  },
];
const town = (name, act) => [name, 'town', 'play', act];

/** Each scene: where it starts (a URL), and how to open it. */
const SCENES = [
  ['menu', '', 'menu', async () => {}],
  ['new-city', '', 'menu', (p) => clickMain(p, 'main-new', { tap: true })],
  ['friends', '', 'menu', (p) => clickMain(p, 'main-friends', { tap: true })],
  ['learn', '', 'menu', (p) => clickMain(p, 'main-learn', { tap: true })],
  ['scenarios', '', 'menu', (p) => clickMain(p, 'main-scenarios', { tap: true })],
  ['load', '', 'menu', (p) => clickMain(p, 'main-load', { tap: true })],
  ['settings-menu', '', 'menu', (p) => clickMain(p, 'main-settings', { tap: true })],
  ['editor', '?editor=new&seed=phone', 'editor', async () => {}],
  ['city', 'town', 'play', async () => {}],
  ['build', 'town', 'play', (p) => tap(p, 'tool-build')],
  ['more', 'town', 'play', (p) => tap(p, 'tool-more')],
  ['roads', 'town', 'play', (p) => tap(p, 'tool-road')],
  ['zones', 'town', 'play', (p) => tap(p, 'tool-zone')],
  [
    'terrain',
    'town',
    'play',
    async (p) => {
      await tap(p, 'tool-more');
      await tap(p, 'tool-terrain');
    },
  ],
  [
    'districts-tool',
    'town',
    'play',
    async (p) => {
      await tap(p, 'tool-more');
      await tap(p, 'tool-district');
    },
  ],
  [
    'disasters',
    'town',
    'play',
    async (p) => {
      await tap(p, 'tool-more');
      await tap(p, 'tool-disasters');
    },
  ],
  ['maps', 'town', 'play', (p) => tap(p, 'tool-maps')],
  [
    'education',
    'town',
    'play',
    async (p) => {
      await tap(p, 'tool-build');
      await tap(p, 'tool-education');
    },
  ],
  ['more-menu', 'town', 'play', (p) => tap(p, 'open-more')],
  ['budget', 'town', 'play', (p) => tap(p, 'open-budget')],
  [
    'budget-taxes',
    'town',
    'play',
    async (p) => {
      await tap(p, 'open-budget');
      await tap(p, 'budget-tab-taxes');
    },
  ],
  ['advisors', 'town', 'play', (p) => panel(p, 'advisors')],
  ['notifications', 'town', 'play', (p) => panel(p, 'notifications')],
  ['city-panel', 'town', 'play', (p) => panel(p, 'city')],
  ['history', 'town', 'play', (p) => panel(p, 'history')],
  ['districts', 'town', 'play', (p) => panel(p, 'districts')],
  ['region', 'town', 'play', (p) => panel(p, 'region')],
  // City Life: the residents followed, the newsstand, the sticker book, and the year's festivals.
  ['people', 'town', 'play', (p) => panel(p, 'people')],
  ['paper', 'town', 'play', (p) => panel(p, 'paper')],
  ['stickers', 'town', 'play', (p) => panel(p, 'stickers')],
  [
    'festivals',
    'town',
    'play',
    async (p) => {
      await panel(p, 'city');
      await tap(p, 'city-tab-festivals');
    },
  ],
  // My buildings (M46), empty (the import card and a kept model are checked by e2e/m46-phone.spec.ts).
  ['buildings', 'town', 'play', (p) => panel(p, 'buildings')],
  ['weather', 'town', 'play', (p) => tap(p, 'weather')],
  ['inspector', 'town', 'play', (p) => tapThing(p, 'building')],
  ['inspector-civic', 'town', 'play', (p) => tapThing(p, 'civic')],
  ['pause', 'town', 'play', (p) => tap(p, 'menu-button')],
  [
    'save',
    'town',
    'play',
    async (p) => {
      await tap(p, 'menu-button');
      await tap(p, 'pause-save');
    },
  ],
  [
    'settings',
    'town',
    'play',
    async (p) => {
      await tap(p, 'menu-button');
      await tap(p, 'pause-settings');
    },
  ],
  [
    'report',
    'town',
    'play',
    async (p) => {
      await tap(p, 'menu-button');
      await tap(p, 'pause-report');
    },
  ],
  [
    'photo',
    'town',
    'play',
    async (p) => {
      await tap(p, 'tool-more');
      await tap(p, 'tool-photo');
    },
  ],
  ['tutorial', 'town', 'play', (p) => lesson(p, 'budget')],
  ['goals', '?scenario=holdline', 'play', (p) => panel(p, 'goals')],
  ['war-room', '?scenario=holdline', 'play', (p) => panel(p, 'war')],
  [
    'war-build',
    '?scenario=holdline',
    'play',
    async (p) => {
      await tap(p, 'tool-build');
      await tap(p, 'tool-military');
    },
  ],
  ['region-war', '?scenario=holdline', 'play', (p) => panel(p, 'region')],
  // What can be up at once.
  war('raid', 'raid'),
  war('raid+build', 'raid', (p) => tap(p, 'tool-build')),
  war('battle', 'battle'),
  war('battle+more-menu', 'battle', (p) => tap(p, 'open-more')),
  war('battle+demand', 'battle', (p) => tap(p, 'rci')),
  war('battle+map', 'battle', (p) => dataMap(p, 'traffic')),
  war('battle+roads', 'battle', (p) => tap(p, 'tool-road')),
  war('battle+war-room', 'battle', (p) => panel(p, 'war')),
  war('bomb', 'bomb'),
  war('bomb+build', 'bomb', (p) => tap(p, 'tool-build')),
  war('bomb+map', 'bomb', (p) => dataMap(p, 'traffic')),
  war('bomb+budget', 'bomb', (p) => panel(p, 'budget')),
  war('bomb+lesson', 'bomb', (p) => lesson(p, 'power')),
  town('demand', (p) => tap(p, 'rci')),
  town('budget+weather', async (p) => {
    await tap(p, 'open-budget');
    await tap(p, 'weather');
  }),
  town('map+roads', async (p) => {
    await dataMap(p, 'traffic');
    await tap(p, 'tool-road');
  }),
  town('map+budget', async (p) => {
    await dataMap(p, 'traffic');
    await tap(p, 'open-budget');
  }),
  town('lesson+taxes', async (p) => {
    await tap(p, 'open-budget');
    await tap(p, 'budget-tab-taxes');
    await lesson(p, 'taxes');
  }),
  town('lesson+map', async (p) => {
    await dataMap(p, 'power');
    await lesson(p, 'coverage');
  }),
  town('lesson+build', async (p) => {
    await lesson(p, 'power');
    await tap(p, 'tool-build');
    await p.waitForTimeout(400);
  }),
  [
    'debt',
    '?paused=1&seed=phone',
    'play',
    async (p) => {
      await cheat(p, { cheat: 'addMoney', amount: -120_000 });
      await advance(p, 5);
    },
  ],
];

const browser = await chromium.launch({
  args: process.argv.includes('--gpu')
    ? ['--use-angle=metal']
    : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
const problems = [];
try {
  for (const orient of orients) {
    // Sideways a phone's browser keeps bars of its own: Playwright has that window as a profile.
    const { defaultBrowserType: _b, ...profile } = owner
      ? { ...devices['iPhone 13'], viewport: OWNER[orient].viewport, screen: OWNER[orient].viewport }
      : devices[orient === 'landscape' ? `${device} landscape` : device];
    for (const [name, url, mode, act] of SCENES) {
      if (only.length && !only.includes(name)) continue;
      const ctx = await browser.newContext(profile);
      const page = await ctx.newPage();
      if (owner) {
        const cdp = await ctx.newCDPSession(page);
        await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: OWNER[orient].insets });
      }
      page.on('pageerror', (e) => console.log(`${name} ${orient}: page error: ${e.message}`));
      await page.addInitScript(
        (s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)),
        SETTINGS,
      );
      try {
        if (url === 'town') {
          await open(page, '', 'menu');
          await clickMain(page, 'main-load', { tap: true });
          await Promise.all([
            page.waitForURL(/\?load=/),
            page.getByTestId('import-file').setInputFiles('Saves/Town20k.citybloom'),
          ]);
          await page.waitForFunction(
            () => window.__game?.ready && window.__game.getShell().mode === 'play',
            null,
            {
              timeout: 180_000,
            },
          );
          await page.evaluate(() => window.__game.waitFrames(3));
        } else await open(page, url, mode);
        // A scenario's brief comes first.
        if (
          await page
            .getByTestId('scenario-begin')
            .isVisible()
            .catch(() => false)
        )
          await tap(page, 'scenario-begin');
        await act(page);
        await page.evaluate(() => window.__game.waitFrames(3));
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${out}/${name}-${orient}.png`, scale: 'css' });
        const bad = await page.evaluate(() => {
          const out = [];
          const vw = innerWidth;
          for (const el of document.querySelectorAll(
            '#ui button, #ui select, #ui input:not([type=hidden]), #ui [role=tab]',
          )) {
            const s = getComputedStyle(el);
            if (s.display === 'none' || s.visibility === 'hidden') continue;
            const r = el.getBoundingClientRect();
            if (!r.width && !r.height) continue;
            // A fixed bar never scrolls: a button of its past the edge is lost, even one whose
            // middle is off the screen (nothing is "on top" of a point out there).
            if (el.closest('.topbar, .phone-bar') && (r.right > vw + 1 || r.left < -1)) {
              out.push(
                `${el.dataset.testid ?? el.getAttribute('aria-label') ?? 'a bar button'} off the screen`,
              );
              continue;
            }
            // Under another layer (a sheet over the bar), or scrolled out of view: not counted.
            const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            if (!top || !(el === top || el.contains(top) || top.contains(el))) continue;
            // In a row that scrolls sideways (a tool's options, the war room's tabs) the player brings it in.
            let row = el.parentElement;
            while (
              row &&
              !(
                /(auto|scroll)/.test(getComputedStyle(row).overflowX) && row.scrollWidth > row.clientWidth + 1
              )
            )
              row = row.parentElement;
            const label = el.closest('label');
            const t =
              (el.type === 'checkbox' || el.type === 'radio') && label ? label.getBoundingClientRect() : r;
            const name =
              el.dataset.testid ??
              el.getAttribute('aria-label') ??
              (el.textContent ?? '').trim().slice(0, 20);
            if (t.height < 43.5) out.push(`${name} ${Math.round(t.width)}×${Math.round(t.height)}`);
            if (!row && (r.right > vw + 1 || r.left < -1)) out.push(`${name} off the screen`);
          }
          return out;
        });
        bad.push(...(await page.evaluate(covered)).filter((x) => !bad.includes(x)));
        if (bad.length)
          problems.push(
            `${name} ${orient}: ${bad.slice(0, 8).join(', ')}${bad.length > 8 ? ` (+${bad.length - 8})` : ''}`,
          );
      } catch (e) {
        console.log(`${name} ${orient}: ${e.message.split('\n')[0]}`);
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
console.log(
  problems.length
    ? `\nsmall, covered or off the screen:\n  ${problems.join('\n  ')}`
    : '\nevery control 44 px, on the screen and on top',
);
process.exit(0);

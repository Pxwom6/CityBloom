// The builder (docs/plans/builder.md), for looking at: every screen of it on an iPhone sideways and upright and on a
// laptop, six buildings put together by touch alone, twelve from "Surprise me", one sent to a friend, and Learn's
// lesson about it, each on a sheet.
// Usage (after `npm run build:test`): node scripts/dev/buildershot.mjs <outDir>
// Env: ONLY=side,up,laptop,made,surprise,friend,lesson  PORT (4188)  DIST (dist-test)
//      GPU=1 draws on the Mac's GPU, several times faster.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright';

const out = process.argv[2] ?? 'shots/builder';
const only = process.env.ONLY?.split(',');
const want = (s) => !only || only.includes(s);
const port = Number(process.env.PORT ?? 4188);
mkdirSync(out, { recursive: true });

const server = spawn('node', ['e2e/serve.mjs', process.env.DIST ?? 'dist-test', String(port), '/'], {
  stdio: 'ignore',
});
process.on('exit', () => server.kill());
const site = `http://localhost:${port}/index.html`;
const game = `${site}?screen=builder`;
for (let i = 0; i < 50; i++) {
  try {
    if ((await fetch(game)).ok) break;
  } catch {
    /* not yet */
  }
  await new Promise((r) => setTimeout(r, 200));
}
const browser = await chromium.launch({
  args: process.env.GPU
    ? ['--use-angle=metal']
    : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});

/** The owner's iPhone, its island and its home bar, both ways up; and a laptop. */
const { defaultBrowserType: _b, viewport: _v, screen: _s, ...iphone } = devices['iPhone 13'];
const HELD = {
  side: {
    use: { ...iphone, viewport: { width: 874, height: 402 } },
    insets: { left: 62, right: 62, bottom: 20, top: 0 },
  },
  up: {
    use: { ...iphone, viewport: { width: 402, height: 874 } },
    insets: { left: 0, right: 0, bottom: 34, top: 62 },
  },
  laptop: { use: { viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 }, insets: null },
};

async function open(kind, at = game) {
  const { use, insets } = HELD[kind];
  const ctx = await browser.newContext(use);
  await ctx.addInitScript(() =>
    localStorage.setItem(
      'citybloom.settings',
      JSON.stringify({ tips: false, graphicsChecked: true, reportsNotice: true, timelapse: false }),
    ),
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`[page] ${e}`));
  if (insets) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
  }
  await page.goto(at);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  if (at === game) {
    await page.getByTestId('builder-front').waitFor();
    // (Its cards draw themselves one after another.)
    await page.waitForFunction(() => document.querySelectorAll('.bld-cards img').length >= 12);
  }
  let shelf = '';
  let presses = 0;
  const press = async (id) => {
    presses++;
    const at = page.getByTestId(`builder-${id}`).first();
    await at.scrollIntoViewIfNeeded();
    await (kind === 'laptop' ? at.click() : at.tap());
    await page.waitForTimeout(70);
  };
  return {
    page,
    press,
    presses: () => presses,
    /** `shelf:tile` puts a piece on; anything else is a button's id, less its `builder-`. */
    async follow(steps) {
      for (const s of steps.split(' ')) {
        const [on, tile] = s.split(':');
        if (!tile) {
          await press(s);
        } else {
          if (on !== shelf) await press(`shelf-${(shelf = on)}`);
          await press(`tile-${tile}`);
        }
      }
    },
    shot: async () => (await page.waitForTimeout(450), await page.screenshot()),
    recipe: () => page.evaluate(() => window.__game.getBuilder().recipe),
    close: () => ctx.close(),
  };
}

/** Pictures side by side with their names, as one JPEG. */
async function sheet(name, pictures, cols, w, title = '') {
  const page = await browser.newPage({ viewport: { width: cols * (w + 12) + 12, height: 400 } });
  const cells = pictures.map(
    ([words, png]) =>
      `<figure><img src="${typeof png === 'string' ? png : `data:image/png;base64,${png.toString('base64')}`}"><figcaption>${words}</figcaption></figure>`,
  );
  await page.setContent(`<style>
    body { margin: 0; padding: 12px; background: #f4efe3; font: 600 15px system-ui; color: #26333d }
    h1 { font-size: 20px; margin: 0 0 10px }
    main { display: grid; grid-template-columns: repeat(${cols}, ${w}px); gap: 12px }
    figure { margin: 0 } img { width: 100%; display: block; border-radius: 10px }
    figcaption { padding: 5px 2px 0 }
  </style><h1>${title}</h1><main>${cells.join('')}</main>`);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete));
  await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 82, fullPage: true });
  await page.close();
  console.log(`${out}/${name}.jpg`);
}

/** Every screen, in the order a player meets them. */
async function screens(kind) {
  const b = await open(kind);
  const got = [['Where it begins', await b.shot()]];
  const then = async (words, steps) => {
    await b.follow(steps);
    got.push([words, await b.shot()]);
  };
  await then('An empty plot', 'empty-2');
  await then('A wall block, one tap', 'walls:block');
  await then('A shop window, an awning, a sign', 'shops:shopfront shops:awning shops:sign');
  await then('Size and shape', 'roofs:flat fun:cup size');
  await then('Colour', 'panel-back colour');
  await then('More of it', 'panel-back windows:window-arch repeat');
  await then('A floor more, and paint for all of it', 'fill panel-back chip floor paint set-paint-seaside');
  await then('By night', 'panel-back garden:tree garden:tub night');
  await then('Done', 'night done');
  await b.close();
  return got;
}

/** Six buildings by touch alone, from an empty plot. */
const MADE = {
  'Blue flats':
    'empty-2 walls:block doors:door-double doors:canopy windows:window-shutters repeat fill panel-back chip floor floor floor roofs:flat top:roof-hedge top:water-tank garden:tree garden:tree garden:path garden:bench garden:hedge chip paint set-paint-sky',
  'Wizard’s tower':
    'empty-2 walls:turret size set-h-more set-h-more set-h-more set-h-more set-h-more set-r-more set-r-more set-r-more panel-back roofs:tower-roof walls:turret roofs:tower-roof doors:door-round windows:window-arch windows:window-arch top:flag garden:pond garden:path garden:bush garden:tree chip paint set-paint-lavender',
  'Fire station':
    'empty-3 walls:block roofs:flat doors:garage doors:garage doors:garage walls:turret size set-h-more set-h-more panel-back roofs:battlements windows:window-arch shops:sign shops:clock top:flag garden:car garden:tree garden:tree garden:hedge chip paint set-paint-brick',
  'Toy shop':
    'empty-2 walls:block-round shops:shopfront shops:awning shops:sign roofs:flat fun:teddy windows:round windows:round garden:planter garden:bench garden:tub fun:slide chip paint set-paint-sweets',
  Museum:
    'empty-3 walls:block walls:pillars doors:grand-door doors:steps windows:window-tall repeat fill panel-back roofs:flat roofs:dome garden:fountain garden:path garden:hedge garden:hedge garden:tree garden:tree chip paint set-paint-castle',
  Farmhouse:
    'empty-3 walls:block walls:block roofs:barn doors:door doors:porch windows:window-shutters windows:window-shutters windows:window-shutters windows:window-shutters top:chimney garden:path garden:cow garden:fence garden:apple-tree garden:pond garden:crops chip paint set-paint-orchard',
};

for (const [kind, name, cols, w, title] of [
  ['side', 'phone-sideways', 3, 620, 'The builder on a phone held sideways'],
  ['up', 'phone-upright', 5, 330, 'The builder on a phone held upright'],
  ['laptop', 'laptop', 3, 660, 'The builder on a laptop'],
])
  if (want(kind)) await sheet(name, await screens(kind), cols, w, title);

if (want('made')) {
  const all = [];
  for (const [name, steps] of Object.entries(MADE)) {
    const b = await open(all.length % 2 ? 'up' : 'side');
    await b.follow(steps);
    all.push([name, b.presses(), await b.recipe()]);
    await b.close();
  }
  const b = await open('laptop');
  const drawn = await b.page.evaluate(
    (l) => window.__game.drawRecipes(l, 900, 660),
    [...all.map(([, , r]) => r)],
  );
  await b.close();
  await sheet(
    'made',
    all.map(([name, presses], i) => [`${name} (${presses} taps)`, drawn[i]]),
    3,
    620,
    'Six buildings made on the phone, by touch alone, from an empty plot',
  );
}

if (want('surprise')) {
  const b = await open('side');
  const recipes = [];
  await b.press('surprise-new');
  for (let i = 0; i < 12; i++) {
    recipes.push(await b.recipe());
    await b.press('surprise');
  }
  const drawn = await b.page.evaluate((l) => window.__game.drawRecipes(l, 720, 540), recipes);
  await b.close();
  await sheet(
    'surprise',
    drawn.map((d, i) => [String(i + 1), d]),
    4,
    460,
    'Twelve in a row from “Surprise me”',
  );
}
if (want('friend')) {
  const got = [];
  const mine = await open('up');
  await mine.follow('empty-2 walls:block shops:shopfront shops:awning shops:sign roofs:flat fun:duck');
  // One awning pink, and only that one.
  await mine.follow('shops:awning colour');
  got.push(['One awning’s own colour', await mine.press('colour-flamingo').then(mine.shot)]);
  await mine.follow('done');
  await mine.page.waitForFunction(() => !document.querySelector('[data-testid=builder-send]').disabled);
  await mine.follow('send');
  got.push(['Done, and a code to send', await mine.shot()]);
  const code = await mine.page.getByTestId('builder-code-out').inputValue();
  await mine.close();
  const theirs = await open('up');
  await theirs.follow('code');
  await theirs.page.getByTestId('builder-code-in').fill(code.slice(0, -4));
  await theirs.follow('code-look');
  got.push(['A code with its end missing', await theirs.shot()]);
  await theirs.close();
  const link = await open('up', `${site}?build=${code}`);
  await link.page.getByTestId('builder-looking').waitFor();
  got.push(['By the link: looked at first', await link.shot()]);
  await link.follow('keep');
  got.push(['Kept, and theirs to change', await link.shot()]);
  await link.close();
  await sheet('friend', got, 5, 330, `A building sent to a friend: a link, or these ${code.length} letters`);
}

if (want('lesson')) {
  const b = await open('up', `${site}?lesson=buildings`);
  const got = [];
  const then = async (steps) => {
    for (const s of steps) await b.page.getByTestId(s).first().tap();
    const { step } = await b.page.evaluate(() => window.__game.getTutorial());
    await b.page.waitForTimeout(500);
    got.push([step, await b.shot()]);
  };
  await b.page.getByTestId('tutorial').waitFor();
  await b.page.waitForTimeout(1500);
  await then([]);
  await then(['tool-build', 'tool-landmark']);
  await then(['place-build']);
  await then(['builder-empty-2']);
  await then(['builder-tile-block']);
  await then(['builder-shelf-roofs', 'builder-tile-pitched']);
  await then(['builder-shelf-windows', 'builder-tile-window', 'builder-tile-window']);
  await then(['builder-colour', 'builder-colour-lagoon']);
  await b.page.getByTestId('builder-done').tap();
  await b.page.waitForFunction(() => !document.querySelector('[data-testid=builder-place]').disabled);
  await then([]);
  await then(['builder-place']);
  await b.close();
  await sheet(
    'lesson',
    got.map(([, png], i) => [String(i + 1), png]),
    5,
    330,
    'Learn’s lesson about it, on a phone',
  );
}
await browser.close();
process.exit(0);

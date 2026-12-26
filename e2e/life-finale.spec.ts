import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { CITY_LIFE, LIFE_FEATURES } from '../src/data/cityLife';
import type { Command } from '../src/sim/commands';
import { DUSTWATER, SEASIDE, desertTown, seasideTown, type SeasideTown } from '../tests/seasideTown';
import { clickMain, closeContextsAfterEach, settled, watchErrors } from './helpers';
import {
  answerTap,
  fingers,
  holdForSpot,
  onMap,
  phoneInHand,
  phoneProblems,
  pickBuilding,
  type Orient,
} from './phone';
import { findSpot, frames, screen, settings, settledHint, state } from './ui';

/**
 * City Life's own playthrough (docs/plans/city-life.md): all six features in one player's hands, through the
 * real interface, the way the phases before it ended (`phase5-finale`, `phase6-finale`).
 *
 * 1. On a laptop, from the main menu: a town on the Islands, its first avenue, homes and square by mouse; the
 *    first resident met at home and followed, and a passer-by; the first paper read and shared; two piers, a
 *    ferry and people living over the water; a beach painted and seen on a hot day; a stadium, its team backed
 *    and its season played to a cup final and the front page that tells of it; the stickers all this won, and
 *    a look worn; Town Day with its fireworks. Saved, and left. Then a second town in the Desert, and the
 *    flash flood that comes down its dry riverbed; Learn's lesson "City life"; and the first town opened again,
 *    with everyone, and everything, still there.
 * 2–3. The heart of it by touch alone on an iPhone, held upright and sideways: a neighbour followed, a paper
 *    shared, a pier and a ferry, a beach, a festival, a sticker and a look, a save and the same town again.
 *
 * What to build where is worked out here first by the same sim on the same map (`tests/seasideTown.ts`); the
 * page lays the streets nobody needs to see drawn. Cheats only skip waiting: money, what a bigger town
 * unlocks, the stadium's building site, and the weather for a hot day and a storm. The clock stands still but
 * where a step runs it, so the same town grows every time and nothing waits on a machine's speed.
 *
 * A picture of every step is kept in test-results/life-finale, and both towns, for the project's own pictures
 * (`scripts/dev/citylifesheet.mjs`). On the Mac's GPU, about eight minutes:
 * `npm run build:e2e && PLAYTHROUGH=1 npx playwright test -c playwright.gpu.config.ts life-finale`; drawn in
 * software (`npm run playthrough -- life-finale`) it draws less and takes longer.
 */
test.skip(!LIFE_FEATURES.every((f) => CITY_LIFE[f]), 'City Life isn’t all ready in this build');
closeContextsAfterEach();
test.use({ actionTimeout: 60_000 });

const OUT = 'test-results/life-finale';
mkdirSync(OUT, { recursive: true });

/** Drawn in software (the main config, the VM): the least the game can draw, and more time to do it in. */
const inSoftware = () => JSON.stringify(test.info().project.use.launchOptions ?? {}).includes('swiftshader');
const plain = () => (inSoftware() ? { quality: 'low', shadows: false, drawDistance: 'near' } : {});
const minutes = (n: number) => test.setTimeout((inSoftware() ? 5 : 1) * n * 60_000);

let shots = 0;
const log = (msg: string) => console.log(`[life] ${msg}`);

/** Wait for the camera to get where it is going (a button that finds something flies there). */
async function arrived(page: Page): Promise<void> {
  // (Where two spots of the map are on the screen: `getCamera` tells where it is going.)
  const at = async () => {
    const [p, q] = [await screen(page, 400, 1400), await screen(page, 700, 1000)];
    return [p.x, p.y, q.x, q.y].map((v) => v.toFixed(1)).join(' ');
  };
  await expect(async () => {
    const was = await at();
    await frames(page, 4);
    expect(await at()).toBe(was);
  }).toPass({ intervals: [0], timeout: 30_000 });
}

/** A picture of this step, once the camera and whatever was sliding or fading in have arrived. */
async function snap(page: Page, name: string): Promise<void> {
  await settled(page);
  // (Behind the menus the view never stands still.)
  if (await page.evaluate(() => window.__game!.getShell().mode === 'play')) await arrived(page);
  // (Nor does a picture wait for Walk's hops, three in twenty seconds: a notice is gone by then.)
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (a) =>
          a.playState !== 'running' ||
          a.effect?.getComputedTiming().iterations === Infinity ||
          (a as CSSAnimation).animationName === 'walk-down-hop',
      ),
  );
  const n = String(++shots).padStart(2, '0');
  await page.screenshot({ path: `${OUT}/${n}-${name}.png`, scale: 'css' });
}

// ——————————————————————————————————————— What the page knows ———————————————————————————————————————

const people = (page: Page) => page.evaluate(() => window.__game!.getPeople());
const paper = (page: Page) => page.evaluate(() => window.__game!.getPaper());
const stickers = (page: Page) => page.evaluate(() => window.__game!.getStickers());
const festivals = (page: Page) => page.evaluate(() => window.__game!.getFestivals());
const water = (page: Page) => page.evaluate(() => window.__game!.getWaterLife());
const camera = (page: Page, pose: Record<string, number>) =>
  page.evaluate((pose) => window.__game!.setCamera(pose), pose);
const civics = (page: Page, def: string) =>
  page.evaluate((def) => window.__game!.getCivics().filter((c) => c.def === def), def);

const send = (page: Page, cmds: Command[]) =>
  page.evaluate(async (cmds) => {
    for (const c of cmds) {
      const r = await window.__game!.dispatch(c as never);
      if (!r.ok) throw new Error(`${c.type}: ${r.reason}`);
    }
  }, cmds);

async function inCity(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await page.evaluate(() => window.__game!.setSpeed(0));
}

/**
 * The clock to the next `month` (0 = January) at `hour`, a few hours at a time with a frame between, as a page
 * played at speed sees them: each paper's picture is of its own day.
 */
async function playTo(page: Page, month: number, hour: number, minute = 0): Promise<void> {
  // (Founded in March at 7:00; a month is a day.)
  const t = (await state(page)).tick + 420;
  const into = hour * 60 + minute - (t % 1440);
  let months = (((month - (Math.floor(t / 1440) + 2)) % 12) + 12) % 12;
  if (months === 0 && into < 0) months = 12;
  for (let left = months * 1440 + into; left > 0;) {
    const step = Math.min(left, 180);
    await page.evaluate((n) => window.__game!.advance(n), step);
    await frames(page, 1);
    left -= step;
  }
}

/** Run the clock until something has happened, and stop it again. */
async function running(page: Page, until: () => Promise<unknown>): Promise<void> {
  await page.evaluate(() => window.__game!.setSpeed(1));
  await until();
  await page.evaluate(() => window.__game!.setSpeed(0));
}

/** The paper of the month just closed (the clock stands past its midnight): wait for it to be printed. */
async function printed(page: Page): Promise<Awaited<ReturnType<typeof paper>>['issues'][number]> {
  const no = Math.floor(((await state(page)).tick + 420) / 1440);
  await expect.poll(async () => (await paper(page)).issues[0]?.no ?? 0, { timeout: 60_000 }).toBe(no);
  await expect.poll(async () => (await paper(page)).writing).toBe(false);
  return (await paper(page)).issues[0]!;
}

/** Put away the card for a milestone, as a click does, and let the notices read by now go. */
async function tidy(page: Page): Promise<void> {
  const banner = page.getByTestId('milestone-banner');
  while (await banner.count()) await banner.click({ timeout: 2_000 }).catch(() => undefined);
  await expect(page.getByTestId('toast')).toHaveCount(0, { timeout: 60_000 });
}

/** Is the middle of this control on the screen, with nothing over it? */
const inSight = (page: Page, id: string) =>
  page.getByTestId(id).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  });

/** Close whatever panel or card is open by its own cross (Escape with nothing open is the pause menu). */
async function shut(page: Page, touch = false): Promise<void> {
  const cross = page.locator('aside.panel').getByLabel('Close', { exact: true });
  while (await cross.count()) {
    const open = await page.locator('aside.panel').count();
    await (touch ? cross.last().tap() : cross.last().click());
    await expect.poll(() => page.locator('aside.panel').count()).toBeLessThan(open);
  }
}

/** A lived-in home the camera has a clear view of from near by, and where on the screen it is. */
async function homeInView(page: Page, near: { x: number; z: number }, distance: number) {
  const homes = await page.evaluate(
    (at) =>
      window
        .__game!.getBuildings()
        .filter((b) => b.zone === 1 && b.state === 1 && !b.flags)
        .sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))
        .slice(0, 30),
    near,
  );
  for (const h of homes) {
    await camera(page, { x: h.x, z: h.z, distance, yaw: 0, tilt: 0.3 });
    await frames(page, 3);
    const p = await screen(page, h.x, h.z);
    const hit = await page.evaluate(({ x, y }) => window.__game!.pickAt(x, y), p);
    if (hit?.kind === 'building' && hit.id === h.id && (await onMap(page, p))) return p;
  }
  throw new Error('no home in sight');
}

/** Let the clock run until somebody is out in the street in plain view, stop it, and press on them. */
async function passerBy(page: Page, press: (x: number, y: number) => Promise<void>): Promise<string> {
  let tries = 0;
  await expect(async () => {
    await page.evaluate(() => window.__game!.setSpeed(1));
    await expect
      .poll(() => page.evaluate(() => window.__game!.getWalkers().length), { timeout: 30_000 })
      .toBeGreaterThan(3);
    if (tries++)
      await page.evaluate((k) => {
        const walkers = window.__game!.getWalkers();
        const w = walkers[k % walkers.length]!;
        window.__game!.setCamera({ x: w.x, z: w.z });
      }, tries * 5);
    await page.evaluate(() => window.__game!.setSpeed(0));
    await frames(page, 2);
    const at = await page.evaluate(() => {
      const g = window.__game!;
      for (const w of g.getWalkers()) {
        const p = g.worldToScreen(w.x, w.z);
        if (document.elementFromPoint(p.x, p.y)?.tagName !== 'CANVAS') continue;
        if (g.pickAt(p.x, p.y)?.kind === 'walker') return p;
      }
      return null;
    });
    expect(at).not.toBeNull();
    await press(at!.x, at!.y);
    await expect(page.getByTestId('car-trip')).toBeVisible({ timeout: 5_000 });
    await expect(page.getByTestId('person-name')).toBeVisible({ timeout: 5_000 });
    await expect(page.getByTestId('people-tags')).toBeAttached({ timeout: 3_000 });
  }).toPass({ timeout: 120_000 });
  return (await page.getByTestId('person-name').innerText()).trim();
}

/** The city as a file, by the pause menu's own button (the project's pictures are taken in it: `citylifesheet.mjs`). */
async function exported(page: Page, name: string): Promise<void> {
  await page.getByTestId('menu-button').click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('pause-export').click()]);
  await file.saveAs(`${OUT}/${name}.citybloom`);
  await page.getByTestId('pause-resume').click();
  await page.evaluate(() => window.__game!.setSpeed(0));
}

/** The plan, worked out once: the same sim on the same map. */
const plan = (() => {
  let made: SeasideTown | null = null;
  return () => (made ??= seasideTown());
})();
type Place = Extract<Command, { type: 'placeBuilding' }>;
const placesOf = (cmds: Command[], def: string) =>
  cmds.filter((c): c is Place => c.type === 'placeBuilding' && c.def === def);

/** Everything a town of the plan's knows and keeps, to compare before a save and after. */
async function everything(page: Page) {
  const [who, news, book, fest, sea, city] = [
    await people(page),
    await paper(page),
    await stickers(page),
    await festivals(page),
    await water(page),
    await state(page),
  ];
  return {
    name: city.cityName,
    tick: city.tick,
    population: city.population,
    followed: who.followed.map((f) => ({ name: f.name, age: f.age, diary: f.lines })),
    issues: news.issues.map((i) => `${i.no} ${i.lead.headline}`),
    pictures: news.pictures.map((n) => n > 5_000),
    won: Object.keys(book.record.won).sort(),
    looks: book.record.looks,
    year: fest.report.calendar.map((c) => [c.id, c.size, c.last?.times ?? 0]),
    team: [fest.report.club, fest.report.season?.year, fest.report.season?.results.length],
    beach: sea.beach,
    lines: sea.report.lines,
  };
}

// ————————————————————————————————————————— 1. A laptop —————————————————————————————————————————

/** Place a building where the plan has it, or as near along its street as the hint says it will go. */
async function placeAt(page: Page, category: string, cmd: Place, distance = 320): Promise<void> {
  const had = (await civics(page, cmd.def)).length;
  await page.getByTestId(`tool-${category}`).click();
  await page.getByTestId(`place-${cmd.def}`).click();
  await camera(page, { x: cmd.x, z: cmd.z + 20, distance, yaw: 0, tilt: 0.12 });
  await frames(page, 2);
  const along = [0, 6, -6, 12, -12, 18, -18, 30, -30].map((d): [number, number] => [
    cmd.x + Math.cos(cmd.angle) * d,
    cmd.z + Math.sin(cmd.angle) * d,
  ]);
  const [x, z] = await findSpot(page, along, cmd.def);
  const p = await screen(page, x, z);
  await page.mouse.click(p.x, p.y);
  await expect.poll(async () => (await civics(page, cmd.def)).length).toBe(had + 1);
  // (Put away: its category pressed again with it still out would only close it.)
  await page.getByTestId('tool-select').click();
}

const openCity = async (page: Page, tab: string) => {
  if (!(await page.getByTestId('city-panel').isVisible())) await page.getByTestId('open-city').click();
  await page.getByTestId(`city-tab-${tab}`).click();
};

test('City Life’s end, 1: a year and more on the Islands, a flood in the Desert, a lesson, and home again @playthrough', async ({
  page,
}) => {
  minutes(15);
  const errs = watchErrors(page);
  await settings(page, { reportsNotice: true, autosaveMinutes: 0, ...plain() });
  const { laid, avenue, sand, sites } = plan();
  const TOWN = 'Biscuit Bay';

  await test.step('a new town on the Islands, from the main menu', async () => {
    await page.goto('./');
    await clickMain(page, 'main-new', { timeout: 120_000 });
    await page.getByTestId('preset-islands').click();
    await page.getByTestId('new-seed').fill(SEASIDE.seed);
    await page.getByTestId('new-name').fill(TOWN);
    await expect(page.getByTestId('map-facts')).toContainText('Tropical');
    for (const id of ['new-disasters', 'new-tutorial']) {
      const box = page.getByTestId(id);
      if (await box.isChecked()) await box.uncheck();
    }
    await snap(page, 'new-city');
    await page.getByTestId('new-start').click();
    await inCity(page);
    await snap(page, 'the-islands');
    // (The mouse lies where the button was, over the tool bar: it asks for no tooltip until it moves.)
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await page.mouse.move(640, 400);
    await page.getByTestId('tool-maps').hover();
    await expect(page.getByRole('tooltip')).toContainText('Data maps');
  });

  await test.step('the first avenue, homes and a square by mouse; the rest of the streets', async () => {
    await send(page, [
      { type: 'cheat', cheat: 'unlockAll' },
      { type: 'cheat', cheat: 'addMoney', amount: 4_000_000 },
    ]);
    await camera(page, { x: 460, z: avenue[0].z, distance: 900, yaw: 0, tilt: 0.12 });
    await frames(page, 3);
    await page.getByTestId('tool-road').click();
    await page.getByTestId('road-avenue').click();
    for (const end of avenue) {
      const p = await screen(page, end.x, end.z);
      await page.mouse.move(p.x, p.y, { steps: 4 });
      await settledHint(page);
      await page.mouse.click(p.x, p.y);
    }
    await expect.poll(async () => (await state(page)).segments).toBeGreaterThan(1);
    await snap(page, 'first-avenue');
    await page.getByTestId('tool-select').click();
    // (Its avenue is there already; everything else the plan has for this side of the water.)
    const rest = laid.home.filter((c) => !(c.type === 'buildRoad' && c.road === 'avenue'));
    const homes = rest.findIndex((c) => c.type === 'zone' && c.zone === 'R');
    await send(page, rest.slice(0, homes));
    const stroke = rest[homes] as Extract<Command, { type: 'zone' }>;
    if (stroke.area.kind !== 'brush') throw new Error('a brush, in this plan');
    await page.getByTestId('tool-zone').click();
    await page.getByTestId('zone-R').click();
    await camera(page, { x: 400, z: avenue[0].z, distance: 800, yaw: 0, tilt: 0.12 });
    await frames(page, 2);
    const [a, b] = stroke.area.points;
    const [p, q] = [await screen(page, a!.x, a!.z), await screen(page, b!.x, b!.z)];
    await page.mouse.move(p.x, p.y, { steps: 2 });
    await page.mouse.down();
    await page.mouse.move(q.x, q.y, { steps: 24 });
    await page.mouse.up();
    await expect.poll(async () => JSON.stringify((await state(page)).zoned)).toMatch(/[1-9]/);
    await snap(page, 'homes-painted');
    await page.getByTestId('tool-select').click();
    await send(page, rest.slice(homes));
    await placeAt(page, 'parks', placesOf(laid.later, 'plaza')[0]!);
    await send(page, placesOf(laid.later, 'park_small'));
  });

  const met: string[] = [];
  await test.step('the first resident met at home, and somebody going by', async () => {
    // Six weeks in: the first streets have people in them.
    await playTo(page, 3, 0, 5);
    await tidy(page);
    // The first paper of all is announced in the corner.
    const first = await printed(page);
    expect(first).toMatchObject({ no: 1, name: `The ${TOWN} Newsletter`, style: 'newsletter' });
    const notice = page.getByTestId('paper-notice');
    await expect(notice).toContainText(first.lead.headline);
    await snap(page, 'first-paper-notice');
    await page.getByTestId('paper-notice-open').click();
    await expect(page.getByTestId('paper-page')).toHaveAttribute('data-issue', '1');
    await expect(page.locator('.paper-print img')).toBeVisible();
    await snap(page, 'first-paper');
    const [file] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('paper-share').click(),
    ]);
    expect(file.suggestedFilename()).toBe('Biscuit_Bay-paper-1.png');
    await file.saveAs(`${OUT}/shared-paper-1.png`);
    await shut(page);

    await playTo(page, 3, 17);
    await tidy(page);
    const home = await homeInView(page, { x: 300, z: avenue[0].z + 90 }, 130);
    await page.mouse.click(home.x, home.y);
    await expect(page.getByTestId('home-people')).toBeVisible();
    await page.getByTestId('home-person').first().click();
    met.push((await page.getByTestId('person-name').innerText()).trim());
    await snap(page, 'first-resident');
    await page.getByTestId('person-follow').click();
    await expect.poll(async () => (await people(page)).followed.length).toBe(1);

    await camera(page, { distance: 75, tilt: 0.2 });
    const passer = await passerBy(page, (x, y) => page.mouse.click(x, y));
    await snap(page, 'a-passer-by');
    if (!met.includes(passer)) {
      met.push(passer);
      await page.getByTestId('person-follow').click();
    }
    await expect.poll(async () => (await people(page)).followed.map((f) => f.name)).toEqual(met);
    await shut(page);
    log(`followed ${met.join(' and ')}`);
  });

  await test.step('two piers, a ferry, and homes over the water', async () => {
    const piers = placesOf(laid.isle, 'ferrypier');
    const at = piers.map((p) => laid.isle.indexOf(p));
    await send(page, laid.isle.slice(0, at[0]));
    await placeAt(page, 'transit', piers[0]!);
    await send(page, laid.isle.slice(at[0]! + 1, at[1]));
    await placeAt(page, 'transit', piers[1]!);
    await expect.poll(async () => (await water(page)).report.lines).toBe(1);
    await send(page, laid.isle.slice(at[1]! + 1));
    await page.evaluate(() => window.__game!.advance(90));
    await expect(
      page.getByTestId('toast').filter({ hasText: 'The first ferry has sailed' }).first(),
    ).toBeVisible();
    await expect.poll(async () => (await water(page)).ferries.length).toBeGreaterThan(0);
    const mid = {
      x: (sites[0].landing.x + sites[1].landing.x) / 2,
      z: (sites[0].landing.z + sites[1].landing.z) / 2,
    };
    await camera(page, { ...mid, distance: 330, yaw: 0.6, tilt: 0 });
    await snap(page, 'first-ferry');
  });

  await test.step('a stadium, its team backed; and Town Day chosen', async () => {
    const [ground] = placesOf(laid.later, 'stadium');
    await placeAt(page, 'project', ground!, 520);
    const [stadium] = await civics(page, 'stadium');
    await send(page, [
      { type: 'cheat', cheat: 'finishStages', civic: stadium!.id },
      ...placesOf(laid.later, 'marina'),
      ...placesOf(laid.later, 'fishingpier'),
    ]);
    await camera(page, { x: stadium!.x, z: stadium!.z, distance: 420, yaw: 0, tilt: 0.5 });
    await frames(page, 3);
    const spot = await screen(page, stadium!.x, stadium!.z);
    await page.mouse.click(spot.x, spot.y);
    await expect(page.getByTestId('stadium-season')).toBeVisible();
    await page.getByTestId('stadium-team').click();
    await expect(page.getByTestId('club')).toContainText(TOWN);
    await page.getByTestId('club-back-big').click();
    await expect.poll(async () => (await festivals(page)).report.club).toBe('big');
    await snap(page, 'the-team-backed');
    await page.getByTestId('festival-townday').click();
    await page.getByTestId('festival-size-big').click();
    await expect
      .poll(async () => (await festivals(page)).report.calendar.find((c) => c.id === 'townday')!.size)
      .toBe('big');
    await snap(page, 'town-day-chosen');
    await shut(page);
  });

  await test.step('a beach painted, and a hot day on it', async () => {
    await playTo(page, 6, 9);
    await tidy(page);
    await page.getByTestId('tool-parks').click();
    await page.getByTestId('tool-beach').click();
    await expect(page.getByTestId('beach-options')).toBeVisible();
    await camera(page, { x: 380, z: sand[1]!.z - 10, distance: 520, yaw: 0, tilt: 0.12 });
    await frames(page, 3);
    const strokes = [];
    for (const s of sand) strokes.push(await screen(page, s.x, s.z));
    await page.mouse.move(strokes[0]!.x, strokes[0]!.y, { steps: 3 });
    await expect(page.getByTestId('tool-hint')).toHaveText(/Beach here: \$/);
    await page.mouse.down();
    for (const s of strokes.slice(1)) await page.mouse.move(s.x, s.y, { steps: 12 });
    await snap(page, 'a-beach-drawn');
    await page.mouse.up();
    await expect.poll(async () => (await water(page)).beach).toBeGreaterThan(19);
    await page.getByTestId('beach-done').click();
    await page.getByTestId('tool-select').click();
    await send(page, [{ type: 'cheat', cheat: 'weather', kind: 'heat', strength: 1, hours: 30 }]);
    await playTo(page, 6, 14);
    await expect.poll(async () => (await water(page)).report.crowd).toBeGreaterThan(0.9);
    await expect.poll(async () => (await water(page)).drawn.bathers).toBeGreaterThan(5);
    await tidy(page);
    const middle = (await water(page)).sand!;
    // (From over the water, the town behind; then from above, for a clear press on the sand.)
    await camera(page, { x: middle.x, z: middle.z, distance: 130, yaw: 0.35, tilt: -0.05 });
    await snap(page, 'a-hot-day');
    await camera(page, { tilt: 0.8 });
    await frames(page, 3);
    const p = await screen(page, middle.x, middle.z);
    await page.mouse.click(p.x, p.y);
    await expect(page.getByTestId('beach-crowd')).toContainText(/busy|Packed/i);
    await snap(page, 'the-beach-card');
    await shut(page);
  });

  await test.step('who lives over the water, by what the pier says', async () => {
    await playTo(page, 8, 8, 30);
    await tidy(page);
    const over = await page.evaluate(
      ([x, z, hx, hz]) => window.__game!.residentsNearer(x!, z!, { x: hx!, z: hz! }),
      [sites[1].mid.x, sites[1].mid.z, sites[0].mid.x, sites[0].mid.z],
    );
    const { population } = await state(page);
    log(`${over} living over the water, ${population} in all`);
    expect(over).toBeGreaterThan(1_000);
    expect(population).toBeGreaterThan(5_000);
    const there = (await civics(page, 'ferrypier'))[1]!;
    await camera(page, { x: there.x, z: there.z + 60, distance: 420, yaw: 0.5, tilt: 0 });
    await snap(page, 'over-the-water');
    // (From above, with no shop in the way of a press on the pier.)
    await camera(page, { x: there.x, z: there.z + 20, distance: 260, yaw: 0, tilt: 0.8 });
    await frames(page, 3);
    const p = await screen(page, there.x, there.z);
    await page.mouse.click(p.x, p.y);
    await expect(page.getByTestId('ferry-only')).toContainText('the only way over');
    await expect(page.getByTestId('depot-riders')).toContainText(/\d+ trips\/day/);
    await snap(page, 'the-pier-card');
    await shut(page);
  });

  await test.step('the season, to a cup final and its front page', async () => {
    const [stadium] = await civics(page, 'stadium');
    let final: string | undefined;
    // (Two of the six teams play for the cup. One of them is ours before long: the city backs it.)
    for (let year = 0; year < 3 && final !== 'cup'; year++) {
      await playTo(page, 10, 19, 35);
      await openCity(page, 'festivals');
      const club = page.getByTestId('club');
      await expect(club.getByTestId('match-score')).toHaveText(/^\d+–\d+$/);
      final = (await festivals(page)).report.season!.match?.final;
      if (final !== 'cup') await playTo(page, 11, 1);
    }
    expect(final).toBe('cup');
    await page.getByTestId('club').scrollIntoViewIfNeeded();
    await snap(page, 'cup-final-panel');
    await page.getByTestId('club').getByTestId('match-watch').click();
    await expect.poll(async () => (await festivals(page)).drawn.stands).toBeGreaterThan(200);
    await shut(page);
    await tidy(page);
    await camera(page, { x: stadium!.x, z: stadium!.z, distance: 230, yaw: 0.5, tilt: 0.1 });
    await frames(page, 10);
    await snap(page, 'cup-final');
    await expect.poll(async () => (await paper(page)).snapped).toBe(true);
    await playTo(page, 11, 0, 5);
    const issue = await printed(page);
    log(`the cup final: ${issue.lead.headline}`);
    expect(issue.lead.kind).toBe('match');
    await page.getByTestId('open-paper').click();
    await expect(page.locator('.paper-headline')).toHaveText(issue.lead.headline);
    await expect(page.locator('.paper-print img')).toBeVisible();
    await snap(page, 'cup-final-front-page');
    await shut(page);
  });

  await test.step('stickers won along the way, and a look worn', async () => {
    const want = [
      'firstStreet',
      'lightsOn',
      'village',
      'sandcastle',
      'shipmates',
      'castaway',
      'cutTheRibbon',
    ];
    await expect
      .poll(async () => Object.keys((await stickers(page)).record.won))
      .toEqual(expect.arrayContaining(want));
    log(`stickers: ${Object.keys((await stickers(page)).record.won).join(', ')}`);
    await page.getByTestId('open-stickers').click();
    await snap(page, 'the-sticker-book');
    await page.getByTestId('sticker-page-building').click();
    await page.getByTestId('sticker-lightsOn').click();
    await expect(page.getByTestId('sticker-close')).toContainText('Stuck in on');
    await page.getByTestId('sticker-wear-lamp-lantern').click();
    await expect(page.getByTestId('sticker-wear-lamp-lantern')).toHaveText('Take off');
    await snap(page, 'a-look-worn');
    // Its way back is in sight, under nothing.
    expect(await inSight(page, 'sticker-back')).toBe(true);
    await page.getByTestId('sticker-back').click();
    await page.getByTestId('sticker-looks-tab').click();
    await page.getByTestId('look-flag-stripes').click();
    await expect
      .poll(async () => (await stickers(page)).record.looks)
      .toEqual({ lamp: 'lamp-lantern', flag: 'flag-stripes' });
    await snap(page, 'the-looks');
    await shut(page);
    await playTo(page, 11, 20);
    await tidy(page);
    const [plaza] = await civics(page, 'plaza');
    await camera(page, { x: plaza!.x, z: plaza!.z, distance: 95, yaw: 0.6, tilt: 0 });
    await snap(page, 'lanterns-at-night');
  });

  await test.step('Town Day', async () => {
    await playTo(page, 2, 13);
    await openCity(page, 'festivals');
    await expect(page.getByTestId('festival-now')).toContainText('Town Day');
    await snap(page, 'town-day-panel');
    await page.getByTestId('festival-watch').click();
    await shut(page);
    await tidy(page);
    await running(page, () =>
      expect.poll(async () => (await festivals(page)).drawn.crowd).toBeGreaterThan(30),
    );
    const [plaza] = await civics(page, 'plaza');
    await camera(page, { x: plaza!.x, z: plaza!.z, distance: 100, yaw: 0.4, tilt: 0.1 });
    await snap(page, 'town-day');
    // Its fireworks, over the rooftops at the end; and the paper's photographer is there for them.
    await playTo(page, 2, 21, 45);
    await tidy(page);
    await camera(page, { x: plaza!.x, z: plaza!.z, distance: 280, yaw: 0.35, tilt: -0.24 });
    await running(page, async () => {
      await expect.poll(async () => (await paper(page)).snapped, { timeout: 60_000 }).toBe(true);
      await expect
        .poll(async () => (await festivals(page)).drawn.sparks, { timeout: 60_000 })
        .toBeGreaterThan(700);
    });
    await snap(page, 'town-day-fireworks');
    await playTo(page, 3, 0, 5);
    const issue = await printed(page);
    expect([issue.lead, ...issue.stories].map((x) => x.kind)).toContain('festival');
    await page.getByTestId('open-paper').click();
    await expect(page.locator('.paper-headline')).toHaveText(issue.lead.headline);
    await snap(page, 'town-day-paper');
    await shut(page);
  });

  let kept: Awaited<ReturnType<typeof everything>>;
  let slot = '';
  await test.step('a diary read, and the town saved', async () => {
    await page.getByTestId('open-people').click();
    await expect(page.getByTestId('people-card')).toHaveCount(met.length);
    await snap(page, 'the-followed');
    await page.getByTestId('people-open').first().click();
    await expect(page.getByTestId('people-diary')).toBeVisible();
    expect(await page.getByTestId('diary-entry').count()).toBeGreaterThan(5);
    await snap(page, 'a-diary');
    for (const f of (await people(page)).followed) log(`${f.name}, ${f.age}: ${f.lines.join(' / ')}`);
    await shut(page);
    await tidy(page);
    await page.getByTestId('menu-button').click();
    await page.getByTestId('pause-save').click();
    await page.getByTestId('save-name').fill('Biscuit Bay, cup winners');
    await snap(page, 'saving');
    await page.getByTestId('save-new').click();
    await expect(page.getByTestId('toast').filter({ hasText: 'Saved' }).last()).toBeVisible();
    slot = (await page.evaluate(() => window.__game!.getShell().slot))!;
    kept = await everything(page);
    log(`saved: ${JSON.stringify({ ...kept, followed: kept.followed.length })}`);
    // (Saved, the player is back at the pause menu.)
    await snap(page, 'the-postcard');
    await page.getByTestId('pause-quit').click();
    await expect(page.getByTestId('main-menu')).toBeVisible({ timeout: 120_000 });
  });

  await test.step('a second town, in the Desert, and a flash flood', async () => {
    await clickMain(page, 'main-new', { timeout: 120_000 });
    await page.getByTestId('preset-desert').click();
    await page.getByTestId('new-seed').fill(DUSTWATER.seed);
    await page.getByTestId('new-name').fill('Dustwater');
    await expect(page.getByTestId('map-facts')).toContainText('Arid');
    if (!(await page.getByTestId('new-disasters').isChecked()))
      await page.getByTestId('new-disasters').check();
    await snap(page, 'new-city-desert');
    await page.getByTestId('new-start').click();
    await inCity(page);
    // (A grid, what it needs, and a pump on the river's bank: the ground gives a desert town little.)
    const { laid: streets, end } = desertTown();
    await send(page, streets);
    for (let m = 0; m < 8 && (await state(page)).population < 1_550; m++)
      await page.evaluate(() => window.__game!.advance(720));
    await playTo(page, (Math.floor(((await state(page)).tick + 420) / 1440) + 3) % 12, 8);
    // Storms over the mesas until one sends water (three in four do).
    await expect
      .poll(
        () =>
          page.evaluate(async () => {
            const g = window.__game!;
            if (g.getWeather().sim.flash) return true;
            await g.dispatch({ type: 'cheat', cheat: 'weather', kind: 'storm', strength: 1, hours: 3 });
            await g.advance(60);
            return false;
          }),
        { timeout: 120_000 },
      )
      .toBe(true);
    await expect(page.getByTestId('toast').filter({ hasText: 'flash flood' }).first()).toContainText(
      /about \d hours/,
    );
    // (The card for the village it has become is read first: it lies over the weather's.)
    const banner = page.getByTestId('milestone-banner');
    while (await banner.count()) await banner.click({ timeout: 2_000 }).catch(() => undefined);
    await page.getByTestId('weather').click();
    await expect(page.getByTestId('weather-panel')).toContainText('Flash flood warning');
    const flash = await page.evaluate(() => window.__game!.getWeather().sim.flash!);
    await camera(page, { x: 560, z: end.z - 40, distance: 520, yaw: -0.9, tilt: 0 });
    await snap(page, 'flood-warning');
    await page.getByTestId('weather').click();
    await page.evaluate(async (at) => {
      const g = window.__game!;
      await g.advance(at - (await g.getState()).tick + 60 * 3);
    }, flash.at);
    await expect
      .poll(async () =>
        (await page.evaluate(() => window.__game!.getDisasters())).active.some((d) => d.kind === 'flood'),
      )
      .toBe(true);
    await tidy(page);
    await snap(page, 'flash-flood');
    await exported(page, 'dustwater');
    await page.getByTestId('menu-button').click();
    await page.getByTestId('pause-quit').click();
  });

  await test.step('Learn’s lesson, “City life”', async () => {
    const step = (id: string) =>
      expect(page.getByTestId('tutorial')).toHaveAttribute('data-step', id, { timeout: 60_000 });
    await clickMain(page, 'main-learn', { timeout: 120_000 });
    await page.getByTestId('lesson-citylife').scrollIntoViewIfNeeded();
    await snap(page, 'learn');
    await page.getByTestId('lesson-start-citylife').click();
    await inCity(page);
    await step('lifeIntro');
    await snap(page, 'lesson-intro');
    await page.getByTestId('tutorial-next').click();
    await step('lifeMeet');
    await page.getByTestId('open-people').click();
    await page.getByTestId('people-introduce').click();
    await page.getByTestId('person-follow').click();
    await step('lifeDiary');
    await snap(page, 'lesson-diary');
    await page.getByTestId('tutorial-next').click();
    await step('lifeFestival');
    await page.getByTestId('open-city').click();
    await page.getByTestId('city-tab-festivals').click();
    await page.getByTestId('festival-midsummer').click();
    await page.getByTestId('festival-size-small').click();
    await step('lifeFair');
    await page.getByTestId('speed-3').click();
    await step('lifeLook');
    await page.evaluate(() => window.__game!.setSpeed(0));
    await page.evaluate(() => window.__game!.advance(120));
    await snap(page, 'lesson-fair');
    await page.getByTestId('tutorial-next').click();
    await step('lifePaper');
    await playTo(page, 7, 0, 5);
    await expect.poll(async () => (await paper(page)).issues[0]?.lead.kind).toBe('festival');
    await page.getByTestId('open-paper').click();
    await step('lifeMore');
    await snap(page, 'lesson-paper');
    await page.getByTestId('tutorial-next').click();
    await step('lessonDone');
    await snap(page, 'lesson-done');
  });

  await test.step('the first town opened again: everyone is still there', async () => {
    await page.goto('./');
    await clickMain(page, 'main-load', { timeout: 120_000 });
    await expect(page.getByTestId(`slot-${slot}`)).toContainText('Biscuit Bay, cup winners');
    // (Each town on its own land: Dustwater, saved as it was left, stands on sand.)
    const land = (id: string) =>
      page.getByTestId(`slot-${id}`).locator('.savecard-pic img').getAttribute('src');
    expect(decodeURIComponent((await land('auto'))!)).toContain('#e6c48e');
    expect(decodeURIComponent((await land(slot))!)).not.toContain('#e6c48e');
    await snap(page, 'load');
    await page.getByTestId(`load-${slot}`).click();
    await inCity(page);
    await expect.poll(async () => (await paper(page)).issues.length).toBeGreaterThan(0);
    expect(await everything(page)).toEqual(kept);
    await page.getByTestId('open-people').click();
    await page.getByTestId('people-find').first().click();
    await expect(page.getByTestId('inspector')).toBeVisible();
    await snap(page, 'home-again');
    await shut(page);
    await exported(page, 'biscuit-bay');
  });
  errs.check();
});

// ————————————————————————————————————— 2–3. An iPhone, by touch —————————————————————————————————————

const tap = (page: Page, id: string) => page.getByTestId(id).first().tap();
/** A panel by its button, which on a phone is under More. */
async function sheet(page: Page, id: string): Promise<void> {
  if (!(await page.getByTestId(`open-${id}`).isVisible())) await tap(page, 'open-more');
  await tap(page, `open-${id}`);
}
const away = (page: Page) => shut(page, true);

/** Turn the camera until every one of these points is on the map, a finger's width clear of the interface. */
async function inReach(page: Page, pts: { x: number; z: number }[], distance: number) {
  const x = pts.reduce((n, p) => n + p.x, 0) / pts.length;
  const z = pts.reduce((n, p) => n + p.z, 0) / pts.length;
  for (const k of [1, 1.25, 1.6])
    for (const dz of [0, 0.1, -0.1, 0.2, -0.2, 0.3])
      for (const dx of [0, 0.1, -0.1]) {
        const d = distance * k;
        await camera(page, { x: x + dx * d, z: z + dz * d, distance: d, yaw: 0, tilt: 0.12 });
        await frames(page, 2);
        const on = [];
        for (const p of pts) on.push(await screen(page, p.x, p.z));
        const clear = await Promise.all(on.map((p) => onMap(page, p)));
        if (clear.every(Boolean)) return on;
      }
  throw new Error(`the interface is in the way of ${JSON.stringify(pts)}`);
}

for (const orient of ['portrait', 'landscape'] as Orient[])
  test.describe(`iPhone 13, ${orient}`, () => {
    test.use({ ...phoneInHand('iPhone 13', orient) });
    const upright = orient === 'portrait';
    const near = upright ? 330 : 240;

    test(`City Life’s end, ${upright ? 2 : 3}: the heart of it by touch, ${orient} @playthrough`, async ({
      page,
    }) => {
      minutes(8);
      const errs = watchErrors(page);
      await settings(page, {
        quality: 'phone',
        reportsNotice: true,
        autosaveMinutes: 0,
        timelapse: false,
        ...(inSoftware() ? { shadows: false, drawDistance: 'near' } : {}),
      });
      const { laid, avenue, sand } = plan();
      const pic = (name: string) => snap(page, `${orient}-${name}`);
      const fits = async (scope: string) =>
        expect(await phoneProblems(page, scope), `${scope}, ${orient}`).toEqual([]);

      await page.goto('./');
      await clickMain(page, 'main-new', { tap: true, timeout: 120_000 });
      await tap(page, 'preset-islands');
      await page.getByTestId('new-seed').fill(SEASIDE.seed);
      await page.getByTestId('new-name').fill('Pocket Cove');
      for (const id of ['new-disasters', 'new-tutorial']) {
        const box = page.getByTestId(id);
        if (await box.isChecked()) await box.uncheck();
      }
      await page.getByTestId('preset-islands').scrollIntoViewIfNeeded();
      await pic('new-city');
      await tap(page, 'new-start');
      await inCity(page);
      const f = await fingers(page);

      // The streets as the plan has them, and the way down to the beach drawn with a finger.
      await send(page, [
        { type: 'cheat', cheat: 'unlockAll' },
        { type: 'cheat', cheat: 'addMoney', amount: 4_000_000 },
        ...laid.home,
        ...placesOf(laid.later, 'plaza'),
        ...placesOf(laid.later, 'park_small'),
      ]);
      const z0 = avenue[0].z;
      const way = [
        { x: 168, z: z0 + 170 },
        { x: 232, z: z0 + 292 },
      ];
      const before = (await state(page)).segments;
      await tap(page, 'tool-road');
      const [a, b] = await inReach(page, way, near);
      await f.drag([a!, b!], 10);
      await expect(page.getByTestId('tool-question')).toBeVisible();
      await pic('a-road-asked');
      await answerTap(page);
      await expect.poll(async () => (await state(page)).segments).toBeGreaterThan(before);
      await tap(page, 'tool-select');

      // The first paper, from its notice; read, and shared.
      await playTo(page, 3, 0, 5);
      const first = await printed(page);
      expect(first).toMatchObject({ no: 1, name: 'The Pocket Cove Newsletter' });
      const notice = page.getByTestId('paper-notice');
      await expect(notice).toBeVisible({ timeout: 60_000 });
      await expect(notice).not.toHaveClass(/arriving/);
      await pic('paper-notice');
      await tap(page, 'paper-notice-open');
      await expect(page.locator('.paper-print img')).toBeVisible();
      await fits('[data-testid="paper-panel"]');
      await pic('paper');
      const [file] = await Promise.all([page.waitForEvent('download'), tap(page, 'paper-share')]);
      expect(file.suggestedFilename()).toBe('Pocket_Cove-paper-1.png');
      await away(page);

      // Somebody at home, met and followed.
      await playTo(page, 3, 17);
      await tidy(page);
      const home = await homeInView(page, { x: 300, z: z0 + 90 }, upright ? 130 : 100);
      await f.tap(home);
      await expect(page.getByTestId('home-people')).toBeVisible();
      await tap(page, 'home-person');
      // (No square of the browser's own over a face just tapped.)
      const flash = page.getByTestId('home-person').first();
      expect(
        await flash.evaluate((el) => getComputedStyle(el).getPropertyValue('-webkit-tap-highlight-color')),
      ).toBe('rgba(0, 0, 0, 0)');
      const friend = (await page.getByTestId('person-name').innerText()).trim();
      await fits('[data-testid="inspector"]');
      await pic('first-resident');
      await tap(page, 'person-follow');
      await expect.poll(async () => (await people(page)).followed.map((x) => x.name)).toEqual([friend]);
      await away(page);

      // A pier by finger, and the rest of the island: the boats start.
      const piers = placesOf(laid.isle, 'ferrypier');
      const at = laid.isle.indexOf(piers[0]!);
      await send(page, laid.isle.slice(0, at));
      const pier = piers[0]!;
      await camera(page, { x: pier.x, z: pier.z + 20, distance: near, yaw: 0, tilt: 0.3 });
      await pickBuilding(page, 'transit', 'ferrypier');
      const spots = [0, 6, -6, 12, -12, 18, -18].map((d): [number, number] => [
        pier.x + Math.cos(pier.angle) * d,
        pier.z + Math.sin(pier.angle) * d,
      ]);
      const spot = await holdForSpot(page, f, spots, 'the pier');
      // (One price for it, in the hint and on the bill: the ground levelled for it is in both.)
      const [price] = (await settledHint(page)).text.match(/\$[\d,]+/)!;
      await f.tap(spot);
      await expect(page.getByTestId('tool-question')).toContainText(`costs ${price}`);
      await pic('a-pier-asked');
      await answerTap(page, 'Ferry pier');
      await tap(page, 'tool-select');
      await send(page, laid.isle.slice(at + 1));
      await expect.poll(async () => (await water(page)).report.lines).toBe(1);

      // The beach, and a street fair chosen for the square, for the same hot day in July.
      await tap(page, 'tool-build');
      await tap(page, 'tool-parks');
      await tap(page, 'tool-beach');
      await expect(page.getByTestId('beach-options')).toBeVisible();
      const stroke = await inReach(page, sand.slice(0, 3), near * 1.3);
      await f.drag(stroke, 14);
      await answerTap(page, 'Lay ');
      await expect.poll(async () => (await water(page)).beach).toBeGreaterThan(6);
      await tap(page, 'tool-select');
      await playTo(page, 5, 12);
      await tidy(page);
      await sheet(page, 'city');
      await tap(page, 'city-tab-festivals');
      await tap(page, 'festival-midsummer');
      await tap(page, 'festival-size-small');
      await expect
        .poll(async () => (await festivals(page)).report.calendar.find((c) => c.id === 'midsummer')!.size)
        .toBe('small');
      await fits('[data-testid="city-panel"]');
      await pic('festival-chosen');
      await away(page);
      await send(page, [{ type: 'cheat', cheat: 'weather', kind: 'heat', strength: 1, hours: 48 }]);
      await playTo(page, 6, 14, 40);
      await tidy(page);
      await expect.poll(async () => (await water(page)).report.crowd).toBeGreaterThan(0.8);
      const middle = (await water(page)).sand!;
      await camera(page, { x: middle.x, z: middle.z, distance: upright ? 150 : 120, yaw: 0.35, tilt: 0 });
      await expect.poll(async () => (await water(page)).drawn.bathers).toBeGreaterThan(3);
      await pic('a-hot-day');
      await sheet(page, 'city');
      await tap(page, 'city-tab-festivals');
      await tap(page, 'festival-watch');
      await expect.poll(async () => (await festivals(page)).drawn.stalls).toBeGreaterThan(2);
      await running(page, () =>
        expect.poll(async () => (await festivals(page)).drawn.crowd).toBeGreaterThan(3),
      );
      await tidy(page);
      await pic('street-fair');
      // (By evening the paper's photographer has been.)
      await playTo(page, 6, 19);
      await running(page, () => expect.poll(async () => (await paper(page)).snapped).toBe(true));

      // The book: a page turned to, a sticker looked at, its lanterns worn.
      await expect.poll(async () => (await stickers(page)).record.won.lightsOn ?? 0).toBeGreaterThan(0);
      await sheet(page, 'stickers');
      await tap(page, 'sticker-page-building');
      await fits('[data-testid="stickers-panel"]');
      await pic('sticker-book');
      await tap(page, 'sticker-lightsOn');
      await tap(page, 'sticker-wear-lamp-lantern');
      await expect(page.getByTestId('sticker-wear-lamp-lantern')).toHaveText('Take off');
      await pic('a-look-worn');
      expect(await inSight(page, 'sticker-wear-lamp-lantern')).toBe(true);
      await away(page);

      // The diary, with the fair in it once the month is out.
      await playTo(page, 7, 0, 5);
      const july = await printed(page);
      expect([july.lead, ...july.stories].map((x) => x.kind)).toContain('festival');
      await sheet(page, 'people');
      await tap(page, 'people-open');
      await expect(page.getByTestId('people-diary')).toBeVisible();
      expect(await page.getByTestId('diary-entry').count()).toBeGreaterThan(1);
      await fits('[data-testid="people-panel"]');
      await pic('a-diary');
      await away(page);

      // Saved, left, and opened again.
      await tidy(page);
      await tap(page, 'menu-button');
      await tap(page, 'pause-save');
      await tap(page, 'save-new');
      await expect(page.getByTestId('toast').filter({ hasText: 'Saved' }).last()).toBeVisible();
      const slot = (await page.evaluate(() => window.__game!.getShell().slot))!;
      const kept = await everything(page);
      await tap(page, 'pause-quit');
      await clickMain(page, 'main-load', { tap: true, timeout: 120_000 });
      await pic('load');
      await tap(page, `load-${slot}`);
      await inCity(page);
      await expect.poll(async () => (await paper(page)).issues.length).toBeGreaterThan(0);
      expect(await everything(page)).toEqual(kept);
      await sheet(page, 'people');
      await tap(page, 'people-find');
      await expect(page.getByTestId('inspector')).toBeVisible();
      await pic('home-again');
      errs.check();
    });
  });

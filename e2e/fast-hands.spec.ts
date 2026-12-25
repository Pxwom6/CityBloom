import { expect, test, type Page } from '@playwright/test';
import { buildTownViaApi, openGame, serveTownViaApi, watchErrors } from './helpers';
import { fingers, phone, pickBuilding } from './phone';
import { frames, screen, settings, state } from './ui';

/**
 * Fast hands (polish, December 2026): double clicks, mashed buttons and quick changes of mind.
 *
 * What counts as an accident here: a second press on the very same spot within a double click's time
 * (these tests press again after 120 to 300 ms), both mouse buttons down at once, and a pop-up left
 * open. What doesn't, and must go on working at any speed: a press anywhere else (two houses cleared
 * one after the other, roads laid click by click), and the same button again a moment later.
 */

type Pt = { x: number; y: number };

/**
 * Two presses in one place, `gap` ms from one to the next, as a hand makes them. The times are given to
 * the browser with the presses (on a busy computer a wait of 200 ms can take 500, which is no double
 * click any more).
 */
async function twice(page: Page, p: Pt, gap = 200): Promise<void> {
  await page.mouse.move(p.x, p.y, { steps: 2 });
  await page.waitForTimeout(60);
  const cdp = await page.context().newCDPSession(page);
  const t0 = Date.now() / 1000;
  const send = (type: 'mousePressed' | 'mouseReleased', clickCount: number, ms: number) =>
    cdp.send('Input.dispatchMouseEvent', {
      type,
      ...p,
      button: 'left',
      buttons: type === 'mousePressed' ? 1 : 0,
      clickCount,
      timestamp: t0 + ms / 1000,
    });
  await send('mousePressed', 1, 0);
  await send('mouseReleased', 1, 40);
  await page.waitForTimeout(gap - 40);
  await send('mousePressed', 2, gap);
  await send('mouseReleased', 2, gap + 40);
  await cdp.detach();
}

async function middle(page: Page, testId: string): Promise<Pt> {
  const b = (await page.getByTestId(testId).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}
const twiceOn = async (page: Page, testId: string, gap = 200) => twice(page, await middle(page, testId), gap);

/** Long enough after a press that the next one can't be part of a double click. */
const later = (page: Page) => page.waitForTimeout(600);

const segments = async (page: Page) => (await state(page)).segments;
const treasury = async (page: Page) => (await state(page)).treasury;
const tool = (page: Page) => page.evaluate(() => window.__game!.getTools().active);
const screens = (page: Page) => page.evaluate(() => window.__game!.getShell().screens);
const buildings = (page: Page) => page.evaluate(() => window.__game!.getBuildings().map((b) => b.id));
const look = async (page: Page, x: number, z: number, distance: number) => {
  await page.evaluate(
    ([x, z, distance]) => window.__game!.setCamera({ x: x!, z: z!, distance: distance!, yaw: 0, tilt: 0.3 }),
    [x, z, distance],
  );
  await frames(page, 3);
};
const inspector = (page: Page) => page.getByTestId('inspector');

/** The scripted town with money and four days' growth, paused; gives the avenue's z. */
async function town(page: Page, days = 0): Promise<number> {
  await openGame(page, '&seed=x');
  await buildTownViaApi(page);
  await serveTownViaApi(page);
  await page.evaluate(() => window.__game!.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 }));
  if (days) await page.evaluate((days) => window.__game!.advance(1440 * days), days);
  return (await state(page)).highwayZ;
}

test.describe('with a mouse', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('a double click on a card or a × does nothing to the map behind it; two quick clicks on two houses clear both', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    const Z = await town(page, 4);
    await look(page, 330, Z, 560);

    // A road through houses asks first; a double click on "Build it" builds that road and no other.
    await page.keyboard.press('t');
    const a = await screen(page, 408, Z + 100);
    const b = await screen(page, 498, Z + 100);
    await page.mouse.click(a.x, a.y);
    await later(page);
    await page.mouse.move(b.x, b.y, { steps: 4 });
    const s0 = await segments(page);
    await page.mouse.click(b.x, b.y);
    await expect(page.getByTestId('tool-question')).toBeVisible();
    await twiceOn(page, 'tool-question-yes', 200);
    await expect.poll(() => segments(page)).toBeGreaterThan(s0);
    await later(page);
    await page.keyboard.press('u');
    await expect.poll(() => segments(page), 'one Undo takes back all that was built').toBe(s0);
    await page.keyboard.press('h');

    // Two clicks 200 ms apart on one house clear that house; on two houses, both.
    await look(page, 190, Z + 150, 520);
    await page.keyboard.press('b');
    // Homes south of the avenue that nothing of the interface (a notice, say) stands over.
    const homes = () =>
      page.evaluate((z) => {
        const g = window.__game!;
        return g.getBuildings().filter((b) => {
          if (b.z <= z + 40 || b.x >= 300) return false;
          const p = g.worldToScreen(b.x, b.z);
          return document.elementFromPoint(p.x, p.y)?.tagName === 'CANVAS';
        });
      }, Z);
    const south = await homes();
    const house = south[Math.floor(south.length / 2)]!;
    const n0 = (await buildings(page)).length;
    await twice(page, await screen(page, house.x, house.z), 220);
    await expect.poll(async () => (await buildings(page)).length).toBeLessThan(n0);
    await later(page);
    expect((await buildings(page)).length, 'a double click clears one house').toBe(n0 - 1);

    const left = await homes();
    // Two that are clear of each other on the slanted view.
    const one = left[0]!;
    const two = left.find((b) => Math.hypot(b.x - one.x, b.z - one.z) > 60)!;
    const p1 = await screen(page, one.x, one.z);
    const p2 = await screen(page, two.x, two.z);
    await page.mouse.click(p1.x, p1.y);
    await page.waitForTimeout(80);
    await page.mouse.click(p2.x, p2.y);
    await expect.poll(async () => (await buildings(page)).length, 'both houses went').toBe(n0 - 3);

    // The Budget's × with a house under it: the double click closes the panel and that is all.
    await page.keyboard.press('m');
    await expect(page.getByTestId('budget')).toBeVisible();
    const close = (await page.getByTestId('budget').getByRole('button', { name: 'Close' }).boundingBox())!;
    const x = { x: close.x + close.width / 2, y: close.y + close.height / 2 };
    // Slide the camera until a house stands right under the button.
    const houseUnder = () => page.evaluate((x) => window.__game!.pickAt(x.x, x.y)?.kind, x);
    for (const house of left.filter((b) => b.id !== one.id && b.id !== two.id)) {
      const cam = { x: house.x, z: house.z };
      for (let k = 0; k < 20; k++) {
        await look(page, cam.x, cam.z, 420);
        const p = await screen(page, house.x, house.z);
        const east = await screen(page, house.x + 10, house.z);
        if (Math.hypot(p.x - x.x, p.y - x.y) < 3) break;
        const metres = 10 / (east.x - p.x);
        cam.x += (p.x - x.x) * metres * 0.8;
        cam.z += (p.y - x.y) * metres;
      }
      if ((await houseUnder()) === 'building') break;
    }
    expect(await houseUnder(), 'a house under the ×').toBe('building');
    const n1 = (await buildings(page)).length;
    await twice(page, x, 180);
    await expect(page.getByTestId('budget')).toHaveCount(0);
    await later(page);
    expect((await buildings(page)).length, 'the house under the × stands').toBe(n1);
    // A click there now, on its own, is the bulldozer's again.
    await page.mouse.click(x.x, x.y);
    await expect.poll(async () => (await buildings(page)).length).toBe(n1 - 1);
    errs.check();
  });

  test('a double click on a tool, a map menu or a panel leaves it out; a × closes for good; pressed again later they go away', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errs = watchErrors(page);
    await town(page);
    await page.evaluate(() => window.__game!.setSpeed(1));

    for (const [id, active] of [
      ['tool-road', 'road'],
      ['tool-zone', 'zone'],
      ['tool-power', 'place'],
      ['tool-bulldoze', 'bulldoze'],
    ] as const) {
      await twiceOn(page, id, 200);
      await later(page);
      expect(await tool(page), `${id}, double-clicked`).toBe(active);
      await page.getByTestId(id).click();
      await expect.poll(() => tool(page), { message: `${id}, pressed again later` }).toBe('select');
      await later(page);
    }
    for (const [id, menu] of [
      ['tool-maps', 'maps-menu'],
      ['tool-disasters', 'disasters-menu'],
      ['weather', 'weather-panel'],
      ['open-budget', 'budget'],
      ['open-region', 'region-panel'],
    ] as const) {
      await twiceOn(page, id, 200);
      await later(page);
      await expect(page.getByTestId(menu), `${id}, double-clicked`).toBeVisible();
      await page.getByTestId(id).click();
      await expect(page.getByTestId(menu), `${id}, pressed again later`).toHaveCount(0);
      await later(page);
    }

    // Every panel's ×, double-clicked at three speeds.
    for (const id of ['advisors', 'city', 'notifications', 'region', 'history', 'budget'])
      for (const gap of [120, 180, 260]) {
        await page.getByTestId(`open-${id}`).click();
        const panel = page.locator('#ui aside.panel');
        await expect(panel).toHaveCount(1);
        await later(page);
        const box = (await panel.getByRole('button', { name: 'Close' }).first().boundingBox())!;
        await twice(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, gap);
        await later(page);
        await expect(panel, `${id}'s ×, ${gap} ms apart`).toHaveCount(0);
        expect(await tool(page)).toBe('select');
      }

    // A speed button twice is that speed.
    await twiceOn(page, 'speed-3', 150);
    await expect(page.getByTestId('speed-3')).toHaveClass(/active/);
    errs.check();
  });

  test('a double click takes one loan, lays the track once and builds one roundabout', async ({ page }) => {
    test.setTimeout(240_000);
    const errs = watchErrors(page);
    const Z = await town(page);
    await look(page, 300, Z, 560);
    await page.getByTestId('open-budget').click();
    await page.getByTestId('budget-tab-loans').click();
    await later(page);
    const m0 = await treasury(page);
    await twiceOn(page, 'loan-25000', 160);
    await later(page);
    expect(await treasury(page)).toBe(m0 + 25_000);
    await expect(page.locator('.loan')).toHaveCount(1);
    // A second loan on purpose is a second click a moment later.
    await page.getByTestId('loan-25000').click();
    await expect(page.locator('.loan')).toHaveCount(2);
    await page.keyboard.press('Escape');

    const street = await screen(page, 408, Z - 100);
    await page.mouse.click(street.x, street.y);
    await expect(page.getByTestId('tram-lay')).toBeVisible();
    await later(page);
    const m1 = await treasury(page);
    await twiceOn(page, 'tram-lay', 220);
    await later(page);
    expect((await page.evaluate((z) => window.__game!.segmentAt(408, z), Z - 100))!.tram).toBe(true);
    const paid = m1 - (await treasury(page));
    expect(paid).toBeGreaterThan(1000);
    await expect(page.getByTestId('tram-remove')).toBeEnabled();
    // Taking it up on purpose still works.
    await page.getByTestId('tram-remove').click();
    await expect(page.getByTestId('tram-lay')).toBeVisible();

    await later(page);
    await twice(
      page,
      await (async () => {
        const b = (await page.getByTestId('add-roundabout').first().boundingBox())!;
        return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      })(),
      200,
    );
    await later(page);
    expect((await page.evaluate((z) => window.__game!.junctionAt(408, z), Z))!.kind).toBe('roundabout');
    errs.check();
  });

  test('a double click sells one issue of war bonds and buys one stake', async ({ page }) => {
    test.setTimeout(180_000);
    const errs = watchErrors(page);
    await openGame(page, '&rivals=1');
    await page.evaluate(async () => {
      const g = window.__game!;
      await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      await g.advance(60);
      g.openPanel('war');
    });
    await page.getByTestId('war-tab-economy').click();
    await later(page);
    const m0 = await treasury(page);
    await twiceOn(page, 'issue-bond-40000', 200);
    await later(page);
    expect(await treasury(page)).toBe(m0 + 40_000);
    await expect(page.locator('[data-testid^="bond-"]')).toHaveCount(1);
    await page.getByTestId('issue-bond-40000').click();
    await expect(page.locator('[data-testid^="bond-"]')).toHaveCount(2);

    // The Trade tab's buttons are the same: one stake bought, and another a moment later.
    await page.getByTestId('war-tab-trade').click();
    const buy = page.locator('[data-testid^="trade-buy-"]:not([data-testid*="why"]):enabled').first();
    const id = (await buy.getAttribute('data-testid'))!.replace('trade-buy-', '');
    await buy.scrollIntoViewIfNeeded();
    await later(page);
    await twiceOn(page, `trade-buy-${id}`, 200);
    await later(page);
    await expect(page.getByTestId(`trade-stake-${id}`)).toContainText('You hold 5%');
    await page.getByTestId(`trade-buy-${id}`).click();
    await expect(page.getByTestId(`trade-stake-${id}`)).toContainText('You hold 10%');
    errs.check();
  });

  test('both mouse buttons: the brush stops with the left one, and a right click takes a drag back', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errs = watchErrors(page);
    const Z = await town(page);
    await look(page, 330, Z, 560);

    // Terrain: left down, right down, left up, right up; then nothing is held and nothing is dug.
    await page.keyboard.press('Shift+T');
    const open = await screen(page, 120, Z - 260);
    await page.mouse.move(open.x, open.y, { steps: 2 });
    await page.mouse.down();
    await page.waitForTimeout(500);
    await page.mouse.down({ button: 'right' });
    await page.waitForTimeout(100);
    await page.mouse.up();
    await page.mouse.up({ button: 'right' });
    await page.waitForTimeout(500);
    const m0 = await treasury(page);
    await page.waitForTimeout(2000);
    expect(await treasury(page), 'nothing is held down').toBe(m0);
    expect(await tool(page), 'the tool is still out').toBe('terrain');

    // Dezone: the same presses, then the mouse moves over the homes.
    await page.keyboard.press('v');
    const from = await screen(page, 60, Z - 100);
    await page.mouse.move(from.x, from.y, { steps: 2 });
    await page.mouse.down();
    await page.mouse.down({ button: 'right' });
    await page.mouse.up();
    await page.mouse.up({ button: 'right' });
    await page.waitForTimeout(400);
    const homes = async () => (await state(page)).zoned.R;
    const r0 = await homes();
    const to = await screen(page, 460, Z - 100);
    await page.mouse.move(to.x, to.y, { steps: 12 });
    await page.waitForTimeout(400);
    expect(await homes(), 'moving the mouse paints nothing').toBe(r0);

    // The left button let go of while the middle one is still down ends the stroke too.
    await page.mouse.move(from.x, from.y, { steps: 2 });
    await page.mouse.down();
    await page.mouse.down({ button: 'middle' });
    await page.mouse.up();
    await page.waitForTimeout(300);
    const r1 = await homes();
    await page.mouse.move(to.x, to.y, { steps: 12 });
    await page.mouse.up({ button: 'middle' });
    await page.waitForTimeout(400);
    expect(await homes()).toBe(r1);

    // A road dragged out, then a right click: nothing is built when the left button comes up.
    await page.keyboard.press('t');
    const a = await screen(page, 216, Z - 160);
    const b = await screen(page, 216, Z - 250);
    const drag = async (cancel: boolean) => {
      await page.mouse.move(a.x, a.y, { steps: 2 });
      await page.mouse.down();
      await page.mouse.move(b.x, b.y, { steps: 6 });
      if (cancel) {
        await page.mouse.down({ button: 'right' });
        await page.mouse.up({ button: 'right' });
      }
      await page.mouse.up();
      await page.waitForTimeout(600);
    };
    const s0 = await segments(page);
    await drag(true);
    expect(await segments(page), 'cancelled with a right click').toBe(s0);
    expect(await tool(page)).toBe('road');
    await drag(false);
    expect(await segments(page), 'the same drag without one').toBe(s0 + 1);
    errs.check();
  });

  test('undo takes the road pen back too, and a road keeps its panel when another joins it', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errs = watchErrors(page);
    const Z = await town(page);
    await look(page, 300, Z - 60, 560);

    await page.keyboard.press('t');
    const p1 = await screen(page, 216, Z - 160);
    const p2 = await screen(page, 216, Z - 260);
    const p3 = await screen(page, 330, Z - 260);
    const s0 = await segments(page);
    await page.mouse.click(p1.x, p1.y);
    await page.mouse.move(p2.x, p2.y, { steps: 3 });
    await page.waitForTimeout(200);
    await page.mouse.click(p2.x, p2.y);
    await expect.poll(() => segments(page)).toBe(s0 + 1);
    await page.keyboard.press('u');
    await expect.poll(() => segments(page)).toBe(s0);
    await page.mouse.move(p3.x, p3.y, { steps: 3 });
    await page.waitForTimeout(300);
    await expect(page.getByTestId('tool-hint')).not.toContainText("Doesn't join any road");
    await page.mouse.click(p3.x, p3.y);
    await expect.poll(() => segments(page)).toBeGreaterThan(s0);
    expect((await page.evaluate(() => window.__game!.getRoadIslands())).islands).toEqual([]);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    // Laying roads click by click, as fast as a hand goes, still builds each one.
    await look(page, 330, Z - 330, 560);
    await page.keyboard.press('t');
    const s1 = await segments(page);
    for (const [x, z] of [
      [408, Z - 160],
      [408, Z - 330],
      [300, Z - 330],
      [300, Z - 440],
    ] as const) {
      const p = await screen(page, x, z);
      await page.mouse.move(p.x, p.y);
      await page.mouse.click(p.x, p.y);
      await page.waitForTimeout(150);
    }
    await expect.poll(() => segments(page)).toBeGreaterThanOrEqual(s1 + 3);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');

    // A road's panel is about that road, joined in the middle or not.
    await look(page, 300, Z, 560);
    const mid = await screen(page, 312, Z + 130);
    await page.mouse.click(mid.x, mid.y);
    await expect(inspector(page)).toBeVisible();
    const name = (await inspector(page).getByRole('heading', { level: 2 }).innerText()).trim();
    const s2 = await segments(page);
    await page.keyboard.press('t');
    // (West of it: the landfill stands to the east, and a road can't be drawn through that any more.)
    const j = await screen(page, 312, Z + 80);
    const k = await screen(page, 264, Z + 80);
    await page.mouse.move(j.x, j.y, { steps: 2 });
    await page.mouse.down();
    await page.mouse.move(k.x, k.y, { steps: 6 });
    await page.waitForTimeout(200);
    await page.mouse.up();
    await expect.poll(() => segments(page)).toBeGreaterThan(s2);
    await later(page);
    await expect(inspector(page).getByRole('heading', { level: 2 }).first()).toHaveText(name);
    // Taking the join back leaves the panel on the road as well.
    await page.keyboard.press('u');
    await expect.poll(() => segments(page)).toBe(s2);
    await later(page);
    await expect(inspector(page).getByRole('heading', { level: 2 }).first()).toHaveText(name);
    errs.check();
  });

  test('a moved slider keeps only the arrow keys; Escape and a press on the map close a pop-up first', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errs = watchErrors(page);
    const Z = await town(page);
    await look(page, 300, Z, 560);
    await page.getByTestId('open-budget').click();
    await page.getByTestId('budget-tab-taxes').click();
    const slider = page.getByTestId('tax-R0');
    const b = (await slider.boundingBox())!;
    await page.mouse.click(b.x + b.width * 0.6, b.y + b.height / 2);
    await page.evaluate(() => window.__game!.setSpeed(1));
    await page.keyboard.press('Space');
    await expect(page.getByTestId('speed-0')).toHaveClass(/active/);
    const rate = await slider.inputValue();
    await page.keyboard.press('ArrowRight');
    await expect.poll(() => slider.inputValue(), 'an arrow still moves the slider').not.toBe(rate);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('budget')).toHaveCount(0);
    expect(await screens(page)).toEqual([]);

    await page.keyboard.press('z');
    const brush = page.getByTestId('zone-options').locator('input[type=range]');
    const bb = (await brush.boundingBox())!;
    await page.mouse.click(bb.x + bb.width * 0.7, bb.y + bb.height / 2);
    await page.keyboard.press('x');
    await expect(page.getByTestId('zone-C')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Escape');
    await expect.poll(() => tool(page)).toBe('select');

    for (const [button, menu] of [
      ['tool-maps', 'maps-menu'],
      ['tool-disasters', 'disasters-menu'],
      ['weather', 'weather-panel'],
    ] as const) {
      await page.getByTestId(button).click();
      await expect(page.getByTestId(menu)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.getByTestId(menu)).toHaveCount(0);
      expect(await screens(page), 'no pause menu').toEqual([]);
      await later(page);
      await page.getByTestId(button).click();
      await expect(page.getByTestId(menu)).toBeVisible();
      const p = await screen(page, 60, Z - 300);
      await page.mouse.click(p.x, p.y);
      await expect(page.getByTestId(menu), 'a press on the map').toHaveCount(0);
      await later(page);
    }
    // One pop-up at a time: opening another puts the first away.
    await page.getByTestId('weather').click();
    await page.getByTestId('tool-maps').click();
    await expect(page.getByTestId('maps-menu')).toBeVisible();
    await expect(page.getByTestId('weather-panel')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect.poll(() => screens(page)).toEqual(['pause']);
    errs.check();
  });

  test('behind a scenario’s brief the keys do nothing to the city; Enter begins it', async ({ page }) => {
    test.setTimeout(240_000);
    const errs = watchErrors(page);
    await settings(page);
    await page.goto('./?scenario=holdline');
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
    const brief = page.getByTestId('scenario-brief');
    await expect(brief).toBeVisible();
    const t0 = (await state(page)).tick;
    for (const key of ['3', '1', 't', 'm', 'u']) await page.keyboard.press(key);
    await page.waitForTimeout(1000);
    expect((await state(page)).tick, 'the clock waits for Begin').toBe(t0);
    expect(await tool(page)).toBe('select');
    await expect(page.getByTestId('budget')).toHaveCount(0);
    await expect(brief).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(brief).toHaveCount(0);
    await expect.poll(async () => (await state(page)).tick).toBeGreaterThan(t0);
    expect(await screens(page)).toEqual([]);

    // Escape puts the brief away too, with the clock still stopped and no menu on top.
    await page.goto('./?scenario=holdline');
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
    await expect(brief).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(brief).toHaveCount(0);
    expect(await screens(page)).toEqual([]);
    await expect(page.getByTestId('speed-0')).toHaveClass(/active/);

    // The bankruptcy card is another: the keys wait behind it, and Escape is the way to the menu.
    await openGame(page);
    await page.evaluate(async () => {
      const g = window.__game!;
      const s = await g.getState();
      await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: -s.treasury - 200_000 });
      await g.advance(60 * 51);
    });
    await expect(page.getByTestId('bankrupt')).toBeVisible();
    for (const key of ['t', 'm']) await page.keyboard.press(key);
    expect(await tool(page)).toBe('select');
    await expect(page.getByTestId('budget')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect.poll(() => screens(page)).toEqual(['pause']);
    errs.check();
  });
});

test.describe('on a phone', () => {
  test.use(phone('iPhone 13', 'portrait'));

  test('a double tap on "Build it" builds one; the terrain question goes with its tool; Back closes the sheet that is open', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await settings(page, { reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near' });
    const Z = await town(page);
    await look(page, 200, Z, 520);
    const f = await fingers(page);
    const question = page.getByTestId('tool-question');
    // (The times go with the touches, as in `twice`.)
    const cdp = await page.context().newCDPSession(page);
    const doubleTap = async (p: Pt, gap = 200) => {
      const t0 = Date.now() / 1000;
      const send = (type: 'touchStart' | 'touchEnd', ms: number) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchStart' ? [{ ...p, id: 1, radiusX: 3, radiusY: 3, force: 1 }] : [],
          timestamp: t0 + ms / 1000,
        });
      await send('touchStart', 0);
      await send('touchEnd', 40);
      await page.waitForTimeout(gap - 40);
      await send('touchStart', gap);
      await send('touchEnd', gap + 40);
    };

    // Two taps on a tool of the bar leave it out; two on Build, More and Maps leave the sheet open.
    await doubleTap(await middle(page, 'tool-road'));
    await later(page);
    expect(await tool(page)).toBe('road');
    await page.getByTestId('tool-select').tap();
    for (const [button, sheet] of [
      ['tool-build', 'build-sheet'],
      ['tool-more', 'more-sheet'],
      ['tool-maps', 'maps-menu'],
      ['open-more', 'topbar-panels'],
      ['weather', 'weather-panel'],
    ] as const) {
      await later(page);
      await doubleTap(await middle(page, button));
      await later(page);
      await expect(page.getByTestId(sheet), `${button}, double-tapped`).toBeVisible();
      // Back closes it, and nothing else.
      await page.goBack();
      await expect(page.getByTestId(sheet), `Back with ${sheet} open`).toBeHidden();
      expect(await screens(page), `Back with ${sheet} open`).toEqual([]);
    }

    // One fire station for a double tap on its card.
    await later(page);
    await pickBuilding(page, 'fire', 'firestation');
    const count = () =>
      page.evaluate(() => window.__game!.getCivics().filter((c) => c.def === 'firestation').length);
    const n0 = await count();
    for (const [x, z] of [
      [150, Z - 180],
      [168, Z - 190],
      [264, Z - 180],
      [100, Z - 180],
      [340, Z - 190],
    ] as const) {
      const p = await screen(page, x, z);
      if (p.y < 130 || p.x < 20 || p.x > 370) continue;
      await f.tap(p);
      await page.waitForTimeout(900);
      if (await question.count()) break;
    }
    await expect(question).toContainText('costs');
    await doubleTap(await middle(page, 'tool-question-yes'));
    await later(page);
    await later(page);
    expect(await count()).toBe(n0 + 1);
    await expect(question, 'no second station is asked about').toHaveCount(0);
    await page.getByTestId('tool-select').tap();

    // A terrain stroke's question goes when another tool comes out.
    await later(page);
    await page.getByTestId('tool-more').tap();
    await page.getByTestId('tool-terrain').tap();
    await later(page);
    await f.drag(
      [
        { x: 150, y: 260 },
        { x: 230, y: 270 },
      ],
      8,
    );
    await expect(question).toContainText('this stroke costs');
    await page.getByTestId('tool-zone').tap();
    await expect(question).toHaveCount(0);
    errs.check();
  });
});

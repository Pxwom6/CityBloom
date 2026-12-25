import { expect, test, type Page } from '@playwright/test';
import { covered } from '../scripts/dev/covered.mjs';
import { auditButtons, auditText, closeContextsAfterEach, newContext, shot, watchErrors } from './helpers';
import { phone, phoneProblems, phoneShot, type Orient } from './phone';
import { frames, settings } from './ui';
import { changed, picture, town } from './wear';

/**
 * Dressing up: something put up on the whole city or on one district, chosen as a player would, beside the colours:
 * with a mouse and keys on a laptop, and by touch on a phone held both ways. What does it is fetched only once
 * somebody looks at the cards; a card pressed shows on the town at once and comes down again; kept, it is the city's,
 * undone like other work, there after a save and a reload, and seen by everybody in a shared city.
 */
closeContextsAfterEach();

const dress = (page: Page) => page.evaluate(() => window.__game!.getDress());
/** Every building with its new things up, and drawn with them. */
async function up(page: Page, set: string): Promise<void> {
  await expect
    .poll(
      async () => {
        const d = await dress(page);
        return !d.busy && (d.worn[set] ?? 0) > 0;
      },
      { timeout: 180_000 },
    )
    .toBe(true);
  await frames(page, 8);
}

test('dressed for a season, by mouse and keys, over any colours', async ({ page }) => {
  test.setTimeout(900_000);
  const errs = watchErrors(page);
  const fetched: string[] = [];
  page.on('request', (r) => /\/(late-)?dress-[^/]*\.js/.test(r.url()) && fetched.push(r.url()));
  await town(page);
  const clip = { x: 460, y: 120, width: 640, height: 520 };
  const bare = await picture(page, clip);
  expect(await dress(page)).toMatchObject({ city: null, trial: null, worn: { none: expect.any(Number) } });
  expect(fetched, 'an undressed city asks for none of it').toEqual([]);

  await page.getByTestId('open-city').click();
  await page.getByTestId('city-tab-paint').click();
  await page.getByTestId('wear-dress').click();
  await expect(page.locator('.paint-card')).toHaveCount(7);
  await expect(page.locator('.paint-picture > img')).toHaveCount(6, { timeout: 60_000 });
  await expect(page.locator('.dress-round img')).toHaveCount(4);
  await expect(page.getByTestId('dress-none')).toHaveAttribute('aria-checked', 'true');
  expect(fetched.length).toBeGreaterThan(0);
  expect(await auditButtons(page, 'dressing up')).toEqual([]);
  expect(await auditText(page, 'dressing up', '[data-testid=city-panel]')).toEqual([]);
  await shot(page, 'dress-cards');

  // Tried on: the town behind has it up, and the city doesn't have it yet.
  await page.getByTestId('dress-fete').click();
  await up(page, 'fete');
  expect(await dress(page)).toMatchObject({ city: null, trial: { dress: 'fete' } });
  const fete = await picture(page, clip);
  expect(await changed(page, bare, fete)).toBeGreaterThan(0.004);
  await shot(page, 'dress-trying');
  // By keys: along to the next, and off again.
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('dress-lanterns')).toBeFocused();
  await up(page, 'lanterns');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dress-foot')).toHaveCount(0);
  await up(page, 'none');
  expect(await changed(page, bare, await picture(page, clip))).toBeLessThan(0.002);
  // A trial left behind is no choice.
  await page.getByTestId('dress-spooky').click();
  await up(page, 'spooky');
  await page.getByTestId('wear-paint').click();
  await up(page, 'none');
  expect(await dress(page)).toMatchObject({ city: null, trial: null });

  // Colours kept, then dressed up over them; each undone by itself.
  await page.getByTestId('paint-paper').click();
  await page.getByTestId('paint-keep').click();
  await page.getByTestId('wear-dress').click();
  await page.getByTestId('dress-winter').click();
  await page.getByTestId('dress-keep').click();
  await expect.poll(async () => (await dress(page)).city).toBe('winter');
  await expect(page.getByTestId('dress-winter')).toContainText('On now');
  await up(page, 'winter');
  expect(await page.evaluate(() => window.__game!.getPaint().city)).toBe('paper');
  await page.getByTestId('tool-undo').click();
  await expect.poll(async () => (await dress(page)).city).toBeNull();
  expect(await page.evaluate(() => window.__game!.getPaint().city)).toBe('paper');
  await page.getByTestId('tool-redo').click();
  await expect.poll(async () => (await dress(page)).city).toBe('winter');

  // By the season: whatever the city's own month brings.
  await page.getByTestId('dress-season').click();
  await page.getByTestId('dress-keep').click();
  await expect.poll(async () => (await dress(page)).city).toBe('season');
  const { season } = await dress(page);
  await up(page, season);
  expect(Object.keys((await dress(page)).worn)).toContain(season);

  // Saved, loaded, and up from the first look.
  await page.keyboard.press('Escape');
  await page.getByTestId('menu-button').click();
  await page.getByTestId('menu-save').click();
  await expect(page.getByTestId('toast').filter({ hasText: 'Saved' }).last()).toBeVisible();
  const { worn } = await dress(page);
  await page.goto('./?load=quick&paused=1');
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 90_000 });
  await frames(page, 4);
  expect(await dress(page)).toEqual({ city: 'season', trial: null, season, busy: false, worn });
  errs.check();
});

for (const orient of ['landscape', 'portrait'] as Orient[])
  test.describe(`iPhone 13 ${orient}`, () => {
    test.use({ ...phone('iPhone 13', orient) });
    test('the city dressed one way and a district another, by touch', async ({ page }) => {
      test.setTimeout(900_000);
      const errs = watchErrors(page);
      const at = await town(page, { quality: 'phone', shadows: false, drawDistance: 'near' });
      await page.getByTestId('open-more').tap();
      await page.getByTestId('open-city').tap();
      await page.getByTestId('city-tab-paint').tap();
      await page.getByTestId('wear-dress').tap();
      await expect(page.locator('.paint-picture > img')).toHaveCount(6, { timeout: 60_000 });
      expect(await phoneProblems(page, '[data-testid=city-panel]')).toEqual([]);
      await phoneShot(page, `dress-${orient}-cards`);

      await page.getByTestId('dress-fete').tap();
      await up(page, 'fete');
      expect((await dress(page)).city).toBeNull();
      // The card tried on is whole, and so are the two buttons.
      const clear = async (card: string) => {
        const foot = (await page.getByTestId('dress-foot').boundingBox())!;
        const b = (await page.getByTestId(card).boundingBox())!;
        expect(b.y + b.height, card).toBeLessThanOrEqual(foot.y + 1);
      };
      await clear('dress-fete');
      expect(await phoneProblems(page, '[data-testid=city-panel]')).toEqual([]);
      await phoneShot(page, `dress-${orient}-trying`);
      await page.getByTestId('dress-back').tap();
      await up(page, 'none');
      await page.getByTestId('dress-winter').tap();
      await page.getByTestId('dress-keep').tap();
      await expect.poll(async () => (await dress(page)).city).toBe('winter');
      expect(await page.evaluate(covered)).toEqual([]);

      const id = await page.evaluate(async (p) => {
        const g = window.__game!;
        const r = await g.dispatch({ type: 'createDistrict', name: 'Harbour' });
        const district = r.ok ? r.created![0]! : 0;
        await g.dispatch({
          type: 'paintDistrict',
          district,
          area: { kind: 'brush', points: [{ x: p.x + 60, z: p.z }], radius: 60 },
        });
        return district;
      }, at);
      await page.getByTestId('paint-districts').tap();
      await page.getByTestId(`district-${id}`).tap();
      await expect(page.getByTestId('district-dress-now')).toHaveText('Winter lights');
      await page.getByTestId('district-paint-open').tap();
      await page.getByTestId('wear-dress').tap();
      await expect(page.getByTestId('dress-city')).toHaveAttribute('aria-checked', 'true');
      await page.getByTestId('dress-spooky').tap();
      await up(page, 'spooky');
      expect((await dress(page)).worn).toMatchObject({
        winter: expect.any(Number),
        spooky: expect.any(Number),
      });
      await clear('dress-spooky');
      await phoneShot(page, `dress-${orient}-district`);
      await page.getByTestId('dress-keep').tap();
      const own = () => page.evaluate(() => window.__game!.getDistricts().list[0]!.dress ?? null);
      await expect.poll(own).toBe('spooky');
      await page.getByTestId('tool-undo').tap();
      await expect.poll(own).toBeNull();
      expect((await dress(page)).city).toBe('winter');
      errs.check();
    });
  });

test('in a shared city everybody sees what was put up, and nobody what is being tried', async ({
  browser,
}) => {
  test.setTimeout(900_000);
  const [ada, sam] = await Promise.all(
    ['Ada', 'Sam'].map(async (name, color) => {
      const context = await newContext(browser, { viewport: { width: 1100, height: 720 } });
      await context.addInitScript(
        ([name, color]) => localStorage.setItem('citybloom.player', JSON.stringify({ name, color })),
        [name, color] as const,
      );
      return context.newPage();
    }),
  );
  const cards = async (page: Page) => {
    // (With a room's button in it the top bar may be too full for this one.)
    if (!(await page.getByTestId('open-city').isVisible())) await page.getByTestId('open-more').click();
    await page.getByTestId('open-city').click({ timeout: 20_000 });
    await page.getByTestId('city-tab-paint').click();
    await page.getByTestId('wear-dress').click();
  };
  const net = (page: Page) => page.evaluate(() => window.__game!.getNet());
  await town(ada!, { quality: 'low' });
  await ada!.keyboard.press('Escape');
  await ada!.getByTestId('pause-invite').click();
  await expect.poll(async () => (await net(ada!))?.state, { timeout: 60_000 }).toBe('playing');
  await ada!.getByTestId('room-panel').getByRole('button', { name: 'Close' }).click();
  await settings(sam!, { quality: 'low', reportsNotice: true });
  await sam!.goto(`./?join=${(await net(ada!))!.code}`);
  await sam!.waitForFunction(() => window.__game?.ready === true && !!window.__game.getNet(), null, {
    timeout: 120_000,
  });
  await expect.poll(async () => (await net(sam!))?.state, { timeout: 90_000 }).toBe('playing');

  await cards(ada!);
  await ada!.getByTestId('dress-lanterns').click();
  await up(ada!, 'lanterns');
  expect(await dress(sam!)).toMatchObject({ city: null, trial: null });
  expect(Object.keys((await dress(sam!)).worn)).toEqual(['none']);
  await ada!.getByTestId('dress-keep').click();
  await expect.poll(async () => (await dress(sam!)).city, { timeout: 30_000 }).toBe('lanterns');
  // (Sam never opened the cards: his page fetches what it needs as the city changes.)
  await up(sam!, 'lanterns');

  // Ada keeps the city's rules to herself: Sam may still try one, but not keep it, and is told why.
  const id = (await net(sam!))!.you;
  await ada!.getByTestId('room-chip').click();
  await ada!.getByTestId(`room-perms-${id}`).click();
  await ada!.getByTestId(`perm-${id}-policies`).click();
  await expect(ada!.getByTestId(`perm-${id}-policies`)).not.toBeChecked();
  await cards(ada!);
  await ada!.getByTestId('dress-winter').click();
  await ada!.getByTestId('dress-keep').click();
  await expect.poll(async () => (await dress(sam!)).city, { timeout: 30_000 }).toBe('winter');
  await cards(sam!);
  await sam!.getByTestId('dress-spooky').click();
  await sam!.getByTestId('dress-keep').click();
  await expect(sam!.getByTestId('toast').filter({ hasText: /hasn.t let you dress up the city/ })).toHaveCount(
    1,
  );
  await up(sam!, 'winter');
  expect(await dress(sam!)).toMatchObject({ city: 'winter', trial: null });
});

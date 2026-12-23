import { expect, test, type Browser, type Page } from '@playwright/test';
import { lifeReady } from '../src/data/cityLife';
import { buildTownViaApi, closeContextsAfterEach, newContext, openGame, shot, watchErrors } from './helpers';

/**
 * City Life in one city with several players, online and peer-to-peer: a guest chooses a festival in the
 * City panel and the host sees it chosen; the host keeps the choice to herself and the guest is told so; both
 * paint the beach at once and undo their own; the fair opens for everyone, once, and for a friend who joins
 * in the middle of it; and the city is the same on every page.
 */
closeContextsAfterEach();
test.skip(!lifeReady('festivals') || !lifeReady('water'), 'City Life is off in this build');

async function player(browser: Browser, name: string, color: number): Promise<{ page: Page; check(): void }> {
  const ctx = await newContext(browser, { viewport: { width: 1180, height: 720 } });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const key = 'citybloom.settings';
      const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
      localStorage.setItem(key, JSON.stringify({ ...s, tips: false, graphicsChecked: true, quality: 'low' }));
    },
    [name, color] as const,
  );
  const page = await ctx.newPage();
  return { page, check: watchErrors(page).check };
}

const net = (page: Page) => page.evaluate(() => window.__game!.getNet());
const festivals = (page: Page) => page.evaluate(() => window.__game!.getFestivals());
const beach = (page: Page) => page.evaluate(async () => (await window.__game!.getWaterLife()).report.beach);
const size = async (page: Page, id: string) =>
  (await festivals(page)).report.calendar.find((c) => c.id === id)!.size;
/** The notices a page has had that say something. */
const heard = (page: Page, text: string) =>
  page.evaluate(
    (text) =>
      window
        .__game!.getNotices()
        .filter((n) => n.text.includes(text))
        .map((n) => n.count),
    text,
  );

async function join(page: Page, invite: string): Promise<void> {
  await page.goto(`./?join=${invite}`);
  await page.waitForFunction(() => window.__game?.ready === true && !!window.__game.getNet(), null, {
    timeout: 120_000,
  });
  await expect.poll(async () => (await net(page))?.state, { timeout: 90_000 }).toBe('playing');
}

/** Stand still at the same tick, and compare. */
async function inStep(host: Page, pages: Page[], when: string): Promise<void> {
  await host.getByTestId('speed-0').click();
  await expect.poll(async () => (await net(host))!.speed).toBe(0);
  await expect
    .poll(
      async () => {
        const all = await Promise.all(pages.map(net));
        return all.every((n) => n!.tick === all[0]!.allowed && n!.allowed === all[0]!.allowed);
      },
      { timeout: 60_000 },
    )
    .toBe(true);
  const hashes = await Promise.all(pages.map((p) => p.evaluate(() => window.__game!.hash())));
  expect(new Set(hashes).size, when).toBe(1);
}

async function festivalsTab(page: Page, id: string): Promise<void> {
  // (The top bar may be folding as a friend comes in: a press then lands on what has moved there.)
  await expect(async () => {
    if (await page.getByTestId('city-panel').count()) return;
    // (A narrow window folds the button away.)
    if (!(await page.getByTestId('open-city').isVisible())) await page.getByTestId('open-more').click();
    await page.getByTestId('open-city').click({ timeout: 3_000 });
    await expect(page.getByTestId('city-panel')).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 60_000 });
  await page.getByTestId('city-tab-festivals').click();
  await page.getByTestId(`festival-${id}`).click();
}

for (const kind of ['online', 'p2p'] as const)
  test(`${kind}: a fair chosen, a beach painted by two, and a friend who comes in the middle of it`, async ({
    browser,
  }) => {
    test.setTimeout(420_000);
    const a = await player(browser, 'Ada', 0);
    const ada = a.page;
    await openGame(ada, '&seed=port&preset=coast&name=Bayford');
    await buildTownViaApi(ada);
    // July's first morning, in a town with a plaza and what it needs.
    await ada.evaluate(async () => {
      const g = window.__game!;
      const hz = (await g.getState()).highwayZ;
      await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 400_000 });
      for (const def of ['coal', 'pump', 'treatment']) await g.placeCivic(def, { x: 264, z: hz + 120 });
      if ((await g.placeCivic('plaza', { x: 216, z: hz - 90 })) === null)
        throw new Error('no room for the plaza');
      const t = (await g.getState()).tick + 420;
      await g.advance(4 * 1440 - (t % 1440) + 11 * 60);
    });
    await ada.keyboard.press('Escape');
    await ada.getByTestId(kind === 'online' ? 'pause-invite' : 'pause-invite-p2p').click();
    await expect.poll(async () => (await net(ada))?.state, { timeout: 30_000 }).toBe('playing');
    const { invite } = (await net(ada))!;
    await ada.getByTestId('speed-0').click();
    const s = await player(browser, 'Sam', 1);
    const sam = s.page;
    await join(sam, invite);

    // Sam chooses Midsummer; Ada's panel has it.
    await festivalsTab(sam, 'midsummer');
    await sam.getByTestId('festival-size-small').click();
    await expect.poll(() => size(ada, 'midsummer')).toBe('small');
    // Ada keeps policies to herself: Sam is told, and nothing changes.
    const id = (await net(sam))!.you;
    if (!(await ada.getByTestId('room-panel').count())) await ada.getByTestId('room-chip').click();
    if (!(await ada.getByTestId(`perm-${id}-policies`).count()))
      await ada.getByTestId(`room-perms-${id}`).click();
    await ada.getByTestId(`perm-${id}-policies`).click();
    await expect(ada.getByTestId(`perm-${id}-policies`)).not.toBeChecked();
    await expect
      .poll(async () => {
        await sam.getByTestId('festival-size-big').click();
        return sam
          .getByTestId('toast')
          .filter({ hasText: /hasn.t let you choose the festivals/ })
          .count();
      })
      .toBeGreaterThan(0);
    expect(await size(ada, 'midsummer')).toBe('small');
    // Ada makes it a big one herself.
    await festivalsTab(ada, 'midsummer');
    await ada.getByTestId('festival-size-big').click();
    await expect.poll(() => size(sam, 'midsummer')).toBe('big');
    await expect(sam.getByTestId('festival-size-big')).toHaveAttribute('aria-checked', 'true');

    // Both paint the same shore at once: every cell is somebody's, and each takes up their own.
    const paint = (page: Page, from: number, to: number) =>
      page.evaluate(
        async ([from, to]) =>
          (
            await window.__game!.dispatch({
              type: 'paintBeach',
              on: true,
              area: {
                kind: 'brush',
                points: [
                  { x: 1500, z: from! },
                  { x: 1500, z: to! },
                ],
                radius: 80,
              },
            })
          ).ok,
        [from, to],
      );
    const [mine, theirs] = await Promise.all([paint(ada, 400, 1_000), paint(sam, 900, 1_600)]);
    expect([mine, theirs]).toEqual([true, true]);
    await expect.poll(async () => (await beach(ada)) - (await beach(sam))).toBe(0);
    const both = await beach(ada);
    await sam.keyboard.press('Escape');
    await sam.evaluate(() => window.__game!.dispatch({ type: 'undo' }));
    await expect.poll(() => beach(ada)).toBeLessThan(both);
    const left = await beach(ada);
    expect(left).toBeGreaterThan(0);
    await expect.poll(() => beach(sam)).toBe(left);
    await inStep(ada, [ada, sam], 'after the beach');

    // Two o'clock: the fair opens for both, and each is told of it once.
    await ada.getByTestId('speed-1').click();
    for (const p of [ada, sam])
      await expect
        .poll(async () => (await festivals(p)).summary?.now?.id, { timeout: 90_000 })
        .toBe('midsummer');
    for (const p of [ada, sam])
      await expect.poll(async () => (await festivals(p)).drawn.stalls).toBeGreaterThan(5);

    // Kit comes in the middle of it, and it is there for Kit too.
    const k = await player(browser, 'Kit', 2);
    const kit = k.page;
    await join(kit, invite);
    await expect.poll(async () => (await festivals(kit)).drawn.stalls).toBeGreaterThan(5);
    expect((await festivals(kit)).drawn.closed).toBe(1);
    await kit.evaluate(async () => {
      const g = window.__game!;
      const { summary } = await g.getFestivals();
      g.setCamera({ x: summary!.now!.x, z: summary!.now!.z, distance: 95, yaw: 0.7, tilt: 0.3 });
      await g.waitFrames(20);
    });
    await shot(kit, `life-friends-${kind}`);
    await inStep(ada, [ada, sam, kit], 'at the fair');

    // Sam's game is put out of step and brought back from the room's copy: no news comes twice.
    await sam.evaluate(() => window.__game!.netPerturb('id'));
    await ada.getByTestId('speed-3').click();
    await expect(ada.getByTestId('toast').filter({ hasText: 'fell out of step' }).first()).toBeVisible({
      timeout: 60_000,
    });
    // On past closing time, until everyone has heard that it is over.
    for (const p of [ada, sam, kit])
      await expect
        .poll(async () => (await heard(p, 'Midsummer street fair is over')).length, { timeout: 90_000 })
        .toBe(1);
    await expect.poll(async () => (await net(sam))?.state, { timeout: 90_000 }).toBe('playing');
    await inStep(ada, [ada, sam, kit], 'when it is over');
    for (const [p, begun] of [
      [ada, [1]],
      [sam, [1]],
      [kit, []],
    ] as const) {
      expect(await heard(p, 'Midsummer street fair has begun')).toEqual(begun);
      expect(await heard(p, 'Midsummer street fair is over')).toEqual([1]);
      expect((await festivals(p)).drawn.stalls).toBe(0);
    }
    for (const x of [a, s, k]) x.check();
  });

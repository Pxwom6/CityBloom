import { expect, test, type Browser, type Page } from '@playwright/test';
import { buildTownViaApi, closeContextsAfterEach, newContext, openGame, watchErrors } from './helpers';
import { insets, ownersPhone, phoneProblems } from './phone';

/**
 * With mates (Step Inside): two friends in one shared city meet in its street. One is seen from above, the other goes
 * down beside them from the player list; they wave, honk, react and race, and one drops out of a game. The city itself
 * hears nothing of it: its checksum is the same at the end as before anybody went down.
 * (The rules, bad messages, floods and rejoining: relay/tests/street*.test.ts; what is drawn between two messages:
 * tests/streetMates.test.ts.)
 */
closeContextsAfterEach();

const PHONE = ownersPhone('landscape');

async function player(browser: Browser, name: string, color: number, phone: boolean) {
  const ctx = await newContext(browser, phone ? PHONE.use : { viewport: { width: 1000, height: 640 } });
  await ctx.addInitScript(
    ([n, c]) => {
      localStorage.setItem('citybloom.player', JSON.stringify({ name: n, color: c }));
      const key = 'citybloom.settings';
      const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
      const mine = {
        tips: false,
        graphicsChecked: true,
        quality: 'low',
        shadows: false,
        reportsNotice: true,
        roomIntro: true,
      };
      localStorage.setItem(key, JSON.stringify({ ...s, ...mine, streetCard: true, drawDistance: 'near' }));
    },
    [name, color] as const,
  );
  const page = await ctx.newPage();
  if (phone) await insets(page, PHONE.insets);
  return { page, ...watchErrors(page) };
}

const playing = (page: Page) =>
  expect
    .poll(() => page.evaluate(() => window.__game?.getNet?.()?.state ?? '').catch(() => ''), {
      timeout: 120_000,
    })
    .toBe('playing');
const now = (page: Page) => page.evaluate(() => window.__game!.street.now());
const mates = (page: Page) => page.evaluate(() => window.__game!.street.mates());
const friend = async (page: Page) => (await mates(page))?.friends[0] ?? null;
const game = async (page: Page) => (await mates(page))?.game ?? null;
const isDown = (page: Page) =>
  expect.poll(async () => (await now(page))?.phase, { timeout: 240_000 }).toBe('on');

/** How far the friend on `page` is shown from where `them` says they are (m). */
const off = async (page: Page, them: Page) => {
  const [f, me] = [await friend(page), await now(them)];
  return f?.at && me ? Math.hypot(f.at.x - me.x, f.at.z - me.z) : Infinity;
};

/** How far from each other the two of them are, each by their own page (m). */
async function apart(a: Page, b: Page): Promise<number> {
  const [p, q] = [await now(a), await now(b)];
  return Math.hypot(p!.x - q!.x, p!.z - q!.z);
}

/** The wheel, by F: a car is called if there is none by them, and then they hop in. */
async function hopIn(page: Page): Promise<void> {
  if ((await now(page))!.act === 'call') await page.keyboard.press('KeyF');
  await expect.poll(async () => (await now(page))!.act, { timeout: 30_000 }).toBe('in');
  await page.keyboard.press('KeyF');
  await expect.poll(async () => (await now(page))!.car, { timeout: 30_000 }).not.toBeNull();
}

test('two friends meet in the street, wave, honk, race and play hide and seek', async ({ browser }) => {
  test.setTimeout(900_000);
  const a = await player(browser, 'Ada', 0, false);
  const ada = a.page;
  await openGame(ada, '&seed=port&preset=river&name=Matesbury');
  await buildTownViaApi(ada);
  await ada.evaluate(() => window.__game!.advance(1440));
  await ada.keyboard.press('Escape');
  await ada.getByTestId('pause-invite').click();
  await playing(ada);
  await ada.getByTestId('speed-0').click();
  await expect.poll(async () => (await ada.evaluate(() => window.__game!.getNet()))!.speed).toBe(0);
  const { invite } = (await ada.evaluate(() => window.__game!.getNet()))!;
  const b = await player(browser, 'Sam', 3, true);
  const sam = b.page;
  await sam.goto(`./?join=${invite}`);
  await playing(sam);
  const hashes = () => Promise.all([ada, sam].map((p) => p.evaluate(() => window.__game!.hash())));
  await expect.poll(async () => new Set(await hashes()).size, { timeout: 60_000 }).toBe(1);
  const [before] = await hashes();
  // Nobody is down: neither page has so much as fetched what draws them.
  expect(await mates(ada)).toBeNull();
  expect(await mates(sam)).toBeNull();

  // Sam goes down. Ada, above, sees him there, bigger than life, and goes to him from the player list.
  const hz = (await ada.evaluate(() => window.__game!.getState())).highwayZ as number;
  await sam.evaluate((z) => window.__game!.street.goDown({ x: 200, z: z + 9 }), hz);
  await isDown(sam);
  await expect.poll(async () => (await friend(ada))?.scale ?? 0, { timeout: 60_000 }).toBeGreaterThan(2);
  await expect.poll(() => off(ada, sam), { timeout: 60_000 }).toBeLessThan(1);
  const row = ada.getByTestId('room-meet-2');
  if (!(await row.isVisible())) await ada.getByTestId('room-chip').click();
  await row.click();
  await isDown(ada);
  await expect.poll(() => apart(ada, sam)).toBeLessThan(26);

  // Each sees the other where they are, as high as the pavement is, by name; and the buttons are all in reach.
  for (const [me, them, name] of [
    [ada, sam, 'Sam'],
    [sam, ada, 'Ada'],
  ] as const) {
    await expect.poll(() => off(me, them), { timeout: 30_000 }).toBeLessThan(0.3);
    const f = (await friend(me))!;
    if (f.floor !== null) expect(Math.abs(f.at!.y - f.floor)).toBeLessThan(0.12);
    await expect.poll(async () => Object.values((await mates(me))!.tags)[0]?.text ?? '').toContain(name);
  }
  for (const part of ['street', 'mates'])
    expect(await phoneProblems(sam, `[data-testid="${part}"]`)).toEqual([]);
  for (const p of [ada, sam]) {
    const [city, chip] = [
      await p.getByTestId('street-up').boundingBox(),
      await p.getByTestId('mates-chip').boundingBox(),
    ];
    expect(chip!.x).toBeGreaterThanOrEqual(city!.x + city!.width);
    // Nor does it lie over the Jobs button, or the ones on the right.
    const apart = async (id: string) => {
      const [a, b] = [
        (await p.getByTestId('mates-chip').boundingBox())!,
        (await p.getByTestId(id).boundingBox())!,
      ];
      return a.x >= b.x + b.width || b.x >= a.x + a.width || a.y >= b.y + b.height || b.y >= a.y + a.height;
    };
    for (const id of ['jobs-open', 'street-photo']) await expect.poll(() => apart(id), id).toBe(true);
  }

  // A walk is followed, a wave seen, a car driven.
  await ada.keyboard.down('KeyW');
  await expect.poll(async () => (await friend(sam))!.last!.doing).toMatch(/walk|run/);
  await ada.keyboard.up('KeyW');
  await expect.poll(() => off(sam, ada), { timeout: 30_000 }).toBeLessThan(0.3);
  // (Somebody who runs doesn't wave.)
  await expect.poll(async () => (await now(ada))!.doing).toBe('stand');
  await ada.keyboard.press('KeyV');
  await expect.poll(async () => (await friend(sam))!.last!.doing, { intervals: [60] }).toBe('wave');
  await hopIn(ada);
  await expect.poll(async () => (await friend(sam))!.car, { timeout: 30_000 }).not.toBeNull();
  expect((await now(ada))!.car!.model).toBe((await friend(sam))!.car);

  // The panel by touch: who is here and where, and a reaction over there.
  await sam.getByTestId('mates-chip').tap();
  await expect(sam.getByTestId('mates-panel')).toContainText('Ada');
  expect(await phoneProblems(sam, '[data-testid="mates-panel"]')).toEqual([]);
  await sam.getByTestId('mates-emote-4').tap();
  await expect(ada.locator('.mate-emote')).toHaveText('🎉');
  await expect(sam.getByTestId('mates-panel')).toHaveCount(0);

  // A race: Sam asks by touch, Ada is in, 3, 2, 1, and the same result on both pages. (The job she was on is over.)
  const atWork = () => ada.evaluate(() => window.__game!.street.jobs()?.kind ?? null);
  await ada.evaluate(() => {
    const { street } = window.__game!;
    return (['taxi', 'delivery', 'fire', 'chase'] as const).some((k) => street.takeJob(k));
  });
  expect(await atWork()).not.toBeNull();
  await sam.getByTestId('mates-chip').tap();
  await sam.getByTestId('mates-race').tap();
  await ada.getByTestId('mates-join').click();
  await expect.poll(async () => (await game(sam))!.players.length).toBe(2);
  await expect(sam.getByTestId('mates-start')).toBeEnabled();
  await sam.getByTestId('mates-start').tap();
  await expect.poll(async () => (await game(ada))!.phase).toBe('ready');
  await expect.poll(atWork).toBeNull();
  // Both at the wheel and held on the grid: a foot on the pedal moves nobody.
  await expect.poll(async () => (await mates(ada))!.held).toBe(true);
  expect((await now(ada))!.car).not.toBeNull();
  // Ada has her foot down all through the count: she stands till the off, and then it is forwards only.
  await ada.keyboard.down('KeyW');
  const least = await ada.evaluate(async () => {
    const { street } = window.__game!;
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    // (Where they stand is news with the next frame.)
    for (let k = 0; k < 3; k++) await frame();
    const from = street.now()!;
    let least = 0;
    for (let v = 0; v < 4;) {
      await frame();
      const me = street.now()!;
      v = me.speed;
      const gone = Math.hypot(me.x - from.x, me.z - from.z);
      if (street.mates()!.held && gone > 1.5) throw new Error('off before the off');
      least = Math.min(least, v);
    }
    return least;
  });
  await ada.keyboard.up('KeyW');
  expect(least).toBeGreaterThan(-0.5);
  await expect.poll(async () => (await game(ada))!.phase, { timeout: 30_000 }).toBe('go');
  await expect(ada.getByTestId('mates-line')).toContainText('to go');
  await expect.poll(async () => (await mates(ada))!.arrows, { timeout: 30_000 }).toBeGreaterThan(3);
  // (Set down short of the line, and over it: the drive across town is the town's own business.)
  const g = (await game(ada))!;
  await expect
    .poll(async () => Date.now() && (await game(ada))!.left < 45_000 + g.len * 190 - 9_000, {
      timeout: 60_000,
    })
    .toBe(true);
  for (const p of [ada, sam]) {
    expect(await p.evaluate(() => window.__game!.street.short(24))).toBe(true);
    await p.keyboard.down('KeyW');
    await expect
      .poll(async () => (await game(p))!.players.find((x) => x.id === (p === ada ? 1 : 2))!.state, {
        timeout: 60_000,
      })
      .toBe('done');
    await p.keyboard.up('KeyW');
  }
  for (const p of [ada, sam])
    await expect(p.getByTestId('mates-result')).toHaveAttribute('data-first', '1', { timeout: 30_000 });
  expect((await game(ada))!.players).toEqual((await game(sam))!.players);
  expect(await phoneProblems(sam, '[data-testid="mates-result"]')).toEqual([]);
  await ada.getByTestId('mates-done').click();
  await sam.getByTestId('mates-done').tap();

  // Hide and seek, with Sam at the wheel far across town when it starts: one has their eyes shut.
  await sam.evaluate(() => {
    const g = window.__game!.street;
    const me = g.now()!;
    for (let seed = 1; seed < 40; seed++) {
      const p = g.spot(seed, 0, 'lane');
      if (Math.hypot(p.x - me.x, p.z - me.z) > 120) return g.put(p.x, p.z, p.heading);
    }
    throw new Error('nowhere far enough');
  });
  await expect.poll(() => apart(ada, sam)).toBeGreaterThan(60);
  expect((await now(sam))!.car).not.toBeNull();
  await ada.getByTestId('mates-chip').click();
  await ada.getByTestId('mates-hide').click();
  await expect(ada.getByTestId('mates-start')).toBeDisabled({ timeout: 10_000 });
  await sam.getByTestId('mates-join').tap();
  await ada.getByTestId('mates-start').click();
  await expect.poll(async () => (await game(sam))!.phase).toBe('ready');
  const seeker = (await game(sam))!.seeker;
  await expect((seeker === 1 ? ada : sam).getByTestId('mates-eyes')).toBeVisible();
  await expect((seeker === 1 ? sam : ada).getByTestId('mates-line')).toContainText('Hide!');
  // On foot, both of them.
  for (const p of [ada, sam])
    await expect.poll(async () => (await now(p))!.car, { timeout: 30_000 }).toBeNull();
  // And beside each other.
  await expect.poll(() => apart(ada, sam), { timeout: 30_000 }).toBeLessThan(31);
  // Whoever counts sees nothing else, and has a way out of it: with one left there is no game.
  await (seeker === 1 ? ada : sam).getByTestId('mates-stop').click();
  for (const p of [ada, sam]) await expect.poll(() => game(p)).toBeNull();
  await sam.getByTestId('street-up').tap();
  await expect.poll(async () => await now(sam), { timeout: 60_000 }).toBeNull();
  await expect.poll(async () => (await mates(ada))!.friends.length).toBe(0);
  // Ada sees him up above, a balloon over what he looks at.
  await expect.poll(async () => (await mates(ada))!.balloons, { timeout: 30_000 }).toEqual([2]);
  await ada.getByTestId('street-up').click();
  await expect.poll(async () => await now(ada), { timeout: 60_000 }).toBeNull();

  // None of it was the city's business.
  expect(await hashes()).toEqual([before, before]);
  a.check();
  b.check();
});

test('a visitor walks about in a friend’s city, and whose it is comes down to say hello', async ({
  browser,
}) => {
  test.setTimeout(480_000);
  const a = await player(browser, 'Ada', 0, false);
  const ada = a.page;
  await openGame(ada, '&seed=port&preset=river&name=Adaville');
  await buildTownViaApi(ada);
  await ada.evaluate(() => window.__game!.advance(1440));
  await ada.keyboard.press('Shift+N');
  await ada.getByTestId('region-start').click();
  const region = () => ada.evaluate(() => window.__game!.getRegion());
  await expect.poll(async () => (await region())?.state, { timeout: 120_000 }).toBe('in');
  await ada.evaluate(() => window.__game!.regionReportNow());
  await ada.keyboard.press('Shift+N');
  const { invite, slot } = (await region())!;
  const hash = await ada.evaluate(() => window.__game!.hash());

  // Sam looks round on his phone, read-only as ever, and goes down.
  const b = await player(browser, 'Sam', 3, true);
  const sam = b.page;
  await sam.goto(`./?visit=${invite}&city=${slot}`);
  await sam.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  await expect(sam.getByTestId('visit-banner')).toContainText('Adaville');
  expect(await phoneProblems(sam, '[data-testid="visit-banner"]')).toEqual([]);
  const theirs = await sam.evaluate(() => window.__game!.hash());
  await sam.getByTestId('visit-walk').tap();
  await isDown(sam);

  // Ada is told, and goes to him: each sees the other, in the same place.
  await expect(ada.getByTestId('mates-guest')).toContainText('Sam', { timeout: 60_000 });
  await ada.getByTestId('mates-meet').click();
  await isDown(ada);
  for (const [me, them] of [
    [ada, sam],
    [sam, ada],
  ] as const)
    await expect.poll(() => off(me, them), { timeout: 60_000 }).toBeLessThan(0.3);
  await sam.getByTestId('mates-chip').tap();
  await expect(sam.getByTestId('mates-panel')).toContainText('Ada');
  await sam.getByTestId('mates-emote-0').tap();
  await expect(ada.locator('.mate-emote')).toHaveText('👍');

  // Sam goes: Ada has the street to herself, and neither city is any different.
  await sam.getByTestId('street-up').tap();
  await expect.poll(async () => (await mates(ada))!.friends.length, { timeout: 60_000 }).toBe(0);
  expect(await ada.evaluate(() => window.__game!.hash())).toBe(hash);
  expect(await sam.evaluate(() => window.__game!.hash())).toBe(theirs);
  a.check();
  b.check();
});

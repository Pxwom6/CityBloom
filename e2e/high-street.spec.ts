import { expect, test, type Page } from '@playwright/test';
import { encodeSave } from '../src/client/saves';
import { GOODS, STALL_WORDS } from '../src/data/highStall';
import { SUNDAE } from '../src/data/highWords';
import { avenue, highTown } from '../tests/highTown';
import { closeContextsAfterEach, watchErrors } from './helpers';
import { insets, ownersPhone } from './phone';
import { net, player } from './rides';
import { openTown } from './smallTown';
import { settings } from './ui';

/**
 * The High Street (docs/plans/high-street.md) through the real page, by a finger: a street of the town becomes it, step by
 * step, from its card; one sits down at a table there and sells things over a counter; and two friends share a sundae and a
 * stall, where the one hears what is wanted and the other has it.
 */
closeContextsAfterEach();

let town: Buffer;
let seg = 0;
test.beforeAll(() => {
  test.setTimeout(300_000);
  const sim = highTown('citybloom', 9);
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  seg = avenue(sim)[1]!;
  town = Buffer.from(encodeSave(sim.save()));
});

const high = (page: Page) => page.evaluate(() => window.__game!.getHighStreet());
const offer = (page: Page) => page.getByTestId('street-offer');

/** Opened as a phone has it, on a morning that lasts. */
async function open(page: Page): Promise<void> {
  await openTown(page, town, true);
  await page.evaluate(async () => {
    const g = window.__game!;
    g.setSettings({ quality: 'phone' });
    g.setSpeed(0);
    const { tick } = await g.getState();
    // (Eleven o'clock: tick 0 is seven.)
    await g.advance((((240 - (tick % 1440)) % 1440) + 1440) % 1440);
  });
}
/** All five steps, paid for at once. */
async function whole(page: Page): Promise<void> {
  const all = await page.evaluate(async (seg) => {
    const out: boolean[] = [];
    for (let step = 1; step <= 5; step++)
      out.push(
        (await window.__game!.dispatch({ type: 'highStreet', step, ...(step === 1 ? { seg } : {}) })).ok,
      );
    return out;
  }, seg);
  expect(all).toEqual([true, true, true, true, true]);
  await expect.poll(async () => (await high(page)).step).toBe(5);
  await drawn(page);
}
const drawn = (page: Page) =>
  expect.poll(async () => (await high(page)).drawn?.stalls ?? 0, { timeout: 60_000 }).toBeGreaterThan(0);

/** Down onto it, from its card. */
async function down(page: Page): Promise<void> {
  await page.evaluate(() => {
    const g = window.__game!;
    g.street.game().select({ kind: 'road', id: g.getHighStreet().middle!.seg });
  });
  await page.getByTestId('walk-here').tap();
  await expect
    .poll(() => page.evaluate(() => window.__game!.street.now()?.phase), { timeout: 120_000 })
    .toBe('on');
}
/** Put down by a table or a stall, `u` along it and `w` behind it, looking at it. */
const stand = (page: Page, what: 'tables' | 'stalls', i: number, u: number, w: number) =>
  page.evaluate(
    ({ what, i, u, w }) => {
      const g = window.__game!;
      const o = g.street.game().renderer.high.effects!.plan![what][i]!;
      const [c, s] = [Math.cos(o.yaw), Math.sin(o.yaw)];
      const [x, z] = [o.x + u * c + w * s, o.z - u * s + w * c];
      g.street.put(x, z, Math.atan2(o.z - z, o.x - x));
    },
    { what, i, u, w },
  );
/** Which of the stall's four buttons is what is asked for. */
async function wanted(hears: Page, gives: Page): Promise<number> {
  await expect.poll(async () => (await high(hears)).counter?.phase).toBe('asks');
  const asked = (await high(hears)).counter!.asked!.replace(/[“”]/g, '');
  const good = Object.values(GOODS)
    .flat()
    .find((g) => g.asks.includes(asked));
  expect(good, `"${asked}" is something to be had`).toBeTruthy();
  for (let k = 0; k < 4; k++)
    if ((await gives.getByTestId(`stall-good-${k}`).innerText()).trim() === good!.name) return k;
  throw new Error(`nobody sells ${good!.name} here`);
}

test.describe('by a finger', () => {
  const held = ownersPhone('landscape');
  test.use({ ...held.use, serviceWorkers: 'block', actionTimeout: 30_000 });
  test.beforeEach(({ page }) => insets(page, held.insets));

  test('a street becomes the High Street, step by step, from its card', async ({ page }) => {
    test.setTimeout(420_000);
    const errs = watchErrors(page);
    await open(page);
    const it = page.getByTestId('tool-high');
    // (It is in the Build sheet, which opening the town has asked for.)
    await expect(async () => {
      if (!(await it.isVisible())) await page.getByTestId('tool-build').tap();
      await expect(it).toBeVisible({ timeout: 2000 });
    }).toPass();
    await it.scrollIntoViewIfNeeded();
    await it.tap();
    const card = page.getByTestId('high-section');
    await expect(card).toBeVisible();
    const again = async () => {
      await page.getByTestId('tool-build').tap();
      await it.scrollIntoViewIfNeeded();
      await it.tap();
      await expect(card).toBeVisible();
    };
    for (let k = 1; k <= 5; k++) {
      const order = page.getByTestId('high-order');
      await order.scrollIntoViewIfNeeded();
      await order.tap();
      await expect.poll(async () => (await high(page)).step).toBe(k);
      // Cars leave it with the second.
      expect((await high(page)).shut.length > 0).toBe(k >= 2);
      // It comes up with nothing over it; and once it is all there, a small card says so.
      await expect(card).toBeHidden();
      const up = page.getByTestId('high-card');
      await expect(up).toHaveAttribute('data-step', String(k), { timeout: 60_000 });
      expect(await high(page)).toMatchObject({ moment: k, rising: 0 });
      if (k === 3) {
        // A picture of it is a press away, from where one stands.
        await page.getByTestId('high-picture').tap();
        await expect(page.getByTestId('photo-panel')).toBeVisible();
        await page.getByTestId('photo-exit').tap();
        await expect(page.getByTestId('photo-panel')).toBeHidden();
        await again();
        continue;
      }
      await page.getByTestId('high-next').tap();
      await expect(up).toBeHidden();
      if (k < 5) await expect(order).toBeEnabled();
    }
    await again();
    await drawn(page);
    const { drawn: d, segs, shut } = await high(page);
    expect([...shut].sort()).toEqual([...segs].sort());
    expect(d).toMatchObject({ shut: true, sunk: 0 });
    expect(Math.min(d!.poles, d!.tables, d!.bollards, d!.people, d!.listeners)).toBeGreaterThan(0);
    // It asks before it goes.
    await page.getByTestId('high-back').evaluate((b) => b.scrollIntoView({ block: 'end' }));
    await page.getByTestId('high-back').tap();
    // (It asks at the foot of the card, and is taller than the button was: on a phone its answers were out of sight.)
    await expect(page.getByTestId('high-back-yes')).toBeInViewport({ ratio: 1 });
    await page.getByTestId('high-back-no').tap();
    expect((await high(page)).step).toBe(5);
    errs.check();
  });

  test('one sits down to a plate of something, and sells three things over a counter', async ({ page }) => {
    test.setTimeout(420_000);
    const errs = watchErrors(page);
    await open(page);
    await whole(page);
    await down(page);
    // (Every third table is free.)
    await stand(page, 'tables', 4, 0.8, -1.2);
    await expect(offer(page)).toContainText('Sit down');
    await offer(page).tap();
    await expect(offer(page)).toContainText('Eat');
    const { left } = (await high(page)).meal!;
    for (let k = 1; k <= left; k++) {
      await offer(page).tap();
      await expect.poll(async () => (await high(page)).meal?.mine).toBe(k);
    }
    // Nobody can eat an empty plate; and somebody brings the next.
    await expect(offer(page)).toBeHidden();
    await expect.poll(async () => (await high(page)).meal?.left ?? 0).toBeGreaterThan(0);

    await stand(page, 'stalls', 1, 0, 1.4);
    await expect.poll(async () => (await high(page)).meal).toBeNull();
    // (The button for the table they got up from stands there a moment longer.)
    await expect(offer(page)).toContainText(STALL_WORDS.serve.label);
    await offer(page).tap();
    await expect(page.getByTestId('stall')).toHaveAttribute('data-role', 'both');
    // (The longest word there is keeps to its button: a rubber duck ran over the edge of it.)
    const over = await page.getByTestId('stall-good-3').evaluate((b) => {
      const word = [...b.childNodes].find((n) => n.nodeType === Node.TEXT_NODE)!;
      const was = word.textContent;
      word.textContent = 'Rubber duck';
      const past = b.scrollWidth - b.clientWidth;
      word.textContent = was;
      return past;
    });
    expect(over).toBeLessThanOrEqual(0);
    // The wrong thing first: they say so, and go on waiting for the right one.
    const first = await wanted(page, page);
    await page.getByTestId(`stall-good-${(first + 1) % 4}`).tap();
    await expect.poll(async () => (await high(page)).counter?.slips).toBe(1);
    for (let sold = 1; sold <= 3; sold++) {
      await page.getByTestId(`stall-good-${await wanted(page, page)}`).tap();
      await expect.poll(async () => (await high(page)).counter?.sold).toBe(sold);
      await expect.poll(async () => (await high(page)).counter?.n).toBe(sold);
    }
    await page.getByTestId('stall-leave').tap();
    await expect(page.getByTestId('stall')).toBeHidden();
    errs.check();
  });
});

test('two friends: one sundae with two spoons, and a stall where one hears and the other gives', async ({
  browser,
}) => {
  test.setTimeout(900_000);
  const playing = (p: Page) =>
    expect.poll(async () => (await net(p).catch(() => null))?.state, { timeout: 120_000 }).toBe('playing');
  const ada = await player(browser, 'Ada', 0, true);
  await settings(ada, { streetCard: true });
  const errs = watchErrors(ada);
  await open(ada);
  await whole(ada);
  await ada.getByTestId('menu-button').tap();
  await ada.getByTestId('pause-invite').tap();
  await playing(ada);
  const { invite } = (await net(ada))!;
  const sam = await player(browser, 'Sam', 3, true);
  await settings(sam, { streetCard: true });
  const sams = watchErrors(sam);
  await sam.goto(`./?join=${invite}`);
  await playing(sam);
  await sam.evaluate(() => window.__game!.setSettings({ quality: 'phone' }));
  await drawn(sam);
  // (She had the menu open to invite him.)
  const resume = ada.getByTestId('pause-resume');
  if (await resume.isVisible()) await resume.tap();
  for (const p of [ada, sam]) await down(p);

  // At one table, a chair each.
  await stand(ada, 'tables', 4, -0.8, -1.2);
  await expect(offer(ada)).toContainText('Sit down');
  await offer(ada).tap();
  await expect.poll(async () => (await high(ada)).meal).not.toBeNull();
  await stand(sam, 'tables', 4, 0.8, -1.2);
  await expect(offer(sam)).toContainText('Sit down');
  await offer(sam).tap();
  for (const p of [ada, sam])
    await expect.poll(async () => (await high(p)).meal, { timeout: 60_000 }).toEqual({ name: 'sundae', left: SUNDAE.bites, mine: 0, theirs: 0 }); // prettier-ignore
  // A spoon of hers is one of theirs on his page, and the other way about.
  for (let k = 1; k <= 3; k++) {
    await offer(ada).tap();
    await expect.poll(async () => (await high(sam)).meal?.theirs).toBe(k);
  }
  await offer(sam).tap();
  for (const p of [ada, sam])
    await expect.poll(async () => (await high(p)).meal?.left).toBe(SUNDAE.bites - 4);
  expect((await high(ada)).meal).toMatchObject({ mine: 3, theirs: 1 });
  expect((await high(sam)).meal).toMatchObject({ mine: 1, theirs: 3 });
  // The rest is hers.
  for (let left = SUNDAE.bites - 5; left >= 0; left--) {
    await offer(ada).tap();
    await expect.poll(async () => (await high(ada)).meal?.mine).toBe(SUNDAE.bites - 1 - left);
  }
  await expect(ada.getByTestId('street-said')).toContainText('You win');
  await expect(sam.getByTestId('street-said')).toContainText('Eat faster');

  // Behind one counter.
  await stand(ada, 'stalls', 1, -0.5, 1.4);
  await stand(sam, 'stalls', 1, 0.5, 1.4);
  for (const p of [ada, sam]) {
    await expect(offer(p)).toContainText(STALL_WORDS.serve.label);
    await offer(p).tap();
    await expect(p.getByTestId('stall')).toBeVisible();
  }
  const role = async (p: Page) => (await high(p)).counter?.role;
  for (const p of [ada, sam]) await expect.poll(() => role(p), { timeout: 60_000 }).toMatch(/ears|hands/);
  await expect(ada.getByTestId('mates-chip')).toBeHidden();
  const heard = new Set<string>();
  for (let sold = 1; sold <= 3; sold++) {
    for (const p of [ada, sam]) await expect.poll(async () => (await high(p)).counter?.phase).toBe('asks');
    const [ears, hands] = (await role(ada)) === 'ears' ? [ada, sam] : [sam, ada];
    expect(await role(hands)).toBe('hands');
    heard.add(ears === ada ? 'Ada' : 'Sam');
    const k = await wanted(ears, hands);
    // The other hears that somebody is talking, and no more.
    expect((await high(hands)).counter!.asked).not.toBe((await high(ears)).counter!.asked);
    // Who hears can only point; it shows under the other's finger.
    await ears.getByTestId(`stall-good-${k}`).tap();
    await expect(hands.getByTestId(`stall-good-${k}`)).toHaveAttribute('data-pointed', '');
    expect((await high(hands)).counter!.sold).toBe(sold - 1);
    await hands.getByTestId(`stall-good-${k}`).tap();
    for (const p of [ada, sam]) {
      await expect.poll(async () => (await high(p)).counter?.sold).toBe(sold);
      await expect.poll(async () => (await high(p)).counter?.n).toBe(sold);
    }
  }
  expect((await high(ada)).counter!.slips + (await high(sam)).counter!.slips).toBe(0);
  // (They take turns at it: two customers, then the other way about.)
  expect(heard.size).toBe(2);
  // One goes: the other hears and gives alone again.
  await sam.getByTestId('stall-leave').tap();
  await expect(sam.getByTestId('stall')).toBeHidden();
  await expect.poll(() => role(ada), { timeout: 60_000 }).toBe('both');
  await ada.getByTestId('stall-leave').tap();
  await expect(ada.getByTestId('mates-chip')).toBeVisible();
  errs.check();
  sams.check();
});

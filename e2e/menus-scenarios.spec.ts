import { expect, test, type Page } from '@playwright/test';
import { SCENARIOS } from '../src/data/scenarios';
import { LESSONS } from '../src/client/lessons';
import { auditButtons, watchErrors } from './helpers';
import { phone, phoneProblems } from './phone';

/**
 * Scenarios and Learn in the menu refresh's look: nothing lies over the list (Back used to), every
 * scenario's goals and stars are in sight on a laptop, each star is ticked for the rule it was won by, a
 * goal is ticked only once it has held, a tap opens a town in the list on a phone held upright and beside
 * it sideways, and Learn marks the lesson to take next and fits at any interface size.
 */

const BEST = {
  cleanslate: { stars: 3, months: 30 },
  gridlock: { stars: 1, months: 9.2 },
  holdline: { stars: 2, months: 8 },
  railhead: { stars: 2, months: 8 },
};

async function open(page: Page, screen: 'scenarios' | 'learn', lessonsDone: string[] = [], uiScale = 1) {
  await page.addInitScript(
    ([best, lessonsDone, uiScale]) => {
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({
          graphicsChecked: true,
          reportsNotice: true,
          tips: false,
          quality: 'low',
          lessonsDone,
          uiScale,
        }),
      );
      localStorage.setItem('citybloom.scenarios', JSON.stringify(best));
    },
    [BEST, lessonsDone, uiScale] as const,
  );
  await page.goto(`./?screen=${screen}`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  const el = page.getByTestId(screen === 'learn' ? 'learn-screen' : 'scenario-screen');
  await expect(el).toBeVisible();
  // The card has finished arriving (it grows a little on the way in).
  await el.evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
}

/** What of the screen's buttons can't be pressed at their middle once scrolled to: covered, or cut off. */
async function covered(page: Page, testid: string): Promise<string[]> {
  return page.evaluate((testid) => {
    const out: string[] = [];
    for (const b of document.querySelectorAll<HTMLElement>(`[data-testid="${testid}"] button`)) {
      b.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      const r = b.getBoundingClientRect();
      // Its corners as well as its middle: Back lay over a corner of the last card.
      for (const [fx, fy] of [
        [0.5, 0.5],
        [0.1, 0.12],
        [0.9, 0.12],
        [0.1, 0.88],
        [0.9, 0.88],
      ]) {
        const hit = document.elementFromPoint(r.left + r.width * fx!, r.top + r.height * fy!);
        if (!hit || !b.contains(hit))
          out.push(`${b.dataset.testid} at ${fx},${fy}: ${hit?.className ?? 'nothing'}`);
      }
    }
    return out;
  }, testid);
}

/** What reaches past the side of its own card (`card`), or of the screen's when it isn't on one. */
async function outside(page: Page, testid: string, card: string): Promise<string[]> {
  return page.getByTestId(testid).evaluate((root, card) => {
    const out: string[] = [];
    for (const e of root.querySelectorAll<HTMLElement>('button, strong, small, span')) {
      if (e.closest('.mpick-pic, .mscreen-back')) continue;
      const box = (e.parentElement!.closest(card) ?? root).getBoundingClientRect();
      const r = e.getBoundingClientRect();
      if (r.width > 1 && (r.left < box.left - 1 || r.right > box.right + 1))
        out.push(`${e.textContent!.slice(0, 40)}: ${r.left}-${r.right} in ${box.left}-${box.right}`);
    }
    return out;
  }, card);
}

test('scenarios on a laptop: nothing over the list, stars counted, and every goal and star in sight', async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errs = watchErrors(page);
  await open(page, 'scenarios');
  const screen = page.getByTestId('scenario-screen');
  await expect(screen).toContainText(`4 of ${SCENARIOS.length} won`);
  await expect(page.getByTestId('scenario-stars')).toHaveAttribute(
    'aria-label',
    `8 of ${SCENARIOS.length * 3} stars`,
  );
  // The first town along the shelves not won yet is the one picked.
  await expect(page.getByTestId('scenario-play')).toHaveText('Play Over the Ridge');
  await expect(page.getByTestId('scenario-terraces')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Gridlock, 1 of 3 stars' })).toBeVisible();
  await expect(
    page.getByTestId('scenario-gridlock').getByRole('img', { name: '1 of 3 stars' }),
  ).toBeVisible();
  expect(await covered(page, 'scenario-screen')).toEqual([]);

  for (const s of SCENARIOS) {
    await page.getByTestId(`scenario-${s.id}`).click();
    const detail = page.getByTestId('scenario-detail');
    await expect(detail).toContainText(s.name);
    for (const g of s.goals) await expect(page.getByTestId('scenario-goals')).toContainText(g.label);
    for (const l of s.limits) await expect(page.getByTestId('scenario-limits')).toContainText(l.label);
    // All that matters fits without scrolling: down to what the third star takes.
    await expect(detail.getByText(s.stars[1].label, { exact: true }), s.id).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId('scenario-play')).toHaveText(`Play ${s.name}`);
  }
  await page.getByTestId('scenario-holdline').click();
  await expect(page.getByTestId('scenario-best')).toContainText('8 months');
  // Two stars, and nothing kept to say which bonus the second was: neither is ticked, and it says so.
  const rows = page.locator('.scen-stars li');
  await expect(rows).toHaveClass(['got', '', '', 'scen-star-note']);
  // Railhead in eight months was the riders' star, not the one for four months.
  await page.getByTestId('scenario-railhead').click();
  await expect(rows).toHaveClass(['got', 'missed', 'got']);
  await expect(page.getByRole('region', { name: 'Railhead' })).toBeVisible();
  expect(await auditButtons(page, 'scenarios')).toEqual([]);
  // Esc goes back, as Back does.
  await page.keyboard.press('Escape');
  await expect(screen).toHaveCount(0);
  await expect(page.getByTestId('main-menu')).toBeVisible();
  errs.check();
});

test('a lost scenario’s card: the goal that didn’t hold long enough, and another go', async ({ page }) => {
  test.setTimeout(300_000);
  const errs = watchErrors(page);
  await page.addInitScript(() =>
    localStorage.setItem(
      'citybloom.settings',
      JSON.stringify({ graphicsChecked: true, reportsNotice: true, tips: false, quality: 'low' }),
    ),
  );
  await page.goto('./?scenario=gridlock');
  await expect(page.getByTestId('scenario-begin')).toBeVisible({ timeout: 120_000 });
  await page.getByTestId('scenario-begin').click();
  await page.evaluate(async () => {
    const g = window.__game!;
    for (let k = 0; k < 14 && !g.getScenario().end; k++) {
      // The jam is fixed a month too late: short commutes, but not for three months running.
      if (k === 11) {
        const s = await g.getState();
        const track = g.segmentAt(24 + 290, s.highwayZ)!;
        await g.dispatch({ type: 'upgradeRoad', seg: track.id, road: 'avenue' });
        const points = [
          { x: 24 + 300, z: s.highwayZ - 240 },
          { x: 24 + 410, z: s.highwayZ - 230 },
        ];
        await g.dispatch({ type: 'buildRoad', road: 'street', points });
      }
      await g.advance(1440);
    }
  });
  const end = page.getByTestId('scenario-end');
  await expect(end).toContainText('Scenario lost');
  await expect(end).toContainText('Average commute under 3 minutes');
  await expect(end).toContainText(/Now [\d.]+ min/);
  // Its value is right by then, so only the months say why it was lost: no tick, two blocks of three.
  const goals = end.locator('.scen-progress li');
  await expect(goals.nth(0)).toContainText(/held [12] of 3 months/);
  await expect(goals.nth(0)).not.toHaveClass(/met/);
  await expect(goals.nth(0).locator('.months > span')).toHaveCount(3);
  await expect(goals.nth(1)).toHaveClass(/met/);
  // The city's notices wait behind the card.
  expect(await covered(page, 'scenario-end')).toEqual([]);
  await Promise.all([page.waitForURL(/scenario=gridlock/), page.getByTestId('scenario-retry').click()]);
  await expect(page.getByTestId('scenario-brief')).toBeVisible({ timeout: 120_000 });
  errs.check();
});

test('Learn: the next lesson marked, the done ones ticked, and the button at the foot starts it', async ({
  page,
}) => {
  test.setTimeout(240_000);
  const errs = watchErrors(page);
  await open(page, 'learn', ['traffic', 'war']);
  await expect(page.getByTestId('learn-count')).toHaveAttribute(
    'aria-label',
    `2 of ${LESSONS.length} lessons done`,
  );
  for (const l of LESSONS) {
    const card = page.getByTestId(`lesson-${l.id}`);
    await expect(card).toContainText(`${l.minutes} min`);
    const done = l.id === 'traffic' || l.id === 'war';
    await (done ? expect(card).toHaveClass(/done/) : expect(card).not.toHaveClass(/done/));
    await expect(card).toContainText(done ? 'Again' : 'Start');
  }
  await expect(page.getByTestId('lesson-money')).toContainText('Next');
  expect(await covered(page, 'learn-screen')).toEqual([]);
  expect(await auditButtons(page, 'learn')).toEqual([]);
  await expect(page.getByTestId('learn-next')).toHaveText('Next: Money and loans');
  await page.getByTestId('learn-next').click();
  await page.waitForFunction(() => window.__game?.getShell().mode === 'play', null, { timeout: 120_000 });
  expect((await page.evaluate(() => window.__game!.getTutorial())).lesson).toBe('money');
  errs.check();
});

for (const orient of ['portrait', 'landscape'] as const) {
  test.describe(`on a phone, ${orient}`, () => {
    test.use(phone('iPhone 13', orient));

    test(`scenarios and Learn by touch (${orient})`, async ({ page }) => {
      test.setTimeout(240_000);
      const errs = watchErrors(page);
      await open(page, 'scenarios');
      const screen = '[data-testid="scenario-screen"]';
      expect(await phoneProblems(page, screen)).toEqual([]);
      // Upright it opens on picture cards, the one to play next marked, and the first heading whole.
      const next = page.getByTestId('scenario-terraces');
      if (orient === 'portrait') {
        await expect(page.getByTestId('scenario-detail')).toHaveCount(0);
        await expect(next).toHaveAttribute('aria-expanded', 'false');
        await expect(next).toContainText('Next');
        await expect(next).toBeInViewport({ ratio: 1 });
        await expect(page.getByTestId('scenario-resort')).toBeInViewport({ ratio: 1 });
        await expect(page.getByRole('heading', { name: 'Build it up' })).toBeInViewport({ ratio: 1 });
      }
      await expect(page.getByTestId('scenario-play')).toHaveText('Play Over the Ridge');
      for (const id of ['market', 'cleanwar', 'terraces']) {
        const s = SCENARIOS.find((x) => x.id === id)!;
        await page.getByTestId(`scenario-${id}`).tap();
        const goals = page.getByTestId('scenario-goals');
        await expect(goals).toContainText(s.goals[0]!.label);
        // Upright it opens where it stands and glides to the top; sideways it's the column beside.
        const inList = page.locator(`[data-scenario="${id}"]`).getByTestId('scenario-detail');
        await expect(inList).toHaveCount(orient === 'portrait' ? 1 : 0);
        await expect(goals.locator('li').first()).toBeInViewport({ ratio: orient === 'portrait' ? 1 : 0.4 });
        await expect(page.getByTestId('scenario-play')).toBeInViewport({ ratio: 1 });
        expect(await phoneProblems(page, screen)).toEqual([]);
      }
      expect(await covered(page, 'scenario-screen')).toEqual([]);
      await page.screenshot({ path: `test-results/menus-scenarios-${orient}.png`, scale: 'css' });
      if (orient === 'portrait') {
        // A second tap folds it away again, still the one picked.
        await next.tap();
        await expect(page.getByTestId('scenario-detail')).toHaveCount(0);
        await expect(next).toHaveAttribute('aria-pressed', 'true');
        await expect(next).toBeInViewport({ ratio: 0.9 });
      }

      await open(page, 'learn', ['traffic']);
      expect(await phoneProblems(page, '[data-testid="learn-screen"]')).toEqual([]);
      expect(await covered(page, 'learn-screen')).toEqual([]);
      await page.screenshot({ path: `test-results/menus-learn-${orient}.png`, scale: 'css' });

      // The largest interface, with the longest name on the big button: all of it inside the card.
      const most = LESSONS.map((l) => l.id).filter((id) => id !== 'buildings');
      await open(page, 'learn', most, 1.4);
      expect(await phoneProblems(page, '[data-testid="learn-screen"]')).toEqual([]);
      expect(await covered(page, 'learn-screen')).toEqual([]);
      expect(await outside(page, 'learn-screen', '.learn-card')).toEqual([]);
      errs.check();
    });
  });
}

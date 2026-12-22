import { expect, test, type Page } from '@playwright/test';
import { auditButtons, clickMain, watchErrors } from './helpers';
import { frames, screen, settings } from './ui';

/**
 * A grown town of 21,000 (`Saves/Town20k.citybloom`) looked over through the interface: panels that
 * answer a click at once, buttons that can be read and hit, figures and bars that say what is so.
 */
async function openTown(page: Page): Promise<void> {
  await settings(page);
  await page.goto('./');
  await clickMain(page, 'main-load', { timeout: 120_000 });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page.getByTestId('import-file').setInputFiles('Saves/Town20k.citybloom'),
  ]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await frames(page);
}

/** Click a city building of this kind from straight above: its inspector opens. */
async function inspectCivic(page: Page, def: string): Promise<void> {
  const all = await page.evaluate((def) => window.__game!.getCivics().filter((c) => c.def === def), def);
  for (const c of all) {
    await page.evaluate(
      (c) => window.__game!.setCamera({ x: c.x, z: c.z, distance: 200, yaw: 0, tilt: 1.3 }),
      c,
    );
    await frames(page, 3);
    const at = await screen(page, c.x, c.z);
    const hit = await page.evaluate(([x, y]) => window.__game!.pickAt(x!, y!), [at.x, at.y]);
    if (hit?.kind !== 'civic' || hit.id !== c.id) continue;
    await page.mouse.click(at.x, at.y);
    await expect(page.getByTestId('inspector')).toBeVisible();
    return;
  }
  throw new Error(`no ${def} could be clicked`);
}

test('a grown town: beds not counted yet, prices, close buttons, advisors, the election bar and the bell', async ({
  page,
}) => {
  test.setTimeout(420_000);
  const errs = watchErrors(page);
  await openTown(page);

  // Just loaded and paused: the beds in use aren't counted yet, which is not "none".
  await inspectCivic(page, 'hospital');
  await expect(page.getByTestId('civic-used')).toHaveText('— / 300');
  await page.evaluate(() => window.__game!.advance(180));
  await expect(page.getByTestId('civic-used')).toHaveText(/^[1-9]\d* \/ 300$/);

  // The × is a square that can be hit, however long the words beside it.
  for (const def of ['hospital', 'clinic', 'firestation', 'pump', 'landfill']) {
    await inspectCivic(page, def);
    const box = (await page.getByTestId('inspector').locator('header .btn.icon').boundingBox())!;
    expect(box.width, `${def}'s close button`).toBeGreaterThanOrEqual(30);
    expect(Math.abs(box.width - box.height), `${def}'s close button is square`).toBeLessThan(2);
  }
  await page.keyboard.press('Escape');

  // A click is answered at once: the panel is in the page before the next frame, and gone as fast.
  for (const [button, panel] of [
    ['open-advisors', 'advisors'],
    ['open-notifications', 'notifications'],
    ['open-advisors', 'advisors'],
  ] as const) {
    const answered = await page.evaluate(
      async ([button, panel]) => {
        const there = () => !!document.querySelector(`[data-testid="${panel}"]`);
        const press = async () => {
          document.querySelector<HTMLElement>(`[data-testid="${button}"]`)!.click();
          // (The interface draws in a microtask after the click, not on a timer.)
          for (let i = 0; i < 10; i++) await Promise.resolve();
          return there();
        };
        const open = await press();
        const close = await press();
        return { open, close };
      },
      [button, panel],
    );
    expect(answered, panel).toEqual({ open: true, close: false });
  }

  // "Worth a look" sits at the end of its line like the other verdicts: no box, no stripe.
  await page.getByTestId('open-advisors').click();
  const labels = await page.locator('.advisor-status').evaluateAll((els) =>
    els.map((e) => ({
      text: e.textContent,
      height: e.getBoundingClientRect().height,
      border: getComputedStyle(e).borderLeftWidth,
      gap: e.parentElement!.getBoundingClientRect().right - e.getBoundingClientRect().right,
    })),
  );
  expect(labels.some((l) => l.text === 'Worth a look')).toBe(true);
  for (const l of labels) {
    expect(l.border, `${l.text}`).toBe('0px');
    expect(Math.abs(l.height - labels[0]!.height), `${l.text}'s height`).toBeLessThan(1);
    expect(l.gap, `${l.text} at the right edge`).toBeLessThan(2);
  }
  await page.getByTestId('open-advisors').click();

  // The election bar is as full as the vote.
  await page.getByTestId('open-city').click();
  await page.getByRole('tab', { name: 'Election' }).click();
  const share = Number((await page.getByTestId('election-projected').innerText()).match(/(\d+) ?%/)![1]);
  const bar = await page.locator('.vote-bar').evaluate((e) => {
    const fill = e.querySelector('span')!.getBoundingClientRect().width;
    return (100 * fill) / e.getBoundingClientRect().width;
  });
  expect(Math.abs(bar - share)).toBeLessThan(1);
  await page.getByTestId('open-city').click();

  // The number on the bell is what hasn't been read.
  await page.evaluate(() => window.__game!.advance(600));
  const badge = page.getByTestId('open-notifications').locator('.badge');
  await expect(badge).toBeVisible();
  await page.getByTestId('open-notifications').click();
  await expect(page.getByTestId('notifications')).toBeVisible();
  await page.getByTestId('open-notifications').click();
  await expect(badge).toHaveCount(0);
  errs.check();
});

test('the button that deletes a district can be read', async ({ page }) => {
  const errs = watchErrors(page);
  await openTown(page);
  const id = await page.evaluate(async () => {
    const g = window.__game!;
    const r = await g.dispatch({ type: 'createDistrict', name: 'Works' });
    if (!r.ok) throw new Error(r.reason);
    const at = g.getCivics()[0]!;
    await g.dispatch({
      type: 'paintDistrict',
      district: r.created![0]!,
      area: { kind: 'brush', points: [{ x: at.x, z: at.z }], radius: 100 },
    });
    return r.created![0]!;
  });
  await page.getByTestId('tool-district').click();
  await page.getByTestId(`district-${id}`).click();
  const remove = page.getByTestId('district-remove');
  await remove.scrollIntoViewIfNeeded();
  await expect(remove).toHaveText('Dissolve');
  const unreadable = (await auditButtons(page, 'panel')).filter((l) => l.includes('=district'));
  expect(unreadable).toEqual([]);
  errs.check();
});

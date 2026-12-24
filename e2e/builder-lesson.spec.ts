import { expect, test } from '@playwright/test';
import { blackShare, clickMain, closeContextsAfterEach, watchErrors } from './helpers';
import { answerTap, fingers, holdForSpot, insets, phone, phoneProblems, type Orient } from './phone';
import { frames } from './ui';

closeContextsAfterEach();

/**
 * Learn's lesson about making buildings, from the main menu to a house of the player's own standing in its town, by
 * touch with a phone held both ways up: each card's words come as the last thing asked for is done.
 */
for (const orient of ['portrait', 'landscape'] as Orient[])
  test.describe(`iPhone ${orient}`, () => {
    test.use({ ...phone('iPhone 13', orient) });
    test('Making your own buildings, from Learn to a house by the road', async ({ page }) => {
      test.setTimeout(300_000);
      const errs = watchErrors(page);
      await page.addInitScript(() => {
        const key = 'citybloom.settings';
        const s = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>;
        const mine = { tips: false, graphicsChecked: true, reportsNotice: true, timelapse: false };
        const plain = { quality: 'phone', shadows: false, drawDistance: 'near' };
        localStorage.setItem(key, JSON.stringify({ ...s, ...mine, ...plain }));
      });
      await page.goto('./');
      await clickMain(page, 'main-learn', { tap: true });
      await page.getByTestId('lesson-start-buildings').tap();
      await page.waitForFunction(
        () => window.__game?.ready && window.__game.getShell().mode === 'play',
        null,
        { timeout: 90_000 },
      );
      await insets(
        page,
        orient === 'portrait' ? { top: 47, bottom: 34 } : { left: 47, right: 47, bottom: 21 },
      );
      const step = (id: string) =>
        expect
          .poll(() => page.evaluate(() => window.__game!.getTutorial().step), { timeout: 15_000 })
          .toBe(id);
      const coach = page.getByTestId('builder-coach');
      const says = async (id: string, words: string) => {
        await expect(coach).toHaveAttribute('data-step', id);
        await expect(coach).toContainText(words);
        await frames(page, 2);
        expect(await phoneProblems(page, '[data-testid=builder]'), id).toEqual([]);
      };
      const tap = (id: string) => page.getByTestId(id).tap();
      await step('buildOpen');
      await expect(page.getByTestId('tutorial')).toContainText(
        'Open Tourism and landmarks, then Build your own',
      );
      await tap('tool-build');
      await tap('tool-landmark');
      await tap('place-build');
      await says('buildPlot', 'pick 16 m');
      await tap('builder-empty-2');
      await says('buildWalls', 'Pick Wall block');
      await tap('builder-tile-block');
      await says('buildRoof', 'Open Roofs');
      await tap('builder-shelf-roofs');
      await tap('builder-tile-pitched');
      await says('buildWindows', 'Open Windows');
      await tap('builder-shelf-doors');
      await tap('builder-tile-door');
      await says('buildColour', 'then Colour');
      await tap('builder-colour');
      await page.locator('[data-testid^="builder-colour-"]').nth(12).tap();
      await says('buildPlace', 'Press Done');
      await tap('builder-done');
      await expect(page.getByTestId('builder-place')).toBeEnabled({ timeout: 30_000 });
      await tap('builder-place');
      await step('buildStand');
      await expect(page.getByTestId('tutorial')).toContainText('beside a road');
      // (A card that has just come lets a finger through to the map for a moment: until it is there to stay.)
      await expect(page.getByTestId('tutorial')).not.toHaveClass(/arriving/);

      // The card flies the camera to the road with room beside it: there, before anything is tapped.
      const middle = () =>
        page.evaluate(() => {
          const c = window.__game!.getCamera();
          const p = window.__game!.worldToScreen(c.x, c.z);
          return [Math.round(p.x), Math.round(p.y)];
        });
      await expect
        .poll(async () => {
          const was = await middle();
          await frames(page, 4);
          return JSON.stringify(was) === JSON.stringify(await middle());
        })
        .toBe(true);
      const f = await fingers(page);
      const spots = await page.evaluate(() => {
        const c = window.__game!.getCamera();
        return [-24, 24, -30, 30].flatMap((dz) =>
          [-40, 0, 40].map((dx) => [c.x + dx, c.z + dz] as [number, number]),
        );
      });
      const spot = await holdForSpot(page, f, spots, 'the house');
      // (On a page that draws slowly a tap sent to it lasts past half a second, which is a long press: tapped again.)
      const question = page.getByTestId('tool-question');
      await expect(async () => {
        if (!(await question.isVisible())) await f.tap(spot);
        await expect(question).toBeVisible({ timeout: 5000 });
      }).toPass({ timeout: 60_000 });
      await answerTap(page);
      await step('lessonDone');
      await expect(page.getByTestId('tutorial')).toContainText('3D file');
      await frames(page, 3);
      expect(await blackShare(page, await page.screenshot())).toBeLessThan(0.02);
      expect(
        await page.evaluate(
          () => window.__game!.getCivics().filter((c) => c.def === 'landmark2' && c.look).length,
        ),
      ).toBe(1);
      errs.check();
    });
  });

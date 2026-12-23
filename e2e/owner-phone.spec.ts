import { expect, test, type Page } from '@playwright/test';
import { TUTORIAL, TUTORIAL_EVENTS } from '../src/client/tutorial';
import { watchErrors } from './helpers';
import {
  answerTap,
  fingers,
  holdForSpot,
  nothingCovered,
  onMap,
  ownersPhone,
  phoneProblems,
  pickBuilding,
  safeAreas,
  type Insets,
  type Orient,
} from './phone';
import { frames, screen, settings, state } from './ui';

/**
 * The owner's list (23 December 2026): the live game played on an iPhone with a Dynamic Island, held sideways, to
 * 500 residents, and what was wrong with it, each held here at that phone's own size with its safe areas.
 * 1. The tutorial's arrow lay on other buttons and seemed to point at them.
 * 2. The sliders were too small to set a tax; a tool's hint lay across the budget's title.
 * 3. Hints covered the tools.
 * 4. The road's question was a red slab, with a ring round Cancel and Done beside it.
 * 5, 8. What had been built stayed in hand: the map could not be moved, and the tool complained over it.
 * 6. The card, the panel and the tools hid most of the town.
 * 7. Zones and Build were lit together, over a sheet half empty.
 */
type Pt = { x: number; y: number };
type Box = { left: number; top: number; right: number; bottom: number };

const QUICK = { reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near' };

async function open(page: Page, url: string, insets: Insets): Promise<void> {
  await safeAreas(page, insets);
  await settings(page, QUICK);
  await page.goto(url);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
  await frames(page, 3);
}
const tools = (page: Page) => page.evaluate(() => window.__game!.getTools());
const cam = (page: Page) => page.evaluate(() => window.__game!.getCamera());
const lit = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.phone-bar .tool-btn.active')].map((b) => b.dataset.testid),
  );
/** The choices lit in the row that is open. */
const chosen = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.subbar .tool-btn.active')].map((b) => b.dataset.testid),
  );

/**
 * What the arrow and the ring do for the card on show: the button that wears the ring, and what the arrow lies on
 * besides (its own look, bobbing and all, against every other button and every word on show).
 */
const pointing = (page: Page) =>
  page.evaluate(() => {
    const name = (el: Element) =>
      (el as HTMLElement).dataset.testid ?? el.textContent?.trim().slice(0, 30) ?? el.className;
    const ringed = [...document.querySelectorAll<HTMLElement>('[data-guide]')];
    const arrow = document.querySelector<HTMLElement>('[data-testid="guide-pointer"]');
    const covers: string[] = [];
    let near: number | null = null;
    if (arrow) {
      // Its box at rest, with the room it bobs in: a triangle of borders on an empty box, moved by its margins.
      const s = getComputedStyle(arrow);
      const r = arrow.getBoundingClientRect();
      const bob = 10;
      const side = arrow.classList.contains('after') || arrow.classList.contains('before');
      const box = {
        left: r.left - (side ? bob : 0),
        right: r.right + (side ? bob : 0),
        top: r.top - (side ? 0 : bob),
        bottom: r.bottom + (side ? 0 : bob),
      };
      void s;
      const target = ringed[0]?.getBoundingClientRect();
      if (target)
        near = Math.hypot(
          Math.max(target.left - box.right, 0, box.left - target.right),
          Math.max(target.top - box.bottom, 0, box.top - target.bottom),
        );
      const inset = 10; // (The bob reaches one way at a time: what is under its middle at either end counts.)
      const core = {
        left: box.left + (side ? inset : 2),
        right: box.right - (side ? inset : 2),
        top: box.top + (side ? 2 : inset),
        bottom: box.bottom - (side ? 2 : inset),
      };
      for (const el of document.querySelectorAll<HTMLElement>(
        '#ui button, #ui input, #ui select, #ui [role=tab], #ui strong, #ui p, #ui h2, #ui h3, #ui .label',
      )) {
        if (ringed[0] && (el === ringed[0] || ringed[0].contains(el) || el.contains(ringed[0]))) continue;
        const q = el.getBoundingClientRect();
        if (!q.width || !q.height || getComputedStyle(el).visibility === 'hidden') continue;
        if (q.left < core.right && q.right > core.left && q.top < core.bottom && q.bottom > core.top)
          covers.push(name(el));
      }
    }
    const el = ringed[0];
    const r = el?.getBoundingClientRect();
    const hit = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return {
      ringed: ringed.map(name),
      ring: el ? getComputedStyle(el).outlineStyle : 'none',
      pressable: !el || (!!hit && (el === hit || el.contains(hit))),
      arrow: !!arrow,
      near,
      covers,
    };
  });

/** The share of the screen's width where the town shows (no tool, card, sheet or row over it), below the top bar. */
const townWidth = (page: Page) =>
  page.evaluate(() => {
    let open = 0;
    let all = 0;
    const top = document.querySelector('.topbar')!.getBoundingClientRect().bottom + 12;
    for (let x = 4; x < innerWidth; x += 8) {
      all++;
      let map = 0;
      let rows = 0;
      for (let y = top; y < innerHeight - 90; y += 12) {
        rows++;
        if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') map++;
      }
      if (map / rows > 0.95) open++;
    }
    return open / all;
  });

const boxOf = async (page: Page, sel: string): Promise<Box> => {
  const b = (await page.locator(sel).first().boundingBox())!;
  return { left: b.x, top: b.y, right: b.x + b.width, bottom: b.y + b.height };
};
const apart = (a: Box, b: Box) =>
  a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5;

/** The camera over the start of the highway, with room for the tools. */
async function overStart(page: Page, orient: Orient): Promise<number> {
  const z = (await state(page)).highwayZ;
  await page.evaluate(
    ([z, wide]) =>
      window.__game!.setCamera(
        wide
          ? { x: 170, z: (z as number) - 10, distance: 430, yaw: 0, tilt: 0.35 }
          : { x: 150, z: (z as number) + 30, distance: 560, yaw: 0, tilt: 0.35 },
      ),
    [z, orient === 'landscape'] as const,
  );
  return z;
}

const SIZES: [string, Orient, 'whole' | 'bars'][] = [
  ['sideways', 'landscape', 'whole'],
  ['sideways with Safari’s bars', 'landscape', 'bars'],
  ['upright', 'portrait', 'whole'],
  ['upright with Safari’s bars', 'portrait', 'bars'],
];

for (const [name, orient, size] of SIZES) {
  const phone = ownersPhone(orient, size);
  test.describe(name, () => {
    test.use(phone.use);

    test(`every card of the tutorial points at its own button and leaves the town in sight (${name})`, async ({
      page,
    }) => {
      test.setTimeout(420_000);
      const errs = watchErrors(page);
      await open(page, './?new=1&name=Cardton&tutorial=1&seed=phone', phone.insets);
      const wrong: string[] = [];
      for (const step of [...TUTORIAL, ...TUTORIAL_EVENTS]) {
        await page.evaluate((id) => window.__game!.showTutorialStep(id), step.id);
        const card = page.getByTestId('tutorial');
        await expect(card).toHaveAttribute('data-step', step.id);
        await page.waitForFunction(() => !document.querySelector('.arriving'));
        await page.waitForTimeout(600);
        const p = await pointing(page);
        if (step.target && !step.panel) {
          if (p.ringed.length !== 1) wrong.push(`${step.id}: rings on ${p.ringed.join(', ') || 'nothing'}`);
          if (p.ring !== 'solid') wrong.push(`${step.id}: no ring round ${p.ringed.join()}`);
        }
        if (!p.pressable) wrong.push(`${step.id}: ${p.ringed.join()} is under something`);
        if (p.covers.length) wrong.push(`${step.id}: the arrow lies on ${p.covers.join(', ')}`);
        if (p.near !== null && p.near > 6)
          wrong.push(`${step.id}: the arrow is ${p.near} px from its button`);
        await nothingCovered(page, step.id);
        // The card is a small one, and folds to a line at a tap (or by itself, once read).
        const box = (await card.boundingBox())!;
        if (orient === 'landscape') {
          if (box.width > 260) wrong.push(`${step.id}: the card is ${Math.round(box.width)} px wide`);
          const town = await townWidth(page);
          if (town < 0.5) wrong.push(`${step.id}: the town has ${Math.round(town * 100)} % of the width`);
        } else if (box.height > 200) wrong.push(`${step.id}: the card is ${Math.round(box.height)} px high`);
        // …and folded, the same.
        if (await page.getByTestId('tutorial-fold').isVisible()) {
          await page.getByTestId('tutorial-fold').tap();
          await expect(card).toHaveAttribute('data-folded', '');
          await page.waitForTimeout(400);
          const q = await pointing(page);
          if (q.covers.length) wrong.push(`${step.id}, folded: the arrow lies on ${q.covers.join(', ')}`);
          const line = (await card.boundingBox())!;
          if (line.height > 50) wrong.push(`${step.id}: the line is ${Math.round(line.height)} px high`);
          await nothingCovered(page, `${step.id}, folded`);
        }
      }
      expect(wrong).toEqual([]);
      errs.check();
    });

    test(`what is built is put down, and one finger moves the map again (${name})`, async ({ page }) => {
      test.setTimeout(420_000);
      const errs = watchErrors(page);
      await open(page, './?paused=1&seed=phone', phone.insets);
      const f = await fingers(page);
      const cz = await overStart(page, orient);
      await frames(page, 3);

      // A road, dragged: one question, small, beside the road and not over it.
      await page.getByTestId('tool-road').tap();
      expect(await lit(page)).toEqual(['tool-road']);
      const [a, b] = [await screen(page, 20, cz), await screen(page, 250, cz)];
      expect(await onMap(page, a), 'the road’s start is on the map').toBe(true);
      expect(await onMap(page, b), 'the road’s end is on the map').toBe(true);
      await f.drag([a, b], 8);
      const ask = page.getByTestId('tool-question');
      await expect(ask).toContainText('costs $');
      await page.waitForTimeout(400);
      const q = await boxOf(page, '[data-testid="tool-question"]');
      expect(q.right - q.left, 'as wide as its words').toBeLessThan(250);
      expect(q.bottom - q.top, 'as tall as its words and buttons').toBeLessThan(120);
      const road: Pt[] = [];
      for (let k = 0; k <= 12; k++) road.push(await screen(page, 20 + (230 * k) / 12, cz));
      const over = road.filter((p) => p.x > q.left && p.x < q.right && p.y > q.top && p.y < q.bottom);
      expect(over, 'the card is not over the road').toEqual([]);
      const away = Math.min(
        ...road.map((p) =>
          Math.hypot(Math.max(q.left - p.x, 0, p.x - q.right), Math.max(q.top - p.y, 0, p.y - q.bottom)),
        ),
      );
      expect(away, 'and is near it').toBeLessThan(90);
      const look = await page.evaluate(() => {
        const of = (id: string) => {
          const el = document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return { back: s.backgroundColor, outline: s.outlineStyle, w: r.width, h: r.height };
        };
        const accent = document.createElement('i');
        accent.style.background = 'var(--color-accent)';
        document.getElementById('ui')!.append(accent);
        const blue = getComputedStyle(accent).backgroundColor;
        accent.remove();
        const seen = (s: string) =>
          [...document.querySelectorAll<HTMLElement>(s)].filter((e) => e.getBoundingClientRect().width > 0);
        return {
          yes: of('tool-question-yes'),
          no: of('tool-question-no'),
          blue,
          focus: document.activeElement?.tagName,
          done: seen('[data-testid="road-done"]').length,
          row: seen('.subbar').length,
          ringed: seen('[data-guide]').length,
        };
      });
      expect(look.yes.back, 'a yes that only builds is blue').toBe(look.blue);
      for (const press of [look.yes, look.no]) {
        expect(press.h).toBeGreaterThanOrEqual(43.5);
        expect(press.h, 'no slab').toBeLessThan(50);
        expect(press.w).toBeLessThan(130);
        expect(press.outline, 'a finger leaves no ring').toBe('none');
      }
      expect(look.done + look.row, 'only the question’s own buttons').toBe(0);
      await nothingCovered(page, 'the road’s question');

      // Built: put down, its row open with nothing lit, and one finger moves the map.
      const roads = (await state(page)).segments;
      await page.getByTestId('tool-question-yes').tap();
      await expect.poll(async () => (await state(page)).segments).toBeGreaterThan(roads);
      await expect(page.getByTestId('road-options')).toBeVisible();
      const putDown = async (what: string, button: string) => {
        await expect.poll(async () => (await tools(page)).active, { message: what }).toBe('select');
        await expect.poll(() => chosen(page), { message: `${what}: nothing in the row is lit` }).toEqual([]);
        expect(await lit(page), `${what}: its own button is`).toEqual([button]);
        await expect(page.getByTestId('tool-hint')).toHaveCount(0);
        const mid = { x: page.viewportSize()!.width * 0.62, y: page.viewportSize()!.height * 0.42 };
        expect(await onMap(page, mid), `${what}: a finger's spot of map`).toBe(true);
        const was = await cam(page);
        const built = await state(page);
        await f.drag([mid, { x: mid.x - 90, y: mid.y + 30 }], 6);
        await frames(page, 3);
        const now = await cam(page);
        expect(Math.hypot(now.x - was.x, now.z - was.z), `${what}: one finger moves the map`).toBeGreaterThan(
          20,
        );
        await expect(ask).toHaveCount(0);
        expect((await state(page)).segments, `${what}: and builds nothing`).toBe(built.segments);
        await overStart(page, orient);
        await frames(page, 3);
      };
      await putDown('the road', 'tool-road');

      // Another is one tap away; tapped rather than dragged, it ends the same.
      await page.getByTestId('road-street').tap();
      expect((await tools(page)).active).toBe('road');
      expect(await chosen(page)).toContain('road-street');
      const from = await screen(page, 140, cz);
      const to = await screen(page, 140, cz - 80);
      await f.tap(from);
      await expect(page.getByTestId('road-done')).toBeVisible();
      await f.tap(to);
      await answerTap(page);
      await expect(page.getByTestId('road-options')).toBeVisible();
      await expect.poll(async () => (await tools(page)).active).toBe('select');
      // A road begun and given up puts the tool down as well.
      await page.getByTestId('road-street').tap();
      await f.tap(from);
      await page.getByTestId('road-done').tap();
      await putDown('a road given up', 'tool-road');

      // Zoning stays in hand: people paint several strokes in a row.
      await page.getByTestId('tool-zone').tap();
      expect(await lit(page)).toEqual(['tool-zone']);
      await f.drag([await screen(page, 60, cz + 30), await screen(page, 200, cz + 30)], 8);
      await expect.poll(async () => (await state(page)).zoned.R).toBeGreaterThan(0);
      expect((await tools(page)).active).toBe('zone');

      // Build: the only one lit, and its sheet no taller than what is in it.
      await page.getByTestId('tool-build').tap();
      await expect(page.getByTestId('build-sheet')).toBeVisible();
      expect(await lit(page)).toEqual(['tool-build']);
      const empty = await page.evaluate(() => {
        const sheet = document.querySelector('[data-testid="build-sheet"]')!;
        const last = Math.max(
          ...[...sheet.querySelectorAll('button')].map((b) => b.getBoundingClientRect().bottom),
        );
        return Math.min(sheet.getBoundingClientRect().bottom, innerHeight) - last;
      });
      expect(empty, 'empty sheet under the last row (px)').toBeLessThan(45);
      await nothingCovered(page, 'the Build sheet');
      await page.getByTestId('tool-build').tap();

      // A building: asked beside its footprint, built, put down, and nothing said over it.
      const spots: [number, number][] = [70, 100, 180, 210, 230].flatMap((x): [number, number][] => [
        [x, cz - 30],
        [x, cz + 30],
      ]);
      await pickBuilding(page, 'power', 'wind');
      expect(await chosen(page)).toEqual(['place-wind']);
      const spot = await holdForSpot(page, f, spots, 'wind');
      // (The hint of the long press keeps off the tools, the bars and the row.)
      await nothingCovered(page, 'the building’s hint');
      const hint = await boxOf(page, '[data-testid="tool-hint"]');
      for (const bar of ['.phone-bar', '.topbar', '.subbar'])
        expect(apart(hint, await boxOf(page, bar)), `the hint is clear of ${bar}`).toBe(true);
      await f.tap(spot);
      await expect(ask).toContainText('costs $');
      await page.waitForTimeout(400);
      const c = await boxOf(page, '[data-testid="tool-question"]');
      expect(spot.x > c.left && spot.x < c.right && spot.y > c.top && spot.y < c.bottom).toBe(false);
      await answerTap(page);
      await expect(page.getByTestId('toast').filter({ hasText: 'built' }).last()).toBeVisible();
      await expect(page.getByTestId('place-options')).toBeVisible();
      await putDown('the building', 'tool-build');
      // A tap on the map now looks at what is there: the building itself.
      await f.tap(
        await page.evaluate(() => {
          const g = window.__game!;
          const last = g.getCivics().at(-1)!;
          return g.worldToScreen(last.x, last.z);
        }),
      );
      await expect(page.getByTestId('inspector')).toBeVisible();
      await page.getByTestId('inspector').getByLabel('Close').first().tap();
      await page.getByTestId('place-wind').tap();
      expect(await tools(page)).toMatchObject({ active: 'place', place: { armed: true, def: 'wind' } });

      // Clear stays in hand.
      await page.getByTestId('tool-bulldoze').tap();
      await f.tap(await screen(page, 140, cz - 50));
      await answerTap(page, 'Clear');
      await frames(page, 3);
      expect((await tools(page)).active).toBe('bulldoze');
      errs.check();
    });

    test(`a tax set to the point by a finger, under a title with room round it (${name})`, async ({
      page,
    }) => {
      test.setTimeout(300_000);
      const errs = watchErrors(page);
      await open(page, './?paused=1&seed=phone', phone.insets);
      const f = await fingers(page);
      const cz = await overStart(page, orient);
      await page.evaluate(
        (cz) =>
          window.__game!.dispatch({
            type: 'buildRoad',
            road: 'street',
            points: [
              { x: 0, z: cz },
              { x: 260, z: cz },
            ],
          }),
        cz,
      );
      await frames(page, 3);
      // The zone tool's hint, up as the budget opens, goes.
      await page.getByTestId('tool-zone').tap();
      await f.drag([await screen(page, 60, cz + 30), await screen(page, 180, cz + 30)], 6);
      await expect(page.getByTestId('tool-hint')).toBeVisible();
      const hint = await boxOf(page, '[data-testid="tool-hint"]');
      for (const bar of ['.phone-bar', '.topbar', '.subbar'])
        expect(apart(hint, await boxOf(page, bar)), `the hint is clear of ${bar}`).toBe(true);
      await page.getByTestId('open-budget').tap();
      const budget = page.getByTestId('budget');
      await expect(budget).toBeVisible();
      await page.getByTestId('budget-tab-taxes').tap();
      await frames(page, 3);
      await expect(page.getByTestId('tool-hint')).toHaveCount(0);
      // The handle, the title, the treasury and the close button each have a place of their own.
      const head = await page.evaluate(() => {
        const h = document.querySelector<HTMLElement>('[data-testid="budget"] > header')!;
        const s = getComputedStyle(h, '::before');
        const r = h.getBoundingClientRect();
        const left = r.left + parseFloat(s.left) + parseFloat(s.marginLeft);
        const top = r.top + parseFloat(s.top) + parseFloat(s.marginTop);
        const box = (el: Element) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const q = range.getBoundingClientRect();
          return { left: q.left, top: q.top, right: q.right, bottom: q.bottom };
        };
        const x = h.querySelector('button')!.getBoundingClientRect();
        return {
          handle: { left, top, right: left + parseFloat(s.width), bottom: top + parseFloat(s.height) },
          title: box(h.querySelector('h2')!),
          treasury: box(h.querySelector('.budget-summary')!),
          close: { left: x.left, top: x.top, right: x.right, bottom: x.bottom },
          screen: innerWidth,
        };
      });
      const parts = [head.handle, head.title, head.treasury, head.close];
      for (let i = 0; i < parts.length; i++)
        for (let k = i + 1; k < parts.length; k++)
          expect(
            apart(parts[i]!, parts[k]!),
            `parts ${i} and ${k} of the title: ${JSON.stringify(head)}`,
          ).toBe(true);
      if (orient === 'landscape')
        expect(head.title.left - head.handle.right, 'room beside the handle').toBeGreaterThanOrEqual(6);
      expect(head.close.right).toBeLessThanOrEqual(head.screen);

      // − and +: one step a tap, more while held; the track is wide and the thumb a finger's size.
      const tax = page.getByTestId('tax-R0');
      const at = async () => Number(await tax.inputValue());
      const rate = () => page.evaluate(async () => (await window.__game!.getLedger()).taxes.R[0]);
      const was = await at();
      await page.getByTestId('tax-R0-more').tap();
      await expect.poll(at).toBe(was + 1);
      await expect.poll(rate).toBe(was + 1);
      await page.getByTestId('tax-R0-less').tap();
      await page.getByTestId('tax-R0-less').tap();
      await expect.poll(rate).toBe(was - 1);
      await expect(page.getByTestId('tax-row-R0')).toContainText(`${was - 1}%`);
      const more = (await page.getByTestId('tax-R0-more').boundingBox())!;
      expect(Math.min(more.width, more.height)).toBeGreaterThanOrEqual(43.5);
      await f.hold({ x: more.x + more.width / 2, y: more.y + more.height / 2 }, 1_100);
      const held = await at();
      expect(held, 'held, it goes on').toBeGreaterThanOrEqual(was + 2);
      await page.waitForTimeout(500);
      expect(await at(), 'and stops when let go').toBe(held);
      await expect.poll(rate).toBe(held);
      await expect(page.getByTestId('touch-tip')).toHaveCount(0);
      const track = (await tax.boundingBox())!;
      expect(track.width, 'a track wide enough to use').toBeGreaterThan(140);
      expect(track.height).toBeGreaterThanOrEqual(43.5);
      // Dragged by its thumb it moves in its own steps.
      const max = Number(await tax.getAttribute('max'));
      const thumb = 30.4;
      const x = track.x + thumb / 2 + ((track.width - thumb) * held) / max;
      await f.drag(
        [
          { x, y: track.y + 22 },
          { x: track.x + thumb / 2 + ((track.width - thumb) * 5) / max, y: track.y + 22 },
        ],
        10,
      );
      const dragged = await at();
      expect(Number.isInteger(dragged)).toBe(true);
      expect(Math.abs(dragged - 5), `dragged to 5 %, and it says ${dragged}`).toBeLessThanOrEqual(1);
      expect(await phoneProblems(page, '[data-testid="budget"]')).toEqual([]);
      await nothingCovered(page, 'the taxes');
      if (orient === 'landscape')
        expect(await townWidth(page), 'the town beside the budget').toBeGreaterThan(0.4);
      errs.check();
    });
  });
}

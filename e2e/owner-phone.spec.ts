import { expect, test, type Page } from '@playwright/test';
import { TUTORIAL, TUTORIAL_EVENTS, type TutorialStep } from '../src/client/tutorial';
import { clickMain, watchErrors } from './helpers';
import {
  answerTap,
  fingers,
  holdForSpot,
  insets,
  nothingCovered,
  onMap,
  ownersPhone,
  phoneProblems,
  pickBuilding,
  touches,
  type Insets,
  type Orient,
} from './phone';
import { findSpot, frames, screen, settings, state } from './ui';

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

/** The tutorial's cards about the people of a town: in an empty one the button they point at isn't out yet. */
const LIVED_IN = ['firstWalk', 'firstMate'];

const QUICK = { reportsNotice: true, quality: 'phone', shadows: false, drawDistance: 'near' };

async function open(page: Page, url: string, sides: Insets, more = {}): Promise<void> {
  await insets(page, sides);
  await settings(page, { ...QUICK, ...more });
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
          : { x: 150, z: (z as number) + 30, distance: 900, yaw: 0, tilt: 0.35 },
      ),
    [z, orient === 'landscape'] as const,
  );
  return z;
}

/** A street from the highway's end, laid without the tools. */
async function street(page: Page, cz: number): Promise<void> {
  const r = await page.evaluate(
    (cz) =>
      window.__game!.dispatch({
        type: 'buildRoad',
        road: 'street',
        points: [
          { x: 24, z: cz },
          { x: 260, z: cz },
        ],
      }),
    cz,
  );
  expect(r).toMatchObject({ ok: true });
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
      const f = await fingers(page);
      const wrong: string[] = [];
      const look = async (step: TutorialStep) => {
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
        // (A tap as quick as a finger's: with a second between its two ends, on a busy computer, the card folded by
        // itself in the middle of it, and what was let go there was the folded line, which opens it.)
        if (await page.getByTestId('tutorial-fold').isVisible()) {
          const hide = await page.evaluate(() => {
            const r = document.querySelector('[data-testid="tutorial-fold"]')?.getBoundingClientRect();
            return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
          });
          if (hide) await f.tap(hide);
          await expect(card).toHaveAttribute('data-folded', '');
          await page.waitForTimeout(400);
          const q = await pointing(page);
          if (q.covers.length) wrong.push(`${step.id}, folded: the arrow lies on ${q.covers.join(', ')}`);
          const line = (await card.boundingBox())!;
          if (line.height > 50) wrong.push(`${step.id}: the line is ${Math.round(line.height)} px high`);
          await nothingCovered(page, `${step.id}, folded`);
        }
      };
      const cards = [...TUTORIAL, ...TUTORIAL_EVENTS];
      for (const step of cards) if (!LIVED_IN.includes(step.id)) await look(step);
      // (What only comes where people live, on a town with people in it, and by the same measures.)
      await page.goto('./');
      await clickMain(page, 'main-load', { timeout: 120_000, tap: true });
      await Promise.all([
        page.waitForURL(/\?load=/),
        page.getByTestId('import-file').setInputFiles('Saves/Ashton.citybloom'),
      ]);
      await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
      await frames(page, 3);
      for (const step of cards) if (LIVED_IN.includes(step.id)) await look(step);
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
      await expect(ask).toContainText(/costs? \$/);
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
      await expect(ask).toContainText(/costs? \$/);
      await page.waitForTimeout(400);
      const c = await boxOf(page, '[data-testid="tool-question"]');
      expect(spot.x > c.left && spot.x < c.right && spot.y > c.top && spot.y < c.bottom).toBe(false);
      // A menu opened before the answer has its room: the question makes way for it.
      for (const [button, menu] of [
        ['open-more', '[data-testid="topbar-panels"]'],
        ['tool-maps', '[data-testid="maps-menu"]'],
      ] as const) {
        await page.getByTestId(button).tap();
        await expect(page.locator(menu)).toBeVisible();
        await expect
          .poll(
            async () => apart(await boxOf(page, '[data-testid="tool-question"]'), await boxOf(page, menu)),
            {
              message: `the question is clear of ${menu}`,
            },
          )
          .toBe(true);
        await page.waitForTimeout(500);
        await page.getByTestId(button).tap();
        await expect(page.locator(menu)).toBeHidden();
      }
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

      // Picked, and its button pressed again: put down, its row still open; pressed once more it is back.
      // (A quick double tap is one press; half a second later it is two.)
      const wind = page.getByTestId('place-wind');
      await page.waitForTimeout(600);
      await wind.tap();
      await putDown('a building put down by its own button', 'tool-build');
      await expect(page.getByTestId('place-options')).toBeVisible();
      await page.waitForTimeout(600);
      const w = (await wind.boundingBox())!;
      await f.tap({ x: w.x + w.width / 2, y: w.y + w.height / 2 }, 2);
      await expect.poll(() => chosen(page), { message: 'a double tap picks it up' }).toEqual(['place-wind']);
      await page.waitForTimeout(600);
      await wind.tap();
      await expect.poll(() => chosen(page)).toEqual([]);
      // Held, a choice says what it is, what it does and what it costs, over itself, and is not picked up.
      const card = page.getByTestId('held-tip');
      const told = async (id: string, says: (string | RegExp)[]) => {
        const button = page.getByTestId(id);
        const b = (await button.boundingBox())!;
        await f.hold({ x: b.x + b.width / 2, y: b.y + b.height / 2 }, 800);
        await expect(card, id).toBeVisible();
        for (const w of says) await expect(card, id).toContainText(w);
        const c = (await card.boundingBox())!;
        const me = { left: c.x, top: c.y, right: c.x + c.width, bottom: c.y + c.height };
        const vp = page.viewportSize()!;
        expect(
          me.left >= 0 && me.top >= 0 && me.right <= vp.width && me.bottom <= vp.height,
          `${id}: whole`,
        ).toBe(true);
        expect(apart(me, { left: b.x, top: b.y, right: b.x + b.width, bottom: b.y + b.height }), id).toBe(
          true,
        );
        expect(apart(me, await boxOf(page, '.phone-bar')), `${id}: clear of the tools`).toBe(true);
        const small = await card.evaluate((el) =>
          Math.min(...[...el.querySelectorAll('*')].map((x) => parseFloat(getComputedStyle(x).fontSize))),
        );
        expect(small, `${id}: its smallest words (px)`).toBeGreaterThanOrEqual(13);
        expect(await chosen(page), `${id}: held, not picked`).toEqual([]);
        // It stays to be read once the finger has gone, and goes at the next touch.
        await page.waitForTimeout(1_500);
        await expect(card, id).toBeVisible();
      };
      await told('place-coal', [
        'Coal power plant',
        /\$[\d,]+ to build · \$[\d,]+ a month/,
        '900 MW of power',
      ]);
      await told('place-gas', ['Gas power plant', /Unlocks at [\d,]+ residents/, 'a month']);
      await page.getByTestId('tool-road').tap();
      await expect(card).toHaveCount(0);
      await page.getByTestId('road-street').tap();
      await page.waitForTimeout(600);
      await page.getByTestId('road-street').tap();
      await expect.poll(() => chosen(page)).toEqual([]);
      await told('road-street', ['Street', '$10 a metre', '2 lanes', 'km/h']);
      await told('road-boulevard', ['Boulevard', /Unlocks at [\d,]+ residents/]);
      // The same for a road half drawn, which goes with it, and for a zone once it has been used.
      await page.getByTestId('road-avenue').tap();
      await f.tap(from);
      await expect(page.getByTestId('road-done')).toBeVisible();
      await page.getByTestId('road-avenue').tap();
      await expect(page.getByTestId('road-done')).toHaveCount(0);
      await putDown('a road type', 'tool-road');
      await page.getByTestId('tool-zone').tap();
      // (Residential comes lit with Zones: pressing it first is choosing it, not putting it down.)
      await page.getByTestId('zone-R').tap();
      expect(await chosen(page)).toEqual(['zone-R']);
      await page.waitForTimeout(600);
      await page.getByTestId('zone-R').tap();
      await putDown('a zone', 'tool-zone');
      await expect(page.getByTestId('zone-options')).toBeVisible();
      await page.getByTestId('zone-I').tap();
      expect(await tools(page)).toMatchObject({ active: 'zone' });

      // Clear stays in hand.
      await page.getByTestId('tool-bulldoze').tap();
      await f.tap(await screen(page, 140, cz - 50));
      await answerTap(page, 'Clear');
      await frames(page, 3);
      expect((await tools(page)).active).toBe('bulldoze');
      errs.check();
    });

    if (name === 'upright')
      test('with the interface at its biggest, the tools have their names and a finger gets to the last tab', async ({
        page,
      }) => {
        test.setTimeout(200_000);
        const errs = watchErrors(page);
        await open(page, './?paused=1&seed=phone', phone.insets, { uiScale: 1.4 });
        const cut = await page.$$eval('.phone-bar .phone-label', (all) =>
          all.filter((l) => l.scrollWidth > l.clientWidth).map((l) => l.textContent),
        );
        expect(cut, 'the tools’ names are whole').toEqual([]);
        const f = await fingers(page);
        for (const [panel, id] of [
          ['budget', 'budget-tab-history'],
          ['city', 'city-tab-achievements'],
        ] as const) {
          await page.evaluate((p) => window.__game!.openPanel(p), panel);
          const tab = page.getByTestId(id);
          await expect(tab).toBeAttached();
          await page.waitForTimeout(600);
          // (A row that scrolls may be squeezed by a long list under it.)
          expect(await tab.evaluate((t) => t.parentElement!.clientHeight)).toBeGreaterThanOrEqual(43);
          const at = async () => {
            const b = (await tab.boundingBox())!;
            return { x: b.x + b.width / 2, y: b.y + b.height / 2, right: b.x + b.width };
          };
          // The row is pushed along by a finger, as the tools' is.
          const { y } = await at();
          await f.drag(
            [
              { x: 330, y },
              { x: 60, y },
            ],
            10,
          );
          await expect.poll(async () => (await at()).right, { message: id }).toBeLessThanOrEqual(402);
          await page.waitForTimeout(400);
          await f.tap(await at());
          await expect(tab).toHaveAttribute('aria-selected', 'true');
        }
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
      await street(page, cz);
      await frames(page, 3);
      // The zone tool's hint lay across the budget's title.
      await page.getByTestId('tool-zone').tap();
      await f.drag([await screen(page, 60, cz + 30), await screen(page, 180, cz + 30)], 6);
      // Painted, and the finger lifted: its brush and its hint go with it, whatever opens next.
      await expect(page.getByTestId('tool-hint')).toHaveCount(0);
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
      // (Held until it has: a town drawn in software beside the budget lets through two steps a second.)
      const touch = await touches(page);
      await touch('touchStart', [{ x: more.x + more.width / 2, y: more.y + more.height / 2, id: 1 }]);
      await expect.poll(at, { message: 'held, it goes on', intervals: [50] }).toBeGreaterThanOrEqual(was + 2);
      await touch('touchEnd', []);
      await frames(page, 2);
      const held = await at();
      await page.waitForTimeout(500);
      expect(await at(), 'and stops when let go').toBe(held);
      await expect.poll(rate).toBe(held);
      await expect(page.getByTestId('touch-tip')).toHaveCount(0);
      const track = (await tax.boundingBox())!;
      expect(track.width, 'a track wide enough to use').toBeGreaterThan(140);
      expect(track.height).toBeGreaterThanOrEqual(43.5);
      // Dragged by its thumb it moves in its own steps. (WebKit's own slider takes no made-up finger.)
      if (page.context().browser()!.browserType().name() === 'chromium') {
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
      }
      expect(await phoneProblems(page, '[data-testid="budget"]')).toEqual([]);
      await nothingCovered(page, 'the taxes');
      if (orient === 'landscape')
        expect(await townWidth(page), 'the town beside the budget').toBeGreaterThan(0.4);
      // Six tabs in the City panel, and the shortest of them (Paint) is a full press wide.
      await page.evaluate(() => window.__game!.openPanel('city'));
      await expect(page.getByTestId('city-tab-paint')).toBeVisible();
      const tabs = await page.$$eval('.city > .tabs .tab', (all) =>
        all.map((t) => t.getBoundingClientRect().width),
      );
      expect(Math.min(...tabs)).toBeGreaterThanOrEqual(43.5);
      errs.check();
    });
  });
}

/** The size on show against what is drawn and laid out. */
const fit = (page: Page) =>
  page.evaluate(() => {
    const c = document.getElementById('scene') as HTMLCanvasElement;
    const ui = document.getElementById('ui')!;
    const bar = document.querySelector('.phone-bar')!.getBoundingClientRect();
    return {
      w: innerWidth,
      h: innerHeight,
      drawn: Math.round((100 * c.width) / c.height) / 100,
      shown: Math.round((100 * c.clientWidth) / c.clientHeight) / 100,
      camera: Math.round(100 * window.__game!.getFit().aspect) / 100,
      orient: ui.dataset.orient,
      // Sideways the tools stand in a column at the left; upright they lie along the foot.
      tools: bar.height > bar.width ? 'side' : 'foot',
    };
  });

test.describe('a phone turned', () => {
  test.use(ownersPhone('portrait').use);

  test('the city and the interface take the new shape, whatever the browser says of it', async ({ page }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    // An iPhone may send its one event before the size is in, or none at all: here none gets through, but
    // for those the test sends itself, before anything has changed.
    await page.addInitScript(() => {
      const w = window as unknown as { __tell?: boolean };
      const hush = (e: Event) => !w.__tell && e.stopImmediatePropagation();
      for (const type of ['resize', 'orientationchange', 'pageshow'])
        window.addEventListener(type, hush, true);
      window.visualViewport?.addEventListener('resize', hush, true);
      window.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    });
    await settings(page, QUICK);
    await page.goto('./?paused=1&seed=phone');
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
    const right = async (what: string, w: number, h: number) => {
      await expect.poll(async () => (await fit(page)).camera, { message: what }).toBeCloseTo(w / h, 1);
      const f = await fit(page);
      expect(f, what).toMatchObject({
        w,
        h,
        orient: w > h ? 'landscape' : 'portrait',
        tools: w > h ? 'side' : 'foot',
      });
      expect(f.drawn, `${what}: drawn as it is shown`).toBeCloseTo(f.shown, 1);
      expect(f.camera, `${what}: the camera’s shape`).toBeCloseTo(f.shown, 1);
    };
    const [up, side] = [
      { width: 402, height: 874 },
      { width: 874, height: 402 },
    ];
    await right('as it opened', 402, 874);
    await page.setViewportSize(side);
    await right('turned, with no word of it', 874, 402);
    // The event first, the size after it.
    await page.evaluate(() => {
      const w = window as unknown as { __tell?: boolean };
      w.__tell = true;
      window.dispatchEvent(new Event('orientationchange'));
      window.dispatchEvent(new Event('resize'));
      w.__tell = false;
    });
    await page.setViewportSize(up);
    await right('told too soon', 402, 874);
    // There and back and there again, and Safari's bars sliding in.
    await page.setViewportSize(side);
    await page.setViewportSize(up);
    await page.setViewportSize(side);
    await right('turned three times over', 874, 402);
    await page.setViewportSize({ width: 874, height: 340 });
    await right('with the browser’s bars', 874, 340);
    // Left scrolled by the turn (an iPhone, opened from the Home Screen), the page goes back to its place: a
    // tap means what is drawn under it. While a name is typed the keyboard may move it.
    await page.evaluate(() => {
      const root = document.documentElement;
      root.style.overflow = 'auto';
      document.body.style.cssText = 'overflow: visible; height: 2000px';
      window.scrollTo(0, 47);
    });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    // (What the game asks of the page is counted: WebKit moves it about by itself for a field.)
    await page.evaluate(() => {
      const w = window as unknown as { __asked: number };
      w.__asked = 0;
      const go = window.scrollTo.bind(window) as (x: number, y: number) => void;
      window.scrollTo = ((x: number, y: number) => {
        w.__asked++;
        go(x, y);
      }) as typeof window.scrollTo;
      const field = document.createElement('input');
      field.id = 'typing';
      document.body.append(field);
      field.focus({ preventScroll: true });
      go(0, 47);
    });
    await page.waitForTimeout(600);
    expect(
      await page.evaluate(() => (window as unknown as { __asked: number }).__asked),
      'the keyboard’s own scroll is left alone',
    ).toBe(0);
    await page.evaluate(() => document.getElementById('typing')!.remove());
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    // Nothing is left measuring for ever.
    const fits = () => page.evaluate(() => window.__game!.getFit().fits);
    const n = await fits();
    await frames(page, 20);
    expect(await fits()).toBe(n);
    errs.check();
  });
});

for (const [name, orient] of [
  ['sideways', 'landscape'],
  ['upright', 'portrait'],
] as [string, Orient][]) {
  const phone = ownersPhone(orient);
  test.describe(`a milestone, ${name}`, () => {
    test.use(phone.use);
    test(`its card is small, closes, and covers nothing (${name})`, async ({ page }) => {
      test.setTimeout(300_000);
      const errs = watchErrors(page);
      await open(page, './?new=1&name=Cardton&tutorial=1&seed=phone', phone.insets);
      await page.evaluate(() => window.__game!.showTutorialStep('grow1000'));
      const card = page.getByTestId('milestone-banner');
      // The longest list there is, and the village's.
      for (const m of [1, 4]) {
        await page.evaluate((m) => window.__game!.celebrate(m), m);
        await expect(card).toBeVisible();
        await page.waitForTimeout(700);
        const b = (await card.boundingBox())!;
        expect(b.width, 'no wider than it need be').toBeLessThanOrEqual(orient === 'landscape' ? 290 : 392);
        expect(b.height, 'nor higher').toBeLessThan(orient === 'landscape' ? 320 : 330);
        // As tall as its words: no empty foot.
        const foot = await card.evaluate((el) => {
          const last = Math.max(
            ...[...el.querySelectorAll('li')].map((l) => l.getBoundingClientRect().bottom),
          );
          return el.getBoundingClientRect().bottom - last;
        });
        expect(foot, 'empty under its list (px)').toBeLessThan(20);
        await nothingCovered(page, `milestone ${m}`);
        const x = (await page.getByTestId('milestone-close').boundingBox())!;
        expect(Math.min(x.width, x.height)).toBeGreaterThanOrEqual(43.5);
        await page.getByTestId('milestone-close').tap();
        await expect(card).toHaveCount(0);
      }
      // A tip is as small a card: a heading, a line or two and its buttons, with the whole of it a tap away.
      // (The tutorial over first: folded, then opened whole, it has the way out.)
      if (await page.getByTestId('tutorial-fold').isVisible()) await page.getByTestId('tutorial-fold').tap();
      await page.getByTestId('tutorial').tap();
      await page.getByTestId('tutorial-skip').tap();
      await expect(page.getByTestId('tutorial')).toHaveCount(0);
      for (const id of ['junctions', 'friendsAtWar', 'people']) {
        expect(await page.evaluate((id) => window.__game!.showTip(id), id)).toBe(true);
        const tip = page.getByTestId('tip');
        await expect(tip.locator('h3')).toBeVisible();
        await page.waitForTimeout(500);
        const t = (await tip.boundingBox())!;
        expect(t.width, id).toBeLessThanOrEqual(orient === 'landscape' ? 260 : 330);
        expect(t.height, id).toBeLessThan(170);
        await nothingCovered(page, `the tip ${id}`);
        expect(await phoneProblems(page, '[data-testid=tip]'), id).toEqual([]);
      }
      await page.getByTestId('tip-more').tap();
      await expect(page.getByTestId('tip')).toContainText('they keep a diary, and you are in it');
      await page.getByTestId('tip-ok').tap();
      await expect(page.getByTestId('tip')).toHaveCount(0);
      // It waits for a panel to close, and goes by itself in the end.
      await page.getByTestId('open-budget').tap();
      await page.evaluate(() => window.__game!.celebrate(1));
      await page.waitForTimeout(600);
      await expect(card).toHaveCount(0);
      await page.getByTestId('budget').getByLabel('Close').tap();
      await expect(card).toBeVisible();
      await expect(card).toHaveCount(0, { timeout: 20_000 });
      errs.check();
    });
  });
}

test.describe('with a mouse', () => {
  test('the lit choice clicked again is put down, with its row open; a building placed stays in hand', async ({
    page,
  }) => {
    test.setTimeout(300_000);
    const errs = watchErrors(page);
    await settings(page, QUICK);
    await page.goto('./?paused=1&seed=phone');
    await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 120_000 });
    const cz = (await state(page)).highwayZ;
    await street(page, cz);
    await page.evaluate(
      (cz) => window.__game!.setCamera({ x: 150, z: cz, distance: 480, yaw: 0, tilt: 0.4 }),
      cz,
    );
    await frames(page, 3);
    const put = async (button: string, row: string) => {
      await page.waitForTimeout(600);
      await page.getByTestId(button).click();
      await expect.poll(async () => (await tools(page)).active, { message: button }).toBe('select');
      await expect(page.getByTestId(row)).toBeVisible();
      await expect(page.locator(`[data-testid="${row}"] .tool-btn.active`)).toHaveCount(0);
      await expect(page.getByTestId('tool-hint')).toHaveCount(0);
    };
    // A building, held over the street, then put down by its own button.
    await page.getByTestId('tool-parks').click();
    await page.getByTestId('place-park_small').click();
    const spot = await screen(page, 120, cz - 24);
    await page.mouse.move(spot.x, spot.y);
    await expect(page.getByTestId('tool-hint')).toBeVisible();
    await put('place-park_small', 'place-options');
    // A drag of the map is the map's again.
    const was = await cam(page);
    await page.mouse.move(spot.x, spot.y);
    await page.mouse.down();
    await page.mouse.move(spot.x + 120, spot.y + 20, { steps: 6 });
    await page.mouse.up();
    await frames(page, 3);
    const now = await cam(page);
    expect(Math.hypot(now.x - was.x, now.z - was.z)).toBeGreaterThan(20);
    // Picked up again and placed, it stays in hand: with a mouse the next goes in at once.
    await page.getByTestId('place-park_small').click();
    const civics = () => page.evaluate(() => window.__game!.getCivics().length);
    const before = await civics();
    const [x, z] = await findSpot(
      page,
      [100, 140, 180, 220].flatMap((x): [number, number][] => [
        [x, cz - 18],
        [x, cz + 18],
      ]),
      'a park',
    );
    const at = await screen(page, x, z);
    await page.mouse.click(at.x, at.y);
    await expect.poll(civics).toBe(before + 1);
    expect(await tools(page)).toMatchObject({ active: 'place', place: { armed: true } });
    await put('place-park_small', 'place-options');
    // Roads and zones, once chosen; Escape closes the row left open.
    await page.getByTestId('tool-road').click();
    await page.getByTestId('road-street').click();
    expect((await tools(page)).active, 'Street came lit with the tool: that was choosing it').toBe('road');
    await put('road-street', 'road-options');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('road-options')).toHaveCount(0);
    expect(await page.evaluate(() => window.__game!.getShell().screens)).toEqual([]);
    await page.getByTestId('tool-zone').click();
    await page.getByTestId('zone-C').click();
    await put('zone-C', 'zone-options');
    await page.getByTestId('tool-select').click();
    await expect(page.getByTestId('zone-options')).toHaveCount(0);
    errs.check();
  });
});

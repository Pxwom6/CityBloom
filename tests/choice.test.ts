import { describe, expect, it } from 'vitest';
import { CHOICE_WORDS, CHOICE_WORDS_MOST, doesWhat } from '../src/data/choiceWords';
import { CIVIC, CIVIC_DEFS } from '../src/data/civic';
import { ROAD_TYPES } from '../src/data/roads';
import { civicTip, figureOf, roadTip, stopTip } from '../src/ui/choice';
import { heldTipAt } from '../src/ui/layout';
import { upkeepHere } from '../src/client/upkeep';

type World = Parameters<typeof civicTip>[0];
const city = (population: number) =>
  ({ options: { difficulty: 'normal' }, stats: { population } }) as unknown as World;

describe('a choice’s card: what it does and what it costs', () => {
  it('says what every building and road does in a line or two', () => {
    const all = [...CIVIC_DEFS, ...Object.values(ROAD_TYPES).filter((r) => r.buildable)];
    for (const d of all) {
      const line = doesWhat(d);
      expect(line.length, `${d.id}: ${line}`).toBeLessThanOrEqual(CHOICE_WORDS_MOST);
      expect(line, d.id).toMatch(/\.$/);
      expect(line, d.id).not.toMatch(/see the|click/i);
    }
    // No words kept for something that isn't in the game.
    const ids = new Set<string>([...CIVIC_DEFS.map((d) => d.id), ...Object.keys(ROAD_TYPES)]);
    expect(Object.keys(CHOICE_WORDS).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('gives the price to build, and a month as this city really pays it', () => {
    const coal = CIVIC.get('coal')!;
    const small = civicTip(city(500), coal, false);
    expect(small.price).toBe(
      `$${coal.cost.toLocaleString('en-US')} to build · $${upkeepHere(city(500), coal.upkeep).toLocaleString('en-US')} a month`,
    );
    // A big city pays more to run the same plant, and its card says so.
    expect(upkeepHere(city(90_000), coal.upkeep)).toBeGreaterThan(upkeepHere(city(500), coal.upkeep));
    expect(civicTip(city(90_000), coal, false).price).not.toBe(small.price);
    expect(small.unlock).toBeUndefined();
    const gas = CIVIC.get('gas')!;
    expect(civicTip(city(500), gas, true).unlock).toBe(
      `Unlocks at ${gas.unlockPopulation.toLocaleString('en-US')} residents`,
    );
  });

  it('gives the figure that matters where there is one', () => {
    const says = (id: string) => figureOf(CIVIC.get(id)!);
    expect(says('coal')).toBe('900 MW of power');
    expect(says('pump')).toBe('260 units of water');
    expect(says('septic')).toBe('Takes 120 units of sewage');
    expect(says('clinic')).toMatch(/^\d+ patients · reaches about [\d,]+ m$/);
    expect(says('primary')).toMatch(/^\d+ pupils · reaches about/);
    expect(says('firestation')).toMatch(/^Reaches about [\d,]+ m$/);
    expect(says('busdepot')).toBe('6 buses of 50');
    expect(roadTip(city(500), 'street', false)).toMatchObject({ title: 'Street' });
    expect(roadTip(city(500), 'street', false).figure).toMatch(/^2 lanes · \d+ km\/h · climbs up to/);
    expect(stopTip(city(500), true, true).unlock).toContain('Unlocks at');
  });
});

describe('where a held button’s card stands', () => {
  /** An iPhone held sideways, right of its tools; and one upright. */
  const side = { left: 180, top: 6, right: 854, bottom: 382 };
  const up = { left: 8, top: 62, right: 394, bottom: 840 };
  const card = { width: 270, height: 110 };
  const box = (left: number, top: number, w = 100, h = 46) => ({
    left,
    top,
    right: left + w,
    bottom: top + h,
  });
  const over = (
    p: { x: number; y: number },
    b: { left: number; top: number; right: number; bottom: number },
  ) => p.x < b.right && p.x + card.width > b.left && p.y < b.bottom && p.y + card.height > b.top;

  it('over the button, whole on the screen, wherever the button is in its row', () => {
    for (const free of [side, up])
      for (const left of [free.left, 300, free.right - 60]) {
        const b = box(left, free.bottom - 50);
        const p = heldTipAt(card, b, free);
        expect(over(p, b)).toBe(false);
        expect(p.y + card.height).toBeLessThan(b.top);
        expect(p.x).toBeGreaterThanOrEqual(free.left);
        expect(p.x + card.width).toBeLessThanOrEqual(free.right);
      }
  });

  it('beside a tool of the rail, under a button at the top, and never off a very low screen', () => {
    const tool = box(120, 200, 50);
    const p = heldTipAt(card, tool, side);
    expect(p.x).toBe(side.left);
    expect(over(p, tool)).toBe(false);
    const top = box(400, 10);
    expect(heldTipAt(card, top, side).y).toBeGreaterThan(top.bottom);
    const low = { left: 170, top: 6, right: 592, bottom: 267 };
    const b = box(500, 215);
    const q = heldTipAt(card, b, low);
    expect(over(q, b)).toBe(false);
    expect(q.y).toBeGreaterThanOrEqual(6);
  });
});

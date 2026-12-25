import { beforeEach, describe, expect, it, vi } from 'vitest';
import { shapeOf } from '../../src/builder/shapes';
import { STARTS } from '../../src/builder/starts';
import { recipeText } from '../../src/builder/text';
import { MyBuildings } from '../../src/client/myBuildings';
import { readWork, Works } from '../../src/client/works';
import type { Game } from '../../src/game';
import { Studio } from '../../src/ui/builder/studio';
import { pageHere } from './pageHere';

/**
 * A phone's Back is a swipe in from the edge, where a finger turning the view begins: it steps out of what is open in
 * the builder, one thing at a time as Escape does, and the building stays as it is.
 */
pageHere();
beforeEach(() => void vi.stubGlobal('window', globalThis));

const open = () => {
  const game = {
    works: new Works(),
    buildings: new MyBuildings(),
    looksInCity: () => [] as string[],
  } as unknown as Game;
  return { game, studio: new Studio(game) };
};
const shop = STARTS.find((s) => s.id === 'shop')!;

/** (Its model is made behind the player's back as it is put away: a test ends once it is.) */
const made = (game: Game) => vi.waitFor(() => expect(game.buildings.all()).toHaveLength(1));

describe('Back in the builder', () => {
  it('goes a step at a time: the last card, a panel, the piece in hand, the building, and then out', async () => {
    const { game, studio } = open();
    studio.begin(shop.recipe, 'Shop', null);
    const s = studio.session!;
    s.tap('tree', [0, -1]);
    studio.finish();
    expect(studio.finishing).toBe(true);
    expect(game.builderBack!()).toBe(true);
    expect([studio.finishing, studio.session]).toEqual([false, s]);
    s.select(1);
    studio.open('size');
    expect(game.builderBack!()).toBe(true);
    expect([studio.panel, s.i]).toEqual([null, 1]);
    expect(game.builderBack!()).toBe(true);
    expect([s.i, s.canUndo, studio.session]).toEqual([-1, true, s]);
    // A piece being dragged goes back first.
    s.liftNew('hedge', [0, -1]);
    expect(game.builderBack!()).toBe(true);
    expect([s.carrying, studio.session]).toEqual([false, s]);
    // The building put away, kept; the box for a friend's code; and there is nothing left to step out of.
    expect(game.builderBack!()).toBe(true);
    await vi.waitFor(() => expect(studio.session).toBeNull());
    expect(game.works.list()).toMatchObject([{ name: 'Shop' }]);
    studio.code = true;
    expect(game.builderBack!()).toBe(true);
    expect(studio.code).toBe(false);
    expect(game.builderBack!()).toBe(false);
    studio.dispose();
    expect(game.builderBack).toBeNull();
    await made(game);
  });
});

describe('a building’s name', () => {
  it('is on the shelf as it will read tomorrow', async () => {
    const { game, studio } = open();
    studio.begin(shop.recipe, 'Shop', null);
    studio.finish();
    for (const [typed, called] of [
      ['🔥🔥', '🔥🔥'],
      ['Duck ', 'Duck'],
      ['', 'My building'],
    ]) {
      studio.rename(typed!);
      await studio.keepNow();
      expect(game.works.list().map((w) => w.name)).toEqual([called]);
      expect(readWork(JSON.parse(JSON.stringify(game.works.list()[0])))!.name).toBe(called);
    }
  });
});

describe('a building made by a newer version of the game', () => {
  it('is opened as a copy without what this one hasn’t got, and the whole one stays on the shelf', async () => {
    const { game, studio } = open();
    const whole = JSON.parse(recipeText(shop.recipe)) as { pieces: object[] };
    whole.pieces.push({ p: 'piece_of_next_year', at: [0, 0, 0] });
    const text = JSON.stringify(whole);
    const w = readWork({ id: 'b1', name: 'Shop', target: { kind: 'landmark', size: 2 }, text, at: 1 })!;
    await game.works.keep(w);
    expect(studio.resume(w)).toBe(true);
    studio.session!.tap('tree', [0, -1]);
    await studio.leave();
    expect(game.works.get('b1')!.text).toBe(text);
    expect(game.works.list()).toHaveLength(2);
    await made(game);
  });

  it('is left alone, and said to be, when it can’t be read at all', () => {
    const { game, studio } = open();
    const said: string[] = [];
    game.toast = (t: string) => said.push(t);
    const w = readWork({
      id: 'b1',
      name: 'Shop',
      target: { kind: 'landmark', size: 2 },
      text: '{"v":2}',
      at: 1,
    })!;
    expect(studio.resume(w)).toBe(false);
    expect([studio.session, said.length]).toEqual([null, 1]);
  });
});

describe('the builder closed', () => {
  it('leaves none of the pieces it made in the phone’s memory', () => {
    const { studio } = open();
    const wall = () => ({ p: 'block', at: [0, 0, 0] as [number, number, number], o: { w: 3, d: 3, h: 3 } });
    const had = shapeOf(wall());
    expect(shapeOf(wall())).toBe(had);
    studio.dispose();
    expect(shapeOf(wall())).not.toBe(had);
  });
});

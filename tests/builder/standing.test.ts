import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STARTS } from '../../src/builder/starts';
import { MyBuildings } from '../../src/client/myBuildings';
import { mineOf } from '../../src/client/ownWork';
import { Works } from '../../src/client/works';
import type { Game as GameClass } from '../../src/game';
import { targetId } from '../../src/models/customCheck';
import { Studio } from '../../src/ui/builder/studio';
import { FakeIdb, FakeKeyRange } from '../fakeIdb';
import { pageHere } from './pageHere';

/**
 * A building of the player's own that stands in a city, and what becomes of it when it is changed, taken down or
 * deleted in the builder: it is theirs for good, and undo and a shared city find it again as it was.
 */
pageHere();
let Game: typeof GameClass;
beforeEach(async () => {
  ({ Game } = await import('../../src/game'));
  vi.stubGlobal('window', globalThis);
  // (The stand-in is one database: the game has one for the shelf and one for the models.)
  const dbs = new Map<string, FakeIdb>();
  vi.stubGlobal('indexedDB', {
    open: (name: string) => {
      if (!dbs.has(name)) dbs.set(name, new FakeIdb());
      return dbs.get(name)!.open();
    },
  });
  vi.stubGlobal('IDBKeyRange', FakeKeyRange);
});

interface Standing {
  id: number;
  def: string;
  look: string | null;
  variant: number;
}

/** A page with a city on it, as far as the player's own buildings go; each opened anew reads the same device. */
function page() {
  const civics = new Map<number, Standing>();
  let told: (changed: number[], removed: number[]) => void = () => undefined;
  const game = Object.assign(Object.create(Game.prototype) as GameClass, {
    works: new Works(),
    buildings: new MyBuildings(),
    settings: { showFriendsBuildings: true },
    world: { civics, buildings: new Map(), onCivics: (l: typeof told) => (told = l) },
    notify: () => undefined,
  });
  (game as unknown as { watchLooks(): void }).watchLooks();
  const studio = new Studio(game);
  return {
    game,
    studio,
    put: (c: Standing) => (civics.set(c.id, c), told([c.id], [])),
    takeDown: (id: number) => (civics.delete(id), told([], [id])),
    drawn: (c: Standing) => !!game.customModel(c.look!, c.def),
  };
}
type Page = ReturnType<typeof page>;

/** The café, made and stood in the city. */
async function cafe(p: Page): Promise<Standing> {
  p.studio.begin(STARTS.find((s) => s.id === 'cafe')!.recipe, 'Corner café', null);
  p.studio.finish();
  await p.studio.keepNow();
  const m = (await p.studio.makeModel())!;
  const it = { id: 1, def: targetId(m.target), look: m.hash, variant: 0 };
  p.put(it);
  await vi.waitFor(() => expect(p.game.buildings.get(m.hash)!.stood).toBe(true));
  return it;
}
/** Another floor on it, and the builder left. */
async function changed(p: Page): Promise<string> {
  p.studio.session!.floor(1);
  const m = (await p.studio.makeModel())!;
  await p.studio.leave();
  return m.hash;
}

/** (Its model is made behind the player's back as it is put away: a test ends once it is.) */
async function left(p: Page): Promise<void> {
  await p.studio.makeModel();
  await p.studio.leave();
}

describe('a building of the player’s own that stands in the city', () => {
  it('changed in the builder and not put up again, is still theirs, not a friend’s', async () => {
    const p = page();
    const it = await cafe(p);
    const next = await changed(p);
    expect(next).not.toBe(it.look);
    // Off the shelf, and drawn all the same by whoever hides friends' buildings.
    expect(p.game.buildings.list().map((m) => m.hash)).toEqual([next]);
    p.game.settings.showFriendsBuildings = false;
    expect(p.drawn(it)).toBe(true);
    // The builder opens it by the name they gave it.
    await p.game.works.ready;
    expect(mineOf(p.game, { civic: 1 })).toMatchObject({ name: 'Corner café', civic: 1 });
  });

  it('taken down, then changed: undo brings it back as it was, and the city’s save has it', async () => {
    const p = page();
    const it = await cafe(p);
    p.takeDown(1);
    await changed(p);
    p.put(it);
    expect(p.drawn(it)).toBe(true);
    expect(p.game.buildings.forSave(p.game.looksInCity())).toMatchObject([{ hash: it.look }]);
  });

  it('changed at the main menu, is there when its city opens again, on a page of its own', async () => {
    const city = page();
    const it = await cafe(city);
    await left(city);
    const menu = page();
    await Promise.all([menu.game.works.ready, menu.game.buildings.ready]);
    expect(menu.studio.resume(menu.game.works.list()[0]!)).toBe(true);
    await changed(menu);
    const again = page();
    await again.game.buildings.ready;
    again.put(it);
    expect(again.drawn(it)).toBe(true);
  });

  it('opens itself when the city is opened again, not a copy, though the shelf is read a moment later', async () => {
    const p = page();
    const it = await cafe(p);
    await left(p);
    const next = page();
    next.put(it);
    await next.game.buildings.ready;
    const first = mineOf(next.game, { civic: 1 });
    await next.game.works.ready;
    const work = next.game.works.list()[0]!.id;
    expect([first, mineOf(next.game, { civic: 1 })]).toEqual([null, { work, civic: 1 }]);
  });
});

describe('a building’s own part of the shelf', () => {
  it('has the name just typed, though the page went before the database was written', async () => {
    const p = page();
    await cafe(p);
    p.studio.rename('Rose Cottage');
    const next = page();
    await next.game.works.ready;
    expect(next.game.works.list().map((w) => w.name)).toEqual(['Rose Cottage']);
  });

  it('is as it was left in another tab, on the shelf and open: what was done there isn’t written over', async () => {
    const [one, two] = [page(), page()];
    await cafe(one);
    const { id } = one.studio.work!;
    await two.game.works.ready;
    two.studio.carryOn(two.game.works.get(id)!);
    two.studio.session!.tap('duck', [0, -1]);
    const { text } = two.studio.work!;
    // The first tab comes back into sight with the building open; and later with the shelf of them.
    await one.studio.lookAgain();
    expect([one.studio.work!.text, one.studio.note?.text]).toEqual([
      text,
      'You changed it in another tab. This is how it is now',
    ]);
    await left(one);
    two.studio.session!.tap('tree', [0, -1]);
    await left(two);
    await one.game.works.again();
    expect(one.game.works.get(id)!.text).toBe(two.game.works.get(id)!.text);
    expect(one.game.works.get(id)!.text).not.toBe(text);
    // Nobody was there meanwhile: nothing is said, and undo is as it was.
    expect(one.studio.resume(one.game.works.get(id)!)).toBe(true);
    one.studio.session!.tap('tree', [0, -1]);
    one.studio.note = null;
    await one.studio.lookAgain();
    expect([one.studio.note, one.studio.session!.canUndo]).toEqual([null, true]);
  });

  it('is for a plot of its size, also when the plot is undone', async () => {
    const p = page();
    p.studio.begin(STARTS.find((s) => s.id === 'cafe')!.recipe, 'Corner café', null);
    const { target } = p.studio.work!;
    p.studio.aim({ kind: 'landmark', size: 4 });
    expect(p.studio.work!.target).toEqual({ kind: 'landmark', size: 4 });
    p.studio.undo();
    expect(p.studio.work!.target).toEqual(target);
    p.studio.redo();
    expect(p.studio.work!.target).toEqual({ kind: 'landmark', size: 4 });
    // What it was for on a plot is remembered: a building of the city's, and not the landmark of that size.
    p.studio.undo();
    p.studio.aim({ kind: 'look', def: 'clinic' });
    p.studio.aim({ kind: 'landmark', size: 1 });
    p.studio.undo();
    expect(p.studio.work!.target).toEqual({ kind: 'look', def: 'clinic' });
  });
});

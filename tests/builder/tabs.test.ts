import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STARTS } from '../../src/builder/starts';
import { recipeText } from '../../src/builder/text';
import { MyBuildings } from '../../src/client/myBuildings';
import { readWork, Works, type Work } from '../../src/client/works';
import type { Game } from '../../src/game';
import { Studio } from '../../src/ui/builder/studio';
import { FakeIdb, FakeKeyRange } from '../fakeIdb';
import { pageHere } from './pageHere';

/**
 * The game open in two tabs, with one shelf between them: a tab that was only looked at writes nothing over what was
 * built in the other, and shows what is there when somebody comes back to it.
 */
pageHere();
let idb: FakeIdb;
let clock = 0;
beforeEach(() => {
  idb = new FakeIdb();
  clock = 1_000;
  vi.stubGlobal('indexedDB', idb);
  vi.stubGlobal('IDBKeyRange', FakeKeyRange);
  vi.stubGlobal('window', globalThis);
  vi.spyOn(Date, 'now').mockImplementation(() => ++clock);
});

const start = (id: string) => STARTS.find((s) => s.id === id)!.recipe;
const [shop, cafe, barn] = ['shop', 'cafe', 'house'].map((id) => recipeText(start(id)));
const work = (text: string, more: Partial<Work> = {}) =>
  readWork({ id: 'b1', name: 'Shop', target: { kind: 'landmark', size: 1 }, text, at: Date.now(), ...more })!;
/** What the device has, by its text. */
const kept = () => (idb.rows('works') as unknown as Work[]).map((w) => w.text);

/** A tab with the shelf as it is now. */
async function tab() {
  const works = new Works();
  await works.ready;
  const game = {
    works,
    buildings: new MyBuildings(),
    looksInCity: () => [] as string[],
    toast: () => undefined,
  } as unknown as Game;
  return { works, game, studio: new Studio(game) };
}

describe('one building open in two tabs', () => {
  it('isn’t put back to how it was by the tab where nothing was done', async () => {
    const a = await tab();
    await a.works.keep(work(shop!));
    const b = await tab();
    expect(a.studio.resume(a.works.get('b1')!)).toBe(true);
    b.studio.resume(b.works.get('b1')!);
    b.studio.session!.tap('tree', [0, -1]);
    b.studio.session!.tap('tree', [0, -1]);
    await b.studio.keepNow();
    const built = b.studio.work!.text;
    expect(kept()).toEqual([built]);
    // The first tab is put away, comes back, and is left.
    await a.studio.keepNow();
    expect(kept()).toEqual([built]);
    await a.studio.catchUp();
    expect(recipeText(a.studio.session!.kept)).toBe(built);
    await a.studio.leave();
    expect(kept()).toEqual([built]);
  });

  it('changed in both without a look at either: both are on the shelf', async () => {
    const a = await tab();
    await a.works.keep(work(shop!));
    const b = await tab();
    await b.works.keep(work(cafe!));
    await a.works.keep(work(barn!));
    expect(kept().sort()).toEqual([cafe, barn].sort());
    expect(a.works.list().map((w) => w.text)).toEqual([barn, cafe]);
    // Going on in the one makes no more of them.
    await a.works.keep(work(shop!));
    expect(kept()).toHaveLength(2);
    await b.works.again();
    expect(b.works.list().map((w) => w.text)).toEqual([shop, cafe]);
  });

  it('a change that another tab finds in the page’s own notes first isn’t taken for somebody else’s', async () => {
    const a = await tab();
    await a.works.keep(work(shop!));
    a.works.jot(work(cafe!));
    await tab();
    expect(kept()).toEqual([cafe]);
    await a.works.keep(work(barn!));
    expect(kept()).toEqual([barn]);
  });
});

describe('the shelf in two tabs', () => {
  it('shows what the other has made and thrown away', async () => {
    const a = await tab();
    const b = await tab();
    await a.works.keep(work(shop!));
    await a.works.keep(work(cafe!, { id: 'b2' }));
    expect(b.works.list()).toEqual([]);
    await b.works.again();
    expect(b.works.list().map((w) => w.id)).toEqual(['b2', 'b1']);
    await b.works.remove('b1');
    await a.works.again();
    expect(a.works.list().map((w) => w.id)).toEqual(['b2']);
    // Nor is one thrown away put back by a tab that still had it open and did nothing to it.
    await b.works.remove('b2');
    await a.works.keep(a.works.get('b2')!);
    expect([kept(), a.works.list()]).toEqual([[], []]);
  });

  it('keeps what was changed here and isn’t written yet', async () => {
    const a = await tab();
    await a.works.keep(work(shop!));
    a.works.jot(work(cafe!));
    await a.works.again();
    expect(a.works.get('b1')!.text).toBe(cafe);
  });
});

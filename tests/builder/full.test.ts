import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STARTS } from '../../src/builder/starts';
import { recipeText } from '../../src/builder/text';
import { readWork, Works } from '../../src/client/works';
import { FakeIdb, FakeKeyRange } from '../fakeIdb';
import { pageHere } from './pageHere';

/** A phone that is full keeps nothing more: the player is told, while there is still a way to keep the building. */
pageHere();
let idb: FakeIdb;
beforeEach(() => {
  idb = new FakeIdb();
  vi.stubGlobal('indexedDB', idb);
  vi.stubGlobal('IDBKeyRange', FakeKeyRange);
});

describe('a device with no room left', () => {
  it('says so once, and says when there is room again', async () => {
    const works = new Works();
    const said: string[] = [];
    works.onUnkept = (w, why) => said.push(`${w.name}: ${(why as DOMException).name}`);
    const text = recipeText(STARTS.find((s) => s.id === 'shop')!.recipe);
    const w = readWork({ id: 'b1', name: 'Shop', target: { kind: 'landmark', size: 2 }, text, at: 1 })!;
    idb.refuses = 'QuotaExceededError';
    await works.keep(w);
    await works.keep({ ...w, at: 2 });
    expect([works.unkept, said]).toEqual([true, ['Shop: QuotaExceededError']]);
    idb.refuses = null;
    await works.keep({ ...w, at: 3 });
    expect([works.unkept, idb.rows('works').length]).toEqual([false, 1]);
  });
});

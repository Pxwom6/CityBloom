import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STARTS } from '../../src/builder/starts';
import { recipeText } from '../../src/builder/text';
import { modelHash } from '../../src/client/modelCheck';
import {
  MyBuildings,
  REGION_MODEL_CHARS,
  type SavedModel,
  type StoredModel,
} from '../../src/client/myBuildings';
import type { CustomTarget } from '../../src/models/customCheck';
import { FakeIdb, FakeKeyRange } from '../fakeIdb';
import { pageHere } from './pageHere';

/** A player's buildings on a real device: a game just updated, a city put away before it was all here. */
pageHere();
let idb: FakeIdb;
beforeEach(() => {
  idb = new FakeIdb();
  vi.stubGlobal('indexedDB', idb);
  vi.stubGlobal('IDBKeyRange', FakeKeyRange);
});

const recipe = (id: string) => STARTS.find((s) => s.id === id)!.recipe;
const target: CustomTarget = { kind: 'landmark', size: 2 };
const saved = async (text: string): Promise<SavedModel> => ({
  hash: await modelHash(new TextEncoder().encode(text)),
  name: '',
  target,
  recipe: text,
});

describe('a city that brings buildings', () => {
  it('keeps every one in its next save, though it is put away before they are made', async () => {
    const list = [await saved(recipeText(recipe('shop'))), await saved(recipeText(recipe('cafe')))];
    const hashes = list.map((m) => m.hash);
    const here = new MyBuildings();
    const coming = here.adopt(list);
    // The phone is put away at once: the page saves the city there and then.
    expect(here.forSave(hashes)).toEqual(list);
    expect(await coming).toBe(2);
    const now = here.forSave(hashes);
    expect(now.map((m) => m.recipe).sort()).toEqual(list.map((m) => m.recipe).sort());
    // Only what the city still wears goes with it.
    expect(here.forSave([hashes[0]!])).toHaveLength(1);
  });

  it('has the last one stand there too, however many of the player’s own come before it', async () => {
    const here = new MyBuildings();
    const m = (await here.addRecipe(recipeText(recipe('shop')), 'Shop', target))!;
    // (A hundred of the player's own, made long ago.)
    const own = Array.from({ length: 100 }, (_, i) => i.toString(16).padStart(16, 'a'));
    const shelf = (here as unknown as { models: Map<string, StoredModel> }).models;
    for (const hash of own) shelf.set(hash, { ...m, hash });
    const theirs = await saved(recipeText(recipe('cafe')));
    here.inUse = () => [...own, theirs.hash];
    expect(await here.adopt([...here.forSave(own), theirs])).toBe(1);
    expect(here.get(theirs.hash)).toMatchObject({ mine: false });
  });

  it('keeps one it can’t make: a newer game’s, with a piece this one hasn’t got', async () => {
    const newer = JSON.parse(recipeText(recipe('shop'))) as { pieces: object[] };
    newer.pieces.push({ p: 'piece_of_next_year', at: [0, 0, 0], o: { w: 2 } });
    const one = await saved(JSON.stringify(newer));
    const here = new MyBuildings();
    expect(await here.adopt([one])).toBe(0);
    expect(here.get(one.hash)).toBeUndefined();
    expect(here.forSave([one.hash])).toEqual([one]);
    // What isn't what its hash names is nobody's building; and a region's copy has what can be seen here.
    const forged = { ...one, hash: 'aaaaaaaaaaaaaaaa' };
    await here.adopt([forged]);
    expect(here.forSave([forged.hash])).toEqual([]);
    expect(here.forSave([one.hash], REGION_MODEL_CHARS)).toEqual([]);
  });
});

describe('the game updated since', () => {
  it('has the player’s buildings at once, and makes them again behind that', async () => {
    const old = new MyBuildings();
    const m = (await old.addRecipe(recipeText(recipe('shop')), 'Mine', target))!;
    const rows = idb.rows('models') as unknown as StoredModel[];
    rows[0]!.kit = 'an older game';
    idb.stores.get('models')!.rows.set(m.hash, rows[0] as never);
    // (Nothing is made until the test says so, as on a slow phone with a shelf of them.)
    let make: (() => void)[] = [];
    vi.stubGlobal(
      'Worker',
      class {
        postMessage() {
          make.push(() => undefined);
        }
        terminate() {
          make = [];
        }
      },
    );
    const now = new MyBuildings();
    await now.ready;
    expect(now.get(m.hash)?.name).toBe('Mine');
    await vi.waitFor(() => expect(make).toHaveLength(1));
  });
});

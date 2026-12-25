import { describe, expect, it, vi } from 'vitest';
import { recipeText } from '../../src/builder/text';
import { STARTS } from '../../src/builder/starts';
import { surprise } from '../../src/builder/surprise';
import type { Game } from '../../src/game';
import { modelOfWork } from '../../src/client/ownWork';
import { KeptDb } from '../../src/client/idb';
import { cleanModelName, modelFileName, MyBuildings, textOf } from '../../src/client/myBuildings';
import { modelHash } from '../../src/client/modelCheck';
import { readWork, Works } from '../../src/client/works';
import { targetOfDef } from '../../src/models/customCheck';
import type { Recipe } from '../../src/models/kit/recipe';
import { pageHere, WorkerHere } from './pageHere';

/**
 * A building from the builder kept, put in a city's save and taken out of one: the recipe travels, what the player
 * typed doesn't, and whatever is wrong with one leaves the city as it was, wearing the game's own look.
 */

pageHere();

const shop = STARTS.find((s) => s.id === 'shop')!.recipe;
const on = (r: Recipe) => targetOfDef(`landmark${Math.round(Math.max(r.w, r.d) / 8)}`);
const hashOf = (text: string) => modelHash(new TextEncoder().encode(text));

describe('a building from the builder in a city’s save', () => {
  it('goes as its recipe, a few KB, without the name somebody typed', async () => {
    const mine = new MyBuildings();
    const m = (await mine.addRecipe(recipeText(shop), 'My secret name', on(shop)))!;
    expect(m.hash).toBe(await hashOf(recipeText(shop)));
    expect(m.tris).toBeGreaterThan(200);
    const saved = mine.forSave([m.hash]);
    expect(saved).toHaveLength(1);
    expect(JSON.stringify(saved)).not.toContain('secret');
    expect(JSON.stringify(saved).length).toBeLessThan(4_000);
    // A region's copy has room for so much and no more.
    expect(mine.forSave([m.hash], 100)).toEqual([]);

    // On another device: there, the same, and not the other player's own.
    const other = new MyBuildings();
    expect(await other.adopt(saved)).toBe(1);
    const got = other.get(m.hash)!;
    expect([got.mine, got.name, textOf(got)]).toEqual([false, 'Shop', recipeText(shop)]);
    expect(got.baked).toEqual(m.baked);
  });

  it('a surprise with everything on it stays small too', async () => {
    const mine = new MyBuildings();
    let most = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const r = surprise(seed);
      const m = (await mine.addRecipe(recipeText(r), 'x', on(r)))!;
      expect(m, `surprise ${seed}`).not.toBeNull();
      most = Math.max(most, JSON.stringify(mine.forSave([m.hash])).length);
    }
    expect(most).toBeLessThan(8_000);
  });

  it('a recipe that is damaged, forged or missing is left out: the city keeps the game’s look', async () => {
    const mine = new MyBuildings();
    const text = recipeText(shop);
    const target = on(shop);
    const broken = async (recipe: string) => ({ hash: await hashOf(recipe), name: '', target, recipe });
    const heavy = JSON.stringify({
      ...(JSON.parse(text) as object),
      pieces: Array.from({ length: 200 }, (_, i) => ({ p: 'giant_teddy', at: [0, i % 9, 0] })),
    });
    const list = [
      { hash: 'aaaaaaaaaaaaaaaa', name: '', target, recipe: text }, // not what the hash names
      await broken(text.slice(0, text.length / 2)),
      await broken('null'),
      await broken('{"v":9}'),
      await broken('{"v":1,"id":"x","name":"x","w":8,"d":8,"pieces":[{"p":"no_such_piece","at":[0,0,0]}]}'),
      await broken(heavy),
      await broken(`{"v":1,"pad":"${'x'.repeat(200_000)}"}`),
      { hash: await hashOf(text), name: '', target }, // nothing in it
      null,
    ];
    expect(await mine.adopt(list)).toBe(0);
    expect(mine.all()).toEqual([]);
    // And the good one beside them is taken all the same.
    expect(await mine.adopt([...list, await broken(text)])).toBe(1);
  });
});

describe('words hidden in a friend’s building', () => {
  it('aren’t passed on: a key given twice, or a text spaced out, is no building the game wrote', async () => {
    const mine = new MyBuildings();
    const text = recipeText(shop);
    const twice = text.replace('"name":"Mine"', '"name":"call me on this number","name":"Mine"');
    const spaced = text.replace('"v":1,', `"v":1,${' '.repeat(400)}`);
    for (const t of [twice, spaced]) {
      expect(JSON.parse(t)).toEqual(JSON.parse(text));
      expect(await mine.take(await hashOf(t), t, on(shop))).toBeNull();
    }
    expect(await mine.take(await hashOf(text), text, on(shop))).not.toBeNull();
  });
});

describe('the shelf', () => {
  it('is there at once in a new version of the game, which makes each again behind it', async () => {
    const m = (await new MyBuildings().addRecipe(recipeText(shop), 'Shop', on(shop)))!;
    const kept = [{ ...m, kit: 'older', tris: 1 }];
    vi.spyOn(KeptDb.prototype, 'use').mockResolvedValueOnce(kept).mockResolvedValue(undefined);
    // (A phone may take seconds over one, and there may be many.)
    const waiting: (() => void)[] = [];
    vi.stubGlobal(
      'Worker',
      class extends WorkerHere {
        override postMessage(job: unknown) {
          waiting.push(() => super.postMessage(job));
        }
      },
    );
    const next = new MyBuildings();
    await next.ready;
    expect(next.list()).toMatchObject([{ hash: m.hash, name: 'Shop', kit: 'older', tris: 1 }]);
    await vi.waitFor(() => expect(waiting).toHaveLength(1));
    waiting[0]!();
    await vi.waitFor(() => expect(next.get(m.hash)!.tris).toBe(m.tris));
    expect(next.get(m.hash)!.kit).toBe(m.kit);
  });

  it('has the last change even when the page went before the database was written', async () => {
    const w = readWork({
      id: 'b1',
      name: 'Shop',
      target: on(shop),
      text: recipeText(shop),
      picture: '',
      at: 5,
      hash: null,
    })!;
    new Works().jot(w);
    const next = new Works();
    await next.ready;
    expect(next.list()).toMatchObject([{ id: 'b1', text: w.text }]);
  });

  it('makes a building’s model once, a new one when it is changed, and none of one deleted meanwhile', async () => {
    const game = {
      works: new Works(),
      buildings: new MyBuildings(),
      looksInCity: () => [] as string[],
    };
    const it = game as unknown as Game;
    const w = readWork({
      id: 'b2',
      name: 'Shop',
      target: on(shop),
      text: recipeText(shop),
      picture: '',
      at: 1,
    })!;
    await game.works.keep(w);
    const first = (await modelOfWork(it, w))!;
    expect(game.works.get('b2')).toMatchObject({ hash: first.hash, made: first.hash });
    expect(await modelOfWork(it, game.works.get('b2')!)).toBe(first);

    // Renamed: the same model under its new name.
    await game.works.keep({ ...game.works.get('b2')!, name: 'Corner shop' });
    expect((await modelOfWork(it, game.works.get('b2')!))!.name).toBe('Corner shop');

    // Changed: another model, and the last version's goes.
    const bigger = { ...shop, pieces: shop.pieces.slice(0, -1) };
    await game.works.keep({ ...game.works.get('b2')!, text: recipeText(bigger), hash: null });
    const second = (await modelOfWork(it, game.works.get('b2')!))!;
    expect(game.buildings.all().map((m) => m.hash)).toEqual([second.hash]);

    const third = { ...game.works.get('b2')!, text: recipeText(shop), hash: null };
    await game.works.keep(third);
    const coming = modelOfWork(it, third);
    await game.works.remove('b2');
    expect(await coming).toBeNull();
    expect(game.works.list()).toEqual([]);
    expect(game.buildings.get(first.hash)).toBeUndefined();
  });

  it('keeps the one a building of the city wore, for the undo that brings it back', async () => {
    const works = new Works();
    const buildings = new MyBuildings();
    const inCity = new Set<string>();
    const game = { works, buildings, looksInCity: () => [...inCity] } as unknown as Game;
    await works.keep(readWork({ id: 'b3', name: 'Shop', target: on(shop), text: recipeText(shop), at: 1 })!);
    const first = (await modelOfWork(game, works.get('b3')!))!;
    // Placed and drawn, cleared away, and then changed in the builder.
    inCity.add(first.hash);
    expect(buildings.wear(first.hash)).toBe(first);
    inCity.clear();
    const change = (n: number) => {
      const text = recipeText({ ...shop, pieces: shop.pieces.slice(0, -n) });
      return works.keep({ ...works.get('b3')!, text, hash: null });
    };
    await change(1);
    const second = (await modelOfWork(game, works.get('b3')!))!;
    // It is there for an undo, off the shelf, and the player's own as it was, not a friend's.
    expect(buildings.get(first.hash)).toMatchObject({ mine: false, was: true, name: 'Shop' });
    expect(buildings.list()).toEqual([second]);
    // One that was never in the city goes.
    await change(2);
    await modelOfWork(game, works.get('b3')!);
    expect(buildings.get(second.hash)).toBeUndefined();
    // Nor does the city's go when friends' are cleared out.
    await buildings.remove(first.hash);
    expect(buildings.get(first.hash)).toMatchObject({ mine: false });
  });

  it('calls a building what the player does, emoji and all, and never nothing', () => {
    for (const [typed, called] of [
      ['🦆🦆', '🦆🦆'],
      ['🇦🇺 Fish & chips ❤️', '🇦🇺 Fish & chips ❤️'],
      ['  Duck   house ', 'Duck house'],
      ['', 'My building'],
      ['...', 'My building'],
      // (At the last letter there is room for only half of it.)
      [`${'a'.repeat(39)}🦆`, 'a'.repeat(39)],
    ]) {
      expect(cleanModelName(typed)).toBe(called);
      // As it reads when it is opened again.
      expect(cleanModelName(called)).toBe(called);
    }
  });

  it('gives its file a name every computer takes', () => {
    expect(modelFileName('Fish & chips')).toBe('Fish_chips');
    expect(modelFileName('🦆🦆')).toBe('building');
    expect(modelFileName('🦆 house')).toBe('house');
  });

  it('nothing on the device that isn’t a building is read as one', () => {
    for (const raw of [
      null,
      3,
      {},
      { id: '../x', target: on(shop), text: '' },
      { id: 'a', target: { kind: 'landmark', size: 9 }, text: '' },
      { id: 'a', target: on(shop), text: 7 },
    ])
      expect(readWork(raw)).toBeNull();
    const w = readWork({
      id: 'a',
      name: 'A'.repeat(300),
      target: on(shop),
      text: '',
      picture: 'https://elsewhere.example/x.png',
      at: 'no',
      hash: 'no',
    })!;
    expect([w.picture, w.at, w.hash]).toEqual(['', 0, null]);
    expect(w.name.length).toBeLessThan(80);
  });
});

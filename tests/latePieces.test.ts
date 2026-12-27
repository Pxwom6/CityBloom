import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  asksForFirst,
  besideWorker,
  fewerPieces,
  fileOf,
  filesOfPart,
  roomName,
  tooEarly,
} from '../scripts/vite-late';
import { loadRecipes } from '../scripts/kit/recipes';
import { bringPieces, PIECES as few } from '../src/models/kit/latePieces';
import { bringPieces as noWait, PIECES } from '../src/models/kit/pieces';

/**
 * The kit as the built game's design worker has it (`latePieces.ts`): fewer pieces than the kit at first, the same ones,
 * and every other a fetch away.
 */
describe('the kit in the worker that makes a city’s buildings', () => {
  it('lacks a few shelves at first, and has a town’s own', async () => {
    const missing = [...PIECES.keys()].filter((id) => !few.has(id));
    expect(missing.length).toBeGreaterThan(80);
    // Each is on a shelf that can be asked for by its name.
    for (const id of missing) expect(id).toMatch(/^(move|war|zoo|dig|digship|digteapot|home)_/);
    // Homes, shops, offices and works need none of them, whatever grows: a first town waits for nothing.
    const zoned = (await loadRecipes()).filter((r) => /^[RCI]\d/.test(r.id));
    expect(zoned.length).toBeGreaterThan(200);
    for (const r of zoned)
      expect(
        r.pieces.map((u) => u.p).filter((p) => !few.has(p)),
        r.id,
      ).toEqual([]);
  });

  it('fetches what a building asks for, once, and then has the very pieces everybody else has', async () => {
    expect(bringPieces(['block', 'move_post', 'zoo'])).toBeNull();
    expect(bringPieces(['no_such_piece', 'constructor', '__proto__', ''])).toBeNull();
    const coming = bringPieces(['zoo_fence', 'block']);
    expect(coming).not.toBeNull();
    await coming;
    expect(few.get('zoo_fence')).toBe(PIECES.get('zoo_fence'));
    expect(few.has('war_tank')).toBe(false);
    expect(bringPieces(['zoo_fence', 'zoo_wool'])).toBeNull();
    await bringPieces(PIECES.keys());
    expect(few.size).toBe(PIECES.size);
    for (const [id, p] of PIECES) expect(few.get(id), id).toBe(p);
    expect(bringPieces(PIECES.keys())).toBeNull();
    expect(noWait(['zoo_fence'])).toBeNull();
  });

  it('takes the place of the whole kit in that worker alone', async () => {
    const plugin = fewerPieces();
    const ask = (source: string, id: string) =>
      (plugin.resolveId as (s: string, i: string, o: object) => Promise<{ id: string } | null>).call(
        { resolve: async () => ({ id }) } as never,
        source,
        '/game/src/models/kit/recipe.ts',
        {},
      );
    expect(await ask('./pieces', '/game/src/models/kit/pieces.ts')).toEqual({
      id: '/game/src/models/kit/latePieces.ts',
    });
    // (The rooms' furniture has a file of that name too.)
    expect(await ask('./pieces', '/game/src/inside/pieces.ts')).toBeNull();
    expect(await ask('./piece', '/game/src/models/kit/piece.ts')).toBeNull();
  });
});

describe('the built files', () => {
  it('have what only the game’s page needs from the start in one, and what the owner’s page has too apart', () => {
    const root = join(import.meta.dirname, '..');
    const at = (f: string) => join(root, f);
    const needs: Record<string, string[]> = {
      'src/main.ts': ['src/game.ts', 'src/ui/styles/main.css', 'node_modules/three/build/three.module.js'],
      'src/game.ts': ['src/client/world.ts', 'src/game.ts', 'src/main.ts'],
      'src/owner/main.tsx': ['src/client/world.ts', 'node_modules/three/build/three.module.js'],
    };
    const modules = {
      getModuleInfo: (id: string) => ({ importedIds: (needs[relative(root, id)] ?? []).map(at) }),
    };
    const of = (f: string) => fileOf(at(f), modules);
    expect(of('src/game.ts')).toBe('game');
    for (const f of [...needs['src/owner/main.tsx']!, 'src/ui/styles/main.css', 'src/late/street.ts'])
      expect(of(f), f).toBeNull();
    // (The page's own first file stays its own.)
    expect(of('src/main.ts')).toBeNull();
    for (const f of ['src/models/kit/shelves/insideHome.ts', 'src/inside/shapes.ts'])
      expect(of(f)).toBe('furniture');
    for (const f of ['src/inside/view.ts', 'src/models/kit/shelves/houses.ts']) expect(of(f)).toBeNull();
    // (Whatever reaches them, the page calls neither.)
    expect(of('src/sim/park/track.ts')).toBe('parkSums');
    expect(of('src/data/park.ts')).toBe('parkPrices');
    expect(of('src/sim/commandCheck.ts')).toBeNull();
  });

  it('have nothing in the first download that only a later part runs; a file nothing is left of is nothing', () => {
    const file = (
      name: string,
      modules: Record<string, number>,
      imports: string[] = [],
      isEntry = false,
    ) => ({
      ...{ type: 'chunk' as const, fileName: `assets/${name}.js`, code: '', isEntry, facadeModuleId: null },
      imports: imports.map((f) => `assets/${f}.js`),
      modules: Object.fromEntries(
        Object.entries(modules).map(([id, renderedLength]) => [`/game/${id}`, { renderedLength }]),
      ),
    });
    const early = (game: Record<string, number>, sums: string[] = []) =>
      tooEarly(
        new Map(
          [
            file('main', { 'src/main.ts': 9 }, ['game'], true),
            file('game', { 'src/sim/sim.ts': 0, 'src/sim/park/frame.ts': 9, ...game }, sums),
            file('parkSums', { 'src/sim/park/track.ts': 9 }),
            file('late-park', { 'src/tools/parkHands.ts': 9 }, ['game', 'parkSums']),
          ].map((c) => [c.fileName, c]),
        ),
      );
    expect(early({})).toEqual([]);
    expect(early({ 'src/street/street.ts': 9 })).toEqual(['/game/src/street/street.ts']);
    expect(early({}, ['parkSums'])).toEqual(['/game/src/sim/park/track.ts']);
  });
});

describe('a worker with files that come later', () => {
  const file = (name: string, imports: string[] = [], isEntry = false) => ({
    ...{ fileName: `assets/${name}.js`, isEntry },
    imports: imports.map((f) => `assets/${f}.js`),
  });

  it('has none that asks for the file it was started with: an iPhone would run that a second time', () => {
    expect(asksForFirst([file('worker', ['kit'], true), file('kit'), file('zoo', ['kit'])])).toEqual([]);
    expect(
      asksForFirst([file('worker', [], true), file('zoo', ['worker']), file('war', ['worker'])]),
    ).toEqual(['assets/zoo.js', 'assets/war.js']);
  });

  it('has what it is made of beside that file, and the shelves in files of their own', () => {
    const at = (id: string) => resolve(import.meta.dirname, '..', id);
    const having = (first: string) => ({
      getModuleInfo: (id: string) => (id === at(first) ? { importedIds: [] } : null),
    });
    const designs = having('src/client/designWorker.ts');
    expect(besideWorker(at('src/client/designWorker.ts'), designs)).toBeNull();
    expect(besideWorker(at('src/models/kit/pack.ts'), designs)).toBe('kit');
    expect(besideWorker(at('src/models/kit/shelves/houses.ts'), designs)).toBe('kit');
    for (const shelf of ['transport', 'war', 'zoo'])
      expect(besideWorker(at(`src/models/kit/shelves/${shelf}.ts`), designs)).toBeNull();
    // (The other workers have nothing that comes later, and are one file as ever.)
    expect(besideWorker(at('src/sim/sim.ts'), having('src/sim/worker.ts'))).toBeNull();
  });
});

describe('a room’s files', () => {
  const chunk = (fileName: string, imports: string[] = [], isEntry = false) => ({
    ...{ type: 'chunk' as const, fileName, code: '', isEntry, facadeModuleId: null, imports },
  });

  it('are those neither the page nor the rooms’ own part has', () => {
    const all = [
      chunk('assets/main.js', ['assets/page.js'], true),
      chunk('assets/page.js'),
      chunk('assets/late-inside.js', ['assets/page.js', 'assets/home.js']),
      chunk('assets/home.js'),
      chunk('assets/_works.js', ['assets/home.js']),
      chunk('assets/room-I001.js', ['assets/home.js', 'assets/_works.js', 'assets/page.js']),
    ];
    const by = new Map(all.map((c) => [c.fileName, c]));
    const [inside, room] = [by.get('assets/late-inside.js')!, by.get('assets/room-I001.js')!];
    expect(filesOfPart(by, room, inside)).toEqual(['assets/_works.js', 'assets/room-I001.js']);
  });

  it('are found by where a room’s recipe is; furniture several share is no room', () => {
    expect(roomName('/game/src/models/recipes/inside/homes/R001-2.ts')).toBe('R001-2');
    expect(roomName('/game/src/models/recipes/inside/homes/_small.ts')).toBeNull();
    expect(roomName('/game/src/models/recipes/R001.ts')).toBeNull();
    expect(roomName(null)).toBeNull();
  });
});

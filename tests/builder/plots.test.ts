import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STARTS } from '../../src/builder/starts';
import { MyBuildings } from '../../src/client/myBuildings';
import { Works } from '../../src/client/works';
import type { Game } from '../../src/game';
import { siteOf, type CustomTarget } from '../../src/models/customCheck';
import { Studio } from '../../src/ui/builder/studio';
import { pageHere } from './pageHere';

/** What a building is made for goes with the plot it stands on, through undo and redo and the shelf. */
pageHere();
beforeEach(() => void vi.stubGlobal('window', globalThis));

const open = () => {
  const game = {
    works: new Works(),
    buildings: new MyBuildings(),
    looksInCity: () => [] as string[],
  } as unknown as Game;
  const studio = new Studio(game);
  const fits = () => {
    const site = siteOf(studio.work!.target)!;
    const { w, d } = studio.session!.kept;
    return site.w === w && site.d === d;
  };
  return { game, studio, fits };
};
const shop = STARTS.find((s) => s.id === 'shop')!.recipe;
const huge: CustomTarget = { kind: 'landmark', size: 4 };

describe('another plot, undone', () => {
  it('is what the building is for again: the plot it was on, and the building it was a look for', async () => {
    const { game, studio, fits } = open();
    studio.begin(shop, 'Shop', null);
    const was = studio.work!.target;
    studio.aim(huge);
    expect([studio.work!.target, fits()]).toEqual([huge, true]);
    studio.undo();
    expect([studio.work!.target, fits()]).toEqual([was, true]);
    studio.redo();
    expect([studio.work!.target, fits()]).toEqual([huge, true]);

    // A look for a building of the city's, then a landmark of another size, and back.
    const park: CustomTarget = { kind: 'look', def: 'plaza' };
    studio.aim(park);
    expect(fits()).toBe(true);
    studio.aim({ kind: 'landmark', size: 1 });
    studio.undo();
    expect([studio.work!.target, fits()]).toEqual([park, true]);
    // And as another look with a site of the same size, which moves nothing on the plot.
    studio.aim({ kind: 'landmark', size: 3 });
    studio.aim({ kind: 'landmark', size: 1 });
    studio.undo();
    expect(studio.work!.target).toEqual({ kind: 'landmark', size: 3 });
    await studio.keepNow();
    expect(game.works.list()[0]!.target).toEqual({ kind: 'landmark', size: 3 });
  });

  it('one kept with the wrong plot before is put right as it is opened', () => {
    const { studio, fits } = open();
    studio.begin(shop, 'Shop', null);
    studio.finish();
    const w = { ...studio.work!, target: huge };
    studio.resume(w);
    expect(fits()).toBe(true);
  });
});

import { readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gather } from '../../src/inside/gather';
import { FURNITURE, isPiece } from '../../src/inside/pieces';
import { roomOf, SAME_ROOM, zoneOf } from '../../src/inside/rooms';
import type { RoomRecipe } from '../../src/inside/recipe';
import { noDoor, noEntry } from '../../src/client/entry';
import { CIVIC } from '../../src/data/civic';
import { ANIMALS, zooId } from '../../src/data/zoo';
import type { Game } from '../../src/game';
import { TRADES } from '../../src/inside/trades';
import { checkRoom } from '../../scripts/lib/roomCheck';

const files = import.meta.glob<Record<string, unknown>>('../../src/models/recipes/inside/*/*.ts', {
  eager: true,
});
const rooms = gather(files);
const designs = (dir: string) =>
  readdirSync(join(import.meta.dirname, '../../src/models', dir)).flatMap((f) =>
    /^[\w-]+\.ts$/.test(f) ? [f.slice(0, -3)] : [],
  );
const all = [...designs('recipes'), ...designs('recipes/war')];

describe('rooms made by hand', () => {
  it('are filed under their design, in their zone’s folder', () => {
    for (const [path, m] of Object.entries(files)) {
      const name = basename(path, '.ts');
      if (name.startsWith('_')) {
        expect(m.default, `${path} is furniture alone`).toBeUndefined();
        continue;
      }
      const r = m.default as RoomRecipe;
      expect(r?.id, path).toBe(name);
      expect(zoneOf(name), path).toBe(basename(dirname(path)));
      for (const id of [name, ...(r.also ?? [])]) expect(all, path).toContain(id);
    }
  });

  it('are fetched one at a time, each with all it is furnished with, under every name it goes by', async () => {
    const also = [...new Set(rooms.values())].flatMap((r) => (r.also ?? []).map((id) => [id, r.id]));
    expect(SAME_ROOM).toEqual(Object.fromEntries(also));
    expect(await roomOf('no-such-design')).toBeNull();
    expect(await roomOf('_small')).toBeNull();
    for (const [id, r] of rooms) expect(await roomOf(id), id).toBe(r);
    // Furniture from a file several rooms share comes with the room because the room's own file takes something from it.
    const from = new Map<string, string>();
    for (const [path, m] of Object.entries(files))
      for (const v of Object.values(m)) if (isPiece(v)) from.set(v.id, basename(path, '.ts'));
    for (const [path, m] of Object.entries(files)) {
      const r = m.default as RoomRecipe | undefined;
      const text = r ? readFileSync(join(import.meta.dirname, path), 'utf8') : '';
      for (const u of r?.pieces ?? []) {
        const at = 'p' in u ? from.get(u.p) : undefined;
        if (!at || at === r!.id) continue;
        // (Not a type alone: that is gone when the game is built.)
        expect(text, `${path} has ${'p' in u && u.p} from ${at}`).toMatch(
          new RegExp(`import (?!type )[^;]*from '\\./${at}'`),
        );
      }
    }
  });

  it('bring furniture named after them', () => {
    for (const [path, m] of Object.entries(files))
      for (const v of Object.values(m))
        if (isPiece(v)) {
          expect(v.id, path).toMatch(/^in_[a-z0-9]+(_[a-z0-9]+)+$/);
          expect(FURNITURE.get(v.id), path).toBe(v);
        }
  });

  it.each([...new Set([...rooms.values()].map((r) => r.id))])('%s is fit to be opened', (id) => {
    expect(checkRoom(id, rooms.get(id)).problems).toEqual([]);
  });
});

describe('rooms dressed for their trade', () => {
  it('there is a trade for every design that is not a home; a zoo’s enclosures alone have no way in', () => {
    const game = (def: string) =>
      ({ world: { civics: new Map([[1, { def, damage: 0 }]]) } }) as unknown as Game;
    const pens = ANIMALS.map(zooId).sort();
    const bare = all.filter((id) => !/^R\d/.test(id) && !TRADES[id] && !rooms.has(id));
    expect(bare.sort()).toEqual(pens);
    for (const id of pens) {
      expect(noDoor(game(id), { civic: 1 }), id).toBe(true);
      expect(noEntry(game(id), { civic: 1 }), id).toMatch(/over the fence/);
    }
    // Nor has a hole in the ground: one walks down into it.
    expect(noDoor(game('dig'), { civic: 1 })).toBe(true);
    expect(noEntry(game('dig'), { civic: 1 })).toMatch(/walk right down/);
    for (const id of [...CIVIC.keys()].filter((id) => !pens.includes(id) && id !== 'dig'))
      expect(noDoor(game(id), { civic: 1 }), id).toBe(false);
  });

  it('and one for everything the city builds without a design; a player’s own landmark opens on the lodge', () => {
    const plain = [...CIVIC.keys()].filter((id) => !all.includes(id) && id !== 'dig');
    expect(plain.filter((id) => !TRADES[id])).toEqual(['landmark1', 'landmark2', 'landmark3', 'landmark4']);
    for (const id of plain) expect(checkRoom(id, null).problems, id).toEqual([]);
  });

  // (Some twenty at a time, so that a slow machine isn't stopped half way through three hundred.)
  const dressed = all.filter((id) => !rooms.has(id)).sort();
  const lots = Array.from({ length: Math.ceil(dressed.length / 20) }, (_, k) =>
    dressed.slice(k * 20, k * 20 + 20),
  );
  it.each(lots.map((ids) => [`${ids[0]} to ${ids.at(-1)}`, ids] as const))(
    'every other design opens on a room that is fit to be: %s',
    (_, ids) => {
      const wrong = ids.flatMap((id) => checkRoom(id, null).problems.map((p) => `${id}: ${p}`));
      expect(wrong).toEqual([]);
    },
  );
});

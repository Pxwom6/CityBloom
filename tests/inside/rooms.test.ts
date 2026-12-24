import { readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gather } from '../../src/inside/gather';
import { FURNITURE, isPiece } from '../../src/inside/pieces';
import { zoneOf } from '../../src/inside/rooms';
import type { RoomRecipe } from '../../src/inside/recipe';
import { CIVIC } from '../../src/data/civic';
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
  it('there is a trade for every design that is not a home', () => {
    expect(all.filter((id) => !/^R\d/.test(id) && !TRADES[id] && !rooms.has(id))).toEqual([]);
  });

  it('and one for everything the city builds without a design; a player’s own landmark opens on the lodge', () => {
    const plain = [...CIVIC.keys()].filter((id) => !all.includes(id));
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

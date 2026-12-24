import { FURNITURE, furnish } from './pieces';
import type { RoomRecipe } from './recipe';

/**
 * The rooms of a zone (`src/late/rooms-<zone>.ts`), from its folder's files as they are: a file's default export is a
 * room, any furniture it exports besides is put with the rest, and a file whose name begins with `_` is furniture
 * alone. Nobody has to write a new room into a list.
 */
export function gather(files: Record<string, unknown>): ReadonlyMap<string, RoomRecipe> {
  const rooms = new Map<string, RoomRecipe>();
  const put = (id: string, r: RoomRecipe) => {
    if (rooms.has(id)) throw new Error(`Two rooms for ${id}`);
    rooms.set(id, r);
  };
  for (const file of Object.values(files) as Record<string, unknown>[]) {
    furnish(file);
    const r = file.default as RoomRecipe | undefined;
    if (!r || r.v !== 1 || !Array.isArray(r.pieces)) continue;
    put(r.id, r);
    for (const id of r.also ?? []) put(id, r);
  }
  return rooms;
}
export { FURNITURE };

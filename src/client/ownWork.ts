import { ZONED_DEFS } from '../data/buildings';
import { CIVIC } from '../data/civic';
import type { BuilderOpening, Game } from '../game';
import { canHaveLook, targetOfDef } from '../models/customCheck';
import { assets } from '../render/assets/registry';
import { handmade } from '../render/assets/handmade';
import { designs } from './models';
import { textOf, type StoredModel } from './myBuildings';
import type { Work } from './works';

/** Buildings from the builder in the city: their models, and a building of the city's as one of the player's. */

/**
 * The model of a building of the player's, made if there is none of it as it is now; the one of an earlier version
 * goes, unless something in the open city still wears it.
 */
export async function modelOfWork(game: Game, w: Work): Promise<StoredModel | null> {
  const had = w.hash ? game.buildings.get(w.hash) : undefined;
  if (had) {
    // (Renamed since: the city's lists say the new name.)
    if (w.name && had.name !== w.name) await game.buildings.rename(had.hash, w.name);
    return game.buildings.get(had.hash) ?? had;
  }
  const before = game.works.get(w.id)?.made;
  const m = await game.buildings.addRecipe(w.text, w.name, w.target);
  if (!m) return null;
  const now = game.works.get(w.id);
  if (!now) {
    // Deleted while it was being made: it doesn't come back.
    if (!game.works.list().some((o) => o.made === m.hash)) await game.buildings.remove(m.hash);
    return null;
  }
  await game.works.keep({ ...now, made: m.hash, ...(now.text === w.text ? { hash: m.hash } : {}) });
  const others = game.works.list().some((o) => o.id !== w.id && o.made === before);
  if (before && before !== m.hash && !others)
    await game.buildings.remove(before, game.looksInCity().includes(before));
  return m;
}

/** Something in the city that was put together from pieces, as the builder opens it to be changed (null: it wasn't). */
export function mineOf(game: Game, what: { building: number } | { civic: number }): BuilderOpening | null {
  if ('building' in what) {
    const b = game.world.buildings.get(what.building);
    if (!b) return null;
    const look = game.renderer.buildings.look(b);
    const m = assets.zonedDesign(b.def, b.w, b.d, look);
    const at = m && designs.recipeAt(m);
    const paint = game.renderer.buildings.paintwork.of(b);
    const design = at && { ...at, copies: assets.zonedStanding(b.def, b.w, b.d, look, paint) };
    return design ? { design, name: ZONED_DEFS.get(b.def)?.name ?? '', target: null } : null;
  }
  const c = game.world.civics.get(what.civic);
  const def = c && CIVIC.get(c.def);
  if (!c || !def) return null;
  const takes = canHaveLook(def.id) || def.category === 'custom';
  const back = takes ? { civic: c.id } : {};
  if (c.look) {
    const m = game.customModel(c.look, c.def) ? game.buildings.get(c.look) : undefined;
    if (!m?.kit) return null;
    // One of the player's own that is still on the shelf is opened itself. (The shelf is read when it is first asked
    // for: until it is here, nobody can say, and a copy opened meanwhile would stand on it beside the first.)
    if (!game.works.here) {
      void game.works.ready.then(() => game.notify());
      return null;
    }
    const work = game.works.list().find((w) => w.made === m.hash || w.hash === m.hash);
    if (work) return { work: work.id, ...back };
    return { text: textOf(m), name: m.mine || m.stood ? m.name : def.name, target: m.target, ...back };
  }
  const m = handmade.civic(def.id, c.variant % 4);
  const at = m && designs.recipeAt(m);
  const design = at && { ...at, copies: assets.civicStanding(def.id, c.variant) };
  return design ? { design, name: def.name, target: takes ? targetOfDef(def.id) : null, ...back } : null;
}

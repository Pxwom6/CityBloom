import { CIVIC } from '../data/civic';
import { BState } from '../sim/world/buildings';
import type { Game } from '../game';

/** A door in the city: a building that grew, or one of the city's own. (Asked in the street too, before a room is fetched.) */
export type Door = { building: number } | { civic: number };

/**
 * Has it no way in at all, and no button for one? (A zoo's enclosures: the animals are at home, behind their fence. And
 * a hole, which one walks down into.)
 */
export function noDoor(game: Game, on: Door): boolean {
  if ('building' in on) return false;
  const def = CIVIC.get(game.world.civics.get(on.civic)?.def ?? '');
  return def?.zoo?.part === 'pen' || def?.dig === 'pit';
}

/** Does it burn? (The city's own buildings don't.) */
export const burns = (game: Game, on: Door): boolean =>
  'building' in on && (game.world.buildings.get(on.building)?.fire ?? 0) > 0;

/** Why nobody can go in, in a few words, or null: come in. */
export function noEntry(game: Game, on: Door): string | null {
  if ('building' in on) {
    const b = game.world.buildings.get(on.building);
    if (!b || b.state === BState.Rubble) return 'There’s nothing there to go into.';
    if (b.state === BState.Construction) return 'Still being built. Mind the wet paint.';
    if (b.state === BState.Abandoned) return 'Nobody’s home, and the door’s stuck.';
    if (burns(game, on)) return 'Far too warm in there! Come back when the fire’s out.';
    return null;
  }
  const c = game.world.civics.get(on.civic);
  const def = c && CIVIC.get(c.def);
  if (!c || !def) return 'There’s nothing there to go into.';
  if (def.dig === 'pit') return 'It’s a hole. You can walk right down.';
  if (noDoor(game, on)) return 'They like it best when you look over the fence.';
  if (c.flooded) return 'It’s full of water. Even the ducks are waiting outside.';
  if (c.damage > 0) return 'Being mended. Come back soon.';
  if (c.stage !== undefined) return 'Still being built. Mind the wet paint.';
  return null;
}

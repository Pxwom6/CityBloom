import type { StoredModel } from '../client/myBuildings';
import { CIVIC } from '../data/civic';
import type { Game } from '../game';
import { targetId, type CustomTarget } from '../models/customCheck';
import { NO_CUSTOM } from '../sim/rules';

/** Whether the room's host has turned players' own buildings off (M46). */
export function customOff(game: Game): boolean {
  return game.net?.session.room?.rules.customBuildings === false;
}

/**
 * Arm the place tool with one of the player's models: a landmark, or a new building wearing it (as
 * its own target, or `as` another it fits).
 */
export function placeOwn(game: Game, m: StoredModel, as: CustomTarget = m.target): void {
  if (customOff(game)) {
    game.toast(NO_CUSTOM, 'bad');
    return;
  }
  const def = CIVIC.get(targetId(as));
  if (!def) return;
  game.closePanel('buildings');
  game.tools.place.setOwn(def.id, m.hash);
  game.tools.use('place');
}

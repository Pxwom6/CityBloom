import type { Game } from '../game';
import { parseMapCode } from '../../relay/mapWire';

/**
 * The way in to maps shared with a code (docs/plans/map-codes.md), small enough to come with the menu; the
 * screens themselves (`src/ui/MapCodes.tsx`) are a later part.
 */
export const mapDoor: {
  /** The map to share, by its id among the player's own. */
  share: string | null;
  /** What to look for as the screen opens: a code from a link, or from another screen's field. */
  code: string;
  /** The map to come back to the new-city screen with. */
  picked: string | null;
} = { share: null, code: '', picked: null };

export function openShareMap(game: Game, id: string): void {
  mapDoor.share = id;
  game.openScreen('shareMap');
}

export function openFriendMap(game: Game, code = ''): void {
  mapDoor.code = code;
  game.openScreen('friendMap');
}

/**
 * A friend's map's code typed where another kind of code goes (a land's, a room's). Only as it is shown, with
 * its dash: eight letters in a row may be the name somebody gave a land.
 */
export function strayMapCode(typed: string): string | null {
  return /^\s*\w{4}\s*[-–—]\s*\w{4}\s*$/.test(typed) ? parseMapCode(typed) : null;
}

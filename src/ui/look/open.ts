import { Later } from '../../client/later';
import { myColour } from '../../client/profile';
import type { Game } from '../../game';

/** The wardrobe: only somebody who opens it needs it (kept for offline play from then). */
export const WARDROBE = new Later('wardrobe', () => import('../../late/wardrobe'));

let asked = false;
/** Over whatever is on show, from the street, a room or the menu; `done` once it is shut again. */
export async function openWardrobe(game: Game, done?: () => void): Promise<void> {
  if (asked || game.cover) return;
  asked = true;
  const part = await WARDROBE.within(8_000);
  asked = false;
  // (Their colour goes with them: the wardrobe needn't bring the rooms' rules to ask for it.)
  if (part) part.open(game, myColour(game.mates?.line?.color), done);
  else game.toast('The wardrobe is still downloading. Check your connection and try again.', 'bad');
}

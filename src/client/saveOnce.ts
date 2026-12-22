import type { Game } from '../game';

/**
 * The save screen's buttons (Save as new, Overwrite, Enter in the name): save, then close that screen.
 * The button is live again as the save ends and drawn for a moment after its screen has gone, so a
 * double click saved the city twice and closed the pause menu behind as well. Saving is only for while
 * the save screen is on top, and only that screen is closed.
 */
export async function saveFromScreen(
  game: Pick<Game, 'screen' | 'saving' | 'saveTo' | 'closeScreen'>,
  slot: string,
  label: string,
): Promise<boolean> {
  if (game.screen !== 'save' || game.saving) return false;
  if (!(await game.saveTo(slot, label))) return false;
  if (game.screen === 'save') game.closeScreen();
  return true;
}

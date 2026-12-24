import type { ComponentType } from 'preact';
import { Later } from '../client/later';
import type { Game } from '../game';
import { useGameUpdates } from './hooks';
import { useLater } from './Later';

/**
 * The parts of a city's page that come after it is open (`src/late/`), and the places they are drawn in. A
 * page that needs one from the start (a war's, a scenario's) waits for it on the loading screen (`main.ts`);
 * for the rest they come in the background, long before anybody has got as far as wanting one.
 */

/** The menu's further screens, and what a room, a match, a scenario and a challenge show over their city. */
export const SCREENS = new Later('screens', () => import('../late/screens'));
/** Panels nobody opens in a city's first moments. */
export const PANELS = new Later('panels', () => import('../late/panels'));
/** The builder, and every piece of the kit: only somebody who opens it needs them (kept for offline play from then). */
export const BUILDER = new Later('builder', () => import('../late/builder'));
/** Inside a building: only somebody who opens a door needs it. */
export const INSIDE = new Later('inside', () => import('../late/inside'));
/** The war room, raids, battles and the bomb: only a city with war on has them. */
export const WAR = new Later('war', () => import('../late/war'));

/**
 * One piece of a part, drawn wherever it stands while `when` says there may be something to show: nothing
 * before the part is here, and the part isn't even asked for until then.
 */
export function piece<T, P extends object>(
  part: Later<T>,
  pick: (t: T) => ComponentType<P>,
  when?: (game: Game) => boolean,
): ComponentType<P> {
  function Wanted(p: P) {
    const here = useLater(part);
    if (!here) return null;
    const Piece = pick(here);
    return <Piece {...p} />;
  }
  if (!when) return Wanted;
  return function LaterPiece(p: P) {
    const game = useGameUpdates(250);
    return when(game) ? <Wanted {...p} /> : null;
  };
}

/** Is this city at war, or the page showing a battle? */
export const atWar = (game: Game): boolean => !!game.world.stats.war || !!game.viewing;

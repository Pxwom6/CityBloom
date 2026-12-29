/** Down in the street, on foot and at the wheel: the way there, and what is over the view (`STREET`). */
import '../ui/styles/street.css';
import '../ui/styles/street-jobs.css';
import '../ui/styles/street-dig.css';
import type { Game } from '../game';
import { Street } from '../street/street';

export { StreetView } from '../ui/street/StreetView';

export const goDown = (game: Game, at: { x: number; z: number; car?: number; facing?: number }): Street =>
  new Street(game, at);

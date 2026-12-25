import { PARK } from '../data/park';
import type { Game } from '../game';
import { PARK_PART } from '../render/parkShow';
import { useGameUpdates } from './hooks';
import { IconFair, IconLock } from './icons';
import { piece } from './parts';
import { ToolButton } from './Toolbar';

/** The way in to the theme park, and its row once its part of the game is here (`src/ui/Park.tsx`). */
export const ParkOptions = piece(PARK_PART, (p) => p.ParkOptions);

/** Is there one to be had here? Scenarios, challenges and matches were made without (`parkForbids`). */
export const parkMay = (game: Game): boolean => {
  const { stats, options } = game.world;
  return stats.scenario?.status !== 'playing' && !stats.map?.editor && !options.match && !options.challenge;
};

/** On the Parks row; and among Build's pictures on a phone (`sheet`). */
export function ParkButton({ sheet }: { sheet?: () => void }) {
  const game = useGameUpdates(500);
  const { peak, unlockAll } = game.world.stats;
  const locked = !unlockAll && peak < PARK.unlockPopulation;
  return (
    <ToolButton
      id="tool-park"
      active={false}
      disabled={locked}
      onClick={() => {
        void PARK_PART.load();
        game.tools.use('park');
        sheet?.();
      }}
      tip={{
        title: 'Theme park',
        price: `$${PARK.cost.toLocaleString('en-US')} for the gate and its first field`,
        does: 'Rides, stalls and rollercoasters behind a gate of your own. You set the ticket price.',
        ...(locked
          ? { unlock: `Unlocks at ${PARK.unlockPopulation.toLocaleString('en-US')} residents` }
          : {}),
      }}
    >
      {locked ? <IconLock /> : <IconFair class={sheet ? undefined : 'park-icon'} />}
      <span class={sheet ? 'phone-label' : 'tool-label'}>Theme park</span>
    </ToolButton>
  );
}

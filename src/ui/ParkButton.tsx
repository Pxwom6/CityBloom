import { PARK } from '../data/park';
import { takeToPark } from '../client/roomForPark';
import { PARK_PART } from '../render/parkShow';
import { useGameUpdates } from './hooks';
import { IconFair, IconLock } from './icons';
import { piece } from './parts';
import { ToolButton } from './Toolbar';

/** The way in to the theme park, and its row once its part of the game is here (`src/ui/Park.tsx`). */
export const ParkOptions = piece(PARK_PART, (p) => p.ParkOptions);

/** On the Parks row; and among Build's pictures on a phone (`sheet`). */
export function ParkButton({ sheet }: { sheet?: () => void }) {
  const game = useGameUpdates(500);
  const { peak, unlockAll, gateCost } = game.world.stats;
  const locked = !unlockAll && peak < PARK.unlockPopulation;
  return (
    <ToolButton
      id="tool-park"
      active={false}
      disabled={locked}
      onClick={() => {
        takeToPark(game);
        sheet?.();
      }}
      tip={{
        title: 'Theme park',
        price: `$${gateCost.toLocaleString('en-US')} for the gate and its first field`,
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

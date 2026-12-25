import { CIVIC } from '../data/civic';
import type { Game } from '../game';
import { useGameUpdates } from './hooks';
import { IconLock, IconPaw } from './icons';
import { PANELS, piece } from './parts';
import { ToolButton } from './Toolbar';

/** The way in to the zoo's row, and the row itself once its part of the game is here (`src/ui/Zoo.tsx`). */
export const ZooOptions = piece(PANELS, (p) => p.ZooOptions);

/** Is there a zoo to build here? Not in a scenario or a challenge being played: they were made without one. */
export const zooHere = (game: Game): boolean => {
  const { stats } = game.world;
  return stats.scenario?.status !== 'playing' && !stats.map?.editor;
};
const locks = (game: Game): string | null => {
  const { peak, unlockAll } = game.world.stats;
  const at = CIVIC.get('zoogate')!.unlockPopulation;
  return unlockAll || peak >= at ? null : `Unlocks at ${at.toLocaleString('en-US')} residents`;
};
const ABOUT = 'A gate, and enclosures you lay out round it. Twelve kinds of animal, and everybody loves it.';

/** On the Parks row; and among Build's pictures on a phone (`sheet`). */
export function ZooButton({ sheet }: { sheet?: () => void }) {
  const game = useGameUpdates(500);
  const locked = locks(game);
  return (
    <ToolButton
      id="tool-zoo"
      active={false}
      disabled={!!locked}
      onClick={() => {
        void PANELS.load();
        game.tools.place.browse('zoo');
        sheet?.();
      }}
      tip={{ title: 'Zoo', does: ABOUT, ...(locked ? { unlock: locked } : {}) }}
    >
      {locked ? <IconLock /> : <IconPaw class={sheet ? undefined : 'shore-icon'} />}
      <span class={sheet ? 'phone-label' : 'tool-label'}>Zoo</span>
    </ToolButton>
  );
}

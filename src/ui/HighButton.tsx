import { HIGH } from '../data/highStreet';
import { useGameUpdates } from './hooks';
import { IconLantern, IconLock } from './icons';
import { ToolButton } from './Toolbar';

/** To the town's High Street, or to the street that could be it: on the Parks row, and in a phone's Build sheet (`sheet`). */
export function HighButton({ sheet }: { sheet?: () => void }) {
  const game = useGameUpdates(500);
  const { high } = game;
  if (!high.may) return null;
  const locked = !high.open;
  return (
    <ToolButton
      id="tool-high"
      active={false}
      disabled={locked}
      onClick={() => {
        sheet?.();
        void high.show();
      }}
      tip={{
        title: 'High Street',
        price: `$${HIGH.costs[0].toLocaleString('en-US')} for the first of five steps`,
        does: 'One of your streets becomes the place to stroll: flags, tables, a market, and no cars.',
        ...(locked ? { unlock: `Unlocks at ${HIGH.from.toLocaleString('en-US')} residents` } : {}),
      }}
    >
      {locked ? <IconLock /> : <IconLantern class={sheet ? undefined : 'park-icon'} />}
      <span class={sheet ? 'phone-label' : 'tool-label'}>High Street</span>
    </ToolButton>
  );
}

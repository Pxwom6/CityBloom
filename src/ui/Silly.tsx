import { touchScreen } from '../client/touchWords';
import { SILLY } from '../data/silly';
import { formatMoney, useGameUpdates } from './hooks';
import { IconDuck, IconSaucer } from './icons';

/**
 * While a flying saucer or a giant duck is on its way or in town: what it is up to, what can be done about it (the
 * lights, or bread), and "Watch it", which keeps the camera on it.
 */
export function SillyCard() {
  const game = useGameUpdates(250);
  if (game.inMenu() || game.panel === 'battleMap') return null;
  const now = game.sillyNow();
  if (!now) return null;
  const Icon = now.kind === 'ufo' ? IconSaucer : IconDuck;
  const laying = game.tools.activeId === 'bread';
  const watching = game.sillyFollow.on;
  return (
    <div class="battle-bar silly-card panel" data-testid="silly-card" data-kind={now.kind}>
      <div class="silly-head">
        <Icon width={26} height={26} />
        <div role="status" aria-live="polite">
          <strong data-testid="silly-title">{now.title}</strong>
          <p data-testid="silly-text">{now.text}</p>
        </div>
      </div>
      <div class="battle-actions">
        {!game.readOnly && now.lights && (
          <button
            class={`btn ${now.lights === 'out' ? 'active' : ''}`}
            data-testid="silly-lights"
            aria-pressed={now.lights === 'out'}
            title={`Every window and street lamp in the city goes dark. The shops lose ${formatMoney(game.lightsCost())} an hour.`}
            onClick={() => game.setLightsOut(game.sillyNow()?.lights === 'on')}
          >
            {now.lights === 'out' ? 'Lights on again' : 'Lights out'}
          </button>
        )}
        {!game.readOnly && now.bread && (
          <button
            class={`btn ${laying ? 'active' : ''}`}
            data-testid="silly-bread"
            aria-pressed={laying}
            title="The duck goes to the nearest bread there is, and does less harm on the way if that is well placed"
            onClick={() => game.tools.use(game.tools.activeId === 'bread' ? 'select' : 'bread')}
          >
            {laying ? 'Never mind' : `Put out bread · ${formatMoney(SILLY.bread.cost)}`}
          </button>
        )}
        <button
          class={`btn ${watching ? 'active' : now.coming ? '' : 'primary'}`}
          data-testid="silly-watch"
          aria-pressed={now.coming ? undefined : watching}
          title={
            now.coming
              ? 'Show where it will come'
              : watching
                ? 'The camera stays with it: press, or move the map, to stop'
                : 'Fly to it and stay with it'
          }
          onClick={() => {
            // (It may have come since this was drawn.)
            const at = game.sillyNow();
            if (at?.coming) game.flyTo(at.at);
            else game.toggleSillyFollow();
          }}
        >
          {now.coming ? 'Show me where' : watching ? 'Stop watching' : 'Watch it'}
        </button>
      </div>
      {laying && <p class="silly-aim">{touchScreen() ? 'Tap' : 'Click'} where the bread should go.</p>}
    </div>
  );
}

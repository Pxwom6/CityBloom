import { useGameUpdates } from './hooks';
import { IconHistory, IconRegion } from './icons';

/** The top bar's buttons for panels that come after the city is open (`PANELS`). */

export function RegionButton() {
  const game = useGameUpdates(500);
  return (
    <button
      class={`btn icon ${game.panel === 'region' ? 'active' : ''}`}
      data-testid="open-region"
      title="Region: the neighbouring towns, deals for power, water and garbage, and who comes and goes (Shift+N)"
      aria-label="Region"
      data-name="Region"
      onClick={() => game.openPanel('region')}
    >
      <IconRegion />
    </button>
  );
}

export function HistoryButton() {
  const game = useGameUpdates(500);
  return (
    <button
      class={`btn icon ${game.panel === 'history' ? 'active' : ''}`}
      data-testid="open-history"
      title="City history: population, money, jobs, pollution and more over the city's life (Y)"
      aria-label="City history"
      data-name="History"
      onClick={() => game.openPanel('history')}
    >
      <IconHistory />
    </button>
  );
}

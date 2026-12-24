import type { ComponentType } from 'preact';
import type { Game } from '../game';
import { Apart } from './Apart';
import { GameContext, useGameUpdates } from './hooks';
import { Shell } from './Shell';
import { Toasts } from './SystemMenu';

/**
 * The interface. The main menu shows only itself over the backdrop map; a city's page has all the rest
 * (`Town`, which is `TownApp.tsx`), fetched as the city is made rather than before the menu.
 */
export function App({ game, Town }: { game: Game; Town: ComponentType<{ game: Game }> | null }) {
  if (Town) return <Town game={game} />;
  return (
    <GameContext.Provider value={game}>
      <Apart>
        <Shell />
        <ToastLayer />
      </Apart>
    </GameContext.Provider>
  );
}

export function ToastLayer() {
  useGameUpdates(100);
  return <Toasts />;
}

import { useGameUpdates } from './hooks';
import { LifePanel } from './Life';

/** The newsstand (City Life, feature 2): the latest issue and the ones before. Its body is feature 2's. */
export function PaperPanel() {
  const game = useGameUpdates(500);
  return <LifePanel game={game} id="paper" />;
}

import { useGameUpdates } from './hooks';
import { LifePanel } from './Life';

/** The People panel (City Life, feature 1): the residents the player follows. Its body is feature 1's. */
export function PeoplePanel() {
  const game = useGameUpdates(500);
  return <LifePanel game={game} id="people" />;
}

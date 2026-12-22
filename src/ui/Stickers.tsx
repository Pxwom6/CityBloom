import { useGameUpdates } from './hooks';
import { LifePanel } from './Life';

/** The sticker book (City Life, feature 5), page by page. Its body is feature 5's. */
export function StickersPanel() {
  const game = useGameUpdates(500);
  return <LifePanel game={game} id="stickers" />;
}

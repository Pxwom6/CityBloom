/**
 * A city's page: the interface over it, City Life's people, paper and sticker book, and the tutorial, tips and lessons. The menu is shown
 * without it; whoever opens a city, an invite link or the map editor waits for it with the city itself.
 */
import '../ui/styles/life.css';
import '../ui/styles/first-steps.css';

export { LESSON } from '../client/lessons';
export { Paper } from '../client/paper';
export { People } from '../client/people';
export { StickerBook } from '../client/stickers';
export { pickTip } from '../client/tutorial';
export { TutorialRunner } from '../client/tutorialRunner';
export { TownApp } from '../ui/TownApp';

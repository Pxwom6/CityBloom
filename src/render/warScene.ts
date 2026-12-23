import { Later } from '../client/later';

/** What draws a war: fetched with a city that has one, or as one comes on (`Game.warPicture`). */
export const WAR_PICTURE = new Later('warPicture', () => import('../late/warPicture'));

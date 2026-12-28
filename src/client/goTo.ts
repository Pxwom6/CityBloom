import { BUILD_ID } from '../config';

/**
 * From one page of the game to another: the menu, a city, a scenario, a lesson. The new page takes the old
 * one's place in the history. Safari keeps the pages that stand behind it whole, to go Back to at once, a city's
 * simulation and pictures with them: the same town opened four times over held 1 GB on an iPhone, half of it
 * pages nobody would see again, and a phone closes a page that takes too much.
 *
 * The version goes along in the address (`v`, which nothing reads). Safari also keeps a page under its whole address for
 * the ten minutes GitHub Pages allows: whoever opened their city, took the new version and pressed Continue was given the
 * page of the version before, which asked for files that were gone, and no city opened.
 */
export function goTo(address: string, build = BUILD_ID): void {
  const asks = address.includes('?') && build !== 'dev';
  location.replace(asks ? `${address}&v=${encodeURIComponent(build.slice(0, 8))}` : address);
}

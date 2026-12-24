/**
 * From one page of the game to another: the menu, a city, a scenario, a lesson. The new page takes the old
 * one's place in the history. Safari keeps the pages that stand behind it whole, to go Back to at once, a city's
 * simulation and pictures with them: the same town opened four times over held 1 GB on an iPhone, half of it
 * pages nobody would see again, and a phone closes a page that takes too much.
 */
export function goTo(address: string): void {
  location.replace(address);
}

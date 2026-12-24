import { Later } from '../client/later';

/** What it takes to host in this browser (`src/late/hub.ts`). */
const HUB = new Later('hub', () => import('../late/hub'));

/** It, or a reason a player can read. */
export async function hostingKit(): Promise<typeof import('../late/hub')> {
  const kit = await HUB.within(20_000);
  if (kit) return kit;
  throw new Error('The part of the game that hosts didn’t download. Check your connection, then try again.');
}

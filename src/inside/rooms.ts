import { Later } from '../client/later';
import type { RoomRecipe } from './recipe';

/**
 * Where the rooms are kept: five files, one for each kind of building, each fetched the first time a door of that
 * kind is opened. A design that isn't in its file is dressed for its trade (`dress.ts`).
 */
export type Zone = 'homes' | 'shops' | 'works' | 'town' | 'forces';

const FORCES =
  /^(airfield|antiair|armsfactory|atomsilo|barracks|blackouttower|bunker|coastalgun|domeshield|enrichment|expressgate|interceptor|militaryhq|militarylab|navalyard|provingground|radar|shelter|shieldgen|spyagency|vehicledepot)$/;

export function zoneOf(design: string): Zone {
  if (/^R\d/.test(design)) return 'homes';
  if (/^C\d/.test(design)) return 'shops';
  if (/^I\d/.test(design)) return 'works';
  return FORCES.test(design) ? 'forces' : 'town';
}

type Rooms = { rooms: ReadonlyMap<string, RoomRecipe> };
const PARTS: Record<Zone, Later<Rooms>> = {
  homes: new Later('rooms-homes', () => import('../late/rooms-homes')),
  shops: new Later('rooms-shops', () => import('../late/rooms-shops')),
  works: new Later('rooms-works', () => import('../late/rooms-works')),
  town: new Later('rooms-town', () => import('../late/rooms-town')),
  forces: new Later('rooms-forces', () => import('../late/rooms-forces')),
};

/** The design's own room, or null: it has none, or its file hasn't come in time (a dressed one does for now). */
export async function roomOf(design: string, wait = 6_000): Promise<RoomRecipe | null> {
  return (await PARTS[zoneOf(design)].within(wait))?.rooms.get(design) ?? null;
}

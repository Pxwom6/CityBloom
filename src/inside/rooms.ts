import { Later } from '../client/later';
import type { RoomRecipe } from './recipe';

/**
 * Where the rooms are kept: a file each, with the furniture that is its alone, fetched as somebody comes up to its
 * door (`expectRoom`, `roomOf`). A design that has none is dressed for its trade (`dress.ts`).
 */
export type Zone = 'homes' | 'shops' | 'works' | 'town' | 'forces';

const FORCES =
  /^(airfield|antiair|armsfactory|atomsilo|barracks|blackouttower|bunker|coastalgun|domeshield|enrichment|expressgate|interceptor|militaryhq|militarylab|navalyard|provingground|radar|shelter|shieldgen|spyagency|vehicledepot)$/;

/** Which folder of `src/models/recipes/inside/` a design's room is in. */
export function zoneOf(design: string): Zone {
  if (/^R\d/.test(design)) return 'homes';
  if (/^C\d/.test(design)) return 'shops';
  if (/^I\d/.test(design)) return 'works';
  return FORCES.test(design) ? 'forces' : 'town';
}

/** Designs that have another's room, and whose (`RoomRecipe.also`; tests/inside/rooms.test.ts holds the two together). */
export const SAME_ROOM: Readonly<Record<string, string>> = {
  R201: 'R103-4',
  'R113-2': 'R111-2',
  'R213-3': 'R113-3',
  R212: 'R202',
  'R213-4': 'R211-2',
  'R212-4': 'R211-2',
  'R222-3': 'R211',
  'mayorhouse-3': 'mayorhouse',
  'mayorhouse-4': 'mayorhouse',
};

const FILES = import.meta.glob<{ default: RoomRecipe }>([
  '../models/recipes/inside/*/*.ts',
  '!../models/recipes/inside/*/_*.ts',
]);

/** The files each room is made of in the built game (scripts/vite-late.ts writes the list in here). */
const built = (): Record<string, string[]> =>
  import.meta.env.PROD ? (JSON.parse('__ROOM_FILES__') as Record<string, string[]>) : {};
let parts: Record<string, string[]> | null = null;

const rooms = new Map<string, Later<{ default: RoomRecipe }>>();

function part(design: string): Later<{ default: RoomRecipe }> | null {
  const id = SAME_ROOM[design] ?? design;
  const had = rooms.get(id);
  if (had) return had;
  const bring = FILES[`../models/recipes/inside/${zoneOf(id)}/${id}.ts`];
  if (!bring) return null;
  parts ??= built();
  const room = new Later(
    `room ${id}`,
    bring,
    (parts[id] ?? []).map((f) => `assets/${f}.js`),
  );
  rooms.set(id, room);
  return room;
}

/** Somebody is by that design's door: its room is fetched, so that it is there when they open it. */
export function expectRoom(design: string): void {
  void part(design)?.load();
}

/**
 * The design's own room, or null: it has none, or its file hasn't come in time (a dressed one does for now, and at
 * once where there is no connection to wait for).
 */
export async function roomOf(design: string, wait = 6_000): Promise<RoomRecipe | null> {
  const room = part(design);
  if (!room) return null;
  return (
    (await room.within(room.failed || navigator.onLine === false ? Math.min(wait, 700) : wait))?.default ??
    null
  );
}

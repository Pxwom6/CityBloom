/**
 * Which commands of a shared city are shown before the room has answered (net-smooth), and how what is only on
 * its way is told from what stands. Small, and free of the sim: the page and the worker both ask.
 */
import type { Command } from './commands';

/** Whatever changes the look of the map. */
const FORESEEN: ReadonlySet<Command['type']> = new Set<Command['type']>([
  'buildRoad',
  'upgradeRoad',
  'setOneWay',
  'setTram',
  'roundabout',
  'removeRoundabout',
  'bulldoze',
  'zone',
  'placeBuilding',
  'moveBuilding',
  'setLook',
  'placeStop',
  'terraform',
  'createDistrict',
  'paintDistrict',
  'renameDistrict',
  'removeDistrict',
  'setPaint',
  'setDress',
  'zooPen',
  'paintBeach',
  'buildPark',
  'paintPark',
  'paintPath',
  'placeRide',
  'moveRide',
  'setCoaster',
  'removeRide',
  'undo',
  'redo',
]);

export const canForesee = (cmd: Command): boolean => FORESEEN.has(cmd.type);

/** Ids from here on are of what is only on its way: far past any the city gives out. The page's own come first. */
export const STAND_IN = 9_800_000;
const WORKER_IDS = 10_000_000;
/** Each command waiting numbers its own from a place of its own, so what is shown of it keeps its ids. */
const IDS_EACH = 10_000;
const SLOTS = 1000;
export const idsFor = (ref: number): number =>
  WORKER_IDS + ((Math.abs(ref) % SLOTS) + (ref < 0 ? SLOTS : 0)) * IDS_EACH;

/** Does the command speak of something only on its way? The room would know nothing of it. */
export function speaksOfAhead(cmd: Command): boolean {
  const ids: (number | undefined)[] = [];
  if ('seg' in cmd && typeof cmd.seg === 'number') ids.push(cmd.seg);
  if (cmd.type === 'bulldoze') ids.push(cmd.target.id);
  if (cmd.type === 'zone' && cmd.area.kind === 'segment') ids.push(cmd.area.id);
  if (cmd.type === 'roundabout' || cmd.type === 'removeRoundabout') ids.push(cmd.node);
  if (cmd.type === 'moveBuilding' || cmd.type === 'moveRide') ids.push(cmd.id);
  if (cmd.type === 'setCoaster' || cmd.type === 'removeRide') ids.push(cmd.id);
  if (cmd.type === 'setLook' || cmd.type === 'addModule' || cmd.type === 'zooPen') ids.push(cmd.civic);
  if (cmd.type === 'digOn' || cmd.type === 'digBrush') ids.push(cmd.civic);
  if (cmd.type === 'homeDo' || cmd.type === 'homePut' || cmd.type === 'homeSell') ids.push(cmd.civic);
  if (cmd.type === 'ringBell' || cmd.type === 'slideDown') ids.push(cmd.civic);
  if ('district' in cmd && typeof cmd.district === 'number') ids.push(cmd.district);
  return ids.some((id) => id !== undefined && id >= STAND_IN);
}

/** What a player who speaks of it is told. */
export const NOT_YET = 'One moment: that is still on its way to the others';

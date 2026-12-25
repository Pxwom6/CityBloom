import type { ClientWorld } from '../client/world';
import { CIVIC } from '../data/civic';
import type { Under } from './sound';

/** Snow lying this thick is walked in, not on (`WeatherLook.snow`). */
const DEEP = 0.35;

/**
 * What feet at (x, y, z) are on, for their sound and for what flies up from it: the pavement and everything else a road
 * is made of is stone, a pier is wood, and a lot is grass where people live and in parks, paved everywhere else.
 */
export function underfoot(
  world: ClientWorld,
  /** Is this a road, its pavements with it (`RoadRenderer.onRoad`)? */
  onRoad: (x: number, z: number, margin: number) => boolean,
  snow: number,
  x: number,
  y: number,
  z: number,
): Under {
  if (y < -0.05) return 'water';
  if (onRoad(x, z, 0.6)) return snow > DEEP ? 'snow' : 'stone';
  const ground = world.ground.h(x, z);
  if (y > ground + 0.45 && ground < 0.4) return 'wood';
  if (snow > DEEP) return 'snow';
  const b = world.buildingAt(x, z);
  if (b) return b.def.startsWith('R') ? 'grass' : 'stone';
  const def = world.civicAt(x, z)?.def;
  if (def) return def === 'plaza' || CIVIC.get(def)?.category !== 'parks' ? 'stone' : 'grass';
  return y < 1.7 ? 'sand' : 'grass';
}

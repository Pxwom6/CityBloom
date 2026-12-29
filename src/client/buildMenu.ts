import type { CivicDef } from '../data/civic';
import type { CityStats } from '../sim/protocol';

/** Is this building on its category's row in this city? (One still locked is: it says when it unlocks.) */
export function onBuildMenu(def: CivicDef, stats: CityStats): boolean {
  // The regional rail link only while the city has none (Phase 2 review).
  if (def.railLink) return stats.railLinkOffered;
  // (A dig begins at its flag.)
  if (def.dig) return false;
  // The region's great work (M32) only in the city that is to build it, once it's paid for: to anyone
  // else it was a free power plant that no spot on the map would take.
  if (def.regionProject) return stats.region.greatWork;
  // The atom bomb's buildings only where the rules allow the bomb (M40).
  if (def.military?.atom) return !!stats.war?.atom?.allowed;
  return true;
}

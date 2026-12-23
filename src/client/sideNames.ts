/**
 * What the sides of a battle are called on show. A battle's record names each city as it was founded, and that name
 * is part of what every page comes to when it plays the battle (so it never changes): a city that has been
 * renamed since goes by the name it has now wherever a battle of its is told of.
 */

/** This page's own city: the name it was founded with, and the one it has now. */
export interface OwnName {
  was: string;
  now: string;
}

/** The one place on the page that asks what a city was founded as: to know its battles by it. */
export const ownName = (world: { options: { cityName: string }; stats: { cityName: string } }): OwnName => ({
  was: world.options.cityName,
  now: world.stats.cityName,
});

/**
 * A side's name now. `slot`: the city's place in the region, where the battle is one with friends (`cities`: the
 * region's list, whose names are their own cities' as they last told it).
 */
export function sideName(
  name: string,
  own: OwnName | null,
  slot?: number,
  cities: readonly { slot: number; name: string }[] = [],
): string {
  const friend = slot === undefined ? undefined : cities.find((c) => c.slot === slot)?.name;
  if (friend) return friend;
  return own?.now && name === own.was ? own.now : name;
}

/** Kept for the page a battle is watched on: that one has the town as it was when it was fought. */
const KEY = 'citybloom.ownName';

export function keepOwnName(own: OwnName): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(own));
  } catch {
    // The old name, then.
  }
}

export function keptOwnName(): OwnName | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Partial<OwnName> | null;
    return typeof v?.was === 'string' && typeof v.now === 'string' ? { was: v.was, now: v.now } : null;
  } catch {
    return null;
  }
}

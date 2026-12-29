import { toLot } from '../../render/dig/hole';
import type { DigEffects } from '../../render/dig/show';
import type { StreetHost } from '../parts';

/** The whole of the pit, from its middle (m). */
const PIT = 26;

/** So many friends are within so far (m) of a place on the lot. */
export function company(
  street: StreetHost,
  { at }: DigEffects,
  o: { x: number; z: number },
  within: number,
  who: (id: number) => boolean = () => true,
): number {
  if (!at) return 0;
  // (Asked for with care: whoever tries this out by himself has no room to have friends in.)
  const { here } = (street.game.mates as typeof street.game.mates | undefined) ?? {};
  let n = 0;
  for (const f of here?.friends.values() ?? []) {
    // (Behind a door, in a train or in a friend's car they have no hand free.)
    if (!f.at || f.inside || !who(f.id)) continue;
    const p = toLot(at, f.at.x, f.at.z);
    if (Math.hypot(p.x - o.x, p.z - o.z) < within) n++;
  }
  return n;
}

/**
 * So many friends down here came into the room before the player: of two at one hole each has a piece of their own, and
 * both pages know whose is which without a word between them.
 */
export const before = (street: StreetHost, effects: DigEffects): number => {
  const you = street.game.net?.session.you ?? 0;
  return company(street, effects, { x: 0, z: 0 }, PIT, (id) => id < you);
};

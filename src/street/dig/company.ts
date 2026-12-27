import { toLot } from '../../render/dig/hole';
import type { DigEffects } from '../../render/dig/show';
import type { StreetHost } from '../parts';

/** So many friends are within so far (m) of a place on the lot. */
export function company(
  street: StreetHost,
  { at }: DigEffects,
  o: { x: number; z: number },
  within: number,
): number {
  // prettier-ignore
  if (!at) return 0;
  // (Asked for with care: whoever tries this out by himself has no room to have friends in.)
  const { here } = (street.game.mates as typeof street.game.mates | undefined) ?? {};
  let n = 0;
  for (const f of here?.friends.values() ?? []) {
    if (!f.at) continue;
    const p = toLot(at, f.at.x, f.at.z);
    if (Math.hypot(p.x - o.x, p.z - o.z) < within) n++;
  }
  return n;
}

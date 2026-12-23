// Which lots a zoned building can stand on. Lots follow growth.ts: a building is founded on its type's level-1
// shape, and each upgrade takes the first of these that fits: the next type's shape, the lot it has made deeper,
// or the lot it has (a step up in density only onto a lot at least as big as the new type's). A shape within the
// lot it has always fits, so then it is the only outcome. Industry retools to another tier on its lot.
import { zonedDef, type Density, type Level } from '../../src/data/buildings';
import { ZONE_C, ZONE_I, ZONE_R, type ZoneCode } from '../../src/data/zones';

export type Lot = [number, number];
export const key = (l: Lot): string => `${l[0]}x${l[1]}`;
/** The lots an upgrade to shape `s` can leave a building on lot `b` with. */
const upgrades = (b: Lot, s: Lot): Lot[] =>
  s[0] <= b[0] && s[1] <= b[1] ? [s] : [s, [b[0], Math.max(b[1], s[1])], b];

/** Lots (in cells) a building of this zone, density and level can stand on. */
export function reachable(): Map<string, Lot[]> {
  const out = new Map<string, Lot[]>();
  const shape = (zone: ZoneCode, density: Density, level: Level): Lot => {
    const d = zonedDef(zone, density, 0, level);
    return [d.w, d.d];
  };
  for (const zone of [ZONE_R, ZONE_C, ZONE_I] as ZoneCode[]) {
    let prev3: Lot[] = [];
    for (const density of [0, 1, 2] as Density[]) {
      let lots = new Map<string, Lot>();
      const s1 = shape(zone, density, 1);
      lots.set(key(s1), s1);
      // A step up in density from the level-3 type below, onto a lot at least as big.
      for (const b of prev3) {
        for (const l of upgrades(b, s1)) {
          if (l[0] * l[1] >= s1[0] * s1[1]) lots.set(key(l), l);
        }
      }
      out.set(`${zone}${density}1`, [...lots.values()]);
      for (const level of [2, 3] as Level[]) {
        const s = shape(zone, density, level);
        const next = new Map<string, Lot>();
        for (const b of lots.values()) {
          for (const l of upgrades(b, s)) next.set(key(l), l);
        }
        lots = next;
        out.set(`${zone}${density}${level}`, [...lots.values()]);
      }
      prev3 = out.get(`${zone}${density}3`)!;
    }
  }
  return out;
}

import type { CityMap } from './cityMap';
import type { Stop } from './types';

/** A job in whole numbers, for the friend who rides along (`shared.ts`): writing them, and reading them back warily. */

/** A place as four numbers: a building by its own number, a spot along a street by where on it that is (dm). */
const KINDS: readonly Stop['kind'][] = ['home', 'shop', 'work', 'civic', 'street'];
export const stopWord = (s: Stop): number[] => [
  KINDS.indexOf(s.kind),
  s.id,
  ...(s.kind === 'street' ? [Math.round(s.s * 10), s.side > 0 ? 1 : 0] : [0, 0]),
];

/** Numbers from another page, one after another. Whatever is out of its bounds spoils the lot (`bad`). */
export class Reader {
  bad = false;
  private k: number;

  constructor(
    private readonly w: readonly number[],
    readonly map: CityMap,
    from = 0,
  ) {
    this.k = from;
  }

  num(lo: number, hi: number): number {
    const n = this.w[this.k++];
    if (n !== undefined && n >= lo && n <= hi) return n;
    this.bad = true;
    return lo;
  }
  yes(): boolean {
    return this.num(0, 1) === 1;
  }
  /** One of a list, by its place in it. */
  of<T>(list: readonly T[]): T {
    return list[this.num(0, list.length - 1)]!;
  }

  /** A place that is there in this page's city too; `was` itself where it is the same one still. */
  stop(was?: readonly (Stop | null | undefined)[]): Stop | null {
    const [kind, id, s, side] = [this.of(KINDS), this.num(0, 1e9), this.num(0, 1e6) / 10, this.yes()];
    if (this.bad) return null;
    const same = was?.find((o) => o?.id === id && o.kind === kind);
    if (same) return same;
    const { map } = this;
    if (kind !== 'street') return map.stopAt(id);
    if (!map.drivable(id)) return null;
    const at = map.kerb(id, s, side ? 1 : -1);
    return { ...at, kind, id, name: map.world.netState.segments.get(id)!.name ?? 'the road' };
  }
}

import type { ClientWorld } from './world';
import { MAP_SIZE } from '../data/world';
import { nameHash, namesSeed } from '../sim/world/streetNames';

/** Neighbourhoods, first the ones a square asks for by itself. */
const HOODS = [
  'Old Town',
  'Northgate',
  'Millbrook',
  'Eastfield',
  'Hillcrest',
  'Southmead',
  'Westbury',
  'Fairview',
  'Ashford',
  'Greenhollow',
  'Kingsbridge',
  'Brookside',
  'Lindenhurst',
  'Oakridge',
  'Stonebridge',
  'Harbourside',
  'Meadowvale',
  'Copperfield',
  'Rosewood',
  'Foxhill',
  'Larkspur',
  'Willowmere',
];
/** More names, for the squares whose own is taken (with these, one for every square of the map). */
const SPARE_HOODS = [
  'Thornbury',
  'Birchwood',
  'Elmhurst',
  'Ferndale',
  'Highfield',
  'Queensbury',
  'Summerfield',
  'Redcliffe',
  'Beechcroft',
  'Alderton',
  'Hawthorne',
  'Glenwood',
  'Downham',
  'Cloverley',
];

/** Side of a neighbourhood's square (m), and squares along the map's edge. */
const HOOD = 384;
const HOODS_ACROSS = Math.ceil(MAP_SIZE / HOOD);

/**
 * A name for each square of the map, no two the same: a square keeps the name its own number draws
 * unless an earlier one has it, and those left over are dealt the names nobody drew.
 */
export function neighbourhoodNames(seed: number): string[] {
  const names: (string | undefined)[] = [];
  const left = new Set([...HOODS, ...SPARE_HOODS]);
  for (let k = 0; k < HOODS_ACROSS * HOODS_ACROSS; k++) {
    const i = k % HOODS_ACROSS;
    const j = Math.floor(k / HOODS_ACROSS);
    const own = HOODS[Math.floor(nameHash(seed, i * 131 + j * 7919 + 17) * HOODS.length)]!;
    names.push(left.delete(own) ? own : undefined);
  }
  const spare = [...left].sort();
  return names.map(
    (name, k) => name ?? spare.splice(Math.floor(nameHash(seed, k * 257 + 5) * spare.length), 1)[0]!,
  );
}

/**
 * Street names, as the player sees them. A road's name is saved with it (P10, `RoadSegment.name`:
 * a street is the segments sharing one, named by `src/sim/world/streetNames.ts`), so this only
 * reads it. Neighbourhoods are named per 384 m square, each square its own name.
 */
export class StreetNames {
  private hoods: string[];

  constructor(private world: ClientWorld) {
    this.hoods = neighbourhoodNames(namesSeed(world.options.seed));
  }

  street(segId: number): string {
    return this.world.netState.segments.get(segId)?.name ?? 'an unnamed road';
  }

  /** The district painted here (M21), or else the generated neighbourhood name. */
  neighbourhood(x: number, z: number): string {
    const d = this.world.districts.get(this.world.districtAt(x, z));
    return d ? d.name : this.generatedNeighbourhood(x, z);
  }

  /** The name the map gives a place: neighbourhoods per 384 m cell (a new district's default name). */
  generatedNeighbourhood(x: number, z: number): string {
    const at = (v: number) => Math.max(0, Math.min(HOODS_ACROSS - 1, Math.floor(v / HOOD)));
    return this.hoods[at(z) * HOODS_ACROSS + at(x)]!;
  }

  /** "Maple Street, Northgate" for a point near a road. */
  address(x: number, z: number): string {
    const hit = this.world.net.nearestSegment({ x, z }, 60);
    const hood = this.neighbourhood(x, z);
    return hit ? `${this.street(hit.seg)}, ${hood}` : hood;
  }
}

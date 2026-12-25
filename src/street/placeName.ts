import { NAMES } from 'virtual:citybloom-doors';
import type { ClientWorld } from '../client/world';
import { ZONED_DEFS } from '../data/buildings';
import { CIVIC } from '../data/civic';
import type { Game } from '../game';
import { assets } from '../render/assets/registry';
import type { BuildingRenderer } from '../render/buildings';
import type { Stood } from './doors';

/** The design a building of the city wears, and how it stands on its lot; null where it isn't one of ours. */
export function stoodAs(
  world: ClientWorld,
  r: BuildingRenderer,
  kind: 'building' | 'civic',
  id: number,
): Stood | null {
  const b = kind === 'building' ? world.buildings.get(id) : undefined;
  if (b) return assets.zonedStood(b.def, b.w, b.d, r.look(b));
  const c = kind === 'civic' ? world.civics.get(id) : undefined;
  return c && !c.look ? assets.civicStood(c.def, c.variant) : null;
}

/** What a building is called: the design's own name. */
export function placeName(game: Game, kind: 'building' | 'civic', id: number): string {
  const { world, renderer } = game;
  const civic = kind === 'civic' ? world.civics.get(id) : undefined;
  if (civic) return CIVIC.get(civic.def)?.name ?? 'Somewhere';
  const design = stoodAs(world, renderer.buildings, kind, id)?.design;
  return NAMES[design ?? ''] ?? ZONED_DEFS.get(world.buildings.get(id)?.def ?? '')?.name ?? 'Somewhere';
}

/** "in the chocolate works": a building's name within a sentence. (A name of its own, two capitals, keeps them.) */
export function inThe(name: string): string {
  if (name === 'Somewhere') return 'indoors';
  if (name.startsWith('Your landmark')) return 'in the landmark';
  const own = name.split(' ').filter((w) => /^\p{Lu}/u.test(w)).length > 1;
  const said = own ? name : name[0]!.toLowerCase() + name.slice(1);
  return /^(the|a|an) /i.test(said) ? `in ${said[0]!.toLowerCase()}${said.slice(1)}` : `in the ${said}`;
}

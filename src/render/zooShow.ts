import { Group } from 'three';
import { Later } from '../client/later';
import type { Quality } from '../client/settings';
import type { ClientWorld } from '../client/world';
import { CIVIC } from '../data/civic';
import type { Calm } from './calm';
import type { LifeFrame } from './life';
import type { ZooEffects, ZooStats } from './zoo';

/** The zoo's animals and visitors: fetched once a city has a piece of one, and by nobody else. */
export const ZOO_LIFE = new Later('zoo', () => import('../late/zoo'));

const NOTHING: ZooStats = { pens: 0, animals: 0, asleep: 0, people: 0, draws: 0, triangles: 0, ms: 0 };

/** The zoo's picture as the renderer knows it: nothing until there is a zoo, and its part of the game is here. */
export class ZooShow {
  readonly group = new Group();
  quality: Quality = 'high';
  private effects: ZooEffects | null = null;
  private any = false;
  private dirty = true;

  constructor(
    private readonly world: ClientWorld,
    private readonly calm: Calm,
  ) {
    world.onCivics(() => (this.dirty = true));
  }

  get stats(): ZooStats {
    return this.effects?.stats ?? NOTHING;
  }

  update(f: LifeFrame): void {
    if (this.dirty) {
      this.dirty = false;
      this.any = [...this.world.civics.values()].some((c) => CIVIC.get(c.def)?.zoo);
    }
    if (!this.any && !this.effects) return;
    const e = this.effects ?? this.bring();
    e?.update(f);
  }

  private bring(): ZooEffects | null {
    const { here } = ZOO_LIFE;
    if (!here) {
      void ZOO_LIFE.load();
      return null;
    }
    this.effects = new here.ZooEffects(this.world, this.calm);
    this.effects.quality = here.ZOO_QUALITY[this.quality];
    this.group.add(this.effects.group);
    return this.effects;
  }

  setQuality(q: Quality): void {
    this.quality = q;
    if (this.effects) this.effects.quality = ZOO_LIFE.here!.ZOO_QUALITY[q];
  }
}

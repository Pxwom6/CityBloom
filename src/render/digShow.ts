import { Group } from 'three';
import { Later } from '../client/later';
import type { Quality } from '../client/settings';
import type { ClientWorld } from '../client/world';
import type { CivicRenderer } from './civics';
import type { DigEffects } from './dig/show';
import type { LifeFrame } from './life';
import type { TerrainRenderer } from './terrain';

/** Something under the hill (docs/plans/the-dig.md): fetched once a city has a flag, a pit or a hall, and by nobody else. */
export const DIG_PART = new Later('dig', () => import('../late/dig'));

/** Where the flag stands (`digSpot`), on the lot's own axes. */
export interface Flag {
  x: number;
  z: number;
  angle: number;
  side: 1 | -1;
}

/** The dig's picture as the renderer knows it: nothing until there is something down there, and its part is here. */
export class DigShow {
  readonly group = new Group();
  quality: Quality = 'high';
  effects: DigEffects | null = null;
  private flagged: Flag | null = null;
  private any = false;
  private dirty = true;

  constructor(
    private readonly world: ClientWorld,
    private readonly parts: { terrain: TerrainRenderer; civics: CivicRenderer },
  ) {
    world.onCivics(() => (this.dirty = true));
  }

  /** Where the flag stands now; null: there is none. */
  get flag(): Flag | null {
    return this.flagged;
  }
  set flag(at: Flag | null) {
    this.flagged = at;
    this.dirty = true;
  }

  update(f: LifeFrame): void {
    if (this.dirty) {
      this.any = !!this.flagged || [...this.world.civics.values()].some((c) => c.dig);
      this.effects?.look(this.flagged);
      this.dirty = false;
    }
    if (!this.any && !this.effects) return;
    (this.effects ?? this.bring())?.update(f);
  }

  private bring(): DigEffects | null {
    const { here } = DIG_PART;
    if (!here) {
      void DIG_PART.load();
      return null;
    }
    this.effects = new here.DigEffects(this.world, this.parts, this.quality);
    this.group.add(this.effects.group);
    this.effects.look(this.flagged);
    return this.effects;
  }

  setQuality(q: Quality): void {
    this.quality = q;
    if (this.effects) this.effects.quality = q;
  }
}

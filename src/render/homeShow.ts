import { Group } from 'three';
import type { Quality } from '../client/settings';
import type { ClientWorld } from '../client/world';
import { HOME_PART } from '../home/parts';
import type { CivicData } from '../sim/protocol';
import type { HomeEffects } from './home/show';
import type { LifeFrame } from './life';

/**
 * What moves about the mayor's house (docs/plans/mayors-house.md), as the renderer knows it: nothing until a city has
 * one, and its part is here.
 */
export class HomeShow {
  readonly group = new Group();
  quality: Quality = 'high';
  effects: HomeEffects | null = null;
  /** A friend's colour, by their number in the city. */
  colourOf: (id: number) => string = () => '#ffffff';
  private house: CivicData | null = null;
  private dirty = true;

  constructor(private readonly world: ClientWorld) {
    world.onCivics(() => (this.dirty = true));
  }

  update(f: LifeFrame): void {
    if (this.dirty) {
      this.dirty = false;
      this.house = [...this.world.civics.values()].find((c) => c.home) ?? null;
      this.effects?.look(this.house);
    }
    if (!this.house && !this.effects) return;
    (this.effects ?? this.bring())?.update(f);
  }

  /** How far down in the pond's water somebody stands who is there on foot (m). */
  deep(x: number, y: number, z: number): number {
    return this.effects?.deep(x, y, z) ?? 0;
  }

  private bring(): HomeEffects | null {
    const { here } = HOME_PART;
    if (!here) {
      void HOME_PART.load();
      return null;
    }
    this.effects = new here.HomeEffects((id) => this.colourOf(id));
    this.effects.quality = this.quality;
    this.group.add(this.effects.group, this.effects.mark.group);
    this.effects.look(this.house);
    return this.effects;
  }

  setQuality(q: Quality): void {
    this.quality = q;
    if (this.effects) this.effects.quality = q;
  }
}

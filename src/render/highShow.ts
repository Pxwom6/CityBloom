import { Group } from 'three';
import { Later } from '../client/later';
import type { Quality } from '../client/settings';
import type { ClientWorld } from '../client/world';
import type { Calm } from './calm';
import type { HighEffects } from './high/show';
import type { LifeFrame } from './life';
import type { RoadRenderer } from './roads';
import type { TrafficRenderer } from './traffic';

/** The High Street (docs/plans/high-street.md): fetched once a city has one, or somebody looks for one. */
export const HIGH_PART = new Later('high', () => import('../late/high'));

/** Its picture as the renderer knows it: nothing until a step of it is paid for, and its part is here. */
export class HighShow {
  readonly group = new Group();
  effects: HighEffects | null = null;
  /** A step has just been paid for, and comes up before somebody's eyes (`HighEffects.pays`); kept until its part is here. */
  pays: HighEffects['pays'] = null;
  onPop: HighEffects['onPop'] = null;
  onUp: HighEffects['onUp'] = null;
  private quality: Quality = 'high';

  constructor(
    private readonly world: ClientWorld,
    private readonly parts: { roads: RoadRenderer; traffic: TrafficRenderer; calm: Calm },
  ) {
    this.group.name = 'high';
  }

  update(f: LifeFrame): void {
    if (!this.effects) {
      if (!this.world.stats.highStreet) return;
      const { here } = HIGH_PART;
      if (!here) return void HIGH_PART.load();
      const { roads, traffic, calm } = this.parts;
      this.effects = new here.HighEffects(
        this.world,
        { trims: roads.trims, flow: () => traffic.flow, calm },
        this.quality,
      );
      this.group.add(this.effects.group);
    }
    if (this.pays) {
      Object.assign(this.effects, { pays: this.pays, onPop: this.onPop, onUp: this.onUp });
      this.pays = null;
    }
    this.effects.update(f);
  }

  setQuality(q: Quality): void {
    this.quality = q;
    if (this.effects) this.effects.quality = q;
  }
}

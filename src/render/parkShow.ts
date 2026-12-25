import { Group } from 'three';
import { Later } from '../client/later';
import type { Quality } from '../client/settings';
import type { ClientWorld } from '../client/world';
import type { LifeFrame } from './life';
import type { LodMaterials, LodRange } from './lodChunks';
import type { ParkPicture, ParkStats } from './parkPicture';
import type { WeatherUniforms } from './weather';

/** The theme park: its picture, its tool and its cards. Fetched by a city that has one, or is about to. */
export const PARK_PART = new Later('park', () => import('../late/park'));

const NOTHING: ParkStats = { things: 0, waiting: false, trains: 0, folk: 0, riding: 0, ms: 0 };

/** The park's picture as the renderer knows it: nothing until there is a park and its part of the game is here. */
export class ParkShow {
  readonly group = new Group();
  /** The coaster the player rides (`src/seat`): their own train goes round it in place of the one there. */
  ridden: number | null = null;
  private quality: Quality = 'high';
  private made: ParkPicture | null = null;

  constructor(
    private readonly world: ClientWorld,
    private readonly materials: LodMaterials,
    private readonly range: () => LodRange,
    private readonly weather: WeatherUniforms,
  ) {}

  static on(world: ClientWorld): boolean {
    return !!world.park;
  }

  get stats(): ParkStats {
    return this.made?.stats ?? NOTHING;
  }

  /** The picture, if its part of the game is here. */
  get picture(): ParkPicture | null {
    const { here } = PARK_PART;
    if (!this.made && here) {
      this.made = new here.ParkPicture(this.world, this.materials, this.range, this.weather);
      this.made.quality = this.quality;
      this.group.add(this.made.group);
    }
    return this.made;
  }

  /** The thing of the park's at a place in the world, or null. */
  at(x: number, y: number, z: number): number | null {
    return this.world.park && this.made ? this.made.at(x, y, z) : null;
  }

  update(f: LifeFrame): void {
    if (!this.world.park && !this.made) return;
    if (!PARK_PART.here) void PARK_PART.load();
    const { picture } = this;
    if (!picture) return;
    picture.ridden = this.ridden;
    picture.update(f);
  }

  redraw(): void {
    this.made?.redraw();
  }

  setQuality(q: Quality): void {
    this.quality = q;
    if (this.made) this.made.quality = q;
  }
}

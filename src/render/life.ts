/**
 * City Life's part of the picture (docs/plans/city-life.md): festivals and life on the water, in one place
 * (`GameRenderer.life`), so the renderer has one line for them both. Each is a file of its own with its own
 * cost per quality; neither is asked to draw until its feature is ready (`CITY_LIFE`).
 */
import { Group, type PerspectiveCamera } from 'three';
import type { ClientWorld } from '../client/world';
import type { Quality } from '../client/settings';
import { lifeReady } from '../data/cityLife';
import type { Calm } from './calm';
import { FestivalShow } from './festivalShow';
import type { LodMaterials, LodRange } from './lodChunks';
import { ParkShow } from './parkShow';
import type { VehicleLights } from './vehicleLights';
import { WATER_QUALITY, WaterLifeRenderer } from './waterLife';
import type { WeatherLook, WeatherUniforms } from './weather';
import { ZooShow } from './zooShow';

/** What a frame is drawn with. */
export interface LifeFrame {
  /** Seconds since the page opened, and the sim's tick as shown (fractions of a tick between frames). */
  time: number;
  tick: number;
  camera: PerspectiveCamera;
  /** The camera's distance from what it looks at (m). */
  distance: number;
  /** 0 by day … 1 at night. */
  night: number;
  /** Screen pixels a metre covers at one metre's distance (particle sizes). */
  pxPerMetre: number;
  /** The weather as it is drawn: eased, and a test's or photo mode's pick over the city's own. */
  look: WeatherLook;
  /** A data map is out: the ground is its to colour. */
  mapOn: boolean;
}

export class LifeRenderer {
  readonly group = new Group();
  readonly festivals: FestivalShow;
  readonly water: WaterLifeRenderer;
  /** The theme park. */
  readonly park: ParkShow;
  readonly zoo: ZooShow;

  constructor(
    world: ClientWorld,
    calm: Calm,
    weather: WeatherUniforms,
    /** What buildings are drawn with, and from how far. */
    buildings: { materials: LodMaterials; range: () => LodRange },
    lights: VehicleLights,
  ) {
    this.festivals = new FestivalShow(world, calm);
    this.water = new WaterLifeRenderer(world, weather, lights);
    this.park = new ParkShow(world, buildings.materials, buildings.range, weather);
    this.zoo = new ZooShow(world, calm);
    this.group.add(this.festivals.group, this.water.group, this.zoo.group, this.park.group);
  }

  setQuality(q: Quality): void {
    this.festivals.setQuality(q);
    this.water.quality = WATER_QUALITY[q];
    this.park.setQuality(q);
    this.zoo.setQuality(q);
  }

  update(f: LifeFrame): void {
    if (lifeReady('festivals')) this.festivals.update(f);
    if (lifeReady('water')) this.water.update(f);
    this.park.update(f);
    this.zoo.update(f);
  }
}

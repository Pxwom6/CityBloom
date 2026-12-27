/**
 * All that a war puts in the picture: the forces, a battle's tracers and smoke, the superweapons' shells and
 * the atom bomb. It comes with a city that has war on (`WAR_PICTURE` in `warScene.ts`), and no other.
 */
import type { Group } from 'three';
import type { ClientWorld } from '../client/world';
import { AtomEffects } from './atom';
import { BattleEffects } from './battle';
import type { Calm } from './calm';
import { SuperEffects } from './shields';
import { UnitRenderer, type UnitQuality } from './units';
import type { VehicleLights } from './vehicleLights';

/** Where in the scene each of them goes: their places are kept for them, so what is drawn over what never changes. */
export type WarPlaces = Record<'units' | 'battle' | 'supers' | 'atom', Group>;

export class WarPicture {
  /** The city's forces (M34). */
  readonly units: UnitRenderer;
  /** A battle's tracers, shells and smoke (M35). */
  readonly battle: BattleEffects;
  /** The superweapon buildings' effects (M37): the dome, shield bubbles, the gate's swirl, the tower's ring. */
  readonly supers: SuperEffects;
  /** The atom bomb (M40): the missile, the silo's hatch, the flash, the mushroom cloud, the fallout's tint. */
  readonly atom: AtomEffects;

  constructor(
    world: ClientWorld,
    terrain: ConstructorParameters<typeof AtomEffects>[1],
    calm: Calm,
    places: WarPlaces,
    lights: VehicleLights,
  ) {
    this.units = new UnitRenderer(world, lights, calm);
    this.battle = new BattleEffects(world);
    this.battle.units = this.units;
    this.supers = new SuperEffects(world);
    this.atom = new AtomEffects(world, terrain, calm);
    places.units.add(this.units.group);
    places.battle.add(this.battle.group);
    places.supers.add(this.supers.group);
    places.atom.add(this.atom.group);
  }

  set quality(q: UnitQuality) {
    this.units.quality = { ...q };
    this.supers.quality = q.shields;
    this.battle.dust = q.dust;
    this.atom.quality = q;
  }
}

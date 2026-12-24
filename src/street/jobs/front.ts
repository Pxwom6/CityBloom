import type { Game } from '../../game';
import { buildingYaw } from '../../render/buildings';
import { Standing } from '../place';
import { solidOf } from '../cityPlace';
import { perches, type Flame } from './hose';
import { RULES } from './rules';
import type { Roll, Stop } from './types';

/** Where flames can sit on the front of the building at a stop, as it is drawn, seen from the road before it. */
export function cityShape(game: Game, s: Stop, roll: Roll): Flame[] {
  const { world, renderer } = game;
  const b = world.buildings.get(s.id);
  const c = b ? undefined : world.civics.get(s.id);
  const o = b ?? c;
  if (!o) return [];
  const model = b ? renderer.buildings.model(b) : renderer.civics.model(c!);
  const at = new Standing(solidOf(model), { x: o.x, y: o.y, z: o.z, yaw: buildingYaw(o) });
  // From the middle of the road, a little over a grown-up's eyes: what is seen from there can be hosed from there.
  const eye = {
    x: s.x + Math.cos(s.faces) * 2,
    y: world.ground.h(s.x, s.z) + 1.7,
    z: s.z + Math.sin(s.faces) * 2,
  };
  return perches(
    model.pos,
    eye,
    { x: o.x, z: o.z },
    (x, z) => at.into(x, z),
    (x, z) => at.out(x, z),
    o.y,
    RULES.fire.flames,
    roll,
  );
}

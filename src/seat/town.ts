import { Group, Vector3 } from 'three';
import type { ClientWorld } from '../client/world';
import { frameOf, toWorld, type ParkFrame, type ParkThing } from '../sim/park/plan';

/** Puts what is made in a ride's own metres where that stands in the city. */
export function stand(root: Group, f: ParkFrame, t: ParkThing): void {
  const at = toWorld(f, t.u, t.v);
  root.position.set(at.x, t.y, at.z);
  root.rotation.y = -f.angle - (t.turn * Math.PI) / 2;
}

/** Where most of the city is, as somebody on this ride has it (m, its own way round); null: there is no city yet. */
export function townFrom(
  { park, buildings }: Pick<ClientWorld, 'park' | 'buildings'>,
  t: ParkThing,
): { x: number; z: number } | null {
  const f = frameOf(park);
  let [n, x, z] = [0, 0, 0];
  for (const b of buildings?.values() ?? []) [n, x, z] = [n + 1, x + b.x, z + b.z];
  if (!n || !f) return null;
  const root = new Group();
  stand(root, f, t);
  root.updateMatrixWorld();
  return root.worldToLocal(new Vector3(x / n, t.y, z / n));
}

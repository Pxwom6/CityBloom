import type { Object3D } from 'three';

/**
 * Nothing in here ever moves, nor will what is added later: three.js, which works out anew each frame where every
 * thing in the scene stands, does it for these when they come and never again. (The land, the roads, the buildings
 * and the trees are most of what there is: hundreds of blocks, all of them made where they stand.)
 */
export function atRest(o: Object3D): void {
  o.updateMatrix();
  o.matrixAutoUpdate = false;
  for (const child of o.children) atRest(child);
  // (A mesh has nothing put into it.)
  if (o.type === 'Group') o.addEventListener('childadded', (e) => atRest(e.child));
}

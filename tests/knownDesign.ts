import { SHOWS } from '../src/data/showpieces';
import type { BakedModel } from '../src/models/baked';
import { linear } from '../src/models/kit/colours';
import { colourOf, type Recipe } from '../src/models/kit/recipe';
import { ROLES } from '../src/models/roles';
import { targetOf } from '../src/models/spec';

/** What is known of a design before it is made: its lot, its colours, and how much of a show it makes. */
export const known = (r: Recipe): BakedModel => ({
  ...{ id: r.id, kind: 'zoned', def: r.id.slice(0, 4), design: targetOf(r.id)!.design },
  ...{ w: r.w, d: r.d, h: 10, over: { front: 0, back: 0, side: 0 }, party: false },
  ...{ positions: new Float32Array(), index: new Uint32Array(), triRole: new Uint8Array() },
  ...{ triFlags: new Uint8Array(), triUnit: new Uint16Array(), triGroup: new Uint8Array() },
  colors: Object.fromEntries(ROLES.map((role, i) => [i, linear(colourOf(r, role))])),
  ...{
    units: new Uint8Array(),
    occupied: new Uint8Array(),
    approach: new Uint8Array(),
    trees: [],
    stacks: [],
  },
  counts: { file: 0, near: 0, far: 0, sky: 0 },
  show: SHOWS.get(r.id),
});

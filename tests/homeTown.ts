import { roadsidePose } from '../src/sim/world/civic';
import type { Command } from '../src/sim/commands';
import type { Sim } from '../src/sim/sim';
import { HOME } from '../src/data/home';

/** The first plot by a road that the mayor's house can have without anybody's house going, as the page would order it. */
export function homeSite(sim: Sim): Extract<Command, { type: 'placeBuilding' }> {
  for (const seg of [...sim.state.net.segments.keys()].sort((a, b) => a - b)) {
    const long = sim.net.curve(seg).length;
    for (let at = 16; at < long - 8; at += 8)
      for (const side of [1, -1] as const) {
        const { x, z, angle, side: way } = roadsidePose(sim.net, seg, at, side, HOME.d);
        const cmd = { type: 'placeBuilding', def: 'mayorhouse', x, z, angle, side: way } as const;
        const r = sim.preview(cmd);
        if (r.ok && !(r.info as { demolish?: number } | undefined)?.demolish) return cmd;
      }
  }
  throw new Error('No room for the mayor’s house');
}

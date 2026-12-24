import { ANIMALS, zooId, type AnimalId } from '../src/data/zoo';
import type { Sim } from '../src/sim/sim';
import { civicDef } from '../src/sim/world/civic';
import { zooSpots } from '../src/sim/world/zooPlan';
import { zooPieces } from '../src/sim/systems/zoo';
import { roadsidePose } from '../src/sim/world/civic';
import { CIVIC } from '../src/data/civic';

/** The gate, on the first stretch of road with room for it (and, for a big zoo, for what comes behind it). */
export function placeGate(sim: Sim, deep = 0): number {
  const d = CIVIC.get('zoogate')!;
  for (const seg of [...sim.state.net.segments.values()].sort((a, b) => a.id - b.id)) {
    if (seg.type !== 'avenue' && seg.type !== 'street') continue;
    const len = sim.net.curve(seg.id).length;
    for (let s = 24; s < len - 24; s += 16)
      for (const side of [1, -1] as const) {
        const at = roadsidePose(sim.net, seg.id, s, side, d.d);
        const cmd = { type: 'placeBuilding', def: 'zoogate', ...at } as const;
        if (!sim.preview(cmd).ok) continue;
        if (deep) {
          const away = roadsidePose(sim.net, seg.id, s, side, d.d + 2 * deep);
          if (sim.terrain.heightAt(away.x, away.z) < 1) continue;
        }
        const r = sim.dispatch(cmd);
        if (r.ok) return r.created![0]!;
      }
  }
  throw new Error('nowhere for a zoo gate');
}

/** One more piece, on the first spot that will take it. */
export function addPiece(sim: Sim, def: string): number {
  const why: string[] = [];
  for (const at of zooSpots(zooPieces(sim.state), def)) {
    const r = sim.dispatch({ type: 'placeBuilding', def, ...at });
    if (r.ok) return r.created![0]!;
    why.push(r.reason);
  }
  throw new Error(`nowhere for ${def}: ${[...new Set(why)].join('; ') || 'no spots'}`);
}

/** A zoo with these animals, with keepers and stalls enough unless told otherwise. */
export function layZoo(
  sim: Sim,
  animals: readonly AnimalId[] = ANIMALS,
  o: {
    keepers?: number;
    stalls?: number;
    /** Where the gate goes, or the first road with room for it. */
    gate?: { x: number; z: number; angle: number; side: 1 | -1 };
  } = {},
) {
  let gate: number;
  if (o.gate) {
    const r = sim.dispatch({ type: 'placeBuilding', def: 'zoogate', ...o.gate });
    if (!r.ok) throw new Error(r.reason);
    gate = r.created![0]!;
  } else gate = placeGate(sim);
  const pens = animals.map((a) => addPiece(sim, zooId(a)));
  const keepers = Array.from({ length: o.keepers ?? Math.max(0, Math.ceil((pens.length - 2) / 4)) }, () =>
    addPiece(sim, 'zookeeper'),
  );
  const stalls = Array.from({ length: o.stalls ?? Math.ceil(pens.length / 4) }, () =>
    addPiece(sim, 'zoosnacks'),
  );
  return { gate, pens, keepers, stalls };
}

/** On to the next time the zoo's hour has been counted. */
export function zooTurn(sim: Sim, hours = 1): void {
  for (let i = 0; i < hours * 60; i++) sim.step();
}

export const defsIn = (sim: Sim): string[] => zooPieces(sim.state).map((c) => civicDef(c).id);

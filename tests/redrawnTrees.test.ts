import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { decodeSave } from '../src/client/saves';
import { ClientWorld } from '../src/client/world';
import type { BakedModel } from '../src/models/baked';
import { BuildingRenderer } from '../src/render/buildings';
import { Looks } from '../src/render/buildingLooks';
import { CivicRenderer } from '../src/render/civics';
import { Sim } from '../src/sim/sim';
import { buildTown, newSim, placeAlong } from './helpers';

/**
 * Garden trees are planted by the model a building wears (`GameRenderer.touchTrees`), so whoever draws one again
 * says so, though nothing about the building itself has changed.
 */

it('a player’s own building and a military one say so when their models come after the city', () => {
  const sim = newSim({ seed: 'looks', rivals: true });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 2_000_000 });
  const street = buildTown(sim, { zone: false }).streets[0]!;
  const own = placeAlong(sim, 'landmark2', street);
  const park = placeAlong(sim, 'plaza', street);
  const base = placeAlong(sim, 'militaryhq', street);
  sim.dispatch({ type: 'setLook', civic: own, look: '0123456789abcdef' });
  const world = new ClientWorld(sim.snapshot());
  const civics = new CivicRenderer(world, new BuildingRenderer(world, {} as never).lodMaterials);
  const again: number[] = [];
  civics.onRedrawn = (c) => again.push(c.id);
  civics.raise();
  expect(again).toEqual([]);
  civics.customLook = () => null as BakedModel | null;
  civics.redrawLooks();
  expect(again).toEqual([own]);
  civics.redraw((def) => def === 'militaryhq');
  expect(again).toEqual([own, base]);
  civics.modelsCame(true);
  expect(again.slice(2).sort((a, b) => a - b)).toEqual([own, park, base].sort((a, b) => a - b));
});

it('a building whose look changes because its neighbour went says so', () => {
  const sim = Sim.fromSave(
    decodeSave(new Uint8Array(readFileSync('Saves/Town20k.citybloom'))) as Parameters<typeof Sim.fromSave>[0],
  );
  const world = new ClientWorld(sim.snapshot());
  const looks = new Looks(world);
  const buildings = new BuildingRenderer(world, {} as never, null, looks);
  buildings.raise();
  const again: number[] = [];
  buildings.onRedrawn = (b) => again.push(b.id);
  const look = () => new Map([...world.buildings.values()].map((b) => [b.id, looks.look(b)]));
  let changed = 0;
  for (const id of [...world.buildings.keys()].slice(0, 60)) {
    const was = look();
    sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id } });
    again.length = 0;
    world.applyFrame(sim.collectFrame());
    const others = [...look()].filter(([k, l]) => l !== was.get(k)).map(([k]) => k);
    expect([...again].sort((a, b) => a - b)).toEqual(others.sort((a, b) => a - b));
    changed += others.length;
  }
  expect(changed).toBeGreaterThan(2);
});

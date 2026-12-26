import type { InstancedMesh } from 'three';
import { loadRecipes } from '../scripts/kit/recipes';
import { makeDesign } from '../src/models/kit/design';
import { doorsOf, type Door } from '../src/models/kit/doors';
import { targetOf } from '../src/models/spec';
import { handmade } from '../src/render/assets/handmade';
import { assets } from '../src/render/assets/registry';
import { Looks, STATE_RUBBLE } from '../src/render/buildingLooks';
import { RoadRenderer } from '../src/render/roads';
import { StreetLightRenderer } from '../src/render/streetLights';
import { StreetProps } from '../src/render/streetProps';
import { TreeRenderer } from '../src/render/trees';
import type { CityShapes } from '../src/street/cityPlace';
import { streets } from './streets';

const doorTable: Record<string, Door[]> = {};
let designs: Promise<void> | null = null;
/** Every design of the kit, made as a player's device makes them. */
export const withDesigns = (): Promise<void> =>
  (designs ??= loadRecipes().then((recipes) => {
    for (const r of recipes) doorTable[r.id] = doorsOf(r);
    handmade.set(
      recipes.map((r) => {
        const t = targetOf(r.id)!;
        return makeDesign(r, { kind: t.kind, def: t.def, design: t.design } as Parameters<
          typeof makeDesign
        >[1]);
      }),
    );
  }));

/** A saved city with its traffic (`streets.ts`), and its shapes as the street view has them from the renderer. */
export async function streetTown(file: string, seed = 7) {
  await withDesigns();
  const s = streets(file, seed);
  const { world } = s;
  const looks = new Looks(world);
  const roads = new RoadRenderer(world);
  const lights = new StreetLightRenderer(world, roads);
  lights.update(0);
  const props = new StreetProps(world, roads);
  props.update(10, true);
  const trees = new TreeRenderer(world);
  trees.blocked = (x, z) =>
    roads.onRoad(x, z, 1.5) || !!world.buildingAt(x, z) || world.civicAt(x, z) !== null;
  trees.rebuildAll();
  const city: CityShapes = {
    world,
    building: (b) =>
      b.state === STATE_RUBBLE
        ? assets.rubble(b.w, b.d, b.variant)
        : assets.zoned(b.def, b.w, b.d, looks.look(b)),
    civic: (c) => assets.civic(c.def, c.variant, c.fill, c.modules ?? [], c.stage),
    stood: (kind, id) => {
      const b = kind === 'building' ? world.buildings.get(id) : undefined;
      if (b) return assets.zonedStood(b.def, b.w, b.d, looks.look(b));
      const c = kind === 'civic' ? world.civics.get(id) : undefined;
      return c ? assets.civicStood(c.def, c.variant) : null;
    },
    doors: doorTable,
    road: (key) => roads.shapeOf(key),
    props: (id) => props.shapeOf(id),
    lamps: () => ({ at: lights.places, count: lights.count }),
    trees: () => trees.group.children as InstancedMesh[],
    movers: s.flow.movers,
  };
  return { ...s, streets: s, roads, city };
}
export type StreetTown = Awaited<ReturnType<typeof streetTown>>;

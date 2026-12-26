import { describe, expect, it, vi } from 'vitest';
import { BufferAttribute, Mesh } from 'three';
import { MAP_PRESETS, MAP_SIZE } from '../src/data/world';
import { SCENERY_RES, SCENERY_START, SCENERY_STEP } from '../src/client/drawnGround';
import { LandBeyond } from '../src/client/landBeyond';
import { ClientWorld } from '../src/client/world';
import { TerrainRenderer } from '../src/render/terrain';
import { mapFromGenerator } from '../src/sim/terrain/customMap';
import { TerrainGen } from '../src/sim/terrain/generate';
import { Sim } from '../src/sim/sim';

/**
 * The country round the map is begun while the page waits for the sim (`LandBeyond`): the same land to the last bit,
 * each point worked out once, and nothing of it left to do when the scene is built.
 */
const drawn = (world: ClientWorld): Float32Array[] => {
  const scenery = new TerrainRenderer(world).group.children.find((o) => o.name === 'terrain-scenery') as Mesh;
  return ['position', 'color', 'normal'].map(
    (a) => (scenery.geometry.getAttribute(a) as BufferAttribute).array as Float32Array,
  );
};
/** All of it done, as a page does that waits long enough. */
const begun = async (land: LandBeyond): Promise<LandBeyond> => {
  land.ahead();
  await vi.waitFor(() => expect(land.whole).toBe(true), { timeout: 20_000 });
  return land;
};

describe('the country round the map', () => {
  it.each(MAP_PRESETS.map((p) => p.id))(
    'is the same on %s, begun early or not',
    async (preset) => {
      const snap = Sim.create({ seed: 'far', preset }).snapshot();
      const land = await begun(LandBeyond.of({ seed: 'far', preset }));
      const world = new ClientWorld(snap, land);
      expect(world.beyond).toBe(land);
      const [early, late] = [drawn(world), drawn(new ClientWorld(snap))];
      expect(early).toEqual(late);
      // And it is the generator's.
      for (const k of [0, 77, 5_000, SCENERY_RES * SCENERY_RES - 1]) {
        const x = SCENERY_START + (k % SCENERY_RES) * SCENERY_STEP;
        const z = SCENERY_START + Math.floor(k / SCENERY_RES) * SCENERY_STEP;
        expect(early[0]![k * 3 + 1]).toBe(Math.fround(world.gen.height(x, z)));
      }
    },
    60_000,
  );

  it('is worked out once: a scene that finds it done asks the generator for none of it', async () => {
    const snap = Sim.create({ seed: 'far' }).snapshot();
    const land = await begun(LandBeyond.of({ seed: 'far', preset: 'river' }));
    const height = vi.spyOn(TerrainGen.prototype, 'height');
    // (The map's own edge asks it too, at its finer grid.)
    const beyond = () =>
      height.mock.calls.filter(([x, z]) => x < 0 || z < 0 || x > MAP_SIZE || z > MAP_SIZE).length;
    drawn(new ClientWorld(snap, land));
    const early = beyond();
    expect(early).toBeLessThan(20);
    // One that doesn't, once a point.
    drawn(new ClientWorld(snap));
    const points = SCENERY_RES * SCENERY_RES;
    expect(beyond() - early).toBeGreaterThan(points * 0.9);
    expect(beyond() - early).toBeLessThan(points);
    height.mockRestore();
  });

  it('is left alone where it is another map’s, and follows a player’s own', async () => {
    const snap = Sim.create({ seed: 'far', preset: 'lakes' }).snapshot();
    const other = LandBeyond.of({ seed: 'near', preset: 'lakes' });
    expect(new ClientWorld(snap, other).beyond).not.toBe(other);
    const map = mapFromGenerator('hill', 'highlands', 'Mine', false);
    for (let i = 0; i < map.heights.length; i += 257) map.heights[i]! += 40;
    const own = Sim.create({ seed: 'x' }, map).snapshot();
    const land = LandBeyond.of({ seed: 'hill', preset: 'highlands' }, map);
    const world = new ClientWorld(own, land);
    expect(world.beyond).toBe(land);
    expect(drawn(world)).toEqual(drawn(new ClientWorld(own)));
  });
});

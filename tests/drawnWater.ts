import { PerspectiveCamera, type InstancedMesh } from 'three';
import { ClientWorld } from '../src/client/world';
import { PortRenderer } from '../src/render/ports';
import { WATER_QUALITY, WaterLifeRenderer } from '../src/render/waterLife';
import type { WeatherLook, WeatherUniforms } from '../src/render/weather';
import type { Sim } from '../src/sim/sim';

/** What is drawn on a city's water (ferries, sails, the beach), stepped by hand without a screen. */
export function drawnWater(sim: Sim, at = { x: 1000, z: 1000 }, distance = 600) {
  const world = new ClientWorld(sim.snapshot());
  world.applyFrame(sim.collectFrame());
  const uniforms = new Proxy({}, { get: () => ({ value: 0 }) }) as WeatherUniforms;
  const life = new WaterLifeRenderer(world, uniforms);
  life.quality = WATER_QUALITY.high;
  const ports = new PortRenderer(world);
  const camera = new PerspectiveCamera();
  camera.position.set(at.x, distance * 0.7, at.z + distance * 0.7);
  camera.lookAt(at.x, 0, at.z);
  camera.updateMatrixWorld();
  let tick = sim.tick;
  let time = 0;
  /** A frame at the clock's `tick`, in the city's own weather or another. */
  const draw = (tick: number, weather: Pick<WeatherLook, 'kind' | 'strength'> = world.stats.weather) => {
    ports.update(tick);
    life.ships = ports.sailing;
    life.update({
      time,
      tick,
      camera,
      distance,
      night: 0,
      pxPerMetre: 1,
      look: {
        kind: weather.kind,
        strength: weather.strength,
        season: [0, 1, 0, 0],
        snow: 0,
        wet: 0,
        winter: 0,
      },
      mapOn: false,
    });
  };
  /** The clock on by `dt` ticks and the city with it, then a frame. */
  const step = (dt: number) => {
    tick += dt;
    time += dt / 8;
    while (sim.tick < Math.floor(tick + 1e-9)) {
      sim.advance(1);
      world.applyFrame(sim.collectFrame());
    }
    world.displayTick = tick;
    draw(tick);
  };
  /** Where the things of a kind are drawn (`sail`, `row`, `parasol` …). */
  const where = (...kinds: string[]): { x: number; z: number }[] =>
    life.group.children.flatMap((o) => {
      const m = o as InstancedMesh;
      if (!kinds.includes(m.name.replace('water-', ''))) return [];
      const a = m.instanceMatrix.array;
      return Array.from({ length: m.count }, (_, i) => ({ x: a[i * 16 + 12]!, z: a[i * 16 + 14]! }));
    });
  return { sim, world, life, step, draw, where };
}

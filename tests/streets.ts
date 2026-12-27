import { readFileSync } from 'node:fs';
import type { InstancedMesh } from 'three';
import { decodeSave } from '../src/client/saves';
import { ClientWorld } from '../src/client/world';
import { PedestrianRenderer } from '../src/render/pedestrians';
import { RailVehicleRenderer } from '../src/render/railVehicles';
import { RoadFlow } from '../src/render/roadFlow';
import { TrafficRenderer } from '../src/render/traffic';
import { TransitRenderer } from '../src/render/transit';
import { VehicleLights } from '../src/render/vehicleLights';
import { VehicleRenderer } from '../src/render/vehicles';
import { Sim } from '../src/sim/sim';

/**
 * A saved city, or one a test has grown, with everything that moves in it, wired as the game wires it (render/renderer.ts) but
 * without a screen: `step(dt)` moves the display clock on by `dt` ticks and the sim with it. Which
 * trips the cars take is drawn from a seed, so every run is the same.
 */
export function streets(file: string | URL | Sim, seed = 7) {
  const sim =
    file instanceof Sim
      ? file
      : Sim.fromSave(decodeSave(new Uint8Array(readFileSync(file))) as Parameters<typeof Sim.fromSave>[0]);
  const world = new ClientWorld(sim.snapshot());
  world.applyFrame(sim.collectFrame());
  const h = (seg: number, s: number, x: number, z: number) => world.roadHeight(seg, s, x, z);
  const flow = new RoadFlow(world, h);
  const lights = new VehicleLights();
  const vehicles = new VehicleRenderer(world, flow, lights);
  const traffic = new TrafficRenderer(world, h, flow, lights);
  const people = new PedestrianRenderer(world, h, flow);
  /** Where the camera looks: people are out on foot only near it. Null for none. */
  const view: { cam: { x: number; z: number; distance: number } | null } = { cam: null };
  const transit = new TransitRenderer(world, h, flow, lights);
  const rail = new RailVehicleRenderer(world, h, flow, lights);
  // The barriers swing as render/crossings.ts swings them.
  const down = new Map<number, number>();
  flow.closedCrossings = rail.closed;
  flow.barrierDown = (node) => down.get(node) ?? 0;
  flow.trainEta = rail.eta;
  let t = sim.tick;
  let state = seed;
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let x = Math.imul(state ^ (state >>> 15), 1 | state);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  const step = (dt: number) => {
    const was = Math.random;
    Math.random = random;
    try {
      t += dt;
      while (sim.tick < Math.floor(t + 1e-9)) {
        sim.advance(1);
        world.applyFrame(sim.collectFrame());
      }
      world.displayTick = t;
      lights.begin();
      vehicles.update(t);
      traffic.update(t);
      if (view.cam) people.update(t, view.cam);
      transit.update(t);
      rail.update(t);
      lights.end();
      for (const n of new Set([...down.keys(), ...rail.closed])) {
        const a = down.get(n) ?? 0;
        down.set(n, rail.closed.has(n) ? Math.min(1, a + dt / 12) : Math.max(0, a - dt / 12));
      }
    } finally {
      Math.random = was;
    }
  };
  return {
    sim,
    world,
    flow,
    lights,
    vehicles,
    traffic,
    people,
    view,
    transit,
    rail,
    down,
    step,
    get tick() {
      return t;
    },
    /** The hour of the day, 0 to 24. */
    get hour() {
      return ((t + 420) % 1440) / 60;
    },
  };
}
export type Streets = ReturnType<typeof streets>;

/** What is drawn of a vehicle, as a flat box on the ground. */
export interface Drawn {
  mesh: string;
  x: number;
  y: number;
  z: number;
  /** Which way it faces (level part), and how it is tipped (radians, nose up). */
  hx: number;
  hz: number;
  pitch: number;
  half: number;
  width: number;
}

const SIZE: Record<string, [number, number]> = {
  'traffic-sedan': [2.2, 0.88],
  'traffic-hatch': [1.8, 0.85],
  'traffic-van': [2.4, 0.95],
  'traffic-truck': [4, 1.2],
  buses: [5.5, 1.15],
  'vehicles-garbage': [3.6, 1.15],
  'vehicles-fire': [4, 1.15],
  'vehicles-ambulance': [3, 1.15],
  'vehicles-police': [2.2, 0.9],
  'vehicles-plough': [3.5, 1.15],
  'rail-tramEnd': [4.5, 1.25],
  'rail-tramMid': [4, 1.25],
  'rail-trainEnd': [10, 1.45],
  'rail-trainMid': [10, 1.45],
  'rail-loco': [9, 1.5],
  'rail-wagonA': [7, 1.4],
  'rail-wagonB': [7, 1.4],
};

/** Every vehicle on screen, read back from the instances drawn (those shrinking away left out). */
export function drawn(s: Streets, only?: (mesh: string) => boolean): Drawn[] {
  const out: Drawn[] = [];
  for (const g of [s.vehicles.group, s.traffic.group, s.transit.group, s.rail.group])
    for (const o of g.children) {
      const size = SIZE[o.name];
      if (!size || (only && !only(o.name))) continue;
      const m = o as InstancedMesh;
      const a = m.instanceMatrix.array;
      for (let i = 0; i < m.count; i++) {
        const k = i * 16;
        const scale = Math.hypot(a[k]!, a[k + 1]!, a[k + 2]!);
        if (scale < 0.6) continue;
        const flat = Math.hypot(a[k]!, a[k + 2]!) || 1;
        out.push({
          mesh: o.name,
          x: a[k + 12]!,
          y: a[k + 13]!,
          z: a[k + 14]!,
          hx: a[k]! / flat,
          hz: a[k + 2]! / flat,
          pitch: Math.asin(a[k + 1]! / scale),
          half: size[0],
          width: size[1],
        });
      }
    }
  return out;
}

/** Do two vehicles run into each other (a hand's breadth or two is let go)? */
export function collide(a: Drawn, b: Drawn, slack = 0.3): boolean {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  if (Math.abs(a.y - b.y) > 3 || dx * dx + dz * dz > (a.half + b.half + 3) ** 2) return false;
  for (const [p, q] of [
    [a, b],
    [b, a],
  ] as const)
    for (const [ex, ez, r] of [
      [p.hx, p.hz, p.half],
      [-p.hz, p.hx, p.width],
    ] as const) {
      const reach = Math.abs(q.hx * ex + q.hz * ez) * q.half + Math.abs(-q.hz * ex + q.hx * ez) * q.width;
      if (Math.abs(dx * ex + dz * ez) > r + reach - slack) return false;
    }
  return true;
}

/** Every pair of vehicles run into each other now, as "mesh mesh". */
export function collisions(all: Drawn[]): string[] {
  const out: string[] = [];
  const near = new Map<string, Drawn[]>();
  const cell = (x: number, z: number) => `${Math.floor(x / 24)},${Math.floor(z / 24)}`;
  for (const d of all) {
    for (let i = -1; i <= 1; i++)
      for (let k = -1; k <= 1; k++)
        for (const o of near.get(cell(d.x + i * 24, d.z + k * 24)) ?? [])
          // (A tram's or a train's own cars are joined to each other.)
          if (!(o.mesh.startsWith('rail') && d.mesh.startsWith('rail')) && collide(o, d))
            out.push(`${o.mesh} ${d.mesh}`);
    const c = cell(d.x, d.z);
    near.set(c, [...(near.get(c) ?? []), d]);
  }
  return out;
}

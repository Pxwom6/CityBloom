import { PerspectiveCamera, type InstancedMesh, type Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { ANIMALS, ANIMAL } from '../src/data/zoo';
import type { ClientWorld } from '../src/client/world';
import { Calm } from '../src/render/calm';
import type { LifeFrame } from '../src/render/life';
import { PENS, Way, circuitWay } from '../src/render/zooPens';
import { ZOO_QUALITY, ZooEffects } from '../src/render/zoo';
import type { Sim } from '../src/sim/sim';
import { hourOfDay } from '../src/sim/time';
import { buildTown, newSim } from './helpers';
import { worldOf } from './drawn';
import { layZoo } from './zooTown';

/** What the zoo looks like, without a screen (docs/plans/zoo.md): who is about, who is asleep, and what it costs. */

const zoo = (() => {
  const sim = newSim({ seed: 'zoo', disasters: false });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
  buildTown(sim, { length: 420, streets: 2 });
  const { gate } = layZoo(sim);
  for (let k = 0; k < 24 * 60 && !sim.state.zoo?.guests; k++) sim.step();
  return { sim, gate: sim.state.civics.get(gate)! };
})();
const heads = ANIMALS.reduce((n, a) => n + ANIMAL.get(a)!.many, 0);

/** The show from a camera this far from the zoo, and a clock to move. */
function look(sim: Sim, distance: number, o: { rest?: boolean; quality?: keyof typeof ZOO_QUALITY } = {}) {
  const world: ClientWorld = worldOf(sim);
  const show = new ZooEffects(world, new Calm(() => !!o.rest));
  show.quality = ZOO_QUALITY[o.quality ?? 'high'];
  const camera = new PerspectiveCamera(50, 1.6, 1, 20_000);
  const mid = [...world.civics.values()].filter((c) => c.def.startsWith('zoo'));
  const at = {
    x: mid.reduce((n, c) => n + c.x / mid.length, 0),
    z: mid.reduce((n, c) => n + c.z / mid.length, 0),
  };
  camera.position.set(at.x + distance * 0.5, zoo.gate.y + distance * 0.75, at.z + distance * 0.45);
  camera.lookAt(at.x, zoo.gate.y, at.z);
  camera.updateMatrixWorld();
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  let time = 10;
  let tick = sim.state.tick;
  const frame = (dTick = 0.5) => {
    time += 1 / 16;
    tick += dTick;
    show.update({ time, tick, camera, distance, night: 0, pxPerMetre: 900 } as LifeFrame);
  };
  /** On to this hour, then some frames of it. */
  const hour = (h: number, frames = 4) => {
    frame(((((h - hourOfDay(tick)) % 24) + 24) % 24) * 60);
    for (let k = 0; k < frames; k++) frame();
  };
  return { world, show, frame, hour, s: show.stats };
}
const matrices = (o: Object3D): number[] => {
  const out: number[] = [];
  o.traverse((m) => {
    const i = m as InstancedMesh;
    if (i.isInstancedMesh && /zoo-herd|herd/.test(`${i.name}${i.parent?.name ?? ''}`))
      out.push(...i.instanceMatrix.array.slice(0, i.count * 16));
  });
  return out;
};

describe('the zoo by day and by night', () => {
  it('everybody on the cards is there at noon, awake, and people have come to see them', () => {
    const v = look(zoo.sim, 170);
    v.hour(12, 20);
    expect(v.s).toMatchObject({ pens: 12, animals: heads });
    // (The koala is allowed.)
    expect(v.s.asleep).toBeLessThan(heads / 3);
    expect(v.s.people).toBeGreaterThan(20);
  });

  it('at night they have all gone to bed and the visitors home', () => {
    const v = look(zoo.sim, 170);
    v.hour(12, 4);
    // Eight in the evening till midnight, half a minute at the game's own pace: those on their way round get to their
    // next stop first.
    v.hour(20, 16 * 30);
    expect(v.s.people).toBe(0);
    expect(v.s.asleep).toBe(heads);
    // Opened at night they are asleep from the first.
    const late = look(zoo.sim, 170);
    late.hour(23, 2);
    expect(late.s.asleep).toBe(heads);
    // And up again in the morning.
    v.hour(9, 16 * 8);
    expect(v.s.asleep).toBeLessThan(heads / 3);
  });

  it('nobody jumps from one place to another', () => {
    const v = look(zoo.sim, 120);
    v.hour(11, 2);
    let last = matrices(v.show.group);
    expect(last.length).toBe(heads * 16);
    for (let k = 0; k < 600; k++) {
      v.frame();
      const now = matrices(v.show.group);
      for (let i = 0; i < now.length; i += 16) {
        const d = Math.hypot(
          now[i + 12]! - last[i + 12]!,
          now[i + 13]! - last[i + 13]!,
          now[i + 14]! - last[i + 14]!,
        );
        expect(d, `frame ${k}, animal ${i / 16}`).toBeLessThan(0.7);
      }
      last = now;
    }
  });

  it('stands still for whoever asked for less movement, and while the clock does', () => {
    const calm = look(zoo.sim, 120, { rest: true });
    calm.hour(11, 3);
    const a = matrices(calm.show.group);
    for (let k = 0; k < 30; k++) calm.frame();
    expect(matrices(calm.show.group)).toEqual(a);
    const paused = look(zoo.sim, 120);
    paused.hour(11, 3);
    const b = matrices(paused.show.group);
    for (let k = 0; k < 30; k++) paused.frame(0);
    expect(matrices(paused.show.group)).toEqual(b);
  });
});

describe('what it costs', () => {
  it('a call for each kind close up, fewer triangles from afar and on a phone, and nothing out of sight', () => {
    const near = look(zoo.sim, 120);
    near.hour(12);
    expect(near.s.draws).toBeLessThanOrEqual(ANIMALS.length * 2);
    expect(near.s.triangles).toBeLessThan(70_000);
    const phone = look(zoo.sim, 170, { quality: 'phone' });
    phone.hour(12);
    expect(phone.s.animals).toBe(heads);
    expect(phone.s.triangles).toBeLessThan(near.s.triangles * 0.8);
    expect(phone.s.people).toBeLessThanOrEqual(ZOO_QUALITY.phone.people);
    const far = look(zoo.sim, 3_000);
    far.hour(12);
    expect(far.s).toMatchObject({ pens: 0, animals: 0, people: 0, triangles: 0 });
  });

  it('is cleared away when the zoo is, and its animals stay in while it is mended', () => {
    const v = look(zoo.sim, 170);
    v.hour(12);
    const change = (ids: number[], edit: (id: number) => void) => {
      for (const id of ids) edit(id);
      (
        v.world as unknown as { civicListeners: ((a: number[], b: number[]) => void)[] }
      ).civicListeners.forEach((l) => l(ids, ids));
      v.frame();
    };
    const pens = [...v.world.civics.values()].filter((c) => c.def.startsWith('zoo_'));
    change([pens[0]!.id], (id) => v.world.civics.set(id, { ...v.world.civics.get(id)!, damage: 500 }));
    expect(v.s.pens).toBe(11);
    change(
      pens.map((p) => p.id),
      (id) => v.world.civics.delete(id),
    );
    expect(v.s).toMatchObject({ pens: 0, animals: 0, people: 0 });
  });
});

describe('a way round', () => {
  it('goes through its points, and is as long as it is', () => {
    for (const a of ANIMALS)
      for (const r of PENS[a].rounds) {
        const way = new Way(r.way);
        const out = { x: 0, y: 0, z: 0, yaw: 0, rise: 0 };
        r.way.forEach((p, i) => {
          way.place(way.marks[i]!, out);
          expect(Math.hypot(out.x - p[0], out.z - p[2]), a).toBeLessThan(0.01);
        });
        // Its stops are far enough apart for a walk between them.
        expect(way.length * (r.leg ?? 0.25)).toBeGreaterThan(3);
      }
  });

  it('the penguins’ is up, down, through the water and back', () => {
    const { legs, round } = circuitWay(PENS.penguin.circuit!.way);
    expect(new Set(legs.map((l) => l.gait))).toEqual(new Set(['climb', 'waddle', 'slide', 'swim']));
    expect(legs[0]!.from).toBe(0);
    for (let i = 1; i < legs.length; i++) expect(legs[i]!.from).toBeCloseTo(legs[i - 1]!.to, 6);
    expect(round).toBeCloseTo(legs.at(-1)!.to, 6);
    expect(round).toBeGreaterThan(30);
  });
});

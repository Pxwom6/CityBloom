import { PerspectiveCamera, Vector3, type InstancedMesh, type Mesh } from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { ClientWorld } from '../src/client/world';
import { HIGH_STEPS } from '../src/data/highStreet';
import { STEP_WORDS } from '../src/data/highWords';
import type { Quality } from '../src/client/settings';
import type { Calm } from '../src/render/calm';
import { closeBy, endCloseBy, nextCloseBy } from '../src/render/crowd';
import type { CameraPose } from '../src/render/camera';
import { alongRope } from '../src/render/festivalPlan';
import { atTheClock, atTheDog } from '../src/render/high/look';
import { bustle, HighEffects, NOON } from '../src/render/high/show';
import { aroundIt, BASIN, piecesOf, planHigh, streetSeed, type HighPlan } from '../src/render/high/plan';
import type { LifeFrame } from '../src/render/life';
import type { Mover, RoadFlow } from '../src/render/roadFlow';
import type { Sim } from '../src/sim/sim';
import { avenue, highTown } from './highTown';

/**
 * What stands on the High Street (docs/plans/high-street.md): every step adds to it, an engine has a clear way through,
 * and what gets out of its way comes back.
 */

let sim: Sim;
/** The street after each step. */
const worlds: ClientWorld[] = [];
beforeAll(() => {
  sim = highTown();
  sim.testMode = true;
  sim.state.options.sandbox = true;
  for (let step = 1; step <= HIGH_STEPS; step++) {
    const r = sim.dispatch({ type: 'highStreet', step, ...(step === 1 ? { seg: avenue(sim)[1]! } : {}) });
    if (!r.ok) throw new Error(r.reason);
    worlds[step] = new ClientWorld(sim.snapshot());
  }
}, 120_000);

/** Where the junctions end, near enough: it is drawn between them. */
const trimsOf = (w: ClientWorld) =>
  new Map([...w.netState.segments.keys()].map((id) => [id, [9, 9] as [number, number]]));
const planOf = (step: number): HighPlan => {
  const w = worlds[step]!;
  return planHigh(w, piecesOf(w, trimsOf(w)), step);
};
/** How far off the middle of its piece something stands, and how far along. */
const on = (plan: HighPlan, o: { x: number; z: number }) =>
  plan.pieces
    .map((p) => ({ ...p.curve.project(o), half: p.half, from: p.from, to: p.to }))
    .reduce((a, b) => (b.d < a.d ? b : a));

describe('what stands on the High Street', () => {
  it('has words for every step', () => {
    expect(STEP_WORDS).toHaveLength(HIGH_STEPS);
    for (const w of STEP_WORDS) expect(w.done('Elm Street')).toContain('Elm Street');
  });

  it('is there from one step to the next: nothing that was paid for goes away', () => {
    const at = (o: { x: number; z: number }) => `${o.x.toFixed(2)},${o.z.toFixed(2)}`;
    for (let step = 1; step < HIGH_STEPS; step++) {
      const [was, now] = [planOf(step), planOf(step + 1)];
      for (const what of ['poles', 'benches', 'bollards', 'stalls'] as const) {
        const there = new Set(now[what].map(at));
        // (But for whatever stood where the dog sits now, or the clock's legs do.)
        const gone = was[what].filter((o) => !there.has(at(o)));
        expect(gone.length, `${what} after step ${step + 1}`).toBeLessThanOrEqual(what === 'stalls' ? 4 : 0);
      }
    }
    expect(planOf(1).tables).toHaveLength(0);
    expect(planOf(1).poles.length).toBeGreaterThan(3);
    expect(planOf(2).fountain).not.toBeNull();
    expect(planOf(2).tables.length).toBeGreaterThan(3);
    expect(planOf(3).stalls.length).toBeGreaterThan(3);
    expect(planOf(3).busker).toBeNull();
    expect(planOf(4).busker).not.toBeNull();
    expect(planOf(5).clock).not.toBeNull();
  });

  it('leaves an engine its way through', () => {
    const plan = planOf(HIGH_STEPS);
    // (It keeps so near the middle that its side is no further out than this.)
    for (const o of [...plan.stalls, ...plan.tubs, ...plan.benches, ...plan.poles]) {
      const at = on(plan, o);
      expect(at.d).toBeGreaterThan(at.half - 1.8 + 0.9);
    }
    for (const t of plan.tables) {
      const { d, half } = on(plan, t);
      expect(d).toBeGreaterThan(half - 1);
      // Hopped aside, its parasol too is out of the way.
      expect(d + 0.75 - 1.18).toBeGreaterThan(half - 1.8);
    }
    for (const r of plan.ring) {
      const { d, half } = on(plan, r.aside);
      expect(d).toBeGreaterThan(half - 1.2);
    }
  });

  it('has its bollards so close that no car gets by, across both ways in', () => {
    const plan = planOf(2);
    expect(plan.bollards.length).toBeGreaterThan(3);
    const ends = new Map<string, number[]>();
    for (const b of plan.bollards) {
      const key = `${b.piece}:${b.s.toFixed(1)}`;
      const p = plan.pieces[b.piece]!;
      const c = p.curve.pointAt(b.s);
      const t = p.curve.tangentAt(b.s);
      ends.set(key, [...(ends.get(key) ?? []), (b.x - c.x) * -t.z + (b.z - c.z) * t.x]);
    }
    expect(ends.size).toBe(plan.pieces.reduce((n, p) => n + Number(p.mouths[0]) + Number(p.mouths[1]), 0));
    for (const row of ends.values()) {
      const v = [-plan.pieces[0]!.half, ...row.sort((a, b) => a - b), plan.pieces[0]!.half];
      for (let i = 1; i < v.length; i++) expect(v[i]! - v[i - 1]!).toBeLessThan(1.75);
    }
  });

  it('nothing on one side of the street stands in anything else', () => {
    const plan = planOf(HIGH_STEPS);
    const all = [
      ...plan.tables.map((o) => ({ ...o, r: 1.2 })),
      ...plan.stalls.map((o) => ({ ...o, r: 1.5 })),
    ];
    for (const [i, a] of all.entries())
      for (const b of all.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r - 0.2);
    for (const o of all) {
      const near = (p: { x: number; z: number } | null, r: number) =>
        !p || Math.hypot(p.x - o.x, p.z - o.z) > r + o.r - 0.7;
      expect(near(plan.busker, 0.6)).toBe(true);
      expect(near(plan.fountain, BASIN)).toBe(true);
    }
  });

  it('whoever walks up the middle goes round the fountain', () => {
    expect(aroundIt(0.5, 0, 2)).toBe(2);
    expect(aroundIt(-0.5, 0, 2)).toBe(-2);
    expect(aroundIt(3, 0, 2)).toBe(3);
    expect(aroundIt(0.5, 5, 2)).toBe(0.5);
    expect(aroundIt(0, 1.9, 2)).toBeLessThan(0.7);
  });

  it('a street made wider keeps what is in its clock', () => {
    expect(streetSeed('Hornbeam Street')).toBe(streetSeed('Hornbeam Avenue'));
    expect(streetSeed('Hornbeam Street')).not.toBe(streetSeed('Willow Street'));
  });

  it('is lively by day and quiet at night', () => {
    expect(bustle(13)).toBe(1);
    expect(bustle(4)).toBe(0);
    expect(bustle(23.9)).toBeLessThan(0.2);
  });
});

describe('the High Street as it is drawn', () => {
  const flow = { movers: [] as Mover[], strangers: [] };
  const show = (step: number, quality: Quality = 'high') => {
    const world = worlds[step]!;
    const fx = new HighEffects(
      world,
      {
        trims: trimsOf(world),
        flow: () => flow as unknown as RoadFlow,
        calm: { rest: false, moving: true } as Calm,
      },
      quality,
    );
    const mid = planOf(step).fountain ?? planOf(step).poles[0]!;
    const camera = new PerspectiveCamera(50, 1, 0.5, 5000);
    camera.position.set(mid.x, 100, mid.z + 100);
    camera.lookAt(mid.x, 0, mid.z);
    camera.updateMatrixWorld();
    let time = 0;
    const frame = (seconds: number, hour = 12.5, night = 0) => {
      for (let t = 0; t < seconds; t += 0.05) {
        time += 0.05;
        fx.update({
          ...{ time, camera, distance: 140, night, pxPerMetre: 900, mapOn: false },
          // (Seven in the morning is tick 0.)
          tick: ((hour - 7 + 24) % 24) * 60 + time,
          look: { season: [1, 0, 0, 0], kind: 'clear', strength: 0, snow: 0, wet: 0, winter: 0 },
        } as LifeFrame);
      }
    };
    return { fx, frame, world, camera, mid };
  };
  /** How many of them are drawn by themselves. */
  const count = (fx: HighEffects, name: string) => {
    const mesh = fx.group.getObjectByName(name) as InstancedMesh;
    return mesh.visible ? mesh.count : 0;
  };

  it('shows as much as is paid for', () => {
    for (let step = 1; step <= HIGH_STEPS; step++) {
      const { fx, frame } = show(step);
      frame(0.2);
      expect(fx.step).toBe(step);
      expect(fx.shut).toBe(step >= 2);
      const names = ['high-strings', 'high-tables', 'high-fountain', 'high-dog', 'high-clock'];
      expect(names.map((n) => !!fx.group.getObjectByName(n))).toEqual([
        true,
        step >= 2,
        step >= 2,
        step >= 4,
        step >= 5,
      ]);
      expect(fx.stats.people > 0).toBe(step >= 2);
      expect(fx.listeners > 0).toBe(step >= 4);
    }
  });

  it('a step that has just been paid for comes up out of the street, one thing after another, and then stands', () => {
    for (let step = 1; step <= HIGH_STEPS; step++) {
      const { fx, frame, camera } = show(step);
      const notes: number[] = [];
      const up = vi.fn();
      Object.assign(fx, { pays: { step, eye: null }, onPop: (n: number) => notes.push(n), onUp: up });
      frame(0.1);
      const plan = fx.plan!;
      const news = [plan.poles, plan.tables, plan.stalls, [plan.busker!], [plan.clock!]][step - 1]!;
      const far = (o: { x: number; z: number }) =>
        Math.hypot(o.x - camera.position.x, o.z - camera.position.z);
      const [first, last] = [...news]
        .sort((a, b) => far(a) - far(b))
        .filter((_, i, l) => !i || i === l.length - 1);
      // Nothing of it is to be seen yet, and all of it is laid out: marked for the shader that keeps it under.
      expect(fx.rise.step).toBe(step);
      expect(news.every((o) => fx.rise.hides(o))).toBe(true);
      expect(fx.rise.under(first!)).toBeGreaterThan(5);
      const marks = (fx.group.getObjectByName('high-strings') as Mesh).geometry.getAttribute('aNew');
      expect([...marks.array].some((v) => v === 1)).toBe(true);
      expect([...marks.array].every((v) => v === 1)).toBe(step === 1);
      if (step === 2) expect(fx.fountainUp).toBe(false);
      if (step === 4)
        expect(fx.group.getObjectByName('high-dog')!.position.y).toBeLessThan(plan.busker!.y - 5);
      if (step === 5)
        expect(fx.group.getObjectByName('high-clock')!.position.y).toBeLessThan(plan.clock!.y - 15);
      // The near end is there before the far one.
      if (last && far(last) - far(first!) > 40) {
        while (fx.rise.hides(first!)) frame(0.05);
        expect(fx.rise.hides(last)).toBe(true);
      }
      expect(up).not.toHaveBeenCalled();
      frame(4);
      expect(up.mock.calls).toEqual([[step]]);
      expect(notes).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      expect(fx.rise.step).toBe(0);
      expect(news.map((o) => fx.rise.under(o))).toEqual(news.map(() => 0));
      if (step >= 2) expect(fx.fountainUp).toBe(true);
      if (step === 5) expect(fx.group.getObjectByName('high-clock')!.position.y).toBe(plan.clock!.y);
    }
  });

  it('people come to look at what is new, at whatever hour, and go home again', () => {
    const { fx, frame } = show(4);
    frame(0.2, 3, 1);
    const asleep = fx.stats.people;
    const paid = show(4);
    Object.assign(paid.fx, { pays: { step: 4, eye: null } });
    paid.frame(5, 3, 1);
    expect(paid.fx.stats.people).toBeGreaterThan(asleep + 20);
    expect(paid.fx.listeners).toBeGreaterThan(5);
    expect(paid.fx.group.getObjectByName('high-dog')!.visible).toBe(true);
    paid.frame(70, 3, 1);
    expect(paid.fx.stats.people).toBe(asleep);
  });

  it('the dog and the clock are looked at from near by: no flags before the one, and the face of the other in the middle', () => {
    const plan = planOf(HIGH_STEPS);
    const world = worlds[HIGH_STEPS]!;
    const dog = { x: plan.busker!.x, y: plan.busker!.y + 0.8, z: plan.busker!.z };
    /** From where the camera stands, seen from what is in the middle of its picture. */
    const back = (v: CameraPose) => {
      const p = 0.33 + v.tilt;
      return new Vector3(Math.sin(v.yaw) * Math.cos(p), Math.sin(p), Math.cos(v.yaw) * Math.cos(p));
    };
    for (let k = 0; k < 8; k++) {
      const v = atTheDog(world, plan, k * 0.8)!;
      expect(v).toMatchObject({ x: dog.x, z: dog.z });
      expect(v.distance).toBeLessThan(25);
      const to = back(v);
      const before = plan.ropes
        .flatMap((r) => alongRope(r, 0.5))
        .map((p) => new Vector3(p.x - dog.x, p.y - dog.y, p.z - dog.z))
        .filter((p) => p.dot(to) > 0 && p.dot(to) < v.distance)
        .filter((p) => p.addScaledVector(to, -p.dot(to)).length() < 1);
      expect(before).toEqual([]);

      const c = plan.clock!;
      const main = plan.pieces[c.piece]!;
      const w = atTheClock(world, plan, main.curve.tangentAt(c.s), k * 0.8)!;
      // (Along the middle of the picture, over the clock's own place: how high is that?)
      const [u, off] = [back(w), Math.hypot(w.x - c.x, w.z - c.z)];
      const high = (off / Math.hypot(u.x, u.z)) * u.y;
      expect(high).toBeGreaterThan(7);
      expect(high).toBeLessThan(12);
      expect(Math.hypot(w.x + u.x * off - c.x, w.z + u.z * off - c.z)).toBeLessThan(3);
    }
    expect(atTheDog(world, planOf(3), 0)).toBeNull();
    expect(atTheClock(world, planOf(4), { x: 1, z: 0 }, 0)).toBeNull();
  });

  it('comes up before nobody who only opens the city, and is there at once where no movement is wanted', () => {
    const { fx, frame } = show(3);
    frame(0.1);
    expect(fx.rise.step).toBe(0);
    expect((fx.group.getObjectByName('high-strings') as Mesh).geometry.getAttribute('aNew')).toBeUndefined();
    const calm = show(3);
    const up = vi.fn();
    Object.assign(calm.fx, { pays: { step: 3, eye: null }, onUp: up });
    (calm.fx as unknown as { parts: { calm: { rest: boolean } } }).parts.calm.rest = true;
    calm.frame(0.1);
    expect(calm.fx.rise.step).toBe(0);
    expect(up.mock.calls).toEqual([[3]]);
  });

  it('its lamp posts never fade before the camera, as its awnings do', () => {
    const { fx, frame } = show(3);
    frame(0.1);
    const g = (fx.group.getObjectByName('high-strings') as Mesh).geometry;
    const [at, whole] = [g.getAttribute('position'), g.getAttribute('aWhole')];
    const near = (list: readonly { x: number; z: number }[], i: number, r: number) =>
      list.some((o) => Math.hypot(o.x - at.getX(i), o.z - at.getZ(i)) < r);
    let [posts, cloth] = [0, 0];
    for (let i = 0; i < at.count; i++) {
      if (whole.getX(i)) {
        expect(near(fx.plan!.poles, i, 1.6)).toBe(true);
        posts++;
      } else if (near(fx.plan!.stalls, i, 1.2)) cloth++;
    }
    expect(posts).toBeGreaterThan(100);
    expect(cloth).toBeGreaterThan(100);
  });

  it('from high up it is a bright ribbon under balloons, and from near by neither', () => {
    const { fx, world, camera, mid } = show(HIGH_STEPS);
    const look = (distance: number, mapOn = false) => {
      camera.position.set(mid.x, distance * 0.7, mid.z + distance * 0.7);
      camera.lookAt(mid.x, 0, mid.z);
      camera.updateMatrixWorld();
      fx.update({
        ...{ time: 1, camera, distance, night: 0, pxPerMetre: 900, mapOn, tick: 300 },
        look: { season: [1, 0, 0, 0], kind: 'clear', strength: 0, snow: 0, wet: 0, winter: 0 },
      } as LifeFrame);
      const seen = (name: string) => fx.group.getObjectByName(name)!;
      return [seen('far-off').parent!.visible, seen('high-carpet').visible];
    };
    expect(look(100)).toEqual([false, false]);
    expect(look(547)).toEqual([true, true]);
    // (Where a map is on, its streets have colours of their own.)
    expect(look(547, true)).toEqual([true, false]);
    // It lies on the paving, and over none of the pavement.
    const at = (fx.group.getObjectByName('high-carpet') as Mesh).geometry.getAttribute('position');
    const plan = fx.plan!;
    for (let i = 0; i < at.count; i++) {
      const { d, half } = on(plan, { x: at.getX(i), z: at.getZ(i) });
      expect(d).toBeLessThan(half);
      const s = Math.min(...plan.pieces.map((p) => Math.abs(at.getY(i) - world.roadHeight(p.seg, p.curve.project({ x: at.getX(i), z: at.getZ(i) }).s, at.getX(i), at.getZ(i))))); // prettier-ignore
      expect(s).toBeLessThan(0.6);
    }
  });

  it('makes way for an engine, and is itself again when it has gone by', () => {
    const { fx, frame, world } = show(HIGH_STEPS);
    frame(0.3);
    const plan = fx.plan!;
    const { fountain } = plan;
    const seg = plan.pieces[0]!.seg;
    const long = world.net.curve(seg).length;
    // (Whatever is where it belongs is drawn with all that stands still.)
    const moving = () => ['high-tables', 'high-bollards'].map((n) => count(fx, n));
    expect(moving()).toEqual([0, 0]);
    const still = fx.stats.triangles;
    flow.movers.push({
      ...{ gone: false, kind: 'fire', leg: 0, t: fountain!.s, x: fountain!.x, z: fountain!.z },
      legs: [{ seg, s0: 0, s1: long }],
    } as unknown as Mover);
    frame(1.2);
    expect(fx.sunk).toBe(1);
    expect(fx.fountainUp).toBe(false);
    const near = plan.tables.findIndex((t) => t.piece === 0 && Math.abs(t.s - fountain!.s) < 6);
    expect(fx.hop(near)).toBe(1);
    expect(count(fx, 'high-tables')).toBe(plan.tables.filter((_, i) => fx.hop(i) > 0).length);
    expect(fx.stats.triangles).toBeLessThan(still);
    // (Not the ones at the far end, nor a street's bollards nobody drives at.)
    const far = plan.tables.findIndex((t) => t.piece !== 0 || Math.abs(t.s - fountain!.s) > 14);
    if (far >= 0) expect(fx.hop(far)).toBe(0);
    flow.movers.length = 0;
    frame(2);
    expect(fx.sunk).toBe(0);
    expect(moving()).toEqual([0, 0]);
    expect(plan.tables.some((_, i) => fx.hop(i) > 0)).toBe(false);
    expect(plan.bollards.every((_, i) => fx.bollardUp(i))).toBe(true);
    expect(fx.stats.triangles).toBe(still);
  });

  it('is a few thousand triangles from a rooftop, on a phone, and more only where one stands', () => {
    const { fx, frame, camera, mid } = show(HIGH_STEPS, 'phone');
    frame(0.2);
    const long = fx.plan!.pieces.reduce((n, p) => n + p.to - p.from, 0);
    const far = fx.stats.triangles;
    expect(far / long).toBeLessThan(35);
    camera.position.set(mid.x + 2, mid.y + 2, mid.z + 2);
    frame(0.1);
    const near = fx.stats.triangles;
    expect(near).toBeGreaterThan(far);
    expect(near - far).toBeLessThan(6500);
    // One draw for whatever stands still; and nothing is on the move, so nothing more for the tables and the bollards.
    for (const n of ['high-tables', 'high-bollards'])
      expect(fx.group.getObjectByName(n)!.visible).toBe(false);
  });

  it('on a phone too somebody sits, somebody sells, somebody listens and somebody strolls', () => {
    const { fx, frame } = show(HIGH_STEPS, 'phone');
    frame(0.2);
    expect(fx.sitting.size).toBeGreaterThan(4);
    // Every third table is free, both its chairs, however busy the day.
    for (const n of fx.sitting) expect((n >> 1) % 3).not.toBe(1);
    expect(fx.listeners).toBeGreaterThan(6);
    expect(fx.stats.people).toBeGreaterThan(45);
    expect(fx.stats.people).toBeLessThanOrEqual(54);
  });

  it('whoever is near enough to the player to have a face is handed over, sitting where they sat', () => {
    const { fx, frame } = show(HIGH_STEPS, 'phone');
    frame(0.2);
    try {
      const { busker, tables } = fx.plan!;
      // (One frame at a time: it is the street that takes them over after each.)
      nextCloseBy(busker!.x, busker!.z, true);
      frame(0.05);
      const by = closeBy.list.map((p) => Math.hypot(p.x - busker!.x, p.z - busker!.z));
      expect(by.length).toBeGreaterThan(8);
      // (Whoever strolls has one from further off already.)
      expect(closeBy.list.filter((p) => p.id % 10_000 >= 1000).length).toBeGreaterThan(8);
      expect(new Set(closeBy.list.map((p) => p.id)).size).toBe(closeBy.list.length);
      const t = tables.find((_, i) => fx.sitting.has(i * 2))!;
      nextCloseBy(t.x, t.z, true);
      frame(0.05);
      const sit = closeBy.list.filter((p) => p.sits);
      expect(sit.length).toBeGreaterThan(0);
      expect(sit.length).toBeLessThanOrEqual(fx.sitting.size);
      // Their hips are on the chair.
      for (const p of sit) expect(p.y + 0.74 * p.size).toBeCloseTo(t.y + 0.48, 1);
    } finally {
      endCloseBy();
    }
  });

  it('at noon something comes out of the clock', () => {
    const { fx, frame } = show(HIGH_STEPS);
    frame(0.1, 10);
    expect(fx.noon((10 - 7) * 60)).toBeNull();
    expect(fx.noon((NOON.from - 7 + 0.5) * 60)).toBeGreaterThan(0);
    expect(fx.noon((NOON.from - 7 + NOON.lasts + 0.1) * 60)).toBeNull();
  });
});

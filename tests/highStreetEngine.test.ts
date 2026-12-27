import { PerspectiveCamera } from 'three';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/client/saves';
import { HIGH_STEPS } from '../src/data/highStreet';
import type { Calm } from '../src/render/calm';
import { closeBy, endCloseBy, nextCloseBy } from '../src/render/crowd';
import { BASIN } from '../src/render/high/plan';
import { HighEffects } from '../src/render/high/show';
import type { LifeFrame } from '../src/render/life';
import { Sim } from '../src/sim/sim';
import { route } from '../src/sim/systems/vehicles';
import { hourOfDay, SPEED_TICKS_PER_SECOND, TICKS_PER_HOUR } from '../src/sim/time';
import { accessOf, BState } from '../src/sim/world/buildings';
import { avenue, highTown } from './highTown';
import { drawn, streets, type Drawn } from './streets';

/**
 * A fire on the High Street (docs/plans/high-street.md): no car drives there, but an engine does, right down it, and
 * whatever stands in its way is out of it by the time it comes: bollards, tables, the fountain, and everybody on foot.
 */

/** The town with its avenue for a High Street, and with a street half as wide; and with the end of either, which leads nowhere. */
const KINDS = ['avenue', 'street', 'dead end', 'narrow dead end'] as const;
type Kind = (typeof KINDS)[number];
const files = {} as Record<Kind, Uint8Array>;
function town(kind: Kind): Uint8Array {
  const road = kind === 'avenue' || kind === 'dead end' ? 'avenue' : 'street';
  const sim = highTown();
  sim.testMode = true;
  sim.state.options.sandbox = true;
  const pieces = avenue(sim);
  if (road !== 'avenue')
    for (const seg of pieces.slice(1)) {
      const r = sim.dispatch({ type: 'upgradeRoad', seg, road });
      if (!r.ok) throw new Error(r.reason);
    }
  for (let step = 1; step <= HIGH_STEPS; step++) {
    const r = sim.dispatch({
      type: 'highStreet',
      step,
      ...(step === 1 ? { seg: (kind.endsWith('dead end') ? pieces.at(-1) : pieces[1])! } : {}),
    });
    if (!r.ok) throw new Error(r.reason);
  }
  // Noon, when there are most people about.
  while (Math.floor(hourOfDay(sim.tick)) !== 12) sim.advance(TICKS_PER_HOUR / 4);
  return encodeSave(sim.save());
}
beforeAll(() => {
  for (const kind of KINDS) files[kind] = town(kind);
}, 120_000);
afterEach(endCloseBy);

/** How far something is from under an engine (m): below nought it is run over. */
const clearOf = (e: Drawn, o: { x: number; z: number }): number => {
  const [dx, dz] = [o.x - e.x, o.z - e.z];
  return Math.max(Math.abs(dx * e.hx + dz * e.hz) - e.half, Math.abs(-dx * e.hz + dz * e.hx) - e.width);
};

/** A house in this piece of the street burns: what everybody who looks on sees, frame by frame. */
function burn(kind: Kind, speed: 1 | 3, piece: number) {
  const sim = Sim.fromSave(decodeSave(files[kind]));
  sim.testMode = true;
  const closed = sim.graph().high!.shut;
  // The house on it for which it has to come furthest down the street.
  const home = [...sim.state.civics.values()].find((c) => c.def === 'firestation')!;
  const down = (door: { seg: number; s: number }) =>
    (route(sim, home.access!, door, 'fire') ?? [])
      .filter((l) => closed.has(l.seg))
      .reduce((n, l) => n + Math.abs(l.s1 - l.s0), 0);
  const house = [...sim.state.buildings.values()]
    .filter(
      (b) => b.state === BState.Active && accessOf(sim, b)?.seg === [...closed].sort((a, b) => a - b)[piece],
    )
    .map((b) => ({ b, far: down(accessOf(sim, b)!) }))
    .sort((a, b) => b.far - a.far)[0]!;
  const s = streets(sim);
  const { world, flow } = s;
  // (As the page does it: `renderer.ts`.)
  flow.closeStreets(world.closedToCars(), world.closedToCars());
  const fx = new HighEffects(
    world,
    {
      trims: new Map([...world.netState.segments.keys()].map((id) => [id, [9, 9] as [number, number]])),
      flow: () => flow,
      calm: { rest: false, moving: true } as Calm,
    },
    'high',
  );
  const camera = new PerspectiveCamera(50, 1, 0.5, 5000);
  let time = 0;
  const seen = { frames: 0, along: 0, hopped: new Set<number>(), sank: 0, stood: 0, people: 0 };
  /** What it ran into, and where: along the piece, and off its middle (m). */
  const hit = new Map<string, string>();
  let last: Drawn | null = null;
  const frame = (seconds = 0.05) => {
    s.step(seconds * SPEED_TICKS_PER_SECOND[speed]);
    time += seconds;
    // Whoever is about is handed over by the crowd, as to a player who runs along with it.
    const eye = last ?? fx.plan?.fountain ?? { x: 0, z: 0 };
    nextCloseBy(eye.x, eye.z, false);
    camera.position.set(eye.x, 60, eye.z + 60);
    fx.update({
      ...{ time, camera, distance: 90, night: 0, pxPerMetre: 900, mapOn: false, tick: s.tick },
      look: { season: [1, 0, 0, 0], kind: 'clear', strength: 0, snow: 0, wet: 0, winter: 0 },
    } as LifeFrame);
    const plan = fx.plan!;
    const engine = drawn(s, (m) => m === 'vehicles-fire').find((e) => {
      return plan.pieces.some((p) => {
        const at = p.curve.project(e);
        return at.d < p.half && at.s > p.from && at.s < p.to;
      });
    });
    if (!engine) return (last = null);
    seen.frames++;
    if (last) seen.along += Math.hypot(engine.x - last.x, engine.z - last.z);
    last = engine;
    const where = (o: { x: number; z: number }) => {
      const at = plan.pieces.map((p) => ({ p, ...p.curve.project(o) })).sort((a, b) => a.d - b.d)[0]!;
      const t = at.p.curve.tangentAt(at.s);
      return `${at.s.toFixed(1)}/${((o.z - at.z) * t.x - (o.x - at.x) * t.z).toFixed(1)}`;
    };
    const what = (name: string, o: { x: number; z: number }, r: number) => {
      const room = clearOf(engine, o) - r;
      if (room < 0 && !hit.has(name)) hit.set(name, `${room.toFixed(2)} m at ${where(o)}, the engine at ${where(engine)}, ${seen.frames}`); // prettier-ignore
    };
    for (const [i, b] of plan.bollards.entries()) if (fx.bollardUp(i)) what(`bollard ${i}`, b, 0.1);
    for (const [i, t] of plan.tables.entries()) {
      const k = fx.hop(i) * 0.75;
      if (k > 0) seen.hopped.add(i);
      what(`table ${i}`, { x: t.x + t.out.x * k, z: t.z + t.out.z * k }, 0.42);
    }
    for (const [i, t] of plan.stalls.entries()) what(`stall ${i}`, t, 1);
    for (const t of [...plan.poles, ...plan.benches, ...plan.tubs])
      what('something that stands there', t, 0.4);
    if (fx.fountainUp) what('fountain', plan.fountain!, BASIN);
    else seen.sank++;
    for (const p of closeBy.list) what(`somebody ${p.id % 10_000}`, p, 0.25);
    seen.people = Math.max(seen.people, closeBy.list.length);
    return engine;
  };
  return { sim, house, fx, frame, seen, hit };
}

describe.each(KINDS.flatMap((k) => [[k, 1] as const, [k, 3] as const]))(
  'a fire on the High Street, %s, at %i×',
  (kind, speed) => {
    it.each([0, 1, 2])(
      'on piece %i of it: its engine comes down the street and home again, and nothing and nobody is ever in its way',
      (piece) => {
        const { sim, house, fx, frame, seen, hit } = burn(kind, speed, piece);
        expect(house.far).toBeGreaterThan(20);
        frame();
        const plan = fx.plan!;
        const asItWas = () =>
      plan.tables.every((_, i) => fx.hop(i) === 0) && plan.bollards.every((_, i) => fx.bollardUp(i)) && fx.sunk === 0; // prettier-ignore
        // (Somebody else's dustcart may be there just now.)
        for (let i = 0; i < 20 || (i < 4000 && !asItWas()); i++) frame();
        expect(asItWas()).toBe(true);
        expect(sim.dispatch({ type: 'cheat', cheat: 'ignite', id: house.b.id }).ok).toBe(true);
        let away = 0;
        // (Until it is out, and nobody has been on the street for a while.)
        for (let i = 0; i < 12_000 && away < 200; i++)
          away = frame() || sim.state.burning.includes(house.b.id) ? 0 : away + 1;
        console.log(`${kind} ${speed}×, ${piece} (${house.far.toFixed(0)} m): ${seen.along.toFixed(0)} m on the street in ${seen.frames} frames, ${seen.hopped.size} of ${plan.tables.length} tables hopped, the fountain down for ${seen.sank}, up to ${seen.people} people near; ${[...hit].map((h) => h.join(': ')).join('; ')}`); // prettier-ignore
        expect(sim.state.burning).not.toContain(house.b.id);
        expect(sim.state.buildings.get(house.b.id)!.state).toBe(BState.Active);
        // (It is seen between the junctions, and goes home by whichever way is nearer.)
        expect(seen.along).toBeGreaterThan(house.far * 0.5);
        expect(seen.hopped.size).toBeGreaterThan(0);
        expect(seen.people).toBeGreaterThan(5);
        expect([...hit]).toEqual([]);
        // And everything is where it was.
        expect(asItWas()).toBe(true);
        expect(fx.fountainUp).toBe(true);
      },
      120_000,
    );
  },
);

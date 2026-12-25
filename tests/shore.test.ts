/**
 * What must be next to water: which way round it goes, that there is water where it needs it, and that it stays above
 * it. Each rule is tried along the shores of whole maps, a street at a time.
 */
import { describe, expect, it } from 'vitest';
import { ClientWorld } from '../src/client/world';
import { challengeFor, challengeOptions } from '../src/data/challenges';
import { CIVIC } from '../src/data/civic';
import { MAP_SIZE, SHORE_HEIGHT, type MapPreset } from '../src/data/world';
import { PortRenderer } from '../src/render/ports';
import { jettyTo } from '../src/render/waterLife';
import { pointRectDistance, type Vec2 } from '../src/sim/geom';
import type { SaveFile } from '../src/sim/save';
import { Sim } from '../src/sim/sim';
import { floodLevel, startDisaster } from '../src/sim/systems/disasters';
import { ferryLines } from '../src/sim/systems/ferries';
import { TICKS_PER_HOUR } from '../src/sim/time';
import { awayDir, civicOnline, civicRect, roadEndPose, roadsidePose } from '../src/sim/world/civic';
import { connectPoint, road } from './helpers';

const found = (preset: MapPreset, seed = 'a'): Sim => {
  const sim = Sim.create({ seed, preset, sandbox: true });
  sim.testMode = true;
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  return sim;
};
const wet = (sim: Sim, p: Vec2) => sim.terrain.heightAt(p.x, p.z) < SHORE_HEIGHT;

/** Spots along a map's shores, each with the way inland from it. */
function shores(sim: Sim, most: number): { at: Vec2; inland: Vec2 }[] {
  const h = (x: number, z: number) => sim.terrain.heightAt(x, z);
  const all: { at: Vec2; inland: Vec2 }[] = [];
  for (let z = 120; z < MAP_SIZE - 120; z += 32)
    for (let x = 120; x < MAP_SIZE - 120; x += 8) {
      if (wet(sim, { x, z }) === wet(sim, { x: x + 8, z })) continue;
      const g = { x: 0, z: 0 };
      for (let q = 0; q < 16; q++) {
        const t = (q / 16) * Math.PI * 2;
        const v = Math.max(-3, Math.min(3, h(x + Math.cos(t) * 14, z + Math.sin(t) * 14)));
        g.x += Math.cos(t) * v;
        g.z += Math.sin(t) * v;
      }
      const long = Math.hypot(g.x, g.z);
      if (long > 1) all.push({ at: { x, z }, inland: { x: g.x / long, z: g.z / long } });
    }
  const step = Math.max(1, Math.floor(all.length / most));
  return all.filter((_, k) => k % step === 0);
}
const off = (s: { at: Vec2; inland: Vec2 }, back: number, along = 0): Vec2 => ({
  x: s.at.x + s.inland.x * back - s.inland.z * along,
  z: s.at.z + s.inland.z * back + s.inland.x * along,
});
/** A street there, one piece, if the ground takes it; `fn` with it, and it is gone again. */
function withStreet(sim: Sim, a: Vec2, b: Vec2, fn: (seg: number) => void): void {
  const r = sim.dispatch({ type: 'buildRoad', road: 'street', points: [a, b] });
  if (!r.ok) return;
  const built = r.created!.filter((id) => sim.state.net.segments.has(id));
  if (built.length === 1 && !sim.deck(built[0]!)) fn(built[0]!);
  sim.dispatch({ type: 'undo' });
}
/** How far straight behind a building the water begins (m past its back edge; 99 if it doesn't). */
function waterBehind(sim: Sim, def: string, p: { x: number; z: number; angle: number; side: 1 | -1 }) {
  const away = awayDir(p.angle, p.side);
  const deep = CIVIC.get(def)!.d / 2;
  for (let d = -6; d <= 40; d += 2)
    if (wet(sim, { x: p.x + away.x * (deep + d), z: p.z + away.z * (deep + d) })) return d;
  return 99;
}
const LANDS: MapPreset[] = ['river', 'coast', 'lakes', 'highlands', 'islands', 'desert'];

describe('works on a bank: the river pump and the sewage outflow', () => {
  it('go in on the water’s side of a shore road, back to the water, and nowhere else', () => {
    for (const preset of LANDS) {
      const sim = found(preset);
      const tally = { water: 0, land: 0, end: 0, backwards: 0, tried: 0 };
      for (const s of shores(sim, 24))
        for (const def of ['riverpump', 'outflow'] as const) {
          const { d } = CIVIC.get(def)!;
          const goes = (p: ReturnType<typeof roadsidePose>) =>
            sim.preview({ type: 'placeBuilding', def, ...p }).ok ? waterBehind(sim, def, p) : null;
          // A street along the shore, a little way back from it.
          withStreet(sim, off(s, 16, -40), off(s, 16, 40), (seg) => {
            tally.tried++;
            const mid = sim.net.curve(seg).length / 2;
            for (const side of [1, -1] as const) {
              const pose = roadsidePose(sim.net, seg, mid, side, d);
              const behind = goes(pose);
              if (behind === null) continue;
              const away = awayDir(pose.angle, side);
              tally[away.x * s.inland.x + away.z * s.inland.z < 0 ? 'water' : 'land']++;
              if (behind > 16) tally.backwards++;
            }
          });
          // One run straight down to it.
          withStreet(sim, off(s, 90), off(s, 8), (seg) => {
            const behind = goes(roadEndPose(sim.net, seg, 1, d));
            if (behind === null) return;
            tally.end++;
            if (behind > 16) tally.backwards++;
          });
        }
      const says = `${preset}: ${JSON.stringify(tally)}`;
      expect(tally.backwards, says).toBe(0);
      expect(tally.water, says).toBeGreaterThan(tally.tried * 0.6);
      expect(tally.end, says).toBeGreaterThan(tally.tried * 0.4);
      // (Where a spit or a bend has the water on both sides of the road.)
      expect(tally.land, says).toBeLessThan(tally.tried * 0.2);
    }
  }, 120_000);

  it('say what they want of a spot that hasn’t got it, and stand above the water', () => {
    const sim = found('river');
    const c = connectPoint(sim);
    const seg = road(sim, [c, { x: c.x + 300, z: c.z }]).created![0]!;
    expect(
      sim.preview({ type: 'placeBuilding', def: 'riverpump', ...roadsidePose(sim.net, seg, 150, 1, 20) }),
    ).toMatchObject({ ok: false, reason: expect.stringMatching(/its back to a river, a lake or the sea/) });
    let stood = 0;
    for (const s of shores(sim, 12))
      withStreet(sim, off(s, 90), off(s, 8), (id) => {
        const r = sim.dispatch({
          type: 'placeBuilding',
          def: 'riverpump',
          ...roadEndPose(sim.net, id, 1, 20),
        });
        if (!r.ok) return;
        stood++;
        expect(sim.state.civics.get(r.created![0]!)!.y).toBeGreaterThanOrEqual(SHORE_HEIGHT);
        sim.dispatch({ type: 'undo' });
      });
    expect(stood).toBeGreaterThan(4);
  });

  it('go by the old rule in the weekly challenges their runs were played by', () => {
    const def = Array.from({ length: 55 }, (_, w) => challengeFor(w)).find((c) => c.week > 40)!;
    const sim = Sim.create(challengeOptions(def, 'Challenge town'));
    const c = connectPoint(sim);
    const seg = road(sim, [c, { x: c.x + 200, z: c.z }]).created![0]!;
    expect(
      sim.preview({ type: 'placeBuilding', def: 'riverpump', ...roadsidePose(sim.net, seg, 100, 1, 20) }),
    ).toMatchObject({ ok: false, reason: 'Must be next to a river, lake or the sea' });
  });
});

describe('piers', () => {
  /** A street down to the river with the ferry pier at its end, all of it over the water. */
  const withPier = () => {
    const sim = found('river');
    const from = { x: 1354.73, z: 1843.55 };
    const to = { x: 1265.92, z: 1828.97 };
    const seg = road(sim, [from, to]).created![0]!;
    const r = sim.dispatch({ type: 'placeBuilding', def: 'ferrypier', ...roadEndPose(sim.net, seg, 1, 24) });
    if (!r.ok) throw new Error(r.reason);
    const id = r.created![0]!;
    return { sim, seg, id, deck: () => sim.state.civics.get(id)!.y };
  };

  it('keep their height when something is built beside them, and when that is undone', () => {
    for (const [what, act] of [
      [
        'a side street',
        (sim: Sim) =>
          road(sim, [
            { x: 1287.63, z: 1832.53 },
            { x: 1274.67, z: 1911.48 },
          ]),
      ],
      [
        'their own street widened',
        (sim: Sim, seg: number) => sim.dispatch({ type: 'upgradeRoad', seg, road: 'avenue' }),
      ],
      [
        'a dab of the terrain tool',
        (sim: Sim) =>
          sim.dispatch({ type: 'terraform', mode: 'raise', points: [{ x: 1290, z: 1865 }], radius: 40 }),
      ],
    ] as const) {
      const { sim, seg, deck } = withPier();
      const before = deck();
      expect(before).toBeGreaterThan(SHORE_HEIGHT - 0.1);
      expect(act(sim, seg).ok, what).toBe(true);
      expect(deck(), what).toBeGreaterThanOrEqual(before - 0.5);
      expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
      expect(deck(), `${what}, undone`).toBeCloseTo(before, 3);
    }
  });

  it('that sank in a saved city stand up again when it is opened', () => {
    const { sim, id, deck } = withPier();
    const right = deck();
    const save = JSON.parse(JSON.stringify(sim.save('Sunk'))) as SaveFile;
    const kept = Sim.fromSave(JSON.parse(JSON.stringify(save)) as SaveFile);
    expect(kept.state.civics.get(id)!.y).toBe(right);
    sim.state.civics.get(id)!.y = -1.84;
    const sunk = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Sunk'))) as SaveFile);
    expect(sunk.state.civics.get(id)!.y).toBeCloseTo(right, 3);
  });

  it('don’t count themselves as the other pier when they are moved', () => {
    const sim = found('river');
    const c = connectPoint(sim);
    const h = (x: number) => sim.terrain.heightAt(x, c.z);
    let west = 100;
    while (h(west) >= SHORE_HEIGHT) west++;
    let east = west;
    while (h(east) < SHORE_HEIGHT) east++;
    road(sim, [c, { x: west - 8, z: c.z }]);
    road(sim, [
      { x: east + 110, z: c.z },
      { x: east + 8, z: c.z },
    ]);
    const at = (x: number) => {
      for (const [id, s] of sim.state.net.segments)
        for (const [end, n] of [
          [0, s.a],
          [1, s.b],
        ] as const)
          if (Math.abs(sim.net.node(n).x - x) < 2 && Math.abs(sim.net.node(n).z - c.z) < 2)
            return roadEndPose(sim.net, id, end, 24);
      throw new Error('no road’s end there');
    };
    const built = sim.dispatch({ type: 'placeBuilding', def: 'ferrypier', ...at(west - 8) });
    if (!built.ok) throw new Error(built.reason);
    const id = built.created![0]!;
    // Alone on the river: across it there would be none to sail to.
    const over = { type: 'moveBuilding' as const, id, ...at(east + 8) };
    expect(sim.preview(over)).toMatchObject({ ok: true, info: { joins: 0 } });
    // A second one there would have the first.
    expect(sim.preview({ type: 'placeBuilding', def: 'ferrypier', ...at(east + 8) })).toMatchObject({
      ok: true,
      info: { joins: 1, opens: 'here' },
    });
    expect(ferryLines(sim)).toHaveLength(0);
  });

  it('for anglers and little boats stand over the water, not over a meadow', () => {
    for (const preset of ['coast', 'islands', 'lakes', 'desert'] as MapPreset[]) {
      const sim = found(preset);
      const tally = { fishingpier: 0, marina: 0, dry: 0 };
      for (const s of shores(sim, 40))
        for (const def of ['fishingpier', 'marina'] as const) {
          const { w, d } = CIVIC.get(def)!;
          const look = (p: ReturnType<typeof roadsidePose>) => {
            if (!sim.preview({ type: 'placeBuilding', def, ...p }).ok) return;
            tally[def]++;
            const away = awayDir(p.angle, p.side);
            const along = { x: Math.cos(p.angle), z: Math.sin(p.angle) };
            const over = (u: number, out: number) =>
              wet(sim, {
                x: p.x + away.x * (d / 2 + out) + along.x * w * u,
                z: p.z + away.z * (d / 2 + out) + along.z * w * u,
              });
            const off = [0, 4, 8, 12, 16, 20, 24];
            if (def === 'fishingpier' && !off.slice(0, 4).some((o) => over(0, o))) tally.dry++;
            if (def === 'marina' && ![-0.28, 0.28].every((u) => off.some((o) => over(u, o)))) tally.dry++;
          };
          withStreet(sim, off(s, 90), off(s, 14), (seg) => look(roadEndPose(sim.net, seg, 1, d)));
          withStreet(sim, off(s, 26, -45), off(s, 26, 45), (seg) => {
            for (const side of [1, -1] as const)
              look(roadsidePose(sim.net, seg, sim.net.curve(seg).length / 2, side, d));
          });
        }
      const says = `${preset}: ${JSON.stringify(tally)}`;
      expect(tally.dry, says).toBe(0);
      expect(tally.fishingpier, says).toBeGreaterThan(10);
      expect(tally.marina, says).toBeGreaterThan(5);
    }
  }, 120_000);

  it('are closed by a flood over their deck, not by one below it, and so is a river pump at a street’s end', () => {
    const seen = { ferrypier: 0, riverpump: 0 };
    for (const [preset, def] of [
      ['highlands', 'ferrypier'],
      ['islands', 'ferrypier'],
      ['highlands', 'riverpump'],
      ['river', 'riverpump'],
    ] as [MapPreset, keyof typeof seen][])
      for (const s of shores(found(preset), 4)) {
        const sim = found(preset);
        const r = sim.dispatch({ type: 'buildRoad', road: 'street', points: [off(s, 100), off(s, 10)] });
        if (!r.ok || r.created!.length !== 1) continue;
        const pose = roadEndPose(sim.net, r.created![0]!, 1, CIVIC.get(def)!.d);
        const p = sim.dispatch({ type: 'placeBuilding', def, ...pose });
        if (!p.ok) continue;
        const pier = sim.state.civics.get(p.created![0]!)!;
        // (A pump half over the bank is like any building there.)
        if (def === 'riverpump' && !wet(sim, pier)) continue;
        startDisaster(sim, 'flood', off(s, 40));
        for (let k = 0; k < 24 * 6 && sim.state.disasters.length; k++) {
          sim.advance(TICKS_PER_HOUR);
          const d = sim.state.disasters[0];
          if (!d) break;
          const level = floodLevel(d, sim.state.tick);
          // (It is looked at on the hour: a level that has just passed the deck may be told an hour late.)
          if (Math.abs(level - pier.y) < 1) continue;
          seen[def]++;
          expect(
            pier.flooded,
            `${def}, ${preset}: deck ${pier.y.toFixed(1)}, water ${level.toFixed(1)}`,
          ).toBe(level > pier.y);
        }
        expect(civicOnline(pier)).toBe(true);
      }
    expect(seen.ferrypier).toBeGreaterThan(20);
    expect(seen.riverpump).toBeGreaterThan(20);
  });
});

describe('harbours', () => {
  it('on a map with no water deep enough for ships say so, and don’t send anybody looking for a deeper lake', () => {
    for (const [preset, deep] of [
      ['lakes', false],
      ['coast', true],
    ] as const) {
      const sim = found(preset);
      expect(sim.hasDeepWater()).toBe(deep);
      const reasons = new Set<string>();
      for (const s of shores(sim, 30))
        withStreet(sim, off(s, 30, -60), off(s, 30, 60), (seg) => {
          for (const side of [1, -1] as const) {
            const pose = roadsidePose(
              sim.net,
              seg,
              sim.net.curve(seg).length / 2,
              side,
              CIVIC.get('seaport')!.d,
            );
            const r = sim.preview({ type: 'placeBuilding', def: 'seaport', ...pose });
            if (!r.ok) reasons.add(r.reason);
          }
        });
      const none = 'No water on this map is deep enough for ships: they need the sea';
      expect(reasons.has(none), [...reasons].join(' | ')).toBe(!deep);
    }
  }, 60_000);

  it('beside a road too near the shore say how far back it goes, and stand there', () => {
    const sim = found('coast');
    const { d } = CIVIC.get('seaport')!;
    /** What the sim says to a seaport on the water's side of a street so far from the shore. */
    const said = (back: number) => {
      const all: string[] = [];
      for (const s of shores(sim, 12))
        withStreet(sim, off(s, back, -70), off(s, back, 70), (seg) => {
          const middle = sim.net.curve(seg).length / 2;
          for (const side of [1, -1] as const) {
            const pose = roadsidePose(sim.net, seg, middle, side, d);
            const p = { x: pose.x - s.at.x, z: pose.z - s.at.z };
            if (p.x * s.inland.x + p.z * s.inland.z > back) continue;
            const r = sim.preview({ type: 'placeBuilding', def: 'seaport', ...pose });
            all.push(r.ok ? 'ok' : r.reason);
          }
        });
      return all;
    };
    const near = said(20);
    expect(near.length).toBeGreaterThan(5);
    for (const why of near) expect(why).toMatch(/: lay its road about 90 m back from the shore$/);
    const there = said(90);
    expect(there.filter((x) => x === 'ok').length).toBeGreaterThan(there.length * 0.7);
  }, 60_000);

  it('have their ships drawn at every one, on the water all the way, and none is let up a closed pool', () => {
    const tally = { ports: 0, seen: 0, away: 0 };
    for (const preset of ['islands', 'coast', 'desert'] as MapPreset[]) {
      const sim = found(preset);
      const { d } = CIVIC.get('seaport')!;
      for (const s of shores(sim, 90))
        withStreet(sim, off(s, 66, -70), off(s, 66, 70), (seg) => {
          for (const side of [1, -1] as const) {
            const pose = roadsidePose(sim.net, seg, sim.net.curve(seg).length / 2, side, d);
            const r = sim.dispatch({ type: 'placeBuilding', def: 'seaport', ...pose });
            if (!r.ok) continue;
            // (The desert's only deep water is its pool.)
            expect(preset).not.toBe('desert');
            tally.ports++;
            const world = new ClientWorld(sim.snapshot());
            Object.assign(world.stats, {
              region: { shipLoads: 400, flows: { visitors: { air: 0, rail: 0, road: 0, sea: 0 } } },
            });
            const ports = new PortRenderer(world);
            let seen = 0;
            for (let t = 0; t < 1440; t += 12) {
              ports.update(t);
              for (const p of ports.sailing) {
                if (p.x < 0 || p.z < 0 || p.x > MAP_SIZE || p.z > MAP_SIZE) continue;
                seen++;
                if (sim.terrain.heightAt(p.x, p.z) > 0) tally.away++;
              }
            }
            if (seen) tally.seen++;
            sim.dispatch({ type: 'undo' });
          }
        });
    }
    const says = JSON.stringify(tally);
    expect(tally.ports, says).toBeGreaterThan(20);
    expect(tally.seen, says).toBe(tally.ports);
    expect(tally.away, says).toBe(0);
  }, 180_000);
});

describe('container ships', () => {
  /** A seaport on an avenue along the shore at (`x`, `z`), its quay to the side the water is on. */
  function harbour(preset: MapPreset, seed: string, x: number, z: number, out: 1 | -1) {
    const sim = found(preset, seed);
    let edge = x;
    while (!wet(sim, { x: edge, z })) edge += out;
    for (let back = 60; back < 120; back += 6) {
      const at = edge - out * back;
      const seg = road(
        sim,
        [
          { x: at, z: z - 80 },
          { x: at, z: z + 80 },
        ],
        'avenue',
      ).created![0]!;
      for (const side of [1, -1] as const) {
        const pose = roadsidePose(sim.net, seg, 80, side, CIVIC.get('seaport')!.d);
        if (sim.dispatch({ type: 'placeBuilding', def: 'seaport', ...pose }).ok) return { sim, edge };
      }
      sim.dispatch({ type: 'undo' });
    }
    throw new Error('no room for the seaport');
  }
  /** Its ships' hulls through a day, as points along their middle line. */
  function hulls(sim: Sim): Vec2[] {
    const world = new ClientWorld(sim.snapshot());
    Object.assign(world.stats, {
      region: { shipLoads: 400, flows: { visitors: { air: 0, rail: 0, road: 0, sea: 0 } } },
    });
    const ports = new PortRenderer(world);
    const out: Vec2[] = [];
    for (let t = 0; t < 1440; t += 3) {
      ports.update(t);
      for (const s of ports.sailing)
        for (const k of [-55, -40, -20, 0, 20, 40, 55])
          out.push({ x: s.x + Math.cos(s.heading) * k, z: s.z - Math.sin(s.heading) * k });
    }
    return out;
  }

  it('swing clear of a marina along the shore, still coming in from the sea', () => {
    const { sim } = harbour('coast', 'a', 1000, 400, 1);
    let edge = 1000;
    while (!wet(sim, { x: edge, z: 280 })) edge++;
    const seg = road(sim, [
      { x: edge - 40, z: 280 },
      { x: edge - 6, z: 280 },
    ]).created![0]!;
    const at = roadEndPose(sim.net, seg, 1, CIVIC.get('marina')!.d);
    expect(sim.dispatch({ type: 'placeBuilding', def: 'marina', ...at }).ok).toBe(true);
    const lot = civicRect({ ...at, def: 'marina' });
    const ships = hulls(sim);
    // (Half a ship's width, though its bow and stern may pass the ends of the jetties close by.)
    expect(Math.min(...ships.map((p) => pointRectDistance(p, lot)))).toBeGreaterThan(8);
    expect(Math.max(...ships.map((p) => p.x))).toBeGreaterThan(MAP_SIZE);
  });

  it('don’t sail through a bridge', () => {
    const { sim, edge } = harbour('islands', 'e', 900, 850, 1);
    const far = () => Math.max(...hulls(sim).map((p) => p.x));
    expect(far()).toBeGreaterThan(edge + 400);
    // One over to the next island, across their way.
    const x = 1250;
    const bridge = road(
      sim,
      [
        { x, z: 494 },
        { x, z: 970 },
      ],
      'avenue',
    ).created!;
    expect(bridge.some((id) => sim.deck(id))).toBe(true);
    // (They fade out short of it, as they do of land.)
    expect(far()).toBeLessThan(x);
    expect(far()).toBeGreaterThan(edge + 100);
  });
});

describe('a building carrying on from a street’s end', () => {
  it('has a jetty out to it where the water has begun, and none on dry land or beside a street', () => {
    const sim = found('river');
    road(sim, [
      { x: 1354.73, z: 1843.55 },
      { x: 1265.92, z: 1828.97 },
    ]);
    const seg = [...sim.state.net.segments.values()].find((s) => !!s.name && s.type === 'street')!.id;
    const place = (def: string, end: 0 | 1) => ({
      def,
      ...roadEndPose(sim.net, seg, end, CIVIC.get(def)!.d),
    });
    const world = new ClientWorld(sim.snapshot());
    const d = CIVIC.get('riverpump')!.d;
    for (const end of [0, 1] as const) {
      const c = { ...place('riverpump', end), y: 8 };
      const between = {
        x: c.x - awayDir(c.angle, c.side).x * (d / 2 + 2),
        z: c.z - awayDir(c.angle, c.side).z * (d / 2 + 2),
      };
      const jetty = jettyTo(world, c);
      expect(!!jetty, `end ${end}`).toBe(wet(sim, between));
      if (!jetty) continue;
      // From the street's end, straight out, to just inside the lot's front edge.
      const node = sim.net.curve(seg).pointAt(end ? sim.net.curve(seg).length : 0);
      expect(Math.hypot(jetty.x - node.x, jetty.z - node.z)).toBeLessThan(0.1);
      const tip = {
        x: jetty.x + Math.cos(jetty.yaw) * jetty.long,
        z: jetty.z - Math.sin(jetty.yaw) * jetty.long,
      };
      const inside =
        (tip.x - c.x) * awayDir(c.angle, c.side).x + (tip.z - c.z) * awayDir(c.angle, c.side).z + d / 2;
      expect(inside).toBeGreaterThan(0.1);
      expect(inside).toBeLessThan(0.6);
    }
    const ends = ([0, 1] as const).map((end) => !!jettyTo(world, { ...place('riverpump', end), y: 8 }));
    expect(ends.sort()).toEqual([false, true]);
    const beside = { def: 'riverpump', y: 8, ...roadsidePose(sim.net, seg, 40, 1, d) };
    expect(jettyTo(world, beside)).toBeNull();
  }, 60_000);
});

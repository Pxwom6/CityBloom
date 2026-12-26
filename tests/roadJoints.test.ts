import { describe, expect, it } from 'vitest';
import {
  GRADE_SEP,
  ROAD_RULES,
  ROAD_TYPES,
  gradeSeparated,
  isRail,
  levelCrossing,
  type RoadTypeId,
} from '../src/data/roads';
import { HEIGHT_RES, HEIGHT_STEP } from '../src/data/world';
import { Curve, curveCrossings, dist, splitBezier, type Vec2 } from '../src/sim/geom';
import type { CommandResult } from '../src/sim/commands';
import type { Sim } from '../src/sim/sim';
import { deckAt } from '../src/sim/world/bridge';
import { parsePath, planRoad } from '../src/sim/world/roadPlanner';
import { fitFreeform } from '../src/tools/snap';
import { newSim, road } from './helpers';

/**
 * A road is laid in pieces: a long one is cut up, a free-hand one is a chain of them. Wherever the joints between
 * them fall, a crossing must be a junction (or pass well clear), and no joint may be the reason a road is refused.
 */

/** Level, dry land from edge to edge, with everything unlocked. */
function plain(): Sim {
  const sim = newSim({ sandbox: true });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.terrain.heights.fill(20);
  sim.terrain.base.fill(20);
  return sim;
}

const line = (x0: number, z0: number, x1: number, z1: number): Vec2[] => [
  { x: x0, z: z0 },
  { x: x1, z: z1 },
];

const surface = (sim: Sim, id: number, s: number): number => {
  const p = sim.net.curve(id).pointAt(s);
  const deck = sim.deck(id);
  return deck ? deckAt(deck, s) : sim.terrain.heightAt(p.x, p.z);
};

/** Places the new roads cross something without joining it or passing well over or under it. */
function unjoined(sim: Sim, created: number[]): string[] {
  const out: string[] = [];
  for (const id of created)
    for (const o of sim.state.net.segments.values()) {
      if (o.id === id || (created.includes(o.id) && o.id < id)) continue;
      const s = sim.net.segment(id);
      const shared = [s.a, s.b].filter((n) => n === o.a || n === o.b).map((n) => sim.net.node(n));
      for (const x of curveCrossings(sim.net.curve(id), sim.net.curve(o.id))) {
        if (shared.some((n) => dist(n, x) < 0.6)) continue;
        const apart = Math.abs(surface(sim, id, x.sa) - surface(sim, o.id, x.sb));
        if (apart > GRADE_SEP.clearance - 1) continue;
        out.push(
          `${s.type} #${id} over ${o.type} #${o.id} at ${x.x.toFixed(1)}, ${x.z.toFixed(1)}, ${apart.toFixed(1)} m apart`,
        );
      }
    }
  return out;
}

/**
 * How far along a drawn road each thing it meets is: its own ends, roads it crosses on the level, road ends in its
 * way. One junction is one of them, however many of its arms the line crosses.
 */
function meetings(sim: Sim, type: RoadTypeId, points: Vec2[]): number[] {
  const at: number[] = [];
  const junctions = new Set<number>();
  let from = 0;
  const curves = parsePath(points)!.map((p) => new Curve(...p));
  const total = curves.reduce((n, c) => n + c.length, 0);
  for (const c of curves) {
    for (const o of sim.state.net.segments.values()) {
      if (gradeSeparated(type) || gradeSeparated(o.type)) continue;
      if (isRail(type) !== isRail(o.type) && !levelCrossing(isRail(type) ? o.type : type)) continue;
      const arm = sim.net.curve(o.id);
      for (const x of curveCrossings(c, arm)) {
        const node = x.sb < 3 ? o.a : x.sb > arm.length - 3 ? o.b : -1;
        if (junctions.has(node)) continue;
        if (node >= 0) junctions.add(node);
        at.push(from + x.sa);
      }
    }
    for (const n of sim.state.net.nodes.values()) {
      const pr = c.project(n);
      if (pr.d <= ROAD_RULES.nodeOnPath && !junctions.has(n.id)) {
        junctions.add(n.id);
        at.push(from + pr.s);
      }
    }
    from += c.length;
  }
  return [0, ...at.sort((a, b) => a - b), total];
}

/** The shortest stretch between two things a road truly meets (the same junction met twice is one). */
function tightest(sim: Sim, type: RoadTypeId, points: Vec2[]): number {
  const at = meetings(sim, type, points);
  let least = Infinity;
  for (let i = 1; i < at.length; i++) {
    const d = at[i]! - at[i - 1]!;
    if (d > 0.75) least = Math.min(least, d);
  }
  return least;
}

/** Random numbers that come out the same on every run. */
function dice(seed: number) {
  let h = seed;
  return () => (h = (Math.imul(h, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
}

/** A line as a hand draws it: a point every few metres, bending gently one way and the other. */
function wavy(rnd: () => number, from: Vec2, heading: number, length: number): Vec2[] {
  const path = [from];
  let a = heading;
  let da = (rnd() - 0.5) * 0.04;
  let p = from;
  for (let s = 0; s < length; s += 6.5) {
    a += da;
    if (rnd() < 0.1) da = (rnd() - 0.5) * 0.06;
    p = { x: p.x + Math.cos(a) * 6.5, z: p.z + Math.sin(a) * 6.5 };
    path.push(p);
  }
  return fitFreeform(path);
}

describe('the joints between a road’s own pieces', () => {
  it('a long street across another makes a junction wherever its cut falls', () => {
    const sim = plain();
    road(sim, line(900, 700, 900, 1090));
    for (const type of ['street', 'avenue'] as const)
      for (let off = -13; off <= 13; off += 0.5) {
        const r = sim.dispatch({
          type: 'buildRoad',
          road: type,
          points: line(600 + off, 900, 1200 + off, 900),
        });
        expect(r, `${type}, cut ${off} m past the street`).toMatchObject({ ok: true });
        if (!r.ok) continue;
        expect(unjoined(sim, r.created!), `${type}, cut ${off} m past the street`).toEqual([]);
        const node = sim.net.nearestNode({ x: 900, z: 900 }, 1);
        expect(node && sim.net.segmentsAt(node.id).length, `${type}, cut ${off} m past the street`).toBe(4);
        sim.dispatch({ type: 'undo' });
      }
  });

  it('a long highway passes over a street, and a street over a highway, wherever the cut falls', () => {
    for (const [there, type] of [
      ['street', 'motorway'],
      ['motorway', 'street'],
      ['rail', 'boulevard'],
      ['boulevard', 'rail'],
    ] as const) {
      const sim = plain();
      road(sim, line(900, 710, 900, 1090), there);
      for (let off = -4; off <= 4; off += 0.5) {
        const name = `a ${type} over a ${there}, cut ${off} m past it`;
        const r = sim.dispatch({
          type: 'buildRoad',
          road: type,
          points: line(600 + off, 900, 1200 + off, 900),
        });
        expect(r, name).toMatchObject({ ok: true });
        if (r.ok) expect(unjoined(sim, r.created!), name).toEqual([]);
        sim.dispatch({ type: 'undo' });
      }
    }
  });

  it('a railway’s cut on a street is still a level crossing', () => {
    const sim = plain();
    road(sim, line(900, 700, 900, 1090));
    for (let off = -13; off <= 13; off += 1) {
      const r = sim.dispatch({
        type: 'buildRoad',
        road: 'rail',
        points: line(600 + off, 900, 1200 + off, 900),
      });
      expect(r, `cut ${off} m past the street`).toMatchObject({ ok: true });
      if (r.ok) expect(unjoined(sim, r.created!)).toEqual([]);
      sim.dispatch({ type: 'undo' });
    }
  });

  it('a long avenue through a roundabout has none of its cuts beside the ring', () => {
    const sim = plain();
    road(sim, line(900, 700, 900, 1090));
    road(sim, line(860, 900, 940, 900));
    const node = sim.net.nearestNode({ x: 900, z: 900 }, 1)!.id;
    for (const id of sim.net.segmentsAt(node).slice())
      if (Math.abs(sim.net.directionAt(id, node).x) > 0.5)
        sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id } });
    expect(sim.dispatch({ type: 'roundabout', node, radius: 16 })).toMatchObject({ ok: true });
    for (let off = -45; off <= 45; off += 5) {
      const points = line(600 + off, 900, 1200 + off, 900);
      expect(
        sim.preview({ type: 'buildRoad', road: 'avenue', points }),
        `cut ${off} m past the middle`,
      ).toMatchObject({ ok: true });
    }
  });

  it('a road passes over a long highway at its joints as anywhere, and a highway over a long street at its', () => {
    for (const [there, type] of [
      ['motorway', 'street'],
      ['motorway', 'avenue'],
      ['street', 'motorway'],
    ] as const) {
      const sim = plain();
      const long = road(sim, line(900, 500, 900, 1300), there).created!;
      expect(long.length, 'one joint, at z = 900').toBe(2);
      for (let z = 870; z <= 930; z += z > 895 && z < 905 ? 0.5 : 5) {
        const name = `a ${type} over a ${there} at z = ${z}`;
        const r = sim.dispatch({ type: 'buildRoad', road: type, points: line(700, z, 1100, z) });
        expect(r, name).toMatchObject({ ok: true });
        if (!r.ok) continue;
        expect(unjoined(sim, r.created!), name).toEqual([]);
        expect((r.info as { splits: number }).splits, name).toBe(0);
        // Over both halves of it, the full height.
        const over = sim.net.nearestSegment({ x: 900, z }, 1, (id) => r.created!.includes(id))!;
        expect(surface(sim, over.seg, over.s), name).toBeGreaterThan(20 + GRADE_SEP.clearance - 0.1);
        sim.dispatch({ type: 'undo' });
      }
      // A ramp that joins there is still in the way.
      if (there !== 'motorway') continue;
      road(sim, line(900, 900, 1000, 960), 'ramp');
      expect(sim.preview({ type: 'buildRoad', road: type, points: line(700, 912, 1100, 912) })).toMatchObject(
        { ok: false },
      );
    }
  });

  it('a weekly challenge from before week 56 keeps the roads its runs were built with', () => {
    const sim = plain();
    road(sim, line(900, 700, 900, 1090));
    const asItWas = (off: number) =>
      planRoad(
        sim.net,
        sim.terrain,
        'street',
        line(600 + off, 900, 1200 + off, 900),
        1e9,
        true,
        undefined,
        true,
      );
    expect(asItWas(6).reason).toBe('Too close to another road or junction');
    expect(asItWas(1.5)).toMatchObject({ ok: true, splits: [] });
    expect(asItWas(0).splits).toHaveLength(1);
    road(sim, line(1100, 500, 1100, 1300), 'motorway');
    const over = line(1000, 912, 1200, 912);
    expect(planRoad(sim.net, sim.terrain, 'street', over, 1e9, true, undefined, true).ok).toBe(false);
    expect(planRoad(sim.net, sim.terrain, 'street', over, 1e9, true).ok).toBe(true);
  });

  it('roads drawn at random across a town are refused only for what is there, and join every road they cross', () => {
    const rnd = dice(7);
    let built = 0;
    let crossed = 0;
    let refused = 0;
    for (const layout of [0, 1, 2]) {
      const sim = plain();
      // One street; a grid with streets close together and dead ends; and slanted, bent and big roads with joints of their own.
      if (layout === 0) road(sim, line(900, 500, 900, 890));
      if (layout === 1) {
        for (const x of [640, 700, 790, 900, 960, 1080]) road(sim, line(x, 520, x, 820 + ((x * 7) % 90)));
        for (const z of [600, 740]) road(sim, line(600, z, 990, z), 'avenue');
      }
      if (layout === 2) {
        road(sim, line(700, 400, 760, 780));
        road(sim, line(500, 700, 1300, 640), 'avenue');
        road(sim, [
          { x: 900, z: 420 },
          { x: 1010, z: 560 },
          { x: 960, z: 900 },
        ]);
        road(sim, line(1130, 400, 1100, 900), 'dirt');
      }
      for (let i = 0; i < 150; i++) {
        const type = (['street', 'street', 'avenue', 'dirt'] as const)[Math.floor(rnd() * 4)]!;
        const from = { x: 420 + rnd() * 250, z: 480 + rnd() * 380 };
        const heading = (rnd() - 0.5) * 1.2;
        const length = 200 + rnd() * 700;
        const to = { x: from.x + Math.cos(heading) * length, z: from.z + Math.sin(heading) * length };
        const bow = (rnd() - 0.5) * length * 0.5;
        const middle = {
          x: (from.x + to.x) / 2 - Math.sin(heading) * bow,
          z: (from.z + to.z) / 2 + Math.cos(heading) * bow,
        };
        const kind = ['straight', 'curved', 'free-hand'][i % 3]!;
        const points =
          i % 3 === 0
            ? [from, to]
            : i % 3 === 1
              ? [from, middle, to]
              : wavy(rnd, from, heading, 130 + rnd() * 400);
        const name = `town ${layout}, ${kind} ${type} ${i}: ${JSON.stringify(points)}`;
        const tight = tightest(sim, type, points);
        const r: CommandResult = sim.dispatch({ type: 'buildRoad', road: type, points });
        if (r.ok) {
          built++;
          crossed += (r.info as { splits: number }).splits;
          expect(unjoined(sim, r.created!), name).toEqual([]);
          sim.dispatch({ type: 'undo' });
          continue;
        }
        refused++;
        // Two things it meets really are closer than the shortest road.
        if (r.reason === 'Too close to another road or junction')
          expect(tight, name).toBeLessThan(ROAD_RULES.minLength + 1.5);
        // And the very same line with a joint of its own elsewhere is no better.
        if (i % 3 === 2 || !/^Too close/.test(r.reason)) continue;
        const [a, c, b] = parsePath(points)![0]!;
        for (const t of [0.35, 0.65]) {
          const h = splitBezier(a, c, b, t);
          const again = sim.preview({
            type: 'buildRoad',
            road: type,
            points: [a, h.left[1], h.left[2], h.right[1], b],
          });
          expect(again.ok, `${name}, refused (${r.reason}) but not with a joint at ${t}`).toBe(false);
        }
      }
    }
    expect(built).toBeGreaterThan(250);
    expect(refused).toBeGreaterThan(100);
    expect(crossed).toBeGreaterThan(250);
  });
});

describe('bridges on low, level banks', () => {
  /** A river 100 m wide between banks 2 m above the water. */
  const river = () => {
    const sim = plain();
    for (const heights of [sim.terrain.heights, sim.terrain.base])
      heights.forEach((_, i) => {
        const x = (i % HEIGHT_RES) * HEIGHT_STEP;
        heights[i] = x > 800 && x < 900 ? -6 : 2;
      });
    return sim;
  };

  it('take any road but a dirt one, however gently its ramps must climb', () => {
    const sim = river();
    for (const type of ['street', 'avenue', 'boulevard', 'motorway', 'ramp', 'rail'] as const) {
      const points = line(600, 700, 1100, 700);
      expect(sim.preview({ type: 'buildRoad', road: type, points }), type).toMatchObject({ ok: true });
    }
    const asItWas = (type: RoadTypeId) =>
      planRoad(sim.net, sim.terrain, type, line(660, 700, 1040, 700), 1e9, true, undefined, true).ok;
    expect([asItWas('street'), asItWas('boulevard')]).toEqual([true, false]);
  });

  it('are joined only where they are back on the ground', () => {
    const sim = river();
    road(sim, line(660, 700, 1040, 700));
    // Across the ramp, where the bridge stands some metres up; and ending on it.
    expect(
      sim.preview({ type: 'buildRoad', road: 'street', points: line(780, 600, 780, 800) }),
    ).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/bridge: join it where/),
    });
    expect(sim.preview({ type: 'buildRoad', road: 'street', points: line(780, 600, 780, 700) }).ok).toBe(
      false,
    );
    // Before it, and at the road's end.
    const before = road(sim, line(700, 600, 700, 800)).created!;
    expect(before).toHaveLength(2);
    road(sim, line(660, 700, 660, 600));
    const across = line(780, 600, 780, 800);
    expect(planRoad(sim.net, sim.terrain, 'street', across, 1e9, true, undefined, true).ok).toBe(true);
  });
});

describe('roads up on a deck', () => {
  it('are not joined at a joint of their own up there', () => {
    const sim = plain();
    road(sim, line(900, 700, 900, 1090), 'motorway');
    // A street over the highway, cut 17 m past it: the joint is on the deck.
    const over = road(sim, line(617, 900, 1217, 900)).created!;
    expect(over).toHaveLength(2);
    expect(surface(sim, over[1]!, 0)).toBeGreaterThan(24);
    for (const points of [line(917, 900, 917, 1000), line(917, 820, 917, 980)])
      expect(sim.preview({ type: 'buildRoad', road: 'street', points })).toMatchObject({
        ok: false,
        reason: expect.stringMatching(/viaduct: join it where/),
      });
    // At its end, on the ground, it is a road like any other.
    road(sim, line(1217, 900, 1217, 1000));
    road(sim, line(1217, 900, 1300, 900));
  });

  it('come down without a step, wherever their cut falls', () => {
    for (const [there, type] of [
      ['street', 'motorway'],
      ['motorway', 'street'],
      ['boulevard', 'rail'],
    ] as const) {
      const sim = plain();
      let decked = 0;
      for (let off = -31; off <= 32; off += 3) {
        // (On and off the 8 m squares the ground is made of.)
        const x = 900.2 + (off & 7) / 2;
        road(sim, line(x + off, 710, x + off, 1090), there);
        const laid = road(sim, line(x - 300, 900, x + 300, 900), type).created!;
        const [one, two] = laid.map((id) => sim.net.curve(id).length);
        expect(laid).toHaveLength(2);
        const [a, b] = [sim.roadHeightAt(laid[0]!, one!, x, 900), sim.roadHeightAt(laid[1]!, 0, x, 900)];
        expect(two).toBeGreaterThan(0);
        expect(Math.abs(a - b), `a ${type} over a ${there} ${off} m from its cut`).toBeLessThan(0.1);
        // And all the way along, no more than its grade.
        const heights: number[] = [];
        for (const id of laid) {
          const c = sim.net.curve(id);
          for (let s = 0; s <= c.length; s += 4) heights.push(sim.roadHeightAt(id, s, c.pointAt(s).x, 900));
        }
        const steepest = Math.max(...heights.map((h, i) => (i ? Math.abs(h - heights[i - 1]!) : 0)));
        expect(steepest, `a ${type} over a ${there} ${off} m from its cut`).toBeLessThan(
          4 * ROAD_TYPES[type].maxGrade + 0.15,
        );
        decked += laid.filter((id) => sim.net.segment(id).deck).length;
        sim.dispatch({ type: 'undo' });
        sim.dispatch({ type: 'undo' });
      }
      expect(decked).toBeGreaterThan(17);
    }
  });
});

describe('free-hand corners', () => {
  it('are built where they were drawn, however far along the road they are', () => {
    const refused: string[] = [];
    for (const deg of [70, 90, 120])
      for (const far of [40, 80, 100, 120, 145, 190]) {
        const sim = plain();
        const rnd = dice(far);
        const a = (deg * Math.PI) / 180;
        // (A hand shakes a little.)
        const path = Array.from({ length: 70 }, (_, k): Vec2 => {
          const [s, off] = [k * 3.5, rnd() - 0.5];
          return s < far
            ? { x: 700 + s, z: 900 + off }
            : { x: 700 + far + Math.cos(a) * (s - far) + off, z: 900 + Math.sin(a) * (s - far) };
        });
        const res = sim.dispatch({ type: 'buildRoad', road: 'street', points: fitFreeform(path) });
        if (!res.ok) refused.push(`${deg} degrees, ${far} m along: ${res.reason}`);
        else {
          const n = sim.net.nearestNode({ x: 700 + far, z: 900 }, 4);
          expect(n && sim.net.segmentsAt(n.id).length, `${deg} degrees, ${far} m along`).toBe(2);
        }
      }
    expect(refused).toEqual([]);
  });

  it('are only where a road has to turn one: a curve that a road can take is cut into even lengths', () => {
    for (const r of [20, 30, 60, 120]) {
      const path = Array.from({ length: 60 }, (_, k): Vec2 => {
        const a = (k * 3.5) / r;
        return a < Math.PI
          ? { x: Math.sin(a) * r, z: r - Math.cos(a) * r }
          : { x: a * -r + Math.PI * r, z: 2 * r };
      });
      expect(fitFreeform(path)).toHaveLength(1 + 2 * Math.round((59 * 3.5) / 48));
    }
  });
});

describe('free-hand rings', () => {
  const ring = (cx: number, cz: number, r: number, turns = 1) => {
    const path: Vec2[] = [];
    const n = Math.round((2 * Math.PI * r * turns) / 6.5);
    for (let k = 0; k <= n; k++) {
      const a = (2 * Math.PI * turns * k) / n;
      path.push({ x: cx - Math.cos(a) * r, z: cz - Math.sin(a) * r });
    }
    if (turns === 1) path[n] = { ...path[0]! };
    return fitFreeform(path);
  };

  it('may come back to the junction they left, or to where they began', () => {
    const sim = plain();
    const street = road(sim, line(750, 900, 900, 900)).created![0]!;
    const end = sim.net.segment(street).b;
    const points = ring(960, 900, 60);
    const laid = road(sim, points).created!;
    expect(sim.net.segmentsAt(end)).toHaveLength(3);
    expect(new Set(laid.flatMap((id) => [sim.net.segment(id).a, sim.net.segment(id).b])).size).toBe(
      laid.length,
    );
    sim.dispatch({ type: 'undo' });
    expect(planRoad(sim.net, sim.terrain, 'street', points, 1e9, true, undefined, true).reason).toBe(
      'Road crosses itself',
    );
    road(sim, ring(1200, 700, 60));
  });

  it('join the street they left once, not twice a step apart', () => {
    const sim = plain();
    road(sim, line(900, 700, 900, 1090));
    // Out to one side of the street, round across it and back to within a few metres of where it left.
    for (const type of ['street', 'avenue'] as const)
      for (const aside of [-2.4, -0.9, -0.3, 0.01, 0.6, 1.7, 2.6]) {
        const path = Array.from({ length: 41 }, (_, k) => {
          const a = (2 * Math.PI * k) / 40;
          return { x: 900 + Math.sin(a) * 60, z: 900 + (1 - Math.cos(a)) * 60 + (aside * k) / 40 };
        });
        const name = `${type}, ${aside} m aside`;
        const points = fitFreeform(path);
        const laid = road(sim, points, type).created!;
        const start = sim.net.nearestNode({ x: 900, z: 900 }, 0.1)!;
        expect(sim.net.segmentsAt(start.id), name).toHaveLength(4);
        expect(unjoined(sim, laid), name).toEqual([]);
        for (const id of sim.state.net.segments.keys())
          expect(sim.net.curve(id).length, name).toBeGreaterThan(ROAD_RULES.minLength - 0.5);
        sim.dispatch({ type: 'undo' });
        // (A challenge from before week 56 keeps the two.)
        const was = planRoad(sim.net, sim.terrain, type, points, 1e9, true, undefined, true);
        if (was.ok) expect(was.splits.length, name).toBe(3);
      }
  });

  it('may not go on across themselves', () => {
    const sim = plain();
    expect(sim.preview({ type: 'buildRoad', road: 'street', points: ring(900, 900, 60, 1.4) })).toMatchObject(
      {
        ok: false,
      },
    );
  });
});

describe('two roads between the same two junctions', () => {
  it('stand clear of each other in the middle', () => {
    const bent = (by: number) => [
      { x: 900, z: 900 },
      { x: 930, z: 900 + by },
      { x: 960, z: 900 },
    ];
    const sim = plain();
    road(sim, bent(16), 'avenue');
    const straight = line(900, 900, 960, 900);
    expect(sim.preview({ type: 'buildRoad', road: 'avenue', points: straight })).toMatchObject({
      ok: false,
      reason: 'Too close to another road',
    });
    expect(planRoad(sim.net, sim.terrain, 'avenue', straight, 1e9, true, undefined, true).ok).toBe(true);
    // Bent well the other way there is room; and a crescent off the side of one street is held to the same.
    road(sim, bent(-40), 'avenue');
    road(sim, line(700, 500, 1100, 500));
    const crescent = (by: number) => [
      { x: 860, z: 500 },
      { x: 890, z: 500 + by },
      { x: 920, z: 500 },
    ];
    expect(sim.preview({ type: 'buildRoad', road: 'street', points: crescent(20) }).ok).toBe(false);
    expect(sim.preview({ type: 'buildRoad', road: 'street', points: crescent(40) }).ok).toBe(true);
  });
});

describe('a long road into a bridge', () => {
  it('leaves the ground under the bridge’s ramps as it was, and climbs no steeper there', () => {
    // (Three of the 86 roads with a bridge drawn at random on two maps came out up to twice as steep.)
    for (const [preset, seed, type, points] of [
      ['highlands', 'hill', 'street', line(673.9, 1273.8, 1587.8, 1036.7)],
      ['river', 'citybloom', 'avenue', line(1828.1, 1296.8, 1068.6, 1205.4)],
    ] as const) {
      const sim = newSim({ preset, seed, sandbox: true });
      sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      const r = sim.dispatch({ type: 'buildRoad', road: type, points: [...points] });
      if (!r.ok) continue;
      const pieces = (r.info as { grade: { pieces: unknown[] } }).grade.pieces;
      let bridges = 0;
      r.created!.forEach((id, i) => {
        if (pieces[i]) return;
        bridges++;
        const c = sim.net.curve(id);
        const h = (s: number) => sim.roadHeightAt(id, s, c.pointAt(s).x, c.pointAt(s).z);
        for (let s = 0; s + 16 <= c.length; s += 4)
          expect(Math.abs(h(s + 16) - h(s)) / 16, `${preset}, ${s} m along its bridge`).toBeLessThan(
            ROAD_TYPES[type].maxGrade * 1.05,
          );
      });
      expect(bridges).toBeGreaterThan(0);
    }
  });
});

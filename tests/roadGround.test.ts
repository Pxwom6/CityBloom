import { Color } from 'three';
import { describe, expect, it } from 'vitest';
import type { ClientWorld } from '../src/client/world';
import { isRail, ROAD_TYPES, type RoadTypeId } from '../src/data/roads';
import { RoadRenderer } from '../src/render/roads';
import { ROAD_STYLES } from '../src/render/roadStyle';
import { coloured, Drawn, lawn, onMap, pointsOn, savedWorld, worldOf } from './drawn';
import { connectPoint, newSim, road } from './helpers';

/**
 * Roads, their paint and railways lie on the ground as it is drawn (polish update): never under the
 * lawn on a hill, with every line, crossing and sleeper on top of the asphalt or ballast it is painted
 * on, and with no gap where one piece runs on into the next.
 */

const scenery = (name: string) => name.startsWith('regional');
const roadsOf = (w: ClientWorld) => new Drawn(new RoadRenderer(w).group, scenery);

const YELLOW = new Color('#f1cf63');
const WHITE = new Color('#f4f2ea');
const SLEEPER = new Color('#5a4a3b');
const styles = Object.values(ROAD_STYLES);
const surface = coloured(...styles.map((s) => s.asphalt));
/** Roads on the ground: bridges and viaducts stand clear of it (their railings are white too). */
const grounded = (w: ClientWorld, x: number, z: number) => {
  const hit = w.net.nearestSegment({ x, z }, 40);
  return !hit || !w.deck(hit.seg);
};

describe('roads on hills', () => {
  // Hill towns with roads that went under the grass: 16, 13 and 9 of them (the finder's count).
  for (const file of [
    'public/demo.citybloom',
    'public/scenarios/stadium.citybloom',
    'public/scenarios/resort.citybloom',
  ])
    it(`no road of ${file} is under the lawn, and no paint under the road`, () => {
      const w = savedWorld(file);
      const drawn = roadsOf(w);
      const paint = coloured(YELLOW, WHITE);
      const under: string[] = [];
      const hidden: string[] = [];
      let painted = 0;
      for (const t of drawn.tris) {
        if (t.n[1] < 0.3) continue;
        const isPaint = paint(t);
        const isRoad = surface(t);
        if (!isPaint && !isRoad) continue;
        for (const [x, y, z] of pointsOn(t)) {
          if (!onMap(x, z)) continue;
          if (isRoad) {
            const g = lawn(w.heights, x, z);
            if (y < g + 0.05) under.push(`${x.toFixed(1)},${z.toFixed(1)}: ${(g - y).toFixed(2)}`);
          } else if (grounded(w, x, z)) {
            painted++;
            const below = drawn.over(x, z, surface)[0];
            if (below !== undefined && below > y - 0.003)
              hidden.push(`${x.toFixed(1)},${z.toFixed(1)}: ${(below - y).toFixed(3)}`);
          }
        }
      }
      expect(under).toEqual([]);
      expect(painted).toBeGreaterThan(1000);
      expect(hidden).toEqual([]);
    });
});

describe('bends', () => {
  const types: RoadTypeId[] = ['dirt', 'street', 'avenue', 'boulevard', 'rail'];
  for (const type of types)
    it(`two ${type} pieces meet in one mitred edge, with no wedge of grass`, () => {
      // (A railway may turn only a little at a joint.)
      for (const deg of type === 'rail' ? [4, 8, 12] : [12, 20, 28]) {
        const sim = newSim({ seed: 'x' });
        sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
        sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5e6 });
        const c = connectPoint(sim);
        const at = { x: c.x + 300, z: c.z + 60 };
        const a = (deg * Math.PI) / 180;
        road(sim, [{ x: at.x - 100, z: at.z }, at], type);
        road(sim, [at, { x: at.x + 100 * Math.cos(a), z: at.z + 100 * Math.sin(a) }], type);
        const w = worldOf(sim);
        const drawn = roadsOf(w);
        const style = ROAD_STYLES[type];
        const half = ROAD_TYPES[type].width / 2 + ROAD_TYPES[type].sidewalk;
        // Walk across the joint on the line that halves the bend, and a little either side of it.
        const across = { x: Math.sin(a / 2), z: -Math.cos(a / 2) };
        const along = { x: Math.cos(a / 2), z: Math.sin(a / 2) };
        const bare: string[] = [];
        const doubled: string[] = [];
        for (let o = -half * 1.1; o < half * 1.1; o += 0.25)
          for (const s of [-3, -2, -1, -0.5, -0.05, 0.05, 0.5, 1, 2, 3]) {
            const dx = across.x * o + along.x * s;
            const dz = across.z * o + along.z * s;
            // How far off the middle of the piece on that side.
            const off = s < 0 ? Math.abs(dz) : Math.abs(dx * Math.sin(a) - dz * Math.cos(a));
            if (off > half - 0.05) continue;
            const x = at.x + dx;
            const z = at.z + dz;
            const over = drawn.over(x, z);
            const spot = `${type} ${deg}°: ${o.toFixed(2)} across, ${s} along`;
            if (!over.length) bare.push(spot);
            // The pavement and kerb of one piece lying over the carriageway of the other.
            if (
              style.sidewalkLift > style.lift &&
              off > style.medianHalf + 0.05 &&
              off < style.asphaltHalf - 0.05
            )
              if (over[0]! > lawn(w.heights, x, z) + (style.lift + style.sidewalkLift) / 2)
                doubled.push(spot);
          }
        expect(bare).toEqual([]);
        expect(doubled).toEqual([]);
      }
    });
});

describe('railways', () => {
  it('rails and sleepers run on over the city limit and every joint, evenly, on top of the ballast', () => {
    const sim = newSim({ seed: 'goods' });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5e6 });
    const link = sim.state.net.nodes.get(sim.state.railway!.connect)!;
    road(sim, [link, { x: 260, z: link.z }], 'rail');
    road(
      sim,
      [
        { x: 260, z: link.z },
        { x: 520, z: link.z + 40 },
      ],
      'rail',
    );
    const w = worldOf(sim);
    const drawn = roadsOf(w);
    const RAIL = coloured(new Color('#c8cbd0'));
    const ballast = coloured(ROAD_STYLES.rail.asphalt);
    // Along one rail over the first joint, and through the bend.
    const gaps: string[] = [];
    for (const seg of w.netState.segments.values()) {
      if (!isRail(seg.type)) continue;
      const curve = w.net.curve(seg.id);
      for (let s = 0.02; s < curve.length; s += 0.4) {
        const p = curve.pointAt(s);
        const t = curve.tangentAt(s);
        for (const off of [-2 - 0.72, -2 + 0.72, 2 - 0.72, 2 + 0.72]) {
          const x = p.x + t.z * off;
          const z = p.z - t.x * off;
          if (x < 0.5) continue; // off the map the ground is another mesh
          if (!drawn.over(x, z, RAIL).length) gaps.push(`${x.toFixed(1)},${z.toFixed(1)}`);
        }
      }
    }
    expect(gaps).toEqual([]);

    // The sleepers under one track, from the link's end on: as far apart over the joint as elsewhere.
    const z = link.z - 2;
    const is = coloured(SLEEPER);
    const starts: number[] = [];
    let on = true;
    for (let x = 1; x < 258; x += 0.02) {
      const now = drawn.over(x, z, is).length > 0;
      if (now && !on) starts.push(x);
      on = now;
    }
    const steps = starts.slice(1).map((x, i) => x - starts[i]!);
    expect(steps.length).toBeGreaterThan(200);
    expect(Math.max(...steps)).toBeLessThan(1.0);
    expect(Math.min(...steps)).toBeGreaterThan(0.8);

    // And none of them is under the ballast (`sleepers-missing`).
    let sleepers = 0;
    const buried: string[] = [];
    for (const t of drawn.tris) {
      if (!is(t)) continue;
      sleepers++;
      for (const [x, y, zz] of pointsOn(t)) {
        if (!onMap(x, zz)) continue;
        const below = drawn.over(x, zz, ballast)[0];
        if (below !== undefined && below > y - 0.003) buried.push(`${x.toFixed(1)},${zz.toFixed(1)}`);
      }
    }
    expect(sleepers).toBeGreaterThan(500);
    expect(buried).toEqual([]);
  });
});

describe('where a bridge or flyover comes down', () => {
  it('its road meets the junction with no slit of grass between them', () => {
    const sim = newSim();
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9e6 });
    const c = connectPoint(sim);
    const at = (x: number, z: number) => ({ x: c.x + x, z: c.z + z });
    // A highway over one street and under another, and a ramp off it (as in scripts/dev/roadtoolshot.mjs).
    road(sim, [at(250, -200), at(250, 420)], 'street');
    road(sim, [at(100, 300), at(760, 300)], 'motorway');
    road(sim, [at(560, 0), at(560, 460)], 'street');
    road(sim, [at(430, 300), at(470, 288), at(490, 200)], 'ramp');
    const w = worldOf(sim);
    expect([...w.netState.segments.keys()].some((id) => w.deck(id))).toBe(true);
    const renderer = new RoadRenderer(w);
    const drawn = new Drawn(renderer.group, scenery);
    const slits: string[] = [];
    let ends = 0;
    for (const [id, trims] of renderer.trims) {
      const seg = w.netState.segments.get(id)!;
      const curve = w.net.curve(id);
      const style = ROAD_STYLES[seg.type];
      trims.forEach((t, end) => {
        if (!t || !w.deck(id)) return;
        const at = end ? curve.length - t : t;
        const p = curve.pointAt(at);
        if (!onMap(p.x, p.z)) return;
        const dir = curve.tangentAt(at);
        ends++;
        for (let o = style.medianHalf + 0.3; o < style.asphaltHalf - 0.3; o += 0.4)
          for (const side of [-1, 1]) {
            const y = [-0.01, 0.01].map(
              (d) =>
                drawn.over(
                  p.x + dir.z * o * side + dir.x * d,
                  p.z - dir.x * o * side + dir.z * d,
                  surface,
                )[0] ?? -99,
            );
            if (Math.abs(y[0]! - y[1]!) > 0.025)
              slits.push(`${seg.type} ${o.toFixed(1)}: ${(y[0]! - y[1]!).toFixed(3)}`);
          }
      });
    }
    expect(ends).toBeGreaterThan(0);
    expect(slits).toEqual([]);
  });
});

import { Color } from 'three';
import { describe, expect, it } from 'vitest';
import type { ClientWorld } from '../src/client/world';
import type { RoadTypeId } from '../src/data/roads';
import { Footways } from '../src/render/footways';
import { INNER, LONG, OUTER, RoadShape, TRACK, type Line } from '../src/render/roadShape';
import { ROAD_STYLES } from '../src/render/roadStyle';
import { RoadRenderer } from '../src/render/roads';
import type { Sim } from '../src/sim/sim';
import type { Leg } from '../src/sim/systems/graph';
import { coloured, Drawn, worldOf } from './drawn';
import { connectPoint, newSim, road } from './helpers';

/**
 * Roads round their corners, as they are drawn and as they are used: a bend keeps its whole width, with its
 * kerb on the outside of it, and whoever goes round it stays on the road, or on the pavement.
 */

const asphalt = coloured(...Object.values(ROAD_STYLES).map((s) => s.asphalt));
const pavement = coloured(new Color('#cfc9bd'), new Color('#dcdedf'), new Color('#b4aea2'));
const TOWN = ['street', 'avenue', 'boulevard'] as const;

function city(): { sim: Sim; at: (x: number, z: number) => { x: number; z: number } } {
  const sim = newSim({ seed: 'models', preset: 'lakes' });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9e6 });
  const c = connectPoint(sim);
  return { sim, at: (x, z) => ({ x: c.x + x, z: c.z + z }) };
}

/** Two roads that meet at an angle, on their own: the one comes from the west, the other leaves `deg` round from it. */
function bend(one: RoadTypeId, two: RoadTypeId, deg: number) {
  const { sim, at } = city();
  const n = at(300, 200);
  const a = (deg * Math.PI) / 180;
  road(sim, [at(100, 200), n], one);
  road(sim, [n, { x: n.x - Math.cos(a) * 160, z: n.z + Math.sin(a) * 160 }], two);
  const world = worldOf(sim);
  const renderer = new RoadRenderer(world);
  return { world, n, drawn: new Drawn(renderer.group, (name) => name.startsWith('regional')) };
}

/** How far a point is past the kerbs of the roads there, and past the backs of their pavements (less than 0: within). */
function nearest(world: ClientWorld, x: number, z: number) {
  let kerb = Infinity;
  let back = Infinity;
  let middle = Infinity;
  for (const s of world.netState.segments.values()) {
    const { d } = world.net.curve(s.id).project({ x, z });
    kerb = Math.min(kerb, d - ROAD_STYLES[s.type].asphaltHalf);
    back = Math.min(back, d - ROAD_STYLES[s.type].totalHalf);
    middle = Math.min(middle, d - ROAD_STYLES[s.type].medianHalf);
  }
  return { kerb, back, median: middle <= 0.1 };
}

/**
 * Tells of every vehicle over the kerb and everyone off the pavement on the way from one road into another
 * (but for where they cross a road, if there is one to cross).
 */
function strays(
  drawn: Drawn,
  shape: RoadShape,
  feet: Footways,
  from: Leg,
  to: Leg,
  tell: (what: string) => void,
  crossing = false,
): void {
  for (const line of [INNER, OUTER, LONG] as Line[]) {
    const { pts } = shape.join(from, to, line);
    for (let i = 0; i + 3 < pts.length; i += 2) {
      const [x, z] = [pts[i]!, pts[i + 1]!];
      const [dx, dz] = [pts[i + 2]! - x, pts[i + 3]! - z];
      const len = Math.hypot(dx, dz) || 1;
      // Both sides of a car, which is a metre and three quarters wide.
      for (const w of [-0.87, 0.87]) {
        const p = [x - (dz / len) * w, z + (dx / len) * w] as const;
        if ((drawn.over(...p, asphalt)[0] ?? -99) > (drawn.over(...p, pavement)[0] ?? -98)) continue;
        tell(`a vehicle in lane ${line} over the kerb`);
      }
    }
  }
  for (const side of [1, -1] as const) {
    const way = feet.round(from, to, side)!;
    if (way.side !== side) continue;
    for (let i = 0; i + 3 < way.pts.length; i += 2) {
      if (crossing && way.over[i / 2 + 1]! >= 0) continue;
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const x = way.pts[i]! + (way.pts[i + 2]! - way.pts[i]!) * t;
        const z = way.pts[i + 1]! + (way.pts[i + 3]! - way.pts[i + 1]!) * t;
        if (!drawn.over(x, z, pavement).length) tell(`somebody off the pavement on side ${side}`);
      }
    }
  }
}

describe('a bend in the road', () => {
  for (const [one, two] of [...TOWN.map((t) => [t, t] as const), ['street', 'boulevard'] as const])
    it(`is as wide as its roads, with its kerb round the outside (${one} into ${two})`, () => {
      const wrong: string[] = [];
      for (const deg of [30, 45, 60, 75, 90, 110, 130]) {
        const { world, n, drawn } = bend(one, two, deg);
        const most = 1.6 * Math.max(ROAD_STYLES[one].totalHalf, ROAD_STYLES[two].totalHalf);
        let [out, on] = [0, 0];
        for (let x = -most; x <= most; x += 0.5)
          for (let z = -most; z <= most; z += 0.5) {
            const { kerb, back, median } = nearest(world, n.x + x, n.z + z);
            const [road, walk] = [asphalt, pavement].map((is) => drawn.over(n.x + x, n.z + z, is)[0] ?? -99);
            // (A road narrowing into another takes its width from both.)
            if (back > (one === two ? 0.3 : 2) && road! > -99) out++;
            if (one === two && kerb < -0.3 && !median && walk! > road!) on++;
          }
        if (out) wrong.push(`${deg} degrees: ${out / 4} m2 of asphalt out on the grass`);
        if (on) wrong.push(`${deg} degrees: ${on / 4} m2 of pavement in the carriageway`);
      }
      expect(wrong).toEqual([]);
    });

  it('keeps cars and buses on the road and people on the pavement, whichever way they go round', () => {
    const wrong: string[] = [];
    for (const type of TOWN)
      for (const deg of [30, 45, 60, 75, 90, 110, 130]) {
        const { world, drawn } = bend(type, type, deg);
        const shape = new RoadShape(world, () => 0);
        const feet = new Footways(world, shape);
        const [a, b] = [...world.netState.segments.values()].filter((s) => s.type === type);
        const legs = [a!, b!].map((s) => ({ seg: s.id, s0: 0, s1: world.net.curve(s.id).length }));
        const back = legs.map((l) => ({ seg: l.seg, s0: l.s1, s1: l.s0 }));
        for (const [name, from, to] of [
          ['one way', legs[0]!, legs[1]!],
          ['the other', back[1]!, back[0]!],
        ] as const) {
          strays(drawn, shape, feet, from, to, (what) => wrong.push(`${type} ${deg} ${name}: ${what}`));
        }
      }
    expect([...new Set(wrong)]).toEqual([]);
  });
});

describe('junctions with slanting roads', () => {
  it('keep their pavements off the road, sharp ones and ones close together', () => {
    const wrong: string[] = [];
    // Side streets into an avenue or a boulevard: how far along, which side, and at what slant.
    const plans: [string, 'avenue' | 'boulevard', [number, 1 | -1, number][]][] = [
      ['a sharp side street', 'avenue', [[200, 1, 30]]],
      [
        'a slanting crossroads',
        'avenue',
        [
          [200, 1, 40],
          [200, -1, 140],
        ],
      ],
      [
        'two 37 m apart, on one side',
        'avenue',
        [
          [200, 1, 60],
          [237, 1, 60],
        ],
      ],
      [
        'two 37 m apart, on either side',
        'avenue',
        [
          [200, 1, 45],
          [237, -1, 90],
        ],
      ],
      [
        'two 50 m apart on a boulevard',
        'boulevard',
        [
          [200, 1, 40],
          [250, 1, 40],
        ],
      ],
    ];
    for (const [name, main, sides] of plans) {
      const { sim, at } = city();
      road(sim, [at(0, 0), at(500, 0)], main);
      for (const [x, side, deg] of sides) {
        const a = (deg * Math.PI) / 180;
        road(sim, [at(x, 0), at(x + Math.cos(a) * 140, side * Math.sin(a) * 140)]);
      }
      const world = worldOf(sim);
      const drawn = new Drawn(new RoadRenderer(world).group, (n) => n.startsWith('regional'));
      let on = 0;
      for (let x = 150; x <= 330; x += 0.5)
        for (let z = -45; z <= 45; z += 0.5) {
          const p = at(x, z);
          const { kerb, median } = nearest(world, p.x, p.z);
          if (kerb > -0.3 || median) continue;
          const [way, walk] = [asphalt, pavement].map((is) => drawn.over(p.x, p.z, is)[0] ?? -99);
          if (walk! > way!) on++;
        }
      if (on) wrong.push(`${name}: ${on / 4} m2 of pavement in the carriageway`);
    }
    expect(wrong).toEqual([]);
  });
});

describe('two slanting junctions a little way apart', () => {
  it('have everybody on the pavement between them, and nobody over the kerb', () => {
    const wrong: string[] = [];
    for (const [main, deg, gap] of [
      ['street', 35, 30],
      ['avenue', 35, 40],
      ['avenue', 45, 30],
      ['boulevard', 45, 40],
    ] as const) {
      const { sim, at } = city();
      const a = (deg * Math.PI) / 180;
      road(sim, [at(0, 0), at(400, 0)], main);
      for (const x of [180, 180 + gap]) road(sim, [at(x, 0), at(x + Math.cos(a) * 140, Math.sin(a) * 140)]);
      const world = worldOf(sim);
      const drawn = new Drawn(new RoadRenderer(world).group, (n) => n.startsWith('regional'));
      const shape = new RoadShape(world, () => 0);
      const feet = new Footways(world, shape);
      let ways = 0;
      for (const n of world.netState.nodes.values()) {
        const segs = world.net.segmentsAt(n.id);
        if (segs.length < 3) continue;
        const legs = segs.map((id) => {
          const long = world.net.curve(id).length;
          return world.net.segment(id).a === n.id
            ? { seg: id, s0: 0, s1: long }
            : { seg: id, s0: long, s1: 0 };
        });
        for (const from of legs)
          for (const to of legs) {
            if (from === to) continue;
            ways++;
            const into = { seg: from.seg, s0: from.s1, s1: from.s0 };
            strays(
              drawn,
              shape,
              feet,
              into,
              to,
              (what) => wrong.push(`${main} ${deg}, ${gap} m: ${what}`),
              true,
            );
          }
      }
      expect(ways).toBe(12);
    }
    expect([...new Set(wrong)]).toEqual([]);
  });
});

describe('the corners of a slanting junction', () => {
  it('keep to the edges of its roads, off the gardens, with everybody inside them', () => {
    const wrong: string[] = [];
    for (const main of ['street', 'avenue', 'boulevard'] as const)
      for (const deg of [35, 50, 65, 80])
        for (const over of [false, true]) {
          const { sim, at } = city();
          const a = (deg * Math.PI) / 180;
          const end = (d: number) => at(200 + Math.cos(a) * d, Math.sin(a) * d);
          road(sim, [at(60, 0), at(340, 0)], main);
          road(sim, [end(over ? -120 : 0), end(120)]);
          const world = worldOf(sim);
          const drawn = new Drawn(new RoadRenderer(world).group, (n) => n.startsWith('regional'));
          const name = `${main} ${deg}${over ? ' across' : ''}`;
          let past = 0;
          for (let x = 140; x <= 260; x++)
            for (let z = -45; z <= 45; z++) {
              const p = at(x, z);
              const { kerb, back } = nearest(world, p.x, p.z);
              // (A kerb goes round a corner, the sharper the further off its point.)
              if (back > 1.5 && drawn.over(p.x, p.z, pavement).length) past++;
              if (kerb > 3 && drawn.over(p.x, p.z, asphalt).length) past++;
            }
          if (past) wrong.push(`${name}: ${past} m2 of road over the gardens`);
          const shape = new RoadShape(world, () => 0);
          const feet = new Footways(world, shape);
          const c = at(200, 0);
          const arms = [...world.netState.segments.values()].flatMap((s) => {
            const curve = world.net.curve(s.id);
            const [p, q] = [curve.pointAt(0), curve.pointAt(curve.length)];
            const [dp, dq] = [p, q].map((e) => Math.hypot(e.x - c.x, e.z - c.z)) as [number, number];
            if (Math.min(dp, dq) > 1) return [];
            return [
              dp < dq ? { seg: s.id, s0: 0, s1: curve.length } : { seg: s.id, s0: curve.length, s1: 0 },
            ];
          });
          expect(arms).toHaveLength(over ? 4 : 3);
          for (const from of arms)
            for (const to of arms) {
              if (from === to) continue;
              const into = { seg: from.seg, s0: from.s1, s1: from.s0 };
              strays(drawn, shape, feet, into, to, (what) => wrong.push(`${name}: ${what}`), true);
            }
        }
    expect([...new Set(wrong)]).toEqual([]);
  });
});

describe('the crossings of a slanting junction', () => {
  it('are painted on every road that has room for one, in however many pieces it was drawn', () => {
    const paint = coloured(new Color('#f4f2ea'));
    for (const [first, crossed] of [
      [45, true],
      [22, false],
    ] as const) {
      const { sim, at } = city();
      road(sim, [at(0, 0), at(300, 0)], 'avenue');
      // A road drawn by hand comes in pieces that run on into one another.
      const end = (d: number) => at(150 + d * Math.cos(0.9), d * Math.sin(0.9));
      road(sim, [end(0), end(first)]);
      road(sim, [end(first), end(140)]);
      const drawn = new Drawn(new RoadRenderer(worldOf(sim)).group, (n) => n.startsWith('regional'));
      const stripes = [];
      for (let d = 12; d < 40; d += 0.2)
        for (let o = -3; o <= 3; o += 0.2) {
          const p = end(d);
          const [x, z] = [p.x - Math.sin(0.9) * o, p.z + Math.cos(0.9) * o];
          if (drawn.over(x, z, paint).length) stripes.push(d);
        }
      expect(stripes.length > 100).toBe(crossed);
    }
  });
});

describe('the pavement of an avenue', () => {
  const { sim, at } = city();
  road(sim, [at(0, 0), at(300, 0)], 'avenue');
  /** How much of its pavement is there on one side of a junction, from 8 to 30 metres `way` of it. */
  const share = (x: number, side: 1 | -1, way: 1 | -1): number => {
    const drawn = new Drawn(new RoadRenderer(worldOf(sim)).group, (n) => n.startsWith('regional'));
    const off = ROAD_STYLES.avenue.asphaltHalf + 1.2;
    let there = 0;
    for (let d = 8; d < 30; d += 0.5) {
      const p = at(x + d * way, off * side);
      if (drawn.over(p.x, p.z, pavement).length) there += 0.5 / 22;
    }
    return there;
  };

  it('runs up to a square corner, though another road slants off across from it', () => {
    road(sim, [at(130, 0), at(200, 70)]);
    road(sim, [at(130, 0), at(130, -80)]);
    expect(share(130, -1, 1)).toBeCloseTo(1);
  });

  it('runs up to a railway that slants across it, and to a dirt road that slants off it', () => {
    road(sim, [at(10, -70), at(150, 70)], 'rail');
    road(sim, [at(220, 0), at(280, 60)], 'dirt');
    expect(share(80, 1, -1)).toBeCloseTo(1);
    expect(share(220, 1, -1)).toBeCloseTo(1);
  });
});

describe('a roundabout', () => {
  it('has its footway up to the kerbs of every road into it, and none of it in their mouths', () => {
    const { sim, at } = city();
    road(sim, [at(0, 0), at(700, 0)], 'avenue');
    // Arms at a slant, a bend up to one, a dirt road, and a mini one with square arms.
    road(sim, [at(150, 0), at(220, 90)]);
    road(sim, [at(150, 0), at(60, -80)]);
    road(sim, [at(300, 0), at(300, -120)]);
    road(sim, [at(240, -60), at(360, -60)]);
    road(sim, [at(420, 0), at(420, 200)]);
    road(sim, [at(420, 100), at(500, 160)], 'dirt');
    road(sim, [at(420, 100), at(370, 100), at(345, 150)]);
    for (const [x, z, radius] of [
      [150, 0, 20],
      [300, -60, 6],
      [420, 100, 16],
    ] as const)
      expect(sim.dispatch({ type: 'roundabout', at: at(x, z), radius }).ok).toBe(true);
    const world = worldOf(sim);
    const drawn = new Drawn(new RoadRenderer(world).group, (name) => name.startsWith('regional'));
    const wrong: string[] = [];
    let looked = 0;
    for (const n of world.netState.nodes.values()) {
      if (!n.roundabout) continue;
      const outer = n.roundabout + 4;
      const arms = world.net.segmentsAt(n.id).map((id) => ({
        curve: world.net.curve(id),
        hw: ROAD_STYLES[world.netState.segments.get(id)!.type].asphaltHalf,
      }));
      for (let k = 0; k < 720; k++) {
        const [c, s] = [Math.cos((k * Math.PI) / 360), Math.sin((k * Math.PI) / 360)];
        for (const r of [outer + 0.3, outer + 0.9, outer + 1.5]) {
          const [x, z] = [n.x + c * r, n.z + s * r];
          const out = Math.min(...arms.map((a) => a.curve.project({ x, z }).d - a.hw));
          const walk = drawn.over(x, z, pavement)[0] ?? -99;
          const way = drawn.over(x, z, asphalt)[0] ?? -99;
          if (out < -0.25 && !nearest(world, x, z).median && walk > way)
            wrong.push(`ring of ${n.roundabout}: pavement in the road at ${k / 2} degrees`);
          if (out > 0.25 && walk === -99)
            wrong.push(`ring of ${n.roundabout}: no pavement at ${k / 2} degrees`);
          looked++;
        }
      }
    }
    expect(looked).toBe(3 * 720 * 3);
    expect(wrong).toEqual([]);
  });

  it('has tram track wherever a tram goes over it', () => {
    const { sim, at } = city();
    road(sim, [at(0, 0), at(400, 0)], 'avenue');
    road(sim, [at(150, 0), at(210, 110)]);
    road(sim, [at(300, 0), at(300, 120)]);
    for (const [x, radius] of [
      [150, 20],
      [300, 12],
    ] as const)
      expect(sim.dispatch({ type: 'roundabout', at: at(x, 0), radius }).ok).toBe(true);
    for (const s of [...sim.state.net.segments.values()])
      if (s.type === 'street' || s.type === 'avenue') sim.dispatch({ type: 'setTram', seg: s.id, on: true });
    const world = worldOf(sim);
    const drawn = new Drawn(new RoadRenderer(world).group, (name) => name.startsWith('regional'));
    const track = coloured(new Color('#6b6f74'), new Color('#b7bac0'));
    const shape = new RoadShape(world, (seg, s, x, z) => world.roadHeight(seg, s, x, z));
    shape.refresh();
    let [ways, bare] = [0, 0];
    for (const n of world.netState.nodes.values()) {
      if (!n.roundabout) continue;
      const segs = world.net.segmentsAt(n.id);
      const leg = (id: number, into: boolean) => {
        const long = world.net.curve(id).length;
        return (world.netState.segments.get(id)!.b === n.id) === into
          ? { seg: id, s0: 0, s1: long }
          : { seg: id, s0: long, s1: 0 };
      };
      for (const a of segs)
        for (const b of segs) {
          const { pts } = shape.join(leg(a, true), leg(b, false), TRACK);
          for (let i = 0; i < pts.length; i += 2) if (!drawn.over(pts[i]!, pts[i + 1]!, track).length) bare++;
          ways++;
        }
    }
    expect(ways).toBe(18);
    expect(bare).toBe(0);
  });
});

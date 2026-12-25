import { describe, expect, it } from 'vitest';
import { challengeFor, LANDS_WEEK } from '../src/data/challenges';
import { CIVIC } from '../src/data/civic';
import { ROAD_TYPES, roadHalfWidth, type RoadTypeId } from '../src/data/roads';
import { HEIGHT_RES, HEIGHT_STEP, SHORE_HEIGHT } from '../src/data/world';
import type { CommandResult } from '../src/sim/commands';
import type { Vec2 } from '../src/sim/geom';
import { Sim } from '../src/sim/sim';
import { mapFromGenerator, packHeights, unpackHeights } from '../src/sim/terrain/customMap';
import { roadsidePose } from '../src/sim/world/civic';
import { ringOuter } from '../src/sim/world/roundabout';
import { newSim } from './helpers';

/** A city whose ground is `height`, with everything open to it. */
function cityOn(height: (x: number, z: number) => number, opts: Parameters<typeof Sim.create>[0] = {}): Sim {
  const map = mapFromGenerator('roads', 'river', 'Roads', true);
  const h = unpackHeights(map.heights);
  for (let j = 0; j < HEIGHT_RES; j++)
    for (let i = 0; i < HEIGHT_RES; i++) h[j * HEIGHT_RES + i] = height(i * HEIGHT_STEP, j * HEIGHT_STEP);
  const sim = Sim.create(
    { cityName: 'Roads', disasters: false, ...opts },
    { ...map, heights: packHeights(h) },
  );
  sim.testMode = true;
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 50_000_000 });
  return sim;
}

const at = (x: number, z: number): Vec2 => ({ x, z });
const lay = (sim: Sim, road: RoadTypeId, ...points: Vec2[]): CommandResult =>
  sim.dispatch({ type: 'buildRoad', road, points });
const why = (r: CommandResult) => (r.ok ? 'built' : r.reason);

/** A road built, or the test ends here; the ids of its pieces. */
function built(r: CommandResult): number[] {
  if (!r.ok) throw new Error(r.reason);
  return r.created!;
}

/** `def` beside a road, `s` metres along it. */
function beside(sim: Sim, def: string, seg: number, s: number, side: 1 | -1 = 1): number {
  const pose = roadsidePose(sim.net, seg, s, side, CIVIC.get(def)!.d);
  return built(sim.dispatch({ type: 'placeBuilding', def, ...pose }))[0]!;
}

/** The city as one playing a weekly challenge from before week 56, whose runs keep the rules they began with. */
function inOldChallenge(sim: Sim): Sim {
  const def = challengeFor(LANDS_WEEK - 1);
  sim.state.options.challenge = def;
  sim.state.scenario = { id: def.id, start: 0, status: 'playing', stars: 0, end: -1, reason: '', held: [] };
  return sim;
}

describe('roads and the civic buildings in their way', () => {
  const IN_THE_WAY = 'A civic building is in the way';

  it('no road or railway goes through one, and the refusal says where', () => {
    for (const def of ['coal', 'primary', 'clinic', 'firestation']) {
      const sim = cityOn(() => 6);
      const [street] = built(lay(sim, 'street', at(500, 600), at(860, 600)));
      const c = sim.state.civics.get(beside(sim, def, street!, 180))!;
      const before = sim.hash();
      for (const road of ['dirt', 'street', 'avenue', 'motorway', 'rail'] as const) {
        // (Through its back rooms, clear of the street it faces.)
        const z = c.z - CIVIC.get(def)!.d / 2 + 2;
        const r = lay(sim, road, at(c.x - 200, z), at(c.x + 200, z));
        expect(why(r), `${road} through ${def}`).toBe(IN_THE_WAY);
        const spot = r.ok ? undefined : r.at;
        expect(Math.hypot(spot!.x - c.x, spot!.z - c.z)).toBeLessThan(CIVIC.get(def)!.w + 10);
      }
      // Out of the road it faces and in at its door.
      expect(why(lay(sim, 'street', at(c.x + 3, 600), at(c.x + 3, c.z - 100)))).toBe(IN_THE_WAY);
      expect(sim.hash()).toBe(before);
    }
  });

  it('roads run past its front, along its side and behind it, and set off from the road it faces', () => {
    const sim = cityOn(() => 6);
    const [street] = built(lay(sim, 'street', at(500, 600), at(860, 600)));
    const id = beside(sim, 'firestation', street!, 180);
    const c = sim.state.civics.get(id)!;
    const { w, d } = CIVIC.get('firestation')!;
    // The road it faces, taken up and laid again.
    built(
      sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: street! } }) &&
        lay(sim, 'street', at(500, 600), at(860, 600)),
    );
    expect(sim.state.civics.get(id)!.access).toBeTruthy();
    // Close by it on both sides, and behind.
    const clear = roadHalfWidth('street');
    built(lay(sim, 'street', at(c.x - w / 2 - clear, 600), at(c.x - w / 2 - clear, c.z - 120)));
    built(lay(sim, 'street', at(c.x + w / 2 + clear, 600), at(c.x + w / 2 + clear, c.z - 120)));
    built(
      lay(
        sim,
        'street',
        at(c.x - w / 2 - clear, c.z - d / 2 - clear),
        at(c.x + w / 2 + clear, c.z - d / 2 - clear),
      ),
    );
    // A wide road from the street's middle, away from the building: only its rounded end came near.
    built(lay(sim, 'boulevard', at(c.x, 600), at(c.x, 760)));
    expect(sim.state.civics.size).toBe(1);
  });

  it('a deck passes over one it clears, and not through one it doesn’t', () => {
    // A valley 30 m deep across the road's way, wide enough to stand in.
    const sim = cityOn((x) => 40 - 30 * Math.max(0, Math.min(1, 2.6 - Math.abs(x - 700) / 50)));
    const [street] = built(lay(sim, 'street', at(700, 400), at(700, 560)));
    beside(sim, 'solar', street!, 100);
    const c = [...sim.state.civics.values()][0]!;
    const r = lay(sim, 'motorway', at(510, c.z), at(890, c.z));
    expect(why(r)).toBe('built');
    sim.dispatch({ type: 'undo' });
    sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: c.id } });
    beside(sim, 'coal', street!, 80);
    expect(why(lay(sim, 'motorway', at(510, c.z), at(890, c.z)))).toBe(IN_THE_WAY);
  });

  it('one that has a road through it already stands, and its road can be taken away and brought back', () => {
    // As a city from before this has it: built while the old rule stood.
    const sim = inOldChallenge(cityOn(() => 6));
    const [street] = built(lay(sim, 'street', at(500, 600), at(860, 600)));
    const c = sim.state.civics.get(beside(sim, 'coal', street!, 180))!;
    const [through] = built(lay(sim, 'street', at(c.x - 150, c.z), at(c.x + 150, c.z)));
    delete sim.state.options.challenge;
    sim.state.scenario = null;
    const loaded = Sim.fromSave(sim.save());
    expect(loaded.state.net.segments.has(through!)).toBe(true);
    built(loaded.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: through! } }));
    expect(loaded.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(loaded.state.net.segments.has(through!)).toBe(true);
    expect(why(lay(loaded, 'street', at(c.x + 9, c.z), at(c.x + 9, c.z - 100)))).toBe(IN_THE_WAY);
  });
});

describe('roads beside the water', () => {
  /** The street's own height above the ground under it, at its highest. */
  const air = (sim: Sim, id: number) => {
    const c = sim.net.curve(id);
    let most = 0;
    for (let s = 0; s <= c.length; s += 2) {
      const p = c.pointAt(s);
      most = Math.max(most, sim.roadHeightAt(id, s, p.x, p.z) - sim.terrain.heightAt(p.x, p.z));
    }
    return most;
  };

  it('a street planned on dry land along a river is built on it, not on a bridge', () => {
    // (Both came out 6 m in the air on the first map a new player sees: the cutting beside the bank let the water in.)
    for (const [a, b] of [
      [at(1534, 392), at(1442, 192)],
      [at(1225, 381), at(1452, 477)],
    ] as const) {
      const sim = newSim();
      sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
      const r = lay(sim, 'street', a, b);
      const [id] = built(r);
      const { earth, viaduct } = (r.info as { grade: { earth: { cut: number }; viaduct: number } }).grade;
      expect(viaduct).toBe(0);
      expect(earth.cut, 'it is still graded').toBeGreaterThan(50);
      expect(sim.deck(id!)).toBeNull();
      expect(air(sim, id!)).toBe(0);
      expect(sim.net.curve(id!).length).toBeGreaterThan(200);
    }
  });

  it('and one that ends at the shore ends on it', () => {
    // A bank falling to a lake between two height samples: dry at x 600, wet at 608.
    const sim = cityOn((x) => (x > 600 ? -3 : 2 + (600 - x) * 0.05));
    const h = (x: number) => sim.terrain.heightAt(x, 600);
    const [id] = built(lay(sim, 'street', at(480, 600), at(602, 600)));
    expect(sim.deck(id!)).toBeNull();
    expect(h(602)).toBeGreaterThanOrEqual(SHORE_HEIGHT);
  });

  it('one let go a little past the shore is told so, not what a bridge needs', () => {
    const sim = cityOn((x) => (x > 600 && x < 900 ? -3 : 3));
    for (const road of ['street', 'dirt'] as const) {
      expect(why(lay(sim, road, at(480, 600), at(620, 600)))).toMatch(
        /^It ends in the water: stop at the shore/,
      );
      expect(why(lay(sim, road, at(620, 600), at(480, 600)))).toMatch(/^It ends in the water/);
    }
    // Right across, it is a bridge's own trouble again.
    expect(why(lay(sim, 'street', at(560, 600), at(1000, 600)))).toMatch(
      /^(Too far for a bridge|A bridge needs)/,
    );
  });

  it('a road that stands there already keeps out of the water when the ground beside it is cut', () => {
    // A steep bank, a dirt road at its foot and a wide street dug in above it.
    const sim = cityOn((x) => (x > 600 ? -1 : 14 + Math.max(0, 590 - x) * 0.12));
    const [track] = built(lay(sim, 'dirt', at(605.8, 480), at(605.8, 720)));
    expect(sim.deck(track!)).toBeNull();
    built(lay(sim, 'boulevard', at(585.5, 480), at(585.5, 720)));
    expect(sim.deck(track!)).toBeNull();
  });

  it('a weekly challenge from before keeps the roads its runs were recorded with', () => {
    const sim = inOldChallenge(newSim());
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
    const [id] = built(lay(sim, 'street', at(1534, 392), at(1442, 192)));
    expect(sim.deck(id!)).not.toBeNull();
  });
});

describe('changing a road to another type', () => {
  const change = (sim: Sim, seg: number, road: RoadTypeId) =>
    sim.dispatch({ type: 'upgradeRoad', seg, road });
  /** A lake 100 m across between two shores a metre up. */
  const lake = () => cityOn((x) => (x > 600 && x < 700 ? -6 : 1));

  it('a street under a city highway takes any width there is room for, and the highway stays clear of it', () => {
    for (const to of ['avenue', 'boulevard', 'dirt'] as const) {
      const sim = cityOn(() => 6);
      const [street] = built(lay(sim, 'street', at(712, 200), at(712, 590)));
      const over = built(lay(sim, 'motorway', at(500, 400), at(880, 400)))[0]!;
      const above = () => {
        const s = sim.net.curve(over).project(at(712, 400)).s;
        return sim.roadHeightAt(over, s, 712, 400) - sim.terrain.heightAt(712, 400);
      };
      const was = above();
      expect(why(change(sim, street!, to)), to).toBe('built');
      expect(above()).toBeGreaterThanOrEqual(was - 0.01);
    }
  });

  it('under one on a hillside the ground isn’t graded up into the deck', () => {
    // A dip the street goes down into, where a wider road's gentler grade would fill the ground.
    const sim = cityOn((_, z) => 12 + 6 * Math.min(1, Math.abs(z - 400) / 60));
    const [street] = built(lay(sim, 'street', at(712, 200), at(712, 590)));
    const over = built(lay(sim, 'motorway', at(500, 400), at(880, 400)))[0]!;
    const room = (z: number) => {
      const s = sim.net.curve(over).project(at(712, z)).s;
      return sim.roadHeightAt(over, s, 712, z) - sim.terrain.heightAt(712, z);
    };
    const was = [-8, 0, 8].map((d) => room(400 + d));
    const r = change(sim, street!, 'boulevard');
    if (r.ok)
      for (const [k, d] of [-8, 0, 8].entries()) expect(room(400 + d)).toBeGreaterThan(was[k]! - 0.02);
    else expect(r.reason).toMatch(/viaduct|Too steep/);
  });

  it('but one that runs beside another road, close by, still has no room', () => {
    const sim = cityOn(() => 6);
    const [street] = built(lay(sim, 'street', at(500, 400), at(800, 400)));
    built(lay(sim, 'street', at(500, 415), at(800, 415)));
    expect(why(change(sim, street!, 'boulevard'))).toBe('Not enough room to widen here');
    expect(why(change(sim, street!, 'dirt'))).toBe('built');
  });

  it('a wider bridge costs what it costs to build, over the water too', () => {
    const pts = [at(500, 400), at(800, 400)] as const;
    const cost = (r: CommandResult) => (built(r), r.ok ? r.cost : 0);
    const once = cost(lay(lake(), 'avenue', ...pts));
    const sim = lake();
    const street = lay(sim, 'street', ...pts);
    const more = change(sim, built(street)[0]!, 'avenue');
    expect(cost(street) + cost(more)).toBe(once);
    // (No money back for a narrower one, as ever.)
    expect(cost(change(sim, built(street)[0]!, 'street'))).toBe(0);
  });

  it('it can’t become what the road tool won’t build: dirt over water, a boulevard over the rails', () => {
    const sim = lake();
    const [bridge] = built(lay(sim, 'street', at(500, 400), at(800, 400)));
    expect(why(change(sim, bridge!, 'dirt'))).toBe("Dirt roads can't cross water: use a street or wider");
    const flat = cityOn(() => 6);
    built(lay(flat, 'rail', at(500, 400), at(880, 400)));
    const halves = built(lay(flat, 'street', at(700, 250), at(700, 550)));
    expect(halves.length).toBe(2);
    expect(why(change(flat, halves[0]!, 'boulevard'))).toMatch(
      /^A boulevard can't cross a railway on the level/,
    );
    expect(why(change(flat, halves[0]!, 'avenue'))).toBe('built');
  });

  it('nor run over a roundabout too small for it, and neither does a new road', () => {
    const sim = cityOn(() => 6);
    const arms = [
      ...built(lay(sim, 'street', at(500, 400), at(800, 400))),
      ...built(lay(sim, 'street', at(650, 400), at(650, 550))),
    ];
    const node = [...sim.state.net.nodes.values()].find((n) => Math.hypot(n.x - 650, n.z - 400) < 1)!.id;
    built(sim.dispatch({ type: 'roundabout', node, radius: 6 }));
    const arm = arms.find((id) => sim.state.net.segments.has(id))!;
    const small = 'The roundabout here is too small for a boulevard: take it out first';
    expect(why(change(sim, arm, 'boulevard'))).toBe(small);
    expect(why(lay(sim, 'boulevard', at(650, 400), at(650, 250)))).toBe(small);
    expect(why(lay(sim, 'street', at(650, 400), at(650, 250)))).toBe('built');
    expect(why(change(sim, arm, 'dirt'))).toBe('built');
    // Taken out and asked for again, the ring is as big as the road needs.
    expect(sim.dispatch({ type: 'removeRoundabout', node }).ok).toBe(true);
    expect(why(change(sim, sim.net.segmentsAt(node)[0]!, 'boulevard'))).toBe('built');
    expect(why(sim.dispatch({ type: 'roundabout', node, radius: 6 }))).toBe('built');
    expect(sim.net.node(node).roundabout).toBe(13);
  });

  it('a weekly challenge from before keeps the old rules and prices', () => {
    const sim = inOldChallenge(lake());
    const street = lay(sim, 'street', at(500, 400), at(800, 400));
    const more = sim.preview({ type: 'upgradeRoad', seg: built(street)[0]!, road: 'avenue' });
    expect(more.ok && more.cost).toBe(
      Math.round(300 * (ROAD_TYPES.avenue.costPerMetre - ROAD_TYPES.street.costPerMetre)),
    );
    expect(why(change(sim, built(street)[0]!, 'dirt'))).toBe('built');
  });
});

describe('roundabouts and the ground they lie on', () => {
  const ring = (sim: Sim, x: number, z: number, radius?: number) =>
    sim.dispatch({ type: 'roundabout', at: { x, z }, ...(radius ? { radius } : {}) });

  it('none goes on a bridge or its ramps, nor on a viaduct', () => {
    const sim = cityOn((x) => (x > 600 && x < 700 ? -6 : 1));
    built(lay(sim, 'street', at(460, 400), at(840, 400)));
    for (const x of [650, 590, 720])
      expect(why(ring(sim, x, 400)), `at ${x}`).toBe("A roundabout can't go on a bridge");
    expect(why(ring(sim, 490, 400))).toBe('built');
    const flat = cityOn(() => 6);
    built(lay(flat, 'rail', at(700, 250), at(700, 550)));
    const over = built(lay(flat, 'boulevard', at(510, 400), at(890, 400)));
    expect(over.length).toBe(1);
    expect(why(ring(flat, 672, 400))).toBe("A roundabout can't go on a bridge");
    expect(why(ring(flat, 540, 400))).toBe('built');
  });

  it('beside the shore it is a smaller one, or none', () => {
    const sim = cityOn((x) => (x > 640 ? -6 : 1));
    built(lay(sim, 'avenue', at(620, 250), at(620, 550)));
    const wide = ring(sim, 620, 400, 24);
    expect(why(wide)).toBe('No room for a roundabout: the ring would stand in the water');
    built(ring(sim, 620, 400));
    const node = [...sim.state.net.nodes.values()].find((n) => n.roundabout)!;
    const outer = ringOuter(node.roundabout!);
    for (let k = 0; k < 64; k++) {
      const [x, z] = [Math.cos((k * Math.PI) / 32), Math.sin((k * Math.PI) / 32)];
      expect(sim.terrain.heightAt(node.x + x * outer, node.z + z * outer)).toBeGreaterThanOrEqual(
        SHORE_HEIGHT,
      );
    }
  });

  it('no civic building is put on the ring', () => {
    const sim = cityOn(() => 6);
    const [street] = built(lay(sim, 'street', at(500, 600), at(860, 600)));
    const spot = (def: string, s: number, side: 1 | -1) =>
      ({
        type: 'placeBuilding',
        def,
        ...roadsidePose(sim.net, street!, s, side, CIVIC.get(def)!.d),
      }) as const;
    const beside = ['clinic', 'wind', 'police', 'park_small'].map((def) => spot(def, 180 + 14, 1));
    for (const cmd of beside) expect(why(sim.preview(cmd))).toBe('built');
    built(ring(sim, 680, 600, 24));
    for (const cmd of beside) {
      const { def } = cmd;
      expect(why(sim.preview(cmd)), def).toBe('Overlaps a road');
      const far = { ...cmd, x: cmd.x + ringOuter(24) + CIVIC.get(def)!.w / 2 - 13 };
      expect(why(sim.preview(far)), `${def} clear of it`).toBe('built');
    }
    // Neither is one moved there.
    const id = built(sim.dispatch({ ...beside[0]!, x: 560 }))[0]!;
    const { x, z, angle, side } = beside[0]!;
    expect(why(sim.preview({ type: 'moveBuilding', id, x, z, angle, side }))).toBe('Overlaps a road');
  });

  it('a weekly challenge from before has them where it had them', () => {
    const sim = inOldChallenge(cityOn((x) => (x > 600 && x < 700 ? -6 : 1)));
    built(lay(sim, 'street', at(460, 400), at(840, 400)));
    expect(why(ring(sim, 650, 400))).toBe('built');
  });
});

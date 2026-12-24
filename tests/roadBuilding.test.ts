import { describe, expect, it } from 'vitest';
import { challengeFor, LANDS_WEEK } from '../src/data/challenges';
import { CIVIC } from '../src/data/civic';
import { roadHalfWidth, type RoadTypeId } from '../src/data/roads';
import { HEIGHT_RES, HEIGHT_STEP } from '../src/data/world';
import type { CommandResult } from '../src/sim/commands';
import type { Vec2 } from '../src/sim/geom';
import { Sim } from '../src/sim/sim';
import { mapFromGenerator, packHeights, unpackHeights } from '../src/sim/terrain/customMap';
import { roadsidePose } from '../src/sim/world/civic';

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

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CIVIC } from '../../src/data/civic';
import { lifeReady } from '../../src/data/cityLife';
import { ZONE_R } from '../../src/data/zones';
import { decodeSave } from '../../src/sim/saveBytes';
import { Sim } from '../../src/sim/sim';
import { checksum, differingParts, partHashes } from '../../src/sim/sync';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../../src/sim/time';
import type { Command } from '../../src/sim/commands';
import type { Query } from '../../src/sim/protocol';
import { roadsidePose } from '../../src/sim/world/civic';
import { newSim, placeAlong } from '../helpers';
import { allTheSand, lifeTown } from '../lifeTown';
import { riverTown } from '../waterTown';

/**
 * Two players in one city never look at it alike: one's page draws every tick and asks about everything,
 * another's phone catches up on an hour at a time without drawing once. What a page reads is worked out
 * when it is first asked for and kept, so a thing kept from the wrong moment would be a city of its own.
 */

/** A copy of a city, as a player joining it has it. */
const copy = (sim: Sim): Sim => {
  const s = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('', true))) as ReturnType<Sim['save']>);
  s.testMode = true;
  return s;
};

/** Everything a page can ask of a city, each with something of the city's to ask about. */
function questions(sim: Sim): Query[] {
  const s = sim.state;
  const homes = [...s.buildings.values()].filter((b) => b.pop > 0);
  const maps = [
    ...['power', 'water', 'sewage', 'garbage', 'groundwater', 'groundPollution', 'landValue', 'resources'],
    ...['fire', 'police', 'health', 'education', 'park', 'crime', 'happiness', 'wealth', 'traffic'],
    ...['airPollution', 'eduLevel', 'transit', 'noise', 'region', 'radiation'],
  ];
  const c = [...s.civics.values()];
  const [x, z] = [homes[0]!.x, homes[0]!.z];
  return [
    ...(['summary', 'budget', 'supply', 'chronicle', 'advisors', 'districts'] as const).map((type) => ({
      type,
    })),
    ...(['festivals', 'water', 'stickers', 'fallout', 'regionReport'] as const).map((type) => ({ type })),
    { type: 'thoughts', count: 5 },
    ...homes
      .filter((_, i) => i % 97 === 0)
      .flatMap((b) => [
        { type: 'home' as const, id: b.id },
        { type: 'building' as const, id: b.id },
      ]),
    ...c
      .filter((v, i) => i % 9 === 0 || /pier|marina|stadium|bus/.test(v.def))
      .map((v) => ({ type: 'civic' as const, id: v.id })),
    ...maps.map((map) => ({ type: 'overlay', map }) as Query),
    { type: 'coveragePreview', def: 'firestation', x, z, angle: 0, side: 1 },
    ...(['fire', 'police', 'health', 'education', 'park'] as const).map((kind) => ({
      type: 'coverageRoads' as const,
      kind,
    })),
  ];
}

/**
 * Run both on, the one drawn every tick and the other never, with commands given at their hours; `ask`:
 * the drawn one's page has every panel and map open, and tries things out before each hour.
 */
function sideBySide(
  sim: Sim,
  hours: number,
  at: Record<number, Command | Command[]>,
  ask = false,
): { drawn: Sim; blind: Sim } {
  const drawn = copy(sim);
  const blind = copy(sim);
  for (let h = 0; h < hours; h++) {
    if (ask) {
      for (const cmd of Object.values(at).flat()) drawn.preview(cmd);
      for (const q of questions(drawn)) drawn.query(q);
    }
    for (const cmd of [at[h] ?? []].flat())
      for (const s of [drawn, blind])
        expect(s.dispatch(cmd), `hour ${h}: ${cmd.type}`).toMatchObject({ ok: true });
    for (let t = 0; t < TICKS_PER_HOUR; t++) {
      drawn.step();
      drawn.collectFrame();
    }
    blind.advance(TICKS_PER_HOUR);
    expect(checksum(blind), `hour ${h}: ${differingParts(partHashes(drawn), partHashes(blind)).join()}`).toBe(
      checksum(drawn),
    );
  }
  return { drawn, blind };
}

/** A river town with a bus line through it and a ferry across, grown for a while. */
function busyTown(): Sim {
  const sim = newSim({ seed: 'd', preset: 'river', disasters: false });
  const town = riverTown(sim);
  if (lifeReady('water')) town.piers();
  const streets = [...sim.state.net.segments.values()].filter((s) => s.type === 'street').map((s) => s.id);
  for (const id of streets)
    try {
      placeAlong(sim, 'busdepot', id);
      break;
    } catch {
      /* the next */
    }
  for (const id of streets) {
    const c = sim.net.curve(id);
    const p = c.pointAt(c.length / 2);
    sim.dispatch({ type: 'placeStop', x: p.x, z: p.z });
  }
  sim.advance(2 * TICKS_PER_MONTH);
  return sim;
}

describe('what a page reads never changes the city', () => {
  const town = busyTown();

  it('(the town has buses, and a ferry with City Life)', () => {
    const modes = new Set(town.lines().map((l) => l.mode));
    expect(modes).toContain('bus');
    expect([...town.state.transit.riders.values()].some((n) => n > 0)).toBe(true);
    if (lifeReady('water')) expect(modes).toContain('ferry');
  });

  it('transit funding changed between two rounds of traffic runs the same boats and buses on both', () => {
    const at: Record<number, Command> = {};
    for (let h = 1; h < 30; h += 3)
      at[h] = { type: 'setFunding', dept: 'transit', pct: [50, 150, 100][Math.floor(h / 3) % 3]! };
    sideBySide(town, 30, at);
  });

  it('snow on the roads, and the roads’ funding, slow the buses the same on both', () => {
    sideBySide(town, 36, {
      1: { type: 'cheat', cheat: 'weather', kind: 'snow', strength: 1, hours: 24 },
      7: { type: 'setFunding', dept: 'roads', pct: 50 },
      19: { type: 'setFunding', dept: 'roads', pct: 120 },
    });
  });

  it('an airport moved is heard where it stands on both, whoever asked about the noise before', () => {
    const sim = Sim.fromSave(decodeSave(readFileSync('public/demo.citybloom')));
    sim.testMode = true;
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
    // The places for it with the most homes in earshot.
    const homes = [...sim.state.buildings.values()].filter((b) => b.zone === ZONE_R);
    const spots = [...sim.state.net.segments.values()]
      .flatMap((g) =>
        ([1, -1] as const).map((side) =>
          roadsidePose(sim.net, g.id, sim.net.curve(g.id).length / 2, side, CIVIC.get('airport')!.d),
        ),
      )
      .filter((at) => sim.preview({ type: 'placeBuilding', def: 'airport', ...at }).ok)
      .map((at) => ({ at, near: homes.filter((b) => Math.hypot(b.x - at.x, b.z - at.z) < 600).length }))
      .sort((a, b) => b.near - a.near);
    const placed = sim.dispatch({ type: 'placeBuilding', def: 'airport', ...spots[0]!.at });
    const id = placed.ok ? placed.created![0]! : 0;
    sim.advance(TICKS_PER_HOUR * 6 - (sim.tick % (TICKS_PER_HOUR * 3)));
    const to = spots.find(({ at }) => sim.preview({ type: 'moveBuilding', id, ...at }).ok)!.at;
    const move: Command = { type: 'moveBuilding', id, ...to };
    const back: Command = { type: 'moveBuilding', id, ...spots[0]!.at };
    const { drawn } = sideBySide(sim, 7, { 0: move, 3: back }, true);
    // And a city saved and opened again hears what the one that was saved does.
    expect(drawn.dispatch(move).ok).toBe(true);
    const opened = copy(drawn);
    drawn.advance(TICKS_PER_HOUR * 3);
    opened.advance(TICKS_PER_HOUR * 3);
    expect(differingParts(partHashes(drawn), partHashes(opened))).toEqual([]);
  });

  it.runIf(lifeReady('festivals') && lifeReady('water'))(
    'a town with everything of City Life in it, every panel and map open, for four months',
    () => {
      const { sim, stadium, piers, beach } = lifeTown('public/demo.citybloom');
      expect([stadium, piers.length, beach > 40]).toEqual([expect.any(Number), 2, true]);
      const sand = allTheSand(sim);
      const { drawn } = sideBySide(
        sim,
        4 * 24,
        {
          2: { type: 'paintBeach', on: false, area: (sand[0] as never as { area: never }).area },
          5: { type: 'undo' },
          6: { type: 'cheat', cheat: 'weather', kind: 'snow', strength: 1, hours: 20 },
          9: { type: 'setFunding', dept: 'transit', pct: 50 },
          14: { type: 'setFestival', festival: 'blossom', size: 'small' },
          28: { type: 'cheat', cheat: 'weather', kind: 'heat', strength: 1, hours: 30 },
          33: { type: 'cheat', cheat: 'festival', festival: 'newyear', size: 'big' },
          60: { type: 'setClub', size: 'small' },
          70: { type: 'bulldoze', target: { kind: 'civic', id: piers[1]! } },
          73: { type: 'undo' },
        },
        true,
      );
      expect(drawn.state.festivals!.season!.results.length).toBeGreaterThan(1);
      expect(Object.keys(drawn.state.festivals!.last).length).toBeGreaterThan(1);
    },
    300_000,
  );
});

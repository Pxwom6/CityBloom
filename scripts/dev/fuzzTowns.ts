/** The towns `fuzz.ts` plays: every land, at war and at peace, in a region, with rails, boats and matches, big and small. */
import { readFileSync, readdirSync } from 'node:fs';
import { ferryTown } from '../../tests/ferryTown';
import { freightTown } from '../../tests/freightTown';
import { buildTown, newSim, placeAlong, serveTown } from '../../tests/helpers';
import { lifeTown } from '../../tests/lifeTown';
import { trainCorridor, tramCorridor } from '../../tests/railTown';
import { desertTown, seasideTown } from '../../tests/seasideTown';
import { stadiumTown } from '../../tests/stadiumTown';
import { armAda, armSam, friend, liveTown, regionOf } from '../../tests/war/liveTown';
import { labTown } from '../../tests/war/researchTown';
import { unitTown } from '../../tests/war/unitTown';
import { connectPoint } from '../../tests/helpers';
import { challengeFor, challengeOptions } from '../../src/data/challenges';
import { FESTIVAL_IDS } from '../../src/data/festivals';
import { MATCH } from '../../src/data/match';
import { SCENARIOS } from '../../src/data/scenarios';
import { ALL_PRESETS, type MapPreset } from '../../src/data/world';
import { TIER_KEYS } from '../../src/data/research';
import { UNIT_DEFS } from '../../src/data/war';
import { decodeSave } from '../../src/sim/saveBytes';
import type { Command } from '../../src/sim/commands';
import { CHALLENGE_TOWN } from '../../src/sim/runReplay';
import { Sim } from '../../src/sim/sim';
import { mapFromGenerator } from '../../src/sim/terrain/customMap';
import { TICKS_PER_MONTH } from '../../src/sim/time';

const file = (path: string) => (): Sim => {
  const sim = Sim.fromSave(decodeSave(readFileSync(path)));
  sim.testMode = true;
  return sim;
};

const rich = (sim: Sim): Sim => {
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
  return sim;
};

/** The first town on a land, a few months old; as much of it as the land has room for. */
function plain(preset: MapPreset, opts: Parameters<typeof newSim>[0] = {}): Sim {
  for (const seed of ['fuzz', 'fuzz2', 'fuzz3', 'citybloom', 'isle1', 'dust137', 'cove41', 'big', 'hill']) {
    const sim = newSim({ seed, preset, ...opts });
    try {
      buildTown(sim, { length: 400, streets: 3 });
      serveTown(sim);
    } catch {
      continue;
    }
    sim.advance(4 * TICKS_PER_MONTH);
    if (sim.state.totals.population < 100) continue;
    return rich(sim);
  }
  throw new Error(`no first town on ${preset}`);
}

/** All its festivals and its team. */
function festive(sim: Sim): Sim {
  for (const festival of FESTIVAL_IDS) sim.dispatch({ type: 'setFestival', festival, size: 'big' });
  sim.dispatch({ type: 'setClub', size: 'big' });
  return sim;
}

/** Every base and everything the labs make, in a town at war. */
function armed(sim: Sim): Sim {
  const tier = (cmd: Command) => sim.dispatch(cmd);
  for (const u of UNIT_DEFS) {
    const base = [...sim.state.civics.values()].find((c) => c.def === u.base);
    if (base && !u.super) for (let k = 0; k < 2; k++) tier({ type: 'trainUnit', base: base.id, kind: u.id });
  }
  sim.advance(5 * TICKS_PER_MONTH);
  return sim;
}

/** A city with its neighbours in earnest: at total war with the first, allied with the second, the third a friend. */
function taken(sim: Sim): Sim {
  const [foe, ally, friendly] = sim.state.region.neighbours.filter((n) => n.rival && !n.player);
  for (const n of [ally, friendly]) if (n) Object.assign(n.rival!, { relation: 80, allies: [] });
  if (foe && ally) foe.rival!.allies = [];
  if (ally) {
    sim.dispatch({ type: 'cheat', cheat: 'proposal', neighbour: ally.id, terms: [{ k: 'alliance' }] });
    const p = sim.state.war?.diplomacy?.proposals.find((x) => x.from === 'them' && x.with === ally.id);
    if (p) sim.dispatch({ type: 'answerProposal', proposal: p.id, accept: true });
  }
  if (foe)
    sim.dispatch({
      type: 'declareWar',
      neighbour: foe.id,
      scale: 'total',
      reason: 'Our border',
      breakPact: true,
    });
  // (Half a day till it opens.)
  sim.advance(800);
  return sim;
}

const scenario = (id: string) => (): Sim => {
  const def = SCENARIOS.find((s) => s.id === id)!;
  const sim = Sim.fromSave(decodeSave(readFileSync(`public/scenarios/${def.save}`)));
  sim.testMode = true;
  const r = sim.dispatch({ type: 'startScenario', id });
  if (!r.ok) throw new Error(r.reason);
  sim.advance(300);
  return sim;
};

const challenge = (week: number) => (): Sim => {
  const sim = Sim.create(challengeOptions(challengeFor(week), CHALLENGE_TOWN));
  sim.testMode = true;
  try {
    buildTown(sim, { length: 380, streets: 3 });
    for (const def of ['coal', 'pump'])
      placeAlong(
        sim,
        def,
        [...sim.state.net.segments.values()].filter((g) => g.type === 'street').at(-1)!.id,
      );
  } catch {
    /* as much as the land and the week's twist allow */
  }
  sim.advance(2 * TICKS_PER_MONTH);
  return sim;
};

export const TOWNS: Record<string, () => Sim> = {};
// (The islands' first towns are `ferry` and `seaside`.)
for (const p of ALL_PRESETS) if (p.id !== 'islands') TOWNS[`plain-${p.id}`] = () => plain(p.id);
Object.assign(TOWNS, {
  sandbox: () => plain('lakes', { sandbox: true }),
  match: () => plain('river', { match: { ...MATCH.fastStart }, region: false, elections: false }),
  rail: () => {
    const sim = newSim({ seed: 'goods' });
    freightTown(sim).railway();
    const c = connectPoint(sim);
    for (const corridor of [trainCorridor, tramCorridor])
      try {
        corridor(sim, c);
      } catch {
        /* no room for it here */
      }
    sim.advance(3 * TICKS_PER_MONTH);
    return rich(sim);
  },
  tram: () => {
    const sim = newSim({ seed: 'citybloom' });
    buildTown(sim);
    serveTown(sim);
    rich(sim);
    const c = connectPoint(sim);
    for (const corridor of [trainCorridor, tramCorridor])
      try {
        corridor(sim, c);
      } catch {
        /* no room for it here */
      }
    sim.advance(3 * TICKS_PER_MONTH);
    return sim;
  },
  ferry: () => {
    const sim = newSim({ seed: 'cove41', preset: 'islands' });
    ferryTown(sim);
    sim.advance(4 * TICKS_PER_MONTH);
    return rich(sim);
  },
  seaside: () => {
    const { sim } = seasideTown();
    sim.advance(3 * TICKS_PER_MONTH);
    return festive(rich(sim));
  },
  desert: () => {
    const { sim } = desertTown();
    sim.advance(3 * TICKS_PER_MONTH);
    return festive(rich(sim));
  },
  stadium: () => {
    const { sim } = stadiumTown();
    sim.advance(3 * TICKS_PER_MONTH);
    return festive(rich(sim));
  },
  life: () => {
    const { sim } = lifeTown('public/lessons/citylife.citybloom');
    sim.advance(TICKS_PER_MONTH);
    return sim;
  },
  war: () => {
    const { sim, place } = labTown(2);
    for (const def of [
      'barracks',
      'vehicledepot',
      'bunker',
      'radar',
      'spyagency',
      'provingground',
      'shelter',
    ])
      try {
        place(def);
      } catch {
        /* no room */
      }
    return armed(sim);
  },
  bomb: () => {
    const { sim, place } = labTown(0, { length: 800, streets: 7 });
    place('nuclear');
    sim.advance(TICKS_PER_MONTH);
    sim.dispatch({ type: 'cheat', cheat: 'research', tiers: [...TIER_KEYS] });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 60_000_000 });
    for (const def of ['enrichment', 'atomsilo', 'domeshield', 'blackouttower', 'expressgate', 'spyagency'])
      try {
        sim.dispatch({ type: 'cheat', cheat: 'finishStages', civic: place(def) });
      } catch {
        /* no room */
      }
    for (const def of ['barracks', 'vehicledepot'])
      try {
        place(def);
      } catch {
        /* no room */
      }
    sim.dispatch({ type: 'cheat', cheat: 'atom', stage: 'ready' });
    return taken(armed(sim));
  },
  supers: () => {
    const { sim, place } = labTown(0, { length: 800, streets: 7 });
    place('nuclear');
    sim.advance(TICKS_PER_MONTH);
    sim.dispatch({ type: 'cheat', cheat: 'research', tiers: [...TIER_KEYS].slice(0, -6) });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 60_000_000 });
    for (const def of ['spyagency', 'blackouttower', 'domeshield', 'expressgate', 'provingground'])
      try {
        sim.dispatch({ type: 'cheat', cheat: 'finishStages', civic: place(def) });
      } catch {
        /* no room */
      }
    sim.advance(3 * TICKS_PER_MONTH);
    sim.dispatch({ type: 'cheat', cheat: 'superReady' });
    return taken(armed(sim));
  },
  bases: () => armed(rich(unitTown().sim)),
  hard: () => {
    const sim = plain('coast', { rivals: true, difficulty: 'hard' });
    return sim;
  },
  attacker: () => {
    const ada = liveTown('ada-live', 'Adaville');
    regionOf(ada.sim, [friend(2, 'Samford', 'Sam'), friend(3, 'Lizton', 'Liz')]);
    armAda(ada);
    return rich(ada.sim);
  },
  defender: () => {
    const sam = liveTown('sam-live', 'Samford');
    regionOf(sam.sim, [friend(1, 'Adaville', 'Ada')]);
    armSam(sam);
    return rich(sam.sim);
  },
  peaceregion: () => {
    const sam = liveTown('sam-live', 'Samford');
    sam.sim.dispatch({
      type: 'regionUpdate',
      update: {
        cities: [friend(1, 'Adaville', 'Ada')],
        contracts: [{ slot: 1, resource: 'power', direction: 'buy', amount: 100 }],
        project: { total: 0, goal: 600_000, funded: false, host: true, built: false, power: 0 },
      } as never,
    });
    return rich(sam.sim);
  },
  editor: () => {
    const sim = Sim.create({ editor: true }, mapFromGenerator('fuzz', 'lakes', 'Riverbend', true));
    sim.testMode = true;
    return sim;
  },
  ownmap: () => {
    const sim = Sim.create({ seed: 'own' }, mapFromGenerator('citybloom', 'river', 'Riverbend', true));
    sim.testMode = true;
    buildTown(sim, { length: 400, streets: 3 });
    serveTown(sim);
    sim.advance(3 * TICKS_PER_MONTH);
    return rich(sim);
  },
  ashton: file('Saves/Ashton.citybloom'),
  town20k: file('Saves/Town20k.citybloom'),
  demo: file('public/demo.citybloom'),
  old10: file('Saves/legacy/v10-river.citybloom'),
  old21: file('Saves/legacy/v21-coast.citybloom'),
  challenge46: challenge(46),
  challenge53: challenge(53),
  challenge58: challenge(58),
  challenge60: challenge(60),
});
for (const f of readdirSync('public/lessons'))
  TOWNS[`lesson-${f.split('.')[0]}`] = file(`public/lessons/${f}`);
for (const s of SCENARIOS) TOWNS[`scenario-${s.id}`] = scenario(s.id);

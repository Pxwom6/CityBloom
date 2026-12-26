/**
 * A big city's figures and advice: ambulances that come, advice that is so, "Show me" that lands on
 * the problem, prices as the city pays them. `Saves/Town20k.citybloom` is a grown town of 21,000.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decodeSave } from '../src/client/saves';
import { upkeepHere } from '../src/client/upkeep';
import { CIVIC, GARBAGE, SERVICES } from '../src/data/civic';
import { ZONE_R } from '../src/data/zones';
import { Sim } from '../src/sim/sim';
import { advise, type Advice } from '../src/sim/systems/advisors';
import {
  callAmbulance,
  emergencyChance,
  incidentsHour,
  waitingEmergencies,
  type Incident,
} from '../src/sim/systems/incidents';
import { garbageFull, trucksFor } from '../src/sim/systems/garbage';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { moveFee, civicDef } from '../src/sim/world/civic';
import { BState, type Building } from '../src/sim/world/buildings';
import { buildTown, newSim, serveTown } from './helpers';

const DAY = 24 * TICKS_PER_HOUR;
const load = (file: string) => Sim.fromSave(decodeSave(new Uint8Array(readFileSync(file))));
const find = (list: Advice[], advisor: Advice['advisor'], re: RegExp) =>
  list.find((a) => a.advisor === advisor && re.test(a.title));

function servedTown(): Sim {
  const sim = newSim({ disasters: false });
  buildTown(sim);
  serveTown(sim);
  sim.advance(TICKS_PER_MONTH * 2);
  return sim;
}
const homesOf = (sim: Sim): Building[] =>
  [...sim.state.buildings.values()].filter(
    (b) => b.zone === ZONE_R && b.state === BState.Active && b.pop > 0,
  );
const clinicsOf = (sim: Sim) =>
  [...sim.state.civics.values()].filter((c) => civicDef(c).service?.vehicle === 'ambulance');

/** A call at a home, as `incidentsHour` makes one, with nobody sent yet. */
function call(sim: Sim, b: Building, window: number = SERVICES.emergencyWindow): Incident {
  const inc: Incident = {
    id: sim.state.nextId++,
    kind: 'emergency',
    building: b.id,
    deadline: sim.state.tick + window,
    responder: 0,
  };
  sim.state.incidents.set(inc.id, inc);
  return inc;
}

describe('ambulances', () => {
  it('a grown town with health care answers most of its calls', () => {
    const sim = load('Saves/Town20k.citybloom');
    // The first day clears the calls the save came with.
    sim.advance(DAY);
    sim.events.length = 0;
    sim.advance(DAY * 2);
    const n = (kind: string) => sim.events.filter((e) => e.kind === kind).length;
    const answered = n('patientSaved') / (n('patientSaved') + n('death'));
    expect(n('patientSaved')).toBeGreaterThan(50);
    expect(answered).toBeGreaterThan(0.65);
  });

  it('without any health care every call still costs a life', () => {
    const sim = load('Saves/Town20k.citybloom');
    for (const c of clinicsOf(sim)) sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: c.id } });
    sim.advance(DAY);
    sim.events.length = 0;
    sim.advance(DAY);
    expect(sim.events.some((e) => e.kind === 'patientSaved')).toBe(false);
    expect(sim.events.filter((e) => e.kind === 'death').length).toBeGreaterThan(20);
    const a = find(advise(sim), 'health', /waiting for an ambulance/)!;
    expect(a.severity).toBeGreaterThanOrEqual(2);
    expect(a.text).toMatch(/no clinic or hospital to send one from\. Build a clinic/);
  });

  it('pollution makes calls up to a limit for each resident; a clean home keeps its small rate', () => {
    const sim = load('Saves/Town20k.citybloom');
    for (const b of homesOf(sim)) {
      const base = SERVICES.emergencyRate * b.pop;
      expect(emergencyChance(sim, b)).toBeGreaterThanOrEqual(base - 1e-12);
      expect(emergencyChance(sim, b)).toBeLessThanOrEqual(
        base + SERVICES.emergencyPollutedMax * b.pop + 1e-12,
      );
    }
  });

  it('a call no ambulance was free for is tried again each hour, the oldest first', () => {
    const sim = servedTown();
    const clinic = clinicsOf(sim)[0]!;
    for (const c of clinicsOf(sim).slice(1))
      sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: c.id } });
    sim.state.incidents.clear();
    // The only ambulance is out.
    const out = clinic.out;
    clinic.out = 9;
    const [a, b] = homesOf(sim);
    const first = call(sim, a!);
    const second = call(sim, b!);
    callAmbulance(sim, first);
    expect(first.responder).toBe(0);
    incidentsHour(sim);
    expect(first.responder).toBe(0);
    expect(waitingEmergencies(sim).slice(0, 2)).toEqual([first, second]);
    // It is back.
    clinic.out = out;
    incidentsHour(sim);
    expect(first.responder).toBeGreaterThan(0);
    expect(sim.state.vehicles.get(first.responder)!.ref).toBe(first.id);
    expect(waitingEmergencies(sim)).not.toContain(first);
    expect(waitingEmergencies(sim)).toContain(second);
  });

  it('an ambulance that could not be there in time stays for a patient it can save', () => {
    const sim = servedTown();
    sim.state.incidents.clear();
    const home = homesOf(sim)[0]!;
    const late = call(sim, home, 3);
    callAmbulance(sim, late);
    expect(late.responder).toBe(0);
    const inTime = call(sim, home);
    callAmbulance(sim, inTime);
    expect(inTime.responder).toBeGreaterThan(0);
  });

  it('with every ambulance out the Health advisor counts the patients waiting and says what helps', () => {
    const sim = servedTown();
    for (const c of clinicsOf(sim)) c.out = 99;
    sim.state.incidents.clear();
    const calls = homesOf(sim).slice(0, 4);
    for (const b of calls) call(sim, b);
    const list = advise(sim);
    const a = find(list, 'health', /waiting for an ambulance/)!;
    expect(a.severity).toBeGreaterThanOrEqual(2);
    expect(a.title).toBe('4 patients waiting for an ambulance');
    expect(a.text).toMatch(/Every ambulance is out\. Add an ambulance bay to a clinic or hospital/);
    expect(calls.some((b) => b.x === a.at!.x && b.z === a.at!.z)).toBe(true);
    // It never says all is well beside it.
    expect(find(list, 'health', /cared for|healthy city/i)).toBeUndefined();
  });

  it('and blames the budget first where that keeps most of them at home', () => {
    const sim = load('Saves/Town20k.citybloom');
    for (const c of clinicsOf(sim)) c.out = 99;
    sim.state.incidents.clear();
    call(sim, homesOf(sim)[0]!);
    const text = () => find(advise(sim), 'health', /waiting for an ambulance/)!.text;
    expect(text()).toMatch(/^Every ambulance is out\. /);
    sim.dispatch({ type: 'setFunding', dept: 'health', pct: 40 });
    expect(text()).toBe(
      'The health budget is at 40%, too little to crew half of the ambulances. Raise it in the Budget panel (Services).',
    );
  });

  it('and offers an ambulance bay only where one may be built', () => {
    // (In a town of 1,331 the bay it asked for was refused: "Unlocks at 2,000 residents".)
    const sim = load('Saves/Ashton.citybloom');
    for (const c of clinicsOf(sim)) c.out = 99;
    sim.state.incidents.clear();
    call(sim, homesOf(sim)[0]!);
    const text = () => find(advise(sim), 'health', /waiting for an ambulance/)!.text;
    const bay = () =>
      sim.preview({ type: 'addModule', civic: clinicsOf(sim)[0]!.id, module: 'ambulanceBay' }).ok;
    expect(bay()).toBe(false);
    expect(text()).toBe(
      'Every ambulance is out. Build another clinic or hospital, nearest the homes that call most.',
    );
    sim.state.progress.peak = 2_000;
    sim.state.treasury = 100_000;
    expect(bay()).toBe(true);
    expect(text()).toMatch(/^Every ambulance is out\. Add an ambulance bay to a clinic or hospital/);
  });
});

describe('advice about many buildings', () => {
  it('“Show me” lands on a building with the problem, not between two groups of them', () => {
    const sim = servedTown();
    const list = [...sim.state.buildings.values()].filter((b) => b.state === BState.Active);
    const byX = [...list].sort((a, b) => a.x - b.x || a.id - b.id);
    const gone = [...byX.slice(0, 6), ...byX.slice(-6)];
    for (const b of gone) b.state = BState.Abandoned;
    const a = find(advise(sim), 'planning', /abandoned/)!;
    expect(gone.some((b) => b.x === a.at!.x && b.z === a.at!.z)).toBe(true);
  });

  it('every group’s advice in a grown town points at one of its buildings', () => {
    const sim = load('Saves/Town20k.citybloom');
    const stands = new Set([...sim.state.buildings.values()].map((b) => `${b.x},${b.z}`));
    const groups = advise(sim).filter(
      (a) => a.at && /buildings?|homes?|children|lots|residents/.test(a.title),
    );
    expect(groups.length).toBeGreaterThan(1);
    for (const a of groups) expect(stands.has(`${a.at!.x},${a.at!.z}`), a.title).toBe(true);
  });
});

describe('the garbage advice', () => {
  it('does not ask a town whose streets are all connected to connect them, nor call half-empty landfills full', () => {
    const sim = load('Saves/Town20k.citybloom');
    const dirty = [...sim.state.buildings.values()].filter((b) => b.garbage >= GARBAGE.visible);
    expect(dirty.length).toBeGreaterThan(3);
    expect(dirty.every((b) => b.state !== BState.Active || sim.isBuildingConnected(b))).toBe(true);
    const list = advise(sim);
    const a = find(list, 'utilities', /Garbage piling/)!;
    expect(a.text).not.toMatch(/connect/i);
    expect(a.text).toMatch(/truck is out and still can’t keep up/);
    expect(list.some((x) => /nearly full/.test(x.text))).toBe(false);
  });

  it('says so when the trucks really can’t reach them, and when every site is full', () => {
    const sim = servedTown();
    const sites = [...sim.state.civics.values()].filter((c) => civicDef(c).garbage);
    expect(sites.length).toBeGreaterThan(0);
    const dirty = [...sim.state.buildings.values()].filter((b) => b.state === BState.Active).slice(0, 8);
    for (const b of dirty) b.garbage = GARBAGE.visible + 5;
    const text = () => find(advise(sim), 'utilities', /Garbage piling/)!.text;
    const room = sites.map((c) => c.stored);
    for (const c of sites) c.stored = civicDef(c).garbage!.storage ?? 0;
    expect(text()).toMatch(/full for now/);
    sites.forEach((c, i) => (c.stored = room[i]!));
    for (const c of sites) c.access = null;
    expect(text()).toMatch(/can’t reach them\. Connect their streets by road/);
  });
});

describe('what the garbage advice offers', () => {
  it('extra trucks only where a site can take one', () => {
    const sim = load('Saves/Town20k.citybloom');
    const sites = [...sim.state.civics.values()].filter((c) => civicDef(c).garbage);
    expect(sites.length).toBeGreaterThan(2);
    const text = () => {
      for (const c of sites) c.out = trucksFor(sim, c);
      return find(advise(sim), 'utilities', /Garbage piling/)!.text;
    };
    const extra = (n: number) => Array.from({ length: n }, () => 'garbageTruck');
    for (const c of sites) c.modules = [];
    expect(text()).toMatch(
      /still can’t keep up\. Buy extra trucks at the landfill \(click it\), or add a site/,
    );
    // (One that isn't full: more trucks at a full landfill bring nothing home.)
    const roomy = sites.find((c) => !garbageFull(c));
    for (const c of sites) c.modules = extra(c === roomy ? 3 : 4);
    expect(text()).toMatch(
      /Buy extra trucks at a site with fewer than 4 of them \(click it\), or add a site/,
    );
    // (With all nine at four it went on asking for more, and every one of them said "Already has 4".)
    for (const c of sites) c.modules = extra(4);
    expect(
      sites.map((c) => sim.preview({ type: 'addModule', civic: c.id, module: 'garbageTruck' }).ok),
    ).not.toContain(true);
    expect(text()).toMatch(
      /Every site has all the extra trucks it can take: add a site nearer these streets\.$/,
    );
  });
});

describe('what the finance advisor says', () => {
  it('names the biggest cost in the budget’s own words, never by its code name', () => {
    const sim = newSim({ difficulty: 'easy' });
    sim.dispatch({ type: 'takeLoan', amount: 25_000 });
    sim.dispatch({ type: 'takeLoan', amount: 50_000 });
    sim.advance(TICKS_PER_HOUR);
    const list = advise(sim);
    const a = find(list, 'finance', /runs out|more than we earn/i)!;
    expect(a.text).toContain('our biggest cost is loan repayments');
    for (const x of list) expect(`${x.title} ${x.text}`).not.toMatch(/\b[a-z]+[A-Z][a-z]+/);
  });

  it('counts one month as "1 month" and one hour as "1 hour"', () => {
    const sim = newSim({ difficulty: 'easy' });
    sim.dispatch({ type: 'takeLoan', amount: 25_000 });
    sim.advance(TICKS_PER_HOUR);
    const lose = -sim.stats().netMonthly;
    expect(lose).toBeGreaterThan(0);
    sim.state.treasury = Math.round(lose * 1.5);
    expect(find(advise(sim), 'finance', /runs out/)!.title).toBe('Money runs out in 1 month');
    sim.state.treasury = -500;
    sim.state.economy.negativeHours = 47;
    expect(find(advise(sim), 'finance', /empty/)!.text).toMatch(/\. 1 hour until bankruptcy/);
  });

  it('and nothing the player reads says "(s)"', () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
      );
    for (const f of files('src')) {
      const said = readFileSync(f, 'utf8')
        .split('\n')
        .filter(
          (l) => !/^\s*(\/\/|\*|\/\*)/.test(l) && /\b(month|day|hour|minute|year|home|building)\(s\)/.test(l),
        );
      expect(said, f).toEqual([]);
    }
  });
});

describe('prices as the city pays them', () => {
  it('a building’s quoted upkeep is what the ledger charges, whatever the city’s size or difficulty', () => {
    for (const difficulty of ['easy', 'normal', 'hard'] as const) {
      const sim = newSim({ difficulty });
      buildTown(sim);
      serveTown(sim);
      sim.state.totals.population = 110_000;
      const clinic = clinicsOf(sim)[0]!;
      const base = CIVIC.get(clinic.def)!.upkeep;
      const world = { options: sim.state.options, stats: sim.stats() };
      expect(world.stats.population).toBe(110_000);
      expect(upkeepHere(world, base)).toBe(sim.civicDetails(clinic.id)!.upkeep);
      expect(upkeepHere(world, base)).toBeGreaterThan(base * 3);
    }
  });

  it('moving a big project costs a tenth of its price, like any other building', () => {
    expect(moveFee('stadium')).toBe(160_000);
    expect(moveFee('university')).toBe(Math.round(CIVIC.get('university')!.cost / 10));
    expect(moveFee('park_small')).toBe(250);
  });
});

describe('figures not counted yet', () => {
  it('a city just loaded says its beds, seats and commuters are not counted yet, not that there are none', () => {
    const sim = load('Saves/Town20k.citybloom');
    const hospital = [...sim.state.civics.values()].find((c) => c.def === 'hospital')!;
    const school = [...sim.state.civics.values()].find((c) => c.def === 'primary')!;
    expect(sim.civicDetails(hospital.id)!.service!.used).toBeNull();
    expect(sim.civicDetails(school.id)!.service!.used).toBeNull();
    expect(sim.stats().region.flows).toBeNull();
    sim.advance(3 * TICKS_PER_HOUR);
    expect(sim.civicDetails(hospital.id)!.service!.used).toBeGreaterThan(0);
    expect(sim.civicDetails(school.id)!.service!.used).toBeGreaterThan(0);
    expect(sim.regionFlows!.commutersOut).toBeGreaterThan(0);
  });
});

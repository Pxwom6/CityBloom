import { LOAN_OPTIONS, annuity } from '../src/data/economy';
import { shownRates } from '../src/sim/systems/economy';
import { seenTo } from '../src/client/adviceNotices';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeSave } from '../src/sim/saveBytes';
import { Sim } from '../src/sim/sim';
import { emptyGround } from '../src/sim/systems/growth';
import { happinessFactors } from '../src/sim/systems/happiness';
import { zonedDef } from '../src/data/buildings';
import { ZONE_C, ZONE_I, ZONE_R, type ZoneCode } from '../src/data/zones';
import { advise, type Advice } from '../src/sim/systems/advisors';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { thoughts } from '../src/sim/systems/thoughts';
import { BState, type Building } from '../src/sim/world/buildings';
import { buildTown, newSim, placeAlong, serveTown } from './helpers';
import { twoDistricts } from './trafficTown';
import { windStreet } from './envTown';
import { CIVIC, SERVICES } from '../src/data/civic';
import { toRubble } from '../src/sim/systems/incidents';
import { whyEmpty } from '../src/client/whyEmpty';

const find = (list: Advice[], advisor: Advice['advisor'], re: RegExp) =>
  list.find((a) => a.advisor === advisor && re.test(a.title));

describe('advisors', () => {
  it('spot missing utilities and services, and say where', () => {
    const sim = newSim();
    buildTown(sim);
    sim.advance(TICKS_PER_MONTH);
    const list = advise(sim);
    const power = find(list, 'utilities', /without power/i)!;
    expect(power).toBeDefined();
    expect(power.severity).toBeGreaterThanOrEqual(2);
    expect(power.map).toBe('power');
    // The location is in the middle of the affected buildings.
    const near = [...sim.state.buildings.values()].some(
      (b) => Math.hypot(b.x - power.at!.x, b.z - power.at!.z) < 200,
    );
    expect(near).toBe(true);
    expect(list[0]!.severity).toBe(3);
    // Sorted most urgent first.
    for (let i = 1; i < list.length; i++)
      expect(list[i]!.severity).toBeLessThanOrEqual(list[i - 1]!.severity);
  });

  it('says "are" of wind turbines and septic tanks, that a flood or a raid has stopped', () => {
    const sim = newSim();
    buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH);
    for (const c of sim.state.civics.values())
      if (CIVIC.get(c.def)?.output?.power) {
        Object.assign(c, { def: 'wind', flooded: true });
        sim.civicStatusChanged(c.id);
      }
    sim.advance(TICKS_PER_HOUR * 3);
    for (const c of sim.state.civics.values()) if (c.def === 'wind') c.flooded = true;
    const list = advise(sim);
    expect(find(list, 'utilities', /without power/i)!.text).toMatch(/^The wind turbines are under water\. /);
    expect(find(list, 'utilities', /out of action/i)!.text).toMatch(
      /^The wind turbines are under water\. Their services are down/,
    );
  });

  it('a town whose power plant is under repair hears that, not "build a power plant" (phase 5 end)', () => {
    const sim = newSim();
    buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH);
    expect(find(advise(sim), 'utilities', /without power/i)).toBeUndefined();
    // A raid closes every power plant for repairs.
    for (const c of sim.state.civics.values())
      if (CIVIC.get(c.def)?.output?.power) {
        c.damage = 40;
        sim.civicStatusChanged(c.id);
      }
    sim.advance(TICKS_PER_HOUR * 3);
    const power = find(advise(sim), 'utilities', /without power/i)!;
    expect(power).toBeDefined();
    expect(power.text).toMatch(/power plant is being repaired \((\d+ hours|a month|\d+ months) left\)/);
    expect(power.text).toMatch(/buy power from a neighbour \(Region panel, Shift\+N\)/);
    // Neighbours never sell sewage: a treatment works under repair is not "buy sewage from a neighbour".
    for (const c of sim.state.civics.values())
      if (CIVIC.get(c.def)?.output?.sewage) {
        c.damage = 30;
        sim.civicStatusChanged(c.id);
      }
    sim.advance(TICKS_PER_HOUR * 3);
    const sewage = find(advise(sim), 'utilities', /without sewage/i)!;
    expect(sewage.text).toMatch(
      /is being repaired \((\d+ hours|a month|\d+ months) left\)\. Until then build septic tanks/,
    );
    expect(sewage.text).not.toMatch(/neighbour/);
    // A city with no neighbours has no one to buy power from either.
    const alone = newSim({ region: false });
    buildTown(alone);
    serveTown(alone);
    alone.advance(TICKS_PER_MONTH);
    for (const c of alone.state.civics.values())
      if (CIVIC.get(c.def)?.output?.power) {
        c.damage = 40;
        alone.civicStatusChanged(c.id);
      }
    alone.advance(TICKS_PER_HOUR * 3);
    const lonely = find(advise(alone), 'utilities', /without power/i)!;
    expect(lonely.text).toMatch(
      /power plant is being repaired \((\d+ hours|a month|\d+ months) left\)\. Until then build a power plant/,
    );
    expect(lonely.text).not.toMatch(/neighbour/);
    // With nothing under repair, the advice is to build one, as before.
    const bare = newSim();
    buildTown(bare);
    bare.advance(TICKS_PER_MONTH);
    expect(find(advise(bare), 'utilities', /without power/i)!.text).toMatch(
      /^Build a power plant or connect/,
    );
  });

  it('a served town hears about safety, health and schools until it has them', () => {
    const sim = newSim();
    buildTown(sim);
    serveTown(sim, false);
    sim.advance(TICKS_PER_MONTH * 2);
    const list = advise(sim);
    expect(find(list, 'utilities', /all supplied/i)).toBeDefined();
    expect(find(list, 'safety', /beyond fire cover/i)).toBeDefined();
    expect(find(list, 'health', /far from health care/i)).toBeDefined();
    expect(find(list, 'education', /without a school place/i)).toBeDefined();
    // Every advisor speaks.
    for (const a of [
      'finance',
      'utilities',
      'safety',
      'health',
      'education',
      'transport',
      'environment',
    ] as const)
      expect(list.some((x) => x.advisor === a)).toBe(true);
  });

  it('the transport advisor points at the jam', () => {
    const sim = newSim();
    const t = twoDistricts(sim, 'dirt');
    sim.advance(TICKS_PER_MONTH * 5);
    const jam = find(advise(sim), 'transport', /jam/i)!;
    expect(jam).toBeDefined();
    expect(sim.net.curve(t.link).project(jam.at!).d).toBeLessThan(5);
    expect(jam.map).toBe('traffic');
  });

  it('the environment advisor finds the smog downwind', () => {
    const sim = newSim();
    const t = windStreet(sim);
    sim.advance(TICKS_PER_MONTH * 4);
    const smog = find(advise(sim), 'environment', /smog/i);
    expect(smog).toBeDefined();
    expect(smog!.at!.z).toBeGreaterThan(t.mid.z);
    expect(smog!.map).toBe('airPollution');
  });

  // P15 (c): residents grumble about the first sliver of a shortfall; the advisor must say so too.
  describe('residents and the utilities advisor agree (P15)', () => {
    const SPEAKS = {
      power: /blackout|candles|fridge/i,
      water: /water again|nothing comes out/i,
      sewage: /drains|sewers/i,
    } as const;
    const live = (sim: ReturnType<typeof newSim>) =>
      [...sim.state.buildings.values()].filter((b) => b.state === BState.Active);

    it.each(['power', 'water', 'sewage'] as const)('about %s that only part of a building gets', (u) => {
      const sim = newSim();
      buildTown(sim);
      serveTown(sim);
      sim.advance(TICKS_PER_MONTH * 2);
      const homes = live(sim);
      expect(find(advise(sim), 'utilities', /all supplied/i)).toBeDefined(); // baseline
      homes.forEach((b) => (b[u] = 0.7)); // part-served, none under half
      // Precondition: the residents do complain.
      expect(thoughts(sim, 1000).filter((t) => SPEAKS[u].test(t.text)).length).toBeGreaterThan(0);
      const list = advise(sim);
      expect(find(list, 'utilities', /all supplied/i)).toBeUndefined();
      const line = list.find((a) => a.advisor === 'utilities' && a.map === u)!;
      expect(line).toBeDefined();
      // The advisor's figure is the count the mood list uses (anything under full).
      expect(line.title).toBe(`${homes.length} buildings short of ${u}`);
      expect(line.severity).toBe(1);
      expect(line.at).toBeDefined();
      // Under half: the existing line, same count, and no second line for the same utility.
      homes.forEach((b) => (b[u] = 0.3));
      const low = advise(sim).filter((a) => a.advisor === 'utilities' && a.map === u);
      expect(low).toHaveLength(1);
      expect(low[0]!.title).toBe(`${homes.length} buildings without ${u}`);
      // Full: no complaint, and "All supplied" returns.
      homes.forEach((b) => (b[u] = 1));
      expect(thoughts(sim, 1000).filter((t) => SPEAKS[u].test(t.text))).toHaveLength(0);
      expect(find(advise(sim), 'utilities', /all supplied/i)).toBeDefined();
    });

    it('names a single building that is nearly served in the singular', () => {
      const sim = newSim();
      buildTown(sim);
      serveTown(sim);
      sim.advance(TICKS_PER_MONTH * 2);
      live(sim)[0]!.sewage = 0.9;
      const line = advise(sim).find((a) => a.advisor === 'utilities' && a.map === 'sewage')!;
      expect(line.title).toBe('1 building short of sewage');
      expect(line.text).toMatch(/^It gets only part of the sewage/);
    });

    it('a town on one septic tank: whenever someone is short, the advisor says so', () => {
      const sim = newSim();
      buildTown(sim);
      sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
      const segs = [...sim.state.net.segments.values()]
        .filter((s) => s.type !== 'highway' && s.type !== 'mainline')
        .map((s) => s.id);
      for (const def of ['coal', 'pump', 'pump', 'pump', 'septic', 'landfill']) {
        const at = segs.find((id) => {
          try {
            placeAlong(sim, def, id);
            return true;
          } catch {
            return false;
          }
        });
        expect(at, def).toBeDefined();
      }
      let partial = 0;
      for (let h = 0; h < 24 * 16; h++) {
        sim.advance(TICKS_PER_HOUR);
        const some = live(sim).filter((b) => b.sewage < 0.999);
        if (!some.length) continue;
        if (some.some((b) => b.sewage >= 0.5)) partial++;
        const list = advise(sim);
        expect(find(list, 'utilities', /all supplied/i)).toBeUndefined();
        expect(list.some((a) => a.advisor === 'utilities' && a.map === 'sewage')).toBe(true);
      }
      // The town did sit at its limit at some point, or this test proves nothing.
      expect(partial).toBeGreaterThan(0);
    });
  });
});

// The first hour (December 2026): what the advisors tell a new player must be so.
describe('advisors in a young town', () => {
  const town = (services: string[] = []) => {
    const sim = newSim();
    buildTown(sim);
    serveTown(sim, false);
    const segs = [...sim.state.net.segments.values()].filter((s) => s.type === 'avenue').map((s) => s.id);
    for (const def of services) {
      const at = segs.find((id) => {
        try {
          placeAlong(sim, def, id);
          return true;
        } catch {
          return false;
        }
      });
      expect(at, def).toBeDefined();
    }
    return sim;
  };
  /** Keep the first `n` buildings only, so none of the advice for bigger towns comes. */
  const shrink = (sim: ReturnType<typeof newSim>, n: number) => {
    for (const id of [...sim.state.buildings.keys()].slice(n)) sim.removeBuilding(id);
  };

  it('never say the police cover a town that has no police', () => {
    const sim = town(['firestation']);
    sim.advance(TICKS_PER_MONTH);
    // Fire cover everywhere, no crime to speak of: this read "Fire and police cover the city."
    for (const b of sim.state.buildings.values()) b.covFire = 1;
    sim.state.crime.fill(0);
    const safety = advise(sim).filter((a) => a.advisor === 'safety');
    expect(safety.length).toBeGreaterThan(0);
    for (const a of safety) expect(`${a.title} ${a.text}`).not.toMatch(/police cover/i);
    const none = find(safety, 'safety', /no police yet/i)!;
    expect(none).toBeDefined();
    expect(none.text).toMatch(/fire/i);
    expect(none.text).toMatch(/build a police station/i);
    // A need of its own once the town is a town, no more than a note in a hamlet.
    expect(none.severity).toBe(1);
    shrink(sim, 6);
    sim.state.totals.population = 14;
    expect(find(advise(sim), 'safety', /no police yet/i)!.severity).toBe(0);
  });

  it('name neither service in a hamlet with neither', () => {
    const sim = town();
    sim.advance(TICKS_PER_MONTH);
    shrink(sim, 6);
    sim.state.crime.fill(0);
    const safety = advise(sim).filter((a) => a.advisor === 'safety');
    expect(safety).toHaveLength(1);
    expect(safety[0]!.title).toBe('No fire station or police yet');
    expect(safety[0]!.text).not.toMatch(/cover the city/);
  });

  it('say both cover the city when both do, and how far the police reach when they do not', () => {
    const sim = town(['firestation', 'police']);
    sim.advance(TICKS_PER_MONTH);
    sim.state.crime.fill(0);
    const list = [...sim.state.buildings.values()];
    for (const b of list) b.covFire = b.covPolice = 1;
    expect(find(advise(sim), 'safety', /safe streets/i)!.text).toBe('Fire and police cover the city.');
    list.forEach((b, i) => (b.covPolice = i % 2));
    const half = find(advise(sim), 'safety', /safe streets/i)!;
    expect(half.text).not.toMatch(/police cover the city/);
    expect(half.text).toMatch(/police reach (4|5)\d% of its buildings/);
  });

  it('speak of care and schools only where there are any', () => {
    const sim = town();
    sim.advance(TICKS_PER_MONTH);
    shrink(sim, 6);
    const homes = [...sim.state.buildings.values()].filter((b) => b.zone === 1);
    // A sick fraction of a resident: "0 residents unwell and in care" with no clinic in town.
    for (const b of homes) b.sick = 0;
    if (homes[0]) homes[0].sick = 0.02;
    let list = advise(sim);
    expect(find(list, 'health', /cared for/i)).toBeUndefined();
    expect(find(list, 'health', /no clinic yet/i)).toBeDefined();
    expect(find(list, 'education', /schools are coping/i)).toBeUndefined();
    expect(find(list, 'education', /no school yet/i)).toBeDefined();
    // With a clinic and a school, and nobody unwell to the nearest resident: a healthy city.
    const segs = [...sim.state.net.segments.values()].filter((s) => s.type === 'avenue').map((s) => s.id);
    for (const def of ['clinic', 'primary'])
      expect(
        segs.some((id) => {
          try {
            placeAlong(sim, def, id);
            return true;
          } catch {
            return false;
          }
        }),
        def,
      ).toBe(true);
    list = advise(sim);
    expect(list.map((a) => a.text).join(' ')).not.toMatch(/\b0 residents unwell/);
    expect(find(list, 'health', /a healthy city/i)).toBeDefined();
    expect(find(list, 'education', /schools are coping/i)).toBeDefined();
  });

  it('count in the calendar’s months, never in days, and one minute as one', () => {
    const sim = newSim();
    buildTown(sim);
    sim.advance(TICKS_PER_MONTH);
    const dark = find(advise(sim), 'utilities', /without power/i)!;
    expect(dark.text).toMatch(/empty after about 2 months: the first will start to empty in about/);
    // Rubble and closed businesses too.
    const list = [...sim.state.buildings.values()];
    list.slice(0, 4).forEach((b) => (b.state = BState.Rubble));
    for (const b of list) b.pop = b.zone === 1 ? 0 : b.pop;
    for (const a of advise(sim)) expect(a.text, a.title).not.toMatch(/\bdays?\b/);

    const served = town();
    served.advance(TICKS_PER_MONTH);
    const flows = () => find(advise(served), 'transport', /traffic flows/i)!;
    expect(flows()).toBeDefined();
    served.avgCommute = () => 60;
    expect(flows().text).toBe('The average commute is 1 minute.');
    served.avgCommute = () => 300;
    expect(flows().text).toBe('The average commute is 5 minutes.');
  });
});

describe('residents say what is so of their own home', () => {
  const says = (re: RegExp, set: (b: Building) => void) => {
    const sim = newSim();
    buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH * 2);
    const homes = [...sim.state.buildings.values()].filter((b) => b.zone === 1 && b.pop > 0);
    const out = new Map<number, string>();
    // (Which of its lines a home says goes by the hour.)
    for (let h = 0; h < 24; h++) {
      sim.state.tick += TICKS_PER_HOUR;
      for (const b of homes) set(b);
      for (const t of thoughts(sim, 1000)) if (re.test(t.text)) out.set(t.id, t.text);
    }
    return [...new Set(out.values())];
  };

  it('a home a minute from work never says ten', () => {
    const lines = says(/to work\. Perfect/, (b) => {
      b.seekers = b.employed = 2;
      b.commute = 60;
      // Nothing else to say: the commute is the strongest thing about the place.
      b.covFire = b.covPolice = b.covHealth = b.covEdu = 0.5;
      b.covPark = 0;
      b.shop = 0.6;
      b.sick = 0;
      b.garbage = 0;
    });
    expect(lines).toEqual(['A minute to work. Perfect.']);
  });

  it('a long commute is said as long as it is', () => {
    const lines = says(/in traffic every/, (b) => {
      b.seekers = b.employed = 2;
      b.commute = 18 * 60;
      b.covFire = b.covPolice = b.covHealth = b.covEdu = 0.5;
      b.covPark = 0;
      b.shop = 0.6;
      b.sick = 0;
      b.garbage = 0;
    });
    expect(lines).toEqual(['18 minutes in traffic every morning.']);
  });
});

describe('an abandoned building says why it stands empty', () => {
  it('names the power that was cut, and what would bring people back', () => {
    const sim = newSim();
    buildTown(sim);
    const { civics } = serveTown(sim);
    sim.advance(TICKS_PER_MONTH * 3);
    const plant = civics.find((id) => sim.state.civics.get(id)?.def === 'coal')!;
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: plant } }).ok).toBe(true);
    const before = new Set(
      [...sim.state.buildings.values()].filter((b) => b.state === BState.Abandoned).map((b) => b.id),
    );
    let home: Building | undefined;
    for (let h = 0; h < 72 && !home; h++) {
      sim.advance(TICKS_PER_HOUR);
      home = [...sim.state.buildings.values()].find(
        (b) => b.state === BState.Abandoned && b.zone === 1 && !before.has(b.id),
      );
    }
    expect(home).toBeDefined();
    const d = sim.buildingDetails(home!.id)!;
    expect(d.state).toBe(BState.Abandoned);
    expect(d.pop).toBe(0);
    const worst = [...d.factors].sort((a, b) => a.value - b.value)[0]!;
    expect(worst.label).toBe('No power');
    expect(worst.value).toBeLessThan(-0.1);
    // What the inspector makes of it: the reason, what would help, and how long the shell stands.
    const now = whyEmpty(d, sim.stats().utilities);
    expect(now.better).toBeNull();
    expect(now.why[0]!.label).toBe('No power');
    expect(now.open[0]!.label).toBe('No power');
    expect(now.ruin).toMatch(/^Left empty it falls into ruin in about 4 months, /);
    // With power to spare again it says so: the building's own figure is from the day it emptied.
    const plenty = { supply: 100, demand: 10, served: 9, unserved: 0 };
    const later = whyEmpty(d, { power: plenty, water: plenty, sewage: plenty });
    expect(later.why[0]!.label).toBe('No power when they left');
    expect(later.open.map((f) => f.label)).not.toContain('No power');
    // Asking changes nothing (the inspector asks twice a second).
    const hash = sim.hash();
    sim.buildingDetails(home!.id);
    expect(sim.hash()).toBe(hash);
  });
});

describe('the city wants more homes', () => {
  const wants = (sim: Sim) => advise(sim).find((a) => a.title === 'The city wants more homes')!;

  it('says why the ground already zoned stays empty, where nothing fits on it', () => {
    // (The playtest city stood at 1,331 residents for years, short of homes, with homes zoned all over town.)
    const sim = Sim.fromSave(decodeSave(readFileSync('Saves/Ashton.citybloom')));
    expect(sim.state.demand.R).toBeGreaterThan(0.5);
    const ground = emptyGround(sim, ZONE_R);
    expect(ground.lots).toBe(0);
    expect(ground.useless).toBeGreaterThan(20);
    const a = wants(sim);
    expect(a.text).toBe(
      `Zone more residential land along roads with access to the highway. Nothing can be built on ${ground.useless} of the empty roadside squares already zoned: the smallest home needs one square by the road and one behind it, both zoned for homes and not too steep.`,
    );
    expect(a.at).toEqual(ground.at);
    // (What it says of the smallest home and works is what they are; a shop takes any square.)
    const lot = (zone: ZoneCode) => [zonedDef(zone, 0, 0, 1).w, zonedDef(zone, 0, 0, 1).d];
    expect([lot(ZONE_R), lot(ZONE_C), lot(ZONE_I)]).toEqual([
      [1, 2],
      [1, 1],
      [2, 2],
    ]);
  });

  it('and only asks for more where all of it can be built on', () => {
    const sim = newSim();
    buildTown(sim);
    sim.state.demand.R = 1;
    const ground = emptyGround(sim, ZONE_R);
    expect(ground.lots).toBeGreaterThan(50);
    expect(wants(sim).text).toBe('Zone more residential land along roads with access to the highway.');
  });
});

describe('fires and engines', () => {
  it('says which fires an engine is coming to, and which have to wait', () => {
    const sim = newSim({ disasters: false });
    buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH * 2 + 200);
    const homes = [...sim.state.buildings.values()].filter(
      (b) => b.zone === ZONE_R && b.state === BState.Active && b.covFire > 0,
    );
    const light = (b: Building) =>
      expect(sim.dispatch({ type: 'cheat', cheat: 'ignite', id: b.id }).ok).toBe(true);
    const fires = () => advise(sim).find((a) => /burning$/.test(a.title))!;
    light(homes[0]!);
    expect(fires().text).toBe('Engines are on their way.');
    expect(sim.buildingDetails(homes[0]!.id)!.engine).toBe(true);
    // (So the page needs no second notice beside "Fire!".)
    expect(seenTo(fires())).toBe(true);
    // More fires than the one station has engines.
    for (let k = 1; k < 10; k++) light(homes[k * 5]!);
    const sent = new Set(
      [...sim.state.vehicles.values()].filter((v) => v.kind === 'fire').map((v) => v.target),
    ).size;
    expect(sent).toBeGreaterThan(1);
    expect(sent).toBeLessThan(sim.state.burning.length);
    expect(fires().text).toBe(
      `Engines are on their way to ${sent} of them. The rest wait until one is free: another fire station would help.`,
    );
    expect(seenTo(fires())).toBe(false);
    const told = sim.state.burning.filter((id) => sim.buildingDetails(id)!.engine);
    expect(told.length).toBe(sent);
  });
});

describe('a department paid too little', () => {
  const RAISE = 'Raise it in the Budget panel (Services).';
  const town = () => {
    const sim = newSim({ disasters: false });
    buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH * 2 + 200);
    return sim;
  };
  const homesOf = (sim: Sim) =>
    [...sim.state.buildings.values()].filter((b) => b.zone === ZONE_R && b.state === BState.Active && b.pop);
  const fund = (sim: Sim, dept: 'fire' | 'health', pct: number) =>
    expect(sim.dispatch({ type: 'setFunding', dept, pct }).ok).toBe(true);

  it('no engine is on its way that nobody is paid to drive, and no station is asked for beside the one there', () => {
    for (const pct of [15, 0]) {
      const sim = town();
      fund(sim, 'fire', pct);
      sim.advance(TICKS_PER_HOUR * 2);
      // (Whatever burns already goes out, and any engine sent before the cut is home.)
      for (const id of sim.state.burning) sim.state.buildings.get(id)!.fire = 0;
      sim.state.burning = [];
      for (const v of sim.state.vehicles.values()) if (v.kind === 'fire') v.phase = 'back';
      const home = homesOf(sim)[0]!;
      expect(sim.dispatch({ type: 'cheat', cheat: 'ignite', id: home.id }).ok).toBe(true);
      const fires = () => advise(sim).find((a) => /burning$/.test(a.title))!.text;
      expect(fires()).toBe(`The fire budget is at ${pct}%, too little to crew an engine. ${RAISE}`);
      expect(sim.buildingDetails(home.id)).toMatchObject({ engine: false, noCrews: true });
      expect(find(advise(sim), 'safety', /beyond fire cover/)!.text).toBe(
        `The fire budget is at ${pct}%, too little to cover the city. ${RAISE}`,
      );
      // Paid again, an engine comes, and that is said.
      fund(sim, 'fire', 100);
      sim.advance(TICKS_PER_HOUR);
      expect(fires()).toBe('Engines are on their way.');
      expect(sim.buildingDetails(home.id)).toMatchObject({ engine: true, noCrews: false });
    }
  });

  it('a clinic with no ambulance is not told that every ambulance is out, nor sold a bay for another', () => {
    const sim = town();
    const homes = homesOf(sim);
    sim.state.incidents.clear();
    const deadline = sim.state.tick + 600;
    sim.state.incidents.set(1e6, {
      id: 1e6,
      kind: 'emergency',
      building: homes[0]!.id,
      deadline,
      responder: 0,
    });
    const waiting = () => find(advise(sim), 'health', /waiting for an ambulance/)!.text;
    fund(sim, 'health', 45);
    expect(waiting()).toBe(`The health budget is at 45%, too little to crew an ambulance. ${RAISE}`);
    fund(sim, 'health', 100);
    expect(waiting()).not.toMatch(/budget/);
  });

  it('children with no primary school want one, whatever the high school is paid', () => {
    const sim = town();
    const homes = homesOf(sim);
    const text = () => {
      for (const b of homes) Object.assign(b, { pop: 40, seat1: 0 });
      return find(advise(sim), 'education', /without a school place/)!.text;
    };
    sim.dispatch({ type: 'setFunding', dept: 'education', pct: 40 });
    const schools = [...sim.state.civics.values()].filter((c) => CIVIC.get(c.def)!.category === 'education');
    expect(schools.map((c) => c.def)).toContain('primary');
    expect(text()).toMatch(/^The education budget is at 40%/);
    for (const c of schools) c.def = 'highschool';
    expect(text()).toMatch(/^Build a primary school near them\./);
  });

  it('plants, pumps and works paid too little are the first thing to mend, and another is not asked for', () => {
    for (const u of ['power', 'water', 'sewage'] as const) {
      const sim = town();
      const text = () => find(advise(sim), 'utilities', new RegExp(`without ${u}|short of ${u}`))?.text ?? '';
      sim.dispatch({ type: 'setFunding', dept: u, pct: 0 });
      sim.advance(TICKS_PER_HOUR);
      // (At nothing it said "Build a power plant", which would have given nothing either.)
      expect(text()).toContain(`The ${u} budget is at 0%, and the `);
      expect(text()).toContain(RAISE);
      expect(text()).not.toMatch(/Build/);
      sim.dispatch({ type: 'setFunding', dept: u, pct: 100 });
      sim.advance(TICKS_PER_HOUR);
      expect(text()).toBe('');
      // Paid in full, and none left standing: one is what it takes.
      const works = [...sim.state.civics.values()].filter((c) => (CIVIC.get(c.def)!.output?.[u] ?? 0) > 0);
      expect(works.length).toBeGreaterThan(0);
      for (const c of works)
        expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: c.id } }).ok).toBe(true);
      sim.dispatch({ type: 'setFunding', dept: u, pct: 0 });
      sim.advance(TICKS_PER_HOUR);
      expect(text()).toMatch(/^Build /);
    }
  });

  it('garbage trucks with nobody to drive them are not "out", and no more of them are asked for', () => {
    const sim = town();
    const homes = homesOf(sim);
    expect(homes.length).toBeGreaterThan(5);
    const text = () => {
      for (const b of homes) b.garbage = 200;
      return find(advise(sim), 'utilities', /Garbage piling/)!.text;
    };
    const site = [...sim.state.civics.values()].find((c) => CIVIC.get(c.def)!.garbage)!;
    site.out = 99;
    expect(text()).toMatch(/^Every truck is out/);
    sim.dispatch({ type: 'setFunding', dept: 'garbage', pct: 0 });
    site.out = 0;
    expect(text()).toBe(`The garbage budget is at 0%, too little to send out a truck. ${RAISE}`);
  });

  it('the sick are "in care" only where they have a bed', () => {
    const sim = town();
    const homes = homesOf(sim);
    expect(sim.state.totals.population).toBeGreaterThan(500);
    sim.state.incidents.clear();
    for (const b of homes) b.sick = b.treated = 0;
    const list = homes.slice(0, 4);
    for (const b of list) b.sick = 1;
    const health = () => {
      const a = advise(sim).find((x) => x.advisor === 'health' && / unwell/.test(x.text))!;
      return [a.title, a.text];
    };
    for (const b of list) b.treated = 1;
    expect(health()).toEqual(['The sick are cared for', '4 residents unwell and in care.']);
    list[0]!.treated = 0;
    expect(health()).toEqual(['The sick are cared for', '4 residents unwell, 3 of them in care.']);
    for (const b of list.slice(1, 3)) b.treated = 0;
    expect(health()).toEqual([
      'Most of the sick go without care',
      '4 residents unwell, only 1 of them in care. Build a clinic or hospital near them, or add beds.',
    ]);
    // (With the health budget at nothing it said "The sick are cared for: 7 residents unwell and in care".)
    list[3]!.treated = 0;
    fund(sim, 'health', 0);
    expect(health()[1]).toBe(
      `4 residents unwell, and nobody in care. The health budget is at 0%, and every bed is closed. ${RAISE}`,
    );
    for (const b of homes) b.sick = 0.2;
    expect(find(advise(sim), 'health', /sick residents without care/)!.text).toMatch(
      /^The health budget is at 0%, and every bed is closed\. Raise it in the Budget panel \(Services\)\. Look for/,
    );
  });
});

describe('what is promised of rubble and of a flash flood is so', () => {
  it('ruins by a fire station clear no sooner than any others, and none is asked for', () => {
    const sim = newSim({ disasters: false });
    buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH);
    const all = [...sim.state.buildings.values()].filter((b) => b.state === BState.Active);
    const ruins = all.sort((a, b) => b.covFire - a.covFire || a.id - b.id).slice(0, 6);
    ruins.slice(3).forEach((b) => (b.covFire = 0));
    for (const b of ruins) toRubble(sim, b);
    const rubble = () => advise(sim).find((a) => /rubble$/.test(a.title));
    expect(rubble()!.text).toBe('Crews clear rubble within about 2 months. Bulldoze it to clear a lot now.');
    const cleared = ruins.map(() => 0);
    for (let h = 1; h <= 48; h++) {
      sim.advance(TICKS_PER_HOUR);
      ruins.forEach(
        (b, i) => (cleared[i] ||= sim.state.buildings.get(b.id) === b && b.state === BState.Rubble ? 0 : h),
      );
    }
    expect(new Set(cleared)).toEqual(new Set([SERVICES.rubbleClearHours]));
  });

  it('the last hour before the water is "1 hour"', () => {
    const sim = newSim({ preset: 'desert', seed: 'dune' });
    buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH);
    const flash = () => advise(sim).find((a) => a.title === 'Flash flood coming')!.text;
    sim.state.weather.flash = { at: sim.tick + 90, x: 0, z: 0, level: 5 };
    expect(flash()).toMatch(/in about 2 hours\b/);
    sim.state.weather.flash.at = sim.tick + 45;
    expect(flash()).toMatch(/in about 1 hour\b/);
  });
});

describe('a business shut for want of one thing', () => {
  it('names the water it lacks, and says nothing of power it has', () => {
    const sim = newSim({ disasters: false });
    buildTown(sim);
    const { civics } = serveTown(sim);
    sim.advance(TICKS_PER_MONTH * 2);
    for (const id of civics)
      if (sim.state.civics.get(id)?.def === 'pump')
        expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id } }).ok).toBe(true);
    sim.advance(TICKS_PER_HOUR * 14);
    const shut = [...sim.state.buildings.values()].filter(
      (b) => b.state === BState.Active && b.closed && b.power >= 0.5 && b.water < 0.5,
    );
    expect(shut.length).toBeGreaterThan(3);
    for (const b of shut) {
      const labels = sim.buildingDetails(b.id)!.factors.map((f) => f.label);
      expect(labels).toContain('Closed: no water');
      expect(labels.join()).not.toMatch(/no power/i);
    }
    // (Shut in the dark, or for both, it says that.)
    const b = shut[0]!;
    const label = () => happinessFactors(sim, b).find((f) => f.label.startsWith('Closed'))!.label;
    b.power = 0;
    expect(label()).toBe('Closed: no power or water');
    b.water = 1;
    expect(label()).toBe('Closed: no power');
  });
});

/**
 * The second hour, played: a town of 1,073 used 257 of its 280 MW and was told "All supplied"; a street of workshops
 * later 58 buildings were dark, and two months on half its people had gone. And nobody who waited three months for the
 * price of a landfill was told that there is a bank.
 */
describe('a word before it is too late', () => {
  const town = () => {
    const sim = newSim({ disasters: false });
    buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH * 2);
    return sim;
  };
  const say = (sim: Sim, advisor: string, title: RegExp) =>
    advise(sim).find((a) => a.advisor === advisor && title.test(a.title));

  it('says that power, water or sewage is nearly used up while every building still has it', () => {
    const sim = town();
    for (const u of ['power', 'water', 'sewage'] as const) {
      const stats = sim.state.utilityStats[u];
      const { demand } = stats;
      const near = () => say(sim, 'utilities', new RegExp(`^${u} is near its limit$`, 'i'));
      stats.supply = demand / 0.89;
      expect(near(), u).toBeUndefined();
      stats.supply = demand / 0.92;
      expect(near(), u).toMatchObject({ severity: 1, map: u });
      const [used, there] = [demand, stats.supply].map((v) => Math.round(v).toLocaleString('en-US'));
      expect(near()!.text).toContain(`The city uses ${used} of its ${there}`);
      expect(near()!.text).toMatch(/before you zone more/);
      expect(say(sim, 'utilities', /^All supplied$/)).toBeUndefined();
      stats.supply = demand * 4;
    }
    expect(say(sim, 'utilities', /near its limit/)).toBeUndefined();
  });

  it('names a loan to a town that makes good money, has little yet and lacks something', () => {
    const sim = town();
    sim.state.totals.population = 900;
    const loan = () => say(sim, 'finance', /loan/);
    const net = Object.values(shownRates(sim)).reduce((a, b) => a + b, 0);
    expect(net).toBeGreaterThan(0);
    // (It lacks something: there is a use for the money.)
    expect(advise(sim).some((a) => a.severity > 0 && a.advisor !== 'finance')).toBe(true);
    sim.state.treasury = 60_000;
    expect(loan()).toBeUndefined();
    sim.state.treasury = 4_000;
    const biggest = LOAN_OPTIONS.filter((o) => annuity(o.amount, o.annualRate, o.months) <= net / 3).at(-1);
    if (!biggest) throw new Error(`the town makes too little: ${net}`);
    expect(loan()!.severity).toBe(1);
    expect(loan()!.text).toContain(`$${biggest.amount.toLocaleString('en-US')} costs $`);
    // Not in debt, not to a village, and not once it has one.
    sim.state.treasury = -500;
    expect(loan()).toBeUndefined();
    sim.state.treasury = 4_000;
    sim.state.totals.population = 200;
    expect(loan()).toBeUndefined();
    sim.state.totals.population = 900;
    expect(sim.dispatch({ type: 'takeLoan', amount: 25_000 }).ok).toBe(true);
    sim.state.treasury = 4_000;
    expect(loan()).toBeUndefined();
  });
});

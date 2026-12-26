import { beforeAll, describe, expect, it } from 'vitest';
import { bellsOf, doorsOf, siteAt } from '../../src/inside/census';
import { noEntry } from '../../src/client/entry';
import { asleepAt, HOURS, openSite } from '../../src/inside/site';
import { AT_SCHOOL, AT_WORK } from '../../src/client/people';
import { personKey } from '../../src/client/peopleWho';
import { BState } from '../../src/sim/world/buildings';
import { hourOfDay, TICKS_PER_HOUR } from '../../src/sim/time';
import { partHashes } from '../../src/sim/sync';
import type { Sim } from '../../src/sim/sim';
import { buildTown, newSim, serveTown } from '../helpers';
import { PeoplePage } from '../peoplePage';

/** The people behind the doors of a real town: City Life's own, each of them in one place at a time. */

/** The parts of the page a door asks, that a page without a browser hasn't got. */
function doors(sim: Sim): PeoplePage {
  const page = new PeoplePage(sim);
  Object.assign(page.game, { life: { people: page.people }, builderOn: null });
  Object.assign(page.game.renderer, { buildings: { look: () => 0 } });
  return page;
}
const until = (sim: Sim, hour: number) =>
  sim.advance(Math.round(((hour - hourOfDay(sim.state.tick) + 24) % 24) * TICKS_PER_HOUR));

describe('behind the doors of a town', () => {
  let sim: Sim;
  beforeAll(() => {
    sim = newSim();
    buildTown(sim);
    serveTown(sim);
    sim.advance(26 * 24 * TICKS_PER_HOUR);
  }, 120_000);

  /** Everybody behind every door at this hour: whose key, and where. */
  async function everybody(page: PeoplePage): Promise<Map<string, string[]>> {
    const out = new Map<string, string[]>();
    const note = (where: string, site: Awaited<ReturnType<typeof siteAt>>) => {
      for (const g of site?.guests ?? []) {
        const k = personKey(g.person.id);
        out.set(k, [...(out.get(k) ?? []), where]);
      }
    };
    for (const b of page.world.buildings.values()) {
      if (noEntry(page.game, { building: b.id })) continue;
      const first = await siteAt(page.game, { building: b.id });
      note(`${b.def} ${b.id}`, first);
      for (let n = 1; n < first!.doors; n++)
        note(`${b.def} ${b.id}/${n}`, await siteAt(page.game, { building: b.id }, n));
    }
    for (const c of page.world.civics.values())
      if (!noEntry(page.game, { civic: c.id })) note(c.def, await siteAt(page.game, { civic: c.id }));
    return out;
  }

  it('the hours are City Life’s', () => {
    expect(HOURS.work).toEqual(AT_WORK);
    expect(HOURS.school).toEqual(AT_SCHOOL);
  });

  it('a home has its own people in it, whoever would be there', async () => {
    until(sim, 23.5);
    const page = doors(sim);
    let met = 0;
    for (const id of page.homes().slice(0, 12)) {
      const facts = await page.facts(id);
      const starts = doorsOf(page.world.options.seed, facts, sim.state.tick);
      const all = page.people.residents(facts, 0, facts.pop).map((p) => personKey(p.id));
      const seen: string[] = [];
      for (let n = 0; n < starts.length; n++) {
        const site = (await siteAt(page.game, { building: id }, n))!;
        expect(site.door).toBe(n);
        // (Half past eleven at night: they are all in, and all asleep.)
        expect(site.guests.length).toBe(site.house!.people.length);
        for (const g of site.guests) {
          expect(g.asleep).toBe(asleepAt(g.person.age, 23.5));
          seen.push(personKey(g.person.id));
        }
        openSite(site, null);
      }
      expect(seen).toEqual(all.slice(0, seen.length));
      met += seen.length;
    }
    expect(met).toBeGreaterThan(20);
  });

  it('nobody is in two places, at any hour', async () => {
    let busy = 0;
    for (const hour of [7, 10, 12.5, 16, 19]) {
      until(sim, hour);
      const who = await everybody(doors(sim));
      for (const [k, where] of who) expect(where, `${k} at ${hour}`).toHaveLength(1);
      if (hour === 10) busy = [...who.values()].filter(([w]) => !w!.startsWith('R')).length;
    }
    // (And at ten in the morning, there is somebody at work.)
    expect(busy).toBeGreaterThan(10);
  }, 60_000);

  it('two players at one door meet the same people, saying the same things', async () => {
    until(sim, 10);
    const [mine, theirs] = [doors(sim), doors(sim)];
    const some = [...mine.world.buildings.values()].filter((b) => b.state === BState.Active).slice(0, 25);
    expect(some.length).toBeGreaterThan(5);
    for (const b of some)
      expect(await siteAt(mine.game, { building: b.id })).toEqual(
        await siteAt(theirs.game, { building: b.id }),
      );
  });

  it('looking in changes nothing in the city', async () => {
    const before = partHashes(sim);
    await everybody(doors(sim));
    expect(partHashes(sim)).toEqual(before);
  });

  it('the bells of a block say whose they are, and who would answer', async () => {
    until(sim, 23.5);
    const page = doors(sim);
    let blocks = 0;
    for (const b of page.world.buildings.values()) {
      const bells = await bellsOf(page.game, { building: b.id });
      if (!bells.length) continue;
      blocks++;
      expect(bells.length).toBeGreaterThan(1);
      for (const bell of bells) {
        const site = (await siteAt(page.game, { building: b.id }, bell.n))!;
        expect(site.doors).toBe(bells.length);
        expect(site.house!.people.map((p) => p.family)).toContain(bell.family);
        expect(bell).toMatchObject({ people: site.house!.people.length, home: site.guests.length });
        expect(bell.asleep).toBe(bell.home > 0);
      }
    }
    for (const c of page.world.civics.values()) expect(await bellsOf(page.game, { civic: c.id })).toEqual([]);
    expect(blocks).toBeGreaterThan(0);
  });

  it('says why nobody can come in', () => {
    const page = doors(sim);
    expect(noEntry(page.game, { building: 999_999 })).toMatch(/nothing there/);
    const b = [...page.world.buildings.values()][0]!;
    b.state = BState.Construction;
    expect(noEntry(page.game, { building: b.id })).toMatch(/being built/);
    b.state = BState.Abandoned;
    expect(noEntry(page.game, { building: b.id })).toMatch(/Nobody/);
  });
});

import { lifeReady } from '../../src/data/cityLife';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decodeSave } from '../../src/client/saves';
import { DRAWN, FINDS, type FindId } from '../../src/data/dig';
import { PAINTS } from '../../src/data/paints';
import { SCENARIO } from '../../src/data/scenarios';
import type { Home } from '../../src/sim/systems/home';
import { THROTTLES } from './atomSection';
import { runDeterminism, type DeterminismResult } from './determinism';
import { ALL_KINDS } from './scriptedTown';

/**
 * The cross-browser run's script, in Node (F13): it must issue every kind of command, or the
 * browsers never compare what that kind does. The cross-browser test checks the same, but only where
 * Playwright's browsers run; this keeps a new kind from slipping past the unit tests. Ten months
 * cover the script's every scripted month (the rest only grows the town).
 */
let played: DeterminismResult | undefined;
function run(): DeterminismResult {
  if (played) return played;
  const id = 'cleanslate';
  const save = decodeSave(new Uint8Array(readFileSync(`public/scenarios/${SCENARIO.get(id)!.save}`)));
  return (played = runDeterminism(10, { id, save }));
}

/** The JSON that follows a label in an atom entry (`impact {...}`, or the race's facts after a checksum). */
function after<T>(entry: string, from: string): T {
  return JSON.parse(entry.slice(entry.indexOf(from))) as T;
}

interface Blast {
  done: number;
  fled: number;
  levelled: number;
  lit?: number;
  fireAfter?: { d: number; id: number };
  over?: true;
}
/** The race's facts as a `mark` entry holds them. */
interface Facts {
  impact?: Blast;
}

describe('the cross-browser determinism script', () => {
  it('uses every kind of command', () => {
    expect(run().used).toEqual([...ALL_KINDS].sort());
    // (The whole script is played here, once for all of these: minutes, on a busy machine.)
  }, 900_000);

  // The High Street: closed to cars at step two, open again undone, and the save loads to the same town a day on.
  it('the high section closes a street, and saves it to the same town', () => {
    const high = run().high;
    expect(high.find((x) => x.startsWith('closed'))).toMatch(/^closed \d+(,\d+)* false \[\[/);
    expect(high.find((x) => x.startsWith('undone'))).toMatch(/^undone {2}undefined \[\] /);
    const [, a, b] = high.at(-1)!.split(' ');
    expect(a).toBe(b);
  });

  // A weekly challenge's run (M44): the town grew, the challenge ended, and the run replayed to the
  // same hash and score from the challenge alone (the browsers then compare all three).
  // Players' own buildings (M46): a landmark, a park and a fire station wearing models by hash (the
  // park's taken off and put back by undo), and the save loads to the same city a month on.
  it('the looks section dresses three buildings and saves them to the same city', () => {
    const [worn, , , [loaded, kept]] = [...run().looks.slice(0, 3), run().looks[3]!.split(' ')];
    expect(worn).toMatch(/^\d+:0123456789abcdef \d+:c581231f80504240 \d+:c581231f80504240$/);
    expect(loaded).toBe(kept);
  });

  // Paints: undone, the first leaves nothing behind; a removed district comes back in its own; the save loads to the
  // same city; and the colours are the ones written down here, in every browser.
  it('the paints section paints a city and its districts, and every engine gives the same colours', () => {
    const [bare, worn, removed, back, saves, sums] = run().paints;
    expect(bare).toBe('true');
    expect(worn).toBe('seaside Harbour:neon Old End:built');
    expect(removed).toBe('seaside Old End:built');
    expect(back!.split(' ').sort().join(' ')).toBe('End:- Harbour:neon Old seaside');
    const [loaded, kept] = saves!.split(' ');
    expect(loaded).toBe(kept);
    // (The browsers' are held to these by the cross-browser test.)
    expect(new Set(Object.values(JSON.parse(sums!) as object)).size).toBe(PAINTS.length);
  });

  it('the dress section dresses a city and its districts, and takes it all down to nothing', () => {
    const [bare, worn, removed, back, saves, year] = run().dress;
    expect(bare).toBe('true');
    expect(worn).toBe('Harbour:winter Station:none season');
    expect(removed).toBe('Station:none season');
    expect(back).toBe('Harbour:winter Station:- season');
    const [loaded, kept] = saves!.split(' ');
    expect(loaded).toBe(kept);
    expect(year!.split(' ')).toHaveLength(12);
  });

  // The zoo: another animal and a name, taken back and put back, and the save loads to the same city two months on.
  it('the zoo section lays out a zoo, changes who lives there, and saves it', () => {
    const [changed, ids, undone, , redone, saves, count] = run().zoo;
    expect(ids).not.toMatch(/-1/);
    expect(changed).toMatch(/zoogate.* \d+:zoo_capybara:\S+ \d+:zoo_kangaroo:Pavlova /);
    expect(undone).toMatch(/ \d+:zoo_penguin:\S+ \d+:zoo_kangaroo:/);
    expect(undone).not.toContain('Pavlova');
    expect(redone).toBe(changed);
    const [loaded, kept] = saves!.split(' ');
    expect(loaded).toBe(kept);
    expect(JSON.parse(count!)).toMatchObject({ open: 4, kinds: 4, waiting: 0, guests: expect.any(Number) });
  });

  // Something under the hill: a flag on most land there is, a pit dug by hand and by the diggers, and its hall.
  it('the dig section finds a place, digs in it, takes a state back and puts a hall over it', () => {
    const lines = run().dig;
    const zoned = lines.filter((l) => /^\w+, zoned /.test(l));
    const flags = lines.filter((l) => /^(coast|lakes|highlands|river) /.test(l));
    expect(flags).toHaveLength(4);
    expect(flags.filter((l) => !l.endsWith('null')).length, flags.join()).toBeGreaterThan(2);
    expect(flags[3]).toMatch(/^river \{/);
    // (With every lot wanted for something it stands on one of them, or behind.)
    expect(zoned).toHaveLength(3);
    for (const l of zoned) expect(l).toMatch(/"on":"(lot|field)"\}$/);
    const dug = lines.slice(0, -1 - DRAWN.length);
    expect(dug.filter((l) => / dig .*"state":2/.test(l))).toHaveLength(3);
    const [, hall, find] = / (\w+) \{"find":"(\w+)","state":5,"free":0\}/.exec(dug.at(-1)!)!;
    expect(hall).toBe(FINDS[find as FindId].hall);
    // Whatever else can be under there: another city for each of them.
    const others = lines.slice(-1 - DRAWN.length, -1);
    DRAWN.forEach((f, k) => expect(others[k]).toMatch(new RegExp(` dig \\{"find":"${f}","state":2,`)));
    expect(new Set(others.map((l) => l.split(' ').at(-1))).size).toBe(DRAWN.length);
    const [loaded, kept] = lines.at(-1)!.split(' ');
    expect(loaded).toBe(kept);
  });

  // The mayor's house: the works done once each, both rooms filled till no more fits, and a duck for every friend.
  it('the home section gives a house, fills it, sells some of it, and rings the bell', () => {
    const lines = run().home;
    expect(JSON.parse(lines[0]!)).toMatchObject({ type: 'placeBuilding', def: 'mayorhouse' });
    const state = lines
      .filter((l) => l.includes('"straight"'))
      .map((l) => JSON.parse(l.slice(l.indexOf('{'), l.lastIndexOf('}') + 1)) as Home);
    expect(state[1]).toMatchObject({ straight: 2, did: ['slide', 'pond'] });
    const { things, ducks } = state.at(-1)!;
    expect(new Set(things.map((t) => t.room))).toEqual(new Set([0, 1]));
    expect(things.length).toBeGreaterThan(12);
    expect(ducks).toEqual([2, 3, 9]);
    const [loaded, kept] = lines.at(-1)!.split(' ');
    expect(loaded).toBe(kept);
  });

  // City Life: a choice taken back leaves the city as it was, a beach undone leaves none, and the save
  // with both in it loads to the same city a month on.
  it('the life section keeps festivals and a beach, takes them back to nothing, and saves them', () => {
    const { festivals, water, lands } = run().life;
    const [chosen, calledOff, , held] = festivals;
    const [painted, undone, taken, , saves] = water;
    expect(JSON.parse(chosen!)).toMatchObject({ harvest: { size: 'big' }, lights: { size: 'small' } });
    expect(calledOff).toBe('true false');
    expect(undone).toBe('true false');
    const cells = (s: string | undefined) => Number(s!.split(' ')[1]);
    expect(cells(painted)).toBeGreaterThan(10);
    expect(cells(taken)).toBeGreaterThan(0);
    expect(cells(taken)).toBeLessThan(cells(painted));
    // A festival held and a stadium's year: who won it is every browser's to agree on.
    const [, , , , year, league, played] = festivals;
    const [last] = JSON.parse(year!) as [Record<string, { times: number }>];
    expect(Object.keys(last).sort()).toEqual(['midsummer', 'townday']);
    if (league) expect(JSON.parse(league)).toMatchObject({ year: 2, titles: {} });
    for (const both of [held, saves, ...(played ? [played] : [])]) {
      const [loaded, kept] = both!.split(' ');
      expect(loaded).toBe(kept);
    }
    // Two seeds of each new land, all four different ground.
    expect(lands).toHaveLength(4);
    expect(new Set(lands.map((l) => l.split(' ')[1])).size).toBe(4);
    const refused = run().refused;
    expect(refused).toContain('setFestival: A festival needs an open park or plaza');
    expect(refused).toContain('paintBeach: Too far from the water for a beach');
    if (!lifeReady('water')) return;
    // A ferry past the river town's bridge, its way in the same points everywhere, and people on it.
    const [way, riders] = water.slice(5);
    expect(way).toMatch(/^ferry 3 piers \d{2,} points 0,/);
    expect(Math.max(...riders!.split(' ').map((r) => Number(r.split(':')[1])))).toBeGreaterThan(50);
  });

  // A flying saucer and a giant duck, each left alone and then with what a mayor can do about it.
  it('the silly section has two visits of each, and the dark and the bread change them', () => {
    const { silly } = run().life;
    const acts = (from: number) => {
      const end = silly.findIndex((l, i) => i >= from && /^(ufo|duck) /.test(l));
      return { list: silly.slice(from, end).map((l) => l.split(' ')[1]!), next: end + 2 };
    };
    const lit = acts(0);
    const dark = acts(lit.next);
    const alone = acts(dark.next);
    const fed = acts(alone.next);
    expect(lit.list).toEqual(expect.arrayContaining(['arrive', 'look', 'beam', 'drop', 'press', 'leave']));
    expect(dark.list.filter((a) => a === 'beam').length).toBeLessThan(
      lit.list.filter((a) => a === 'beam').length,
    );
    expect(alone.list).toContain('eat');
    expect(fed.list.filter((a) => a === 'eat').length).toBeGreaterThan(0);
    const refused = run().refused;
    expect(refused.some((r) => r.startsWith('lightsOut: '))).toBe(true);
    expect(refused.some((r) => r.startsWith('layBread: '))).toBe(true);
  });

  it('the challenge section plays a run to its end and replays it to the same city', () => {
    const [, ended, replayed] = run().challenge;
    const [status, end, hash, score] = ended!.split(' ');
    expect(['won', 'lost']).toContain(status);
    expect(replayed).toBe(`true ${hash} ${score} ${end}`);
  });

  // The same for the bomb among friends (M40 step 10), at the end of the friends section: every browser is
  // asked about a strike put to the region and turned away and kept, a cloud that is deposited from the
  // page's baseline whatever way the wind blows (and added to only past what was taken in), and a bomb from
  // the friend that starts its flight here once: not before its launch is reported, not twice from one city.
  it("the friends' entries hold the bomb among friends: a strike kept, a cloud taken in, a bomb coming", () => {
    const friends = run().friends;
    const all = friends.join('\n');
    expect(all).toMatch(/"op":"atom"/);
    expect(all).toMatch(/"fired":\{"tick":\d+,"to":\d+,"name":"Brookside","slot":2\}/);
    expect(all).toMatch(/"deposited":[1-9]/);
    // The cloud is never "waiting" for a wind, and a lower total sets nothing down: `seen` ends at the highest total.
    expect(all).not.toMatch(/"waiting":true/);
    expect(all).toMatch(/\{"2":97\.75\}/);
    expect(all).toMatch(/"inbound":\{"from":\d+,"name":"Brookside","slot":2/);
    expect(all).toMatch(/"id":"2-1","from":\d+,"depth":1/);
    const refused = run().refused;
    expect(refused).toContain('opResolve: A bomb is already on its way to the city');
    // Not taken until the friend's launch is reported, and a second bomb from one city is no bomb that city has.
    expect(refused).toContain(
      'opResolve: The region has not shown this city the launch and the total war that go with that strike',
    );
    expect(refused).toContain('opResolve: That city has fired its one atom bomb at this one already');
  });

  // What the browsers are asked to agree on has to be in the entries: a section that went green while the
  // blast was one slice and no fire was set would compare nothing about either (the strike's cap on a
  // slice and the fire ring's resumption are the code of those two).
  it("the atom section's entries hold the whole story, the blast in slices and the fires over ticks", () => {
    const atom = run().atom;
    const entry = (label: string) => atom.filter((e) => e.startsWith(`${label} `));
    const im = after<Blast>(entry('impact')[0]!, '{');
    expect(im.over).toBe(true);
    // Slices: more than one, each at most the cap, and the buildings levelled add up past one slice's worth.
    expect(im.done).toBeGreaterThan(1);
    expect(im.levelled).toBeGreaterThan(THROTTLES.slice);
    expect(im.levelled).toBeLessThanOrEqual(im.done * THROTTLES.slice);
    expect(im.fled).toBeGreaterThan(0);
    // The fire ring: lit over more than one tick, and the place it reached is kept.
    expect(im.lit).toBeGreaterThan(THROTTLES.firesPerTick);
    expect(im.fireAfter).toBeDefined();
    const lit = atom
      .filter((e) => /^blast\+\d+ /.test(e))
      .map((e) => after<Facts>(e, '{"fuel"').impact?.lit ?? 0);
    expect(lit.length).toBeGreaterThan(THROTTLES.firesPerTick);
    expect(lit.filter((n, k) => k > 0 && n > lit[k - 1]!).length).toBeGreaterThan(1);
    const levelled = atom
      .filter((e) => /^slice \d+ /.test(e))
      .map((e) => after<Facts>(e, '{"fuel"').impact?.levelled ?? 0);
    expect(levelled.length).toBeGreaterThan(1);
    expect(levelled.every((n, k) => k === 0 || n >= levelled[k - 1]!)).toBe(true);
    // The saboteurs: one caught and one through, in the entry that compares them.
    const spy = entry('spy')[0]!;
    expect(spy).toMatch(/was caught in/);
    expect(spy).toMatch(/atom bomb works: its race is put back/);
    // The dome stopped the first bomb, and the race ended with two bombs landed here and one stopped.
    expect(after<{ down: number }>(entry('dome')[1]!, '{').down).toBeGreaterThan(1000);
    const ended = after<[{ boom: number; stopped: number }, { stage: string }]>(entry('ended')[0]!, '[');
    expect(ended[0]).toMatchObject({ boom: 2, stopped: 1 });
    expect(ended[1].stage).toBe('spent');
  });
});

import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AGES,
  AVOID,
  DIARY,
  DIARY_FACTS,
  DIARY_REST,
  FAMILY_NAMES,
  FIRST_NAMES,
  FOLLOW,
  JOBS,
  MIND,
  MIND_ANY,
  MIND_BATTLE,
  MIND_PLACE,
  type DiaryKind,
  type Line,
} from '../src/data/people';
import { cleanFollowed, diaryText, personOf, residentsOf, type Followed } from '../src/client/people';
import { begin, hear, monthOf, newMonth, review } from '../src/client/peopleDiary';
import { isResidents, linesFor, stageOf, workplaceFor, type Town } from '../src/client/peopleLife';
import { fullName, personKey, samePerson, type Person, type PersonId } from '../src/client/peopleWho';
import type { ClientWorld } from '../src/client/world';
import { FESTIVAL_IDS } from '../src/data/festivals';
import type { TripSample } from '../src/sim/systems/traffic';
import { Sim } from '../src/sim/sim';
import type { HomeFacts } from '../src/sim/systems/homeFacts';
import { BState } from '../src/sim/world/buildings';
import {
  HOURS_PER_DAY,
  MONTHS_PER_YEAR,
  START_TICK_OFFSET,
  TICKS_PER_MONTH,
  TICKS_PER_YEAR,
} from '../src/sim/time';
import { buildTown, newSim, placeAlong, serveTown } from './helpers';
import { PeoplePage } from './peoplePage';

/** Residents with names (City Life, feature 1). */

const say = (l: Line) => (typeof l === 'string' ? l : l.say);
const KINDS = Object.keys(DIARY) as DiaryKind[];
const ALL_WORDS: string[] = [
  ...KINDS.flatMap((k) => DIARY[k].map(say)),
  ...MIND.flatMap((m) => m.lines.map(say)),
  ...MIND_PLACE.good.map(say),
  ...MIND_PLACE.bad.map(say),
  ...MIND_BATTLE.map(say),
  ...Object.values(MIND_ANY).flat(),
  ...Object.values(JOBS).flat(),
];

describe('the words', () => {
  it('names are a small download, plain letters, and no famous pair comes up in a hundred thousand', () => {
    expect([...FIRST_NAMES, ...FAMILY_NAMES].join(' ').length).toBeLessThan(6_000);
    for (const n of [...FIRST_NAMES, ...FAMILY_NAMES]) expect(n).toMatch(/^[A-Z][A-Za-z-]{1,14}$/);
    const seen = new Set<string>();
    let people = 0;
    for (let id = 1; people < 100_000; id++)
      for (const p of residentsOf(`city ${id % 7}`, { id, born: id * 11, pop: 80 }, 60 * TICKS_PER_YEAR)) {
        people++;
        seen.add(fullName(p));
      }
    for (const pair of AVOID) expect(seen.has(pair), pair).toBe(false);
    // (Plenty to go round: a town isn't full of the same few.)
    expect(seen.size).toBeGreaterThan(20_000);
  });

  it('nobody is hurt, ill, grieving or frightened', () => {
    const never =
      /\b(die[sd]?|dead|death|kill\w*|hurt\w*|blood\w*|sick\w*|ill|ambulance|hospital|disease|funeral|grave|cry\w*|cried|tears|weep\w*|terrified|scream\w*|hate\w*|stupid|ugly|fat|drunk|pub|beer|wine|gun\w*|shot|murder\w*|lonely|divorce\w*|widow\w*)\b/i;
    for (const w of ALL_WORDS) expect(w).not.toMatch(never);
  });

  it('a line is short, ends as a sentence does, and has no gap its kind isn’t given a fact for', () => {
    for (const k of KINDS) {
      const facts = DIARY_FACTS[k] ?? ['street'];
      expect(DIARY[k].length, k).toBeGreaterThan(0);
      for (const l of DIARY[k]) {
        const text = say(l);
        expect(text.length, text).toBeLessThan(125);
        for (const [, gap] of text.matchAll(/\{(\w+)\}/g)) expect(facts, `${k}: ${text}`).toContain(gap);
        if (k !== 'thought') expect(text, text).toMatch(/[.!?)”]$/);
      }
    }
    for (const w of [...MIND.flatMap((m) => m.lines.map(say)), ...Object.values(MIND_ANY).flat()])
      expect(w.length, w).toBeLessThan(95);
    for (const k of Object.keys(DIARY_REST)) expect(KINDS).toContain(k);
  });

  it('whoever may write a kind has words for it', () => {
    const grown: DiaryKind[] = [
      'university',
      'graduated',
      'leftSchool',
      'job',
      'jobAway',
      'jobBack',
      'promoted',
      'laidOff',
    ];
    grown.push('workShut', 'workFire', 'retired');
    for (const k of KINDS) {
      // (A child has no work to lose; a pensioner no first day at school.)
      if (!grown.includes(k) && !['vote', 'school', 'highSchool'].includes(k))
        expect(linesFor(DIARY[k], 'adult').length, k).toBeGreaterThan(0);
      if (grown.includes(k)) expect(linesFor(DIARY[k], 'adult').length, k).toBeGreaterThan(0);
    }
    for (const k of [
      'met',
      'movedIn',
      'birthday',
      'school',
      'snow',
      'spring',
      'summer',
      'autumn',
      'winter',
    ] as const)
      expect(linesFor(DIARY[k], 'child').length, k).toBeGreaterThan(0);
    expect(linesFor(DIARY.highSchool, 'teen').length).toBeGreaterThan(0);
  });

  it('no factor is given words twice: only the first would ever be said', () => {
    const on = MIND.map((m) => m.on.source);
    expect(on.filter((x, k) => on.indexOf(x) !== k)).toEqual([]);
  });

  it('there are words for every factor a home can have, bar the sick, who are left in peace', () => {
    const src = readFileSync('src/sim/systems/happiness.ts', 'utf8');
    const labels = [...src.matchAll(/label:[^'\n]*'([^']+)'(?:[^'\n]*'([^']+)')?/g)]
      .flatMap((m) => [m[1]!, m[2]])
      .filter((l): l is string => !!l);
    expect(labels.length).toBeGreaterThan(25);
    const business = /^(Fully staffed|Not enough workers|Plenty of customers|Too few customers|Closed: )/;
    for (const l of labels) {
      if (business.test(l) || l === 'Sick residents without care' || l === 'Neighbourhood') continue;
      expect(
        MIND.some((m) => m.on.test(l)),
        l,
      ).toBe(true);
    }
  });
});

describe('households', () => {
  it('parents are older than their children, and a town a century old has all ages in it and nobody very old', () => {
    for (const years of [0, 25, 100]) {
      const tick = years * TICKS_PER_YEAR;
      const count = { tiny: 0, child: 0, teen: 0, adult: 0, old: 0 };
      let n = 0;
      for (let id = 1; id <= 300; id++) {
        const people = residentsOf('ages', { id, born: 0, pop: 12 }, tick);
        for (const p of people) {
          n++;
          count[stageOf(p.age)]++;
          expect(p.age).toBeGreaterThanOrEqual(0);
          expect(p.age, `${fullName(p)} in year ${years}`).toBeLessThan(AGES.coast);
          if (p.grownUp) continue;
          const parents = people.filter((o) => o.grownUp && o.household[0] === p.household[0]);
          for (const q of parents) expect(q.age - p.age, fullName(p)).toBeGreaterThanOrEqual(18);
        }
        // Nobody shares a first name with somebody they live with.
        for (const p of people) {
          const home = people.filter((o) => o.household[0] === p.household[0]).map((o) => o.first);
          expect(new Set(home).size).toBe(home.length);
        }
      }
      expect(count.adult / n, `adults in year ${years}`).toBeGreaterThan(0.45);
      expect((count.tiny + count.child + count.teen) / n, `children in year ${years}`).toBeGreaterThan(0.12);
      expect(count.old / n, `the retired in year ${years}`).toBeGreaterThan(0.03);
    }
  });

  it('whoever has been met stays who they are, whoever has their rooms now', () => {
    const home = { id: 9, born: 0, pop: 8 };
    const then = residentsOf('turns', home, 0);
    const later = residentsOf('turns', home, 90 * TICKS_PER_YEAR);
    expect(later.some((p) => p.id.turn)).toBe(true);
    for (const p of then) expect(fullName(personOf('turns', p.id, 90 * TICKS_PER_YEAR))).toBe(fullName(p));
    expect(new Set([...then, ...later].map((p) => personKey(p.id))).size).toBeGreaterThan(8);
  });
});

/** A served town with people in it, grown once and copied for each test. */
let grown: ReturnType<Sim['save']> | null = null;
function town(): Sim {
  if (!grown) {
    const sim = newSim({ disasters: false });
    buildTown(sim);
    serveTown(sim);
    sim.advance(3 * TICKS_PER_MONTH);
    grown = sim.save();
  }
  const sim = Sim.fromSave(structuredClone(grown));
  sim.testMode = true;
  return sim;
}

describe('the people of a town', () => {
  let clock = 0;
  beforeEach(() => {
    clock = 0;
    // (A second and more goes by between one look at the clock and the next.)
    vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1_100));
  });
  afterEach(() => vi.restoreAllMocks());

  it('are the same on two pages of a room, and after a save, and so is who is out in the street', async () => {
    const sim = town();
    // (A city opened from a save has its trips worked out over its first hours.)
    sim.advance(TICKS_PER_MONTH);
    const a = new PeoplePage(sim);
    const b = new PeoplePage(sim);
    for (const id of a.homes().slice(0, 12)) {
      const [fa, fb] = [await a.facts(id), await b.facts(id)];
      const tell = (page: PeoplePage, facts: typeof fa) =>
        page.people.residents(facts).map((p) => {
          const d = page.people.doing(p, facts);
          return [fullName(p), p.age, p.face, d, page.people.where(d), page.people.mind(p, facts)];
        });
      expect(tell(b, fb)).toEqual(tell(a, fa));
    }
    const trips = a.world.trips.filter((t) => t.purpose === 'work' || t.purpose === 'shop').slice(0, 40);
    expect(trips.length).toBeGreaterThan(10);
    for (const t of trips) await a.facts(t.from);
    const who = trips.map((t) => a.people.onTrip(t, false)?.person);
    const again = new PeoplePage(Sim.fromSave(structuredClone(sim.save())));
    for (const [k, t] of trips.entries()) {
      await b.facts(t.from);
      await again.facts(t.from);
      expect(who[k], `trip ${k}`).toBeTruthy();
      expect(b.people.onTrip(t, false)?.person).toEqual(who[k]);
      expect(again.people.onTrip(t, false)?.person).toEqual(who[k]);
      // Whoever is on the way to work works there, and nobody under age drives.
      const facts = await a.facts(t.from);
      if (t.purpose === 'work')
        expect(a.people.doing(who[k]!, facts)).toMatchObject({ kind: 'work', at: t.to });
      expect(a.people.onTrip(t, true)!.person.age).toBeGreaterThanOrEqual(AGES.adult);
    }
  });

  it('nobody is out twice at once, on foot or behind the wheel, and who is on a trip is the same on every page', () => {
    const sim = town();
    sim.advance(24 * 60);
    const residents = (page: PeoplePage) => page.world.trips.filter((t) => isResidents(page.world, t));
    /** Everybody who will sets out, in an order of the page's own. */
    const fill = (page: PeoplePage, turned: boolean) => {
      const { pedestrians, traffic } = page.game.renderer;
      const trips = residents(page).filter((t) => t.purpose !== 'event');
      const first = new Map<string, string>();
      let kept = 0;
      for (let round = 0; round < 3; round++)
        for (const [k, trip] of (turned ? [...trips].reverse() : trips).entries()) {
          const driving = (turned ? trips.length - 1 - k : k) % 2 === round % 2;
          const who = page.people.setsOut(trip, driving);
          if (who === null) kept++;
          if (typeof who !== 'object' || !who) continue;
          const p = page.people.person(who);
          expect(p.age).toBeGreaterThanOrEqual(driving ? AGES.adult : 10);
          const list = (driving ? traffic.cars : pedestrians.walkers) as unknown[];
          list.push({ id: list.length, trip, who });
          const name = `${trip.from}:${trip.to}:${trip.purpose}`;
          if (trip.purpose === 'work' && !first.has(name)) first.set(name, personKey(who));
        }
      const out = [...pedestrians.walkers, ...traffic.cars].map((o) => personKey(o.who as PersonId));
      expect(out.length).toBeGreaterThan(60);
      expect(new Set(out).size).toBe(out.length);
      // (A home has only so many: the rest of the round's cars and walkers stay in.)
      expect(kept).toBeGreaterThan(0);
      return first;
    };
    const [a, b] = [new PeoplePage(sim), new PeoplePage(sim)];
    const was = fill(a, false);
    expect(fill(b, true)).toEqual(was);
    // The next round of traffic, with everybody of this one still on the road: they stay who they are.
    sim.advance(24 * 60);
    a.world.applyFrame(structuredClone(sim.collectFrame()));
    a.people.begin(null);
    fill(a, false);
  });

  it('do as their home’s figures say: about as many work and learn as the sim has it', async () => {
    const page = new PeoplePage(town());
    let [adults, atWork, share] = [0, 0, 0];
    for (const id of page.homes()) {
      const facts = await page.facts(id);
      for (const p of page.people.residents(facts)) {
        const d = page.people.doing(p, facts);
        if (d.stage !== 'adult' || d.kind === 'student') continue;
        adults++;
        share += facts.workers ? facts.employed / facts.workers : 1;
        if (d.kind === 'work' || d.kind === 'away') atWork++;
      }
    }
    expect(adults).toBeGreaterThan(60);
    expect(Math.abs(atWork - share) / adults).toBeLessThan(0.12);
  });

  it('work where they would had each asked the whole town over, and somewhere else the moment it shuts', async () => {
    const page = new PeoplePage(town());
    const { world } = page;
    const at: Town = { world, street: () => 'the street' };
    /** The best offer there is within reach, looked for afresh (to a town it has never seen). */
    const plainly = (p: Person, home: HomeFacts) =>
      workplaceFor({ ...at, world: Object.create(world) as ClientWorld }, p, home);
    const everybody = async () => {
      const out: { p: Person; home: HomeFacts; work: number | null }[] = [];
      for (const id of page.homes()) {
        const home = await page.facts(id);
        for (const p of page.people.residents(home)) out.push({ p, home, work: workplaceFor(at, p, home) });
      }
      return out;
    };
    const before = await everybody();
    expect(before.length).toBeGreaterThan(60);
    for (const x of before) expect(plainly(x.p, x.home)).toBe(x.work);
    // The most popular of them shuts: the next frame says so, and nobody has it any more.
    const zoned = before.map((x) => x.work).filter((id) => id !== null && world.buildings.has(id));
    const shut = zoned.sort(
      (a, b) => zoned.filter((x) => x === b).length - zoned.filter((x) => x === a).length,
    )[0]!;
    page.sim.state.buildings.get(shut)!.state = BState.Abandoned;
    page.sim.markBuildingDirty(shut);
    await page.frame();
    const after = await everybody();
    expect(before.some((x) => x.work === shut)).toBe(true);
    for (const x of after) expect(x.work).not.toBe(shut);
    for (const x of after) expect(plainly(x.p, x.home)).toBe(x.work);
  });

  it('speak of their home’s real good and bad points, and a family rarely in chorus', async () => {
    const page = new PeoplePage(town());
    let [told, chorus, families] = [0, 0, 0];
    for (const id of page.homes(3)) {
      const facts = await page.facts(id);
      const by = new Map<number, string[]>();
      for (const p of page.people.residents(facts)) {
        const d = page.people.doing(p, facts);
        const { text, mood } = page.people.mind(p, facts);
        expect(text).toBeTruthy();
        const source = MIND.find((m) => m.lines.some((l) => say(l) === text));
        if (source) {
          told++;
          const f = facts.factors.find((x) => source.on.test(x.label));
          expect(f, text).toBeTruthy();
          expect(Math.sign(f!.value), text).toBe(mood);
        }
        // Out of work is only said by somebody who is.
        if (/interview shirt|forty firms/.test(text)) expect(d.kind).toBe('seeking');
        const [k] = p.household;
        by.set(k!, [...(by.get(k!) ?? []), text]);
      }
      for (const said of by.values()) {
        if (said.length < 2) continue;
        families++;
        if (new Set(said).size === 1) chorus++;
      }
    }
    expect(told).toBeGreaterThan(40);
    expect(chorus / families).toBeLessThan(0.1);
    // No power is all anybody talks of.
    const id = page.homes(4)[0]!;
    const facts = await page.facts(id);
    const dark = { ...facts, factors: [...facts.factors, { label: 'No power', value: -0.3 }] };
    for (const p of page.people.residents(dark)) {
      const { text } = page.people.mind(p, dark);
      if (stageOf(p.age) !== 'tiny')
        expect(MIND.find((m) => m.lines.some((l) => say(l) === text))!.on.test('No power'), text).toBe(true);
    }
  });

  it('introductions are to other parts of town, and nobody meets the mayor in another’s words', async () => {
    const page = new PeoplePage(town());
    const view = { x: 250, z: 850 };
    Object.assign(page.game, {
      flyTo: (at: { x: number; z: number }) => Object.assign(view, at),
      select: () => {},
    });
    const poses: { tilt?: number }[] = [];
    Object.assign(page.game.renderer, {
      // (Looking low over the rooftops, as Watch leaves the view after fireworks.)
      controller: { current: view, goal: { yaw: 0.4, tilt: -0.24 }, setPose: (p: object) => poses.push(p) },
    });
    const doors: { x: number; z: number }[] = [];
    for (let k = 0; k < FOLLOW.most; k++) {
      const p = await page.people.introduce();
      expect(p, `introduction ${k}`).toBeTruthy();
      expect(page.people.follow(p!.id)).toBe(true);
      const { x, z } = page.sim.state.buildings.get(p!.id.home)!;
      doors.push({ x, z });
    }
    // Each door is looked at from above the ones in front of it.
    expect(poses.length).toBe(FOLLOW.most);
    for (const p of poses) expect(p.tilt).toBeGreaterThanOrEqual(0);
    // The second is not the next door along.
    expect(Math.hypot(doors[1]!.x - doors[0]!.x, doors[1]!.z - doors[0]!.z)).toBeGreaterThan(200);
    for (const kind of ['met', 'movedIn'] as const) {
      const lines = page.people.followed.flatMap((f) => f.diary.filter((e) => e.kind === kind));
      expect(lines.length).toBeGreaterThan(3);
      expect(new Set(lines.map((e) => e.line)).size, kind).toBe(lines.length);
    }
  });

  it('whoever is followed keeps their place as a home empties and fills, and leaves only when it does', async () => {
    const sim = town();
    const page = new PeoplePage(sim);
    const id = page.homes(4)[0]!;
    const b = sim.state.buildings.get(id)!;
    const last = page.people.residents(await page.facts(id)).at(-1)!;
    expect(page.people.follow(last.id)).toBe(true);
    // Fewer living there: one of the others has gone instead.
    b.pop = 2;
    clock += 5_000;
    page.people.home(id);
    const two = page.people.residents(await page.facts(id));
    expect(two).toHaveLength(2);
    expect(two.map((p) => personKey(p.id))).toContain(personKey(last.id));
    const next = new PeoplePage(sim);
    expect(next.people.residents(await next.facts(id)).map((p) => p.id.slot)).toEqual([0, 1]);
    // It empties: they move away, kindly.
    page.world.buildings.get(id)!.state = 2;
    await page.frame();
    const gone = page.people.followed[0]!;
    expect(gone.gone).toMatchObject({ tick: sim.tick });
    expect(gone.diary.at(-1)!.kind).toBe('movedAway');
    expect(page.notices).toEqual([`${fullName(last)} has moved away from ${gone.at!.street}.`]);
    // A neighbour to follow instead, from another home close by.
    const neighbour = await page.people.neighbour(gone);
    expect(neighbour!.facts.id).not.toBe(id);
    expect(Math.hypot(neighbour!.facts.x - gone.at!.x, neighbour!.facts.z - gone.at!.z)).toBeLessThan(400);
  });

  it('a demolition undone brings them back as though they had never gone', async () => {
    const sim = town();
    const page = new PeoplePage(sim);
    const id = page.homes(3)[0]!;
    await page.follow(id);
    const before = page.lines();
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id } }).ok).toBe(true);
    await page.frame();
    expect(page.people.followed[0]!.gone).toBeTruthy();
    expect(page.lines()).toHaveLength(before.length + 1);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    await page.frame();
    expect(page.people.followed[0]!.gone).toBeUndefined();
    expect(page.lines()).toEqual(before);
  });

  it('nor has their work shut, or a new park opened, if that was undone', async () => {
    const sim = town();
    const page = new PeoplePage(sim);
    const undo = async () => {
      expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
      await page.frame();
    };
    let at = 0;
    for (const h of page.homes(2)) {
      const facts = await page.facts(h);
      const doing = (x: Person) => page.people.doing(x, facts);
      const p = page.people
        .residents(facts)
        .find((x) => doing(x).kind === 'work' && page.world.buildings.has(doing(x).at ?? -1));
      if (!p) continue;
      page.people.follow(p.id);
      at = doing(p).at!;
      break;
    }
    const f = page.people.followed[0]!;
    expect(f.work).toBe(at);
    await page.frame();
    const before = page.lines();
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id: at } }).ok).toBe(true);
    await page.frame();
    expect([f.work, f.diary.at(-1)!.kind]).toEqual([-1, 'workShut']);
    sim.advance(20);
    await undo();
    expect(f.work).toBe(at);
    expect(page.lines()).toEqual(before);

    const streets = [...sim.state.net.segments.values()].filter((s) => s.type === 'street');
    const near = (s: { id: number }) => {
      const c = sim.net.curve(s.id).pointAt(sim.net.curve(s.id).length / 2);
      return Math.hypot(c.x - f.at!.x, c.z - f.at!.z);
    };
    placeAlong(sim, 'park_small', streets.sort((a, b) => near(a) - near(b))[0]!.id);
    await page.frame();
    expect(f.diary.at(-1)!.kind).toBe('newPark');
    await undo();
    expect(page.lines()).toEqual(before);
  });

  it('write of a power cut once it is over and how long it was, a fire, a school, and new neighbours', async () => {
    const sim = town();
    const page = new PeoplePage(sim);
    const id = page.homes(3)[0]!;
    const { first } = await page.follow(id, (p) => stageOf(p.age) === 'adult');
    const kinds = () => page.people.followed[0]!.diary.map((e) => e.kind);
    expect(kinds().at(-1)).toBe('met');
    const { x, z } = page.world.buildings.get(id)!;
    const street = page.people.street({ x, z });
    expect(page.lines().at(-1)).toContain(street);
    // The lights go out: nothing yet, and then how long.
    const flags = page.world.buildings.get(id)!.flags;
    const set = async (f: number, hours: number) => {
      for (let h = 0; h < hours; h++) {
        sim.advance(60);
        const diff = structuredClone(sim.collectFrame());
        page.world.applyFrame(diff);
        page.world.buildings.get(id)!.flags = f;
        page.people.frame(diff);
      }
    };
    await set(flags | 2, 7);
    expect(kinds()).not.toContain('powerCut');
    await set(flags & ~2, 1);
    expect(kinds().at(-1)).toBe('powerCut');
    expect(page.lines().at(-1)).toContain('7 hours');
    // A fire at theirs, and one a street away they have nothing to say of.
    const tell = (events: { kind: string; id: number }[]) =>
      page.people.frame({ tick: sim.tick, events } as never);
    const far = page.homes().find((h) => {
      const o = page.world.buildings.get(h)!;
      return Math.hypot(o.x - x, o.z - z) > 200;
    })!;
    const count = kinds().length;
    tell([{ kind: 'fire', id: far }]);
    expect(kinds()).toHaveLength(count);
    tell([{ kind: 'fire', id }]);
    expect(kinds().at(-1)).toBe('fire');
    // A school opens: the real one, by its own command.
    const seg = [...sim.state.net.segments.values()].find((s) => s.type === 'street')!;
    const school = placeAlong(sim, 'primary', seg.id);
    await page.frame();
    expect(kinds().at(-1)).toBe('newSchool');
    const c = page.world.civics.get(school)!;
    expect(page.lines().at(-1)).toContain('primary school');
    expect(page.lines().at(-1)).toContain(page.people.street(c));
    expect(first.length).toBeGreaterThan(1);
  });

  it('a child starts school when the home has a place for them, and somebody whose work shuts finds more', async () => {
    const sim = town();
    const page = new PeoplePage(sim);
    // A child without a place yet.
    let id = 0;
    for (const h of page.homes(3)) {
      const facts = await page.facts(h);
      if (
        page.people
          .residents(facts)
          .some((p) => page.people.doing(p, facts).kind === 'noPlace' && stageOf(p.age) === 'child')
      ) {
        id = h;
        break;
      }
      sim.state.buildings.get(h)!.seat1 = 0;
    }
    if (!id) {
      for (const h of page.homes(3)) {
        clock += 5_000;
        if (page.people.residents(await page.facts(h)).some((p) => stageOf(p.age) === 'child')) id = h;
      }
      clock += 5_000;
      page.people.home(id);
      await page.facts(id);
    }
    expect(id, 'a child in town').toBeGreaterThan(0);
    await page.follow(id, (p) => stageOf(p.age) === 'child');
    expect(page.people.followed[0]!.school).toBeUndefined();
    const hold = async (months: number) => {
      for (let h = 0; h < months * HOURS_PER_DAY; h++) {
        sim.advance(60);
        sim.state.buildings.get(id)!.seat1 = 1;
        await page.frame();
      }
    };
    await hold(2);
    expect(page.people.followed[0]!.school).toBe(0);
    expect(page.people.followed[0]!.diary.map((e) => e.kind)).toContain('school');

    // A grown-up at work, whose workplace goes.
    let worker: Followed | undefined;
    for (const h of page.homes(2)) {
      const facts = await page.facts(h);
      const p = page.people.residents(facts).find((x) => {
        const at = page.people.doing(x, facts).at;
        return (
          page.people.doing(x, facts).kind === 'work' && at !== undefined && page.world.buildings.has(at)
        );
      });
      if (!p) continue;
      expect(page.people.follow(p.id)).toBe(true);
      worker = page.people.followed.at(-1);
      break;
    }
    const at = worker!.work!;
    const place = page.people.place(at)!;
    await page.frame();
    sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id: at } });
    await page.frame();
    expect(worker!.work).toBe(-1);
    expect(worker!.diary.at(-1)!.kind).toBe('workShut');
    expect(diaryText(worker!.diary.at(-1)!)).toContain(place.split(' on ')[0]!);
    await page.play(HOURS_PER_DAY * 3);
    // (Work enough in this town for them to be taken on somewhere, or away.)
    if (!worker!.gone) {
      expect(worker!.work).not.toBe(at);
      expect(worker!.diary.some((e) => ['job', 'jobAway'].includes(e.kind)) || worker!.work === -1).toBe(
        true,
      );
    }
  });

  it('six followed for two years write true things that don’t repeat, for one question a second at most', async () => {
    const sim = town();
    const page = new PeoplePage(sim);
    for (const id of page.homes(2)) {
      if (page.people.full) break;
      await page.follow(id);
    }
    expect(page.people.followed).toHaveLength(FOLLOW.most);
    expect(page.people.full).toBe(true);
    const hash = sim.hash();
    const asked = page.people.asked;
    for (let h = 0; h < 4; h++) await page.frame();
    expect(sim.hash()).toBe(hash);
    const months = 2 * MONTHS_PER_YEAR;
    await page.play(months * HOURS_PER_DAY);
    // Once a month each, and the first look.
    expect(page.people.asked - asked).toBeLessThanOrEqual((months + 2) * FOLLOW.most);
    const { followed } = page.people.report();
    const said = new Map<string, number>();
    if (process.env.DIARIES)
      for (const f of followed) console.log(`${f.name}, ${f.age}, ${f.role}\n  ${f.lines.join('\n  ')}`);
    for (const f of followed) {
      expect(f.lines, f.name).toHaveLength(f.diary.length);
      expect(new Set(f.lines).size, f.name).toBe(f.lines.length);
      if (!f.gone) expect(f.lines.length, f.name).toBeGreaterThan(8);
      expect(f.lines.length, f.name).toBeLessThan(FOLLOW.entries);
      // In order, and a birthday a year.
      for (let k = 1; k < f.diary.length; k++)
        expect(f.diary[k]!.tick).toBeGreaterThanOrEqual(f.diary[k - 1]!.tick);
      if (!f.gone) expect(f.diary.filter((e) => e.kind === 'birthday').length).toBe(2);
      for (const e of f.diary) {
        const key = `${e.kind}:${e.facts.said ?? e.line}:${Math.floor(e.tick / TICKS_PER_MONTH)}`;
        said.set(key, (said.get(key) ?? 0) + 1);
      }
    }
    // No two of them put a thing in the same words in the same month.
    const same = [...said].filter(([k, n]) => n > 1 && !/^(birthday|movedAway|met|movedIn)/.test(k));
    expect(same).toEqual([]);

    // Saved and opened again, they are as they were, and small.
    const add: { life?: { people: Followed[] } } = {};
    page.people.save(add);
    const text = JSON.stringify(add);
    expect(text.length).toBeLessThan(60_000);
    const open = new PeoplePage(sim, JSON.parse(text));
    expect(open.people.followed).toEqual(page.people.followed);
    expect(open.people.unread(open.people.followed[0]!)).toBe(false);
  }, 240_000);
});

describe('what the town was out for', () => {
  /** Six people of a town, and events told to them as a frame would. */
  async function six() {
    const sim = town();
    const page = new PeoplePage(sim);
    for (const id of page.homes(3)) if (!page.people.full) await page.follow(id);
    const { followed } = page.people;
    for (const f of followed) f.diary = [];
    const t = { world: page.world, street: () => 'Mill Lane' };
    let month = 30;
    /** Something that happens in a month of its own, at an hour of it: who wrote what. */
    const tell = (kind: string, info: Record<string, string | number> = {}, { later = 0, id = 1 } = {}) => {
      month += 3;
      const tick = month * TICKS_PER_MONTH - START_TICK_OFFSET + 15 * 60 + later;
      const before = new Set(followed.flatMap((f) => f.diary));
      hear(t, followed, [{ kind, id, info }], tick);
      return followed.flatMap((f) =>
        f.diary.filter((e) => !before.has(e)).map((e) => ({ e, text: diaryText(e)! })),
      );
    };
    return { sim, page, followed, tell, now: () => month };
  }
  const kinds = (said: { e: { kind: string } }[]) => [...new Set(said.map((s) => s.e.kind))];

  it('a festival is written of once it is over, by its own name, in the month it was held', async () => {
    const { tell, now } = await six();
    expect(tell('festival', { festival: 'harvest', size: 'big', visitors: 900 })).toEqual([]);
    for (const id of FESTIVAL_IDS) {
      const said = tell('festivalOver', { festival: id, size: 'big', visitors: 900, cost: 1 });
      if (said.length) expect(kinds(said), id).toEqual([id]);
    }
    // One that ends with the month is announced in the next one's first hour: it was last month's.
    const late = tell('festivalOver', { festival: 'newyear', size: 'big' }, { later: 9 * 60 + 48 });
    for (const { e } of late) expect(monthOf(e.tick)).toBe(now());
    const off = tell('festivalOff', { festival: 'lights', why: 'there isn’t the money for it' });
    expect(kinds(off).filter((k) => k !== 'festivalOff')).toEqual([]);
    expect(tell('festivalOff', { festival: 'club', why: 'there isn’t the money for it' })).toEqual([]);
  });

  it('a match as it went, and finals day by everybody', async () => {
    const { tell, followed } = await six();
    const played = (info: Record<string, string | number>) =>
      tell('matchResult', { us: 'Ashford', them: 'Norton', crowd: 900, ...info });
    let wrote = 0;
    for (const [home, away, kind] of [
      [3, 1, 'matchWon'],
      [0, 2, 'matchLost'],
      [1, 1, 'matchDrawn'],
      [2, 0, 'matchWon'],
      [1, 2, 'matchLost'],
    ] as const) {
      const said = played({ home, away });
      wrote += said.length;
      for (const { e, text } of said) {
        expect([kind, 'match']).toContain(e.kind);
        // (As it is said: the winners' goals first.)
        if (/\d–\d/.test(text)) expect(text).toContain(`${Math.max(home, away)}–${Math.min(home, away)}`);
      }
    }
    // Some of them go, and some hardly notice there is a team.
    expect(wrote).toBeGreaterThan(0);
    expect(wrote).toBeLessThan(5 * followed.length);

    // A final won is written of as the trophy is, and one lost on penalties was lost.
    expect(played({ home: 2, away: 1, cup: 'cup' })).toEqual([]);
    expect(kinds(tell('titleWon', { title: 'cup', us: 'Ashford' }))).toEqual(['title']);
    const lost = played({ home: 1, away: 1, cup: 'cup', pens: '3–4' });
    expect(kinds(lost)).toEqual(['finalLost']);
    expect(lost.some((s) => s.text.includes('1–1, on penalties'))).toBe(true);
    // Keeping off the bottom is no trophy.
    expect(tell('titleWon', { title: 'spoon', us: 'Ashford' })).toEqual([]);
    expect(kinds(played({ home: 1, away: 0, cup: 'spoon' }))).toEqual(['notBottom']);
    expect(kinds(played({ home: 0, away: 1, cup: 'spoon' }))).toEqual(['bottom']);
  });

  it('the first ferry, the beach shut and open, and water on its way down a dry river', async () => {
    const { tell } = await six();
    expect(kinds(tell('ferryStarted'))).toEqual(['ferry']);
    for (const [event, kind] of [
      ['beachDirty', 'beachShut'],
      ['beachClean', 'beachOpen'],
      ['flashFlood', 'flashFlood'],
    ] as const) {
      const said = [1, 2, 3].flatMap(() => tell(event, { x: 5, z: 6, hours: 6 }));
      expect(kinds(said), event).toEqual([kind]);
    }
  });

  it('quiet months in the desert and on the islands have no daffodils and no frost', async () => {
    const { page, followed, sim } = await six();
    const t = { world: page.world, street: () => 'Mill Lane' };
    const { weather } = page.world.stats;
    for (const [climate, kind] of [
      ['arid', 'desert'],
      ['tropical', 'island'],
    ] as const) {
      weather.climate = climate;
      for (const f of followed) f.diary = [];
      const f = followed[0]!;
      const facts = { ...(await page.facts(f.id.home)), factors: [] };
      for (let m = 1; m < 40; m++) {
        weather.season = (['spring', 'summer', 'autumn', 'winter'] as const)[Math.floor(m / 3) % 4]!;
        review(t, f, facts, sim.tick + m * TICKS_PER_MONTH, followed);
      }
      const wrote = new Set(f.diary.map((e) => e.kind));
      expect(wrote.has(kind), climate).toBe(true);
      for (const s of ['spring', 'summer', 'autumn', 'winter'] as const) expect(wrote.has(s), s).toBe(false);
    }
  });

  it('somebody walking to it from home is one of the home, and nobody comes to work there by it', async () => {
    const sim = town();
    const page = new PeoplePage(sim);
    const id = page.homes(3)[0]!;
    const facts = await page.facts(id);
    const trip = { from: id, to: 77, purpose: 'event', legs: [], weight: 1 } as unknown as TripSample;
    const who = page.people.onTrip(trip, false)!;
    expect(who.facts!.id).toBe(id);
    expect(page.people.residents(facts).map((p) => personKey(p.id))).toContain(personKey(who.person.id));
    expect(who.person.age).toBeGreaterThanOrEqual(AGES.child);
    expect(page.people.doing(who.person, facts).at).not.toBe(77);
    // Whoever the player follows there goes first; one from out of town is nobody's neighbour.
    await page.follow(id, (p) => p.age >= AGES.child && !samePerson(p.id, who.person.id));
    expect(personKey(page.people.onTrip(trip, false)!.person.id)).toBe(
      personKey(page.people.followed[0]!.id),
    );
    expect(page.people.onTrip({ ...trip, from: 0 }, true)!.facts).toBeNull();
  });
});

describe('a whole life', () => {
  it('goes from a small child to the coast, a step at a time, and nothing is out of order', async () => {
    const sim = town();
    const page = new PeoplePage(sim);
    const kinds: Record<string, number[]> = {};
    let seen = 0;
    for (const home of page.homes(3)) {
      const facts: HomeFacts = {
        ...(await page.facts(home)),
        workers: 10,
        employed: 10,
        seats: [1, 1, 1],
        factors: [],
      };
      const t = { world: page.world, street: () => 'Mill Lane' };
      const p = residentsOf(sim.state.options.seed, facts, sim.tick, facts.pop).find((x) => x.age < 5);
      if (!p) continue;
      seen++;
      const f = begin(t, p, facts, sim.tick, {}, []);
      const told: { kind: string; age: number; text: string | null }[] = [];
      const note = (tick: number, before: number) => {
        for (const e of f.diary
          .filter((x) => x.tick === tick)
          .slice(-Math.max(0, f.diary.length - before) || undefined))
          told.push({
            kind: e.kind,
            age: personOf(sim.state.options.seed, p.id, tick).age,
            text: diaryText(e),
          });
      };
      for (let m = 1; m <= 95 * MONTHS_PER_YEAR && !f.gone; m++) {
        const tick = sim.tick + m * TICKS_PER_MONTH;
        const before = f.diary.length;
        newMonth(t, f, tick, []);
        if (!f.gone) review(t, f, facts, tick, []);
        note(tick, before);
        expect(f.diary.length).toBeLessThanOrEqual(FOLLOW.entries);
      }
      for (const e of told) {
        expect(e.text, e.kind).toBeTruthy();
        (kinds[e.kind] ??= []).push(e.age);
      }
      expect(f.gone).toMatchObject({ coast: true });
      const at = (k: string) => told.findIndex((e) => e.kind === k);
      expect(at('school')).toBeLessThan(at('highSchool'));
      expect(at('highSchool')).toBeLessThan(at('leftSchool'));
      expect(at('retired')).toBeGreaterThan(at('leftSchool'));
      expect(at('movedAway')).toBe(told.length - 1);
      if (seen > 5) break;
    }
    expect(seen, 'small children in town').toBeGreaterThan(1);
    expect(new Set(kinds.school)).toEqual(new Set([AGES.child]));
    expect(new Set(kinds.highSchool)).toEqual(new Set([AGES.teen]));
    expect(new Set(kinds.retired)).toEqual(new Set([AGES.old]));
    expect(new Set(kinds.movedAway)).toEqual(new Set([AGES.coast]));
    expect(kinds.job?.length).toBeGreaterThan(0);
    expect(kinds.university?.length ?? 0).toBeLessThanOrEqual(seen);
  });

  /** Somebody of a town who will do, followed, and a month at a time of whatever their home says. */
  async function one(fit: (age: number) => boolean) {
    const sim = town();
    const page = new PeoplePage(sim);
    const t = { world: page.world, street: () => 'Mill Lane' };
    for (const home of page.homes(3)) {
      const facts: HomeFacts = {
        ...(await page.facts(home)),
        workers: 10,
        employed: 10,
        toRegion: 0,
        seats: [0, 0, 0],
        factors: [],
      };
      const p = residentsOf(sim.state.options.seed, facts, sim.tick, facts.pop).find((x) => fit(x.age));
      if (!p) continue;
      const f = begin(t, p, facts, sim.tick, {}, []);
      let m = 0;
      const month = (now: Partial<HomeFacts>, k = 1) => {
        for (; k > 0; k--) review(t, f, { ...facts, ...now }, sim.tick + ++m * TICKS_PER_MONTH, []);
      };
      return { f, month, page, count: (kind: DiaryKind) => f.diary.filter((e) => e.kind === kind).length };
    }
    throw new Error('nobody of that age');
  }

  it('has one first day at each school, however often the home’s places come and go', async () => {
    const { f, month, count } = await one((age) => age === AGES.child);
    for (let k = 0; k < 4; k++) {
      month({ seats: [1, 0, 0] }, 2);
      expect(f.school).toBe(0);
      month({ seats: [0, 0, 0] }, 2);
      expect(f.school).toBeUndefined();
    }
    expect(count('school')).toBe(1);
    // (Kept in the save, for a diary that has lost its oldest pages.)
    expect(cleanFollowed(JSON.parse(JSON.stringify([f])))).toEqual([f]);
    f.diary = f.diary.filter((e) => e.kind !== 'school');
    month({ seats: [1, 0, 0] });
    expect(count('school')).toBe(0);
    // And there is still high school to come.
    month({ seats: [1, 1, 0] }, (AGES.teen - AGES.child) * MONTHS_PER_YEAR);
    expect(count('highSchool')).toBe(1);
  });

  it('nobody finishes at a university that isn’t there', async () => {
    const years = (AGES.graduate - AGES.adult + 1) * MONTHS_PER_YEAR;
    for (const stands of [true, false]) {
      const { f, month, page, count } = await one((age) => age >= AGES.adult && age < AGES.graduate);
      f.school = 2;
      delete f.work;
      page.world.civics.set(9_000, { id: 9_000, def: 'university', ...f.at! } as never);
      month({ seats: [0, 0, 1] });
      expect(f.school).toBe(2);
      if (!stands) page.world.civics.delete(9_000);
      month({ seats: [0, 0, stands ? 1 : 0] }, 2);
      expect(f.school).toBe(stands ? 2 : undefined);
      month({ seats: [0, 0, stands ? 1 : 0] }, years);
      expect(count('graduated')).toBe(stands ? 1 : 0);
      expect(f.work).toBeGreaterThanOrEqual(0);
    }
  });

  it('nobody gets their job back without a word of having lost it', async () => {
    const { f, month } = await one((age) => age > 25 && age < 50);
    month({}, 5);
    const from = f.diary.length;
    for (let k = 0; k < 4; k++) {
      month({ employed: 0 });
      month({}, 4);
    }
    const told = f.diary.slice(from).map((e) => e.kind);
    const work = told.filter((k) => ['laidOff', 'job', 'jobAway', 'jobBack'].includes(k));
    expect(work.map((k) => k === 'laidOff')).toEqual([true, false, true, false, true, false, true, false]);
  });

  it('one met at school had their first day long ago', async () => {
    const { f, month, count } = await one((age) => age === AGES.child);
    f.school = 0;
    month({ seats: [1, 0, 0] });
    month({ seats: [0, 0, 0] });
    month({ seats: [1, 0, 0] });
    expect(f.school).toBe(0);
    expect(count('school')).toBe(0);
  });
});

describe('a saved diary', () => {
  it('is checked: odd places of work, spells, homes and facts go, and the rest stays', () => {
    const good: Followed = {
      id: { home: 4, born: 10, slot: 2, turn: 1 },
      since: 900,
      diary: [{ tick: 900, kind: 'powerCut', line: 1, facts: { hours: '7 hours', street: 'Mill Lane' } }],
      at: { x: 3, z: 4, street: 'Mill Lane' },
      work: -1,
      school: 2,
      dark: 800,
      gone: { tick: 950, from: 'Mill Lane', coast: true },
    };
    expect(cleanFollowed([good])).toEqual([good]);
    const odd = {
      ...good,
      at: { x: 'left', z: 4, street: 'Mill Lane' },
      work: -7,
      school: 9,
      dark: 'very',
      gone: { tick: -1, from: 3 },
      diary: [
        { tick: 1, kind: 'constructor', line: 0, facts: {} },
        { tick: 1, kind: 'snow', line: 3, facts: { street: { toString: 'no' }, extra: Infinity } },
        { tick: 2, kind: 'snow', line: 0, facts: { street: 'x'.repeat(500) } },
      ],
    };
    const [f] = cleanFollowed([odd]);
    expect(f).toEqual({
      id: good.id,
      since: 900,
      diary: [
        { tick: 1, kind: 'snow', line: 3, facts: {} },
        { tick: 2, kind: 'snow', line: 0, facts: { street: 'x'.repeat(120) } },
      ],
    });
    expect(cleanFollowed([{ ...good, id: { ...good.id, turn: 1e9 } }])).toEqual([]);
  });
});

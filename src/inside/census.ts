/**
 * The door of a building in the city on this page, as a room has to know it (`Site`): what the building wears, who is
 * in at this hour, what it is like outside. It asks City Life who people are and what they do, and the sim nothing
 * but its read-only `home` query; a friend who looks at the same door at the same hour finds the same people.
 */
import { JOBS } from '../data/people';
import { ZONED_DEFS } from '../data/buildings';
import { CIVIC } from '../data/civic';
import { jobPlace, seedIn, type Doing, type Town } from '../client/peopleLife';
import { mix, residentAt, rollOf, samePerson, seedOf, type Person } from '../client/peopleWho';
import type { Game } from '../game';
import { assets } from '../render/assets/registry';
import { handmade } from '../render/assets/handmade';
import { ROLES } from '../models/roles';
import type { BakedModel } from '../models/baked';
import type { HomeShelf } from '../sim/systems/home';
import type { HomeFacts } from '../sim/systems/homeFacts';
import type { TripSample } from '../sim/systems/traffic';
import { dateOf, hourOfDay, TICKS_PER_HOUR } from '../sim/time';
import { BState } from '../sim/world/buildings';
import { noEntry, type Door } from '../client/entry';
import { along, type House } from './household';
import type { Coat } from './paint';
import { asleepAt, atHome, guestOf, HOURS, nightGuest, openAt, wearFor, type Site } from './site';
import type { Weather, When } from './sky';
import type { Guest } from './who';

/** Homes round a place that are asked who works, learns or calls there, and of each, how many people. */
const HOMES = 20;
const PEOPLE = 60;
const FAR = 900;
/** Doors a tower has, at the most: past that, the lift is broken. */
const DOORS = 60;

/** How far apart two places are, squared: exactly the same number in every browser. */
const apart = (a: { x: number; z: number }, b: { x: number; z: number }): number =>
  (a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z);

/** Its colours as it wears them. */
function coatOf(m: BakedModel | null, look: string | null): Coat {
  const out: Record<string, string> = {};
  // ("R011:e2ba86,,ffffff…": the first copy's paint, role by role; what isn't repainted is the model's own.)
  const worn = look?.split('|')[0]?.split(':')[1]?.split(',') ?? [];
  for (const role of ['wall', 'wall_alt', 'roof', 'awning', 'sign', 'accent', 'door'] as const) {
    const i = ROLES.indexOf(role);
    const own = m?.colors[i];
    const hex =
      worn[i] ||
      (own &&
        own
          .map((v) =>
            Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055))
              .toString(16)
              .padStart(2, '0'),
          )
          .join(''));
    if (hex) out[role] = `#${hex}`;
  }
  return out;
}

/** What it is like outside, now. */
export function whenOf(game: Game, high = 0): When {
  const w = game.world.stats.weather;
  const kind: Weather =
    w.kind === 'storm' ? 'rain' : w.kind === 'heat' ? 'clear' : w.kind === 'clear' ? 'clear' : w.kind;
  return {
    hour: hourOfDay(game.world.displayTick),
    season: w.season,
    weather: kind,
    snow: w.snow,
    high,
  };
}

/** A person's own number for this time of day: they are out for two hours or they aren't. */
const spell = (tick: number) => Math.floor(tick / (TICKS_PER_HOUR * 2));

/** Whether somebody on a shopping trip is in the shop now (a third of the day's are at any time). */
const inShop = (t: TripSample, tick: number): boolean =>
  t.purpose === 'shop' && mix(t.from, t.to, spell(tick), 77) % 3 === 0;

/** Places people look in at when they have nothing on: a library, a clinic, a park. */
const CALLS =
  /^(library|clinic|hospital|hotel|station|airport|stadium|university|police|conservatory|gardenexpo|park_large|seaport|landmark\d)$/;

/** Where somebody with nothing on has gone for an hour or two, or null: they are at home. */
function calling(game: Game, p: Person, d: Doing, facts: Pick<HomeFacts, 'x' | 'z'>, tick: number) {
  const hour = hourOfDay(tick);
  if (hour < 9 || hour >= 20 || p.age < 6 || !atHome(d, hour)) return null;
  const roll = rollOf(game.world.options.seed, p.id, 240 + (spell(tick) % 400));
  if (roll % 9) return null;
  const near = [...game.world.civics.values()]
    .filter((c) => CALLS.test(c.def) && apart(c, facts) < FAR * FAR)
    .sort((a, b) => a.id - b.id);
  return near.length ? near[Math.floor(roll / 9) % near.length]!.id : null;
}

/** The households of a home, by their doors: the slot each begins at. */
export function doorsOf(
  seed: string,
  home: { id: number; born: number; pop: number },
  tick: number,
): number[] {
  const out: number[] = [];
  for (let slot = 0; slot < home.pop && out.length < DOORS;) {
    out.push(slot);
    slot = residentAt(seed, home, slot, tick).household.at(-1)! + 1;
  }
  return out;
}

const ask = (game: Game, id: number): Promise<HomeFacts | null> =>
  game.client.query<HomeFacts | null>({ type: 'home', id }).catch(() => null);

/** The site behind a door, or null: it has gone. `door`: which of a home's. */
export async function siteAt(game: Game, on: Door, door = 0): Promise<Site | null> {
  if (noEntry(game, on)) return null;
  const { world } = game;
  const { seed } = world.options;
  const tick = world.stats.tick;
  const hour = hourOfDay(tick);
  const town: Town = {
    world,
    street: (x, z) => {
      const hit = world.net.nearestSegment({ x, z }, 60);
      return hit ? game.names.street(hit.seg) : 'the edge of town';
    },
  };
  if ('building' in on) {
    const b = world.buildings.get(on.building)!;
    const def = ZONED_DEFS.get(b.def)!;
    const look = game.renderer.buildings.look(b);
    const m = assets.zonedDesign(b.def, b.w, b.d, look);
    const kind = b.def[0] as 'R' | 'C' | 'I';
    const site: Site = {
      design: m?.id ?? b.def,
      def: b.def,
      kind,
      name: def.name,
      coat: coatOf(m, m ? assets.zonedAppearance(b.def, b.w, b.d, look) : null),
      roll: mix(seedOf(seed), b.id, 2) % 5000,
      house: null,
      guests: [],
      when: whenOf(game),
      door: 0,
      doors: 1,
      where: game.names.address(b.x, b.z),
    };
    if (kind !== 'R') {
      site.guests = await atWork(game, town, site, { id: b.id, x: b.x, z: b.z }, tick);
      return site;
    }
    const facts = await ask(game, b.id);
    if (!facts?.lived) return site;
    const doors = doorsOf(seed, facts, tick);
    const n = ((door % doors.length) + doors.length) % doors.length;
    const people = household(game, facts, doors[n]!);
    site.door = n;
    site.doors = doors.length;
    site.roll = mix(seedOf(seed), b.id, facts.born, doors[n]!) % 5000;
    // (The first doors are at the bottom; a tower of twenty floors looks over the roofs from half way up.)
    const tall = m?.h ?? 8;
    site.when.high = Math.min(1, ((n + 0.5) / doors.length) * Math.max(0, tall - 9) * 0.022);
    const { month } = dateOf(tick);
    const house: House = {
      seed,
      people,
      wealth: facts.wealth,
      season: site.when.season,
      hour,
      roll: site.roll,
      christmas: month === 11,
    };
    const by = world.net.nearestSegment(b, 60);
    if (by) house.along = along(by.s, b.side, by.seg, n);
    site.house = house;
    site.guests = people.flatMap((p) => {
      const d = game.life.people.doing(p, facts);
      if (!atHome(d, hour) || out(game, p, d, facts, tick)) return [];
      const asleep = asleepAt(p.age, hour);
      return guestOf(p, 'home', asleep ? 'Zzz.' : game.life.people.mind(p, facts).text, {
        asleep,
        role: game.life.people.role(d),
      });
    });
    return site;
  }
  const c = world.civics.get(on.civic)!;
  const def = CIVIC.get(c.def)!;
  // (One that wears a model of a player's own is furnished for what it does.)
  const m = c.look ? null : handmade.civic(def.id, c.variant % 4);
  const site: Site = {
    design: m?.id ?? def.id,
    def: def.id,
    kind: 'civic',
    name: def.name,
    coat: coatOf(m, null),
    roll: mix(seedOf(seed), c.id, 3) % 5000,
    house: null,
    guests: [],
    when: whenOf(game),
    door: 0,
    doors: 1,
    where: game.names.address(c.x, c.z),
  };
  if (c.home) {
    // (Two rooms, one over the other: the one upstairs is filed under the design with the slide, which begins in it.)
    const room = ((door % 2) + 2) % 2;
    const shelf = await game.client.query<HomeShelf>({ type: 'homeShelf' });
    const design = room ? 'mayorhouse-2' : 'mayorhouse';
    return { ...site, design, door: room, doors: 2, home: { civic: c.id, room, shelf } };
  }
  site.guests = await atWork(game, town, site, { id: c.id, x: c.x, z: c.z }, tick);
  return site;
}

/** A bell at the front of a block of flats: whose it is, and whether anybody would answer. */
export interface Bell {
  n: number;
  family: string;
  people: number;
  home: number;
  /** All those who are in are in bed. */
  asleep: boolean;
}

/** The bells of a building, from the ground floor up; none where there is only the one door. */
export async function bellsOf(game: Game, on: Door): Promise<Bell[]> {
  if (!('building' in on) || noEntry(game, on)) return [];
  const facts = await ask(game, on.building);
  if (!facts?.lived) return [];
  const tick = game.world.stats.tick;
  const hour = hourOfDay(tick);
  const doors = doorsOf(game.world.options.seed, facts, tick);
  if (doors.length < 2) return [];
  return doors.map((slot, n) => {
    const people = household(game, facts, slot);
    const home = people.filter((p) => {
      const d = game.life.people.doing(p, facts);
      return atHome(d, hour) && !out(game, p, d, facts, tick);
    });
    return {
      ...{ n, family: people[0]?.family ?? '', people: people.length, home: home.length },
      asleep: home.length > 0 && home.every((p) => asleepAt(p.age, hour)),
    };
  });
}

/** Those of one door: the household that begins at a slot, as many of it as live there now. */
function household(game: Game, facts: HomeFacts, slot: number): Person[] {
  const first = residentAt(game.world.options.seed, facts, slot, game.world.stats.tick);
  return game.life.people.residents(facts, slot, first.household.length);
}

/** The shop somebody of a home is in now (the first of their errands, if they have several), or null. */
function shopping(game: Game, p: Person, facts: HomeFacts, tick: number): number | null {
  const hour = hourOfDay(tick);
  if (hour < 8 || hour >= 21) return null;
  for (const t of game.world.trips)
    if (t.from === facts.id && inShop(t, tick)) {
      const who = game.life.people.onTrip(t, false, facts)?.person;
      if (who && samePerson(who.id, p.id)) return t.to;
    }
  return null;
}

/** Out and about: on the street now, in a shop, or looking in somewhere. */
function out(game: Game, p: Person, d: Doing, facts: HomeFacts, tick: number): boolean {
  const { renderer } = game;
  for (const list of [renderer.pedestrians.walkers, renderer.traffic.cars])
    for (const o of list) if (typeof o.who === 'object' && samePerson(o.who, p.id)) return true;
  return shopping(game, p, facts, tick) !== null || calling(game, p, d, facts, tick) !== null;
}

/** Somebody who lives nowhere in this city, of an age: there on business. */
function stranger(town: Town, at: number, n: number, tick: number, from: number, to: number): Person {
  for (let k = 0; ; k++) {
    const id = 0x40000000 | (mix(at, n, k, 9) & 0x3fffffff);
    const p = residentAt(seedIn(town), { id, born: 0 }, 0, tick);
    if ((p.age >= from && p.age < to) || k > 300) return p;
  }
}

/** Who works, learns, shops or waits at a place at this hour. */
async function atWork(
  game: Game,
  town: Town,
  site: Site,
  at: { id: number; x: number; z: number },
  tick: number,
): Promise<Guest[]> {
  const hour = hourOfDay(tick);
  if (!openAt(site, hour)) {
    // (The same somebody from closing time until the morning.)
    const night = 700 + (Math.floor(tick / TICKS_PER_HOUR / 24 - 0.5) % 5000);
    return [nightGuest(stranger(town, at.id, night, tick, 24, 66), mix(at.id, night, 31))];
  }
  const { world, life } = game;
  const school = /^(primary|highschool|university)$/.test(site.def);
  const lessons = school && hour >= HOURS.school[0] && hour < HOURS.school[1];
  const want = {
    staff: site.kind === 'I' || site.def === 'firestation' ? 3 : 2,
    pupils: school ? 7 : 0,
    calls: 3,
  };
  const staff: Guest[] = [];
  const pupils: Guest[] = [];
  const calls: Guest[] = [];
  const has = (p: Person) => [...staff, ...pupils, ...calls].some((g) => samePerson(g.person.id, p.id));

  const homes = [...world.buildings.values()]
    .filter((b) => b.def[0] === 'R' && b.state === BState.Active)
    .map((b) => ({ b, d: apart(b, at) }))
    .filter((q) => q.d < FAR * FAR)
    .sort((p, q) => p.d - q.d || p.b.id - q.b.id)
    .slice(0, HOMES);
  const errands = site.kind === 'C' ? world.trips.filter((t) => t.to === at.id && inShop(t, tick)) : [];
  const facts = await Promise.all(homes.map((q) => ask(game, q.b.id)));
  const teacher = site.def === 'primary' || site.def === 'highschool';
  // Everybody's hours are nine to five or so; whoever is on nights has come from out of town.
  const day = hour >= HOURS.work[0] && hour < HOURS.work[1];
  for (const f of facts) {
    if (!f?.lived) continue;
    if (staff.length >= want.staff && pupils.length >= want.pupils && calls.length >= want.calls) break;
    for (const p of life.people.residents(f, 0, PEOPLE)) {
      const d = life.people.doing(p, f);
      const mind = () => life.people.mind(p, f).text;
      if (d.at === at.id && d.kind === 'work' && day && staff.length < want.staff)
        staff.push(
          guestOf(p, teacher && !staff.length ? 'teacher' : 'work', mind(), {
            role: life.people.role(d),
            wear: wearFor(site.design, d.job),
          }),
        );
      else if (d.at === at.id && (d.kind === 'pupil' || d.kind === 'student') && lessons) {
        if (pupils.length < want.pupils)
          pupils.push(guestOf(p, 'pupil', mind(), { role: life.people.role(d) }));
      } else if (
        calls.length < want.calls &&
        calling(game, p, d, f, tick) === at.id &&
        shopping(game, p, f, tick) === null
      )
        calls.push(
          guestOf(p, /clinic|hospital/.test(site.def) ? 'patient' : 'shop', mind(), {
            role: life.people.role(d),
          }),
        );
    }
    // (A big town's towers take a while to read: the page has a frame to draw.)
    await new Promise((r) => setTimeout(r));
  }
  for (const t of errands) {
    if (calls.length >= want.calls) break;
    const f = await ask(game, t.from);
    const who = f && life.people.onTrip(t, false, f)?.person;
    if (!who || has(who) || shopping(game, who, f, tick) !== at.id) continue;
    const d = life.people.doing(who, f);
    // (Whoever ought to be at work or at school isn't at the shops, whatever their list says.)
    if (!atHome(d, hour)) continue;
    calls.push(guestOf(who, 'shop', life.people.mind(who, f).text, { role: life.people.role(d) }));
  }

  // Nobody of the neighbourhood works here: those who do come in from out of town.
  const place = jobPlace(town, at.id) ?? 'works';
  for (let n = staff.length; n < want.staff; n++) {
    const p = stranger(town, at.id, n, tick, 21, 64);
    const jobs = JOBS[place];
    const role = jobs[rollOf(seedIn(town), p.id, 210) % jobs.length]!;
    staff.push(
      guestOf(p, teacher && !staff.length ? 'teacher' : 'work', chat(town, p, at.id, n), {
        role: `${role[0]!.toUpperCase()}${role.slice(1)}`,
        wear: wearFor(site.design, role),
      }),
    );
  }
  if (site.kind === 'C' && !calls.length && hour < 20) {
    const p = stranger(town, at.id, 20 + (spell(tick) % 50), tick, 8, 80);
    calls.push(guestOf(p, 'shop', chat(town, p, at.id, 7), { role: 'Visiting' }));
  }
  return [...staff, ...pupils, ...calls];
}

/** Something to say for somebody who has no home here to have an opinion of. */
const CHAT = [
  'Lovely town, this. Lots of it.',
  'I came for a day. That was in spring.',
  'We’ve nothing like this at home. We’ve a pond.',
  'Is it always this tidy?',
  'I’m only here for the biscuits.',
  'My bus is at ten past. It’s always at ten past.',
] as const;
const chat = (town: Town, p: Person, at: number, n: number): string =>
  CHAT[(rollOf(seedIn(town), p.id, 231) + at + n) % CHAT.length]!;

import { HOME, HOME_WORKS, straightCost, type HomeWork } from '../../data/home';
import { fitsThere, HOME_KIND, HOME_ROOMS, ROOM_FULL, roomFor, type HomeThing } from '../../data/homeThings';
import { CIVIC } from '../../data/civic';
import { fail, ok, type Command, type CommandResult } from '../commands';
import type { Sim } from '../sim';
import type { SimState } from '../state';
import type { Civic } from '../world/civic';
import { DISASTER_KINDS, type DisasterKind } from './disasters';
import { challengeDef } from './scenario';

/**
 * The mayor's house (docs/plans/mayors-house.md): a city building the town gives away, with `Civic.home` on it, which
 * says what has been done to it and what stands in it. Nothing happens in it by itself: it changes when somebody
 * buys something, moves something or rings the bell. A city without one has nothing of it.
 */

export interface Home {
  /** What has been done to it, in the order of `HOME_WORKS`. */
  did: HomeWork[];
  /** How often it has been put straight. (It leans the other way each time.) */
  straight: number;
  things: HomeThing[];
  /** The number the next thing gets. */
  next: number;
  /** Friends who have rung the bell, by their numbers in the city: a duck each. */
  ducks: number[];
}

/** A house as the town gives it: a bed, and a chair to sit and wonder on. */
export const newHome = (): Home => ({
  did: [],
  straight: 0,
  things: [
    { n: 1, kind: 'oldchair', room: 0, x: 26, z: 24, turn: 1 },
    { n: 2, kind: 'oldbed', room: 1, x: 20, z: 24, turn: 0 },
  ],
  next: 3,
  ducks: [],
});

/** Which of its four models it wears: as it was given, with the slide, with the pond, and with both. */
export const homeLook = (h: Home): number =>
  (h.did.includes('slide') ? 1 : 0) + (h.did.includes('pond') ? 2 : 0);

/** A copy that shares nothing with it. */
export const copyHome = (h: Home): Home => ({
  ...h,
  did: [...h.did],
  things: h.things.map((t) => ({ ...t })),
  ducks: [...h.ducks],
});

export function homeForbids(sim: Sim): string | null {
  // (As the theme park and the dig: goals, stars and boards were made without it.)
  if (challengeDef(sim)) return 'No house for the mayor in this challenge';
  if (sim.state.scenario?.status === 'playing') return 'No house for the mayor in this scenario';
  if (sim.state.options.match) return 'No house for the mayor in a quick match';
  if (sim.state.options.editor) return 'Nobody is mayor of a map';
  return null;
}

/** The city's house for its mayor, if it stands. */
export function homeIn(s: SimState): Civic | null {
  for (const c of s.civics.values()) if (c.home) return c;
  return null;
}

/** The house a command is about, or why not. */
function homeOf(sim: Sim, id: number): Home | string {
  const home = sim.state.civics.get(id)?.home;
  return home ? (homeForbids(sim) ?? home) : 'There is no such house';
}

const poor = (sim: Sim, cost: number): boolean => !sim.state.options.sandbox && sim.state.treasury < cost;

/** Paid for, and part of what the house is worth from here on. */
function pay(sim: Sim, id: number, cost: number): void {
  const c = sim.state.civics.get(id)!;
  c.cost += cost;
  sim.spend(cost, 'construction');
}

/** Have something done to the house (`homeDo`): it is there at once. */
export function homeDo(sim: Sim, cmd: Extract<Command, { type: 'homeDo' }>, dryRun: boolean): CommandResult {
  const home = homeOf(sim, cmd.civic);
  if (typeof home === 'string') return fail(home);
  const { work } = cmd;
  if (work !== 'straight' && home.did.includes(work)) return fail('That is done already');
  const cost = work === 'straight' ? straightCost(home.straight) : HOME.costs[work];
  if (poor(sim, cost)) return fail('Not enough money');
  if (dryRun) return ok(cost);
  if (work === 'straight') home.straight++;
  else home.did = HOME_WORKS.filter((w) => w === work || home.did.includes(w));
  pay(sim, cmd.civic, cost);
  sim.events.push({ kind: 'homeDone', id: cmd.civic, info: { work, times: home.straight } });
  sim.civicLooks(cmd.civic);
  return ok(cost);
}

/** Buy a thing and put it somewhere, or (`n`) put one that is there somewhere else (`homePut`). */
export function homePut(
  sim: Sim,
  cmd: Extract<Command, { type: 'homePut' }>,
  dryRun: boolean,
): CommandResult {
  const home = homeOf(sim, cmd.civic);
  if (typeof home === 'string') return fail(home);
  const { n, room, x, z, turn } = cmd;
  const had = n === undefined ? undefined : home.things.find((t) => t.n === n);
  if (n !== undefined && !had) return fail('Somebody has sold it');
  const kind = HOME_KIND.get(had?.kind ?? cmd.kind ?? '');
  if (!kind || (!had && kind.old)) return fail('There is no such thing');
  if ((!had || had.room !== room) && !roomFor(home.things, room, kind)) return fail(ROOM_FULL);
  if (!fitsThere(room, kind, { x, z, turn }, home.things, n)) return fail('There is something there already');
  const cost = had ? 0 : kind.cost;
  if (poor(sim, cost)) return fail('Not enough money');
  if (dryRun) return ok(cost);
  if (had) Object.assign(had, { room, x, z, turn });
  else {
    home.things.push({ n: home.next, kind: kind.id, room, x, z, turn });
    pay(sim, cmd.civic, cost);
  }
  const put = had?.n ?? home.next++;
  sim.civicLooks(cmd.civic);
  return ok(cost, { info: { n: put } });
}

/** Sell a thing for half of what it cost (`homeSell`). */
export function homeSell(
  sim: Sim,
  cmd: Extract<Command, { type: 'homeSell' }>,
  dryRun: boolean,
): CommandResult {
  const home = homeOf(sim, cmd.civic);
  if (typeof home === 'string') return fail(home);
  const at = home.things.findIndex((t) => t.n === cmd.n);
  if (at < 0) return fail('Somebody has sold it');
  const cost = HOME_KIND.get(home.things[at]!.kind)?.cost ?? 0;
  const back = Math.round(cost * HOME.sells);
  if (dryRun) return ok(-back);
  home.things.splice(at, 1);
  // (What it cost is no part of the house any more: else it would be paid back twice.)
  const c = sim.state.civics.get(cmd.civic)!;
  c.cost = Math.max(0, c.cost - cost);
  if (back) sim.earn(back, 'refunds');
  sim.civicLooks(cmd.civic);
  return ok(-back);
}

/** Somebody is at the door (`ringBell`): the whole city hears it, and a friend who comes for the first time brings a duck. */
export function ringBell(sim: Sim, id: number, by: number, dryRun: boolean): CommandResult {
  const home = homeOf(sim, id);
  if (typeof home === 'string') return fail(home);
  if (dryRun) return ok(0);
  const first = by > 0 && !home.ducks.includes(by) && home.ducks.length < HOME.ducks;
  if (first) {
    home.ducks.push(by);
    sim.civicLooks(id);
  }
  sim.events.push({ kind: 'homeBell', id, info: { by, first: first ? 1 : 0 } });
  return ok(0);
}

/** Somebody is on the slide (`slideDown`): the city is none the richer for it, but whoever is looking sees them come down. */
export function slideDown(sim: Sim, id: number, by: number, foot: boolean, dryRun: boolean): CommandResult {
  const home = homeOf(sim, id);
  if (typeof home === 'string') return fail(home);
  if (!home.did.includes('slide')) return fail('There is no slide there yet');
  if (!dryRun) sim.events.push({ kind: 'homeSlide', id, info: { by, foot: foot ? 1 : 0 } });
  return ok(0);
}

/** What is on the shelf in the front room, which nobody can buy anything for. */
export interface HomeShelf {
  /** The front page of the day there were a thousand of us. */
  page: boolean;
  /** The travelling fair's present stands: they left a wheel as well. */
  wheel: boolean;
  /** The first disaster the town came through. */
  jar: 'none' | DisasterKind;
  /** The dig's hall is open, and it was about gnomes. */
  gnome: boolean;
}

/** Worked out from what the city remembers and what stands in it, so that everybody sees the same, and an old city has a full one. */
export function homeShelf(s: SimState): HomeShelf {
  const jar = s.chronicle.events.find((e) => e.kind === 'disaster')?.ref;
  return {
    page: s.progress.peak >= 1_000,
    wheel: s.fair === 'gone',
    jar: DISASTER_KINDS.find((k) => k === jar) ?? 'none',
    gnome: [...s.civics.values()].some(
      (c) => c.dig?.find === 'gnomes' && CIVIC.get(c.def)?.dig === 'hall' && !c.build,
    ),
  };
}

// ---------------------------------------------------------------- saved

const whole = (n: unknown, least: number, most: number): n is number =>
  Number.isInteger(n) && (n as number) >= least && (n as number) <= most;

/** What of a saved house is sound: anything that isn't is left out, thing by thing (`repairState`). */
export function repairHomes(s: SimState): void {
  let seen = false;
  for (const c of [...s.civics.values()]) {
    if (!CIVIC.get(c.def)?.home) {
      delete c.home;
      continue;
    }
    // (There is one mayor.)
    if (seen) {
      s.civics.delete(c.id);
      continue;
    }
    seen = true;
    const o = c.home as Partial<Home> | undefined;
    if (!o || typeof o !== 'object') {
      c.home = newHome();
      continue;
    }
    const things: HomeThing[] = [];
    const home: Home = {
      did: HOME_WORKS.filter((w) => Array.isArray(o.did) && o.did.includes(w)),
      straight: whole(o.straight, 0, 1e6) ? o.straight : 0,
      things,
      next: 1,
      ducks: [],
    };
    for (const t of Array.isArray(o.things) ? o.things : []) {
      const k = HOME_KIND.get(t?.kind);
      if (!k || !whole(t.n, 1, 1e9) || things.some((q) => q.n === t.n)) continue;
      if (!whole(t.room, 0, HOME_ROOMS.length - 1) || !whole(t.turn, 0, 3)) continue;
      if (!Number.isInteger(t.x) || !Number.isInteger(t.z)) continue;
      const { n, kind, room, x, z, turn } = t;
      if (!roomFor(home.things, room, k) || !fitsThere(room, k, { x, z, turn }, things)) continue;
      things.push({ n, kind, room, x, z, turn });
    }
    home.next = 1 + things.reduce((m, t) => Math.max(m, t.n), whole(o.next, 1, 2e9) ? o.next - 1 : 0);
    for (const by of Array.isArray(o.ducks) ? o.ducks : [])
      if (whole(by, 1, 1e9) && !home.ducks.includes(by) && home.ducks.length < HOME.ducks)
        home.ducks.push(by);
    c.home = home;
  }
}

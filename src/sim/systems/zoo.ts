import { CIVIC } from '../../data/civic';
import { ANIMAL, ANIMALS, ZOO, ZOO_NAMES, isZooName, zooId, type AnimalId } from '../../data/zoo';
import { TICKS_PER_MONTH } from '../time';
import { fail, ok, type CommandResult } from '../commands';
import { DMath, formatInt } from '../dmath';
import type { Sim } from '../sim';
import type { SimState } from '../state';
import type { Building } from '../world/buildings';
import { civicDef, civicOnline, civicRefund, type Civic } from '../world/civic';
import { joinedPieces } from '../world/zooPlan';
import { scenarioForbids } from './scenario';
import { parkShare, type WeatherState } from './weather';

/**
 * The zoo (docs/plans/zoo.md). Its pieces are civic buildings, joined to a gate on a road (`zooPlan.ts`); once an
 * hour this works out what is open, who comes and what they pay, and keeps it (`SimState.zoo`) for the systems that
 * read it: the visitors (`specialisations.ts`), the money (`economy.ts`) and the neighbours' mood (`happiness.ts`).
 *
 * A city with no zoo has no such key, and nothing here changes a sum of it.
 */

/** What the zoo is like this hour. Whole numbers but for `glad`. */
export interface ZooState {
  /** The gate, and the tick the zoo first opened with an animal to see. */
  gate: number;
  opened?: number;
  /** Enclosures open to visitors, those waiting for a keeper, and how many kinds of animal the open ones have. */
  open: number;
  waiting: number;
  kinds: number;
  /** Visitors a day at this hour's weather, and what they pay a month (a day of the calendar). */
  guests: number;
  tickets: number;
  /** How pleased the neighbours are to live by it, 0 to 1. */
  glad: number;
}

/** Everyone looked at once: the pieces that are joined and whole, and which enclosures have a keeper. */
export interface ZooLook {
  gate: Civic;
  /** The gate stands on a road that reaches the highway, whole and dry. */
  reached: boolean;
  /** Every piece joined to the gate. */
  joined: ReadonlyMap<number, Civic>;
  /** Enclosures with a keeper, those waiting for one, and those shut for repairs, each oldest first. */
  open: Civic[];
  waiting: Civic[];
  shut: Civic[];
  /** The kinds in the open ones, in the order of the list. */
  kinds: AnimalId[];
  /** Enclosures the keepers could look after, and how many snack stalls there are. */
  keeps: number;
  stalls: number;
}

const animalIn = (c: Civic): AnimalId => civicDef(c).zoo!.animal!;

export function zooPieces(s: SimState): Civic[] {
  const out: Civic[] = [];
  for (const c of s.civics.values()) if (CIVIC.get(c.def)?.zoo) out.push(c);
  return out;
}

export function zooLook(sim: Sim): ZooLook | null {
  const pieces = zooPieces(sim.state);
  if (!pieces.length) return null;
  const joined = joinedPieces(pieces);
  const gate = [...joined.values()][0];
  if (!gate) return null;
  const all = [...joined.values()].sort((a, b) => a.id - b.id);
  const part = (p: string) => all.filter((c) => civicDef(c).zoo!.part === p);
  const pens = part('pen');
  const whole = pens.filter(civicOnline);
  const keeps = ZOO.gateKeeps + ZOO.houseKeeps * part('keeper').filter(civicOnline).length;
  const open = whole.slice(0, keeps);
  const kinds = new Set(open.map(animalIn));
  return {
    gate,
    reached: civicOnline(gate) && !!gate.access && sim.isSegmentConnected(gate.access.seg),
    joined,
    open,
    waiting: whole.slice(keeps),
    shut: pens.filter((c) => !civicOnline(c)),
    kinds: ANIMALS.filter((a) => kinds.has(a)),
    keeps,
    stalls: part('snacks').filter(civicOnline).length,
  };
}

/** The share of the visitors the weather lets out. */
export function zooWeather(w: Pick<WeatherState, 'kind' | 'strength'>): number {
  const [light, heavy] = ZOO.rain;
  if (w.kind === 'storm') return ZOO.storm;
  if (w.kind === 'rain' || w.kind === 'snow') return light + (heavy - light) * w.strength;
  return 1;
}

/** The share of the open enclosures that a snack stall serves. */
const fed = (look: ZooLook): number =>
  look.open.length ? Math.min(1, (look.stalls * ZOO.stallServes) / look.open.length) : 0;

/** How many a zoo would draw if the whole world lived next door. */
export function zooDraw(look: Pick<ZooLook, 'open' | 'kinds'>, snacks: number): number {
  let n = 0;
  const seen = new Set<AnimalId>();
  for (const c of look.open) {
    const a = animalIn(c);
    n += ANIMAL.get(a)!.draw * (seen.has(a) ? ZOO.again : 1);
    seen.add(a);
  }
  const variety = Math.min(ZOO.varietyMost, ZOO.variety * Math.max(0, look.kinds.length - 1));
  return n * (1 + variety) * (1 + ZOO.snackDraw * snacks);
}

/** Visitors a day in fine weather, with the parks paid for as they are. */
function fineDay(sim: Sim, look: ZooLook): number {
  if (!look.reached || !look.open.length) return 0;
  const draw = zooDraw(look, fed(look)) * Math.min(1.25, sim.fundingEff('parks'));
  const reach = ZOO.outside + ZOO.residents * sim.state.totals.population;
  return draw > 0 ? (draw * reach) / (draw + reach) : 0;
}

/** Every game hour in a city with a piece of a zoo, or a memory of one. */
export function zooHour(sim: Sim): void {
  const s = sim.state;
  const look = zooLook(sim);
  if (!look) {
    delete s.zoo;
    return;
  }
  const was = s.zoo;
  const guests = Math.round(fineDay(sim, look) * zooWeather(s.weather));
  const pens = look.open.length + look.waiting.length;
  const cared = pens ? look.open.length / pens : 0;
  const zoo: ZooState = {
    gate: look.gate.id,
    ...(was?.opened === undefined ? {} : { opened: was.opened }),
    open: look.open.length,
    waiting: look.waiting.length,
    kinds: look.kinds.length,
    guests,
    tickets: Math.round(guests * (ZOO.ticket + ZOO.snack * fed(look))),
    glad: look.reached
      ? Math.round(100 * Math.min(1, look.kinds.length / ZOO.moodKinds) * (0.5 + 0.5 * cared)) / 100
      : 0,
  };
  if (zoo.opened === undefined && look.reached && look.open.length) {
    zoo.opened = s.tick;
    sim.events.push({ kind: 'zooOpened', id: look.gate.id });
  }
  // The last of the twelve has moved in.
  if (zoo.kinds === ANIMALS.length && was && was.kinds < ANIMALS.length)
    sim.events.push({ kind: 'zooFull', id: look.gate.id });
  s.zoo = zoo;
}

/** Those of them from out of town (`specialisationsHour`). */
export const zooVisitors = (sim: Sim): number => (sim.state.zoo ? sim.state.zoo.guests * ZOO.tourists : 0);

/** What the visitors pay a month (`monthlyRates`, the `zoo` line). */
export const zooTickets = (sim: Sim): number => sim.state.zoo?.tickets ?? 0;

/** The lift to a home's mood from a zoo near it (`happinessFactors`), or 0. */
export function zooMood(sim: Sim, b: Pick<Building, 'x' | 'z'>): number {
  const zoo = sim.state.zoo;
  if (!zoo?.glad) return 0;
  const gate = sim.state.civics.get(zoo.gate);
  if (!gate) return 0;
  const near = 1 - DMath.hypot(b.x - gate.x, b.z - gate.z) / ZOO.walk;
  return near > 0 ? ZOO.mood * Math.min(1, near * 1.4) * zoo.glad * parkShare(sim.state.weather) : 0;
}

// ---------------------------------------------------------------- the enclosure's own command

/** What its star is called: the name chosen, or the one it came with. */
export const starOf = (c: Pick<Civic, 'star' | 'variant'>): string =>
  c.star ?? ZOO_NAMES[c.variant % ZOO_NAMES.length]!;

/** What having another animal move in costs: what a new enclosure would, less what this one gives back. */
export const swapPrice = (c: Civic, to: AnimalId): number => CIVIC.get(zooId(to))!.cost - civicRefund(c);

/** Someone else moves in, or the star has a new name (`zooPen`). */
export function setZooPen(
  sim: Sim,
  cmd: { civic: number; animal?: AnimalId; name?: string },
  dryRun: boolean,
): CommandResult {
  const c = sim.state.civics.get(cmd.civic);
  const def = c && civicDef(c);
  if (!c || !def || def.zoo?.part !== 'pen') return fail('That is no enclosure');
  if (cmd.name !== undefined && !isZooName(cmd.name)) return fail('Choose a name from the list');
  const swap = cmd.animal !== undefined && cmd.animal !== def.zoo.animal;
  if (!swap) {
    if (cmd.name === undefined || cmd.name === starOf(c)) return fail('It is so already');
    if (!dryRun) {
      c.star = cmd.name;
      sim.civicStatusChanged(c.id);
    }
    return ok(0);
  }
  const to = CIVIC.get(zooId(cmd.animal!));
  if (!to) return fail('No such animal');
  const no = scenarioForbids(sim, { civic: to.id });
  if (no) return fail(no);
  if (!sim.isUnlocked(to.unlockPopulation))
    return fail(`Unlocks at ${formatInt(to.unlockPopulation)} residents`);
  if (!civicOnline(c)) return fail('It has to be mended first');
  const price = swapPrice(c, cmd.animal!);
  if (price > 0 && !sim.state.options.sandbox && sim.state.treasury < price) return fail('Not enough money');
  if (dryRun) return ok(price);
  c.def = to.id;
  c.cost = to.cost;
  if (cmd.name !== undefined) c.star = cmd.name;
  if (price > 0) sim.spend(price, 'construction');
  else sim.earn(-price, 'refunds');
  sim.civicStatusChanged(c.id);
  return ok(price);
}

// ---------------------------------------------------------------- saved

/** A save's own figures, or nothing if they aren't any (`repairState`): the next hour works them out again. */
export function repairZoo(v: unknown): ZooState | undefined {
  const o = v as ZooState | null;
  const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
  if (!o || typeof o !== 'object') return undefined;
  if (![o.gate, o.open, o.waiting, o.kinds, o.guests, o.tickets].every(whole)) return undefined;
  if (typeof o.glad !== 'number' || !(o.glad >= 0 && o.glad <= 1) || o.kinds > ANIMALS.length)
    return undefined;
  return {
    gate: o.gate,
    ...(whole(o.opened) ? { opened: o.opened } : {}),
    open: o.open,
    waiting: o.waiting,
    kinds: o.kinds,
    guests: o.guests,
    tickets: o.tickets,
    glad: o.glad,
  };
}

/** A star's name that is on no list goes; so does one on a building that has no animals. */
export function repairStars(s: SimState): void {
  for (const c of s.civics.values())
    if (c.star !== undefined && (!isZooName(c.star) || CIVIC.get(c.def)?.zoo?.part !== 'pen')) delete c.star;
}

// ---------------------------------------------------------------- for the page

/** What the inspector says about a piece of the zoo (`civicDetails`), and about the whole of it. */
export interface ZooDetails {
  part: 'gate' | 'pen' | 'keeper' | 'snacks';
  animal: AnimalId | null;
  star: string | null;
  /** Joined to the gate, and (an enclosure) whether it is open to visitors, and why not. */
  joined: boolean;
  open: boolean;
  why: 'gate' | 'road' | 'keeper' | 'mending' | null;
  /** The whole zoo: enclosures open and waiting, kinds, what the keepers and the stalls could do. */
  pens: number;
  waiting: number;
  kinds: AnimalId[];
  keeps: number;
  stalls: number;
  stallsWanted: number;
  /** Visitors a day now, and on a fine day; what they pay a month; how many come from out of town. */
  guests: number;
  fine: number;
  tickets: number;
  tourists: number;
  /** Months since it opened, or null if it hasn't. */
  months: number | null;
}

export function zooDetails(sim: Sim, c: Civic): ZooDetails | null {
  const zoo = civicDef(c).zoo;
  if (!zoo) return null;
  const look = zooLook(sim);
  const s = sim.state.zoo;
  const joined = !!look?.joined.has(c.id);
  const open = zoo.part === 'pen' ? !!look?.reached && look.open.includes(c) : joined && !!look?.reached;
  const why = !joined
    ? 'gate'
    : !civicOnline(c)
      ? 'mending'
      : !look!.reached
        ? 'road'
        : zoo.part === 'pen' && !open
          ? 'keeper'
          : null;
  const pens = look?.open.length ?? 0;
  return {
    part: zoo.part,
    animal: zoo.animal ?? null,
    star: zoo.part === 'pen' ? starOf(c) : null,
    joined,
    open,
    why,
    pens,
    waiting: look?.waiting.length ?? 0,
    kinds: look?.kinds ?? [],
    keeps: look?.keeps ?? 0,
    stalls: look?.stalls ?? 0,
    stallsWanted: Math.ceil(pens / ZOO.stallServes),
    guests: s?.guests ?? 0,
    fine: look ? Math.round(fineDay(sim, look)) : 0,
    tickets: s?.tickets ?? 0,
    tourists: Math.round((s?.guests ?? 0) * ZOO.tourists),
    months: s?.opened === undefined ? null : Math.floor((sim.state.tick - s.opened) / TICKS_PER_MONTH),
  };
}

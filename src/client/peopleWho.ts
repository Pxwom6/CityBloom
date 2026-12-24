/**
 * Who lives where (City Life, feature 1; docs/plans/city-life-parts.md). People are worked out, not stored:
 * a home's residents come from the city's seed, the home's id and the tick it was built, slot by slot up to
 * how many live there, so the same home gives the same people on every page (friends in a room meet the same
 * neighbours) and nobody costs anything until someone looks.
 *
 * A household stays until its children are grown or its eldest is about eighty, and then another moves in: a
 * town a hundred years old has as many young people as a new one, and nobody ever does worse than move
 * away. Which household it is of those that have lived in a slot is `PersonId.turn`.
 *
 * Whole-number maths only: two browsers must agree on who lives where.
 */
import { AVOID, FACE, FAMILY_NAMES, FIRST_NAMES, GREY } from '../data/people';
import { MONTHS_PER_YEAR, calendarMonth, dateOf } from '../sim/time';

/** Who somebody is: the home they live in, when it was built, and which of its residents they are. */
export interface PersonId {
  home: number;
  born: number;
  slot: number;
  /** How many households had their rooms before theirs (absent: none, the first to move in). */
  turn?: number;
}

/** Places in `FACE`'s lists. */
export interface Face {
  skin: number;
  hair: number;
  cut: number;
  hat: number;
  shirt: number;
  glasses: boolean;
}

export interface Person {
  id: PersonId;
  first: string;
  family: string;
  /** Whole years, and the calendar month (0 = January) they turn one older in. */
  age: number;
  birthday: number;
  /** Months since the city was founded when their household moved in. */
  since: number;
  /** One of the household's grown-ups (its first two), or a child of the house, however old by now. */
  grownUp: boolean;
  face: Face;
  /** The slots of everyone in their household, theirs among them (some may be beyond the home's `pop`). */
  household: number[];
}

/** Mix whole numbers into one (32 bits), the same on every machine. */
export function mix(...parts: number[]): number {
  let h = 0x9e3779b9;
  for (const p of parts) {
    h = Math.imul(h ^ (p | 0), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return h >>> 0;
}

export function seedOf(city: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < city.length; i++) h = Math.imul(h ^ city.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/** A number of somebody's own for each thing decided about them (`what` from 200 up; the rest are here). */
export function rollOf(city: string, id: PersonId, what: number): number {
  return mix(seedOf(city), id.home, id.born, id.slot, id.turn ?? 0, what);
}

/** Household sizes come round as often as they are listed. */
const HOUSEHOLDS = [1, 1, 2, 2, 2, 3, 3, 4, 4, 5];

/** The slots of the household `slot` is in: households fill a home in order, however many live there. */
function householdOf(seed: number, home: number, born: number, slot: number) {
  let at = 0;
  for (let k = 0; ; k++) {
    const size = HOUSEHOLDS[mix(seed, home, born, k, 1) % HOUSEHOLDS.length]!;
    if (slot < at + size) return { index: k, first: at, size };
    at += size;
  }
}

/** How old the grown-ups of a household are as it moves in, and how many years it stays. */
function stayOf(seed: number, home: number, born: number, index: number, size: number, turn: number) {
  const roll = (what: number) => mix(seed, home, born, index, turn, 20 + what);
  const family = size > 2;
  // Couples and people on their own are of any age (one in six is retired); parents are not.
  const lead = family ? 28 + (roll(0) % 19) : roll(0) % 6 === 0 ? 66 + (roll(1) % 8) : 21 + (roll(1) % 40);
  const other = Math.max(20, lead - 5 + (roll(2) % 11));
  /** The eldest a child of theirs can be: they were 21 or more when it came. */
  const child = Math.min(16, Math.min(lead, other) - 21);
  const years = family ? 22 - Math.min(8, child) + (roll(3) % 8) : 79 - lead + (roll(3) % 8);
  return { lead, other, child, years };
}

/** Birthdays in month `birthday` from the month after `from` up to and including month `to`. */
function birthdaysBetween(from: number, to: number, birthday: number): number {
  // Months from moving in to the first birthday there (1 to 12).
  const first = ((birthday - calendarMonth(from) + 2 * MONTHS_PER_YEAR - 1) % MONTHS_PER_YEAR) + 1;
  const lived = to - from;
  return lived < first ? 0 : Math.floor((lived - first) / MONTHS_PER_YEAR) + 1;
}

/** Which household of those that have lived in these rooms is there at `month`, and when it moved in. */
function turnAt(seed: number, home: number, born: number, slot: number, month: number): number {
  const h = householdOf(seed, home, born, slot);
  let from = dateOf(born).totalMonths;
  for (let turn = 0; ; turn++) {
    from += stayOf(seed, home, born, h.index, h.size, turn).years * MONTHS_PER_YEAR;
    if (month < from) return turn;
  }
}

/** Somebody, as they are at `tick` (or were, or would be: who they are is `id`'s). */
export function personOf(city: string, id: PersonId, tick: number): Person {
  const seed = seedOf(city);
  const { home, born, slot } = id;
  const turn = id.turn ?? 0;
  const { index, first, size } = householdOf(seed, home, born, slot);
  let since = dateOf(born).totalMonths;
  for (let t = 0; t < turn; t++) since += stayOf(seed, home, born, index, size, t).years * MONTHS_PER_YEAR;
  const roll = (what: number) => mix(seed, home, born, slot, turn, 100 + what);
  const family = FAMILY_NAMES[mix(seed, home, born, index, turn, 2) % FAMILY_NAMES.length]!;
  // Nobody in a household has the name of someone before them in it, or a famous person's.
  const name = (s: number): number => {
    let at = mix(seed, home, born, s, turn, 100) % FIRST_NAMES.length;
    const taken = new Set<number>();
    for (let o = first; o < s; o++) taken.add(name(o));
    while (taken.has(at) || AVOID.has(`${FIRST_NAMES[at]} ${family}`)) at = (at + 1) % FIRST_NAMES.length;
    return at;
  };
  // The first two of a household are its grown-ups, anyone after them a child as it moved in.
  const place = slot - first;
  const stay = stayOf(seed, home, born, index, size, turn);
  const start = place === 0 ? stay.lead : place === 1 ? stay.other : roll(1) % (stay.child + 1);
  const birthday = roll(2) % MONTHS_PER_YEAR;
  const age = start + birthdaysBetween(since, dateOf(tick).totalMonths, birthday);
  const cut = roll(4) % FACE.cut.length;
  const skin = mix(seed, home, born, index, turn, 3) % FACE.skin.length;
  // Dark hair goes with darker skin, but for one in four, who like a change.
  const hair = skin >= 3 && roll(9) % 4 ? roll(3) % 2 : roll(3) % GREY;
  return {
    id: turn ? { home, born, slot, turn } : { home, born, slot },
    first: FIRST_NAMES[name(slot)]!,
    family,
    age,
    birthday,
    since,
    grownUp: place < 2,
    face: {
      skin,
      // Grey comes with age, sooner for some.
      hair: age > 55 + (roll(7) % 16) ? GREY : hair,
      // (Children have all got hair.)
      cut: FACE.cut[cut] === 'bald' && age < 45 ? 0 : cut,
      hat: roll(5) % FACE.hat.length,
      shirt: roll(8) % FACE.shirt.length,
      glasses: roll(6) % 5 === 0,
    },
    household: Array.from({ length: size }, (_, i) => first + i),
  };
}

/** Who has this slot of this home at `tick`. */
export function residentAt(city: string, home: { id: number; born: number }, slot: number, tick: number) {
  const turn = turnAt(seedOf(city), home.id, home.born, slot, dateOf(tick).totalMonths);
  return personOf(city, { home: home.id, born: home.born, slot, ...(turn ? { turn } : {}) }, tick);
}

/** The first `most` residents of a home of `pop` people, household by household. */
export function residentsOf(
  city: string,
  home: { id: number; born: number; pop: number },
  tick: number,
  most = Infinity,
): Person[] {
  const n = Math.max(0, Math.min(Math.floor(home.pop), most));
  return Array.from({ length: n }, (_, slot) => residentAt(city, home, slot, tick));
}

export const samePerson = (a: PersonId, b: PersonId): boolean =>
  a.home === b.home && a.born === b.born && a.slot === b.slot && (a.turn ?? 0) === (b.turn ?? 0);

/** Somebody as one word: a key for maps and lists on screen. */
export const personKey = (id: PersonId): string => `${id.home}.${id.born}.${id.slot}.${id.turn ?? 0}`;

export const fullName = (p: Person): string => `${p.first} ${p.family}`;

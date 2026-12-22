/**
 * Residents with names (City Life, feature 1; docs/plans/city-life-parts.md). People are worked out, not
 * stored: a home's residents come from the city's seed, the home's id and the tick it was built, slot by
 * slot up to how many live there, so the same home gives the same people on every page (friends in a room
 * meet the same neighbours) and nobody costs anything until someone looks.
 *
 * Only the residents the player follows are kept, with their diaries, beside the city in its save
 * (`SaveMeta.life.people`). Nothing here reaches the sim, a room or a region.
 *
 * Whole-number maths only in `personOf` and what it calls: two browsers must agree on who lives where.
 */
import type { Game } from '../game';
import { AVOID, DIARY, FACE, FAMILY_NAMES, FIRST_NAMES, FOLLOW, type DiaryKind } from '../data/people';
import { lifeReady } from '../data/cityLife';
import { MONTHS_PER_YEAR, dateOf } from '../sim/time';
import type { SaveMeta } from '../sim/save';
import type { LifeMeta, LifePart } from './cityLife';

/** Who somebody is: the home they live in, when it was built, and which of its residents they are. */
export interface PersonId {
  home: number;
  born: number;
  slot: number;
}

/** Places in `FACE`'s lists. */
export interface Face {
  skin: number;
  hair: number;
  cut: number;
  hat: number;
  glasses: boolean;
}

export interface Person {
  id: PersonId;
  first: string;
  family: string;
  /** Whole years, and the calendar month (0 = January) they turn one older in. */
  age: number;
  birthday: number;
  face: Face;
  /** The slots of everyone in their household, theirs among them (some may be beyond the home's `pop`). */
  household: number[];
}

/** Mix whole numbers into one (32 bits), the same on every machine. */
function mix(...parts: number[]): number {
  let h = 0x9e3779b9;
  for (const p of parts) {
    h = Math.imul(h ^ (p | 0), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return h >>> 0;
}

function seedOf(city: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < city.length; i++) h = Math.imul(h ^ city.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/** Household sizes come round as often as they are listed. */
const HOUSEHOLDS = [1, 1, 2, 2, 2, 3, 3, 4, 4, 5];

/** The slots of the household `slot` is in: households fill a home in order, however many live there. */
function householdOf(seed: number, id: PersonId): { index: number; slots: number[] } {
  let at = 0;
  for (let k = 0; ; k++) {
    const size = HOUSEHOLDS[mix(seed, id.home, id.born, k, 1) % HOUSEHOLDS.length]!;
    if (id.slot < at + size) return { index: k, slots: Array.from({ length: size }, (_, i) => at + i) };
    at += size;
  }
}

/** Who lives in this slot of this home, as they are at `tick`. */
export function personOf(city: string, id: PersonId, tick: number): Person {
  const seed = seedOf(city);
  const { index, slots } = householdOf(seed, id);
  const roll = (what: number) => mix(seed, id.home, id.born, id.slot, 100 + what);
  const family = FAMILY_NAMES[mix(seed, id.home, id.born, index, 2) % FAMILY_NAMES.length]!;
  let at = roll(0) % FIRST_NAMES.length;
  while (AVOID.has(`${FIRST_NAMES[at]} ${family}`)) at = (at + 1) % FIRST_NAMES.length;
  // The first two of a household are its grown-ups, anyone after them a child when the home was built.
  const place = id.slot - slots[0]!;
  const start = place < 2 ? 20 + (roll(1) % 50) : roll(1) % 17;
  const birthday = roll(2) % MONTHS_PER_YEAR;
  const built = dateOf(id.born).totalMonths;
  const now = dateOf(tick);
  // Months from the home being built to their first birthday in it (1 to 12), and the birthdays since.
  const first = ((birthday - dateOf(id.born).month + 2 * MONTHS_PER_YEAR - 1) % MONTHS_PER_YEAR) + 1;
  const lived = now.totalMonths - built;
  const turned = lived < first ? 0 : Math.floor((lived - first) / MONTHS_PER_YEAR) + 1;
  return {
    id: { ...id },
    first: FIRST_NAMES[at]!,
    family,
    age: start + turned,
    birthday,
    face: {
      skin: mix(seed, id.home, id.born, index, 3) % FACE.skin.length,
      hair: roll(3) % FACE.hair.length,
      cut: roll(4) % FACE.cut.length,
      hat: roll(5) % FACE.hat.length,
      glasses: roll(6) % 5 === 0,
    },
    household: slots,
  };
}

/** The first `most` residents of a home of `pop` people. */
export function residentsOf(
  city: string,
  home: { id: number; born: number; pop: number },
  tick: number,
  most = Infinity,
): Person[] {
  const n = Math.min(Math.floor(home.pop), most);
  return Array.from({ length: Math.max(0, n) }, (_, slot) =>
    personOf(city, { home: home.id, born: home.born, slot }, tick),
  );
}

export const samePerson = (a: PersonId, b: PersonId): boolean =>
  a.home === b.home && a.born === b.born && a.slot === b.slot;

export interface DiaryEntry {
  tick: number;
  kind: DiaryKind;
  /** Which of `DIARY[kind]` it is told in, and what goes in the gaps. */
  line: number;
  facts: Record<string, string | number>;
}

/** Somebody the player follows, as kept in the save. */
export interface Followed {
  id: PersonId;
  /** The tick the player began to follow them. */
  since: number;
  diary: DiaryEntry[];
  /** They have left: the tick, and where they lived (their building may be gone). */
  gone?: { tick: number; from: string };
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;

/** Followed residents as a save has them, checked (a save may be edited, or older): the bad ones dropped. */
export function cleanFollowed(raw: unknown): Followed[] {
  if (!Array.isArray(raw)) return [];
  const out: Followed[] = [];
  for (const r of raw) {
    if (!isObj(r) || !isObj(r.id) || !whole(r.since) || out.length >= FOLLOW.most) continue;
    const { home, born, slot } = r.id;
    if (!whole(home) || !whole(born) || !whole(slot) || slot > 10_000) continue;
    if (out.some((f) => samePerson(f.id, { home, born, slot }))) continue;
    const diary: DiaryEntry[] = [];
    for (const e of Array.isArray(r.diary) ? r.diary.slice(-FOLLOW.entries) : []) {
      if (!isObj(e) || !whole(e.tick) || !whole(e.line) || !DIARY[e.kind as DiaryKind]) continue;
      const facts: DiaryEntry['facts'] = {};
      for (const [k, v] of Object.entries(isObj(e.facts) ? e.facts : {}))
        if (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string')
          facts[k] = typeof v === 'string' ? v.slice(0, 80) : (v as number);
      diary.push({ tick: e.tick, kind: e.kind as DiaryKind, line: e.line, facts });
    }
    const gone =
      isObj(r.gone) && whole(r.gone.tick) && typeof r.gone.from === 'string'
        ? { tick: r.gone.tick, from: r.gone.from.slice(0, 80) }
        : undefined;
    out.push({ id: { home, born, slot }, since: r.since, diary, ...(gone ? { gone } : {}) });
  }
  return out;
}

/** An entry in words, or null if its words are gone. */
export function diaryText(e: DiaryEntry): string | null {
  const lines = DIARY[e.kind];
  if (!lines?.length) return null;
  return lines[e.line % lines.length]!.replace(/\{(\w+)\}/g, (_, k: string) => String(e.facts[k] ?? ''));
}

/** What the test API's `getPeople` tells (`report`). */
export interface PeopleReport {
  ready: boolean;
  open: boolean;
  followed: (Followed & { name: string; lines: string[] })[];
}

/** The people of the city on this page: `game.life.people`. */
export class People implements LifePart {
  followed: Followed[] = [];

  constructor(private readonly game: Game) {}

  /** A city has opened (or been founded): the residents its save says are followed. */
  begin(meta: SaveMeta | null): void {
    this.followed = cleanFollowed(meta?.life?.people);
  }

  /** What goes in the save beside the city. */
  save(meta: LifeMeta): void {
    if (this.followed.length) meta.life = { ...meta.life, people: this.followed };
  }

  /** Somebody by who they are, as they are now. */
  person(id: PersonId): Person {
    return personOf(this.game.world.options.seed, id, this.game.world.stats.tick);
  }

  follows(id: PersonId): boolean {
    return this.followed.some((f) => samePerson(f.id, id));
  }

  /** Follow somebody. False when they are followed already, or there are `FOLLOW.most`. */
  follow(id: PersonId): boolean {
    if (this.follows(id) || this.followed.length >= FOLLOW.most) return false;
    const tick = this.game.world.stats.tick;
    const b = this.game.world.buildings.get(id.home);
    const met: DiaryEntry = {
      tick,
      kind: 'met',
      line: id.slot % (DIARY.met?.length ?? 1),
      facts: { name: this.person(id).first, street: b ? this.game.names.address(b.x, b.z) : 'the street' },
    };
    this.followed = [...this.followed, { id: { ...id }, since: tick, diary: [met] }];
    this.game.notify();
    return true;
  }

  unfollow(id: PersonId): void {
    this.followed = this.followed.filter((f) => !samePerson(f.id, id));
    this.game.notify();
  }

  report(): PeopleReport {
    return {
      ready: lifeReady('people'),
      open: this.game.panel === 'people',
      followed: this.followed.map((f) => {
        const p = this.person(f.id);
        return {
          ...structuredClone(f),
          name: `${p.first} ${p.family}`,
          lines: f.diary.map(diaryText).filter((t): t is string => !!t),
        };
      }),
    };
  }
}

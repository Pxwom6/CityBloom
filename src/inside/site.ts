import type { Doing } from '../client/peopleLife';
import type { Person } from '../client/peopleWho';
import { wallOf, paintOf, type Coat } from './paint';
import { dress } from './dress';
import type { Wear } from './figure';
import { groundOf, type RoomGround } from './ground';
import { moveIn, type House } from './household';
import { buildRoom, readRoom, type Built, type RoomRecipe } from './recipe';
import type { HomeShelf } from '../sim/systems/home';
import type { When } from './sky';
import { placeAll, type Guest, type InRoom } from './who';

/**
 * A door, and everything the room behind it has to know: which design the building wears and in what colours, who is
 * in at this hour, what it is like outside. Plain data: the city fills it in (`census.ts`), a test or a picture makes
 * one up (`pretend.ts`), and the same one gives the same room to everybody.
 */
export interface Site {
  /** The design it wears (`C011-2`, `firestation`): the room is this one's, or dressed for its trade. */
  design: string;
  /** What it is in the game: `C1`, `firestation`. */
  def: string;
  kind: 'R' | 'C' | 'I' | 'civic';
  /** What the building is called. */
  name: string;
  coat: Coat;
  /** A number of the building's own (and, in a home, of the door's). */
  roll: number;
  /** Who lives behind this door, or null where nobody lives. */
  house: House | null;
  guests: Guest[];
  when: When;
  /** Which of the building's doors this is, and how many it has. */
  door: number;
  doors: number;
  /** The street it is on. */
  where?: string;
  /** The mayor's house (docs/plans/mayors-house.md): which of its two rooms, and what is on the shelf. */
  home?: { civic: number; room: number; shelf: HomeShelf };
}

export interface Opened {
  recipe: RoomRecipe;
  built: Built;
  ground: RoomGround;
  cast: InRoom[];
}

/** The room behind a door. `own`: the design's own recipe, if it has one. `loose`: what stands in it can be picked up. */
export function openSite(s: Site, own: unknown, loose = false): Opened {
  const read = own ? readRoom(own) : null;
  const plain = read?.room ?? dress(s.design, s.name, s.roll);
  const recipe = moveIn(plain, s.house);
  const built = buildRoom(recipe, {
    paint: paintOf(flat(s) ? {} : s.coat, s.roll),
    outside: s.coat.wall ? (s.coat.wall as `#${string}`) : undefined,
    ...(loose ? { loose } : {}),
  });
  const ground = groundOf(built);
  return { recipe, built, ground, cast: placeAll(ground, s.guests, s.when.hour, s.roll) };
}

/** A flat is painted by whoever lives in it; a house, a shop and all the rest take after their outsides. */
const flat = (s: Site) => s.kind === 'R' && !/^R0/.test(s.design);

/** (For a wall seen from the street: as it is.) */
export const roomWall = wallOf;

/** The hours City Life keeps: at work, at school (`people.ts`), and in bed. */
export const HOURS = { work: [8, 17], school: [8, 15], bed: [22, 6], small: [20, 6.5] } as const;
const from = (h: number, [a, b]: readonly [number, number]) => (a < b ? h >= a && h < b : h >= a || h < b);

/** Whether somebody is at home at this hour, going by what they do. */
export function atHome(d: Pick<Doing, 'kind'>, hour: number): boolean {
  if (d.kind === 'pupil' || d.kind === 'student') return !from(hour, HOURS.school);
  if (d.kind === 'work' || d.kind === 'away') return !from(hour, HOURS.work);
  return true;
}

export const asleepAt = (age: number, hour: number): boolean =>
  from(hour, age < 12 ? HOURS.small : HOURS.bed) || (age < 3 && from(hour, [12.5, 14.5]));

/** Places where somebody is always up. */
const ALWAYS = /^(firestation|police|hospital|clinic|hotel|annex-(engine|ambulance|patrol|ward).*)$/;
/** When a place has people in it: a shop opens for the evening, a school shuts at three. */
export function openAt(s: Pick<Site, 'design' | 'kind'>, hour: number): boolean {
  if (ALWAYS.test(s.design)) return true;
  if (/^(primary|highschool|university|annex-(classrooms|lectureHall))$/.test(s.design))
    return from(hour, HOURS.school);
  if (s.kind === 'I') return from(hour, HOURS.work);
  if (s.kind === 'C') return from(hour, [8, 21]);
  return from(hour, [7, 22]);
}

/** Who is in a place that is shut for the night: a guard on their round, a cleaner, or somebody who nodded off. */
const NIGHTS = [
  {
    role: 'Night guard',
    wear: 'guard',
    says: [
      'All quiet. Too quiet. No, just quiet.',
      'I’ve checked the biscuits. Twice.',
      'If you hear footsteps, that’s me.',
      'Nobody gets past me. Well, you did. Well done.',
      'The torch isn’t for seeing. It’s for looking important.',
    ],
  },
  {
    role: 'Cleaner',
    wear: 'cleaner',
    says: [
      'Mind the wet bit. It’s all wet bits.',
      'I found four pens, a sandwich and a sock.',
      'Every night I clean it. Every day they come back.',
      'You should see under there. No, you shouldn’t.',
      'It’s nicest at night. It hums a bit.',
    ],
  },
  {
    role: 'Works late',
    wear: undefined,
    says: ['Zzz. Just resting my eyes. Zzz.', 'Zzz. Not the stapler. Zzz.', 'Zzz. Five more minutes. Zzz.'],
  },
] as const;
/** `roll`: the building's own number for this night. */
export function nightGuest(person: Person, roll: number): Guest {
  const n = NIGHTS[roll % NIGHTS.length]!;
  return guestOf(person, 'night', n.says[Math.floor(roll / 7) % n.says.length]!, {
    role: n.role,
    ...(n.wear ? { wear: n.wear } : { asleep: true }),
  });
}

/** What people have on for work, by the building and what they do there. */
export function wearFor(design: string, role = ''): Wear {
  if (/chef|baker|cook/i.test(role)) return 'chef';
  if (/^(firestation|annex-engineBay)$/.test(design)) return 'fire';
  if (
    /^(clinic|hospital|annex-(ward|ambulanceBay)|I[012]2|techpark)/.test(design) ||
    /doctor|nurse|scien|chemist/i.test(role)
  )
    return 'coat';
  if (
    /^(I|works|busdepot|tramdepot|coal|gas|pump|recycling|railfreight|freighthub|annex-(bus|garbage))/.test(
      design,
    )
  )
    return 'overalls';
  if (/^C0/.test(design) || /barista|shop|counter|florist|waiter/i.test(role)) return 'apron';
  return 'none';
}

export const guestOf = (person: Person, as: Guest['as'], says: string, more: Partial<Guest> = {}): Guest => ({
  person,
  as,
  says,
  ...more,
});

/**
 * Whose the autosave is, and what happens when another city wants it (December 2026). There was one slot
 * and the city on the page wrote to it, so a city that lived only there was lost by starting another, by
 * trying a scenario, or by looking in on a friend's room and quitting.
 *
 * - `auto` ("Autosave") is the city played last. Continue opens the newest save, which is it.
 * - A city that finds another's there puts it aside first, as `auto-<city>` ("Autosave: Ashford"), in the
 *   one transaction. Opened from there it takes `auto` back, and the one set aside goes. So each city has
 *   one autosave, and a second (`auto-<city>-2`) only when an older save of it was opened and played on:
 *   the one further on may be the one its mayor went back from, and the one played since the one they want.
 * - A friend's city, while it's in their room, never takes `auto`: it's `auto-room<CODE>` ("Shared:
 *   Roomsby"), the city as the room last had it, and each visit may write over the last. Played on alone,
 *   after leaving the room or from that save, it's a new city of the player's own like any other.
 * - None with people in it is ever thrown away. Of those that hold nothing much (nobody lives there, or
 *   it's an earlier try at a scenario tried again since) the newest few stay, and so with friends' rooms.
 *
 * A city's name for itself is `SaveMeta.city`, written by the page beside the city and never the sim's.
 * Saves from before it have none: opened, they get one that stays the same (`openedCity`), and an old
 * autosave nobody can put a name to is always set aside, never written over by another city.
 *
 * (A weekly challenge's city keeps its own slot, `challenge`, as long as it's the try there or one begun since:
 * `isTheTry`; lessons, visits and match cities none.)
 */
import type { SaveMeta } from '../sim/save';
import type { SlotInfo } from './saves';

export const AUTO = 'auto';
/** The weekly challenge's own autosave, written over by the next week's. */
export const CHALLENGE = 'challenge';
const ASIDE = 'auto-';
const ROOM = 'room';
/** After a city's name: where the one not as far on goes, when the same city is set aside already. */
const SECOND = '-2';

/** How many are kept of the autosaves that hold nothing much, and of looks at friends' rooms. */
export const SPARE_AUTOSAVES = 5;

/** The city on this page, as its autosaves go. */
export interface PageCity {
  id: string;
  /** Where it was when it came to this page (its tick): an autosave of it no further on holds nothing new. */
  start: number;
  /** The save it was opened from, by when that was made: how an autosave with no name is known as its own. */
  opened: string | null;
  /** The autosave this page last wrote, likewise. */
  wrote: string | null;
  /** It came from a friend's room, which the player has left. */
  friends?: true;
}

const newId = (): string =>
  `c${Date.now().toString(36)}${Math.floor(Math.random() * 36 ** 5)
    .toString(36)
    .padStart(5, '0')}`;
const isRoom = (id: string): boolean => id.startsWith(ROOM);
const named = (id: unknown): string | null =>
  typeof id === 'string' && /^[\w-]{1,40}$/.test(id) ? id : null;

/** Is this slot one the game keeps by itself (the player's own saves are the others)? */
export const isAutosave = (slot: string): boolean => slot === AUTO || slot.startsWith(ASIDE);

/** Where a room that runs in this browser keeps its city, over the last copy, for as long as it is open. */
export const roomSlot = (code: string): string => `${ROOM}${code}`;

/** Does the game write there without asking? Then it's never the place for a save by hand, which would go. */
export const gamesOwn = (slot: string): boolean =>
  slot === CHALLENGE || slot.startsWith(ROOM) || isAutosave(slot);

/** A city founded on this page. */
export const newCity = (tick = 0): PageCity => ({ id: newId(), start: tick, opened: null, wrote: null });

/** A friend's city, in the room `code`. */
export const roomCity = (code: string): PageCity => ({
  id: `${ROOM}${code.replace(/[^\w]/g, '')}`,
  start: 0,
  opened: null,
  wrote: null,
});

/** A city shared from this browser: its name for itself, and the autosave its page last wrote (or was opened from). */
export interface SharedCity {
  id: string;
  wrote: string | null;
}

/** What to remember of a city as it is shared, and at every autosave after (`PageCity`). */
export const sharedCity = (c: PageCity): SharedCity => ({ id: c.id, wrote: c.wrote ?? c.opened });

/**
 * Whose page came back to its own room: the same city, whose autosave it is still. (Known by when that was made, not
 * by how far on it is: played on alone since, it stands aside, and isn't written over by the room's.) In a friend's
 * room, or with nothing known of it, a look at the room's.
 */
export function cityInRoom(code: string, mine: Partial<SharedCity> | null | undefined): PageCity {
  const id = named(mine?.id);
  if (!id || isRoom(id)) return roomCity(code);
  const wrote = typeof mine?.wrote === 'string' ? mine.wrote : '';
  return { id, start: -1, opened: wrote, wrote };
}

/** Is it in a friend's room now? */
export const inFriendsRoom = (c: PageCity): boolean => isRoom(c.id);

/** The friend's room is left: from here on it's a city of the player's own. */
export const ownCopy = (c: PageCity, tick: number): PageCity =>
  isRoom(c.id) ? { ...newCity(tick), friends: true } : c;

/** The city in a save opened from `slot`. */
export function openedCity(slot: string, meta: Pick<SaveMeta, 'city' | 'tick' | 'savedAt'>): PageCity {
  const at = { start: meta.tick, opened: meta.savedAt, wrote: null };
  const inAside = slot.startsWith(ASIDE) ? named(slot.slice(ASIDE.length)) : null;
  // A friend's room as it was left: played on, it's another city, and the look at the room stays.
  if (inAside && isRoom(inAside)) return { ...at, id: newId() };
  const id = named(meta.city);
  if (id && !isRoom(id)) return { ...at, id };
  if (inAside) return { ...at, id: inAside };
  // Saved by hand before cities had names (or in a friend's room): the same name each time it's opened.
  return { ...at, id: slot === AUTO ? newId() : `from-${slot.replace(/[^\w-]/g, '').slice(0, 30)}` };
}

/** Does this page's city hold everything in `rec` already, so that it may write over it? */
function holds(me: PageCity, rec: SlotInfo): boolean {
  if (rec.city === undefined) return me.opened === rec.savedAt;
  return rec.city === me.id && (rec.tick <= me.start || rec.savedAt === me.wrote);
}

/**
 * Is this challenge city the player's try, which saves itself in the challenge's own slot, where `there` is? One
 * begun on this page is (the last try makes way for it), and the one that is there already. Any other goes with
 * the other autosaves: a friend's played on after leaving their room, or last week's opened from a save, wrote
 * over the try the player was in the middle of.
 */
export const isTheTry = (me: PageCity, there: SlotInfo | undefined): boolean =>
  (me.opened === null && !me.friends) || (!!there && holds(me, there));

/** The name an autosave is set aside under: its city's, or one of its own when it's from before they had any. */
const nameOf = (rec: SlotInfo): string => rec.city ?? `old${(Date.parse(rec.savedAt) || 0).toString(36)}`;

/** Where an autosave of `me` goes, and what the list of saves calls it. */
export function autosaveSlot(me: PageCity, cityName: string): { slot: string; label: string } {
  return isRoom(me.id)
    ? { slot: `${ASIDE}${me.id}`, label: `Shared: ${cityName}` }
    : { slot: AUTO, label: 'Autosave' };
}

/** What writing an autosave of `me` does to the ones there: `auto`, and whatever is under a city's name. */
export interface AutosavePlan {
  slot: string;
  label: string;
  /** Put the one in `auto` aside, as this. */
  aside: { slot: string; label: string; city: string } | null;
  /** This city's own that were set aside, now back in `auto`. */
  drop: string[];
}

/** The names a city's autosaves are set aside under. */
export const asideNames = (city: string): string[] => [city, `${city}${SECOND}`];
export const asideSlot = (name: string): string => `${ASIDE}${name}`;

/**
 * `current` is what's in `auto`; `under(name)` what's set aside under a name. Neither is needed for a
 * friend's room.
 */
export function planAutosave(
  me: PageCity,
  cityName: string,
  current: SlotInfo | undefined,
  under: (name: string) => SlotInfo | undefined,
): AutosavePlan {
  const to = autosaveSlot(me, cityName);
  if (to.slot !== AUTO) return { ...to, aside: null, drop: [] };
  const mine = asideNames(me.id).filter((name) => {
    const rec = under(name);
    return rec && holds(me, rec);
  });
  const plan: AutosavePlan = { ...to, aside: null, drop: mine.map(asideSlot) };
  if (!current || holds(me, current)) return plan;
  const city = nameOf(current);
  // The same city set aside before, and further on: it stays, and this one goes beside it.
  const before = mine.includes(city) ? undefined : under(city);
  const slot = asideSlot(asideNames(city)[before && before.tick > current.tick ? 1 : 0]!);
  plan.aside = { slot, label: `Autosave: ${current.cityName}`, city };
  plan.drop = plan.drop.filter((s) => s !== slot);
  return plan;
}

/**
 * Where a city's autosave is now, among all the saves: another tab's city may have taken `auto` over since, and
 * this one's stands aside. Named by the slot it would stand aside in; any other slot is where it says.
 */
export function autosaveNow(slot: string, all: readonly SlotInfo[]): string {
  if (!slot.startsWith(ASIDE)) return slot;
  const city = slot.slice(ASIDE.length);
  const own = all.filter((s) => isAutosave(s.slot) && s.city === city);
  return own.sort((a, b) => b.savedAt.localeCompare(a.savedAt))[0]?.slot ?? AUTO;
}

/**
 * The player's latest city, newest first in `all`, to bring to their friends from the main menu. Never the
 * week's challenge they are in the middle of: it was the one picked for them, and shared, its score was gone
 * without a word. (Its pause menu shares it, and asks first.)
 */
export const latestToShare = (all: readonly SlotInfo[]): SlotInfo | undefined =>
  all.find((s) => !(s.slot === CHALLENGE && s.challenge && !s.challenge.done));

/** Of all the saves, the autosaves set aside that are past the few of their kind to keep (see the top). */
export function tooMany(all: readonly SlotInfo[]): string[] {
  const newest = (a: SlotInfo, b: SlotInfo) => b.savedAt.localeCompare(a.savedAt);
  const aside = all.filter((s) => s.slot.startsWith(ASIDE)).sort(newest);
  const rooms = aside.filter((s) => isRoom(s.slot.slice(ASIDE.length)));
  const triedSince = (s: SlotInfo): boolean =>
    !!s.scenario &&
    all.some((x) => x !== s && isAutosave(x.slot) && x.scenario === s.scenario && x.savedAt > s.savedAt);
  const slight = aside.filter((s) => !rooms.includes(s) && (!s.population || triedSince(s)));
  return [...rooms.slice(SPARE_AUTOSAVES), ...slight.slice(SPARE_AUTOSAVES)].map((s) => s.slot);
}

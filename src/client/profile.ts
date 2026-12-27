/**
 * The player's name and colour for shared cities (M30): kept in this browser only, nothing else
 * personal. A first visit suggests a friendly name the player can change.
 */
import { cleanName, parseInvite, PLAYER_COLORS } from '../../relay/protocol';
import type { RegionBinding } from '../sim/save';
import { places } from './places';
import type { SharedCity } from './autosave';

const KEY = 'citybloom.player';
const SUGGEST = [
  'Ada',
  'Bo',
  'Cass',
  'Dev',
  'Eli',
  'Fen',
  'Gus',
  'Hana',
  'Ivo',
  'Juno',
  'Kit',
  'Lou',
  'Mo',
  'Nia',
  'Oz',
  'Pip',
];

export interface Profile {
  name: string;
  color: number;
}

/** The name and colour this player chose, or null if they never have (F12: an invite link asks). */
export function storedProfile(): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Profile> | null;
    const name = cleanName(p?.name);
    const color =
      typeof p?.color === 'number' && p.color >= 0 && p.color < PLAYER_COLORS.length ? p.color : null;
    if (name && color !== null) return { name, color };
  } catch {
    /* none */
  }
  return null;
}

/** The player's name and colour, or a friendly suggestion for them to change. */
export function loadProfile(): Profile {
  return (
    storedProfile() ?? {
      name: SUGGEST[Math.floor(Math.random() * SUGGEST.length)]!,
      color: Math.floor(Math.random() * PLAYER_COLORS.length),
    }
  );
}

export function saveProfile(p: Profile): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* private window: the name lasts this visit */
  }
}

/** A player's place in a room; `city`: they made it, of this city of theirs. */
export interface RoomSeat {
  id: number;
  secret: string;
  city?: SharedCity;
}

/** Who this tab is in a room, so a reload of the page can rejoin as the same player. */
export function roomCredentials(code: string): RoomSeat | null {
  try {
    return JSON.parse(sessionStorage.getItem(`citybloom.room.${code}`) ?? 'null') as RoomSeat | null;
  } catch {
    return null;
  }
}

function keepRoomCredentials(code: string, seat: RoomSeat): void {
  try {
    sessionStorage.setItem(`citybloom.room.${code}`, JSON.stringify(seat));
  } catch {
    /* no session storage: a reload joins as a new player */
  }
}

/**
 * Who this page comes back to a room as: this tab's own player (a reload), else one this browser was in a
 * tab closed since (a host opening their room again), but never one another tab is being now, which a
 * duplicated tab remembers as its own: two tabs are two players. Null for somebody new.
 */
export async function roomPlace(code: string): Promise<RoomSeat | null> {
  const mine = roomCredentials(code);
  if (mine && (await places.back('room', code, mine.id))) return mine;
  return places.claim<RoomSeat>('room', code);
}

/** Keep this tab's place in a room, for its reload and for a later tab (`places.ts`). */
export function keepRoomPlace(
  code: string,
  id: number,
  secret: string,
  host: boolean,
  city: SharedCity | null = null,
): void {
  const seat: RoomSeat = { id, secret, ...(city ? { city } : {}) };
  keepRoomCredentials(code, seat);
  places.keep('room', code, id, seat, host);
}

/**
 * A city's secret in a shared region (M32), by the region's code and the city's place in it: proof
 * that it's the same city when it comes back. Which city stands where is kept with the city itself,
 * in its save (`SaveMeta.region`, F6), so another city saved to the same slot never takes its place.
 */
export function regionSecret(code: string, slot: number): string | null {
  try {
    return localStorage.getItem(`citybloom.region.${code}.${slot}`);
  } catch {
    return null;
  }
}

export function keepRegionSecret(code: string, slot: number, secret: string): void {
  try {
    localStorage.setItem(`citybloom.region.${code}.${slot}`, secret);
  } catch {
    /* private window: the city joins as new next time */
  }
}

export function forgetRegionSecret(code: string, slot: number): void {
  try {
    localStorage.removeItem(`citybloom.region.${code}.${slot}`);
  } catch {
    /* nothing kept */
  }
}

/**
 * Whether a city opening should join a region, and as which city (F6). With an invite (a link, or
 * the code typed into the Region panel) it joins that region, as its old self only if its own save
 * says it stands there and this browser holds its secret; without one it rejoins the region its save
 * names, if this browser holds its secret, and otherwise joins nothing.
 */
export function regionRejoin(
  bound: RegionBinding | null | undefined,
  invite: string | null,
  secret: (code: string, slot: number) => string | null = regionSecret,
): { invite: string; rejoin: { slot: number; secret: string } | null } | null {
  const asked = invite ? parseInvite(invite) : null;
  const mine = bound ? parseInvite(bound.invite) : null;
  const same = !!mine && (!asked || asked.code === mine.code);
  const s = same && bound ? secret(mine!.code, bound.slot) : null;
  const rejoin = s && bound ? { slot: bound.slot, secret: s } : null;
  if (invite) return { invite, rejoin };
  return rejoin ? { invite: bound!.invite, rejoin } : null;
}

/** The player's own colour, in the street and indoors: `color` is the one the room gave them, which nobody else there has. */
export const myColour = (color?: number | null): string =>
  PLAYER_COLORS[color ?? storedProfile()?.color ?? 1] ?? '#2f7fd0';

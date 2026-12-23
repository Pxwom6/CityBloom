/**
 * The friend's room (or one's own) this browser was last in, for the way back on the main menu. A phone throws a
 * page away as soon as another app wants the room, and opens it again at the main menu: there the only thing
 * that looked like the friends' city was Continue, which opens this device's own copy of it, to play alone. Kept
 * while the player is in the room, and forgotten when they leave it by its own button, or it has closed.
 */
import { codeKind, formatInvite, inviteProblem, parseInvite } from '../../relay/protocol';

export interface LastRoom {
  /** What `?join=` takes: the code, and its key for a room in a friend's browser. */
  invite: string;
  city: string;
  /** Whose room it is; null for one's own. */
  host: string | null;
  /** When this browser was last in it (ms since 1970). */
  at: number;
}

const KEY = 'citybloom.lastRoom';
const HOUR = 3_600_000;
/** How long the way back is offered: an online room waits for its players; one in a browser goes with its host. */
const FOR = { online: 14 * 24 * HOUR, p2p: 2 * HOUR };

const text = (v: unknown): string => (typeof v === 'string' ? v.slice(0, 40) : '');

/** A record as storage has it, if it still leads somewhere. */
export function readLastRoom(raw: string | null, now: number): LastRoom | null {
  let r: Record<string, unknown> | null = null;
  try {
    r = JSON.parse(raw ?? 'null') as Record<string, unknown> | null;
  } catch {
    // Not a record: no way back.
  }
  if (!r || typeof r !== 'object' || typeof r.invite !== 'string' || typeof r.at !== 'number') return null;
  const inv = parseInvite(r.invite);
  if (!inv || inviteProblem(inv)) return null;
  const age = now - r.at;
  if (!(age >= -HOUR && age < FOR[codeKind(inv.code)])) return null;
  return {
    invite: formatInvite(inv),
    city: text(r.city) || 'the city',
    host: typeof r.host === 'string' ? text(r.host) || 'a friend' : null,
    at: r.at,
  };
}

export function lastRoom(now = Date.now()): LastRoom | null {
  try {
    return readLastRoom(localStorage.getItem(KEY), now);
  } catch {
    return null;
  }
}

export function keepLastRoom(r: Omit<LastRoom, 'at'>, now = Date.now()): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...r, at: now } satisfies LastRoom));
  } catch {
    // No storage: the invite link is the way back, as before.
  }
}

/** The room is left for good, or gone. */
export function forgetLastRoom(invite: string): void {
  try {
    if (lastRoom()?.invite === invite) localStorage.removeItem(KEY);
  } catch {
    // As above.
  }
}

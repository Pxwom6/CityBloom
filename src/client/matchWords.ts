/**
 * What a quick match's screens say (M43, December 2026), in one place and testable without a browser: the
 * lobby's hint, the rematch button when nobody's left to play, and how a match that was cut short ended.
 */
import { MATCH } from '../data/match';

/** A city in the lobby or on the results, as the match client has it. */
export interface MatchCityLine {
  slot: number;
  name: string;
  online: boolean;
  ready?: boolean;
  /** Its player left for good. (One who only sat a round out is in the rematch.) */
  out?: boolean;
}

/** The line under the lobby's list of players: who or what the match is waiting for. */
export function lobbyHint(o: {
  /** The room starts it by itself (a rematch). */
  auto: boolean;
  isHost: boolean;
  hostName: string;
  me: number;
  cities: readonly MatchCityLine[];
}): string {
  const others = o.cities.filter((c) => c.slot !== o.me);
  const ready = o.cities.filter((c) => c.online && c.ready).length;
  if (o.auto) {
    if (!others.length)
      return 'Everyone else has left. Send the code to a friend: it starts by itself once they’re here.';
    if (!others.some((c) => c.online))
      return `Waiting for ${names(others)} to come back. You can send the code to a friend too: it starts by itself once there are two of you.`;
    return 'A rematch: it starts by itself once everyone’s new city is ready.';
  }
  if (!o.isHost) return `Waiting for ${o.hostName} to start the match.`;
  return ready < MATCH.minPlayers
    ? `Send the code to a friend: a match needs ${MATCH.minPlayers} to ${MATCH.maxPlayers} players.`
    : `${ready} players ready, then a countdown from ${MATCH.countdownMs / 1000}.`;
}

const names = (cities: readonly MatchCityLine[]): string => {
  const n = cities.map((c) => c.name || 'a city');
  return n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} and ${n.at(-1)!}`;
};

/** The results' rematch button: with nobody else still in the match, it's a new game for a new friend. */
export function rematchButton(me: number, cities: readonly MatchCityLine[]): { text: string; title: string } {
  return cities.some((c) => c.slot !== me && c.online && !c.out)
    ? { text: 'Rematch', title: 'The same players on a new map: it starts once every new city is ready' }
    : {
        text: 'Play again with someone new',
        title: 'Everyone else has left: a new map, and the code to send to a friend',
      };
}

/** The scoreboard's word beside the timer while the page is out of touch with the match (null: it isn't). */
export const matchBarNote = (connected: boolean): string | null => (connected ? null : 'Reconnecting…');

/**
 * How a match ended without a result. `why` is what its room said as it closed (null: nothing was heard).
 * A page from before this said it of a region and its neighbours, which a match hasn't got.
 */
export function cutWords(why: string | null, kind: 'online' | 'p2p' | null): string {
  if (why && !/region|neighbour/i.test(why)) return why;
  if (kind === 'p2p') return 'The host has gone, and the match ran in their browser: it ends here.';
  return why
    ? 'The match has closed: it ends here.'
    : 'The match can’t be reached any more: check your connection. This is how it stood.';
}

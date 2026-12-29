import { MATES } from '../../client/streetMates';
import type { StreetHost, StreetPart } from '../parts';

/**
 * Friends, as one of the street's parts: what the player does that is heard, and a few words about a game under the
 * street's sign. Who is drawn, where, and the games themselves are `Mates`, which is there from above too.
 */
export function mates(street: StreetHost): StreetPart {
  const { mates: door } = street.game;
  return {
    // (A friend's car right beside them, with a place in it.)
    offer: () => door.here?.along.offer() ?? null,
    heard(what) {
      if (what === 'horn') door.here?.honk();
    },
    View: () => (MATES.here && door.here ? <MATES.here.MatesLine mates={door.here} /> : null),
  };
}

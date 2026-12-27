import { WORDS } from '../../data/homeWords';
import { BELL, onLot } from '../../home/plot';
import { buildingYaw } from '../../render/buildings';
import type { Offer, StreetHost, StreetPart } from '../parts';

/** At the mayor's gate (docs/plans/mayors-house.md): the bell. Once on each visit; the whole city hears it. */

/** How near its post one can reach the rope (m), and how far one must have been away to ring again. */
const NEAR = { rope: 2.6, again: 45 };

export function home(street: StreetHost): StreetPart {
  const { game } = street;
  let rung = false;
  return {
    offer(): Offer | null {
      const c = game.home.house;
      if (!c || street.car || street.lens) return null;
      const lot = { x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c) };
      const me = onLot(lot, street.self.x, street.self.z);
      const away = Math.hypot(me.x - BELL.x, me.z - BELL.z);
      if (away > NEAR.again) rung = false;
      if (rung || away > NEAR.rope) return null;
      return {
        label: WORDS.ring,
        note: 'Mayor’s house',
        away,
        go() {
          rung = true;
          void game.dispatch({ type: 'ringBell', civic: c.id }).then((r) => {
            if (!r.ok) return street.say(r.reason);
            if (!game.net || game.net.session.players.filter((o) => o.online).length < 2)
              street.say(WORDS.noAnswer);
            else street.say(WORDS.rang);
          });
        },
      };
    },
  };
}

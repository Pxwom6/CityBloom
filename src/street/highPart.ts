import { Later } from '../client/later';
import type { HighDown } from './high/part';
import type { StreetHost, StreetPart } from './parts';

/** What there is to do on the High Street on foot: fetched once somebody is down in a city that has one. */
const HIGH_DOWN = new Later('highDown', () => import('../late/highDown'));

/** The High Street from down there (`high/part.ts`), once there is one and it is here. */
export function highPart(street: StreetHost): StreetPart {
  let it: HighDown | null = null;
  const made = (): HighDown | null => {
    const { here } = HIGH_DOWN;
    if (!here) void HIGH_DOWN.load();
    return here && here.highDown(street, here.StallView);
  };
  return {
    frame(dt) {
      if (!street.game.renderer.high.effects?.plan) return it?.gone();
      it ??= made();
      it?.frame(dt);
    },
    offer: () => it?.offer?.() ?? null,
    noCar: () => it?.noCar?.() ?? false,
    indoors: (dt) => it?.indoors?.(dt),
    called: () => it?.called?.(),
    dispose: () => it?.dispose?.(),
  };
}

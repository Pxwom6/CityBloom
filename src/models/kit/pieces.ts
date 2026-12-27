import * as extras from './extras';
import * as openings from './openings';
import * as roofs from './roofs';
import { shelve } from './shelve';
import * as civic from './shelves/civic';
import * as dig from './shelves/dig';
import * as digShip from './shelves/digShip';
import * as digTeapot from './shelves/digTeapot';
import * as home from './shelves/home';
import * as factories from './shelves/factories';
import * as flats from './shelves/flats';
import * as highstreet from './shelves/highstreet';
import * as houses from './shelves/houses';
import * as offices from './shelves/offices';
import * as second from './shelves/second';
import * as shops from './shelves/shops';
import * as utility from './shelves/utility';
import * as tech from './shelves/tech';
import * as transport from './shelves/transport';
import * as war from './shelves/war';
import * as works from './shelves/works';
import * as zoo from './shelves/zoo';
import * as walls from './walls';
import * as towers from './shelves/towers';

export { shelve };

/** Every piece in the kit. (In the worker of the built game that makes a city's buildings, `latePieces.ts` instead.) */
export const PIECES = shelve([
  walls,
  openings,
  roofs,
  extras,
  houses,
  shops,
  highstreet,
  flats,
  factories,
  towers,
  offices,
  works,
  civic,
  utility,
  second,
  tech,
  transport,
  war,
  zoo,
  dig,
  digShip,
  digTeapot,
  home,
]);

/** They are all here: there is nothing to fetch. (`latePieces.ts` has some that aren't.) */
export const bringPieces = (_ids: Iterable<string>): Promise<void> | null => null;

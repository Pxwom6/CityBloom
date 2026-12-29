import type { FindId } from '../../data/dig';
import type { FindKind } from './find';
import { bones } from './bones';
import { gnomes } from './gnomeFind';
import { ship } from './ship';
import { teapot } from './teapot';
import { tram } from './tram';

/** Every find there can be, as it is drawn. */
export const KINDS: Readonly<Record<FindId, FindKind>> = {
  gnomes,
  tram,
  bones,
  ship,
  teapot,
};

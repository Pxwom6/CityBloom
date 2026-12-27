import type { FindId } from '../../data/dig';
import type { FindKind } from './find';
import { gnomes } from './gnomeFind';
import { ship } from './ship';
import { teapot } from './teapot';

/** Every find there can be, as it is drawn. */
export const KINDS: Readonly<Record<FindId, FindKind>> = {
  gnomes,
  tram: gnomes,
  bones: gnomes,
  ship,
  teapot,
};

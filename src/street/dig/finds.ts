import type { FindId } from '../../data/dig';
import type { FindDoing } from './find';
import { gnomes } from './gnomes';
import { ship } from './ship';
import { teapot } from './teapot';

/** What one does about every find there can be. */
export const DOINGS: Readonly<Record<FindId, FindDoing>> = {
  gnomes,
  tram: gnomes,
  bones: gnomes,
  ship,
  teapot,
};

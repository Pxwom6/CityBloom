import type { FindId } from '../../data/dig';
import type { FindDoing } from './find';
import { bones } from './bones';
import { gnomes } from './gnomes';
import { ship } from './ship';
import { teapot } from './teapot';
import { tram } from './tram';

/** What one does about every find there can be. */
export const DOINGS: Readonly<Record<FindId, FindDoing>> = {
  gnomes,
  tram,
  bones,
  ship,
  teapot,
};

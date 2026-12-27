import type { FindId } from '../dig';
import { bones } from './bones';
import type { FindWords } from './find';
import { gnomes } from './gnomes';
import { ship } from './ship';
import { teapot } from './teapot';
import { tram } from './tram';

/** What is said about each find: comes late, with the panels, the street and the paper. */
export const FIND_WORDS: Readonly<Record<FindId, FindWords>> = { gnomes, tram, bones, ship, teapot };

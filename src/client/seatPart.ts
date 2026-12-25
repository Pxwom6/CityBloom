import { Later } from './later';

/** The front seat of a coaster (`src/seat`): fetched by whoever gets on. */
export const SEAT = new Later('seat', () => import('../late/seat'));

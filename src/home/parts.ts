import { Later } from '../client/later';

/**
 * The mayor's house (docs/plans/mayors-house.md) comes in two parts, and only to a city that has one or is about to: what
 * is seen and said of it on the map, and furnishing it, for whoever has gone in and wants to.
 */
export const HOME_PART = new Later('home', () => import('../late/home'));
export const FURNISH = new Later('furnish', () => import('../late/furnish'));

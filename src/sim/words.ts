import { formatInt } from './dmath';

/** A count and its noun as a player reads them: "1 month", "3 months", "1,204 children". */
export const plural = (n: number, one: string, many = `${one}s`): string =>
  `${formatInt(n)} ${n === 1 ? one : many}`;

/** Is what has this name one thing or several: the power plant, the wind turbines? */
export const several = (name: string): boolean => /[^s]s$/.test(name);

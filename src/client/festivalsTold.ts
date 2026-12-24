/**
 * Whether the player has heard that this city could celebrate (City Life, feature 3): there is a tip about it and
 * a quiet notice in the month before a festival, and one of the two is enough. Kept in this browser by city.
 */

/** Cities already told, by their own ids. */
const TOLD = 'citybloom.festivalsTold';

function read(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(TOLD) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export const festivalsTold = (city: string): boolean => read().includes(city);

/** They have now. False if they had already. */
export function tellFestivals(city: string): boolean {
  const told = read();
  if (told.includes(city)) return false;
  try {
    localStorage.setItem(TOLD, JSON.stringify([...told, city].slice(-60)));
  } catch {
    // Told once a visit, then.
  }
  return true;
}

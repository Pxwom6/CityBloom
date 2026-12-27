/**
 * What a town of 2,000 or 3,000 has to look forward to is told one thing at a time: after one of them it is quiet for so
 * long (game hours: a month) before the next. First its mayor's house (`HomeClient.first`), then the flag over something
 * under the hill (`DigClient.first`), then the High Street.
 */
export const QUIET = 24;

/**
 * What is told once a city on this device: is this the first time, for the city with this name? (And from now on it
 * isn't.) The list is kept under `key`, the newest last, and no more than `most` of them.
 */
export function firstTime(key: string, id: string, most = 60): boolean {
  try {
    const list = (JSON.parse(localStorage.getItem(key) ?? '[]') as unknown[]).filter(
      (v): v is string => typeof v === 'string',
    );
    if (list.includes(id)) return false;
    localStorage.setItem(key, JSON.stringify([...list, id].slice(-most)));
  } catch {
    // (No room to remember it in: told again, then.)
  }
  return true;
}

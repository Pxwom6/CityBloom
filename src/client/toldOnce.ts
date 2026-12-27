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

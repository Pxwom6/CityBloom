/** A download that brings nothing for this long has died, whatever the browser says of it (ms). */
export const STALLED_MS = 20_000;

/**
 * One of the game's own files, whole. A phone that goes from Wi-Fi to its own connection, or into a lift, may leave
 * a download open that never brings another byte and never fails: the loading screen stood there for good, and
 * a part of the game was never asked for again. One that has gone quiet fails, and so does one under way when
 * the connection comes back; a slow one that keeps coming is let be.
 */
export async function fetchWhole(url: string): Promise<Uint8Array> {
  const drop = new AbortController();
  const dead = () => drop.abort(new Error(`${url} stopped coming`));
  let timer = setTimeout(dead, STALLED_MS);
  addEventListener('online', dead);
  try {
    const res = await fetch(url, { signal: drop.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    if (!res.body) return new Uint8Array(await res.arrayBuffer());
    const parts: Uint8Array[] = [];
    for (const reader = res.body.getReader(); ;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      clearTimeout(timer);
      timer = setTimeout(dead, STALLED_MS);
    }
    const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      all.set(p, at);
      at += p.length;
    }
    return all;
  } finally {
    clearTimeout(timer);
    removeEventListener('online', dead);
  }
}

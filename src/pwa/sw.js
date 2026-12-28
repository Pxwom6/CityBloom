/*
 * Citybloom's service worker (M15): keeps a copy of the whole game so it opens offline, and hands a
 * new version over only when the player says so ("New version, reload"). The build writes this file
 * to `sw.js` with the version and the list of files filled in (scripts/vite-pwa.ts).
 *
 * Saves live in IndexedDB and settings in localStorage, which a new version never touches.
 */
const VERSION = '__VERSION__';
/** Every file of this build kept when it installs, relative to the service worker (its scope). */
const FILES = __FILES__;
/**
 * Files kept only once the game first asks for them (M49: a phone's data): the scenarios' and the
 * lessons' towns, and the workers few games need. Each is kept from its first download, and carried over to the next
 * version unless that has another in its place: with each address goes its content's fingerprint (`fingerprint`).
 */
const EXTRAS = new Map(Object.entries(__EXTRAS__).map(([f, sum]) => [new URL(f, self.location).href, sum]));
const CACHE = `citybloom-${VERSION}`;
const INDEX = new URL('index.html', self.location).href;

/** The owner area: a page of its own that isn't kept offline. (Whoever had played the game got the game there.) */
const APART = /\/owner\.html$/;

/** A file named by its content (assets/index-1a2b3c4d.js, assets/models-0123456789.bin) never changes. */
const HASHED = /\/assets\/[^/]+-[\w-]{8,}\.\w+$/;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(
        FILES.map(async (f) => {
          const url = new URL(f, self.location).href;
          if (HASHED.test(url)) {
            // Kept from the last version, or from the page's own download: fetched only once.
            const old = await caches.match(url);
            if (old) return cache.put(url, old);
            return cache.add(new Request(url));
          }
          // The rest is asked for again, as GitHub Pages lets browsers keep index.html for ten minutes; one that is
          // still the same doesn't come a second time (the menu's town was, on every first visit).
          return cache.add(new Request(url, { cache: 'no-cache' }));
        }),
      ).then(() => keepExtras(cache)),
    ),
  );
  // No skipWaiting here: a new version waits until the player chooses to reload.
});

/**
 * Extras the last version kept (a scenario played before) come along, if this version has them. One that has changed
 * is fetched again: a lesson's town made anew was the old one for good to whoever had opened it before.
 */
async function keepExtras(cache) {
  for (const key of await caches.keys()) {
    if (!key.startsWith('citybloom-') || key === CACHE) continue;
    const old = await caches.open(key);
    for (const req of await old.keys()) {
      const sum = EXTRAS.get(req.url);
      if (!sum) continue;
      const res = await old.match(req);
      if (res && (await fingerprint(res.clone())) === sum) await cache.put(req.url, res);
      // (Not to be had now: it comes when it is next asked for.)
      else await cache.add(new Request(req.url, { cache: 'reload' })).catch(() => undefined);
    }
  }
}

/** A kept file's content in a few letters, as the build wrote it down (scripts/vite-pwa.ts). */
async function fingerprint(res) {
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', await res.arrayBuffer()));
  return [...sum.subarray(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('citybloom-') && k !== CACHE).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') void self.skipWaiting();
  else if (event.data === 'version') event.source?.postMessage({ version: VERSION });
  else if (typeof event.data?.keep === 'string') event.waitUntil(keepNow(event.data.keep));
});

/** An extra wanted offline before it is first used (`AppUpdates.keep`): one of the build's files, by its name. */
async function keepNow(name) {
  const cache = await caches.open(CACHE);
  for (const url of EXTRAS.keys())
    if (url.includes(`/assets/${name}-`) && !(await cache.match(url)))
      await cache.add(url).catch(() => undefined);
}

/**
 * The page itself, for the browser to ask for each time. It came from GitHub Pages with ten minutes to be kept, and
 * Safari, which keeps it beside this worker, gave it out again under the same address after a new version had come.
 */
function askAgain(page) {
  const headers = new Headers(page.headers);
  headers.set('cache-control', 'no-cache');
  return new Response(page.body, { status: page.status, statusText: page.statusText, headers });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate' && APART.test(url.pathname)) return;
  // Pages (with any query: ?load=…, ?new=…) are the one index.html.
  const key = req.mode === 'navigate' ? INDEX : req;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(key, { ignoreSearch: true });
      if (hit) return req.mode === 'navigate' ? askAgain(hit) : hit;
      const res = await fetch(req);
      // An extra, first asked for now: kept for offline play from here on.
      const url = new URL(req.url);
      url.search = '';
      if (res.ok && EXTRAS.has(url.href)) await cache.put(url.href, res.clone());
      return res;
    }),
  );
});

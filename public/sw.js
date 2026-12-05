/*
 * Service worker for the installed (home-screen) app.
 *
 * Goal: GRam opens and works in a gym basement with no signal. The app shell - HTML, the JS
 * bundle, icons - is cached on install and served from cache first. Exercise photographs come
 * from an external CDN and are cached opportunistically as you view them.
 *
 * Deliberately simple. There is no user data here to sync: everything the user records lives in
 * localStorage, which the browser persists independently of this cache.
 */

// Bumped by scripts/build-web.mjs on every build so a new deploy replaces the old cache.
const CACHE = 'gram-__BUILD_ID__';

/*
 * Precache list, injected at build time by scripts/build-web.mjs.
 *
 * The JS bundle's filename is content-hashed, so it cannot be written here by hand - and it
 * cannot be left to the fetch handler either. The service worker only registers on `load`, by
 * which point the browser has already fetched the bundle without it, so nothing would be cached
 * until the *second* visit. Anyone who installed the app and immediately went to a gym with no
 * signal would get a blank screen. Precaching on install fixes that.
 */
const BUILD_ASSETS = __PRECACHE__;

const PHOTO_HOST = 'raw.githubusercontent.com';

const SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  ...BUILD_ASSETS,
];


self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      // A single missing entry must not fail the whole install, so each is added individually.
      .then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Exercise photographs: cache on first view, then serve offline forever.
  if (url.hostname === PHOTO_HOST) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ??
          fetch(request)
            .then((response) => {
              if (response.ok) {
                const copy = response.clone();
                caches.open(CACHE).then((cache) => cache.put(request, copy));
              }
              return response;
            })
            .catch(() => new Response('', { status: 504 })),
      ),
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  /*
   * Navigations always resolve to the app shell. expo-router is a single-page app, so every
   * route renders from the same document and the path is interpreted client-side.
   *
   * Falling back on a failed *fetch* is not enough: a static host without SPA rewrite rules
   * answers /body with a perfectly successful 404 page, not a network error. So any non-OK
   * response falls back too, which makes an installed app work regardless of how the host is
   * configured. (public/_redirects handles it server-side on Netlify and Cloudflare Pages.)
   */
  if (request.mode === 'navigate') {
    const shell = () => caches.match('/index.html').then((hit) => hit ?? caches.match('/'));
    event.respondWith(
      fetch(request)
        .then((response) => (response.ok ? response : shell().then((hit) => hit ?? response)))
        .catch(() => shell()),
    );
    return;
  }

  // Everything else (the JS bundle, fonts, icons): cache first, since filenames are hashed.
  event.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ??
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});

/*
 * A walk cue, shown from here rather than from the page.
 *
 * The page's own notification is held until GRam is in front again, which is why a change of
 * incline used to arrive only when the user came back from another app. A service worker
 * notification is the phone's, so it shows while Instagram or Gmail is on screen. The clock
 * still lives in the page; this only delivers the banner.
 */
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || data.type !== 'gram-walk-cue' || typeof data.body !== 'string') return;
  const tag = typeof data.tag === 'string' ? data.tag : 'gram-walk';
  const port = event.ports && event.ports[0];
  const tell = (ok) => {
    try {
      if (port) port.postMessage({ ok });
    } catch {
      // The page already moved on. The banner is what matters.
    }
  };
  // One banner per row. Leaving the previous one up makes the iPhone refuse the next,
  // and after a few refusals it refuses them all.
  event.waitUntil(
    (async () => {
      try {
        const existing = await self.registration.getNotifications();
        for (const note of existing) {
          if (String(note.tag || '').indexOf('gram-walk') === 0) note.close();
        }
      } catch {
        // Still try to show this row.
      }
      try {
        await self.registration.showNotification('Weird walking', {
          body: data.body,
          tag,
          icon: '/icons/icon-192.png',
        });
        tell(true);
      } catch {
        try {
          await self.registration.showNotification('Weird walking', { body: data.body, tag });
          tell(true);
        } catch {
          tell(false);
        }
      }
    })(),
  );
});

/*
 * A row sent by the site while this app is frozen.
 *
 * The page is not running then, so it cannot show anything. This event is the phone waking
 * the worker for one banner. Skipping the banner is a silent push, and after a few of those
 * the phone throws the subscription away and every later row goes quiet.
 */
self.addEventListener('push', (event) => {
  let title = 'Weird walking';
  let body = 'Change the treadmill.';
  try {
    const data = event.data ? event.data.json() : null;
    const note = data && data.notification && typeof data.notification === 'object' ? data.notification : data;
    if (note && typeof note.title === 'string' && note.title) title = note.title;
    if (note && typeof note.body === 'string' && note.body) body = note.body;
  } catch {
    // Show the banner anyway. A silent push makes the iPhone drop every later row.
  }
  // The first banner is still sitting there. Leaving it up, or reusing its tag, makes the
  // iPhone swallow the next row. Close it, then show this row with no tag.
  event.waitUntil(
    (async () => {
      try {
        const existing = await self.registration.getNotifications();
        for (const note of existing) note.close();
      } catch {
        // Still show this row.
      }
      await self.registration.showNotification(title, {
        body,
        icon: '/icons/icon-192.png',
      });
    })(),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const open = list[0];
      if (open) return open.focus();
      return self.clients.openWindow('/');
    }),
  );
});

// Keeps a copy of the page on the reader's device, so that the clock runs without a connection. The build puts two
// lines above this: VERSION, which changes whenever any file does, and FILES, which is everything the page can need.
//
// The page always comes from one whole copy, never from a mixture of two versions. A new version is fetched behind the
// scenes, and is there the next time that the page is opened.
/* global VERSION, FILES */

const PREFIX = "empire-time-";
const COPY = PREFIX + VERSION;

self.addEventListener("install", (event) => {
  const fill = async () => {
    const copy = await caches.open(COPY);
    // Past the browser's own store, which might still hold a file of the last version.
    await copy.addAll(FILES.map((file) => new Request(file, { cache: "reload" })));
    await self.skipWaiting();
  };
  event.waitUntil(fill());
});

self.addEventListener("activate", (event) => {
  const tidy = async () => {
    const names = await caches.keys();
    // Other pages of this site may keep copies too, and those are not ours.
    await Promise.all(
      names.filter((name) => name.startsWith(PREFIX) && name !== COPY).map((name) => caches.delete(name)),
    );
    await self.clients.claim();
  };
  event.waitUntil(tidy());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) {
    return;
  }
  const answer = async () => {
    const copy = await caches.open(COPY);
    // The address says which face to show, but the page is the same for all of them.
    const kept = await copy.match(request, { ignoreSearch: true });
    return kept ?? fetch(request);
  };
  event.respondWith(answer());
});
